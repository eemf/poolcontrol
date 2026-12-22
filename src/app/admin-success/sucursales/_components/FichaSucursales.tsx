'use client';

import { useState } from 'react';
import { Check, LogIn, MapPin, Pencil, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { areas, ESTADO, suscripcionDe } from '../_hooks/areas-sucursal';
import type { SucursalConDocId } from '../_hooks/use-sucursales-admin';

type Props = {
  sucursales: SucursalConDocId[];
  onIngresar: (s: SucursalConDocId) => void;
  onEditar?: (s: SucursalConDocId) => void;
  onEliminar?: (s: SucursalConDocId) => void;
  /** Dentro de otro panel (la página real): sin borde ni esquinas propias. */
  sinMarco?: boolean;
};

/**
 * Sucursales en «Ficha»: a la izquierda la lista corta; a la derecha la ficha completa de la elegida, con todos
 * sus módulos por área (encendidos y apagados) y sus acciones. Colores solo de la paleta oficial, que el modo
 * claro de escritorio (escritorio-claro.css) sabe traducir: nada de negros translúcidos.
 */
export function FichaSucursales({ sucursales, onIngresar, onEditar, onEliminar, sinMarco }: Props) {
  const [id, setId] = useState<string | null>(sucursales[0]?.docId ?? null);
  const s = sucursales.find((x) => x.docId === id) ?? sucursales[0];
  if (!s) return null;

  return (
    <div className={cn('grid grid-cols-[280px_minmax(0,1fr)] min-h-[520px]', !sinMarco && 'rounded-3xl border border-[#2e2e2e] bg-[#1e1e1e] overflow-hidden')}>
      {/* Lista */}
      <nav aria-label="Sucursales" className="border-r border-[#2e2e2e] py-3">
        {sucursales.map((x) => {
          const activa = x.docId === s.docId;
          const est = suscripcionDe(x)?.estado;
          return (
            <button key={x.docId} type="button" onClick={() => setId(x.docId)} aria-current={activa}
              className={cn('relative w-full flex items-center gap-3 px-5 py-3 text-left transition-colors', activa ? 'bg-[#252526]' : 'hover:bg-[#252526]')}>
              {activa && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0078D4]" />}
              <span className={cn('h-2 w-2 rounded-full shrink-0', est ? ESTADO[est].punto : 'bg-slate-500')} />
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[14px] truncate', activa ? 'font-semibold text-slate-100' : 'text-slate-300')}>{x.nombre}</span>
                <span className="block text-[12px] text-slate-400 truncate">{x.direccion || 'Sin dirección'}</span>
              </span>
              <span className="text-[12px] tabular-nums text-slate-400">#{x.idSucursal}</span>
            </button>
          );
        })}
      </nav>

      {<Detalle s={s} onIngresar={onIngresar} onEditar={onEditar} onEliminar={onEliminar} />}
    </div>
  );
}

function Detalle({ s, onIngresar, onEditar, onEliminar }: { s: SucursalConDocId } & Pick<Props, 'onIngresar' | 'onEditar' | 'onEliminar'>) {
  const sus = suscripcionDe(s);
  const ar = areas(s);
  const on = ar.reduce((t, a) => t + a.on, 0), total = ar.reduce((t, a) => t + a.total, 0);
  return (
    <section className="p-8">
      <header className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-[13px] text-slate-400">Sucursal #{s.idSucursal}</p>
          <h2 className="mt-1 text-[30px] leading-tight font-bold tracking-[-0.02em] text-slate-50 truncate">{s.nombre}</h2>
          <p className="mt-2 flex items-center gap-1.5 text-[14px] text-slate-400"><MapPin className="h-4 w-4 text-slate-400" />{s.direccion || 'Sin dirección registrada'}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => onEliminar?.(s)} title="Eliminar sucursal" aria-label={`Eliminar ${s.nombre}`} className="h-9 w-9 rounded-full grid place-items-center text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"><Trash2 className="h-4 w-4" /></button>
          <button type="button" onClick={() => onEditar?.(s)} className="h-9 px-3.5 rounded-full inline-flex items-center gap-2 bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078D4]"><Pencil className="h-4 w-4" />Editar</button>
          <button type="button" onClick={() => onIngresar(s)} className="h-9 px-4 rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] text-white text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"><LogIn className="h-4 w-4" />Ingresar</button>
        </div>
      </header>

      <dl className="mt-7 grid grid-cols-3 gap-6 border-y border-[#2e2e2e] py-5">
        <div><dt className="text-[12.5px] text-slate-400">Plan</dt><dd className="mt-1 text-[17px] font-semibold text-slate-100">{sus?.plan ?? 'Sin plan'}</dd></div>
        <div><dt className="text-[12.5px] text-slate-400">Suscripción</dt><dd className={cn('mt-1 text-[17px] font-semibold', sus ? ESTADO[sus.estado].clase : 'text-slate-400')}>{sus ? ESTADO[sus.estado].texto : 'Sin registrar'}</dd></div>
        <div><dt className="text-[12.5px] text-slate-400">Módulos encendidos</dt><dd className="mt-1 text-[17px] font-semibold tabular-nums text-slate-100">{on} de {total}</dd></div>
      </dl>

      <div className="mt-6 grid grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-6">
        {ar.map((a) => (
          <div key={a.nombre}>
            <h3 className="flex items-baseline justify-between text-[14px] font-semibold text-slate-200">{a.nombre}<span className="text-[12px] font-normal tabular-nums text-slate-400">{a.on}/{a.total}</span></h3>
            <ul className="mt-2 space-y-1.5">
              {a.modulos.map((m) => (
                <li key={m.id} className={cn('flex items-center gap-2 text-[13px]', m.on ? 'text-slate-300' : 'text-slate-400 line-through')}>
                  {m.on ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> : <X className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
                  <span className="truncate">{m.nombre}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
