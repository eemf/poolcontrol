'use client';

import { format } from 'date-fns';
import { ChevronDown } from 'lucide-react';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { useResumenSala } from '../income-summary';
import { q } from './comun';

type Resumen = ReturnType<typeof useResumenSala>;
const hora = (f: unknown) => (f ? format(toDate(f), 'h:mm a') : null);
const plural = (n: number, s: string) => `${n} ${n === 1 ? s : `${s}s`}`;

/** Cobrado en el turno al estilo móvil: una sola superficie, el total, efectivo y tarjeta en una línea y un renglón por estación. */
export function CobrosPanel({ resumen, totalGeneral }: Pick<Resumen, 'resumen' | 'totalGeneral'>) {
  const sesiones = resumen.flatMap((r) => r.sesiones);
  const tarjeta = sesiones.filter((s) => s.metodoPago === 'Tarjeta').reduce((a, s) => a + (Number(s.costo) || 0), 0);
  return (
    <section className="rounded-[22px] bg-[#1e1e1e] p-5">
      <p className="text-[13.5px] text-slate-400">Cobrado en el turno</p>
      <p className="text-[34px] font-extrabold leading-[1.1] tabular-nums tracking-[-0.03em] text-slate-50">{q(totalGeneral)}</p>
      <p className="mt-1 text-[13px] text-slate-400">
        Efectivo <b className="font-semibold tabular-nums text-slate-200">{q(totalGeneral - tarjeta)}</b> · Tarjeta <b className="font-semibold tabular-nums text-slate-200">{q(tarjeta)}</b>
      </p>

      <div className="mt-4 border-t border-dashed border-[#2e2e2e]">
        {resumen.map((r) => (
          <details key={r.numeroMesa} className="group border-b border-[#2e2e2e] last:border-0">
            <summary className="flex cursor-pointer list-none items-center gap-2 py-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[14.5px] font-semibold text-slate-100">{r.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} {r.numeroMesa}</span>
                <span className="block text-[12.5px] text-slate-500">{plural(r.sesiones.length, 'cobro')}</span>
              </span>
              <span className="text-[14.5px] font-bold tabular-nums text-slate-100">{q(r.total)}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="-mt-1 pb-3">
              {r.sesiones.map((s) => {
                const md = s.metadata || {};
                const tipo = md.tipo === 'ajuste' ? 'Ajuste de tiempo' : md.modo === 'definido' ? 'Tiempo definido' : 'Tiempo libre';
                return (
                  <div key={s.id} className="flex items-baseline justify-between gap-3 py-1 text-[12.5px]">
                    <span className="min-w-0 text-slate-400">
                      {[hora(md.horaInicio), hora(md.horaFin)].filter(Boolean).join(' – ') || s.tiempo} · {tipo}{s.metodoPago === 'Tarjeta' ? ' · Tarjeta' : ''}
                    </span>
                    <span className="tabular-nums text-slate-300">{q(s.costo)}</span>
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
