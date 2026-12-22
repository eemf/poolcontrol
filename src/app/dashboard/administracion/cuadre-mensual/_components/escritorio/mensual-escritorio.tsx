'use client';

import Link from 'next/link';
import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, CalendarCheck, Check, ChevronRight, History, Loader2, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { totalesMes, type M } from '@/app/dashboard/administracion/cuadre-mensual/_components/totales-mes';
import { LiquidarMensual, qN } from './liquidar-mensual';
import { DetalleSemana } from './detalle-semana';

/** Izquierda: los cuadres semanales pendientes, para marcar los que cierran el mes; derecha: el cálculo y la liquidación. */
export function MensualEscritorio({ m }: { m: M }) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const tot = totalesMes(m);
  const { lista, n } = tot;
  const todos = lista.length > 0 && n === lista.length;
  const semana = lista.find((c) => c.id === abierto);

  return (
    <div className="space-y-5 pb-2">
      <EncabezadoAcento titulo="Cuadre mensual" descripcion="Marca los cuadres semanales que cierran el mes y liquida el balance." icono={Calendar}
        accesos={<Link href="/dashboard/administracion/cuadre-mensual/historial" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
          <History className="h-4 w-4 text-emerald-400" />Historial</Link>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="flex min-h-0 flex-col bg-[#252526] p-4">
          {m.error ? <Ilustracion icono={<ShieldAlert className="h-7 w-7" />} tono="rose" titulo="No se pudo cargar" texto="Revisa tus permisos de administración." />
            : m.cargando ? <div className="grid h-40 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-sky-400" /></div>
            : !lista.length ? <Ilustracion icono={<CalendarCheck className="h-7 w-7" />} tono="emerald" titulo="Todo está al día" texto="No hay cuadres semanales pendientes de cerrar." />
            : (<>
              <div className="flex items-center justify-between px-2 pb-1">
                <p className="text-[13px] text-slate-400">Cuadres semanales · {n ? `${n} de ${lista.length}` : lista.length}</p>
                <button type="button" onClick={m.handleSelectAll} className="rounded-full px-2.5 py-1 text-[12.5px] font-semibold text-sky-400 hover:bg-[#1e1e1e]">{todos ? 'Quitar todo' : 'Marcar todo'}</button>
              </div>
              <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
                {lista.map((c) => {
                  const marcado = m.selectedCuadres.has(c.id);
                  const bal = c.resumen.balanceLiquidado || 0;
                  return (
                    <div key={c.id} className="flex items-center rounded-2xl hover:bg-[#2e2e2e]">
                      <button type="button" onClick={() => m.handleSelectCuadre(c.id, !marcado)} aria-pressed={marcado} aria-label={marcado ? 'Quitar del mes' : 'Marcar para el mes'} className="shrink-0 p-2.5">
                        <span className={cn('grid h-[22px] w-[22px] place-items-center rounded-full border-2', marcado ? 'border-sky-600 bg-sky-600 text-white' : 'border-[#48484a]')}>
                          {marcado && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                        </span>
                      </button>
                      {/* El resto de la fila abre el detalle de la semana. */}
                      <button type="button" onClick={() => setAbierto(c.id)} className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-2 text-left">
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-semibold text-slate-100">Cuadre semanal #{c.idCuadreSemanal}</span>
                          <span className="block truncate text-[12.5px] text-slate-400">{format(c.fecha.toDate(), "d 'de' MMMM yyyy · h:mm a", { locale: es })}</span>
                        </span>
                        <span className={cn('shrink-0 text-[14.5px] font-bold tabular-nums', !marcado ? 'text-slate-500' : bal < 0 ? 'text-rose-400' : 'text-slate-100')}>{qN(bal)}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="px-2 pt-2 text-[12.5px] text-slate-500">Total de lo liquidado en todas: {q(lista.reduce((a, c) => a + (c.resumen.balanceLiquidado || 0), 0))}</p>
            </>)}
        </section>
        <LiquidarMensual m={m} tot={tot} />
      </div>

      <DetalleSemana c={semana ?? null} marcado={!!semana && m.selectedCuadres.has(semana.id)} onCerrar={() => setAbierto(null)}
        onMarcar={() => semana && m.handleSelectCuadre(semana.id, !m.selectedCuadres.has(semana.id))} />
    </div>
  );
}
