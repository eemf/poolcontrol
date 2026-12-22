'use client';

import type { MouseEvent, ReactNode } from 'react';
import { Dices, Landmark, Loader2, MinusCircle, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import type { TragamonedasConDocId } from '@/app/dashboard/gestion-tragamonedas/_hooks/use-gestion-tragamonedas';

const ESTADO = { activo: 'Activa', mantenimiento: 'Mantenimiento', inactivo: 'Inactiva' } as const;

/** Tarjeta de una máquina: su deuda en grande o «Al día», base y extraído, y sus tres acciones. Tocarla abre el historial. */
export function MaquinaTarjeta({ m, gen, cargando, verHistorial, onOperar, onPremio, onHistorial }: {
  m: TragamonedasConDocId; gen?: GeneralesTragamonedas; cargando: boolean; verHistorial: boolean;
  onOperar: (t: 'base' | 'extraccion') => void; onPremio: () => void; onHistorial: () => void;
}) {
  const deuda = gen?.totalDeuda || 0;
  const debe = deuda > 0;
  const parar = (fn: () => void) => (e: MouseEvent) => { e.stopPropagation(); fn(); };
  const Accion = ({ I, color, t, fn }: { I: typeof Trophy; color: string; t: ReactNode; fn: () => void }) => (
    <button type="button" onClick={parar(fn)}
      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#252526] text-[13.5px] font-semibold text-slate-100 hover:bg-[#313131]">
      <I className={cn('h-4 w-4', color)} strokeWidth={1.9} />{t}
    </button>
  );

  return (
    <div role={verHistorial ? 'button' : undefined} tabIndex={verHistorial ? 0 : undefined} title={verHistorial ? 'Ver historial' : undefined}
      onClick={verHistorial ? onHistorial : undefined} onKeyDown={(e) => verHistorial && e.key === 'Enter' && onHistorial()}
      className={cn('flex flex-col gap-4 rounded-[22px] bg-[#1e1e1e] p-5 transition-colors', verHistorial && 'cursor-pointer hover:bg-[#252526]', debe && 'ring-1 ring-inset ring-rose-500/25')}>
      <div className="flex items-center gap-2.5">
        <Dices className="h-5 w-5 shrink-0 text-amber-400" strokeWidth={1.8} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[15.5px] font-bold text-slate-50">{m.nombre}</span>
          {m.modelo && <span className="block truncate text-[12px] text-slate-500">{m.modelo}</span>}
        </span>
        <span className={cn('shrink-0 text-[12.5px] font-semibold', m.estado === 'activo' ? 'text-slate-500' : m.estado === 'mantenimiento' ? 'text-amber-400' : 'text-rose-400')}>
          {ESTADO[m.estado] ?? m.estado}
        </span>
      </div>

      {cargando ? (
        <div className="flex h-[66px] items-center"><Loader2 className="h-5 w-5 animate-spin text-sky-400" /></div>
      ) : (
        <div>
          <p className="text-[12.5px] text-slate-400">{debe ? 'Deuda con jugadores' : 'Sin deuda'}</p>
          <p className={cn('text-[32px] font-extrabold leading-[1.1] tabular-nums tracking-[-0.03em]', debe ? 'text-rose-400' : 'text-emerald-400')}>
            {debe ? qq(deuda) : 'Al día'}
          </p>
          <p className="mt-0.5 text-[13px] tabular-nums text-slate-400">
            Base <b className="font-semibold text-slate-200">{qq(gen?.totalBase || 0)}</b> · extraído <b className="font-semibold text-slate-200">{qq(gen?.totalExtraccion || 0)}</b>
          </p>
        </div>
      )}

      <div className="mt-auto flex gap-2">
        <Accion I={Landmark} color="text-sky-400" t="Base" fn={() => onOperar('base')} />
        <Accion I={MinusCircle} color="text-emerald-400" t="Extraer" fn={() => onOperar('extraccion')} />
        <Accion I={Trophy} color="text-amber-400" t="Premio" fn={onPremio} />
      </div>
    </div>
  );
}
