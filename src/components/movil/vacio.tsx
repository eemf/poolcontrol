import React from 'react';
import type { LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';

/**
 * Estado vacío del teléfono: ocupa el espacio libre (flex-1, con un mínimo) y centra icono y textos en ambos sentidos.
 * En páginas y hojas cuyo contenedor es columna flexible llena el hueco; si no, el mínimo le da aire.
 */
export function Vacio({ icono: I, titulo, texto, className }: { icono?: LucideIcon; titulo: string; texto?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex-1 min-h-[38dvh] flex flex-col items-center justify-center text-center px-4 py-8', className)}>
      {I && <I className="h-10 w-10 text-[#B7C1D1]" strokeWidth={1.5} />}
      <p className={cn('text-[15.5px] font-bold', I && 'mt-3')}>{titulo}</p>
      {texto && <p className="mt-1 text-[13.5px] text-[#5A6B85] max-w-[18rem]">{texto}</p>}
    </div>
  );
}
