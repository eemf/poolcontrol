'use client';

import React, { useState } from 'react';
import { Banknote, ChevronDown, Coins, CreditCard, Dices } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';

export interface DatosBarraPrueba {
  totalEfectivo: number;
  totalVentasTarjeta: number;
  monedas: number;
  totalVentasMonedas: number;
  efectivoAcumuladoMonedas: number;
  monedasIniciales: number;
  totalDeuda: number;
  totalBase: number;
  totalExtraccion: number;
  totalMonedasCredito: number;
  acumuladoMonedasTarjeta: number;
  acumuladoMonedasTraslado: number;
  tragamonedas: boolean;
}

const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const entero = (n: number) => Math.round(n || 0).toLocaleString('es-GT');

/** Curva suave estilo iOS para el morph de la Isla Dinámica. */
const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]';

/** Datos complementarios sin duplicar ninguno de los datos principales de la barra cerrada. */
function obtenerComplementarios(d: DatosBarraPrueba) {
  const unidades: { etiqueta: string; valor: string; claro: string; oscuro: string; chipOscuro: string; chipClaro: string }[] = [];
  const montos: { etiqueta: string; valor: string; claro?: string; oscuro?: string }[] = [];

  if (d.tragamonedas) {
    if (d.monedasIniciales > 0) {
      unidades.push({
        etiqueta: 'Iniciales',
        valor: entero(d.monedasIniciales),
        claro: 'text-[#14284B]',
        oscuro: 'text-white',
        chipOscuro: 'bg-white/10 text-white',
        chipClaro: 'bg-[#EDF1F7] text-[#14284B]',
      });
    }
    if (d.totalDeuda > 0) {
      unidades.push({
        etiqueta: 'Deuda',
        valor: entero(d.totalDeuda),
        claro: 'text-[#C0392B]',
        oscuro: 'text-[#FF6B5E]',
        chipOscuro: 'bg-[#FF6B5E]/15 text-[#FF8A80]',
        chipClaro: 'bg-[#FBE3E0] text-[#C0392B]',
      });
    }
    if (d.totalBase > 0) {
      unidades.push({
        etiqueta: 'Base',
        valor: entero(d.totalBase),
        claro: 'text-[#0B7C77]',
        oscuro: 'text-[#2DD4BF]',
        chipOscuro: 'bg-[#2DD4BF]/15 text-[#2DD4BF]',
        chipClaro: 'bg-[#E1F3F2] text-[#0B7C77]',
      });
    }
    if (d.totalExtraccion > 0) {
      unidades.push({
        etiqueta: 'Extraídas',
        valor: entero(d.totalExtraccion),
        claro: 'text-[#1F8A4C]',
        oscuro: 'text-[#4ADE80]',
        chipOscuro: 'bg-[#4ADE80]/15 text-[#4ADE80]',
        chipClaro: 'bg-[#DCF2E4] text-[#1F8A4C]',
      });
    }

    if (d.efectivoAcumuladoMonedas > 0) montos.push({ etiqueta: 'Acumulado monedas', valor: q(d.efectivoAcumuladoMonedas), oscuro: 'text-white' });
    if (d.totalMonedasCredito > 0) montos.push({ etiqueta: 'Monedas a crédito', valor: q(d.totalMonedasCredito), claro: 'text-[#B26A00]', oscuro: 'text-[#F5B94A]' });
    if (d.acumuladoMonedasTarjeta > 0) montos.push({ etiqueta: 'Monedas con tarjeta', valor: q(d.acumuladoMonedasTarjeta), claro: 'text-[#0B7C77]', oscuro: 'text-[#2DD4BF]' });
    if (d.acumuladoMonedasTraslado > 0) montos.push({ etiqueta: 'Monedas trasladadas', valor: q(d.acumuladoMonedasTraslado), claro: 'text-[#6B4FBB]', oscuro: 'text-[#C4B5FD]' });
  }

  return { unidades, montos, hay: unidades.length > 0 || montos.length > 0 };
}

