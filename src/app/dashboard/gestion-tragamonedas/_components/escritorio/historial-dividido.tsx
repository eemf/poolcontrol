'use client';

import { useEffect, useMemo, useState } from 'react';
import { History, Landmark, Loader2, MinusCircle, Search, Trophy, Undo2 } from 'lucide-react';
import { collection, limit, orderBy, query, where } from 'firebase/firestore';
import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import type { GeneralesTragamonedas, HistorialTragamonedas } from '@/lib/tipos';
import { toDate } from '@/lib/firebase/servicios/utils';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { TragamonedasConDocId } from '@/app/dashboard/gestion-tragamonedas/_hooks/use-gestion-tragamonedas';
import { Fila, TIPOS } from './piezas-traga';

const PASO = 50;
const dia = (d: Date) => (isToday(d) ? 'Hoy' : isYesterday(d) ? 'Ayer' : format(d, "EEEE d 'de' MMMM", { locale: es }).replace(/^./, (c) => c.toUpperCase()));

/**
 * Historial de una máquina: a la izquierda este turno o todo y el resumen; a la derecha la búsqueda
 * y los movimientos por día, cada uno con su botón de anular. Las mismas consultas que la página real.
 */
export function HistorialDividido({ maquina, gen, sucursalId, fechaInicioPeriodo, onCerrar, onAnular }: {
  maquina: TragamonedasConDocId | null; gen?: GeneralesTragamonedas; sucursalId: string; fechaInicioPeriodo: Date | null;
  onCerrar: () => void; onAnular: (i: HistorialTragamonedas) => void;
}) {
  const { firestore } = useFirebase();
  const [todo, setTodo] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(PASO);
  const abierto = !!maquina;
  const id = maquina?.docId ?? '';

  useEffect(() => { if (abierto) { setTodo(false); setBusqueda(''); setLimite(PASO); } }, [abierto, id]);
  useEffect(() => setLimite(PASO), [todo]);

  const consulta = useMemoFirebase(() => {
    if (!firestore || !abierto || !sucursalId || !id) return null;
    const ref = collection(firestore, `sucursales/${sucursalId}/tragamonedas/${id}/historial`);
    // «Todo» se pide de 50 en 50 (uno extra para saber si hay más).
    return todo ? query(ref, orderBy('fecha', 'desc'), limit(limite + 1)) : query(ref, where('fecha', '>=', fechaInicioPeriodo || new Date(0)), orderBy('fecha', 'desc'));
  }, [firestore, abierto, sucursalId, id, todo, fechaInicioPeriodo, limite]);
  const { data, isLoading } = useCollection<HistorialTragamonedas>(consulta);

  const lista = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    return (todo ? (data ?? []).slice(0, limite) : data ?? [])
      .filter((i) => !t || i.descripcion?.toLowerCase().includes(t) || TIPOS[i.tipo]?.texto.toLowerCase().includes(t) || String(i.monto).includes(t))
      .sort((a, b) => toDate(b.fecha).getTime() - toDate(a.fecha).getTime());
  }, [data, busqueda, todo, limite]);
  const hayMas = todo && (data?.length ?? 0) > limite;
  const resumen = useMemo(() => {
    const r = { premios: 0, base: 0, extraccion: 0 };
    for (const i of lista) if (!i.anulado) { if (i.tipo === 'base') r.base += i.monto; else if (i.tipo === 'extraccion') r.extraccion += i.monto; else r.premios += i.monto; }
    return r;
  }, [lista]);
  const grupos = useMemo(() => {
    const m = new Map<string, HistorialTragamonedas[]>();
    for (const i of lista) { const k = dia(toDate(i.fecha)); m.set(k, [...(m.get(k) ?? []), i]); }
    return [...m.entries()];
  }, [lista]);
  const deuda = gen?.totalDeuda || 0;

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}
        className="max-w-[880px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid h-[580px] grid-cols-[280px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><History className="h-[22px] w-[22px] text-sky-400" />Historial</DialogTitle>
              <DialogDescription className="mt-0.5 truncate text-[13px] text-slate-400">{maquina?.nombre}</DialogDescription>
            </div>
            <div className="text-center">
              <p className="text-[13px] text-slate-400">Deuda actual</p>
              <p className={cn('text-[34px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', deuda > 0 ? 'text-rose-400' : 'text-emerald-400')}>{deuda > 0 ? qq(deuda) : 'Al día'}</p>
            </div>
            <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-[#1e1e1e] p-1">
              {([[false, 'Este turno'], [true, 'Todo']] as const).map(([v, t]) => (
                <button key={t} role="tab" type="button" aria-selected={todo === v} onClick={() => setTodo(v)} style={todo === v ? BLANCO : undefined}
                  className={cn('h-9 rounded-full text-[13.5px] font-semibold', todo === v ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{t}</button>
              ))}
            </div>
            <div>
              <p className="text-[12.5px] font-medium text-slate-500">{todo ? 'En lo mostrado' : 'En este turno'}</p>
              <ul className="divide-y divide-[#2e2e2e]">
                <Fila I={Trophy} color="text-amber-400" t="Premios" v={qq(resumen.premios)} />
                <Fila I={Landmark} color="text-sky-400" t="Base" v={qq(resumen.base)} />
                <Fila I={MinusCircle} color="text-emerald-400" t="Extraído" v={qq(resumen.extraccion)} />
              </ul>
            </div>
          </aside>

          <div className="flex min-h-0 min-w-0 flex-col gap-3 p-6">
            <label className="relative mr-8 block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar tipo, descripción o monto"
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {isLoading ? (
                <div className="flex h-full items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              ) : grupos.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                  <History className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                  <p className="text-[15px] font-semibold text-slate-200">Sin movimientos</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">{busqueda.trim() ? 'Nada coincide con la búsqueda.' : todo ? 'Esta máquina aún no tiene movimientos.' : 'No hay premios, bases ni extracciones en este turno.'}</p>
                </div>
              ) : (
                grupos.map(([k, items]) => (
                  <section key={k} className="pb-2">
                    <h3 className="sticky top-0 z-10 bg-[#1e1e1e] py-1.5 text-[12.5px] font-semibold text-slate-500">{k}</h3>
                    <ul className="divide-y divide-[#2e2e2e]/70">
                      {items.map((i) => <Movimiento key={i.id} i={i} onAnular={() => onAnular(i)} />)}
                    </ul>
                  </section>
                ))
              )}
              {hayMas && !isLoading && (
                <button type="button" onClick={() => setLimite((l) => l + PASO)} className="mx-auto mt-2 flex h-10 items-center rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">Ver más</button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Un movimiento: icono plano, tipo y hora, el monto con su signo y el botón de anular. */
function Movimiento({ i, onAnular }: { i: HistorialTragamonedas; onAnular: () => void }) {
  const t = TIPOS[i.tipo] ?? TIPOS.base;
  const detalle = i.descripcion && i.descripcion.toLowerCase() !== t.texto.toLowerCase() ? i.descripcion : '';
  return (
    <li className={cn('group/mov flex items-center gap-3 py-3', i.anulado && 'opacity-55')}>
      <t.I className={cn('h-5 w-5 shrink-0', t.color)} strokeWidth={1.8} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="flex items-center gap-2 text-[14px] font-semibold text-slate-100">{t.texto}{i.anulado && <span className="text-[12px] font-semibold text-rose-400">Anulado</span>}</span>
        <span className="block truncate text-[12.5px] text-slate-500">{format(toDate(i.fecha), 'h:mm a', { locale: es })}{detalle && ` · ${detalle}`}</span>
      </span>
      <span className={cn('shrink-0 text-[15px] font-bold tabular-nums', i.anulado ? 'text-slate-500 line-through' : t.color || 'text-slate-100')}>{t.signo}{qq(i.monto)}</span>
      {!i.anulado && (
        <button type="button" onClick={onAnular} title="Anular movimiento" aria-label="Anular movimiento"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 opacity-0 hover:bg-rose-500/10 hover:text-rose-400 focus:opacity-100 group-hover/mov:opacity-100">
          <Undo2 className="h-4 w-4" />
        </button>
      )}
      {i.anulado && <span className="w-8 shrink-0" />}
    </li>
  );
}
