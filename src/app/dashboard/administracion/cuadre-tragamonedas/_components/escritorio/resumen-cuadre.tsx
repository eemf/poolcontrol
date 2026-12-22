'use client';

import { PiggyBank } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { MontoCentrado } from './monto-centrado';
import type { C } from './cuadre-escritorio';

const Paso = ({ t, v, clase }: { t: string; v: number; clase?: string }) => (
  <div className={cn('flex justify-between py-[5px] text-[14px] text-slate-300', clase)}><span>{t}</span><span className="tabular-nums">{qq(v)}</span></div>
);

/** La ganancia del período, cómo se calcula y lo que queda para el siguiente. */
export function ResumenCuadre({ c }: { c: C }) {
  const r = c.resumen;
  return (
    <section className="flex min-h-0 flex-col overflow-y-auto p-6">
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col gap-6">
        <div>
          <p className="text-[13px] text-slate-400">Ganancia del período ({c.porcentajeGanancia}%)</p>
          <p className={cn('text-[44px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', c.gananciaEstimada < 0 ? 'text-rose-400' : 'text-sky-400')}>{qq(c.gananciaEstimada)}</p>
        </div>

        <div>
          <p className="mb-1 text-[13px] font-semibold text-slate-400">Cómo se calcula</p>
          <Paso t="Sacado a mano" v={r.totalManual} />
          <Paso t="+ Extracción registrada" v={r.totalExtraccionNeta} />
          <Paso t="− Base devuelta" v={r.totalBase} clase="text-rose-300" />
          <Paso t="= Neto" v={r.totalNeto} clase="font-semibold text-slate-100" />
          {c.porcentajeGanancia !== 100 && <Paso t={`× ${c.porcentajeGanancia}% para la sala`} v={c.gananciaEstimada} clase="font-semibold text-sky-300" />}
        </div>

        <div className="space-y-4">
          <p className="text-[13px] font-semibold text-slate-400">Para el siguiente período</p>
          <div className="grid grid-cols-2 gap-3">
            <MontoCentrado etiqueta="Monedas que quedan" valor={String(c.existenciaSiguiente)} onCambio={c.setExistenciaSiguiente} />
            <MontoCentrado etiqueta="Efectivo que queda" valor={String(c.efectivoSiguientePeriodo)} onCambio={c.setEfectivoSiguientePeriodo} />
          </div>
          <MontoCentrado etiqueta="Ganancia que se traslada" valor={c.gananciaATrasladar === 0 ? '' : String(c.gananciaATrasladar)} onCambio={c.setGananciaATrasladar} />
          <label className="block">
            <span className="mb-1.5 block text-center text-[13px] text-slate-400">Notas (opcional)</span>
            <textarea value={c.observaciones} onChange={(e) => c.setObservaciones(e.target.value)} rows={2} placeholder="Ej.: cuadre de la semana"
              className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#252526] px-4 py-3 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>
        </div>

        <button type="button" onClick={() => c.setAlertaAbierta(true)} disabled={c.procesando || c.isLoading || !c.maquinasConGenerales.length} style={BLANCO}
          className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
          <PiggyBank className="h-4 w-4" />Cerrar cuadre
        </button>
      </div>
    </section>
  );
}
