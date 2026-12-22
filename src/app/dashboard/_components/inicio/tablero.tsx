'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { type D, q, semana, RendimientoPestanas } from './rendimiento';
import type { TipoGrafica } from './graficas-tipos';

/** Anillo de ocupación dibujado en SVG. */
function Anillo({ pct, color, titulo, detalle }: { pct: number; color: string; titulo: string; detalle: string }) {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90 shrink-0" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="#94a3b8" strokeOpacity={0.25} strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
      </svg>
      <div>
        <p className="text-[24px] font-bold leading-none tabular-nums text-slate-50">{pct}%</p>
        <p className="mt-1 text-[13.5px] font-semibold text-slate-200">{titulo}</p>
        <p className="text-[12.5px] text-slate-400">{detalle}</p>
      </div>
    </div>
  );
}

/**
 * Estilo «Tablero»: para analizar. Una franja de cifras arriba, la gráfica grande con tres lecturas
 * (días, estaciones, meses) y a la derecha la ocupación en anillos y la mejor mesa de cada periodo.
 */
export function EstiloTablero({ d, tipo }: { d: D; tipo?: TipoGrafica }) {
  const [vista, setVista] = useState('semanal');
  const m = d.metrics;
  const s = semana(d);
  const cifras: [string, string, string?][] = [
    ['Caja del turno', q(m.totalVendidoHoy)],
    ['Ingresos de la semana', q(s.efectivo + s.tarjeta)],
    ['Monedas de la semana', q(s.monedas)],
    ['Por reponer', m.bajoStock ? `${m.bajoStock} ${m.bajoStock === 1 ? 'producto' : 'productos'}` : 'Ninguno', m.bajoStock ? 'text-amber-400' : 'text-emerald-400'],
  ];

  return (
    <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] overflow-hidden font-body">
      <dl className="grid grid-cols-4 divide-x divide-[#2e2e2e] border-b border-[#2e2e2e]">
        {cifras.map(([t, v, c]) => (
          <div key={t} className="px-7 py-5"><dt className="text-[12.5px] text-slate-400">{t}</dt><dd className={cn('mt-1 text-[24px] font-bold tracking-[-0.02em] tabular-nums', c ?? 'text-slate-50')}>{v}</dd></div>
        ))}
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)_320px]">
        <div className="p-7">
          <RendimientoPestanas d={d} valor={vista} onChange={setVista} alto={300} tipo={tipo} />
        </div>

        <aside className="border-l border-[#2e2e2e] p-7 space-y-6">
          <h3 className="text-[14px] font-semibold text-slate-200">Ocupación</h3>
          <Anillo pct={m.percBillar} color="#0284c7" titulo="Mesas de billar" detalle={`${m.ocupadasBillar} de ${m.totalBillar} ocupadas`} />
          <Anillo pct={m.percConsola} color="#a855f7" titulo="Consolas" detalle={`${m.ocupadasConsola} de ${m.totalConsola} ocupadas`} />
          <div className="pt-2">
            <h3 className="text-[14px] font-semibold text-slate-200">Mesa que más factura</h3>
            <dl className="mt-1 divide-y divide-[#2e2e2e] text-[13.5px]">
              {([['Turno', d.topTurno], ['Semana', d.topSemana], ['Mes', d.topMes]] as const).map(([t, x]) => (
                <div key={t} className="flex justify-between gap-3 py-2"><dt className="text-slate-400">{t}</dt>
                  <dd className="text-slate-200"><span className="font-semibold">{x.name}</span>{x.total > 0 && <span className="ml-2 tabular-nums text-slate-400">{q(x.total)}</span>}</dd></div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
