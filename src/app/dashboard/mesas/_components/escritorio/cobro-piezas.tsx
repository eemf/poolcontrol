'use client';

import type { ReactNode } from 'react';
import { Coins, CreditCard, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export const BLANCO = { color: '#ffffff' };
export const qq = (n: number) => `Q${(Number(n) || 0).toFixed(2)}`;

/** Botón secundario en píldora. */
export function Secundario({ children, onClick, disabled, className }: { children: ReactNode; onClick: () => void; disabled?: boolean; className?: string }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={cn('h-11 rounded-full px-5 text-[14px] font-semibold text-slate-300 hover:bg-[#313131] disabled:opacity-50', className)}>{children}</button>;
}

/** Botón principal en píldora (azul por defecto, verde para efectivo). */
export function Principal({ children, onClick, disabled, cargando, tono = 'sky', className }: { children: ReactNode; onClick: () => void; disabled?: boolean; cargando?: boolean; tono?: 'sky' | 'emerald'; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={BLANCO}
      className={cn('h-11 inline-flex items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold disabled:opacity-60', tono === 'emerald' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-sky-600 hover:bg-sky-500', className)}>
      {cargando && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

/** Cancelar + Tarjeta + Efectivo, con el monto en el botón de efectivo. */
export function PagoTarjetaEfectivo({ monto, onTarjeta, onEfectivo, onCancelar, ocupado, etiquetaEfectivo = 'Efectivo' }: {
  monto: number; onTarjeta: () => void; onEfectivo: () => void; onCancelar: () => void; ocupado: boolean; etiquetaEfectivo?: string;
}) {
  return (
    <div className="flex gap-2">
      <Secundario onClick={onCancelar} disabled={ocupado}>Cancelar</Secundario>
      <button type="button" onClick={onTarjeta} disabled={ocupado || monto <= 0}
        className="h-11 flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#252526] text-[14px] font-semibold text-slate-100 hover:bg-[#313131] disabled:opacity-50">
        <CreditCard className="h-4 w-4 text-sky-400" />Tarjeta
      </button>
      <Principal tono="emerald" onClick={onEfectivo} disabled={ocupado || monto <= 0} cargando={ocupado} className="flex-[1.4]">
        {!ocupado && <Coins className="h-4 w-4" />}{etiquetaEfectivo} · {qq(monto)}
      </Principal>
    </div>
  );
}

/** Bloque central con icono grande que ocupa el espacio libre de la columna (estado o resumen de la acción). */
export function Ilustracion({ icono, tono = 'sky', titulo, texto, children, compacto }: { icono: ReactNode; tono?: 'sky' | 'emerald' | 'amber' | 'rose' | 'violet'; titulo: ReactNode; texto?: ReactNode; children?: ReactNode; compacto?: boolean }) {
  const tonos = { sky: 'bg-sky-500/10 text-sky-400 ring-sky-500/20', emerald: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20', amber: 'bg-amber-500/10 text-amber-400 ring-amber-500/20', rose: 'bg-rose-500/10 text-rose-400 ring-rose-500/20', violet: 'bg-violet-500/10 text-violet-400 ring-violet-500/20' };
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
      <span className={cn('grid place-items-center rounded-full', compacto ? 'h-14 w-14 ring-4' : 'h-20 w-20 ring-8', tonos[tono])}>{icono}</span>
      <div className="space-y-1">
        <p className="text-[17px] font-bold text-slate-50">{titulo}</p>
        {texto && <p className="mx-auto max-w-[300px] text-[13px] leading-snug text-slate-400">{texto}</p>}
      </div>
      {children}
    </div>
  );
}
