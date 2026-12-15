'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { CampoMonto } from './campo-monto';

/**
 * Monto con el estilo común (igual que el abono): etiqueta arriba y campo en píldora con «Q».
 * Guarda su propio texto para poder escribir "5." sin que el número lo borre; entrega número o ''.
 */
export function MontoGrande({ etiqueta, valor, onCambio, onListo, autoFocus = true }: {
  etiqueta: string; valor: number | ''; onCambio: (v: number | '') => void; onListo?: () => void; autoFocus?: boolean;
}) {
  const [texto, setTexto] = useState(valor === '' ? '' : String(valor));
  const [previo, setPrevio] = useState(valor);
  // Si el valor cambia desde fuera (se limpia al cerrar), el texto lo sigue.
  if (valor !== previo) { setPrevio(valor); if ((Number(texto) || '') !== valor) setTexto(valor === '' ? '' : String(valor)); }
  const hay = (Number(valor) || 0) > 0;
  return (
    <div>
      <p className="pb-1.5 text-[13px] font-medium text-[#5A6B85]">{etiqueta}</p>
      <CampoMonto texto={texto} etiqueta={etiqueta} autoFocus={autoFocus}
        onTexto={(t) => { setTexto(t); onCambio(t === '' || t === '.' ? '' : Number(t)); }}
        onEnter={() => { if (hay) onListo?.(); }} />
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
