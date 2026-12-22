'use client';

import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { q, qCorto, qEtiqueta, primeraMayuscula, PieColumna, type PropsEje, type Rendimiento } from './rendimiento';

export type TipoGrafica = 'columnas' | 'area' | 'horizontal' | 'apiladas';

export const TIPOS_GRAFICA: { id: TipoGrafica; texto: string; sub: string }[] = [
  { id: 'columnas', texto: 'Columnas', sub: 'Columnas con las cantidades en filas debajo, como un reporte.' },
  { id: 'area', texto: 'Área', sub: 'Línea suave con área; solo se rotula el punto más alto de cada serie.' },
  { id: 'horizontal', texto: 'Horizontal', sub: 'Una fila por día o mes con su barra y el total al final; se lee como una lista.' },
  { id: 'apiladas', texto: 'Apiladas', sub: 'Las series en una sola columna con el total arriba y el dato de cada parte debajo.' },
];

const EJE = { stroke: '#94a3b8', fontSize: 12, tickLine: false, axisLine: false } as const;
const REJILLA = <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.18} strokeDasharray="3 4" />;
const tooltip = (cursor: object) => (
  <Tooltip isAnimationActive={false} cursor={cursor} formatter={(v: number, n: string) => [q(v), primeraMayuscula(n)]}
    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 14, fontSize: 12 }} labelStyle={{ fontWeight: 600 }} />
);
const totalDe = (r: Rendimiento, fila: Record<string, number | string>) => r.series.reduce((a, s) => a + (Number(fila[s.k]) || 0), 0);

/** Área: línea de 2px con un relleno que se desvanece; la cifra solo en el máximo de cada serie. */
export function GraficaArea({ r, alto }: { r: Rendimiento; alto: number }) {
  return (
    <div style={{ height: alto }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={r.datos} margin={{ top: 28, right: 24, bottom: 0, left: 0 }}>
          <defs>
            {r.series.map((s) => (
              <linearGradient key={s.k} id={`area-${r.id}-${s.k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.c} stopOpacity={0.28} /><stop offset="100%" stopColor={s.c} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {REJILLA}
          <XAxis dataKey="label" {...EJE} padding={{ left: 28, right: 12 }} />
          <YAxis {...EJE} width={52} tickFormatter={qCorto} />
          {tooltip({ stroke: '#94a3b8', strokeOpacity: 0.5, strokeDasharray: '3 3' })}
          {r.series.map((s) => {
            const max = Math.max(...r.datos.map((x) => Number(x[s.k]) || 0));
            return (
              <Area key={s.k} type="monotone" dataKey={s.k} stroke={s.c} strokeWidth={2} fill={`url(#area-${r.id}-${s.k})`}
                dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: 'hsl(var(--card))' }}>
                <LabelList dataKey={s.k} content={(p) => {
                  const { x = 0, y = 0, value } = p as { x?: number; y?: number; value?: number };
                  if (!max || Number(value) !== max) return null;
                  return <text x={Number(x)} y={Number(y) - 10} textAnchor="middle" fontSize={12} fontWeight={700} fill="hsl(var(--foreground))">{qEtiqueta(max)}</text>;
                }} />
              </Area>
            );
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal: una fila por día o mes; los segmentos de cada serie seguidos y el total al final de la fila. */
export function GraficaHorizontal({ r }: { r: Rendimiento }) {
  const max = Math.max(1, ...r.datos.map((x) => totalDe(r, x)));
  return (
    <ul className="space-y-2.5">
      {r.datos.map((x) => {
        const total = totalDe(r, x);
        return (
          <li key={String(x.label)} className="grid grid-cols-[48px_minmax(0,1fr)_96px] items-center gap-3"
            title={r.series.map((s) => `${s.t}: ${q(Number(x[s.k]) || 0)}`).join('\n')}>
            <span className="text-[13px] text-slate-400">{x.label}</span>
            <span className="h-7 rounded-md bg-[#252526] overflow-hidden flex gap-[2px]">
              {r.series.map((s) => {
                const v = Number(x[s.k]) || 0;
                return v ? <span key={s.k} className="h-full first:rounded-l-md last:rounded-r-md" style={{ width: `${(v / max) * 100}%`, background: s.c }} /> : null;
              })}
            </span>
            <span className={total ? 'text-right text-[13.5px] font-semibold tabular-nums text-slate-100' : 'text-right text-[13px] text-slate-500'}>{total ? qEtiqueta(total) : 'Sin datos'}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Apiladas: las series en una sola columna separadas por una línea fina; el total va sobre la columna. */
export function GraficaApilada({ r, alto }: { r: Rendimiento; alto: number }) {
  const ultima = r.series[r.series.length - 1].k;
  // Debajo de cada columna, el dato de cada parte de la pila con su punto de color.
  const pie = 14 + 20 * r.series.length + 14;
  return (
    <div style={{ height: alto + pie }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={r.datos} barCategoryGap="28%" margin={{ top: 24, right: 4, bottom: 0, left: 0 }}>
          {REJILLA}
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#94a3b8', strokeOpacity: 0.35 }} height={pie} interval={0}
            tick={(p: PropsEje) => <PieColumna {...p} r={r} />} />
          <YAxis {...EJE} width={52} tickFormatter={qCorto} />
          {tooltip({ fill: '#94a3b8', fillOpacity: 0.1 })}
          {r.series.map((s) => (
            <Bar key={s.k} dataKey={s.k} stackId="t" fill={s.c} stroke="hsl(var(--card))" strokeWidth={2}
              radius={s.k === ultima ? [6, 6, 0, 0] : [0, 0, 0, 0]} maxBarSize={56}>
              {s.k === ultima && (
                <LabelList dataKey={s.k} content={(p) => {
                  const { x = 0, y = 0, width = 0, index = 0 } = p as { x?: number; y?: number; width?: number; index?: number };
                  const total = totalDe(r, r.datos[index] ?? {});
                  if (!total) return null;
                  return <text x={Number(x) + Number(width) / 2} y={Number(y) - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill="hsl(var(--foreground))">{qEtiqueta(total)}</text>;
                }} />
              )}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
