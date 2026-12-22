'use client';

import Link from 'next/link';
import { Dices, History, LayoutGrid } from 'lucide-react';
import { UltimoMovimiento } from './ultima-operacion';
import type { MovimientoRecientePOS } from '../../_types/movimiento-pos';

// Mismo icono y color que cada página tiene en el menú lateral.
const enlaces = [
  { href: '/dashboard/mesas', texto: 'Mesas', I: LayoutGrid, ic: 'text-sky-400' },
  { href: '/dashboard/gestion-tragamonedas', texto: 'Tragamonedas', I: Dices, ic: 'text-amber-400' },
  { href: '/dashboard/historial-ventas', texto: 'Historial', I: History, ic: 'text-emerald-400' },
];
const ITEM = 'inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 transition-colors hover:bg-[#313131]';

/** Último movimiento y accesos del punto de venta: píldoras sueltas con icono plano, como el botón Regresar del historial. */
export function AccesosPOS({ ultima, onMovimientos }: { ultima: MovimientoRecientePOS | null; onMovimientos: () => void }) {
  return (
    <nav aria-label="Accesos del punto de venta" className="flex items-center gap-2">
      {ultima && <UltimoMovimiento u={ultima} onAbrir={onMovimientos} />}
      {enlaces.map(({ href, texto, I, ic }) => (
        <Link key={href} href={href} className={ITEM}><I className={`h-4 w-4 ${ic}`} />{texto}</Link>
      ))}
    </nav>
  );
}
