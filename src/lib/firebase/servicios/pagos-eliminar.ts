'use client';

import { doc, runTransaction, Firestore, increment, collection, query, where, getDocs } from 'firebase/firestore';
import type { Venta, DetalleVenta, Pago, Generales, TrasladoCuentaInterSucursal } from '@/lib/tipos';
import { validarSucursal, toDate } from './utils';
import { registrarAuditoria } from './auditoria';

const esAlquilerMesa = (idProducto = '', nombre = '') =>
  idProducto.startsWith('mesa-') || idProducto.startsWith('division-mesa-') || nombre.includes('Mesa #') || nombre.includes('Consola #');

const metodoDetalle = (e: number, t: number): DetalleVenta['metodoPago'] =>
  e > 0.009 && t > 0.009 ? 'Mixto' : e > 0.009 ? 'Efectivo' : t > 0.009 ? 'Tarjeta' : null;

/**
 * Elimina uno o varios pagos (un mismo cobro) y deja todo como estaba antes de cobrarlos:
 * los productos vuelven a tener saldo, la venta vuelve a quedar pendiente (o a crédito si lo era),
 * se restan de la caja del turno y se descuentan de los traslados de cuenta.
 * Solo pagos del turno actual: la caja de un turno cerrado ya se cuadró.
 */
