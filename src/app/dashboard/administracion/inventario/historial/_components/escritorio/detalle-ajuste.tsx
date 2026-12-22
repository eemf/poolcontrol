'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AjusteConId } from '@/app/dashboard/administracion/inventario/historial/_hooks/use-historial-ajustes';

export const fechaDe = (a: AjusteConId) => ((a.fecha as any)?.toDate ? a.fecha.toDate() : new Date(a.fecha as any));
export const cambiosDe = (a: AjusteConId) => (a.detalles || []).filter((d) => d.diferencia !== 0);
export const firma = (d: number) => (d === 0 ? 'Igual' : d > 0 ? `+${d}` : `−${Math.abs(d)}`);
export const colorDe = (d: number) => (d === 0 ? 'text-emerald-400' : d > 0 ? 'text-sky-400' : 'text-rose-400');

/** Detalle de una revisión: cifras arriba y, debajo, los productos (por defecto solo los que cambiaron). */
export function DetalleAjuste({ a }: { a: AjusteConId }) {
  const todos = a.detalles || [], cambios = cambiosDe(a);
  const [verTodos, setVerTodos] = useState(cambios.length === 0);
  const filas = verTodos ? todos : cambios;
  const mas = cambios.reduce((s, d) => s + Math.max(d.diferencia, 0), 0);
  const menos = cambios.reduce((s, d) => s + Math.min(d.diferencia, 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[22px] font-bold text-slate-50">Revisión #{a.idAjuste}</p>
          <p className="flex items-center gap-1.5 text-[13px] text-slate-400"><Clock className="h-3.5 w-3.5 text-slate-500" />{format(fechaDe(a), "EEEE d 'de' MMMM, h:mm a", { locale: es }).replace(/^./, (x) => x.toUpperCase())}</p>
        </div>
        <span className={cn('shrink-0 pt-1.5 text-[13px] font-semibold', cambios.length ? 'text-amber-400' : 'text-emerald-400')}>{cambios.length ? 'Con ajustes de stock' : 'Sin diferencias'}</span>
      </header>

      <div className="grid grid-cols-2 gap-y-4 border-y border-[#2e2e2e] py-4 xl:grid-cols-4 xl:divide-x xl:divide-[#2e2e2e]">
        {([['Revisados', String(todos.length), 'text-slate-50', 'Productos en la revisión'],
          ['Con diferencia', String(cambios.length), cambios.length ? 'text-amber-400' : 'text-emerald-400', cambios.length ? 'Se ajustó su stock' : 'Todo coincidió'],
          ['Sobrantes', mas ? `+${mas}` : '0', 'text-sky-400', 'Unidades de más'],
          ['Faltantes', menos ? `−${Math.abs(menos)}` : '0', 'text-rose-400', 'Unidades de menos']] as const).map(([t, v, col, d], i) => (
          <div key={t} className={cn(i % 2 && 'pl-5', 'xl:px-5 xl:first:pl-0')}>
            <p className="text-[13px] text-slate-400">{t}</p>
            <p className={cn('text-[26px] font-extrabold leading-tight tabular-nums tracking-[-0.02em]', col)}>{v}</p>
            <p className="text-[12px] text-slate-500">{d}</p>
          </div>
        ))}
      </div>

      {a.observaciones && <p className="flex items-start gap-2 text-[14px] text-slate-300"><MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />{a.observaciones}</p>}

      <section>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold text-slate-400">{verTodos ? 'Todos los productos' : 'Productos que cambiaron'}</h3>
          {cambios.length > 0 && cambios.length < todos.length && (
            <button type="button" onClick={() => setVerTodos(!verTodos)} className="h-8 rounded-full bg-[#252526] px-3.5 text-[12.5px] font-semibold text-slate-300 hover:bg-[#313131]">
              {verTodos ? `Solo con diferencia (${cambios.length})` : `Ver los ${todos.length}`}
            </button>
          )}
        </div>
        <ul className="mt-1 divide-y divide-[#2e2e2e]">
          {filas.map((d) => (
            <li key={d.productoId} className="flex items-center gap-4 py-2.5 text-[14px]">
              <span className="min-w-0 flex-1 truncate text-slate-200">{d.nombreProducto}</span>
              <span className="shrink-0 tabular-nums text-slate-500">{d.existenciaSistema} → <b className="text-slate-100">{d.existenciaFisica}</b></span>
              <span className={cn('w-14 shrink-0 text-right font-bold tabular-nums', colorDe(d.diferencia))}>{firma(d.diferencia)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
