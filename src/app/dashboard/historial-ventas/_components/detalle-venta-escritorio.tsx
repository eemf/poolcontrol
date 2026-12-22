'use client';

import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowRightLeft, Banknote, CreditCard, Gift, Trash2 } from 'lucide-react';
import { PermissionGuard } from '@/components/permission-guard';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { PagoConDocId, VentaAgrupada } from '../_hooks/use-historial-ventas';

export const cuandoPago = (f: unknown) => {
  const d = toDate(f);
  return `${isToday(d) ? 'Hoy' : isYesterday(d) ? 'Ayer' : format(d, 'd MMM', { locale: es })} ${format(d, 'h:mm a')}`;
};
/** Estado de la venta en palabras y su color. */
export const estadoVenta = (v: VentaAgrupada): [string, string] =>
  v.estadoVenta === 'credito' ? ['Crédito', 'text-amber-400']
    : v.estadoVenta === 'abierta' || v.saldoActual > 0 ? ['Abierta', 'text-teal-400']
      : v.fueCredito ? ['Pagada (crédito)', 'text-emerald-400'] : ['Pagada', 'text-emerald-400'];
export const iconoMetodo = (m?: string) => (m === 'Tarjeta' ? CreditCard : m === 'Consumo Interno' ? Gift : Banknote);
const colorMetodo = (m?: string) => (m === 'Tarjeta' ? 'text-sky-400' : m === 'Consumo Interno' ? 'text-violet-400' : 'text-emerald-400');

/** Una venta, como en el móvil: total y estado centrados, productos, cada pago con lo que saldó, y anular. */
export function DetalleVentaEscritorio({ v, onAnular, onCambiar }: { v: VentaAgrupada; onAnular: () => void; onCambiar: (p: PagoConDocId) => void }) {
  const [et, ec] = estadoVenta(v);
  const productos = v.ventaOriginal?.detalles || [];
  return (
    <div className="space-y-6">
      <div className="text-center">
        <p className="text-[13px] text-slate-400">Venta #{v.idVenta}</p>
        <p className="mt-0.5 truncate text-[17px] font-bold text-slate-100">{v.clienteNombre}</p>
        <p className="mt-1 text-[40px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{qq(v.ventaTotal)}</p>
        <p className={cn('mt-1 text-[13.5px] font-semibold', ec)}>{et}{v.saldoActual > 0 ? ` · debe ${qq(v.saldoActual)}` : ''}</p>
      </div>

      {productos.length > 0 && (
        <section>
          <h3 className="text-[12.5px] font-medium text-slate-500">Productos</h3>
          <div className="divide-y divide-[#2e2e2e]">
            {productos.map((d) => (
              <div key={d.idDetalle} className="flex items-center gap-3 py-2.5">
                <span className="inline-flex h-7 min-w-[32px] shrink-0 items-center justify-center rounded-full bg-[#313131] px-2 text-[13px] font-bold tabular-nums text-slate-100">{d.cantidad}×</span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[14px] font-semibold text-slate-100">{d.nombreProducto}</span>
                  <span className="mt-0.5 block text-[12px] tabular-nums text-slate-500">
                    {qq(d.precioUnitario || 0)} c/u{d.precioOriginal && d.precioOriginal > (d.precioUnitario || 0) ? <s className="ml-1.5">{qq(d.precioOriginal)}</s> : null}
                  </span>
                </span>
                <span className="shrink-0 text-[14px] font-bold tabular-nums text-slate-100">{qq(d.subtotal || 0)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="text-[12.5px] font-medium text-slate-500">Pagos</h3>
        <div className="divide-y divide-[#2e2e2e]">
          {v.pagos.map((p) => {
            const I = iconoMetodo(p.metodoPago);
            return (
              <div key={p.id} className="flex gap-3 py-3">
                <I className={cn('mt-0.5 h-5 w-5 shrink-0', colorMetodo(p.metodoPago))} strokeWidth={1.8} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[14px] font-semibold text-slate-100">Pago #{p.idPago} · {p.metodoPago}</span>
                      <span className="mt-0.5 block text-[12px] text-slate-500">{[cuandoPago(p.fecha), p.turnoLabel].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className="shrink-0 text-[14.5px] font-bold tabular-nums text-emerald-400">+{qq(p.montoTotalPagado || 0)}</span>
                  </div>
                  {(p.itemsSaldados || []).length > 0 && (
                    <p className="mt-1 text-[12px] leading-snug text-slate-400">
                      {p.itemsSaldados.map((i) => `${i.nombreProducto}${i.cantidad && i.cantidad > 1 ? ` × ${i.cantidad}` : ''} ${qq(i.montoAplicado || 0)}`).join(' · ')}
                    </p>
                  )}
                  {p.metodoPago !== 'Consumo Interno' && (
                    <PermissionGuard permission="ventas.anular">
                      <button type="button" onClick={() => onCambiar(p)} className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-[#252526] px-3.5 text-[12.5px] font-semibold text-sky-400 hover:bg-[#313131]">
                        <ArrowRightLeft className="h-3.5 w-3.5" />Cambiar a {p.metodoPago === 'Efectivo' ? 'Tarjeta' : 'Efectivo'}
                      </button>
                    </PermissionGuard>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="flex justify-between border-t border-[#2e2e2e] pt-3 text-[14px]">
          <span className="font-semibold text-slate-300">Total pagado</span><span className="font-extrabold tabular-nums text-slate-50">{qq(v.totalPagadoPeriodo)}</span>
        </p>
      </section>

      <PermissionGuard permission="ventas.anular">
        <button type="button" onClick={onAnular} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-rose-500/15 text-[14px] font-bold text-rose-400 hover:bg-rose-500/25">
          <Trash2 className="h-[18px] w-[18px]" />Anular venta
        </button>
      </PermissionGuard>
    </div>
  );
}
