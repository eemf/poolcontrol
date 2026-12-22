'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowLeft, ClipboardList, History, Loader2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { useHistorialAjustes } from '@/app/dashboard/administracion/inventario/historial/_hooks/use-historial-ajustes';
import { cambiosDe, DetalleAjuste, fechaDe } from './detalle-ajuste';

const PASO = 15;

/** Historial de revisiones de inventario de escritorio, dividido: a la izquierda las revisiones, a la derecha la elegida. */
export function HistorialInventarioEscritorio({ regresar }: { regresar: string }) {
  const h = useHistorialAjustes();
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const lista = h.ajustesFiltrados.slice(0, ver);
  const elegido = lista.find((x) => x.id === elegidoId) ?? lista[0] ?? null;
  const hayMas = h.ajustesFiltrados.length > ver || h.hayMasRegistros;
  const verMas = () => { if (h.ajustesFiltrados.length <= ver) h.cargarMas(); setVer(ver + PASO); };
  const conCambios = h.ajustesFiltrados.filter((a) => cambiosDe(a).length).length;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Historial de inventario" descripcion="Revisiones físicas y los ajustes de stock que dejaron." icono={History}
        accesos={<Link href={regresar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"><ArrowLeft className="h-4 w-4 text-sky-400" />Regresar</Link>} />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col gap-3 rounded-[22px] bg-[#1e1e1e] p-4 lg:h-[calc(100dvh-12.5rem)]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={h.filtro} onChange={(e) => { h.setFiltro(e.target.value); setVer(PASO); setElegidoId(null); }} placeholder="# de revisión, producto u observación"
              onKeyDown={(e) => e.key === 'Escape' && h.setFiltro('')}
              className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>

          <div className="px-1">
            <p className="text-[13px] text-slate-400">Revisiones {h.filtro ? 'encontradas' : 'registradas'}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-sky-400">{h.ajustesFiltrados.length}{h.hayMasRegistros && '+'}</p>
            <p className="text-[12.5px] text-slate-500">{conCambios} con ajustes de stock</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.isLoading ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
            ) : h.error ? (
              <p className="p-4 text-center text-[13.5px] text-rose-400">No se pudo cargar el historial: {h.error.message}</p>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 text-center">
                <ClipboardList className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">{h.filtro ? 'Nada coincide con la búsqueda' : 'Todavía no hay revisiones'}</p>
                {!h.filtro && <p className="max-w-[260px] text-[13px] text-slate-400">Las revisiones que guardes desde Inventario aparecerán aquí.</p>}
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]">
                {lista.map((x) => {
                  const on = elegido?.id === x.id, n = cambiosDe(x).length;
                  return (
                    <li key={x.id}>
                      <button type="button" onClick={() => setElegidoId(x.id)}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors', on ? 'bg-[#252526]' : 'hover:bg-[#252526]')}>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="flex items-center gap-2 text-[14.5px] font-bold text-slate-50">
                            #{x.idAjuste}<span className="font-medium text-slate-400">{format(fechaDe(x), "EEE d 'de' MMM, h:mm a", { locale: es })}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{(x.detalles || []).length} productos{x.observaciones ? ` · ${x.observaciones}` : ''}</span>
                        </span>
                        <span className={cn('shrink-0 text-right text-[13px] font-semibold', n ? 'text-amber-400' : 'text-emerald-400')}>{n ? `${n} ${n === 1 ? 'ajuste' : 'ajustes'}` : 'Sin cambios'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {hayMas && !h.isLoading && lista.length > 0 && (
              <button type="button" onClick={verMas} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">Ver más</button>
            )}
          </div>
        </section>

        <section className="rounded-[22px] bg-[#1e1e1e] p-6 lg:h-[calc(100dvh-12.5rem)] lg:overflow-y-auto custom-scrollbar">
          {elegido ? <DetalleAjuste key={elegido.id} a={elegido} /> : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion icono={<ClipboardList className="h-9 w-9" />} tono="sky" titulo="Elige una revisión" texto="Toca una revisión de la lista para ver qué productos cambiaron." />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
