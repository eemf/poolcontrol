'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CalendarCheck, CalendarDays, Check, ChevronRight, History, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { q as qq } from '@/components/movil/filas';
import { useGruposSemanal, type Grupo, type Item, type S } from '@/app/dashboard/administracion/cuadre-semanal/_components/grupos-semanal';
import { LiquidarSemanal } from './liquidar-semanal';
import { DetalleRegistroEscritorio } from './detalle-registro-escritorio';

/** Una sección (efectivo, tarjeta, compras…): marcar todo, total y sus registros. */
function Seccion({ g, entra, s, onAbrir }: { g: Grupo; entra: boolean; s: S; onAbrir: (i: Item) => void }) {
  const todos = g.items.every((i) => i.marcado);
  const sel = g.items.filter((i) => i.marcado);
  // Sin nada marcado muestra el total de todos sus registros; al marcar, solo lo marcado.
  const total = (sel.length ? sel : g.items).reduce((t, i) => t + i.monto, 0);
  return (
    <section className="mt-3">
      <div className="flex items-center justify-between gap-2 px-2 pb-1">
        <p className="min-w-0 truncate text-[13px] text-slate-400">
          {g.titulo} · {sel.length ? `${sel.length} de ${g.items.length}` : g.items.length}
          <span className={cn('ml-2 font-semibold tabular-nums', !sel.length ? 'text-slate-500' : entra ? 'text-emerald-400' : 'text-rose-400')}>{entra ? '+' : '−'}{qq(total)}</span>
        </p>
        <button type="button" onClick={() => g.items.forEach((i) => (todos ? i.marcado : !i.marcado) && s.handleSelect(i.id, !todos, i.tipo))}
          className="shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-semibold text-sky-400 hover:bg-[#1e1e1e]">{todos ? 'Quitar todo' : 'Marcar todo'}</button>
      </div>
      {g.items.map((i) => (
        <div key={i.key} className="flex items-center rounded-2xl hover:bg-[#2e2e2e]">
          <button type="button" onClick={() => s.handleSelect(i.id, !i.marcado, i.tipo)} aria-pressed={i.marcado} aria-label={i.marcado ? 'Quitar del cuadre' : 'Marcar para el cuadre'} className="shrink-0 p-2.5">
            <span className={cn('grid h-[22px] w-[22px] place-items-center rounded-full border-2', i.marcado ? 'border-sky-600 bg-sky-600 text-white' : 'border-[#48484a]')}>
              {i.marcado && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </span>
          </button>
          {/* El resto de la fila abre el detalle del registro. */}
          <button type="button" onClick={() => onAbrir(i)} className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-2 text-left">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[14.5px] font-semibold text-slate-100">{i.titulo}</span>
              <span className="block truncate text-[12.5px] text-slate-400">{i.sub}</span>
            </span>
            <span className={cn('shrink-0 text-[14.5px] font-bold tabular-nums', !i.marcado ? 'text-slate-500' : entra ? 'text-emerald-400' : 'text-rose-400')}>{entra ? '+' : '−'}{qq(i.monto)}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>
        </div>
      ))}
    </section>
  );
}

/** Entradas o salidas: título con el total marcado y sus secciones. */
function Lado({ titulo, grupos, entra, s, onAbrir }: { titulo: string; grupos: Grupo[]; entra: boolean; s: S; onAbrir: (i: Item) => void }) {
  if (!grupos.length) return null;
  const total = grupos.flatMap((g) => g.items).filter((i) => i.marcado).reduce((t, i) => t + i.monto, 0);
  return (
    <div className="mb-5">
      <div className="flex items-baseline justify-between px-2">
        <h2 className="text-[16px] font-bold text-slate-100">{titulo}</h2>
        <span className={cn('text-[15px] font-bold tabular-nums', entra ? 'text-emerald-400' : 'text-rose-400')}>{entra ? '+' : '−'}{qq(total)}</span>
      </div>
      {grupos.map((g) => <Seccion key={g.titulo} g={g} entra={entra} s={s} onAbrir={onAbrir} />)}
    </div>
  );
}

/** Izquierda: lo que entra y lo que sale, para marcar; derecha: el balance y la liquidación. */
export function SemanalEscritorio({ s }: { s: S }) {
  const [entradas, salidas] = useGruposSemanal(s);
  const [abierto, setAbierto] = useState<string | null>(null);
  const todos = [...entradas, ...salidas].flatMap((g) => g.items);
  const detalle = todos.find((i) => i.key === abierto);
  const marcados = todos.filter((i) => i.marcado).length;
  const abrir = (i: Item) => setAbierto(i.key);

  return (
    <div className="space-y-5 pb-2">
      <EncabezadoAcento titulo="Cuadre semanal" descripcion="Marca lo que entra y lo que sale de la semana y liquida el balance." icono={CalendarDays}
        accesos={<Link href="/dashboard/administracion/cuadre-semanal/historial" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
          <History className="h-4 w-4 text-emerald-400" />Historial</Link>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="flex min-h-0 flex-col bg-[#252526] p-4">
          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pt-1">
            {s.isLoading ? <div className="grid h-40 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-sky-400" /></div>
              : !s.hayDatosPendientes ? <Ilustracion icono={<CalendarCheck className="h-7 w-7" />} tono="emerald" titulo="Todo está al día" texto="No hay entradas ni salidas pendientes de cuadrar." />
              : <><Lado titulo="Entradas" grupos={entradas} entra s={s} onAbrir={abrir} /><Lado titulo="Salidas" grupos={salidas} entra={false} s={s} onAbrir={abrir} /></>}
          </div>
        </section>
        <LiquidarSemanal s={s} marcados={marcados} />
      </div>

      <DetalleRegistroEscritorio r={detalle ? { ...detalle, entra: entradas.some((g) => g.items.includes(detalle)) } : null} onCerrar={() => setAbierto(null)}
        onMarcar={() => detalle && s.handleSelect(detalle.id, !detalle.marcado, detalle.tipo)} firestore={s.firestore} sucursalId={s.sucursalId || ''} />
    </div>
  );
}
