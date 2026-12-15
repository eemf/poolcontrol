'use client';

import React from 'react';
import { Search, X, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { BUSCADOR } from '@/components/movil/campos';

/** Botón redondo de 36 px para el encabezado (lupa, filtros); `punto` marca que hay algo activo. */
export function BotonIcono({ icono: I, etiqueta, onClick, punto }: { icono: LucideIcon; etiqueta: string; onClick: () => void; punto?: boolean }) {
  return (
    <button type="button" aria-label={etiqueta} onClick={onClick} className="relative h-9 w-9 shrink-0 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]">
      <I className="h-[18px] w-[18px]" />
      {punto && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#0B7C77]" />}
    </button>
  );
}

/** Lupa del encabezado: al tocarla, la página muestra `CampoLupa` en lugar del título. */
export const BotonLupa = ({ onClick }: { onClick: () => void }) => <BotonIcono icono={Search} etiqueta="Buscar" onClick={onClick} />;

/** Buscador abierto (como en iOS): campo con el teclado listo y «Cancelar», que borra la búsqueda y lo cierra. */
export function CampoLupa({ valor, onCambio, placeholder, onCerrar, className }: {
  valor: string; onCambio: (v: string) => void; placeholder: string; onCerrar: () => void; className?: string;
}) {
  return (
    <div className={cn('h-11 flex items-center gap-2 shrink-0', className)}>
      <label className={cn(BUSCADOR, 'flex-1 min-w-0')}>
        <Search className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
        <input autoFocus value={valor} onChange={(e) => onCambio(e.target.value)} enterKeyHint="search" placeholder={placeholder}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
        {valor && <button type="button" aria-label="Borrar búsqueda" onClick={() => onCambio('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white grid place-items-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
      </label>
      <button type="button" onClick={() => { onCambio(''); onCerrar(); }} className="h-10 px-1 text-[15px] font-semibold text-[#0B7C77]">Cancelar</button>
    </div>
  );
}
