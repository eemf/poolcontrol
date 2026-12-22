'use client';

import { CheckCircle2, Loader2, Minus, Plus, RotateCcw, Save, Type } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { FONT_SCALE_DEFAULT, FONT_SCALE_MAX, FONT_SCALE_MIN } from '@/components/comunes/user-font-scale-sync';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { PRESETS_FUENTE, usePreferenciaFuente } from '@/app/dashboard/configuraciones/apariencia/_hooks/use-preferencia-fuente';

const MAS = 'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1e1e1e] text-slate-200 hover:bg-[#313131] disabled:opacity-40';

/** Tamaño de fuente a dos tonos; a la izquierda se elige, a la derecha se ve cómo queda. */
export function FuenteEscritorio() {
  const h = usePreferenciaFuente();
  const e = h.escala;
  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Tamaño de fuente" icono={Type} descripcion="Qué tan grande se ve el texto en este equipo. Los demás no cambian." />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:min-h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col gap-5 bg-[#252526] p-5">
          <div className="px-1">
            <p className="text-[13px] text-slate-400">Tamaño actual</p>
            <p className="text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-50">{e}%</p>
            <p className="mt-1 text-[13px] text-slate-500">{((16 * e) / 100).toFixed(1)} px de letra normal</p>
          </div>

          <div className="space-y-1.5">
            {PRESETS_FUENTE.map((p) => {
              const on = e === p.escala;
              return (
                <button key={p.id} type="button" onClick={() => h.actualizarEscala(p.escala)}
                  className={cn('flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left', on ? 'bg-sky-600/15 ring-1 ring-sky-500' : 'bg-[#1e1e1e] hover:bg-[#313131]')}>
                  <span className="grid w-10 shrink-0 place-items-center font-bold text-sky-400" style={{ fontSize: `${(p.escala / 100) * 18}px` }}>Aa</span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[14.5px] font-bold text-slate-100">{p.nombre}</span>
                    <span className="block text-[12.5px] text-slate-400">{p.descripcion}</span>
                  </span>
                  <span className="shrink-0 text-[13px] font-semibold tabular-nums text-slate-400">{p.escala}%</span>
                  {on && <CheckCircle2 className="h-5 w-5 shrink-0 text-sky-400" />}
                </button>
              );
            })}
          </div>

          <div>
            <p className="mb-2 px-1 text-[13px] text-slate-400">O ajústalo a tu medida, entre {FONT_SCALE_MIN}% y {FONT_SCALE_MAX}%</p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => h.actualizarEscala(e - 2)} disabled={e <= FONT_SCALE_MIN} aria-label="Letra más pequeña" className={MAS}><Minus className="h-4 w-4" /></button>
              <input type="range" min={FONT_SCALE_MIN} max={FONT_SCALE_MAX} step={2} value={e} onChange={(ev) => h.actualizarEscala(Number(ev.target.value))} aria-label="Tamaño de fuente" className="min-w-0 flex-1 cursor-pointer accent-sky-500" />
              <button type="button" onClick={() => h.actualizarEscala(e + 2)} disabled={e >= FONT_SCALE_MAX} aria-label="Letra más grande" className={MAS}><Plus className="h-4 w-4" /></button>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-3 pt-2">
            {h.hayCambios ? <Nota tono="aviso">Ya se ve en toda la app, pero si no lo guardas vuelve al {h.escalaGuardada}% al recargar.</Nota>
              : <Nota tono="info">Guardado en este equipo al {h.escalaGuardada}%.</Nota>}
            <div className="flex gap-2">
              <button type="button" onClick={h.restablecerPreferencia} disabled={h.guardando || (e === FONT_SCALE_DEFAULT && h.escalaGuardada === FONT_SCALE_DEFAULT)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131] disabled:opacity-40"><RotateCcw className="h-4 w-4 text-slate-400" />Volver al 100%</button>
              <button type="button" onClick={() => h.guardarPreferencia()} disabled={h.guardando || !h.hayCambios} style={BLANCO}
                className="ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500 disabled:opacity-50">
                {h.guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Guardar tamaño
              </button>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 p-6">
          <p className="text-[13px] text-slate-400">Así se ve con {e}%</p>
          <div className="rounded-2xl bg-[#252526] p-5">
            <p className="text-[0.8125rem] text-slate-400">Mesa 4 · Billar Pool</p>
            <p className="text-[1.5rem] font-bold text-slate-50">Tiempo libre · 1 h 25 min</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[1.75rem] font-extrabold tabular-nums text-sky-400">Q42.50</span>
              <span style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[0.875rem] font-semibold"><CheckCircle2 className="h-4 w-4" />Cobrar</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[#252526] p-5">
            {[['Coca-Cola 600 ml', '2', 'Q20.00'], ['Papas fritas', '1', 'Q12.00'], ['Agua pura', '3', 'Q15.00']].map(([n, c, p]) => (
              <div key={n} className="flex items-center gap-3 py-1.5"><span className="flex-1 text-[0.9375rem] text-slate-200">{n}</span><span className="text-[0.875rem] text-slate-400">× {c}</span><span className="w-20 text-right text-[0.9375rem] font-bold tabular-nums text-slate-100">{p}</span></div>
            ))}
          </div>
          <p className="text-[0.875rem] leading-relaxed text-slate-400">Este es un texto de ejemplo, del tamaño de las descripciones y avisos. Elige el tamaño con el que leas cómodo sin acercarte a la pantalla.</p>
        </section>
      </div>
    </div>
  );
}
