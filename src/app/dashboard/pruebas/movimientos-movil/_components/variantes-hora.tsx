'use client';

import React from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { fecha } from '@/app/dashboard/ventas/_components/movil/comun';
import { accion } from '@/app/dashboard/ventas/_components/movil/ventas-movil';
import type { MovimientoRecientePOS as M } from '@/app/dashboard/ventas/_types/movimiento-pos';
import { color, hora, icono, Monto, PorDia, quien } from './lineas-tiempo';

/** Variantes de la línea A (hora a la izquierda): cambian la hora, la marca del riel, la densidad y los huecos de tiempo. */

/** Tramo del riel: la marca en `top` y la línea que la une con la anterior (`arriba`) y la siguiente (`abajo`). */
function Riel({ arriba, abajo, top = 6, ancho = 'w-3', children }: { arriba: boolean; abajo: boolean; top?: number; ancho?: string; children: React.ReactNode }) {
  return (
    <span className={cn('relative flex shrink-0 justify-center', ancho)}>
      {arriba && <span className="absolute top-0 w-0.5 bg-[#DCE3EE]" style={{ height: top + 2 }} />}
      {abajo && <span className="absolute bottom-0 w-0.5 bg-[#DCE3EE]" style={{ top: top + 2 }} />}
      <span className="relative" style={{ marginTop: top }}>{children}</span>
    </span>
  );
}

/** A1 · Hora en dos pisos: «10:12» en negrita y «PM» debajo; marca hueca del color del tipo. */
export function HoraDosPisos({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol>
        {ms.map((m, i) => (
          <li key={m.id} className="flex gap-3">
            <span className="w-[44px] shrink-0 text-right leading-none pt-[2px]">
              <span className="block text-[14px] font-bold tabular-nums">{format(fecha(m.fecha), 'h:mm')}</span>
              <span className="block text-[11px] text-[#8A97AB] mt-0.5">{format(fecha(m.fecha), 'a')}</span>
            </span>
            <Riel arriba={i > 0} abajo={i < ms.length - 1} top={4}>
              <span className="block h-3 w-3 rounded-full border-[2.5px] bg-white" style={{ borderColor: color(m) }} />
            </Riel>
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

/** A2 · Ícono pequeño en el riel: en vez del punto, el ícono del tipo en su color; mitad entre A y B. */
export function HoraIcono({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol>
        {ms.map((m, i) => {
          const I = icono(m);
          return (
            <li key={m.id} className="flex gap-3">
              <span className="w-[58px] shrink-0 pt-[3px] text-right text-[12px] font-medium text-[#8A97AB] tabular-nums">{hora(m)}</span>
              <Riel arriba={i > 0} abajo={i < ms.length - 1} top={0} ancho="w-5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white" style={{ color: color(m) }}><I className="h-4 w-4" strokeWidth={2} /></span>
              </Riel>
              <span className="flex flex-1 min-w-0 items-start justify-between gap-2 pb-4 leading-tight">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold truncate">{accion(m)}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{quien(m)}</span>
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

/** A3 · Una sola línea: hora, punto, cliente en negrita y qué pasó en gris, monto a la derecha. Caben el doble. */
export function HoraUnaLinea({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol>
        {ms.map((m, i) => (
          <li key={m.id} className="flex gap-3">
            <span className="w-[58px] shrink-0 py-2 text-right text-[12px] font-medium text-[#8A97AB] tabular-nums leading-[18px]">{hora(m)}</span>
            <Riel arriba={i > 0} abajo={i < ms.length - 1} top={13}>
              <span className="block h-2 w-2 rounded-full" style={{ background: color(m) }} />
            </Riel>
            <span className="flex flex-1 min-w-0 items-start gap-2 py-2 text-[14px] leading-[18px]">
              <span className="flex-1 min-w-0">
                <b className="font-semibold">{m.clienteNombre || accion(m)}</b>
                <span className="text-[#8A97AB]"> · {m.clienteNombre ? accion(m) : quien(m) || 'sin cliente'}</span>
              </span>
              <Monto m={m} className="text-[14px]" />
            </span>
          </li>
        ))}
      </ol>
    )}</PorDia>
  );
}

const minutos = (a: M, b: M) => Math.round((fecha(a.fecha).getTime() - fecha(b.fecha).getTime()) / 60_000);
const pausa = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min ` : ''}sin movimientos` : `${min} min sin movimientos`);

/** A4 · Con pausas: igual que A, pero si pasan 10 minutos o más sin movimientos, el riel se corta y lo dice. */
export function HoraPausas({ lista }: { lista: M[] }) {
  return (
    <PorDia lista={lista}>{(ms) => (
      <ol>
        {ms.map((m, i) => {
          const hueco = i > 0 ? minutos(ms[i - 1], m) : 0;
          return (
            <React.Fragment key={m.id}>
              {hueco >= 10 && (
                <li className="flex gap-3 pb-3 -mt-1">
                  <span className="w-[58px] shrink-0" />
                  <span className="flex w-3 shrink-0 justify-center"><span className="w-0.5 h-5 border-l-2 border-dotted border-[#DCE3EE]" /></span>
                  <span className="self-center text-[12px] italic text-[#8A97AB]">{pausa(hueco)}</span>
                </li>
              )}
              <li className="flex gap-3">
                <span className="w-[58px] shrink-0 pt-[3px] text-right text-[12px] font-medium text-[#8A97AB] tabular-nums">{hora(m)}</span>
                <Riel arriba={i > 0 && hueco < 10} abajo={i < ms.length - 1 && minutos(m, ms[i + 1]) < 10}>
                  <span className="block h-2.5 w-2.5 rounded-full ring-[3px] ring-white" style={{ background: color(m) }} />
                </Riel>
                <span className="flex flex-1 min-w-0 items-start justify-between gap-2 pb-4 leading-tight">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold truncate">{accion(m)}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{quien(m)}</span>
                  </span>
                  <Monto m={m} className="text-[15px]" />
                </span>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    )}</PorDia>
  );
}
