'use client';

import React, { useEffect } from 'react';
import { Check, Loader2, Minus, Plus } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { FONT_SCALE_DEFAULT, FONT_SCALE_MAX, FONT_SCALE_MIN } from '@/components/comunes/user-font-scale-sync';
import { PRESETS_FUENTE, usePreferenciaFuente } from '../_hooks/use-preferencia-fuente';

type H = ReturnType<typeof usePreferenciaFuente>;

/** Tamaño de letra en el teléfono: tamaños rápidos, ajuste fino, muestra y guardar. Solo afecta a este dispositivo. */
export function FuenteMovil({ h }: { h: H }) {
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const e = h.escala;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Tamaño de letra</h1>
      <p className="mt-1 text-[13px] text-[#5A6B85]">Solo cambia en este dispositivo.</p>

      <div className="mt-4 divide-y divide-[#EEF1F6]">
        {PRESETS_FUENTE.map((p) => {
          const si = e === p.escala;
          return (
            <button key={p.id} type="button" onClick={() => h.actualizarEscala(p.escala)} className="w-full py-3 flex items-center gap-3 text-left active:opacity-70">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold">{p.nombre} <span className="font-normal text-[#8A97AB] tabular-nums">· {p.escala} %</span></span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{p.descripcion}</span>
              </span>
              <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center', si ? 'bg-[#0B7C77] text-white' : 'ring-2 ring-inset ring-[#C9D3E1]')}>{si && <Check className="h-4 w-4" strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <p className="pb-1.5 text-[13px] font-medium text-[#5A6B85]">Tamaño exacto</p>
        <div className="h-12 rounded-full bg-[#F4F7FB] flex items-center px-1">
          <button type="button" aria-label="Más pequeño" disabled={e <= FONT_SCALE_MIN} onClick={() => h.actualizarEscala(e - 2)} className="h-10 w-10 shrink-0 rounded-full bg-white grid place-items-center active:bg-[#E3E8F0] disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <span className="flex-1 text-center text-[18px] font-bold tabular-nums">{e} %</span>
          <button type="button" aria-label="Más grande" disabled={e >= FONT_SCALE_MAX} onClick={() => h.actualizarEscala(e + 2)} className="h-10 w-10 shrink-0 rounded-full bg-white grid place-items-center active:bg-[#E3E8F0] disabled:opacity-40"><Plus className="h-4 w-4" /></button>
        </div>
        <input type="range" min={FONT_SCALE_MIN} max={FONT_SCALE_MAX} step={2} value={e} onChange={(ev) => h.actualizarEscala(Number(ev.target.value))}
          className="mt-3 w-full accent-[#0B7C77]" aria-label="Tamaño de letra en porcentaje" />
      </div>

      <section className="mt-5 space-y-2">
        <h3 className="text-[13px] font-medium text-[#5A6B85]">Así se ve</h3>
        <div className="rounded-3xl bg-[#F4F7FB] px-5 py-4" style={{ fontSize: `${e}%` }}>
          <p className="text-[1em] font-semibold">Mesa 4 · tiempo libre</p>
          <p className="text-[0.85em] text-[#8A97AB] mt-0.5">1 h 25 min · Pool</p>
          <p className="text-[1.4em] font-bold tabular-nums mt-2">Q125.00</p>
        </div>
      </section>

      <div className="mt-auto pt-6 space-y-1">
        <button type="button" disabled={h.guardando || !h.hayCambios} onClick={() => h.guardarPreferencia()}
          className="w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40">
          {h.guardando && <Loader2 className="h-4 w-4 animate-spin" />}Guardar
        </button>
        <button type="button" disabled={h.guardando || (e === FONT_SCALE_DEFAULT && h.escalaGuardada === FONT_SCALE_DEFAULT)} onClick={h.restablecerPreferencia}
          className="w-full h-11 rounded-full text-[15px] font-semibold text-[#5A6B85] active:bg-[#F1F4F8] disabled:opacity-40">Volver a 100 %</button>
      </div>
    </div>
  );
}
