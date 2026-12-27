'use client';
import { doc, type DocumentReference, type Transaction, runTransaction, Timestamp, Firestore, increment, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import type { Venta, DetalleVenta, Pago, Cliente, Generales, TrasladoCuentaInterSucursal } from '@/lib/tipos';
import { validarSucursal } from './utils';
import { registrarAuditoria } from './auditoria';

/**
 * Helper para identificar si un producto es tiempo de mesa o consola.
 */
const esAlquilerMesa = (idProducto: string, nombre: string) => 
    idProducto.startsWith('mesa-') || 
    idProducto.startsWith('division-mesa-') ||
    nombre.includes('Mesa #') ||
    nombre.includes('Consola #');

const esVentaConTraslado = (venta?: Venta | null) =>
    Boolean(venta?.esTrasladoCuenta || venta?.detalles?.some((d) => d.esTrasladoCuenta));

const obtenerIdsTrasladosDeVentas = (ventas: (Venta | null | undefined)[]): string[] => {
    const ids = new Set<string>();
    for (const v of ventas) {
        if (!v) continue;
        if (v.trasladoCuentaId) ids.add(v.trasladoCuentaId);
        for (const d of v.detalles || []) {
            if (d.esTrasladoCuenta && d.trasladoCuentaId) {
                ids.add(d.trasladoCuentaId);
            }
        }
    }
    return Array.from(ids);
};

const aplicarActualizacionTraslados = (
    transaction: any,
    trasladosSnaps: any[],
    montosPorTraslado: Map<string, number>
) => {
    trasladosSnaps.forEach((snap) => {
        if (!snap?.exists()) return;
        const montoPagadoAhora = montosPorTraslado.get(snap.id) || 0;
        if (montoPagadoAhora <= 0.001) return;
        const tData = snap.data() as TrasladoCuentaInterSucursal;
        const nuevoPagado = (tData.montoPagadoEnDestino || 0) + montoPagadoAhora;
        const esTotal = nuevoPagado >= (tData.montoTrasladado || 0) - 0.01;
        transaction.update(snap.ref, {
            montoPagadoEnDestino: nuevoPagado,
            estadoCobro: esTotal ? 'pagado_total' : 'pagado_parcial',
            estadoIngresoOrigen: 'pendiente',
            estadoEgresoDestino: 'pendiente',
            fechaUltimoPago: Timestamp.now(),
        });
    });
};

/** Suma a la caja lo recibido con tarjeta: las monedas llevan su propio contador, igual que en el pago completo. */
const sumarTarjetaACaja = (transaction: Transaction, generalesRef: DocumentReference, ventas: number, monedas: number) => {
    if (ventas > 0) transaction.update(generalesRef, { totalVentasTarjeta: increment(ventas) });
    if (monedas > 0) transaction.update(generalesRef, { totalMonedasTarjeta: increment(monedas), acumuladoMonedasTarjeta: increment(monedas) });
};

/**
 * Registra un abono parcial a una cuenta abierta (Pendiente o Crédito).
 */
export async function registrarAbonoACuenta(
  firestore: Firestore,
  sucursalId: string,
  ventaId: string,
  montoAbono: number,
  usuarioId: string,
  metodoPago: 'Efectivo' | 'Tarjeta' = 'Efectivo'
) {
    if (!usuarioId) throw new Error("Se requiere un ID de usuario para registrar un abono.");
    
    return runTransaction(firestore, async (transaction) => {
        const generalesRef = doc(firestore, `sucursales/${sucursalId}/generales`, "actual");
        const ventaRef = doc(firestore, `sucursales/${sucursalId}/ventas`, ventaId);
        const correlativoPagosRef = doc(firestore, `sucursales/${sucursalId}/correlativos`, 'pagos');

        const [ventaDoc, generalesDoc, correlativoDoc] = await Promise.all([
            transaction.get(ventaRef),
            transaction.get(generalesRef),
            transaction.get(correlativoPagosRef)
        ]);

        if (!ventaDoc.exists()) throw new Error("La venta no existe.");

        const venta = ventaDoc.data() as Venta;
        if (montoAbono > venta.saldo) {
            throw new Error(`El abono (Q${montoAbono.toFixed(2)}) no puede ser mayor al saldo pendiente (Q${venta.saldo.toFixed(2)}).`);
        }
        
        let abonoRestante = montoAbono;
        let abonoAplicadoAMonedas = 0;
        let abonoAplicadoAMesas = 0;
        let abonoAplicadoAOtros = 0;
        const itemsSaldados: Pago['itemsSaldados'] = [];
        
        const detallesOriginales = venta.detalles;
        const detallesActualizadosMap = new Map<number, DetalleVenta>();
        detallesOriginales.forEach(d => detallesActualizadosMap.set(d.idDetalle, {...d}));

        const detallesPendientes = detallesOriginales.filter(d => d.saldo > 0);
        
        const detallesMonedas = detallesPendientes.filter(d => d.esVirtual).sort((a, b) => new Date(a.fechaAgregado as string).getTime() - new Date(b.fechaAgregado as string).getTime());
        const detallesTiempo = detallesPendientes.filter(d => !d.esVirtual && esAlquilerMesa(d.idProducto, d.nombreProducto)).sort((a, b) => new Date(a.fechaAgregado as string).getTime() - new Date(b.fechaAgregado as string).getTime());
        const detallesConsumo = detallesPendientes.filter(d => !d.esVirtual && !esAlquilerMesa(d.idProducto, d.nombreProducto)).sort((a, b) => new Date(a.fechaAgregado as string).getTime() - new Date(b.fechaAgregado as string).getTime());
        
        const aplicarAbono = (detalle: DetalleVenta) => {
            if (abonoRestante <= 0) return detalle;
            const montoAAplicar = Math.min(detalle.saldo, abonoRestante);
            const esItemTraslado = Boolean(detalle.esTrasladoCuenta || venta.esTrasladoCuenta);
            
            if (esItemTraslado) abonoAplicadoAOtros += montoAAplicar;
            else if (detalle.esVirtual) abonoAplicadoAMonedas += montoAAplicar;
            else if (esAlquilerMesa(detalle.idProducto, detalle.nombreProducto)) abonoAplicadoAMesas += montoAAplicar;
            else abonoAplicadoAOtros += montoAAplicar;

            itemsSaldados.push({
                idDetalle: detalle.idDetalle,
                nombreProducto: detalle.nombreProducto,
                montoAplicado: montoAAplicar,
                subtotalItem: detalle.subtotal,
                cantidad: detalle.cantidad || 1,
                esVirtual: !!detalle.esVirtual,
                idProducto: detalle.idProducto
            });

            const nuevoSaldoDetalle = detalle.saldo - montoAAplicar;
            abonoRestante -= montoAAplicar;
            const conTarjeta = metodoPago === 'Tarjeta';
            const pagadoConOtro = (conTarjeta ? detalle.pagadoEfectivo : detalle.pagadoTarjeta) || 0;
            const metodoPagoItem = pagadoConOtro > 0 ? 'Mixto' : metodoPago;
            
            return {
                ...detalle,
                saldo: nuevoSaldoDetalle,
                pagadoEfectivo: (detalle.pagadoEfectivo || 0) + (conTarjeta ? 0 : montoAAplicar),
                pagadoTarjeta: (detalle.pagadoTarjeta || 0) + (conTarjeta ? montoAAplicar : 0),
                estado: nuevoSaldoDetalle < 0.01 ? 'Pagada' : 'Pendiente de pago',
                metodoPago: nuevoSaldoDetalle < 0.01 ? metodoPagoItem : detalle.metodoPago,
            } as DetalleVenta;
        };

        detallesMonedas.forEach(d => {
            const detalleOriginal = detallesActualizadosMap.get(d.idDetalle);
            if (detalleOriginal) detallesActualizadosMap.set(d.idDetalle, aplicarAbono(detalleOriginal));
        });
        detallesTiempo.forEach(d => {
            if (abonoRestante > 0) {
                const detalleOriginal = detallesActualizadosMap.get(d.idDetalle);
                if (detalleOriginal) detallesActualizadosMap.set(d.idDetalle, aplicarAbono(detalleOriginal));
            }
        });
        detallesConsumo.forEach(d => {
             if (abonoRestante > 0) {
                const detalleOriginal = detallesActualizadosMap.get(d.idDetalle);
                if (detalleOriginal) detallesActualizadosMap.set(d.idDetalle, aplicarAbono(detalleOriginal));
            }
        });

        const detallesFinales = detallesOriginales.map(original => detallesActualizadosMap.get(original.idDetalle) || original);
        const nuevoSaldoTotal = detallesFinales.reduce((acc, item) => acc + item.saldo, 0);
        const ventaFinalizada = nuevoSaldoTotal < 0.01;
        const nuevoMontoTrasladoPendiente = detallesFinales
            .filter(d => d.esTrasladoCuenta)
            .reduce((acc, d) => acc + (d.saldo || 0), 0);

        // Sincronizar pagos sobre ítems provenientes de traslados entre sucursales
        const montosPorTraslado = new Map<string, number>();
        itemsSaldados.forEach(it => {
            const detOrig = detallesOriginales.find(d => d.idDetalle === it.idDetalle);
            if (detOrig?.esTrasladoCuenta && detOrig.trasladoCuentaId && it.montoAplicado > 0) {
                montosPorTraslado.set(
                    detOrig.trasladoCuentaId,
                    (montosPorTraslado.get(detOrig.trasladoCuentaId) || 0) + it.montoAplicado
                );
            }
        });
        const trasladosSnaps = await Promise.all(
            Array.from(montosPorTraslado.keys()).map(tId =>
                transaction.get(doc(firestore, 'traslados_cuentas', tId))
            )
        );

        transaction.update(ventaRef, {
            saldo: nuevoSaldoTotal,
            detalles: detallesFinales,
            estado: ventaFinalizada ? 'Pagada' : venta.estado,
            ...(venta.esTrasladoCuenta ? { montoTrasladoPendiente: nuevoMontoTrasladoPendiente } : {}),
        });

        trasladosSnaps.forEach(snap => {
            if (!snap.exists()) return;
            const tData = snap.data() as TrasladoCuentaInterSucursal;
            const abonado = montosPorTraslado.get(snap.id) || 0;
            const nuevoPagado = (tData.montoPagadoEnDestino || 0) + abonado;
            const completamentePagado = nuevoPagado >= (tData.montoTrasladado || 0) - 0.01;
            transaction.update(snap.ref, {
                montoPagadoEnDestino: nuevoPagado,
                estadoCobro: completamentePagado ? 'pagado' : 'parcial',
                estadoIngresoOrigen: 'pendiente',
                estadoEgresoDestino: 'pendiente',
            });
        });

        // Actualizar contadores globales de ingresos
        if (metodoPago === 'Tarjeta') {
            sumarTarjetaACaja(transaction, generalesRef, abonoAplicadoAOtros + abonoAplicadoAMesas, abonoAplicadoAMonedas);
        } else {
            if (abonoAplicadoAOtros > 0) transaction.update(generalesRef, { totalEfectivo: increment(abonoAplicadoAOtros) });
            if (abonoAplicadoAMesas > 0) transaction.update(generalesRef, { totalMesas: increment(abonoAplicadoAMesas) });
            if (abonoAplicadoAMonedas > 0) transaction.update(generalesRef, { totalVentasMonedas: increment(abonoAplicadoAMonedas) });
        }
        
        // Si la venta estaba a crédito, descontar del contador de deuda global
        if (venta.estado === 'credito' && abonoAplicadoAMonedas > 0) {
            transaction.update(generalesRef, { totalMonedasCredito: increment(-abonoAplicadoAMonedas) });
        }

        const nuevoIdPago = (correlativoDoc.data()?.correlativo || 0) + 1;
        const pagoData: Omit<Pago, 'id'> = {
            idPago: nuevoIdPago,
            sucursalId: sucursalId,
            fecha: Timestamp.now(),
            idVenta: venta.idVenta,
            ventaDocId: ventaId,
            clienteNombre: venta.nombreCliente,
            montoTotalPagado: montoAbono,
            ventaTotal: venta.total,
            metodoPago: metodoPago,
            usuarioId,
            itemsSaldados,
        };
        transaction.set(doc(firestore, `sucursales/${sucursalId}/pagos`, nuevoIdPago.toString()), pagoData);
        transaction.set(correlativoPagosRef, { correlativo: nuevoIdPago }, { merge: true });

        registrarAuditoria(firestore, sucursalId, {
            usuarioId,
            categoria: 'ventas',
            accion: 'abono_registrado',
            titulo: `Abono a cuenta #${venta.idVenta}`,
            descripcion: `${venta.nombreCliente} - Abono de Q${montoAbono.toFixed(2)} (Saldo rest: Q${(venta.saldo - montoAbono).toFixed(2)}) (${metodoPago})`,
            detalles: {
                idVenta: venta.idVenta,
                ventaDocId: ventaId,
                cliente: venta.nombreCliente,
                montoAbonado: montoAbono,
                metodoDePago: metodoPago,
                saldoAnterior: venta.saldo,
                saldoRestante: venta.saldo - montoAbono,
            }
        }, transaction);
    });
}

/**
 * Procesa el pago de ítems específicos de una venta (Pendiente o Crédito).
 */
export async function procesarPagoVenta(
  firestore: Firestore, 
  sucursalId: string, 
  ventaId: string, 
  detalleIds: number[],
  metodoDePago: 'Efectivo' | 'Tarjeta',
  usuarioId: string
) {
    return runTransaction(firestore, async (transaction) => {
        const generalesRef = doc(firestore, `sucursales/${sucursalId}/generales`, 'actual');
        const ventaRef = doc(firestore, `sucursales/${sucursalId}/ventas`, ventaId);
        const correlativoPagosRef = doc(firestore, `sucursales/${sucursalId}/correlativos`, 'pagos');
        
        const [generalesSnap, ventaSnap, corrPagosSnap] = await Promise.all([
            transaction.get(generalesRef),
            transaction.get(ventaRef),
            transaction.get(correlativoPagosRef)
        ]);
        
        if (!ventaSnap.exists()) throw new Error("Venta no encontrada.");
        const ventaActual = ventaSnap.data() as Venta;
        let siguienteIdPago = (corrPagosSnap.data()?.correlativo || 0) + 1;

        let totalPagadoGlobal = 0;
        const resumenSaldados: Pago['itemsSaldados'] = [];

        let totalPagoEfectivoConsumo = 0, totalPagoEfectivoMesas = 0, totalPagoEfectivoMonedas = 0;
        let totalPagoTarjetaMonedas = 0, totalPagoTarjetaConsumo = 0, totalPagoTarjetaMesas = 0;

        const nuevosDetallesActual = ventaActual.detalles.map(detalle => {
            if (detalleIds.includes(detalle.idDetalle) && detalle.estado === 'Pendiente de pago') {
                const montoAPagar = detalle.saldo;
                totalPagadoGlobal += montoAPagar;
                
                resumenSaldados.push({
                    idDetalle: detalle.idDetalle,
                    nombreProducto: detalle.nombreProducto,
                    montoAplicado: montoAPagar,
                    subtotalItem: detalle.subtotal,
                    cantidad: detalle.cantidad,
                    esVirtual: !!detalle.esVirtual,
                    idProducto: detalle.idProducto
                });

                const esMesa = esAlquilerMesa(detalle.idProducto, detalle.nombreProducto);
                const esItemTraslado = Boolean(detalle.esTrasladoCuenta || ventaActual.esTrasladoCuenta);

                if (metodoDePago === 'Tarjeta') {
                    if (esItemTraslado) totalPagoTarjetaConsumo += montoAPagar;
                    else if (detalle.esVirtual) totalPagoTarjetaMonedas += montoAPagar;
                    else if (esMesa) totalPagoTarjetaMesas += montoAPagar;
                    else totalPagoTarjetaConsumo += montoAPagar;
                    
                    return { ...detalle, estado: 'Pagada', saldo: 0, pagadoTarjeta: (detalle.pagadoTarjeta || 0) + montoAPagar, metodoPago: (detalle.pagadoEfectivo > 0 ? 'Mixto' : 'Tarjeta') };
                } else {
                    if (esItemTraslado) totalPagoEfectivoConsumo += montoAPagar;
                    else if (detalle.esVirtual) totalPagoEfectivoMonedas += montoAPagar;
                    else if (esMesa) totalPagoEfectivoMesas += montoAPagar;
                    else totalPagoEfectivoConsumo += montoAPagar;
                    
                    return { ...detalle, estado: 'Pagada', saldo: 0, pagadoEfectivo: (detalle.pagadoEfectivo || 0) + montoAPagar, metodoPago: (detalle.pagadoTarjeta > 0 ? 'Mixto' : 'Efectivo') };
                }
            }
            return detalle;
        });

        const nuevoSaldoActual = nuevosDetallesActual.reduce((acc, item) => acc + item.saldo, 0);
        const nuevoMontoTrasladoPendiente = nuevosDetallesActual
            .filter(d => d.esTrasladoCuenta)
            .reduce((acc, d) => acc + (d.saldo || 0), 0);

        const montosPorTraslado = new Map<string, number>();
        resumenSaldados.forEach(it => {
            const detOrig = ventaActual.detalles.find(d => d.idDetalle === it.idDetalle);
            if (detOrig?.esTrasladoCuenta && detOrig.trasladoCuentaId && it.montoAplicado > 0) {
                montosPorTraslado.set(
                    detOrig.trasladoCuentaId,
                    (montosPorTraslado.get(detOrig.trasladoCuentaId) || 0) + it.montoAplicado
                );
            }
        });
        const trasladosSnaps = await Promise.all(
            Array.from(montosPorTraslado.keys()).map(tId =>
                transaction.get(doc(firestore, 'traslados_cuentas', tId))
            )
        );

        transaction.update(ventaRef, { 
            detalles: nuevosDetallesActual, 
            saldo: nuevoSaldoActual, 
            estado: nuevoSaldoActual < 0.01 ? 'Pagada' : ventaActual.estado,
            ...(ventaActual.esTrasladoCuenta ? { montoTrasladoPendiente: nuevoMontoTrasladoPendiente } : {}),
        });

        trasladosSnaps.forEach(snap => {
            if (!snap.exists()) return;
            const tData = snap.data() as TrasladoCuentaInterSucursal;
            const abonado = montosPorTraslado.get(snap.id) || 0;
            const nuevoPagado = (tData.montoPagadoEnDestino || 0) + abonado;
            const completamentePagado = nuevoPagado >= (tData.montoTrasladado || 0) - 0.01;
            transaction.update(snap.ref, {
                montoPagadoEnDestino: nuevoPagado,
                estadoCobro: completamentePagado ? 'pagado' : 'parcial',
                estadoIngresoOrigen: 'pendiente',
                estadoEgresoDestino: 'pendiente',
            });
        });
        
        // --- ACTUALIZAR GENERALES ---
        // Efectivo
        if (totalPagoEfectivoConsumo > 0) transaction.update(generalesRef, { totalEfectivo: increment(totalPagoEfectivoConsumo) });
        if (totalPagoEfectivoMesas > 0) transaction.update(generalesRef, { totalMesas: increment(totalPagoEfectivoMesas) });
        if (totalPagoEfectivoMonedas > 0) transaction.update(generalesRef, { totalVentasMonedas: increment(totalPagoEfectivoMonedas) });
        
        // Tarjeta
        const totalVentaTarjetaPeriodo = totalPagoTarjetaConsumo + totalPagoTarjetaMesas;
        if (totalVentaTarjetaPeriodo > 0) transaction.update(generalesRef, { totalVentasTarjeta: increment(totalVentaTarjetaPeriodo) });
        
        if (totalPagoTarjetaMonedas > 0) {
            transaction.update(generalesRef, { 
                totalMonedasTarjeta: increment(totalPagoTarjetaMonedas), 
                acumuladoMonedasTarjeta: increment(totalPagoTarjetaMonedas) 
            });
        }

        // Si la venta era a crédito, descontar la porción de monedas saldadas de la deuda global
        if (ventaActual.estado === 'credito') {
            const monedasSaldadasTotal = totalPagoEfectivoMonedas + totalPagoTarjetaMonedas;
            if (monedasSaldadasTotal > 0) {
                transaction.update(generalesRef, { totalMonedasCredito: increment(-monedasSaldadasTotal) });
            }
        }

        // Registrar documento de pago único
        if (totalPagadoGlobal > 0) {
            const pagoData: Omit<Pago, 'id'> = {
                idPago: siguienteIdPago,
                sucursalId: sucursalId,
                fecha: Timestamp.now(),
                idVenta: ventaActual.idVenta,
                ventaDocId: ventaId,
                clienteNombre: ventaActual.nombreCliente,
                montoTotalPagado: totalPagadoGlobal,
                ventaTotal: ventaActual.total,
                metodoPago: metodoDePago,
                usuarioId,
                itemsSaldados: resumenSaldados,
            };
            transaction.set(doc(firestore, `sucursales/${sucursalId}/pagos`, siguienteIdPago.toString()), pagoData);
            transaction.set(correlativoPagosRef, { correlativo: siguienteIdPago }, { merge: true });

            registrarAuditoria(firestore, sucursalId, {
                usuarioId,
                categoria: 'VENTAS',
                accion: 'VENTA_PAGAR',
                titulo: `Pago en venta #${ventaActual.idVenta}`,
                descripcion: `${ventaActual.nombreCliente} - Pago de Q${totalPagadoGlobal.toFixed(2)} (${metodoDePago})`,
                detalles: {
                    idVenta: ventaActual.idVenta,
                    ventaDocId: ventaId,
                    cliente: ventaActual.nombreCliente,
                    montoPagado: totalPagadoGlobal,
                    metodoPago: metodoDePago,
                    // Para saber después si el pago liquidó la cuenta o fue parcial.
                    totalVenta: ventaActual.total,
                    saldoRestante: nuevoSaldoActual,
                    itemsPagados: resumenSaldados.map(i => ({ idDetalle: i.idDetalle, nombre: i.nombreProducto, cantidad: i.cantidad, precio: i.cantidad ? (i.subtotalItem ?? 0) / i.cantidad : i.subtotalItem, monto: i.montoAplicado, subtotal: i.subtotalItem, saldo: 0 }))
                }
            }, transaction);
        }
    });
}

/**
 * Liquida una venta como consumo interno (cortesía).
 */
export async function liquidarComoConsumoInterno(
  firestore: Firestore,
  sucursalId: string,
  ventaDocId: string,
  usuarioId: string
) {
  const sid = validarSucursal(sucursalId);
  const ventaRef = doc(firestore, `sucursales/${sid}/ventas`, ventaDocId);
  
  await updateDoc(ventaRef, { 
    estado: 'Pagada', 
    saldo: 0, 
    metodoPago: 'Consumo Interno' 
  });

  await registrarAuditoria(firestore, sid, {
    usuarioId,
    categoria: 'VENTAS',
    accion: 'VENTA_PAGAR',
    titulo: `Liquidado como Consumo Interno`,
    descripcion: `Venta ID ${ventaDocId} liquidada como cortesía / consumo interno`,
    detalles: { ventaDocId, metodoPago: 'Consumo Interno' }
  });
}

/**
 * Cortesía de varias cuentas del mismo cliente a la vez (autorizada con su PIN): las liquida todas como consumo
 * interno en una sola transacción, con los mismos cambios que la cortesía de una cuenta, y deja un solo registro
 * con el reparto por venta. Si alguna falla, no se liquida ninguna.
 */
export async function liquidarVariasComoConsumoInterno(
  firestore: Firestore,
  sucursalId: string,
  ventaDocIds: string[],
  usuarioId: string
) {
  const sid = validarSucursal(sucursalId);
  if (ventaDocIds.length === 0) throw new Error('No hay cuentas para liquidar.');
  return runTransaction(firestore, async (transaction) => {
    const refs = ventaDocIds.map((id) => doc(firestore, `sucursales/${sid}/ventas`, id));
    const snaps = await Promise.all(refs.map((r) => transaction.get(r)));
    const ventas = snaps.map((sn) => {
      if (!sn.exists()) throw new Error('Una de las cuentas ya no existe.');
      return { ref: sn.ref, v: sn.data() as Venta };
    }).filter(({ v }) => (v.saldo || 0) > 0);
    if (ventas.length === 0) throw new Error('Las cuentas ya no tienen saldo pendiente.');

    for (const { ref } of ventas) transaction.update(ref, { estado: 'Pagada', saldo: 0, metodoPago: 'Consumo Interno' });

    const total = ventas.reduce((t, { v }) => t + (v.saldo || 0), 0);
    const nombreCliente = ventas[0].v.nombreCliente;
    registrarAuditoria(firestore, sid, {
      usuarioId,
      categoria: 'VENTAS',
      accion: 'VENTA_CONSUMO_INTERNO',
      titulo: ventas.length > 1 ? 'Cortesía de varias cuentas' : `Venta #${ventas[0].v.idVenta} liquidada como cortesía`,
      descripcion: `${nombreCliente} - ${ventas.length} ${ventas.length === 1 ? 'cuenta liquidada' : 'cuentas liquidadas'} como cortesía por Q${total.toFixed(2)}`,
      detalles: {
        clienteId: ventas[0].v.clienteId,
        nombreCliente,
        total,
        metodoPago: 'Consumo Interno',
        distribucion: ventas.map(({ v }) => ({ idVenta: v.idVenta, monto: v.saldo || 0, esCredito: v.estado === 'credito', saldoRestante: 0 })),
      },
    }, transaction);
    return { cuentas: ventas.length, total };
  });
}

/**
 * Pasa una venta pendiente al estado de crédito y actualiza el balance global de monedas si corresponde.
 */
export async function pasarVentaACredito(firestore: Firestore, sucursalId: string, ventaId: string, usuarioId?: string) {
    const sid = validarSucursal(sucursalId);
    return runTransaction(firestore, async (transaction) => {
        const ventaRef = doc(firestore, `sucursales/${sid}/ventas`, ventaId);
        const generalesRef = doc(firestore, `sucursales/${sid}/generales`, "actual");

        const [ventaDoc, generalesDoc] = await Promise.all([
            transaction.get(ventaRef),
            transaction.get(generalesRef)
        ]);

        if (!ventaDoc.exists()) throw new Error("La venta a mover a crédito no existe.");
        
        const venta = ventaDoc.data() as Venta;
        const saldoMonedas = venta.detalles
            .filter(d => d.esVirtual && !d.esTrasladoCuenta && !venta.esTrasladoCuenta)
            .reduce((acc, item) => acc + item.saldo, 0);

        if (saldoMonedas > 0) {
            transaction.update(generalesRef, {
                totalMonedasCredito: increment(saldoMonedas)
            });
        }
        
        transaction.update(ventaRef, { 
          estado: 'credito',
          fueCredito: true // Marcador persistente para el historial
        });

        registrarAuditoria(firestore, sid, {
          usuarioId: usuarioId || 'sistema',
          categoria: 'VENTAS',
          accion: 'VENTA_CREDITO',
          titulo: `Venta #${venta.idVenta} trasladada a crédito`,
          descripcion: `${venta.nombreCliente} - Saldo a crédito: Q${venta.saldo.toFixed(2)}`,
          detalles: {
            idVenta: venta.idVenta,
            ventaDocId: ventaId,
            cliente: venta.nombreCliente,
            saldoCredito: venta.saldo,
          }
        }, transaction);
    });
}

/**
 * Liquida una venta que estaba en estado de crédito completamente.
 * (Usado para pagos rápidos de saldo total).
 */
export async function liquidarVentaACredito(firestore: Firestore, sucursalId: string, ventaId: string, usuarioId: string) {
    const sid = validarSucursal(sucursalId);
    return runTransaction(firestore, async (transaction) => {
        const ventaRef = doc(firestore, `sucursales/${sid}/ventas`, ventaId);
        const generalesRef = doc(firestore, `sucursales/${sid}/generales`, "actual");
        const correlativoPagosRef = doc(firestore, `sucursales/${sid}/correlativos`, 'pagos');
        
        const [ventaSnap, generalesSnap, corrPagosSnap] = await Promise.all([
          transaction.get(ventaRef),
          transaction.get(generalesRef),
          transaction.get(correlativoPagosRef)
        ]);

        if (!ventaSnap.exists()) throw new Error("La venta a crédito no existe.");
        
        const venta = ventaSnap.data() as Venta;
        
        // Calcular saldos pendientes reales por tipo (ítems trasladados entran a consumo/efectivo local sin tocar tragamonedas de destino)
        const saldoMonedas = venta.detalles
            .filter(d => d.esVirtual && !d.esTrasladoCuenta && !venta.esTrasladoCuenta)
            .reduce((acc, item) => acc + item.saldo, 0);
        const saldoMesas = venta.detalles
            .filter(d => !d.esVirtual && !d.esTrasladoCuenta && !venta.esTrasladoCuenta && esAlquilerMesa(d.idProducto, d.nombreProducto))
            .reduce((acc, item) => acc + item.saldo, 0);
        const saldoConsumo = venta.detalles
            .filter(d => d.esTrasladoCuenta || venta.esTrasladoCuenta || (!d.esVirtual && !esAlquilerMesa(d.idProducto, d.nombreProducto)))
            .reduce((acc, item) => acc + item.saldo, 0);
        
        const totalALiquidar = saldoMonedas + saldoConsumo + saldoMesas;
        if (totalALiquidar <= 0) return { success: true };

        const montosPorTraslado = new Map<string, number>();
        for (const d of venta.detalles) {
            const tId = d.trasladoCuentaId || (venta.esTrasladoCuenta ? venta.trasladoCuentaId : undefined);
            if ((d.esTrasladoCuenta || venta.esTrasladoCuenta) && tId && d.saldo > 0) {
                montosPorTraslado.set(tId, (montosPorTraslado.get(tId) || 0) + d.saldo);
            }
        }
        const trasladosSnaps = await Promise.all(
            Array.from(montosPorTraslado.keys()).map(tId =>
                transaction.get(doc(firestore, 'traslados_cuentas', tId))
            )
        );

        // 1. Actualizar Contadores Globales
        transaction.update(generalesRef, {
            totalVentasMonedas: increment(saldoMonedas),
            totalEfectivo: increment(saldoConsumo),
            totalMesas: increment(saldoMesas),
            totalMonedasCredito: increment(-saldoMonedas),
        });
        
        // 2. Marcar Venta como Pagada
        transaction.update(ventaRef, {
            estado: 'Pagada',
            saldo: 0,
            metodoPago: 'Mixto',
            ...(venta.esTrasladoCuenta ? { montoTrasladoPendiente: 0 } : {}),
        });
        aplicarActualizacionTraslados(transaction, trasladosSnaps, montosPorTraslado);

        // 3. REGISTRAR EL PAGO
        const siguienteIdPago = (corrPagosSnap.data()?.correlativo || 0) + 1;
        const itemsSaldados = venta.detalles
            .filter(d => d.saldo > 0)
            .map(d => ({
                idDetalle: d.idDetalle,
                nombreProducto: d.nombreProducto,
                montoAplicado: d.saldo,
                subtotalItem: d.subtotal,
                cantidad: d.cantidad || 1,
                esVirtual: !!d.esVirtual,
                idProducto: d.idProducto
            }));

        const pagoData: Omit<Pago, 'id'> = {
            idPago: siguienteIdPago,
            sucursalId: sucursalId,
            fecha: Timestamp.now(),
            idVenta: venta.idVenta,
            ventaDocId: ventaId,
            clienteNombre: venta.nombreCliente,
            montoTotalPagado: totalALiquidar,
            ventaTotal: venta.total,
            metodoPago: 'Efectivo',
            usuarioId,
            itemsSaldados,
        };

        transaction.set(doc(firestore, `sucursales/${sid}/pagos`, siguienteIdPago.toString()), pagoData);
        transaction.set(correlativoPagosRef, { correlativo: siguienteIdPago }, { merge: true });

        registrarAuditoria(firestore, sid, {
            usuarioId,
            categoria: 'VENTAS',
            accion: 'VENTA_PAGAR',
            titulo: `Liquidación total de crédito #${venta.idVenta}`,
            descripcion: `${venta.nombreCliente} - Liquidación de deuda por Q${totalALiquidar.toFixed(2)}`,
            detalles: {
                idVenta: venta.idVenta,
                ventaDocId: ventaId,
                cliente: venta.nombreCliente,
                totalLiquidado: totalALiquidar
            }
        }, transaction);

        return { success: true };
    });
}

/**
 * Procesa un Pago Unificado: Liquida ítems de la venta principal y/o deudas de crédito en un solo proceso.
 */
export async function procesarPagoUnificado(
    firestore: Firestore,
    sucursalId: string,
    usuarioId: string,
    params: {
        ventaPrincipalId: string;
        detalleIdsVentaPrincipal: number[];
        incluirCredito: boolean;
        clienteId: string;
        metodoDePago: 'Efectivo' | 'Tarjeta';
    }
) {
    const sid = validarSucursal(sucursalId);
    const { ventaPrincipalId, detalleIdsVentaPrincipal, incluirCredito, clienteId, metodoDePago } = params;

    return runTransaction(firestore, async (transaction) => {
        const generalesRef = doc(firestore, `sucursales/${sid}/generales`, 'actual');
        const corrPagosRef = doc(firestore, `sucursales/${sid}/correlativos`, 'pagos');
        
        // 1. LECTURAS
        const [generalesSnap, corrPagosSnap, ventaPrincipalSnap] = await Promise.all([
            transaction.get(generalesRef),
            transaction.get(corrPagosRef),
            transaction.get(doc(firestore, `sucursales/${sid}/ventas`, ventaPrincipalId))
        ]);

        let ventasCreditoDocs: any[] = [];
        if (incluirCredito) {
            const q = query(
                collection(firestore, `sucursales/${sid}/ventas`),
                where("clienteId", "==", clienteId),
                where("estado", "==", "credito")
            );
            const snap = await getDocs(q);
            ventasCreditoDocs = snap.docs;
        }

        const ventaPrincipal = ventaPrincipalSnap.data() as Venta;
        const idsTrasladosUnificado = obtenerIdsTrasladosDeVentas([
            ventaPrincipal,
            ...ventasCreditoDocs.map((d) => d.data() as Venta),
        ]);
        const trasladosSnapsUnificado = await Promise.all(
            idsTrasladosUnificado.map((tId) =>
                transaction.get(doc(firestore, 'traslados_cuentas', tId))
            )
        );
        const montosPorTrasladoUnificado = new Map<string, number>();

        const grupoPagoId = `grp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        let siguienteIdPago = (corrPagosSnap.data()?.correlativo || 0) + 1;
        
        // --- PROCESAMIENTO VENTA PRINCIPAL ---
        const itemsAOperar = detalleIdsVentaPrincipal;

        let totalPagadoPrincipal = 0;
        let efeConsumo = 0, efeMesas = 0, efeMonedas = 0;
        let tarConsumo = 0, tarMesas = 0, tarMonedas = 0;
        const saldadosPrincipal: any[] = [];

        const nuevosDetallesPrincipal = ventaPrincipal.detalles.map(detalle => {
            if (itemsAOperar.includes(detalle.idDetalle) && detalle.estado !== 'Pagada' && detalle.saldo > 0) {
                const monto = detalle.saldo;
                totalPagadoPrincipal += monto;
                const tId = detalle.trasladoCuentaId || (ventaPrincipal.esTrasladoCuenta ? ventaPrincipal.trasladoCuentaId : undefined);
                if ((detalle.esTrasladoCuenta || ventaPrincipal.esTrasladoCuenta) && tId && monto > 0) {
                    montosPorTrasladoUnificado.set(tId, (montosPorTrasladoUnificado.get(tId) || 0) + monto);
                }
                saldadosPrincipal.push({
                    idDetalle: detalle.idDetalle, nombreProducto: detalle.nombreProducto, montoAplicado: monto, 
                    subtotalItem: detalle.subtotal, cantidad: detalle.cantidad, esVirtual: !!detalle.esVirtual, idProducto: detalle.idProducto,
                    idVenta: ventaPrincipal.idVenta
                });

                const esMesa = esAlquilerMesa(detalle.idProducto, detalle.nombreProducto);
                const esItemTraslado = Boolean(detalle.esTrasladoCuenta || ventaPrincipal.esTrasladoCuenta);
                if (metodoDePago === 'Tarjeta') {
                    if (esItemTraslado) tarConsumo += monto;
                    else if (detalle.esVirtual) tarMonedas += monto;
                    else if (esMesa) tarMesas += monto;
                    else tarConsumo += monto;
                    return { ...detalle, estado: 'Pagada', saldo: 0, pagadoTarjeta: (detalle.pagadoTarjeta || 0) + monto, metodoPago: (detalle.pagadoEfectivo > 0 ? 'Mixto' : 'Tarjeta') };
                } else {
                    if (esItemTraslado) efeConsumo += monto;
                    else if (detalle.esVirtual) efeMonedas += monto;
                    else if (esMesa) efeMesas += monto;
                    else efeConsumo += monto;
                    return { ...detalle, estado: 'Pagada', saldo: 0, pagadoEfectivo: (detalle.pagadoEfectivo || 0) + monto, metodoPago: (detalle.pagadoTarjeta > 0 ? 'Mixto' : 'Efectivo') };
                }
            }
            return detalle;
        });

        const nuevoSaldoPrincipal = nuevosDetallesPrincipal.reduce((acc, item) => acc + item.saldo, 0);
        const nuevoMontoTrasladoPrincipal = nuevosDetallesPrincipal
            .filter(d => d.esTrasladoCuenta)
            .reduce((acc, d) => acc + (d.saldo || 0), 0);
        transaction.update(ventaPrincipalSnap.ref, { 
            detalles: nuevosDetallesPrincipal, 
            saldo: nuevoSaldoPrincipal, 
            estado: nuevoSaldoPrincipal < 0.01 ? 'Pagada' : ventaPrincipal.estado,
            ...(ventaPrincipal.esTrasladoCuenta ? { montoTrasladoPendiente: nuevoMontoTrasladoPrincipal } : {}),
        });

        // --- PROCESAMIENTO VENTAS CRÉDITO ---
        const saldadosCredito: any[] = [];
        for (const vDoc of ventasCreditoDocs) {
            const vData = vDoc.data() as Venta;
            let totalPagadoVenta = 0;
            const saldadosVenta: any[] = [];

            const nuevosDetalles = vData.detalles.map(detalle => {
                if (detalle.estado !== 'Pagada' && detalle.saldo > 0) {
                    const monto = detalle.saldo;
                    totalPagadoVenta += monto;
                    const tId = detalle.trasladoCuentaId || (vData.esTrasladoCuenta ? vData.trasladoCuentaId : undefined);
                    if ((detalle.esTrasladoCuenta || vData.esTrasladoCuenta) && tId && monto > 0) {
                        montosPorTrasladoUnificado.set(tId, (montosPorTrasladoUnificado.get(tId) || 0) + monto);
                    }
                    saldadosVenta.push({
                        idDetalle: detalle.idDetalle, nombreProducto: detalle.nombreProducto, montoAplicado: monto,
                        subtotalItem: detalle.subtotal, cantidad: detalle.cantidad, esVirtual: !!detalle.esVirtual, idProducto: detalle.idProducto,
                        idVenta: vData.idVenta
                    });

                    const esMesa = esAlquilerMesa(detalle.idProducto, detalle.nombreProducto);
                    const esItemTraslado = Boolean(detalle.esTrasladoCuenta || vData.esTrasladoCuenta);
                    if (metodoDePago === 'Tarjeta') {
                        if (esItemTraslado) tarConsumo += monto;
                        else if (detalle.esVirtual) tarMonedas += monto;
                        else if (esMesa) tarMesas += monto;
                        else tarConsumo += monto;
                        return { ...detalle, estado: 'Pagada', saldo: 0, pagadoTarjeta: (detalle.pagadoTarjeta || 0) + monto, metodoPago: (detalle.pagadoEfectivo > 0 ? 'Mixto' : 'Tarjeta') };
                    } else {
                        if (esItemTraslado) efeConsumo += monto;
                        else if (detalle.esVirtual) efeMonedas += monto;
                        else if (esMesa) efeMesas += monto;
                        else efeConsumo += monto;
                        return { ...detalle, estado: 'Pagada', saldo: 0, pagadoEfectivo: (detalle.pagadoEfectivo || 0) + monto, metodoPago: (detalle.pagadoTarjeta > 0 ? 'Mixto' : 'Efectivo') };
                    }
                }
                return detalle;
            });

            // Restar del contador global de monedas a crédito (solo monedas locales de esta sucursal)
            const monedasLiquidadasVenta = vData.detalles
                .filter(d => d.esVirtual && !d.esTrasladoCuenta && !vData.esTrasladoCuenta)
                .reduce((acc, d) => acc + d.saldo, 0);
            if (monedasLiquidadasVenta > 0) {
                transaction.update(generalesRef, { totalMonedasCredito: increment(-monedasLiquidadasVenta) });
            }

            transaction.update(vDoc.ref as DocumentReference, {
                detalles: nuevosDetalles,
                saldo: 0,
                estado: 'Pagada',
                metodoPago: metodoDePago,
                ...(vData.esTrasladoCuenta ? { montoTrasladoPendiente: 0 } : {}),
            });

            // Registrar Pago para esta venta de crédito
            const idP = siguienteIdPago++;
            transaction.set(doc(firestore, `sucursales/${sid}/pagos`, idP.toString()), {
                idPago: idP, sucursalId: sid, fecha: Timestamp.now(), idVenta: vData.idVenta, ventaDocId: vDoc.id,
                clienteNombre: vData.nombreCliente, montoTotalPagado: totalPagadoVenta, ventaTotal: vData.total, 
                metodoPago: metodoDePago, usuarioId, itemsSaldados: saldadosVenta, grupoPagoId
            });
            saldadosCredito.push(...saldadosVenta);
        }

        aplicarActualizacionTraslados(transaction, trasladosSnapsUnificado, montosPorTrasladoUnificado);

        // --- ACTUALIZAR GENERALES Y REGISTRAR PAGO PRINCIPAL ---
        if (totalPagadoPrincipal > 0) {
            const idP = siguienteIdPago++;
            transaction.set(doc(firestore, `sucursales/${sid}/pagos`, idP.toString()), {
                idPago: idP, sucursalId: sid, fecha: Timestamp.now(), idVenta: ventaPrincipal.idVenta, ventaDocId: ventaPrincipalId,
                clienteNombre: ventaPrincipal.nombreCliente, montoTotalPagado: totalPagadoPrincipal, ventaTotal: ventaPrincipal.total,
                metodoPago: metodoDePago, usuarioId, itemsSaldados: saldadosPrincipal, grupoPagoId
            });
        }

        // Actualizar contadores globales con lo acumulado de todas las ventas procesadas
        if (efeConsumo > 0) transaction.update(generalesRef, { totalEfectivo: increment(efeConsumo) });
        if (efeMesas > 0) transaction.update(generalesRef, { totalMesas: increment(efeMesas) });
        if (efeMonedas > 0) transaction.update(generalesRef, { totalVentasMonedas: increment(efeMonedas) });
        
        const totalTarPeriodo = tarConsumo + tarMesas;
        if (totalTarPeriodo > 0) transaction.update(generalesRef, { totalVentasTarjeta: increment(totalTarPeriodo) });
        if (tarMonedas > 0) {
            transaction.update(generalesRef, { 
                totalMonedasTarjeta: increment(tarMonedas), 
                acumuladoMonedasTarjeta: increment(tarMonedas) 
            });
        }

        transaction.set(corrPagosRef, { correlativo: siguienteIdPago - 1 }, { merge: true });

        registrarAuditoria(firestore, sid, {
            usuarioId,
            categoria: 'VENTAS',
            accion: 'VENTA_PAGAR',
            titulo: `Pago unificado venta #${ventaPrincipal.idVenta}`,
            descripcion: `${ventaPrincipal.nombreCliente} - Total pagado: Q${(tarConsumo + efeConsumo + tarMesas + efeMesas + tarMonedas + efeMonedas).toFixed(2)} (${metodoDePago})`,
            detalles: {
                ventaPrincipalId,
                clienteId,
                metodoDePago,
                cliente: ventaPrincipal.nombreCliente,
                idVenta: ventaPrincipal.idVenta,
                totalPagadoPrincipal,
                ventasCreditoAfectadas: ventasCreditoDocs.length,
                totalVenta: ventaPrincipal.total,
                saldoRestante: nuevoSaldoPrincipal,
                montoPagado: [...saldadosPrincipal, ...saldadosCredito].reduce((t, i) => t + (i.montoAplicado || 0), 0),
                // Lo que se pagó, producto por producto (con su cuenta si viene de crédito).
                itemsPagados: [...saldadosPrincipal, ...saldadosCredito].map((i) => ({
                    nombre: i.idVenta !== ventaPrincipal.idVenta ? `${i.nombreProducto} · cuenta #${i.idVenta}` : i.nombreProducto,
                    idDetalle: i.idDetalle, cantidad: i.cantidad, precio: i.cantidad ? i.subtotalItem / i.cantidad : i.subtotalItem,
                    monto: i.montoAplicado, subtotal: i.subtotalItem, saldo: 0,
                })),
            }
        }, transaction);
    });
}

