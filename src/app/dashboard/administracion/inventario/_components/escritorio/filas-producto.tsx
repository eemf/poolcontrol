'use client';

import { MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProductoConAjuste } from '@/app/dashboard/administracion/inventario/_hooks/use-inventario';

export const esBajo = (p: ProductoConAjuste) => p.existenciaMinima !== undefined && p.existencia <= p.existenciaMinima;

const Datos = ({ p, extra }: { p: ProductoConAjuste; extra: string }) => (
  <span className="min-w-0 flex-1 leading-tight">
    <span className="block truncate text-[14.5px] font-semibold text-slate-50">{p.nombre}</span>
    <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-slate-400">
      <MapPin className="h-3 w-3 shrink-0" />{p.ubicacion?.trim() || 'Sin ubicación'} · {extra}
    </span>
  </span>
);

/** Producto en consulta: existencia a la derecha, en ámbar si está en el mínimo o debajo. */
export function FilaProducto({ p }: { p: ProductoConAjuste }) {
  const bajo = esBajo(p), agotado = (p.existencia || 0) <= 0;
  return (
    <li className="flex items-center gap-4 px-3 py-3">
      <Datos p={p} extra={`Mínimo ${p.existenciaMinima ?? 0}`} />
      <span className="shrink-0 text-right leading-tight">
        <span className={cn('block text-[18px] font-extrabold tabular-nums', agotado ? 'text-rose-400' : bajo ? 'text-amber-400' : 'text-slate-50')}>{p.existencia || 0}</span>
        <span className={cn('block text-[12px] font-medium', agotado ? 'text-rose-400' : bajo ? 'text-amber-400' : 'text-slate-500')}>{agotado ? 'Agotado' : bajo ? 'Stock bajo' : 'En stock'}</span>
      </span>
    </li>
  );
}

/** Producto en revisión: se escribe lo contado y al lado sale la diferencia con el sistema. */
export function FilaConteo({ p, i, onCambio, onTecla }: {
  p: ProductoConAjuste; i: number; onCambio: (id: string, v: string) => void; onTecla: (e: React.KeyboardEvent<HTMLInputElement>, i: number) => void;
}) {
  const d = p.diferencia, vacio = p.existenciaFisica === '';
  return (
    <li className={cn('flex items-center gap-4 px-3 py-2.5', !vacio && d !== 0 && 'bg-amber-500/[0.04]')}>
      <Datos p={p} extra={`En sistema ${p.existencia || 0}`} />
      <input type="number" inputMode="numeric" min={0} data-index={i} value={p.existenciaFisica} placeholder={String(p.existencia || 0)}
        onChange={(e) => onCambio(p.id, e.target.value)} onKeyDown={(e) => onTecla(e, i)} onFocus={(e) => e.target.select()} aria-label={`Conteo de ${p.nombre}`}
        className="h-10 w-28 shrink-0 rounded-full border border-[#2e2e2e] bg-[#252526] text-center text-[15px] font-bold tabular-nums text-slate-50 placeholder:font-medium placeholder:text-slate-400 focus:border-sky-500 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
      <span className={cn('w-20 shrink-0 text-right text-[14px] font-bold tabular-nums', vacio ? 'font-medium text-slate-400' : d === 0 ? 'text-emerald-400' : d > 0 ? 'text-sky-400' : 'text-rose-400')}>
        {vacio ? 'Sin contar' : d === 0 ? 'Igual' : d > 0 ? `+${d}` : `−${Math.abs(d)}`}
      </span>
    </li>
  );
}
