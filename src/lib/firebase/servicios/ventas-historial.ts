
'use client';

import {
  doc,
  runTransaction,
  Timestamp,
  Firestore,
  increment,
  collection,
  query,
  where,
  getDocs,
  getDoc,
  DocumentReference,
} from 'firebase/firestore';
import type { Venta, Pago, Generales } from '@/lib/tipos';
import { registrarMovimientoInventario } from './historial-inventario';
import { registrarAuditoria } from './auditoria';

/**
 * En qué contadores de la caja entró un pago, igual que al cobrarlo (pagos.ts): las monedas llevan el suyo, también
 * con tarjeta, y lo de cuentas trasladadas de otra sucursal cuenta como consumo.
 */
const repartoEnCaja = (pago: Pago, venta: Venta) => {
  const r = { monedas: 0, mesas: 0, consumo: 0 };
  pago.itemsSaldados.forEach((item) => {
    const d = venta.detalles.find((x) => x.idDetalle === item.idDetalle);
    if (d?.esTrasladoCuenta || venta.esTrasladoCuenta) r.consumo += item.montoAplicado;
    else if (item.esVirtual) r.monedas += item.montoAplicado;
    else if (d?.idProducto.startsWith('mesa-') || d?.idProducto.startsWith('division-mesa-')) r.mesas += item.montoAplicado;
    else r.consumo += item.montoAplicado;
  });
  return r;
};

/**
 * Anula una venta completa, devolviendo stock y ajustando balances de caja.
 */
