'use client';

import React, { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, query, Timestamp, where } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { DetalleVenta } from '@/lib/tipos';
import type { MovimientoRecientePOS } from '../../_types/movimiento-pos';

export type ItemAbonado = { nombre: string; cantidad: number; precio?: number; monto: number; saldo?: number };
export type CuentaAbonada = {
  idVenta: number | string; cliente?: string; metodo?: string; monto: number;
  total?: number; pendienteAntes?: number; items: ItemAbonado[];
};

const ms = (f: any) => (f?.toMillis ? f.toMillis() : new Date(f).getTime());

/**
 * Reparto de un abono general: cada venta que recibió dinero, con sus productos. Se lee de los comprobantes de pago
 * que dejó el abono (uno por venta, en el mismo instante y con el mismo total de la operación), así sirve también para
 * los abonos hechos desde la versión de escritorio. Lo pendiente antes del abono sale del total de la venta menos los
 * pagos anteriores; el saldo de cada producto es el de hoy.
 */
export function useCuentasAbonadas(m: MovimientoRecientePOS): CuentaAbonada[] | null {
  const firestore = useFirestore();
  const { sucursalId } = useSucursal();
  const [cuentas, setCuentas] = useState<CuentaAbonada[] | null>(null);
  useEffect(() => {
    setCuentas(null);
    // Abonos, y pagos que no guardaron sus productos (pago unificado de la versión de escritorio).
    const esPago = m.tipo === 'pago' && !m.items?.length;
    if ((m.tipo !== 'abono' && !esPago) || !m.montoTotal || !firestore || !sucursalId) return;
    let vivo = true;
    const t = new Date(m.fecha).getTime();
    const ruta = `sucursales/${sucursalId}/pagos`;
    (async () => {
      const pagos = await getDocs(query(collection(firestore, ruta),
        where('fecha', '>=', Timestamp.fromMillis(t - 60_000)), where('fecha', '<=', Timestamp.fromMillis(t + 60_000))));
      const todos = pagos.docs.map((d) => d.data());
      // Abono: mismo total de la operación. Pago: el comprobante de su venta principal.
      const mios = todos.filter((p) => esPago
        ? (m.ventaDocId && p.ventaDocId === m.ventaDocId) || (m.idVenta !== undefined && String(p.idVenta) === String(m.idVenta))
        : Math.abs((p.totalOperacion ?? 0) - m.montoTotal!) < 0.01);
      // Todas las ventas de esa misma operación (y una sola, si hubo dos iguales en el mismo minuto).
      const grupo = mios[0]?.grupoPagoId;
      const lista = grupo ? todos.filter((p) => p.grupoPagoId === grupo) : mios.slice(0, esPago ? 1 : undefined);
      const res = await Promise.all(lista.map(async (p): Promise<CuentaAbonada> => {
        const [v, previos] = p.ventaDocId ? await Promise.all([
          getDoc(doc(firestore, `sucursales/${sucursalId}/ventas`, p.ventaDocId)).catch(() => null),
          getDocs(query(collection(firestore, ruta), where('ventaDocId', '==', p.ventaDocId))).catch(() => null),
        ]) : [null, null];
        const dets: DetalleVenta[] = v?.exists() ? v.data().detalles || [] : [];
        const total = p.ventaTotal ?? (v?.exists() ? v.data().total : undefined);
        const pagadoAntes = previos ? previos.docs.map((d) => d.data()).filter((x) => ms(x.fecha) < ms(p.fecha)).reduce((a, x) => a + (x.montoTotalPagado || 0), 0) : undefined;
        return {
          idVenta: p.idVenta, cliente: p.clienteNombre, metodo: p.metodoPago, monto: p.montoTotalPagado || 0, total,
          pendienteAntes: total !== undefined && pagadoAntes !== undefined ? Math.max(0, total - pagadoAntes) : undefined,
          items: (p.itemsSaldados || []).map((i: any) => {
            const d = dets.find((x) => x.idDetalle === i.idDetalle);
            return { nombre: i.nombreProducto, cantidad: i.cantidad || 0, precio: i.cantidad ? (i.subtotalItem ?? 0) / i.cantidad : undefined, monto: i.montoAplicado || 0, saldo: d ? Number(d.saldo) || 0 : undefined };
          }),
        };
      }));
      if (vivo) setCuentas(res.sort((a, b) => Number(a.idVenta) - Number(b.idVenta)));
    })().catch(() => { if (vivo) setCuentas([]); });
    return () => { vivo = false; };
  }, [m.id, m.tipo, m.montoTotal, m.fecha, m.ventaDocId, m.idVenta, m.items?.length, firestore, sucursalId]);
  return cuentas;
}

