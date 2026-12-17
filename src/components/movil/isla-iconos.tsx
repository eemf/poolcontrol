'use client';

import type React from 'react';

import { cn } from '@/lib/utils';

/** Isla con iconos: fondo azul en claro y gris verdoso en oscuro; cada dato con su icono y color propio. */
type Metrica = { id: string; etiqueta: string; valor: string; icono: React.ElementType };

// Color de cada dato: claros sobre el azul de la Isla; en oscuro, los del modo oscuro.
const TONO: Record<string, string> = {
  efectivo: 'var(--mo-acento, #5EEAD4)',
  tarjeta: 'var(--mo-violeta, #C4B5FD)',
  monedas: 'var(--mo-ambar, #F5B94A)',
  vmonedas: 'var(--mo-verde, #4ADE80)',
};
const tono = (id: string) => TONO[id] ?? 'var(--mo-texto, #FFFFFF)';
const FONDO = {
  background: 'var(--mo-isla, linear-gradient(135deg, #14284B 0%, #1C3764 70%, #105560 100%))',
  color: 'var(--mo-texto, #FFFFFF)',
  border: '1px solid var(--mo-borde, rgba(255,255,255,.12))',
};
const TENUE = 'var(--mo-texto-3, rgba(255,255,255,.62))';
const NUM = 'font-extrabold tabular-nums tracking-[-0.02em] whitespace-nowrap';

/** Isla «Etiqueta con icono»: icono pequeño junto a cada nombre y el monto debajo; el efectivo en su color. */
export function IslaIconos({ metricas, className }: { metricas: Metrica[]; className?: string }) {
  return (
    <div className={cn('rounded-[24px] shadow-[0_10px_28px_rgba(14,32,64,0.22)] px-4 py-2.5 flex gap-3', className)} style={FONDO}>
      {metricas.map((m) => (
        <span key={m.id} className="flex-1 min-w-0 leading-tight">
          <span className="flex items-center gap-1 text-[10.5px] font-medium whitespace-nowrap" style={{ color: TENUE }}>
            <m.icono className="h-3 w-3 shrink-0" style={{ color: tono(m.id) }} strokeWidth={2.4} />{m.etiqueta}
          </span>
          <span className={cn('block mt-0.5 text-[14.5px]', NUM)} style={m.id === 'efectivo' ? { color: tono(m.id) } : undefined}>{m.valor}</span>
        </span>
      ))}
    </div>
  );
}