/** Acordeón fluido con CSS Grid (0fr → 1fr) para que la isla se expanda sin saltos bruscos. */
function DesplegableFluido({ abierta, children }: { abierta: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-hidden={!abierta}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-300',
        EASE,
        abierta ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none',
      )}
    >
      <div className="overflow-hidden min-h-0">
        <div className={cn('transition-transform duration-300', EASE, abierta ? 'translate-y-0' : '-translate-y-1.5')}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * VARIANTE 1A: Isla Compacta con Iconos Semánticos.
 * 1 sola línea con iconos nítidos (Efectivo, Tarjeta si > 0, Monedas, Ef. monedas período) + morph fluido a cuadrícula oscura.
 */
export function IslaVarianteA({ d }: { d: DatosBarraPrueba }) {
  const [abierta, setAbierta] = useState(false);
  const comp = obtenerComplementarios(d);
  const hayTarjeta = d.totalVentasTarjeta > 0;

  return (
    <div className="flex justify-center">
      <section
        style={{ background: 'linear-gradient(135deg, #14284B 0%, #1B345E 65%, #0F535E 100%)' }}
        className={cn(
          'text-white shadow-[0_12px_30px_rgba(14,32,64,0.30)] ring-1 ring-white/15 overflow-hidden transition-[max-width,border-radius,box-shadow] duration-300',
          EASE,
          abierta ? 'w-full max-w-full rounded-[26px]' : 'w-full max-w-[366px] rounded-[22px]',
        )}
      >
        <button
          type="button"
          disabled={!comp.hay}
          onClick={comp.hay ? () => setAbierta((v) => !v) : undefined}
          aria-expanded={comp.hay ? abierta : undefined}
          className="w-full h-11 px-3.5 flex items-center justify-between gap-2 text-left active:opacity-90"
        >
          <span className="flex-1 min-w-0 flex items-center gap-2.5 overflow-x-auto hide-scrollbar text-[13.5px] font-extrabold tabular-nums tracking-[-0.02em]">
            <span className="inline-flex items-center gap-1.5 shrink-0" title="Efectivo">
              <Banknote className="h-4 w-4 text-[#4ADE80] shrink-0" strokeWidth={2.1} />
              <span>{q(d.totalEfectivo)}</span>
            </span>
            {hayTarjeta && (
              <span className="inline-flex items-center gap-1 shrink-0 text-[#2DD4BF]" title="Tarjeta">
                <CreditCard className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
                <span>{q(d.totalVentasTarjeta)}</span>
              </span>
            )}
            {d.tragamonedas && (
              <>
                <span className="h-3.5 w-px bg-white/15 shrink-0" />
                <span className="inline-flex items-center gap-1 shrink-0" title="Existencia de monedas">
                  <Dices className="h-3.5 w-3.5 text-[#F5B94A] shrink-0" strokeWidth={2.1} />
                  <span>{entero(d.monedas)}</span>
                </span>
                <span className="inline-flex items-center gap-1 shrink-0 text-white/90" title="Efectivo ventas de monedas del período">
                  <Coins className="h-3.5 w-3.5 text-white/65 shrink-0" strokeWidth={2.1} />
                  <span>{q(d.totalVentasMonedas)}</span>
                </span>
              </>
            )}
          </span>
          {comp.hay && (
            <ChevronDown className={cn('h-4 w-4 shrink-0 text-[#2DD4BF] transition-transform duration-300', EASE, abierta && 'rotate-180')} strokeWidth={2.5} />
          )}
        </button>

        {comp.hay && (
          <DesplegableFluido abierta={abierta}>
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-white/10 space-y-2.5">
              {comp.unidades.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {comp.unidades.map((u) => (
                    <div key={u.etiqueta} className="rounded-[14px] bg-white/[0.08] px-3 py-2 flex items-baseline justify-between gap-2">
                      <span className="text-[12px] text-white/70">{u.etiqueta}</span>
                      <span className={cn('text-[14.5px] font-extrabold tabular-nums', u.oscuro)}>{u.valor}</span>
                    </div>
                  ))}
                </div>
              )}
              {comp.montos.length > 0 && (
                <dl className="divide-y divide-white/10 px-0.5">
                  {comp.montos.map((m) => (
                    <div key={m.etiqueta} className="flex items-baseline justify-between gap-3 py-2 text-[13.5px] first:pt-0 last:pb-0">
                      <dt className="text-white/75 truncate">{m.etiqueta}</dt>
                      <dd className={cn('font-bold tabular-nums shrink-0', m.oscuro ?? 'text-white')}>{m.valor}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </DesplegableFluido>
        )}
      </section>
    </div>
  );
}

/**
 * VARIANTE 1B: Isla con Micro-Etiquetas (Máxima Claridad).
 * Cada cifra lleva su nombre pequeño encima; al abrir muestra píldoras de unidades y lista limpia de montos.
 */
export function IslaVarianteB({ d }: { d: DatosBarraPrueba }) {
  const [abierta, setAbierta] = useState(false);
  const comp = obtenerComplementarios(d);
  const hayTarjeta = d.totalVentasTarjeta > 0;

  const metricas: { etiqueta: string; valor: string; clase?: string; compacto?: boolean }[] = [
    { etiqueta: 'Efectivo', valor: q(d.totalEfectivo) },
  ];
  if (hayTarjeta) metricas.push({ etiqueta: 'Tarjeta', valor: q(d.totalVentasTarjeta), clase: 'text-[#2DD4BF]' });
  if (d.tragamonedas) {
    metricas.push(
      { etiqueta: 'Monedas', valor: entero(d.monedas), compacto: true },
      { etiqueta: 'V. monedas', valor: q(d.totalVentasMonedas) },
    );
  }
  const cuatro = metricas.length >= 4;

  return (
    <div className="flex justify-center">
      <section
        style={{ background: 'linear-gradient(135deg, #14284B 0%, #1C3764 70%, #105560 100%)' }}
        className={cn(
          'text-white shadow-[0_12px_30px_rgba(14,32,64,0.30)] ring-1 ring-white/15 overflow-hidden transition-[max-width,border-radius] duration-300',
          EASE,
          abierta ? 'w-full max-w-full rounded-[26px]' : 'w-full max-w-[376px] rounded-[24px]',
        )}
      >
        <button
          type="button"
          disabled={!comp.hay}
          onClick={comp.hay ? () => setAbierta((v) => !v) : undefined}
          aria-expanded={comp.hay ? abierta : undefined}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left active:opacity-90"
        >
          <span className={cn('flex-1 min-w-0 flex items-center overflow-x-auto hide-scrollbar', cuatro ? 'gap-2.5' : 'gap-4')}>
            {metricas.map((m) => (
              <span key={m.etiqueta} className={cn('leading-tight min-w-0', m.compacto ? 'shrink-0' : 'flex-1')}>
                <span className="block text-[10px] font-medium text-white/60 whitespace-nowrap">{m.etiqueta}</span>
                <span className={cn('block mt-0.5 font-extrabold tabular-nums tracking-[-0.02em] whitespace-nowrap', cuatro ? 'text-[13px]' : 'text-[15px]', m.clase)}>
                  {m.valor}
                </span>
              </span>
            ))}
          </span>
          {comp.hay && (
            <span className="h-7 w-7 shrink-0 rounded-full bg-white/10 text-[#2DD4BF] grid place-items-center">
              <ChevronDown className={cn('h-4 w-4 transition-transform duration-300', EASE, abierta && 'rotate-180')} strokeWidth={2.4} />
            </span>
          )}
        </button>

        {comp.hay && (
          <DesplegableFluido abierta={abierta}>
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-white/10 space-y-2.5">
              {comp.unidades.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {comp.unidades.map((u) => (
                    <span key={u.etiqueta} className={cn('px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums', u.chipOscuro)}>
                      {u.etiqueta} <b>{u.valor}</b>
                    </span>
                  ))}
                </div>
              )}
              {comp.montos.length > 0 && (
                <dl className="divide-y divide-white/10">
                  {comp.montos.map((m) => (
                    <div key={m.etiqueta} className="flex items-baseline justify-between gap-3 py-2 text-[13.5px] first:pt-0 last:pb-0">
                      <dt className="text-white/75 truncate">{m.etiqueta}</dt>
                      <dd className={cn('font-bold tabular-nums shrink-0', m.oscuro ?? 'text-white')}>{m.valor}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </DesplegableFluido>
        )}
      </section>
    </div>
  );
}

/**
 * VARIANTE 1C: Isla Dual (Cabecera Oscura + Detalle Blanco Deslizante).
 * Cerrada es una Isla Dinámica compacta; al abrir despliega el detalle en blanco limpio para máxima lectura.
 */
export function IslaVarianteC({ d }: { d: DatosBarraPrueba }) {
  const [abierta, setAbierta] = useState(false);
  const comp = obtenerComplementarios(d);
  const hayTarjeta = d.totalVentasTarjeta > 0;

  return (
    <div className="flex justify-center">
      <section
        className={cn(
          'bg-[#14284B] shadow-[0_12px_30px_rgba(14,32,64,0.26)] ring-1 ring-[#2B4573] overflow-hidden transition-[max-width,border-radius] duration-300',
          EASE,
          abierta ? 'w-full max-w-full rounded-[24px]' : 'w-full max-w-[366px] rounded-[22px]',
        )}
      >
        <button
          type="button"
          disabled={!comp.hay}
          onClick={comp.hay ? () => setAbierta((v) => !v) : undefined}
          aria-expanded={comp.hay ? abierta : undefined}
          className="w-full h-11 px-3.5 flex items-center justify-between gap-2 text-left text-white active:bg-[#1E3762] transition-colors"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="text-[15.5px] font-extrabold tracking-[-0.02em] tabular-nums whitespace-nowrap">
              {q(d.totalEfectivo)}
            </span>
            {hayTarjeta && (
              <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF]/20 text-[#2DD4BF] text-[11px] font-bold tabular-nums whitespace-nowrap">
                Tarj. {q(d.totalVentasTarjeta)}
              </span>
            )}
          </span>

          <span className="flex items-center gap-2 shrink-0">
            {d.tragamonedas && (
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold tabular-nums text-white/90 whitespace-nowrap">
                <Dices className="h-3.5 w-3.5 text-[#F5B94A]" strokeWidth={2.1} />
                <span>{entero(d.monedas)}</span>
                <span className="text-white/30">·</span>
                <Coins className="h-3.5 w-3.5 text-white/65" strokeWidth={2.1} />
                <span>{q(d.totalVentasMonedas)}</span>
              </span>
            )}
            {comp.hay && (
              <ChevronDown className={cn('h-4 w-4 text-[#2DD4BF] transition-transform duration-300', EASE, abierta && 'rotate-180')} strokeWidth={2.5} />
            )}
          </span>
        </button>

        {comp.hay && (
          <DesplegableFluido abierta={abierta}>
            <div className="bg-white text-[#14284B] px-4 py-3 space-y-2.5">
              {comp.unidades.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {comp.unidades.map((u) => (
                    <span key={u.etiqueta} className={cn('px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums', u.chipClaro)}>
                      {u.etiqueta} <b>{u.valor}</b>
                    </span>
                  ))}
                </div>
              )}
              {comp.montos.length > 0 && (
                <dl className="divide-y divide-[#EEF1F6]">
                  {comp.montos.map((m) => (
                    <div key={m.etiqueta} className="flex items-baseline justify-between gap-3 py-2 text-[13.5px] first:pt-0 last:pb-0">
                      <dt className="text-[#5A6B85] truncate">{m.etiqueta}</dt>
                      <dd className={cn('font-bold tabular-nums shrink-0', m.claro)}>{m.valor}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </DesplegableFluido>
        )}
      </section>
    </div>
  );
}

/**
 * VARIANTE 1D: Isla Cristalina Oscura con Sub-Cápsula de Monedas.
 * Estética Dynamic Island pura: Efectivo a la izquierda, sub-cápsula translúcida de monedas a la derecha y tarjetas internas al abrir.
 */
export function IslaVarianteD({ d }: { d: DatosBarraPrueba }) {
  const [abierta, setAbierta] = useState(false);
  const comp = obtenerComplementarios(d);
  const hayTarjeta = d.totalVentasTarjeta > 0;

  return (
    <div className="flex justify-center">
      <section
        className={cn(
          'bg-[#0E1B33]/95 backdrop-blur-xl text-white shadow-[0_14px_34px_rgba(6,14,28,0.36)] ring-1 ring-white/12 overflow-hidden transition-[max-width,border-radius] duration-300',
          EASE,
          abierta ? 'w-full max-w-full rounded-[26px]' : 'w-full max-w-[372px] rounded-[23px]',
        )}
      >
        <button
          type="button"
          disabled={!comp.hay}
          onClick={comp.hay ? () => setAbierta((v) => !v) : undefined}
          aria-expanded={comp.hay ? abierta : undefined}
          className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left active:opacity-90"
        >
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF] shadow-[0_0_6px_#2DD4BF] shrink-0" />
              <span className="text-[16px] font-extrabold tracking-[-0.02em] tabular-nums whitespace-nowrap">
                {q(d.totalEfectivo)}
              </span>
            </div>
            {hayTarjeta && (
              <span className="block pl-3 text-[11px] font-bold tabular-nums text-[#2DD4BF] whitespace-nowrap">
                Tarjeta {q(d.totalVentasTarjeta)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {d.tragamonedas && (
              <span className="h-7 px-2.5 rounded-full bg-white/10 inline-flex items-center gap-1.5 text-[12px] font-bold tabular-nums text-white/95 whitespace-nowrap">
                <span>{entero(d.monedas)} <span className="text-white/55 font-medium">mon</span></span>
                <span className="text-white/25">|</span>
                <span>{q(d.totalVentasMonedas)}</span>
              </span>
            )}
            {comp.hay && (
              <ChevronDown className={cn('h-4 w-4 text-white/65 transition-transform duration-300', EASE, abierta && 'rotate-180 text-[#2DD4BF]')} strokeWidth={2.4} />
            )}
          </div>
        </button>

        {comp.hay && (
          <DesplegableFluido abierta={abierta}>
            <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-white/10">
              {comp.unidades.length > 0 && (
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${Math.min(comp.unidades.length, 4)}, minmax(0, 1fr))` }}
                >
                  {comp.unidades.map((u) => (
                    <div key={u.etiqueta} className="rounded-[14px] bg-white/[0.07] px-2 py-2 text-center leading-tight">
                      <span className={cn('block text-[15px] font-extrabold tabular-nums', u.oscuro)}>{u.valor}</span>
                      <span className="block mt-0.5 text-[10.5px] text-white/60 truncate">{u.etiqueta}</span>
                    </div>
                  ))}
                </div>
              )}

              {comp.montos.length > 0 && (
                <dl className="rounded-[14px] bg-white/[0.07] divide-y divide-white/10 px-3 py-0.5">
                  {comp.montos.map((m) => (
                    <div key={m.etiqueta} className="flex items-baseline justify-between gap-3 py-2 text-[13px]">
                      <dt className="text-white/75 truncate">{m.etiqueta}</dt>
                      <dd className={cn('font-bold tabular-nums shrink-0', m.oscuro ?? 'text-white')}>{m.valor}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </DesplegableFluido>
        )}
      </section>
    </div>
  );
}