/** Fila de un producto dentro del grupo: nombre y estado de hoy a la izquierda; lo aplicado y cantidad × precio a la derecha. */
export function FilaProducto({ i }: { i: ItemAbonado }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold break-words">{i.nombre}</span>
        {i.saldo !== undefined && (
          <span className={cn('block mt-0.5 text-[12.5px] font-medium', i.saldo > 0.009 ? 'text-[#B26A00]' : 'text-[#1F8A4C]')}>
            {i.saldo > 0.009 ? `Saldo ${q(i.saldo)}` : 'Pagado'}
          </span>
        )}
      </span>
      <span className="shrink-0 text-right leading-tight">
        <span className="block text-[15px] font-bold tabular-nums">{q(i.monto)}</span>
        {i.cantidad > 0 && i.precio !== undefined && <span className="block mt-0.5 text-[12.5px] text-[#8A97AB] tabular-nums">{i.cantidad} × {q(i.precio)}</span>}
      </span>
    </div>
  );
}

function Resumen({ t, v, clase }: { t: string; v: string; clase?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 text-[14.5px]">
      <span className="text-[#5A6B85]">{t}</span>
      <span className={cn('font-bold tabular-nums', clase)}>{v}</span>
    </div>
  );
}

/**
 * Ventas del abono o pago, una tras otra: título con el número de venta y lo aplicado; debajo, en grupos, los
 * productos a los que fue el dinero y el resumen (total, lo que debía y cómo quedó).
 */
export function CuentasAbonadas({ cuentas }: { cuentas: CuentaAbonada[] }) {
  return (
    <div className="space-y-5">
      {cuentas.length > 1 && <p className="-mb-3 text-[13px] font-semibold text-[#5A6B85]">Aplicado a {cuentas.length} ventas</p>}
      {cuentas.map((c) => {
        const quedo = c.pendienteAntes !== undefined ? Math.max(0, c.pendienteAntes - c.monto) : undefined;
        return (
          <section key={String(c.idVenta)}>
            <div className="flex items-baseline justify-between gap-3 pb-1 border-b border-[#DCE3EE]">
              <h3 className="text-[15px] font-bold">Venta #{c.idVenta}{c.metodo && <span className="font-normal text-[#8A97AB]"> · {c.metodo}</span>}</h3>
              <span className="text-[15px] font-bold tabular-nums text-[#1F8A4C]">+{q(c.monto)}</span>
            </div>
            {c.items.length > 0 && <div className="divide-y divide-[#EEF1F6]">{c.items.map((i, k) => <FilaProducto key={k} i={i} />)}</div>}
            <div className="mt-1 pt-1 border-t border-dashed border-[#DCE3EE]">
              {c.total !== undefined && <Resumen t="Total de la venta" v={q(c.total)} />}
              {c.pendienteAntes !== undefined && <Resumen t="Debía" v={q(c.pendienteAntes)} />}
              {quedo !== undefined && (quedo > 0.009
                ? <Resumen t="Quedó debiendo" v={q(quedo)} clase="text-[#B26A00]" />
                : <Resumen t="Quedó pagada" v={q(0)} clase="text-[#1F8A4C]" />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}
