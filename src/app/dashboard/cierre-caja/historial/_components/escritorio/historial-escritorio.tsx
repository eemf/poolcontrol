'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Archive, ArrowLeft, History, Loader2, Search, User, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { toDate, useHistorialCierreCaja } from '@/app/dashboard/cierre-caja/historial/_hooks/use-historial-cierre-caja';
import { colorDif, conPendiente, DetalleCierre, firmaDif } from './detalle-cierre';

const PASO = 15;

/** Historial de cierres de escritorio, dividido: a la izquierda los cierres, a la derecha el elegido. */
export function HistorialCierresEscritorio({ regresar }: { regresar: string }) {
  const h = useHistorialCierreCaja();
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [buscar, setBuscar] = useState(false);
  const buscando = buscar || !!h.filtro;
  useEffect(() => { h.setItemsPerPage(PASO); }, [h.mostrarTodos, h.filtro]); // eslint-disable-line react-hooks/exhaustive-deps
  const lista = h.cierresPaginados;
  // Sin elegir, se muestra el primero de la lista.
  const elegido = lista.find((x) => x.id === elegidoId) ?? lista[0] ?? null;
  const liquidado = lista.reduce((s, x) => s + (x.totalLiquidado ?? 0), 0);
  const cerrarBuscar = () => { h.setFiltro(''); setBuscar(false); };

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Historial de cierres" descripcion="Cierres de caja y sus entregas pendientes." icono={History}
        accesos={<Link href={regresar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"><ArrowLeft className="h-4 w-4 text-sky-400" />Regresar</Link>} />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col gap-3 rounded-[22px] bg-[#1e1e1e] p-4 lg:h-[calc(100dvh-12.5rem)]">
          <div className="flex items-center gap-2">
            {buscando ? (
              <label className="relative block flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={h.filtro} onChange={(e) => h.setFiltro(e.target.value)} placeholder="# de cierre, usuario u observación" autoFocus
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cerrarBuscar(); } }}
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
              </label>
            ) : (
              <div role="tablist" className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
                {([[false, 'Pendientes', h.totalPendientes], [true, 'Todos', h.totalCargados]] as const).map(([todos, t, n]) => {
                  const on = h.mostrarTodos === todos;
                  return (
                    <button key={t} role="tab" type="button" aria-selected={on} onClick={() => { h.setMostrarTodos(todos); setElegidoId(null); }} style={on ? BLANCO : undefined}
                      className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold', on ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>
                      {t}{on && !h.isLoading && <span className={cn('inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-black text-slate-950', todos ? 'bg-white' : 'bg-amber-400')}>{n}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            <button type="button" onClick={() => (buscando ? cerrarBuscar() : setBuscar(true))} aria-label={buscando ? 'Cerrar búsqueda' : 'Buscar cierre'} title={buscando ? 'Cerrar búsqueda' : 'Buscar cierre'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#252526] text-slate-300 hover:bg-[#313131]">
              {buscando ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>
          </div>

          <div className="px-1">
            <p className="text-[13px] text-slate-400">{h.mostrarTodos ? `Liquidado en ${h.totalItems} cierres` : 'Liquidado pendiente de entregar'}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-sky-400">{qq(liquidado)}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.isLoading ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
            ) : h.error ? (
              <p className="p-4 text-center text-[13.5px] text-rose-400">No se pudo cargar el historial: {h.error.message}</p>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 text-center">
                <Archive className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">{h.filtro ? 'Nada coincide con la búsqueda' : h.mostrarTodos ? 'No hay cierres registrados' : 'No hay entregas pendientes'}</p>
                {!h.mostrarTodos && !h.filtro && <p className="max-w-[260px] text-[13px] text-slate-400">Elige «Todos» para ver los cierres anteriores.</p>}
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]">
                {lista.map((x) => {
                  const on = elegido?.id === x.id, f = toDate(x.fecha), pend = conPendiente(x);
                  return (
                    <li key={x.id}>
                      <button type="button" onClick={() => setElegidoId(x.id)}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors', on ? 'bg-[#252526]' : 'hover:bg-[#252526]')}>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="flex items-center gap-2 text-[14.5px] font-bold text-slate-50">
                            #{x.idCuadre}<span className="font-medium text-slate-400">{format(f, "EEE d 'de' MMM, h:mm a", { locale: es })}</span>
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-slate-500">
                            {x.usuarioNombre && <><User className="h-3 w-3" />{x.usuarioNombre} · </>}
                            <span className={colorDif(x.diferencia)}>{x.diferencia === 0 ? 'Cuadre exacto' : firmaDif(x.diferencia)}</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className="block text-[15px] font-extrabold tabular-nums text-sky-400">{qq(x.totalLiquidado ?? 0)}</span>
                          <span className={cn('block text-[12px] font-semibold', pend ? 'text-amber-400' : 'text-emerald-400')}>{pend ? 'Pendiente' : 'Procesado'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {h.totalItems > lista.length && !h.isLoading && (
              <button type="button" onClick={() => h.setItemsPerPage(h.itemsPerPage + PASO)} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
                Ver más
              </button>
            )}
          </div>
        </section>

        <section className="rounded-[22px] bg-[#1e1e1e] p-6 lg:h-[calc(100dvh-12.5rem)] lg:overflow-y-auto custom-scrollbar">
          {elegido ? <DetalleCierre c={elegido} /> : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion icono={<Archive className="h-9 w-9" />} tono="sky" titulo="Elige un cierre" texto="Toca un cierre de la lista para ver su detalle." />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