export async function eliminarPagos(firestore: Firestore, sucursalId: string, pagoDocIds: string[], usuarioId: string) {
  const sid = validarSucursal(sucursalId);
  if (!usuarioId) throw new Error('Se requiere un usuario para eliminar un pago.');
  if (!pagoDocIds.length) return;
  const pagoRefs = pagoDocIds.map((id) => doc(firestore, `sucursales/${sid}/pagos`, id));

  return runTransaction(firestore, async (tx) => {
    const generalesRef = doc(firestore, `sucursales/${sid}/generales`, 'actual');
    const [gSnap, ...pSnaps] = await Promise.all([tx.get(generalesRef), ...pagoRefs.map((r) => tx.get(r))]);
    const inicioTurno = gSnap.exists() ? toDate((gSnap.data() as Generales).fechaInicioPeriodo) : null;

    const pagos = pSnaps.map((s) => {
      if (!s.exists()) throw new Error('Este pago ya no existe.');
      const p = { ...(s.data() as Pago), id: s.id };
      if (inicioTurno && toDate(p.fecha) < inicioTurno) throw new Error(`El pago #${p.idPago} es de un turno ya cerrado; solo se pueden eliminar pagos del turno actual.`);
      if (p.metodoPago !== 'Consumo Interno' && !p.itemsSaldados?.length) throw new Error(`El pago #${p.idPago} no guarda qué productos cubrió; no se puede revertir con seguridad.`);
      return p;
    });

    const ventaIds = [...new Set(pagos.map((p) => p.ventaDocId))];
    // Lecturas fuera de la transacción (consultas): los demás pagos de cada venta y las mesas que la usan de prepago.
    const otrosPorVenta = new Map<string, Pago[]>();
    for (const vId of ventaIds) {
      const snap = await getDocs(query(collection(firestore, `sucursales/${sid}/pagos`), where('ventaDocId', '==', vId)));
      otrosPorVenta.set(vId, snap.docs.filter((d) => !pagoDocIds.includes(d.id)).map((d) => d.data() as Pago));
      const mesas = await getDocs(query(collection(firestore, `sucursales/${sid}/mesas_de_billar`), where('idVentaPrepagada', '==', vId)));
      const abierta = mesas.docs.find((m) => m.data().estado === 'ocupado');
      if (abierta) throw new Error(`Este pago es el prepago de la mesa #${abierta.data().numeroMesa}, que sigue abierta. Ciérrala antes de eliminarlo.`);
    }

    const ventaSnaps = await Promise.all(ventaIds.map((id) => tx.get(doc(firestore, `sucursales/${sid}/ventas`, id))));
    const ventas = new Map<string, Venta>();
    ventaSnaps.forEach((s, i) => {
      if (!s.exists()) throw new Error('La venta de este pago ya no existe.');
      ventas.set(ventaIds[i], s.data() as Venta);
    });

    // Montos devueltos a cada traslado de cuenta entre sucursales.
    const porTraslado = new Map<string, number>();
    const caja = { totalEfectivo: 0, totalMesas: 0, totalVentasMonedas: 0, totalVentasTarjeta: 0, totalMonedasTarjeta: 0, totalMonedasCredito: 0 };

    const detallesPorVenta = new Map<string, DetalleVenta[]>();
    for (const p of pagos) {
      const v = ventas.get(p.ventaDocId)!;
      const detalles = detallesPorVenta.get(p.ventaDocId) ?? v.detalles.map((d) => ({ ...d }));
      detallesPorVenta.set(p.ventaDocId, detalles);
      const tarjeta = p.metodoPago === 'Tarjeta';
      const credito = v.estado === 'credito' || (v.estado === 'Pagada' && !!v.fueCredito);

      for (const it of p.itemsSaldados || []) {
        const m = it.montoAplicado || 0;
        const d = detalles.find((x) => x.idDetalle === it.idDetalle);
        if (d) {
          d.saldo = Math.min((d.saldo || 0) + m, d.subtotal ?? Infinity);
          if (p.metodoPago !== 'Consumo Interno') {
            if (tarjeta) d.pagadoTarjeta = Math.max(0, (d.pagadoTarjeta || 0) - m);
            else d.pagadoEfectivo = Math.max(0, (d.pagadoEfectivo || 0) - m);
          }
          d.estado = 'Pendiente de pago';
          d.metodoPago = metodoDetalle(d.pagadoEfectivo || 0, d.pagadoTarjeta || 0);
          if (d.esTrasladoCuenta && d.trasladoCuentaId) porTraslado.set(d.trasladoCuentaId, (porTraslado.get(d.trasladoCuentaId) || 0) + m);
        }
        if (p.metodoPago === 'Consumo Interno') continue;
        const virtual = !!(it.esVirtual ?? d?.esVirtual);
        const traslado = !!(d?.esTrasladoCuenta || v.esTrasladoCuenta);
        if (credito && virtual) caja.totalMonedasCredito += m;
        if (tarjeta) {
          if (virtual && !traslado) caja.totalMonedasTarjeta += m;
          else caja.totalVentasTarjeta += m;
        } else if (traslado) caja.totalEfectivo += m;
        else if (virtual) caja.totalVentasMonedas += m;
        else if (esAlquilerMesa(it.idProducto || d?.idProducto, it.nombreProducto)) caja.totalMesas += m;
        else caja.totalEfectivo += m;
      }
    }

    const trasladoSnaps = await Promise.all([...porTraslado.keys()].map((id) => tx.get(doc(firestore, 'traslados_cuentas', id))));

    // --- Escrituras ---
    for (const vId of ventaIds) {
      const v = ventas.get(vId)!;
      const detalles = detallesPorVenta.get(vId)!;
      const restantes = otrosPorVenta.get(vId)!;
      const metodos = new Set(restantes.map((p) => p.metodoPago));
      const credito = v.estado === 'credito' || (v.estado === 'Pagada' && !!v.fueCredito);
      tx.update(doc(firestore, `sucursales/${sid}/ventas`, vId), {
        detalles,
        saldo: detalles.reduce((s, d) => s + (d.saldo || 0), 0),
        estado: credito ? 'credito' : 'Pendiente de pago',
        metodoPago: metodos.size === 0 ? null : metodos.size === 1 ? [...metodos][0] : 'Mixto',
        ...(v.esTrasladoCuenta ? { montoTrasladoPendiente: detalles.filter((d) => d.esTrasladoCuenta).reduce((s, d) => s + (d.saldo || 0), 0) } : {}),
      });
    }

    trasladoSnaps.forEach((s) => {
      if (!s.exists()) return;
      const t = s.data() as TrasladoCuentaInterSucursal;
      const pagado = Math.max(0, (t.montoPagadoEnDestino || 0) - (porTraslado.get(s.id) || 0));
      tx.update(s.ref, { montoPagadoEnDestino: pagado, estadoCobro: pagado < 0.01 ? 'pendiente' : 'parcial' });
    });

    const { totalMonedasCredito, totalMonedasTarjeta, ...resto } = caja;
    const cambios: Record<string, any> = {};
    Object.entries(resto).forEach(([k, val]) => { if (val > 0) cambios[k] = increment(-val); });
    if (totalMonedasTarjeta > 0) { cambios.totalMonedasTarjeta = increment(-totalMonedasTarjeta); cambios.acumuladoMonedasTarjeta = increment(-totalMonedasTarjeta); }
    if (totalMonedasCredito > 0) cambios.totalMonedasCredito = increment(totalMonedasCredito);
    if (Object.keys(cambios).length) tx.update(generalesRef, cambios);

    pagoRefs.forEach((r) => tx.delete(r));

    const total = pagos.reduce((s, p) => s + (p.montoTotalPagado || 0), 0);
    const ids = pagos.map((p) => `#${p.idPago}`).join(', ');
    registrarAuditoria(firestore, sid, {
      usuarioId,
      categoria: 'ventas',
      accion: 'pago_eliminado',
      titulo: `Pago ${ids} eliminado`,
      descripcion: `${pagos[0].clienteNombre} · ${pagos[0].metodoPago} Q${total.toFixed(2)} revertido; la venta vuelve a quedar con saldo.`,
      detalles: { pagos: pagos.map((p) => ({ idPago: p.idPago, idVenta: p.idVenta, ventaDocId: p.ventaDocId, metodoPago: p.metodoPago, monto: p.montoTotalPagado, items: p.itemsSaldados })), caja },
    }, tx);
  });
}
