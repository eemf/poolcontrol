'use client';

import React, { useEffect, useState } from 'react';
import { Check } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';

export const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Controles de fila compartidos por las hojas del teléfono (tragamonedas, ventas…), para que todas se vean igual:
 * un grupo blanco con filas (datos, montos y elección) y una franja de cifras.
 */
export { GRUPO } from './campos';
const FILA = 'w-full flex items-center gap-3 px-4 min-h-[50px] py-2.5 text-[15px]';

/** Fila de solo lectura: etiqueta a la izquierda, valor a la derecha. */
export function FilaDato({ etiqueta, valor, clase }: { etiqueta: string; valor: string; clase?: string }) {
  return (
    <div className={FILA}>
      <span className="flex-1 text-[#5A6B85]">{etiqueta}</span>
      <span className={cn('font-bold tabular-nums', clase)}>{valor}</span>
    </div>
  );
}

/**
 * Fila para escribir un monto: teclado decimal, lo escrito reemplaza al tocarla, acepta coma o punto.
 * Con `pildora` se dibuja como campo de formulario: etiqueta arriba y campo redondeado con la Q delante.
 */
export function FilaMonto({ etiqueta, valor, onCambio, autoFocus, onListo, pildora }: {
  etiqueta: string; valor: number | ''; onCambio: (v: number | '') => void; autoFocus?: boolean; onListo?: () => void; pildora?: boolean;
}) {
  // Los montos se muestran siempre con dos decimales (0.00); mientras se escribe se respeta lo tecleado.
  const fmt = (v: number | '') => (v === '' ? '' : v.toFixed(2));
  const [texto, setTexto] = useState(fmt(valor));
  // Si el valor cambia desde fuera (p. ej. al tocar un precio sugerido), el campo lo muestra.
  useEffect(() => {
    const actual = texto === '' || texto === '.' ? '' : Number(texto);
    if (actual !== valor) setTexto(fmt(valor));
  }, [valor]); // eslint-disable-line react-hooks/exhaustive-deps
  const campo = (
      <input
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        autoFocus={autoFocus}
        placeholder="0.00"
        value={texto}
        onFocus={(e) => e.target.setSelectionRange(0, e.target.value.length)}
        onChange={(e) => {
          const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
          setTexto(t);
          onCambio(t === '' || t === '.' ? '' : Number(t));
        }}
        onBlur={() => setTexto(texto === '' || texto === '.' ? '' : Number(texto).toFixed(2))}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onListo?.(); } }}
        style={pildora ? undefined : { width: `${(texto.length || 4) + 0.3}ch` }}
        className={cn('bg-transparent font-bold tabular-nums text-[#14284B] outline-none placeholder:text-[#C5CFDD]',
          pildora ? 'flex-1 min-w-0 text-[16px]' : 'max-w-[9rem] text-right text-[17px]')}
      />
  );
  if (pildora) return (
    <label className="block">
      <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">{etiqueta}</span>
      <span className="h-12 rounded-full bg-[#F4F7FB] ring-inset focus-within:ring-2 focus-within:ring-[#0B7C77] flex items-center gap-2 px-4">
        <span className="font-semibold text-[#8A97AB]">Q</span>
        {campo}
      </span>
    </label>
  );
  return (
    <label className={cn(FILA, 'focus-within:bg-[#F2FAF9]')}>
      <span className="flex-1 font-semibold">{etiqueta}</span>
      <span className="font-semibold text-[#8A97AB]">Q</span>
      {campo}
    </label>
  );
}

/** Fila de elección con marca a la derecha (como los ajustes de iOS). */
export function FilaEleccion({ titulo, sub, subClase, activo, onClick }: { titulo: string; sub?: string; subClase?: string; activo: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} className={cn(FILA, 'text-left active:bg-[#F4F7FB]')}>
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block font-semibold truncate">{titulo}</span>
        {sub && <span className={cn('block text-[12.5px] mt-0.5', subClase ?? 'text-[#5A6B85]')}>{sub}</span>}
      </span>
      {activo && <Check className="h-5 w-5 text-[#0B7C77] shrink-0" strokeWidth={2.5} />}
    </button>
  );
}

/** Franja de tres cifras (deuda, base, extraído…), igual en la tarjeta de la máquina y en las hojas. */
export function Cifras({ cifras }: { cifras: [string, number, string?][] }) {
  return (
    <div className="grid py-1 divide-x divide-[#EEF1F6]" style={{ gridTemplateColumns: `repeat(${cifras.length}, minmax(0, 1fr))` }}>
      {cifras.map(([k, v, c]) => (
        <div key={k} className="px-3 min-w-0">
          <p className="text-[12px] text-[#5A6B85] truncate">{k}</p>
          <p className={cn('text-[15px] font-extrabold tracking-[-0.02em] tabular-nums truncate', c)}>{q(v)}</p>
        </div>
      ))}
    </div>
  );
}
