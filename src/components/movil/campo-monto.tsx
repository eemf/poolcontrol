'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { CAMPO } from './campos';

/** Campo de dinero con el estilo común de los campos: "Q" fija a la izquierda; deja escribir "5." mientras se teclea. */
export function CampoMonto({ texto, onTexto, onEnter, autoFocus, etiqueta, enterKeyHint = 'done' }: {
  texto: string; onTexto: (t: string) => void; onEnter?: () => void; autoFocus?: boolean; etiqueta: string;
  enterKeyHint?: React.InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];
}) {
  return (
    <label className={cn(CAMPO, 'flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-[#0B7C77]')}>
      <span className="text-[16px] font-semibold text-[#8A97AB]">Q</span>
      <input inputMode="decimal" autoFocus={autoFocus} value={texto} placeholder="0.00" aria-label={etiqueta} enterKeyHint={enterKeyHint}
        onChange={(e) => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (/^\d*\.?\d{0,2}$/.test(t)) onTexto(t); }}
        onKeyDown={(e) => { if (e.key === 'Enter') onEnter?.(); }}
        className="flex-1 min-w-0 bg-transparent outline-none text-[18px] font-bold tabular-nums text-[#14284B] placeholder:font-normal placeholder:text-[#8A97AB]" />
    </label>
  );
}
