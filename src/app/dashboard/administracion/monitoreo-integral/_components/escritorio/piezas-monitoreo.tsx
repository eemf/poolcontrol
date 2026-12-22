'use client';

import type { ReactNode } from 'react';
import { ArrowDownUp, Loader2, Search, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';

/**
 * Punto de la línea de tiempo: a la izquierda la hora, en medio la línea con el icono, y a la derecha qué pasó,
 * su detalle y la cifra con lo que quedó después.
 */
export const Hito = ({ hora, dia, I, color, titulo, sub, detalle, cifra, cifraColor, pie, marca }: {
  hora: string; dia?: string; I: LucideIcon; color: string; titulo: string; sub?: string; detalle?: ReactNode; cifra: string; cifraColor: string; pie?: string; marca?: boolean;
}) => (
  <li className="grid grid-cols-[84px_32px_minmax(0,1fr)]">
    <span className="pr-1 pt-3.5 text-right leading-tight">
      <span className="block text-[13px] font-semibold tabular-nums text-slate-200">{hora}</span>
      {dia && <span className="block text-[11.5px] text-slate-500">{dia}</span>}
    </span>
    <span className="relative flex justify-center">
      <span className="absolute inset-y-0 w-px bg-[#2e2e2e]" />
      <span className={cn('relative mt-2.5 grid h-8 w-8 place-items-center rounded-full border border-[#2e2e2e]', marca ? 'bg-[#313131]' : 'bg-[#1e1e1e]')}><I className={cn('h-4 w-4', color)} /></span>
    </span>
    <div className={cn('ml-2 flex min-w-0 items-start gap-3 rounded-xl px-3 py-3', marca && 'bg-[#252526]')}>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-[14.5px] font-semibold text-slate-50">{titulo}</p>
        {sub && <p className="mt-0.5 text-[12.5px] text-slate-400">{sub}</p>}
        {detalle && <div className="mt-2">{detalle}</div>}
      </div>
      <div className="shrink-0 text-right leading-tight">
        <p className={cn('text-[15px] font-extrabold tabular-nums', cifraColor)}>{cifra}</p>
        {pie && <p className="mt-0.5 text-[12px] tabular-nums text-slate-400">{pie}</p>}
      </div>
    </div>
  </li>
);

/** Renglones de detalle dentro de un punto (lo que se pagó, por ejemplo). */
export const Renglones = ({ filas }: { filas: [string, string][] }) => (
  <ul className="flex flex-col gap-1 border-l-2 border-[#2e2e2e] pl-3">
    {filas.map(([t, v], i) => (
      <li key={i} className="flex items-baseline justify-between gap-3 text-[13px]"><span className="truncate text-slate-300">{t}</span><span className="shrink-0 tabular-nums text-slate-400">{v}</span></li>
    ))}
  </ul>
);

/** Buscador, botón de orden y los filtros en píldora de cada lista. */
export function Barra<T extends string>({ texto, onTexto, placeholder, asc, onAsc, filtros, filtro, onFiltro, orden = true }: {
  texto: string; onTexto: (v: string) => void; placeholder: string; asc: boolean; onAsc: (v: boolean) => void;
  filtros: [T, string, number][]; filtro: T; onFiltro: (v: T) => void; orden?: boolean;
}) {
  return (
    <>
      <div className="flex items-center gap-2">
        <label className="relative block flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={texto} onChange={(e) => onTexto(e.target.value)} placeholder={placeholder} onKeyDown={(e) => e.key === 'Escape' && onTexto('')}
            className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
        </label>
        {orden && <button type="button" onClick={() => onAsc(!asc)} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#252526] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
          <ArrowDownUp className="h-4 w-4 text-sky-400" />{asc ? 'Más antiguos' : 'Más recientes'}
        </button>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {filtros.map(([v, t, n]) => {
          const on = filtro === v;
          return (
            <button key={v} type="button" onClick={() => onFiltro(v)} style={on ? BLANCO : undefined}
              className={cn('inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>
              {t}<span className={cn('tabular-nums', on ? 'text-sky-100' : 'text-slate-500')}>{n}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Cuerpo de la lista: cargando, vacío, filas, «Ver más» y la fila de apertura al principio o al final según el orden. */
export function Lista({ cargando, vacio, apertura, cierre, asc, resto, onMas, children }: {
  cargando: boolean; vacio: string | null; apertura: ReactNode; cierre?: ReactNode; asc: boolean; resto: number; onMas: () => void; children: ReactNode;
}) {
  if (cargando) return <div className="flex h-48 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>;
  return (
    <>
      <ul className="-mx-3 flex flex-col">
        {asc ? apertura : cierre}
        {vacio ? <li className="px-3 py-10 text-center text-[14px] text-slate-400">{vacio}</li> : children}
        {asc ? cierre : apertura}
      </ul>
      {resto > 0 && (
        <button type="button" onClick={onMas} className="mx-auto flex h-10 items-center rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
          Ver más <span className="ml-1.5 text-slate-500">({resto})</span>
        </button>
      )}
    </>
  );
}

/** Línea del panel de la izquierda. */
export const Linea = ({ t, v, color }: { t: string; v: string; color?: string }) => (
  <li className="flex items-center justify-between py-2.5 text-[14px]"><span className="text-slate-400">{t}</span><span className={cn('font-bold tabular-nums text-slate-100', color)}>{v}</span></li>
);