export async function anularVentaCompleta(
  firestore: Firestore,
  sucursalId: string,
  ventaDocId: string,
  usuarioId: string
) {
  // Realizar lecturas no transaccionales primero para obtener los pagos asociados
  const paymentsQuery = query(
    collection(firestore, `sucursales/${sucursalId}/pagos`),
    where('ventaDocId', '==', ventaDocId)
  );
  const paymentsSnap = await getDocs(paymentsQuery);
  const payments = paymentsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Pago));

  return runTransaction(firestore, async (transaction) => {
    const ventaRef = doc(firestore, `sucursales/${sucursalId}/ventas`, ventaDocId);
    const generalesRef = doc(firestore, `sucursales/${sucursalId}/generales`, 'actual');
    const correlativoHistorialRef = doc(firestore, `sucursales/${sucursalId}/correlativos`, 'historial_inventario');

    // 1. TODAS LAS LECTURAS AL PRINCIPIO
    const [ventaSnap, generalesSnap, corrHistorialSnap] = await Promise.all([
      transaction.get(ventaRef),
      transaction.get(generalesRef),
      transaction.get(correlativoHistorialRef)
    ]);

    if (!ventaSnap.exists()) throw new Error("La venta no existe.");
    const ventaData = ventaSnap.data() as Venta;

    // Recolectar referencias de stock para leerlas antes de cualquier escritura
    const stockRefs: DocumentReference[] = [];
    ventaData.detalles.forEach(item => {
      if (item.idProducto !== 'item-manual') {
        const coll = item.esVirtual ? 'productos_virtuales' : 'productos';
        stockRefs.push(doc(firestore, `sucursales/${sucursalId}/${coll}`, item.idProducto));
        
        if (!item.esVirtual && item.ingredientesConsumidos) {
          item.ingredientesConsumidos.forEach(ing => {
            stockRefs.push(doc(firestore, `sucursales/${sucursalId}/productos`, ing.productoId));
          });
        }
      }
    });

    // Eliminar duplicados y leer todos los documentos de stock requeridos de forma atómica
    const uniqueRefs = Array.from(new Map(stockRefs.map(r => [r.path, r])).values());
    const stockSnaps = await Promise.all(uniqueRefs.map(ref => transaction.get(ref)));
    const stockDocsMap = new Map(stockSnaps.map((snap, i) => [uniqueRefs[i].path, snap]));

    // 2. FASE DE PROCESAMIENTO (EN MEMORIA)
    let sigIdHistorial = (corrHistorialSnap.data()?.correlativo || 0) + 1;

    let revEfectivo = 0;
    let revMesas = 0;
    let revMonedasCash = 0;
    let revVentasTarjeta = 0;
    let revMonedasTarjeta = 0;

    for (const pago of payments) {
      if (pago.metodoPago === 'Consumo Interno') continue; // Cortesías no afectan dinero

      const { monedas, mesas, consumo } = repartoEnCaja(pago, ventaData);
      if (pago.metodoPago === 'Efectivo') {
        revMonedasCash += monedas;
        revMesas += mesas;
        revEfectivo += consumo;
      } else if (pago.metodoPago === 'Tarjeta') {
        revMonedasTarjeta += monedas;
        revVentasTarjeta += mesas + consumo;
      }
    }

    // 3. TODAS LAS ESCRITURAS AL FINAL
    
    // Si la venta estaba a crédito, debemos restar del contador de crédito lo que NO se pagó
    if (ventaData.estado === 'credito') {
        const saldoMonedasCredito = ventaData.detalles
            .filter(d => d.esVirtual)
            .reduce((acc, item) => acc + item.saldo, 0);
        
        if (saldoMonedasCredito > 0) {
            transaction.update(generalesRef, { totalMonedasCredito: increment(-saldoMonedasCredito) });
        }
    }

    transaction.update(generalesRef, {
      totalEfectivo: increment(-revEfectivo),
      totalMesas: increment(-revMesas),
      totalVentasMonedas: increment(-revMonedasCash),
      totalVentasTarjeta: increment(-revVentasTarjeta),
      totalMonedasTarjeta: increment(-revMonedasTarjeta),
      acumuladoMonedasTarjeta: increment(-revMonedasTarjeta),
    });

    // Revertir Inventario y registrar movimientos
    for (const item of ventaData.detalles) {
      if (item.idProducto !== 'item-manual') {
        const coll = item.esVirtual ? 'productos_virtuales' : 'productos';
        const prodRef = doc(firestore, `sucursales/${sucursalId}/${coll}`, item.idProducto);
        const prodSnap = stockDocsMap.get(prodRef.path);
        
        if (prodSnap?.exists()) {
          const exAnt = prodSnap.data().existencia || 0;
          const exNue = exAnt + item.cantidad;
          transaction.update(prodRef, { existencia: exNue });

          registrarMovimientoInventario(transaction, firestore, sucursalId, sigIdHistorial++, {
            productoId: item.idProducto,
            nombreProducto: item.nombreProducto,
            tipoMovimiento: 'Venta Anulada',
            cantidad: item.cantidad,
            existenciaAnterior: exAnt,
            existenciaNueva: exNue,
            referencia: `Anulación Venta #${ventaData.idVenta}`,
            usuarioId
          });
        }

        // Revertir Ingredientes
        if (!item.esVirtual && item.ingredientesConsumidos) {
          for (const ing of item.ingredientesConsumidos) {
            const ingRef = doc(firestore, `sucursales/${sucursalId}/productos`, ing.productoId);
            const ingSnap = stockDocsMap.get(ingRef.path);
            if (ingSnap?.exists()) {
              const exAntIng = ingSnap.data().existencia || 0;
              const exNueIng = exAntIng + (ing.cantidad * item.cantidad);
              transaction.update(ingRef, { existencia: exNueIng });

              registrarMovimientoInventario(transaction, firestore, sucursalId, sigIdHistorial++, {
                productoId: ing.productoId,
                nombreProducto: ingSnap.data().nombre,
                tipoMovimiento: 'Venta Anulada',
                cantidad: ing.cantidad * item.cantidad,
                existenciaAnterior: exAntIng,
                existenciaNueva: exNueIng,
                referencia: `Anulación Venta #${ventaData.idVenta}`,
                usuarioId
              });
            }
          }
        }
      }
    }

    // Registrar Auditoría con detalle de productos eliminados / devueltos
    const resumenDevueltos = ventaData.detalles
      .map(i => `${i.cantidad}x ${i.nombreProducto}`)
      .join(', ');

    registrarAuditoria(firestore, sucursalId, {
      usuarioId,
      categoria: 'VENTAS',
      accion: 'VENTA_ANULAR',
      titulo: `Anulación de venta #${ventaData.idVenta}`,
      descripcion: `Anulación total de venta #${ventaData.idVenta} (${ventaData.nombreCliente || 'Cliente'}) • Devolución al inventario: ${resumenDevueltos || `${ventaData.detalles.length} productos`}`,
      detalles: {
        idVenta: ventaData.idVenta,
        ventaId: ventaDocId,
        clienteId: ventaData.clienteId,
        nombreCliente: ventaData.nombreCliente,
        total: ventaData.total,
        saldo: ventaData.saldo,
        itemsEliminados: ventaData.detalles.map(i => ({
          nombre: i.nombreProducto,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          subtotal: i.subtotal || (i.cantidad * i.precioUnitario),
        })),
        itemsDevueltos: ventaData.detalles.map(i => ({
          nombre: i.nombreProducto,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          subtotal: i.subtotal || (i.cantidad * i.precioUnitario),
        })),
      }
    }, transaction);

    // Eliminar Documentos de la venta y sus pagos
    paymentsSnap.docs.forEach(d => transaction.delete(d.ref));
    transaction.delete(ventaRef);
    transaction.set(correlativoHistorialRef, { correlativo: sigIdHistorial - 1 }, { merge: true });
  });
}