/**
 * Registra un abono a la cuenta general del cliente con distribución en cascada:
 * 1. Liquida o abona a la cuenta abierta/pendiente actual (si existe).
 * 2. Si hay saldo restante del abono, se distribuye en orden cronológico sobre las ventas a crédito pendientes.
 * Todo se procesa de forma transaccional y atómica en Firestore.
 */
export async function registrarAbonoGeneral(
    firestore: Firestore,
    sucursalId: string,
    usuarioId: string,
    params: {
        clienteId: string;
        montoAbono: number;
        ventaPrincipalId?: string | null;
        ventaCreditoId?: string | null;
        metodoDePago?: 'Efectivo' | 'Tarjeta';
    }
) {
    if (!usuarioId) throw new Error("Se requiere un ID de usuario para registrar un abono.");
    const sid = validarSucursal(sucursalId);
    const { clienteId, montoAbono, ventaPrincipalId, ventaCreditoId, metodoDePago = 'Efectivo' } = params;

    if (montoAbono <= 0) throw new Error("El monto del abono debe ser mayor a cero.");

    return runTransaction(firestore, async (transaction) => {
        const generalesRef = doc(firestore, `sucursales/${sid}/generales`, 'actual');
        const corrPagosRef = doc(firestore, `sucursales/${sid}/correlativos`, 'pagos');

        // 1. Obtener todas las ventas a crédito del cliente
        const qCredito = query(
            collection(firestore, `sucursales/${sid}/ventas`),
            where("clienteId", "==", clienteId),
            where("estado", "==", "credito")
        );
        const creditSnap = await getDocs(qCredito);

        const ventaPrincipalRef = ventaPrincipalId ? doc(firestore, `sucursales/${sid}/ventas`, ventaPrincipalId) : null;
        const ventaCreditoRef = ventaCreditoId ? doc(firestore, `sucursales/${sid}/ventas`, ventaCreditoId) : null;

        // FASE DE LECTURA (Todas las lecturas antes de cualquier escritura)
        const [generalesDoc, corrPagosDoc, ventaPrincipalDoc, ventaCreditoDoc] = await Promise.all([
            transaction.get(generalesRef),
            transaction.get(corrPagosRef),
            ventaPrincipalRef ? transaction.get(ventaPrincipalRef) : Promise.resolve(null),
            ventaCreditoRef ? transaction.get(ventaCreditoRef) : Promise.resolve(null)
        ]);

        const creditDocsMap = new Map<string, any>();
        for (const d of creditSnap.docs) {
            if (d.id === ventaCreditoId && ventaCreditoDoc) {
                creditDocsMap.set(d.id, ventaCreditoDoc);
            } else {
                const docSnap = await transaction.get(d.ref);
                creditDocsMap.set(d.id, docSnap);
            }
        }

        // Ordenar las ventas de crédito: primero traslados de otras sucursales, luego cronológicamente (más antigua primero)
        const creditDocsSorted = Array.from(creditDocsMap.values())
            .filter(d => d.exists() && (d.data() as Venta).saldo > 0)
            .sort((a, b) => {
                const vA = a.data() as Venta;
                const vB = b.data() as Venta;
                const trasA = esVentaConTraslado(vA) ? 0 : 1;
                const trasB = esVentaConTraslado(vB) ? 0 : 1;
                if (trasA !== trasB) return trasA - trasB;
                const tA = vA.fecha instanceof Timestamp ? vA.fecha.toDate().getTime() : new Date(vA.fecha).getTime();
                const tB = vB.fecha instanceof Timestamp ? vB.fecha.toDate().getTime() : new Date(vB.fecha).getTime();
                return tA - tB;
            });

        // Leer todos los documentos de traslados_cuentas referenciados (en fase de lectura)
        const idsTrasladosGeneral = obtenerIdsTrasladosDeVentas([
            ventaPrincipalDoc?.exists() ? (ventaPrincipalDoc.data() as Venta) : null,
            ventaCreditoDoc?.exists() ? (ventaCreditoDoc.data() as Venta) : null,
            ...creditDocsSorted.map(d => d.data() as Venta),
        ]);
        const trasladosSnapsGeneral = await Promise.all(
            idsTrasladosGeneral.map(tId =>
                transaction.get(doc(firestore, 'traslados_cuentas', tId))
            )
        );
        const montosPorTrasladoGeneral = new Map<string, number>();

        // Calcular deuda total disponible
        let saldoTotalDisponible = 0;
        let ventaPrincipalData: Venta | null = null;
        if (ventaPrincipalDoc && ventaPrincipalDoc.exists()) {
            ventaPrincipalData = ventaPrincipalDoc.data() as Venta;
            if (ventaPrincipalData.estado !== 'Pagada') {
                saldoTotalDisponible += ventaPrincipalData.saldo;
            }
        }
        for (const cd of creditDocsSorted) {
            if (!ventaPrincipalDoc || cd.id !== ventaPrincipalDoc.id) {
                saldoTotalDisponible += (cd.data() as Venta).saldo;
            }
        }

        if (montoAbono > saldoTotalDisponible + 0.05) {
            throw new Error(`El abono (Q${montoAbono.toFixed(2)}) excede la deuda total del cliente (Q${saldoTotalDisponible.toFixed(2)}).`);
        }

        const grupoPagoId = `grp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        let abonoRestante = montoAbono;
        let siguienteIdPago = (corrPagosDoc.data()?.correlativo || 0) + 1;

        let totalEfectivoSum = 0;
        let totalMesasSum = 0;
        let totalMonedasSum = 0;
        let totalMonedasCreditoRestar = 0;

        // A qué cuentas fue el dinero, para que el movimiento muestre el reparto.
        const distribucion: { idVenta: number; monto: number; esCredito: boolean; saldoRestante: number }[] = [];
        let nombreCliente = '';

        // Procesa el abono sobre los detalles de una venta
        const procesarVentaConAbono = (ventaDocSnap: any, esCredito: boolean) => {
            if (abonoRestante <= 0) return;
            const venta = ventaDocSnap.data() as Venta;
            if (venta.saldo <= 0) return;

            const montoParaVenta = Math.min(venta.saldo, abonoRestante);
            let montoLocalRestante = montoParaVenta;
            const itemsSaldados: Pago['itemsSaldados'] = [];

            const detallesOriginales = venta.detalles;
            const detallesActualizadosMap = new Map<number, DetalleVenta>();
            detallesOriginales.forEach(d => detallesActualizadosMap.set(d.idDetalle, { ...d }));

            const detallesPendientes = detallesOriginales.filter(d => d.saldo > 0);
            const ordenarConPrioridadTraslado = (lista: DetalleVenta[]) => [
                ...lista.filter(d => d.esTrasladoCuenta),
                ...lista.filter(d => !d.esTrasladoCuenta),
            ];
            const detallesMonedas = ordenarConPrioridadTraslado(detallesPendientes.filter(d => d.esVirtual));
            const detallesTiempo = ordenarConPrioridadTraslado(detallesPendientes.filter(d => !d.esVirtual && esAlquilerMesa(d.idProducto, d.nombreProducto)));
            const detallesConsumo = ordenarConPrioridadTraslado(detallesPendientes.filter(d => !d.esVirtual && !esAlquilerMesa(d.idProducto, d.nombreProducto)));
            const detallesOrdenados = [
                ...detallesPendientes.filter(d => d.esTrasladoCuenta),
                ...detallesMonedas.filter(d => !d.esTrasladoCuenta),
                ...detallesTiempo.filter(d => !d.esTrasladoCuenta),
                ...detallesConsumo.filter(d => !d.esTrasladoCuenta),
            ];

            const aplicarDetalle = (detalle: DetalleVenta) => {
                if (montoLocalRestante <= 0) return detalle;
                const montoAplicar = Math.min(detalle.saldo, montoLocalRestante);

                const esItemTraslado = Boolean(detalle.esTrasladoCuenta || venta.esTrasladoCuenta);
                if (esItemTraslado) {
                    totalEfectivoSum += montoAplicar;
                } else if (detalle.esVirtual) {
                    totalMonedasSum += montoAplicar;
                    if (esCredito) totalMonedasCreditoRestar += montoAplicar;
                } else if (esAlquilerMesa(detalle.idProducto, detalle.nombreProducto)) {
                    totalMesasSum += montoAplicar;
                } else {
                    totalEfectivoSum += montoAplicar;
                }

                const tId = detalle.trasladoCuentaId || (venta.esTrasladoCuenta ? venta.trasladoCuentaId : undefined);
                if ((detalle.esTrasladoCuenta || venta.esTrasladoCuenta) && tId && montoAplicar > 0) {
                    montosPorTrasladoGeneral.set(tId, (montosPorTrasladoGeneral.get(tId) || 0) + montoAplicar);
                }

                itemsSaldados.push({
                    idDetalle: detalle.idDetalle,
                    nombreProducto: detalle.nombreProducto,
                    montoAplicado: montoAplicar,
                    subtotalItem: detalle.subtotal,
                    cantidad: detalle.cantidad || 1,
                    esVirtual: !!detalle.esVirtual,
                    idProducto: detalle.idProducto,
                    idVenta: venta.idVenta
                });

                const nuevoSaldoDetalle = detalle.saldo - montoAplicar;
                montoLocalRestante -= montoAplicar;
                const pagadoConOtro = (metodoDePago === 'Tarjeta' ? detalle.pagadoEfectivo : detalle.pagadoTarjeta) || 0;
                const metodoPagoItem = pagadoConOtro > 0 ? 'Mixto' : metodoDePago;

                return {
                    ...detalle,
                    saldo: nuevoSaldoDetalle,
                    pagadoEfectivo: metodoDePago === 'Efectivo' ? (detalle.pagadoEfectivo || 0) + montoAplicar : (detalle.pagadoEfectivo || 0),
                    pagadoTarjeta: metodoDePago === 'Tarjeta' ? (detalle.pagadoTarjeta || 0) + montoAplicar : (detalle.pagadoTarjeta || 0),
                    estado: nuevoSaldoDetalle < 0.01 ? 'Pagada' : 'Pendiente de pago',
                    metodoPago: nuevoSaldoDetalle < 0.01 ? metodoPagoItem : detalle.metodoPago,
                } as DetalleVenta;
            };

            detallesOrdenados.forEach(d => {
                if (montoLocalRestante > 0) {
                    const det = detallesActualizadosMap.get(d.idDetalle);
                    if (det) detallesActualizadosMap.set(d.idDetalle, aplicarDetalle(det));
                }
            });

            const detallesFinales = detallesOriginales.map(orig => detallesActualizadosMap.get(orig.idDetalle) || orig);
            const nuevoSaldoTotal = detallesFinales.reduce((acc, item) => acc + item.saldo, 0);
            const ventaFinalizada = nuevoSaldoTotal < 0.01;
            const nuevoMontoTrasladoPendiente = detallesFinales
                .filter(d => d.esTrasladoCuenta)
                .reduce((acc, d) => acc + (d.saldo || 0), 0);

            transaction.update(ventaDocSnap.ref as DocumentReference, {
                saldo: nuevoSaldoTotal,
                detalles: detallesFinales,
                estado: ventaFinalizada ? 'Pagada' : venta.estado,
                ...(venta.esTrasladoCuenta ? { montoTrasladoPendiente: nuevoMontoTrasladoPendiente } : {}),
            });

            // Registrar comprobante de Pago para esta venta
            const idPagoActual = siguienteIdPago++;
            const pagoData: Omit<Pago, 'id'> = {
                idPago: idPagoActual,
                sucursalId: sid,
                fecha: Timestamp.now(),
                idVenta: venta.idVenta,
                ventaDocId: ventaDocSnap.id,
                clienteNombre: venta.nombreCliente,
                montoTotalPagado: montoParaVenta,
                ventaTotal: venta.total,
                metodoPago: metodoDePago,
                usuarioId,
                itemsSaldados,
                grupoPagoId,
                totalOperacion: montoAbono,
            };
            transaction.set(doc(firestore, `sucursales/${sid}/pagos`, idPagoActual.toString()), pagoData);

            distribucion.push({ idVenta: venta.idVenta, monto: montoParaVenta, esCredito, saldoRestante: nuevoSaldoTotal });
            if (!nombreCliente) nombreCliente = venta.nombreCliente || '';
            abonoRestante -= montoParaVenta;
        };

        const ventasProcesadasIds = new Set<string>();

        // 1. PRIORIDAD ABSOLUTA: Cuentas trasladadas de otras sucursales (primero entre abiertas y créditos)
        const cuentasTrasladadas: { snap: any; esCredito: boolean }[] = [];
        if (ventaPrincipalDoc && ventaPrincipalDoc.exists() && esVentaConTraslado(ventaPrincipalDoc.data() as Venta)) {
            cuentasTrasladadas.push({
                snap: ventaPrincipalDoc,
                esCredito: (ventaPrincipalDoc.data() as Venta).estado === 'credito',
            });
        }
        for (const creditDocSnap of creditDocsSorted) {
            if (ventaPrincipalDoc && creditDocSnap.id === ventaPrincipalDoc.id) continue;
            if (esVentaConTraslado(creditDocSnap.data() as Venta)) {
                cuentasTrasladadas.push({ snap: creditDocSnap, esCredito: true });
            }
        }
        for (const item of cuentasTrasladadas) {
            if (abonoRestante <= 0) break;
            if (ventasProcesadasIds.has(item.snap.id)) continue;
            procesarVentaConAbono(item.snap, item.esCredito);
            ventasProcesadasIds.add(item.snap.id);
        }

        // 2. Aplicar a la venta principal local (cuenta abierta / pendiente)
        if (abonoRestante > 0 && ventaPrincipalDoc && ventaPrincipalDoc.exists() && !ventasProcesadasIds.has(ventaPrincipalDoc.id)) {
            procesarVentaConAbono(ventaPrincipalDoc, (ventaPrincipalDoc.data() as Venta).estado === 'credito');
            ventasProcesadasIds.add(ventaPrincipalDoc.id);
        }

        // 3. Si se abrió desde una venta a crédito específica y no había venta principal
        if (abonoRestante > 0 && !ventaPrincipalDoc && ventaCreditoDoc && ventaCreditoDoc.exists() && !ventasProcesadasIds.has(ventaCreditoDoc.id)) {
            procesarVentaConAbono(ventaCreditoDoc, true);
            ventasProcesadasIds.add(ventaCreditoDoc.id);
        }

        // 4. Si aún queda dinero del abono, distribuir en las ventas a crédito locales cronológicamente
        for (const creditDocSnap of creditDocsSorted) {
            if (abonoRestante <= 0) break;
            if (ventasProcesadasIds.has(creditDocSnap.id)) continue;
            procesarVentaConAbono(creditDocSnap, true);
            ventasProcesadasIds.add(creditDocSnap.id);
        }

        // Sincronizar traslados_cuentas para que aparezcan inmediatamente en ambos Cuadres Semanales
        aplicarActualizacionTraslados(transaction, trasladosSnapsGeneral, montosPorTrasladoGeneral);

        // Actualizar contadores globales de caja
        if (metodoDePago === 'Tarjeta') {
            sumarTarjetaACaja(transaction, generalesRef, totalEfectivoSum + totalMesasSum, totalMonedasSum);
        } else {
            if (totalEfectivoSum > 0) transaction.update(generalesRef, { totalEfectivo: increment(totalEfectivoSum) });
            if (totalMesasSum > 0) transaction.update(generalesRef, { totalMesas: increment(totalMesasSum) });
            if (totalMonedasSum > 0) transaction.update(generalesRef, { totalVentasMonedas: increment(totalMonedasSum) });
        }
        if (totalMonedasCreditoRestar > 0) {
            transaction.update(generalesRef, { totalMonedasCredito: increment(-totalMonedasCreditoRestar) });
        }

        transaction.set(corrPagosRef, { correlativo: siguienteIdPago - 1 }, { merge: true });

        registrarAuditoria(firestore, sid, {
            usuarioId,
            categoria: 'VENTAS',
            accion: 'VENTA_ABONAR',
            titulo: `Abono general a cuenta`,
            descripcion: `Abono de Q${montoAbono.toFixed(2)} de ${nombreCliente || `cliente ${clienteId}`} repartido en ${distribucion.length} ${distribucion.length === 1 ? 'cuenta' : 'cuentas'} (${metodoDePago})`,
            detalles: {
                clienteId,
                nombreCliente: nombreCliente || null,
                idVenta: distribucion[0]?.idVenta ?? null,
                montoAbono,
                montoAbonado: montoAbono,
                metodoDePago,
                ventaPrincipalId: ventaPrincipalId || null,
                distribucion,
            }
        }, transaction);

        return { success: true, montoAbonado: montoAbono };
    });
}

