'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cn } from '@/lib/utils';
import type { useDashboard } from '../../_hooks/use-dashboard';
import { GraficaApilada, GraficaArea, GraficaHorizontal, type TipoGrafica } from './graficas-tipos';

export type D = ReturnType<typeof useDashboard>;

export const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** Cantidad sobre la barra: entera y con separador de miles, sin decimales para que quepa. */
export const qEtiqueta = (n: number) => `Q${Math.round(n).toLocaleString('es-GT')}`;
export const qCorto = (n: number) => (n >= 1000 ? `Q${(n / 1000).toLocaleString('es-GT', { maximumFractionDigits: 2 })}k` : `Q${Math.round(n)}`);

/** Suma de una semana de cierres: efectivo, tarjeta y monedas. */
export const semana = (d: D) => d.chartDataSemanal.reduce(
  (a, x) => ({ efectivo: a.efectivo + x.efectivo, tarjeta: a.tarjeta + x.tarjeta, monedas: a.monedas + x.monedas }),
  { efectivo: 0, tarjeta: 0, monedas: 0 }
);

export const primeraMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Serie = { k: string; c: string; t: string };
export type Rendimiento = { id: string; titulo: string; sub: string; datos: Record<string, number | string>[]; series: Serie[]; total: number };

const AZUL = '#0284c7', INDIGO = '#818cf8', VIOLETA = '#a855f7', AMBAR = '#f59e0b';

/** Los cuatro rendimientos de la página de inicio actual: semanal, por estación, monedas y mensual. */
export function rendimientos(d: D): Rendimiento[] {
  const sumar = (datos: Record<string, any>[], ks: string[]) => datos.reduce((a, x) => a + ks.reduce((b, k) => b + (Number(x[k]) || 0), 0), 0);
  const etiquetar = <T extends { label: string }>(xs: T[]) => xs.map(({ label, ...x }) => ({ ...x, label: primeraMayuscula(label) })) as unknown as Record<string, number | string>[];
  const lista: Omit<Rendimiento, 'total'>[] = [
    { id: 'semanal', titulo: 'Semanal', sub: 'Cierres de caja de los últimos 7 días', datos: etiquetar(d.chartDataSemanal), series: [{ k: 'efectivo', c: AZUL, t: 'Efectivo' }, { k: 'tarjeta', c: INDIGO, t: 'Tarjeta' }] },
    { id: 'estaciones', titulo: 'Por estación', sub: 'Alquiler de mesas y consolas, últimos 7 días', datos: etiquetar(d.chartDataEstaciones), series: [{ k: 'Mesas', c: AZUL, t: 'Mesas' }, { k: 'Consolas', c: VIOLETA, t: 'Consolas' }] },
    { id: 'monedas', titulo: 'Monedas', sub: 'Monedas netas por cierre, últimos 7 días', datos: etiquetar(d.chartDataSemanal), series: [{ k: 'monedas', c: AMBAR, t: 'Monedas' }] },
    { id: 'mensual', titulo: 'Mensual', sub: 'Cuadres mensuales de los últimos 6 meses', datos: etiquetar(d.chartDataMensual), series: [{ k: 'efectivo', c: AZUL, t: 'Efectivo' }, { k: 'tarjeta', c: INDIGO, t: 'Tarjeta' }] },
  ];
  return lista.map((r) => ({ ...r, total: sumar(r.datos, r.series.map((s) => s.k)) }));
}

export type PropsEje = { x?: number | string; y?: number | string; payload?: { value: string; index: number } };

/**
 * Pie de cada columna: el día o mes y, debajo, la cantidad de cada serie con su punto de color.
 * Las cifras quedan alineadas en filas bajo las barras, como en un reporte, sin tapar la gráfica.
 */
