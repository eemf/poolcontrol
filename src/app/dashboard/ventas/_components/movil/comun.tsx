'use client';

import React from 'react';
import { ChevronLeft, Loader2, Search, X } from '@/components/movil/iconos';
import { Timestamp } from 'firebase/firestore';
import { format, isThisYear, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { useVentas } from '../../_hooks/use-ventas';

export type V = ReturnType<typeof useVentas>;

export const fecha = (f: any): Date => {
  if (f instanceof Timestamp) return f.toDate();
  if (f instanceof Date) return f;
  const d = new Date(f);
  return isNaN(d.getTime()) ? new Date(0) : d;
};
/** Hora si es de hoy; si no, día y mes. */
// Hoy: la hora. Ayer: «ayer» y la hora. Este año: «1 dic». Antes: «1 dic 2025». Sin fechas con barras, que se confunden.
export const cuando = (f: any) => {
  const d = fecha(f);
  if (isToday(d)) return format(d, 'h:mm a');
  if (isYesterday(d)) return `ayer ${format(d, 'h:mm a')}`;
  return format(d, isThisYear(d) ? 'd MMM' : 'd MMM yyyy', { locale: es }).replace('.', '');
};

export const iniciales = (n: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

// Cada cliente conserva siempre el mismo color, para reconocerlo de un vistazo en la lista.
const TINTAS = [
  'bg-[#E1F3F2] text-[#0B7C77]', 'bg-[#FDF0D8] text-[#B26A00]', 'bg-[#E6EEFA] text-[#1E3762]',
  'bg-[#DCF2E4] text-[#1F8A4C]', 'bg-[#EEE8FB] text-[#6B4FBB]', 'bg-[#FBE3E0] text-[#C0392B]',
];
export function Avatar({ nombre, grande }: { nombre: string; grande?: boolean }) {
  let h = 0;
  for (const c of nombre || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span className={cn('shrink-0 rounded-full flex items-center justify-center font-bold', TINTAS[h % TINTAS.length], grande ? 'h-14 w-14 text-[19px]' : 'h-10 w-10 text-[14px]')}>
      {iniciales(nombre)}
    </span>
  );
}

/** Buscador del teléfono: 16px para que iOS no acerque la pantalla al tocarlo, con botón para borrar. */
export function CampoBuscar({ valor, onCambio, placeholder, autoFocus }: { valor: string; onCambio: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <label className="h-11 rounded-full bg-[#EDF1F7] ring-1 ring-inset ring-[#DCE3EE] focus-within:bg-white focus-within:ring-[#0B7C77] flex items-center gap-2 px-4">
      <Search className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />
      <input value={valor} onChange={(e) => onCambio(e.target.value)} autoFocus={autoFocus} enterKeyHint="search" placeholder={placeholder}
        className="flex-1 min-w-0 bg-transparent text-[16px] text-[#14284B] outline-none placeholder:text-[#8A97AB]" />
      {valor && (
        <button type="button" aria-label="Borrar búsqueda" onClick={() => onCambio('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white flex items-center justify-center">
          <X className="h-3 w-3" strokeWidth={3} />
        </button>
      )}
    </label>
  );
}

/** Página dentro de una hoja: "‹ atrás", título, contenido con desplazamiento y pie fijo opcional. */
export function PaginaHoja({ atras, titulo, onAtras, ocupado, children, pie }: {
  atras: string; titulo: string; onAtras: () => void; ocupado?: boolean; children: React.ReactNode; pie?: React.ReactNode;
}) {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className="shrink-0 px-4 pt-1 pb-3">
        <div className="relative flex items-center justify-center h-8">
          <button type="button" disabled={ocupado} onClick={onAtras} className="absolute left-0 -ml-1 flex items-center text-[16px] text-[#0B7C77] disabled:opacity-40">
            <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />{atras}
          </button>
          <DialogTitle className="text-[16px] font-semibold text-[#14284B] max-w-[55%] truncate">{titulo}</DialogTitle>
          <DialogDescription className="sr-only">{titulo}</DialogDescription>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 space-y-4">{children}</div>
      {pie && <div className="shrink-0 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#EDF1F7] bg-white">{pie}</div>}
    </div>
  );
}

/** Botón ancho del pie de una hoja. */
export function BotonPie({ texto, onClick, deshabilitado, cargando, tono = 'teal' }: {
  texto: string; onClick: () => void; deshabilitado?: boolean; cargando?: boolean; tono?: 'teal' | 'suave';
}) {
  return (
    <button type="button" onClick={onClick} disabled={deshabilitado || cargando}
      className={cn('w-full h-[52px] rounded-full text-[16px] font-bold inline-flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100',
        tono === 'teal' ? 'bg-[#0B7C77] text-white' : 'bg-[#E1F3F2] text-[#0B7C77]')}>
      {cargando && <Loader2 className="h-5 w-5 animate-spin" />}{texto}
    </button>
  );
}

/** Contador − cantidad + (cantidad a vender o del cargo manual). */
export function Contador({ valor, onCambio, max }: { valor: number; onCambio: (n: number) => void; max: number }) {
  const b = 'h-10 w-10 rounded-full bg-[#EDF1F7] text-[22px] font-semibold text-[#0B7C77] flex items-center justify-center disabled:opacity-35 active:bg-[#DCE3EE]';
  return (
    <div className="flex items-center justify-center gap-3">
      <button type="button" aria-label="Menos" className={b} disabled={valor <= 1} onClick={() => onCambio(valor - 1)}>−</button>
      <span className="min-w-[2.5ch] text-center text-[24px] font-extrabold tabular-nums tracking-[-0.02em]">{valor}</span>
      <button type="button" aria-label="Más" className={b} disabled={valor >= max} onClick={() => onCambio(valor + 1)}>+</button>
    </div>
  );
}
