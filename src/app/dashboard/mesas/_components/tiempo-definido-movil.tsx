'use client';

import React, { useState } from 'react';
import { ChevronDown } from '@/components/movil/iconos';
import { format } from 'date-fns';
import type { Mesa } from '@/lib/tipos';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dur = (m: number) => {
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`;
};
const hora = (f: unknown) => {
  const d = toDate(f);
  return isNaN(d.getTime()) ? '' : format(d, 'h:mm a');
};

interface Bloque { nombre: string; min: number; monto: number | null; pagado: boolean; hora: string }

/**
 * Tiempo definido en la tarjeta del teléfono: cuánto tiempo se contrató en total, cuánto está pagado y cuánto
 * pendiente (barra y montos), y el detalle de cada bloque: el inicio y cada ajuste, con su hora y su estado.
 * `tiempoDefinido` ya incluye los ajustes, así que el inicio es el total menos los ajustes.
 */
export function DesgloseTiempo({ mesa }: { mesa: Mesa }) {
  const [abierto, setAbierto] = useState(false);
  const ajustes: any[] = mesa.ajustesDeTiempo ?? [];
  const totalMin = (mesa.tiempoDefinido ?? 0) / 60;
  const minAjustes = ajustes.reduce((s, a) => s + (a.minutosAgregados || 0), 0);

  const bloques: Bloque[] = [
    { nombre: 'Inicio', min: Math.max(0, totalMin - minAjustes), monto: mesa.montoACobrar ?? null, pagado: !!mesa.alquilerPagado, hora: hora(mesa.horaInicio) },
    ...ajustes.map((a, i) => ({ nombre: `Ajuste ${i + 1}`, min: a.minutosAgregados || 0, monto: a.monto ?? null, pagado: !!a.pagado, hora: hora(a.fecha) })),
  ].filter((b) => b.min > 0);
  if (!bloques.length) return null;

  const pagados = bloques.filter((b) => b.pagado), pendientes = bloques.filter((b) => !b.pagado);
  const suma = (bs: Bloque[], k: 'min' | 'monto') => bs.reduce((s, b) => s + (Number(b[k]) || 0), 0);
  const minPagado = suma(pagados, 'min'), minPendiente = suma(pendientes, 'min');
  const porcPagado = totalMin > 0 ? (minPagado / (minPagado + minPendiente)) * 100 : 0;

  return (
    <div className="rounded-[16px] border border-[#DCE3EE]">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="w-full px-3.5 pt-3 pb-3 text-left space-y-2.5">
        <span className="flex items-center justify-between">
          <span className="text-[13px] font-semibold">Tiempo contratado</span>
          <span className="flex items-center gap-1.5">
            <span className="text-[14px] font-bold tabular-nums">{dur(minPagado + minPendiente)}</span>
            <ChevronDown className={cn('h-4 w-4 text-[#5A6B85] transition-transform', abierto && 'rotate-180')} />
          </span>
        </span>
        <span className="flex h-2 rounded-full overflow-hidden bg-[#F6DFB5]" aria-hidden>
          <span className="h-full bg-[#1F8A4C]" style={{ width: `${porcPagado}%` }} />
          <span className="h-full flex-1 bg-[#E8A33D]" />
        </span>
        <span className="grid grid-cols-2 gap-3">
          <Resumen tono="pagado" titulo="Pagado" min={minPagado} monto={suma(pagados, 'monto')} />
          <Resumen tono="pendiente" titulo="Por cobrar" min={minPendiente} monto={suma(pendientes, 'monto')} />
        </span>
      </button>

      {abierto && (
        <ul className="border-t border-[#DCE3EE] divide-y divide-[#EEF1F6]">
          {bloques.map((b) => (
            <li key={b.nombre} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', b.pagado ? 'bg-[#1F8A4C]' : 'bg-[#E8A33D]')} />
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[13.5px] font-semibold">{b.nombre} <span className="font-normal text-[#5A6B85]">{b.nombre === 'Inicio' ? dur(b.min) : `+${dur(b.min)}`}</span></span>
                {b.hora && <span className="block text-[11.5px] text-[#5A6B85]">{b.hora}</span>}
              </span>
              <span className="text-right leading-tight">
                {b.monto != null && b.monto > 0 && <span className="block text-[13.5px] font-bold tabular-nums">{q(b.monto)}</span>}
                <span className={cn('block text-[11.5px] font-semibold', b.pagado ? 'text-[#1F8A4C]' : 'text-[#B26A00]')}>{b.pagado ? 'Pagado' : 'Por cobrar'}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Resumen({ tono, titulo, min, monto }: { tono: 'pagado' | 'pendiente'; titulo: string; min: number; monto: number }) {
  const apagado = min <= 0;
  return (
    <span className={cn('flex items-start gap-1.5 leading-tight', tono === 'pendiente' && 'justify-end text-right', apagado && 'opacity-45')}>
      {tono === 'pagado' && <span className="mt-[5px] h-2 w-2 shrink-0 rounded-full bg-[#1F8A4C]" />}
      <span>
        <span className="block text-[12px] text-[#5A6B85]">{titulo}</span>
        <span className="block text-[13.5px] font-bold tabular-nums">{apagado ? '—' : dur(min)}</span>
        {!apagado && monto > 0 && <span className={cn('block text-[12px] font-semibold tabular-nums', tono === 'pagado' ? 'text-[#1F8A4C]' : 'text-[#B26A00]')}>{q(monto)}</span>}
      </span>
      {tono === 'pendiente' && <span className="mt-[5px] h-2 w-2 shrink-0 rounded-full bg-[#E8A33D]" />}
    </span>
  );
}