export function PieColumna({ x = 0, y = 0, payload, r, chica }: PropsEje & { r: Rendimiento; chica?: boolean }) {
  if (!payload) return null;
  const fila = r.datos[payload.index] ?? {};
  const tam = chica ? 10.5 : 12;
  return (
    <g transform={`translate(${Number(x)},${Number(y)})`} style={{ fontVariantNumeric: 'tabular-nums' }}>
      <text y={tam + 2} textAnchor="middle" fontSize={tam} fill="hsl(var(--muted-foreground))">{payload.value}</text>
      {r.series.map((s, i) => {
        const v = Number(fila[s.k]) || 0;
        const texto = v ? (chica ? qCorto(v) : qEtiqueta(v)) : '–';
        const yy = tam + 2 + (tam + 8) * (i + 1) + 4;
        const medio = (texto.length * tam * 0.6) / 2;
        return (
          <g key={s.k}>
            {r.series.length > 1 && v > 0 && <circle cx={-medio - 7} cy={yy - tam * 0.36} r={3} fill={s.c} />}
            <text y={yy} textAnchor="middle" fontSize={tam} fontWeight={v ? 600 : 400} fill={v ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))'}>{texto}</text>
          </g>
        );
      })}
    </g>
  );
}

/** Leyenda con un punto por serie. */
export function Leyenda({ series }: { series: Serie[] }) {
  return (
    <span className="flex items-center gap-4 text-[12.5px] text-slate-400">
      {series.map((s) => <span key={s.k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.c }} />{s.t}</span>)}
    </span>
  );
}

/** Gráfica de barras con los colores que funcionan en modo claro y oscuro; las cantidades van en filas bajo cada columna. */
export function Grafica({ r, alto = 260, ejes = true }: { r: Rendimiento; alto?: number; ejes?: boolean }) {
  const tam = ejes ? 12 : 10.5;
  const pie = tam + 2 + (tam + 8) * r.series.length + 14;
  return (
    <div style={{ height: alto + pie }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={r.datos} barGap={3} barCategoryGap={r.series.length > 1 ? '18%' : '26%'} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.18} strokeDasharray="3 4" />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#94a3b8', strokeOpacity: 0.35 }} height={pie} interval={0}
            tick={(p: PropsEje) => <PieColumna {...p} r={r} chica={!ejes} />} />
          {ejes && <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} width={52} tickFormatter={qCorto} />}
          <Tooltip isAnimationActive={false} cursor={{ fill: '#94a3b8', fillOpacity: 0.1 }} formatter={(v: number, n: string) => [q(v), primeraMayuscula(n)]}
            contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 14, fontSize: 12 }} labelStyle={{ fontWeight: 600 }} />
          {r.series.map((s) => <Bar key={s.k} dataKey={s.k} fill={s.c} radius={[6, 6, 0, 0]} maxBarSize={ejes ? 48 : 28} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Pestañas con línea azul debajo, como los filtros de Sucursales y Suscripciones. */
export function Pestanas({ opciones, valor, onChange }: { opciones: { id: string; texto: string }[]; valor: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="flex items-center gap-5 border-b border-[#2e2e2e]">
      {opciones.map((o) => (
        <button key={o.id} role="tab" type="button" aria-selected={valor === o.id} onClick={() => onChange(o.id)}
          className={cn('relative h-10 text-[14px] transition-colors', valor === o.id ? 'font-semibold text-slate-100' : 'text-slate-400 hover:text-slate-200')}>
          {o.texto}
          {valor === o.id && <span className="absolute -bottom-px inset-x-0 h-[2px] rounded-full bg-[#0078D4]" />}
        </button>
      ))}
    </div>
  );
}

/** Rendimiento con pestañas: una gráfica grande que cambia entre las cuatro lecturas. */
export function RendimientoPestanas({ d, valor, onChange, alto = 260, tipo = 'columnas' }: { d: D; valor: string; onChange: (id: string) => void; alto?: number; tipo?: TipoGrafica }) {
  const rs = rendimientos(d);
  const r = rs.find((x) => x.id === valor) ?? rs[0];
  return (
    <div>
      <Pestanas opciones={rs.map((x) => ({ id: x.id, texto: x.titulo }))} valor={r.id} onChange={onChange} />
      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-slate-400">{r.sub}</p>
          <p className="mt-0.5 text-[22px] font-bold tracking-[-0.02em] tabular-nums text-slate-50">{q(r.total)}</p>
        </div>
        <Leyenda series={r.series} />
      </div>
      <div className="mt-4">
        {tipo === 'area' ? <GraficaArea r={r} alto={alto} />
          : tipo === 'horizontal' ? <GraficaHorizontal r={r} />
          : tipo === 'apiladas' ? <GraficaApilada r={r} alto={alto} />
          : <Grafica r={r} alto={alto} />}
      </div>
    </div>
  );
}
