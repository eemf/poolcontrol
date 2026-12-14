'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Cifra grande centrada que se escribe ahí mismo (como el abono): etiqueta arriba, «Q» y el monto en el color del tono.
 * Guarda su propio texto para poder escribir "5." sin que el número lo borre; entrega número o ''.
 */
export function MontoGrande({ etiqueta, valor, onCambio, onListo, tono = '#14284B', autoFocus = true }: {
  etiqueta: string; valor: number | ''; onCambio: (v: number | '') => void; onListo?: () => void; tono?: string; autoFocus?: boolean;
}) {
  const [texto, setTexto] = useState(valor === '' ? '' : String(valor));
  const [previo, setPrevio] = useState(valor);
  // Si el valor cambia desde fuera (se limpia al cerrar), el texto lo sigue.
  if (valor !== previo) { setPrevio(valor); if ((Number(texto) || '') !== valor) setTexto(valor === '' ? '' : String(valor)); }
  const hay = (Number(valor) || 0) > 0;
  return (
    <div className="text-center">
      <p className="text-[14px] text-[#5A6B85]">{etiqueta}</p>
      <label className="flex items-baseline justify-center" style={{ color: tono }}>
        <span className={cn('text-[48px] leading-[1.05] font-extrabold tracking-[-0.035em]', !hay && 'text-[#C5CFDD]')}>Q</span>
        <input inputMode="decimal" autoFocus={autoFocus} value={texto} placeholder="0.00" aria-label={etiqueta} size={Math.max(4, texto.length)}
          onChange={(e) => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (/^\d*\.?\d{0,2}$/.test(t)) { setTexto(t); onCambio(t === '' || t === '.' ? '' : Number(t)); } }}
          onKeyDown={(e) => { if (e.key === 'Enter' && hay) onListo?.(); }}
          className="min-w-0 bg-transparent outline-none text-[48px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.035em] placeholder:text-[#C5CFDD] caret-[#0B7C77]" />
      </label>
    </div>
  );
}

/** Fila de dato plana: etiqueta gris a la izquierda y el monto a la derecha. */
export function FilaPlana({ t, v, clase, fuerte }: { t: string; v: string; clase?: string; fuerte?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between py-3', fuerte && 'border-t border-dashed border-[#DCE3EE]')}>
      <span className={cn('text-[15px]', fuerte ? 'font-bold' : 'text-[#5A6B85]')}>{t}</span>
      <span className={cn('tabular-nums', fuerte ? 'text-[17px] font-extrabold' : 'text-[15.5px] font-bold', clase)}>{v}</span>
    </div>
  );
}
