'use client';

import {
  collection,
  doc,
  Firestore,
  increment,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type { DetalleVenta, TrasladoCuentaInterSucursal, Venta } from '@/lib/tipos';
import { registrarAuditoria } from './auditoria';
import { validarSucursal } from './utils';

export interface TrasladarCuentaParams {
  firestore: Firestore;
  sucursalOrigenId: string;
  sucursalOrigenNombre: string;
  sucursalDestinoId: string;
  sucursalDestinoNombre: string;
  ventaOrigenId: string;
  clienteDestinoId: string;
  clienteDestinoNombre: string;
  ventaDestinoExistenteId?: string | null;
  usuarioId: string;
}

/**
 * Traslada atómicamente el saldo pendiente de una cuenta desde la sucursal origen (A)
 * hacia una sucursal destino (B), permitiendo asociarlo a una cuenta abierta existente
 * o crear una nueva cuenta pendiente para el cliente seleccionado en B.
 */
export async function trasladarCuentaEntreSucursales({
  firestore,
  sucursalOrigenId,
  sucursalOrigenNombre,
  sucursalDestinoId,
  sucursalDestinoNombre,
  ventaOrigenId,
  clienteDestinoId,
  clienteDestinoNombre,
  ventaDestinoExistenteId,
  usuarioId,
}: TrasladarCuentaParams) {
  const origenId = validarSucursal(sucursalOrigenId);
  const destinoId = validarSucursal(sucursalDestinoId);
  if (origenId === destinoId) {
    throw new Error('La sucursal destino debe ser diferente a la sucursal actual.');
  }
  if (!clienteDestinoId) {
    throw new Error('Debes seleccionar un cliente en la sucursal destino.');
  }

  return runTransaction(firestore, async (transaction) => {
    const ventaOrigenRef = doc(firestore, `sucursales/${origenId}/ventas`, ventaOrigenId);
    const corrGlobalRef = doc(firestore, 'correlativos', 'traslados_cuentas');
    const corrVentasDestRef = doc(firestore, `sucursales/${destinoId}/correlativos`, 'ventas');
    const corrDetallesDestRef = doc(
      firestore,
      `sucursales/${destinoId}/correlativos`,
      'ventas_detalles'
    );
    const ventaDestinoRef = ventaDestinoExistenteId
      ? doc(firestore, `sucursales/${destinoId}/ventas`, ventaDestinoExistenteId)
      : null;

    const [
      ventaOrigenSnap,
      corrGlobalSnap,
      corrVentasDestSnap,
      corrDetallesDestSnap,
      ventaDestinoSnap,
    ] = await Promise.all([
      transaction.get(ventaOrigenRef),
      transaction.get(corrGlobalRef),
      transaction.get(corrVentasDestRef),
      transaction.get(corrDetallesDestRef),
      ventaDestinoRef ? transaction.get(ventaDestinoRef) : Promise.resolve(null),
    ]);

    if (!ventaOrigenSnap.exists()) {
      throw new Error('La cuenta de origen ya no existe.');
    }

    const ventaOrigen = ventaOrigenSnap.data() as Venta;
    const montoTrasladado = Number(ventaOrigen.saldo || 0);
    if (montoTrasladado <= 0) {
      throw new Error('La cuenta de origen no tiene saldo pendiente por trasladar.');
    }

    const nuevoIdTraslado = (corrGlobalSnap.data()?.correlativo || 0) + 1;
    const trasladoDocId = nuevoIdTraslado.toString();
    const trasladoRef = doc(firestore, 'traslados_cuentas', trasladoDocId);
    let nextIdDetalleDest = (corrDetallesDestSnap.data()?.correlativo || 0) + 1;

    const detallesOrigen = ventaOrigen.detalles || [];

    const detallesTrasladados: DetalleVenta[] =
      detallesOrigen.length > 0
        ? detallesOrigen.map((d) => {
            const { ingredientesConsumidos: _ignorarIngredientes, ...restoDetalle } = d;
            const subtotalItem = Number(d.subtotal ?? (d.cantidad || 1) * (d.precioUnitario || 0));
            const saldoItem = Number(d.saldo ?? 0);
            const estadoItem: DetalleVenta['estado'] =
              d.estado ||
              (saldoItem <= 0
                ? 'Pagada'
                : saldoItem < subtotalItem
                ? 'Parcialmente pagada'
                : 'Pendiente de pago');

            return {
              ...restoDetalle,
              idDetalle: nextIdDetalleDest++,
              subtotal: subtotalItem,
              saldo: saldoItem,
              pagadoEfectivo: Number(d.pagadoEfectivo || 0),
              pagadoTarjeta: Number(d.pagadoTarjeta || 0),
              metodoPago: d.metodoPago ?? null,
              estado: estadoItem,
              fechaAgregado: d.fechaAgregado || Timestamp.now(),
              esTrasladoCuenta: true,
              trasladoCuentaId: trasladoDocId,
              sucursalOrigenNombre,
            };
          })
        : [
            {
              idDetalle: nextIdDetalleDest++,
              idProducto: `traslado-cuenta-${trasladoDocId}`,
              nombreProducto: `Traslado desde ${sucursalOrigenNombre} (Venta #${ventaOrigen.idVenta})`,
              cantidad: 1,
              precioUnitario: montoTrasladado,
              subtotal: montoTrasladado,
              saldo: montoTrasladado,
              pagadoEfectivo: 0,
              pagadoTarjeta: 0,
              metodoPago: null,
              estado: 'Pendiente de pago',
              fechaAgregado: Timestamp.now(),
              esVirtual: false,
              esTrasladoCuenta: true,
              trasladoCuentaId: trasladoDocId,
              sucursalOrigenNombre,
            },
          ];

    const totalDetallesTrasladados = detallesTrasladados.reduce(
      (acc, d) => acc + Number(d.subtotal || 0),
      0
    );
    const ultimoIdDetalleDest = nextIdDetalleDest - 1;

    let ventaDestinoDocIdFinal: string;
    let idVentaDestinoFinal: number;

    if (ventaDestinoSnap && ventaDestinoSnap.exists() && ventaDestinoRef) {
      const ventaDest = ventaDestinoSnap.data() as Venta;
      ventaDestinoDocIdFinal = ventaDestinoRef.id;
      idVentaDestinoFinal = ventaDest.idVenta;

      transaction.update(ventaDestinoRef, {
        detalles: [...(ventaDest.detalles || []), ...detallesTrasladados],
        total: (ventaDest.total || 0) + totalDetallesTrasladados,
        saldo: (ventaDest.saldo || 0) + montoTrasladado,
        esTrasladoCuenta: true,
        trasladoCuentaId: ventaDest.trasladoCuentaId || trasladoDocId,
        sucursalOrigenId: ventaDest.sucursalOrigenId || origenId,
        sucursalOrigenNombre: ventaDest.sucursalOrigenNombre || sucursalOrigenNombre,
        montoTrasladoPendiente: (ventaDest.montoTrasladoPendiente || 0) + montoTrasladado,
      });
    } else {
      idVentaDestinoFinal = (corrVentasDestSnap.data()?.correlativo || 0) + 1;
      ventaDestinoDocIdFinal = idVentaDestinoFinal.toString();
      const nuevaVentaDestRef = doc(
        firestore,
        `sucursales/${destinoId}/ventas`,
        ventaDestinoDocIdFinal
      );

      const nuevaVentaData: Omit<Venta, 'id'> = {
        idVenta: idVentaDestinoFinal,
        sucursalId: destinoId,
        fecha: Timestamp.now(),
        clienteId: clienteDestinoId,
        nombreCliente: clienteDestinoNombre,
        total: totalDetallesTrasladados,
        saldo: montoTrasladado,
        tipoVenta: 'POS',
        metodoPago: null,
        estado: 'credito',
        fueCredito: true,
        esTrasladoCuenta: true,
        trasladoCuentaId: trasladoDocId,
        sucursalOrigenId: origenId,
        sucursalOrigenNombre,
        montoTrasladoPendiente: montoTrasladado,
        detalles: detallesTrasladados,
      };

      transaction.set(nuevaVentaDestRef, nuevaVentaData);
      transaction.set(corrVentasDestRef, { correlativo: idVentaDestinoFinal }, { merge: true });
    }

    // Saldar/cerrar la venta en la sucursal origen sin generar ingreso en su caja
    transaction.update(ventaOrigenRef, {
      saldo: 0,
      estado: 'Pagada',
      metodoPago: null,
      trasladoCuentaId: trasladoDocId,
      sucursalDestinoId: destinoId,
      sucursalDestinoNombre,
      detalles: (ventaOrigen.detalles || []).map((d) => ({
        ...d,
        saldo: 0,
        estado: 'Pagada' as const,
      })),
    });

    // Actualizar contadores de monedas en generales/actual de la sucursal origen:
    // - Registrar las monedas trasladadas en `acumuladoMonedasTraslado` (se reinicia en el Cuadre de Tragamonedas).
    // - Si la cuenta origen estaba en estado 'credito', descontarlas de `totalMonedasCredito`.
    const saldoMonedasOrigen = (ventaOrigen.detalles || [])
      .filter((d) => d.esVirtual && (d.saldo || 0) > 0 && !d.esTrasladoCuenta)
      .reduce((acc, d) => acc + Number(d.saldo || 0), 0);

    if (saldoMonedasOrigen > 0) {
      const generalesOrigenRef = doc(firestore, `sucursales/${origenId}/generales`, 'actual');
      transaction.set(
        generalesOrigenRef,
        {
          acumuladoMonedasTraslado: increment(saldoMonedasOrigen),
          ...(ventaOrigen.estado === 'credito'
            ? { totalMonedasCredito: increment(-saldoMonedasOrigen) }
            : {}),
        },
        { merge: true }
      );
    }

    const trasladoDoc: Omit<TrasladoCuentaInterSucursal, 'id'> = {
      idTrasladoCuenta: nuevoIdTraslado,
      sucursalOrigenId: origenId,
      sucursalOrigenNombre,
      sucursalDestinoId: destinoId,
      sucursalDestinoNombre,
      sucursalesIds: [origenId, destinoId],
      ventaOrigenDocId: ventaOrigenId,
      idVentaOrigen: ventaOrigen.idVenta,
      clienteOrigenId: ventaOrigen.clienteId,
      clienteOrigenNombre: ventaOrigen.nombreCliente,
      ventaDestinoDocId: ventaDestinoDocIdFinal,
      idVentaDestino: idVentaDestinoFinal,
      clienteDestinoId,
      clienteDestinoNombre,
      montoTrasladado,
      montoPagadoEnDestino: 0,
      montoLiquidadoIngresoOrigen: 0,
      montoLiquidadoEgresoDestino: 0,
      estadoCobro: 'pendiente',
      estadoIngresoOrigen: 'sin_pagos',
      estadoEgresoDestino: 'sin_pagos',
      detallesSnapshot: detallesOrigen,
      fechaTraslado: serverTimestamp() as Timestamp,
      usuarioTrasladoId: usuarioId,
    };

    transaction.set(trasladoRef, trasladoDoc);
    transaction.set(corrGlobalRef, { correlativo: nuevoIdTraslado }, { merge: true });
    transaction.set(corrDetallesDestRef, { correlativo: ultimoIdDetalleDest }, { merge: true });

    registrarAuditoria(
      firestore,
      origenId,
      {
        usuarioId,
        categoria: 'VENTAS',
        accion: 'VENTA_TRASLADO_CUENTA_SALIDA',
        titulo: `Cuenta trasladada a ${sucursalDestinoNombre}`,
        descripcion: `Venta #${ventaOrigen.idVenta} (${ventaOrigen.nombreCliente}) trasladada por Q${montoTrasladado.toFixed(2)} hacia ${clienteDestinoNombre}.`,
        detalles: {
          trasladoCuentaId: trasladoDocId,
          ventaOrigenId,
          sucursalDestinoId: destinoId,
          montoTrasladado,
        },
      },
      transaction
    );

    registrarAuditoria(
      firestore,
      destinoId,
      {
        usuarioId,
        categoria: 'VENTAS',
        accion: 'VENTA_TRASLADO_CUENTA_ENTRADA',
        titulo: `Cuenta recibida desde ${sucursalOrigenNombre}`,
        descripcion: `Recibida deuda de ${ventaOrigen.nombreCliente} asignada a ${clienteDestinoNombre} por Q${montoTrasladado.toFixed(2)}.`,
        detalles: {
          trasladoCuentaId: trasladoDocId,
          ventaDestinoId: ventaDestinoDocIdFinal,
          sucursalOrigenId: origenId,
          montoTrasladado,
        },
      },
      transaction
    );

    return { trasladoDocId, ventaDestinoDocId: ventaDestinoDocIdFinal, montoTrasladado };
  });
}

