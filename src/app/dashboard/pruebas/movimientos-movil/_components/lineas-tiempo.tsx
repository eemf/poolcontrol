'use client';

import React from 'react';
import { format } from 'date-fns';
import { CreditCard } from '@/components/movil/iconos';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import { fecha } from '@/app/dashboard/ventas/_components/movil/comun';
import { accion, dia, tipo } from '@/app/dashboard/ventas/_components/movil/ventas-movil';
import type { MovimientoRecientePOS as M } from '@/app/dashboard/ventas/_types/movimiento-pos';

/** Cuatro líneas de tiempo para los movimientos de Ventas. Todas usan los mismos íconos, colores y textos de la hoja actual. */

export const entra = (m: M) => m.tipo === 'pago' || m.tipo === 'abono';
export const icono = (m: M) => (/crédito/i.test(m.titulo) ? CreditCard : tipo(m.tipo)[0]);
export const color = (m: M) => tipo(m.tipo)[1];
export const hora = (m: M) => format(fecha(m.fecha), 'h:mm a');
export const quien = (m: M) => [m.clienteNombre, m.idVenta ? `#${m.idVenta}` : null].filter(Boolean).join(' · ');
export const Monto = ({ m, className }: { m: M; className?: string }) => m.montoTotal
  ? <span className={cn('shrink-0 font-bold tabular-nums', entra(m) && 'text-[#1F8A4C]', className)}>{entra(m) ? '+' : ''}{q(m.montoTotal)}</span>
  : null;

/** Agrupa por día, igual que la hoja de Movimientos. */
export function PorDia({ lista, children }: { lista: M[]; children: (ms: M[]) => React.ReactNode }) {
  const grupos: [string, M[]][] = [];
  for (const m of lista) {
    const d = dia(fecha(m.fecha));
    const g = grupos[grupos.length - 1];
    if (g && g[0] === d) g[1].push(m); else grupos.push([d, [m]]);
  }
  return <>{grupos.map(([d, ms]) => (
    <section key={d}>
      <h3 className="pb-2 text-[13px] font-semibold text-[#8A97AB] first-letter:uppercase">{d}</h3>
      {children(ms)}
    </section>
  ))}</>;
}

/** A · Hora a la izquierda: columna de horas, un riel fino con puntos del color de cada tipo y el contenido a la derecha. */
export function LineaHora({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol>
        {ms.map((m, i) => (
          <li key={m.id} className="flex gap-3">
            <span className="w-[58px] shrink-0 pt-[3px] text-right text-[12px] font-medium text-[#8A97AB] tabular-nums">{hora(m)}</span>
            <span className="relative flex w-3 shrink-0 justify-center">
              <span className={cn('absolute w-0.5 bg-[#DCE3EE]', i === 0 ? 'top-2' : 'top-0', i === ms.length - 1 ? 'h-2' : 'bottom-0')} />
              <span className="relative mt-[6px] h-2.5 w-2.5 rounded-full ring-[3px] ring-white" style={{ background: color(m) }} />
            </span>
            <span className="flex flex-1 min-w-0 items-start justify-between gap-2 pb-4 leading-tight">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold truncate">{accion(m)}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{quien(m)}</span>
              </span>
              <Monto m={m} className="text-[15px]" />
            </span>
          </li>
        ))}
      </ol>
    )}</PorDia>
  );
}

/** B · Íconos en el riel: cada movimiento es un círculo de color con su ícono, unidos por una línea; hora junto al cliente. */
export function LineaIconos({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol>
        {ms.map((m, i) => {
          const I = icono(m);
          return (
            <li key={m.id} className="relative flex gap-3.5 pb-3">
              {i < ms.length - 1 && <span className="absolute left-[17px] top-9 bottom-0 w-0.5 rounded-full bg-[#DCE3EE]" />}
              <span className="relative h-9 w-9 shrink-0 rounded-full grid place-items-center" style={{ background: `${color(m)}1A`, color: color(m) }}>
                <I className="h-[18px] w-[18px]" strokeWidth={2} />
              </span>
              <span className="flex flex-1 min-w-0 items-center justify-between gap-2 pt-0.5 leading-tight">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold truncate">{accion(m)}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{quien(m)} · {hora(m)}</span>
                </span>
                <Monto m={m} className="text-[15px]" />
              </span>
            </li>
          );
        })}
      </ol>
    )}</PorDia>
  );
}

/** C · Marcas por hora: el riel se divide en horas («10 PM», «9 PM»); dentro, filas compactas de una línea con los minutos. */
export function LineaPorHora({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => {
      const horas: [string, M[]][] = [];
      for (const m of ms) {
        const h = format(fecha(m.fecha), 'h a');
        const g = horas[horas.length - 1];
        if (g && g[0] === h) g[1].push(m); else horas.push([h, [m]]);
      }
      return (
        <div className="border-l-2 border-[#DCE3EE] ml-1.5">
          {horas.map(([h, hs]) => (
            <div key={h} className="pb-3">
              <div className="flex items-center gap-2 -ml-[7px]">
                <span className="h-3 w-3 rounded-full bg-[#14284B] ring-[3px] ring-white" />
                <span className="text-[13px] font-bold text-[#14284B]">{h}</span>
                <span className="text-[12px] text-[#8A97AB]">· {hs.length} {hs.length === 1 ? 'movimiento' : 'movimientos'}</span>
              </div>
              <ul className="mt-1">
                {hs.map((m) => (
                  <li key={m.id} className="flex items-center gap-2.5 pl-4 py-1.5 text-[14px]">
                    <span className="w-[38px] shrink-0 text-[12px] text-[#8A97AB] tabular-nums">:{format(fecha(m.fecha), 'mm')}</span>
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color(m) }} />
                    <span className="flex-1 min-w-0 truncate"><b className="font-semibold">{m.clienteNombre || accion(m)}</b><span className="text-[#8A97AB]"> · {m.clienteNombre ? accion(m) : quien(m)}</span></span>
                    <Monto m={m} className="text-[14px]" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    }}</PorDia>
  );
}

/** D · Tarjetas en el riel: cada movimiento en una tarjeta clara con los artículos que movió; para revisar con detalle. */
export function LineaTarjetas({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol className="relative">
        <span className="absolute left-[5px] top-2 bottom-2 w-0.5 rounded-full bg-[#DCE3EE]" />
        {ms.map((m) => (
          <li key={m.id} className="relative flex gap-3 pb-2.5">
            <span className="relative mt-4 h-3 w-3 shrink-0 rounded-full ring-[3px] ring-white" style={{ background: color(m) }} />
            <div className="flex-1 min-w-0 rounded-2xl bg-[#F4F7FB] px-3.5 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[14.5px] font-semibold truncate">{accion(m)}</span>
                <Monto m={m} className="text-[14.5px]" />
              </div>
              <p className="text-[12.5px] text-[#8A97AB] truncate">{[quien(m), hora(m), m.usuarioNombre].filter(Boolean).join(' · ')}</p>
              {!!m.items?.length && (
                <p className="mt-1.5 text-[12.5px] text-[#5A6B85] line-clamp-2">
                  {m.items.map((it) => `${it.cantidad} ${it.nombre}`).join(', ')}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    )}</PorDia>
  );
}
