'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, CalendarClock, LayoutGrid, Plus, Users, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';

/** Página del panel maestro en el teléfono: fondo blanco, letra móvil y diálogos claros. */
export function RaizMaestro({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {children}
    </div>
  );
}

/** Fila del título: lupa opcional, botones propios y botón «Nuevo». */
export function BarraTitulo({ titulo, lupa, nuevo, children }: {
  titulo: string;
  lupa?: { valor: string; onCambio: (v: string) => void; placeholder: string };
  nuevo?: { texto: string; onClick: () => void };
  children?: React.ReactNode;
}) {
  const [buscando, setBuscando] = useState(false);
  if (buscando && lupa) return <CampoLupa {...lupa} onCerrar={() => setBuscando(false)} />;
  return (
    <div className="flex items-center gap-2">
      <h1 className={cn(TITULO, 'flex-1 truncate')}>{titulo}</h1>
      {lupa && <BotonLupa onClick={() => setBuscando(true)} />}
      {children}
      {nuevo && (
        <button type="button" onClick={nuevo.onClick}
          className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />{nuevo.texto}</button>
      )}
    </div>
  );
}

/** Control segmentado con el conteo a la par de cada opción. */
export function Segmento<T extends string>({ opciones, valor, onChange }: { opciones: { id: T; texto: string; n: number }[]; valor: T; onChange: (v: T) => void }) {
  return (
    <div className="mt-4 grid p-1 rounded-full bg-[#F1F4F8]" style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}>
      {opciones.map((o) => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)}
          className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1 text-[14px] font-semibold', valor === o.id ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
          {o.texto}<span className="text-[12.5px] font-semibold text-[#8A97AB] tabular-nums">{o.n}</span>
        </button>
      ))}
    </div>
  );
}

/** Fila de acción dentro de una hoja (icono, texto y, si es peligrosa, en rojo). */
export function FilaAccion({ icono: I, texto, sub, peligro, onClick }: { icono: LucideIcon; texto: string; sub?: string; peligro?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn('w-full min-h-[52px] px-4 py-2.5 flex items-center gap-3 text-left active:bg-[#EDF1F7]', peligro && 'text-[#C0392B]')}>
      <I className={cn('h-5 w-5 shrink-0', !peligro && 'text-[#5A6B85]')} strokeWidth={1.9} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15.5px] font-semibold">{texto}</span>
        {sub && <span className="block text-[12.5px] text-[#5A6B85] mt-0.5">{sub}</span>}
      </span>
    </button>
  );
}

const PESTANAS: [string, string, LucideIcon][] = [
  ['/admin-success', 'Inicio', LayoutGrid],
  ['/admin-success/sucursales', 'Sucursales', Building2],
  ['/admin-success/usuarios', 'Usuarios', Users],
  ['/admin-success/suscripciones', 'Suscripciones', CalendarClock],
];

/** Barra inferior del panel maestro en el teléfono (mismo estilo que la del panel de la sucursal). */
export function BarraMaestroMovil() {
  const pathname = usePathname();
  return (
    <nav style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'barra-inferior-movil md:hidden fixed z-50 inset-x-0 bottom-0 grid grid-cols-4 items-start pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-[#14284B] border-t border-[#2B4573]')}>
      {PESTANAS.map(([href, texto, I]) => {
        const activa = href === '/admin-success' ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={activa ? 'page' : undefined}
            className={cn('pestana-movil flex flex-col items-center gap-1 pt-1 transition-colors', activa ? 'text-[#2DD4BF]' : 'text-[#A9B8D0]')}>
            <I size={23} strokeWidth={activa ? 2.3 : 1.75} />
            <span className={cn('text-[11px] leading-tight', activa ? 'font-bold' : 'font-medium')}>{texto}</span>
          </Link>
        );
      })}
    </nav>
  );
}
