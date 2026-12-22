'use client';

import { SignoQ } from '@/components/ui/signo-q';
import type { ReactNode } from 'react';
import { Award, Landmark, Loader2, MinusCircle, Trophy } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';

export type Tono = 'sky' | 'emerald' | 'amber' | 'rose';
const BOTON: Record<Tono, string> = {
  sky: 'bg-sky-600 hover:bg-sky-500', emerald: 'bg-emerald-600 hover:bg-emerald-500',
  amber: 'bg-amber-500 hover:bg-amber-400', rose: 'bg-rose-600 hover:bg-rose-500',
};

/** Cada movimiento de una máquina: su nombre, icono plano, color y si suma o resta monedas. */
export const TIPOS = {
  premio_total: { texto: 'Premio total', I: Trophy, color: 'text-amber-400', signo: '−' },
  premio_parcial: { texto: 'Premio parcial', I: Award, color: 'text-amber-400', signo: '−' },
  base: { texto: 'Carga de base', I: Landmark, color: 'text-sky-400', signo: '' },
  extraccion: { texto: 'Extracción', I: MinusCircle, color: 'text-emerald-400', signo: '+' },
} as const;

/**
 * Modal dividido de tragamonedas: a la izquierda el título y lo principal (el monto),
 * a la derecha el detalle y los botones. Mismo molde que el punto de venta y el historial de ventas.
 */
export function Molde({ open, onCerrar, ocupado, icono, titulo, descripcion, izquierda, derecha, confirmar, iconoConfirmar, tono, listo = true, onConfirmar }: {
  open: boolean; onCerrar: () => void; ocupado: boolean; icono: ReactNode; titulo: string; descripcion: ReactNode;
  izquierda: ReactNode; derecha: ReactNode; confirmar: string; iconoConfirmar: ReactNode; tono: Tono; listo?: boolean; onConfirmar: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !ocupado && onCerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => ocupado && e.preventDefault()}
        className="max-w-[720px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[270px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50">{icono}{titulo}</DialogTitle>
              <DialogDescription className="mt-0.5 truncate text-[13px] text-slate-400">{descripcion}</DialogDescription>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-4">{izquierda}</div>
          </aside>
          <div className="flex min-w-0 flex-col gap-4 p-6">
            {derecha}
            <div className="mt-auto flex gap-2 pt-1">
              <Secundario onClick={onCerrar} disabled={ocupado} className="bg-[#252526]">Cancelar</Secundario>
              <button type="button" onClick={onConfirmar} disabled={ocupado || !listo} style={tono === 'amber' ? undefined : BLANCO}
                className={cn('inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold disabled:opacity-50', BOTON[tono], tono === 'amber' && 'text-slate-950')}>
                {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : iconoConfirmar}<span className="truncate">{confirmar}</span>
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Cifra principal en grande a la izquierda del modal. */
export const Cifra = ({ etiqueta, valor, color, pie }: { etiqueta: ReactNode; valor: string; color: string; pie?: ReactNode }) => (
  <div className="text-center">
    <p className="text-[13px] text-slate-400">{etiqueta}</p>
    <p className={cn('text-[38px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', color)}>{valor}</p>
    {pie && <p className="text-[12.5px] text-slate-500">{pie}</p>}
  </div>
);

/** Monto grande que se escribe ahí mismo, en un recuadro con la Q a la izquierda; Enter confirma. */
export function MontoGrande({ etiqueta, valor, onCambio, onListo, color = 'text-sky-400', autoFocus = true }: {
  etiqueta: string; valor: string; onCambio: (v: string) => void; onListo?: () => void; color?: string; autoFocus?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-[13px] text-slate-400">{etiqueta}</span>
      <span className="relative mt-1.5 flex h-11 items-center rounded-full border border-[#2e2e2e] bg-[#1e1e1e] transition-colors focus-within:border-sky-500">
        <SignoQ />
        <input inputMode="decimal" value={valor} placeholder="0.00" autoFocus={autoFocus}
          onChange={(e) => onCambio(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onListo?.(); } }}
          className={cn('text-center h-full w-full min-w-0 bg-transparent pl-14 pr-4 text-[16px] font-bold tabular-nums text-slate-50 placeholder:text-slate-600 focus:outline-none')} />
      </span>
    </label>
  );
}

/** Campo de monto en píldora, como el del cobro del punto de venta; Enter confirma. */
export function CampoMonto({ etiqueta, valor, onCambio, onListo, color = 'text-sky-400', autoFocus, error }: {
  etiqueta: string; valor: string; onCambio: (v: string) => void; onListo?: () => void; color?: string; autoFocus?: boolean; error?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-slate-400">{etiqueta}</span>
      <span className="relative block">
        <SignoQ />
        <input inputMode="decimal" value={valor} placeholder="0.00" autoFocus={autoFocus}
          onChange={(e) => onCambio(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onListo?.(); } }}
          className={cn('text-center h-11 w-full rounded-full border bg-[#252526] pl-14 pr-4 text-[16px] font-bold tabular-nums text-slate-50 placeholder:text-slate-600 focus:outline-none',
            error ? 'border-rose-500' : 'border-[#2e2e2e] focus:border-sky-500')} />
      </span>
    </label>
  );
}

/** Una fila de dato: nombre a la izquierda y cifra a la derecha. */
export const Fila = ({ I, color, t, v, clase }: { I: typeof Trophy; color: string; t: string; v: string; clase?: string }) => (
  <li className="flex items-center gap-3 py-2.5">
    <I className={cn('h-[18px] w-[18px] shrink-0', color)} strokeWidth={1.8} />
    <span className="flex-1 text-[14px] text-slate-300">{t}</span>
    <span className={cn('text-[15px] font-bold tabular-nums text-slate-100', clase)}>{v}</span>
  </li>
);

/** Un efecto de la acción: icono plano, qué pasa y su detalle. */
export const Efecto = ({ I, color, t, d }: { I: typeof Trophy; color: string; t: ReactNode; d?: ReactNode }) => (
  <li className="flex gap-3 py-2.5">
    <I className={cn('mt-0.5 h-5 w-5 shrink-0', color)} strokeWidth={1.8} />
    <span className="min-w-0 leading-tight">
      <span className="block text-[14px] font-semibold text-slate-100">{t}</span>
      {d && <span className="mt-0.5 block text-[12.5px] leading-snug text-slate-400">{d}</span>}
    </span>
  </li>
);
