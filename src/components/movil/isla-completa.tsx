'use client';

import React, { useState } from 'react';
import { ChevronDown, Pin, PinOff } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import type { useDatosCaja } from '@/app/components/cash-display';
import { IslaIconos } from './isla-iconos';

type Datos = ReturnType<typeof useDatosCaja>;
type Metrica = { id: string; etiqueta: string; valor: string; icono: React.ElementType };

const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const entero = (n: number) => Math.round(n || 0).toLocaleString('es-GT');
const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]';
const TENUE = 'var(--mo-texto-3, rgba(255,255,255,.62))';
const LINEA = 'var(--mo-borde, rgba(255,255,255,.12))';

/** Lo que no cabe en la isla: unidades de monedas (fichas) y montos complementarios (filas). Solo lo que tiene valor. */
export function detalleCaja(d: Datos, tragamonedas = true) {
  const fichas: { etiqueta: string; valor: string; color: string }[] = [];
  const filas: { etiqueta: string; valor: string; color?: string }[] = [];
  if (tragamonedas) {
    if (d.monedasIniciales > 0) fichas.push({ etiqueta: 'Iniciales', valor: entero(d.monedasIniciales), color: 'var(--mo-texto, #FFFFFF)' });
    if (d.totalDeuda > 0) fichas.push({ etiqueta: 'Deuda', valor: entero(d.totalDeuda), color: 'var(--mo-rojo, #FF8A80)' });
    if (d.totalBase > 0) fichas.push({ etiqueta: 'Base', valor: entero(d.totalBase), color: 'var(--mo-acento, #5EEAD4)' });
    if (d.totalExtraccion > 0) fichas.push({ etiqueta: 'Extraídas', valor: entero(d.totalExtraccion), color: 'var(--mo-verde, #4ADE80)' });
    if (d.efectivoAcumuladoMonedas > 0) filas.push({ etiqueta: 'Acumulado Monedas', valor: q(d.efectivoAcumuladoMonedas) });
    if (d.totalMonedasCredito > 0) filas.push({ etiqueta: 'Monedas a Crédito', valor: q(d.totalMonedasCredito), color: 'var(--mo-ambar, #F5B94A)' });
    if (d.acumuladoMonedasTarjeta > 0) filas.push({ etiqueta: 'Monedas con Tarjeta', valor: q(d.acumuladoMonedasTarjeta), color: 'var(--mo-violeta, #C4B5FD)' });
    if (d.acumuladoMonedasTraslado > 0) filas.push({ etiqueta: 'Monedas Trasladadas', valor: q(d.acumuladoMonedasTraslado), color: 'var(--mo-violeta, #C4B5FD)' });
  }
  return { fichas, filas };
}

/**
 * Isla «Etiqueta con icono» completa: tocarla despliega los demás datos de caja; el alfiler la fija (siempre visible)
 * o la suelta (vuelve a la manija). `fijada` y `onFijar` vienen de la preferencia guardada del usuario.
 */
export function IslaCompleta({ datos, metricas, fijada, onFijar, className, tragamonedas = true }: {
  datos: Datos; metricas: Metrica[]; fijada: boolean; onFijar: () => void; className?: string; tragamonedas?: boolean;
}) {
  const [abierta, setAbierta] = useState(false);
  const { fichas, filas } = detalleCaja(datos, tragamonedas);
  const hayDetalle = fichas.length > 0 || filas.length > 0;
  const Alfiler = fijada ? PinOff : Pin;

  return (
    <div className={cn('relative', className)}>
      <IslaIconos metricas={metricas}
        className={cn('pr-[5.5rem] transition-[border-radius] duration-300', EASE, abierta && hayDetalle && '!rounded-b-none')} />
      {/* Acciones sobre la isla: fijar y desplegar. */}
      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 flex gap-1.5" style={abierta && hayDetalle ? { top: 26 } : undefined}>
        <button type="button" onClick={onFijar} aria-label={fijada ? 'Soltar barra' : 'Fijar barra'} aria-pressed={fijada}
          className="h-8 w-8 rounded-full grid place-items-center active:scale-95 transition"
          style={{ color: fijada ? 'var(--mo-acento, #5EEAD4)' : TENUE, background: fijada ? 'var(--mo-acento-suave, rgba(94,234,212,.16))' : 'rgba(255,255,255,.08)' }}>
          <Alfiler className="h-4 w-4" strokeWidth={2.3} />
        </button>
        {hayDetalle && (
          <button type="button" onClick={() => setAbierta((v) => !v)} aria-label={abierta ? 'Ocultar detalle' : 'Ver detalle'} aria-expanded={abierta}
            className="h-8 w-8 rounded-full grid place-items-center active:scale-95 transition"
            style={{ color: 'var(--mo-acento, #5EEAD4)', background: 'rgba(255,255,255,.08)' }}>
            <ChevronDown className={cn('h-4 w-4 transition-transform duration-300', EASE, abierta && 'rotate-180')} strokeWidth={2.4} />
          </button>
        )}
      </span>

      {hayDetalle && (
        <div aria-hidden={!abierta}
          className={cn('grid transition-[grid-template-rows,opacity] duration-300', EASE, abierta ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none')}>
          <div className="overflow-hidden min-h-0">
            <div className="rounded-b-[24px] px-4 pb-3.5 pt-3 space-y-2.5 -mt-px shadow-[0_10px_28px_rgba(14,32,64,0.22)]"
              style={{ background: 'var(--mo-isla, linear-gradient(160deg, #1A3360 0%, #123F55 100%))', color: 'var(--mo-texto, #FFFFFF)', borderTop: `1px solid ${LINEA}` }}>
              {fichas.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {fichas.map((f) => (
                    <span key={f.etiqueta} className="relative px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums" style={{ color: f.color }}>
                      <span className="absolute inset-0 rounded-full bg-current opacity-[0.14]" />
                      <span className="relative">{f.etiqueta} <b>{f.valor}</b></span>
                    </span>
                  ))}
                </div>
              )}
              {filas.length > 0 && (
                <dl>
                  {filas.map((f, i) => (
                    <div key={f.etiqueta} className="flex items-baseline justify-between gap-3 py-2 text-[13.5px] last:pb-0" style={i > 0 ? { borderTop: `1px solid ${LINEA}` } : undefined}>
                      <dt className="truncate" style={{ color: TENUE }}>{f.etiqueta}</dt>
                      <dd className="font-bold tabular-nums shrink-0" style={f.color ? { color: f.color } : undefined}>{f.valor}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