/**
 * Cambia el método de pago de una transacción y ajusta los balances de caja y monedas.
 */
export async function cambiarMetodoPago(
  firestore: Firestore,
  sucursalId: string,
  pagoDocId: string,
  nuevoMetodo: 'Efectivo' | 'Tarjeta'
) {
  // Realizar lecturas no transaccionales previas para obtener el contexto necesario
  const pagoRefPrev = doc(firestore, `sucursales/${sucursalId}/pagos`, pagoDocId);
  const pagoSnapPrev = await getDoc(pagoRefPrev);
  if (!pagoSnapPrev.exists()) throw new Error("El pago no existe.");
  const pDataPrev = pagoSnapPrev.data() as Pago;
  
  if (pDataPrev.metodoPago === 'Consumo Interno') {
      throw new Error("No se puede cambiar el método de pago de un consumo interno.");
  }

  const ventaDocId = pDataPrev.ventaDocId;

  const paymentsQuery = query(
    collection(firestore, `sucursales/${sucursalId}/pagos`),
    where('ventaDocId', '==', ventaDocId)
  );
  const paymentsSnap = await getDocs(paymentsQuery);

  return runTransaction(firestore, async (transaction) => {
    const pRef = doc(firestore, `sucursales/${sucursalId}/pagos`, pagoDocId);
    const generalesRef = doc(firestore, `sucursales/${sucursalId}/generales`, 'actual');
    const ventaRef = doc(firestore, `sucursales/${sucursalId}/ventas`, ventaDocId);

    // 1. LECTURAS AL PRINCIPIO
    const [pSnap, gSnap, vSnap] = await Promise.all([
      transaction.get(pRef),
      transaction.get(generalesRef),
      transaction.get(ventaRef)
    ]);

    if (!pSnap.exists()) throw new Error("El pago no existe.");
    if (!vSnap.exists()) throw new Error("La venta asociada no existe.");
    
    const pData = pSnap.data() as Pago;
    const vData = vSnap.data() as Venta;
    const metodoAnterior = pData.metodoPago;

    if (metodoAnterior === nuevoMetodo) return;

    // 2. PROCESAMIENTO
    const { monedas: montoMonedas, mesas: montoMesas, consumo: montoConsumo } = repartoEnCaja(pData, vData);

    // 3. ESCRITURAS AL FINAL
    if (nuevoMetodo === 'Tarjeta') {
      // Ajuste de balances de Efectivo a Tarjeta
      transaction.update(generalesRef, {
        totalEfectivo: increment(-montoConsumo),
        totalMesas: increment(-montoMesas),
        totalVentasMonedas: increment(-montoMonedas),
        totalVentasTarjeta: increment(montoConsumo + montoMesas),
        totalMonedasTarjeta: increment(montoMonedas),
        acumuladoMonedasTarjeta: increment(montoMonedas)
      });
    } else {
      // Ajuste de balances de Tarjeta a Efectivo
      transaction.update(generalesRef, {
        totalVentasTarjeta: increment(-(montoConsumo + montoMesas)),
        totalMonedasTarjeta: increment(-montoMonedas),
        acumuladoMonedasTarjeta: increment(-montoMonedas),
        totalEfectivo: increment(montoConsumo),
        totalMesas: increment(montoMesas),
        totalVentasMonedas: increment(montoMonedas)
      });
    }

    transaction.update(pRef, { metodoPago: nuevoMetodo });

    // Sincronizar el metodoPago consolidado de la venta basándose en todos sus pagos
    const allPayments = paymentsSnap.docs.map(d => d.id === pagoDocId ? { ...d.data(), metodoPago: nuevoMetodo } : d.data()) as Pago[];
    const metodos = new Set(allPayments.map(p => p.metodoPago));
    let metodoFinal: string = 'Mixto';
    if (metodos.size === 1) metodoFinal = metodos.values().next().value ?? 'Mixto';
    
    transaction.update(ventaRef, { metodoPago: metodoFinal });
  });
}
