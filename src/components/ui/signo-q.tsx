import { cn } from '@/lib/utils';

/**
 * Signo de quetzales de los campos de dinero: «Q» en gris neutro separada del monto por una línea vertical corta.
 * Va dentro de un contenedor `relative`; el campo usa `CON_Q` para dejarle espacio y centrar el monto.
 */
export const SignoQ = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn('pointer-events-none absolute inset-y-2.5 left-0 z-10 grid w-11 place-items-center border-r border-[#3c3c3c] text-[15px] font-semibold text-slate-400', className)}>Q</span>
);

/** Relleno y alineación del campo que lleva `SignoQ`: monto centrado en el espacio que queda. */
export const CON_Q = 'pl-14 pr-4 text-center';
