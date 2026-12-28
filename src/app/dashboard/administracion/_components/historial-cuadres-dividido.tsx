'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarCheck, History, Loader2, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { qN } from './piezas-detalle-cuadre';

const PASO = 15;
const REDONDO = 'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]';

type Historial<T> = {
  cargando: boolean; error: Error | null; filtro: string; setFiltro: (f: string) => void; cuadresFiltrados: T[]; hayMasRegistros: boolean; cargarMas: () => void;
  // Solo los cuadres que se entregan después (semanal y tragamonedas) separan pendientes de todos.
  mostrarTodos?: boolean; setMostrarTodos?: (t: boolean) => void; totalPendientes?: number; totalTodos?: number;
};
type Fila = { titulo: string; sub: string; monto: number; pie: string; tono: string };

/** Historial de cuadres a dos tonos: a la izquierda la lista, a la derecha el cuadre elegido. Lo usan el semanal, el mensual y el de tragamonedas. */
export function HistorialCuadresDividido<T extends { id: string }>({ titulo, descripcion, regresar, buscarPor, etiqueta, h, fila, detalle }: {
  titulo: string; descripcion: string; regresar: string; buscarPor: string; etiqueta: string; h: Historial<T>; fila: (c: T) => Fila; detalle: (c: T) => ReactNode;
}) {
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const [buscar, setBuscar] = useState(false);
  const total = h.cuadresFiltrados.length;
  const lista = h.cuadresFiltrados.slice(0, ver);
  const elegido = lista.find((c) => c.id === elegidoId) ?? lista[0] ?? null;
  const pestanas = !!h.setMostrarTodos;
  const buscando = buscar || !!h.filtro || !pestanas;
  const cambiar = (fn: () => void) => { fn(); setVer(PASO); setElegidoId(null); };
  const cerrarBuscar = () => { cambiar(() => h.setFiltro('')); setBuscar(false); };
  const verMas = () => { if (total <= ver) h.cargarMas(); setVer(ver + PASO); };

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo={titulo} descripcion={descripcion} icono={History}
        accesos={<Link href={regresar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"><ArrowLeft className="h-4 w-4 text-sky-400" />Regresar</Link>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-2">
            {buscando ? (
              <label className="relative block flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={h.filtro} onChange={(e) => cambiar(() => h.setFiltro(e.target.value))} placeholder={buscarPor} aria-label={buscarPor} autoFocus={pestanas}
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cerrarBuscar(); } }}
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
              </label>
            ) : (
              <div role="tablist" className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-[#1e1e1e] p-1">
                {([[false, 'Pendientes', h.totalPendientes], [true, 'Todos', h.totalTodos]] as const).map(([todos, t, n]) => {
                  const on = h.mostrarTodos === todos;
                  return (
                    <button key={t} role="tab" type="button" aria-selected={on} onClick={() => cambiar(() => h.setMostrarTodos?.(todos))} style={on ? BLANCO : undefined}
                      className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold', on ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>
                      {t}{on && !h.cargando && <span className={cn('inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-black text-slate-950', todos ? 'bg-white' : 'bg-amber-400')}>{n}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {pestanas && (
              <button type="button" onClick={() => (buscando ? cerrarBuscar() : setBuscar(true))} aria-label={buscando ? 'Cerrar búsqueda' : 'Buscar cuadre'} title={buscando ? 'Cerrar búsqueda' : 'Buscar cuadre'} className={REDONDO}>
                {buscando ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              </button>
            )}
          </div>

          <div className="px-1">
            <p className="text-[13px] text-slate-400">{etiqueta} en {total} {total === 1 ? 'cuadre' : 'cuadres'}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-sky-400">{h.cargando ? '—' : qN(h.cuadresFiltrados.reduce((s, c) => s + (fila(c).monto || 0), 0))}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
            ) : h.error ? (
              <p className="p-4 text-center text-[13.5px] text-rose-400">No se pudo cargar el historial: {h.error.message}</p>
            ) : lista.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <CalendarCheck className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">{h.filtro ? 'Nada coincide con la búsqueda' : pestanas && !h.mostrarTodos ? 'No hay cuadres pendientes' : 'No hay cuadres registrados'}</p>
                {pestanas && !h.mostrarTodos && !h.filtro && <p className="max-w-[260px] text-[13px] text-slate-400">Elige «Todos» para ver los cuadres anteriores.</p>}
              </div>
            ) : (
              <ul className="space-y-0.5">
                {lista.map((c) => {
                  const f = fila(c), on = elegido?.id === c.id;
                  return (
                    <li key={c.id}>
                      <button type="button" onClick={() => setElegidoId(c.id)} aria-pressed={on}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors', on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{f.titulo}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{f.sub}</span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className={cn('block text-[15px] font-extrabold tabular-nums', f.monto < 0 ? 'text-rose-400' : 'text-sky-400')}>{qN(f.monto)}</span>
                          <span className={cn('block text-[12px] font-semibold', f.tono)}>{f.pie}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {(total > ver || h.hayMasRegistros) && !h.cargando && !h.error && (
              <button type="button" onClick={verMas} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">Ver más</button>
            )}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido && !h.cargando ? detalle(elegido) : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion icono={<CalendarCheck className="h-9 w-9" />} tono="sky" titulo="Elige un cuadre" texto="Toca un cuadre de la lista para ver su detalle." />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
