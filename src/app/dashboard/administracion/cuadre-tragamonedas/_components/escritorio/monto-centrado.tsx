'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { SignoQ } from '@/components/ui/signo-q';

const limpiar = (v: string) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
/** Fuera del campo: dos decimales y separador de miles (1,250.00). */
const formato = (v: string) => (v === '' || isNaN(Number(v)) ? '' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const conDecimales = (v: string) => (v === '' || isNaN(Number(v)) ? '' : Number(v).toFixed(2));

/** Campo de dinero del cuadre: monto centrado con dos decimales y separador de miles, y la Q con su divisor. */
export function MontoCentrado({ etiqueta, valor, onCambio, compacto, aria }: {
  etiqueta?: string; valor: string; onCambio: (v: string) => void; compacto?: boolean; aria?: string;
}) {
  // Mientras se escribe se respeta el texto tal cual (p. ej. «5.»); fuera del campo se ve formateado.
  const [borrador, setBorrador] = useState<string | null>(null);
  const props = {
    inputMode: 'decimal' as const, value: borrador ?? formato(valor), placeholder: '0.00', 'aria-label': aria ?? etiqueta,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { const v = limpiar(e.target.value); setBorrador(v); onCambio(v); },
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => { setBorrador(conDecimales(valor)); requestAnimationFrame(() => e.target.select()); },
    onBlur: () => { if (borrador !== null) onCambio(conDecimales(borrador)); setBorrador(null); },
  };
  return (
    <label className="block">
      {etiqueta && <span className="mb-1.5 block text-center text-[13px] text-slate-400">{etiqueta}</span>}
      <span className={cn('relative flex overflow-hidden rounded-full border border-[#2e2e2e] bg-[#1e1e1e] focus-within:border-sky-500', compacto ? 'h-10' : 'h-11')}>
        <SignoQ className={compacto ? 'w-9 text-[14px]' : undefined} />
        <input {...props} className={cn(compacto ? 'pl-11' : 'pl-14', 'min-w-0 flex-1 bg-transparent pr-3 text-center font-bold tabular-nums text-slate-50 placeholder:text-slate-600 focus:outline-none', compacto ? 'text-[15px]' : 'text-[17px]')} />
      </span>
    </label>
  );
}
