'use client';

import Link from 'next/link';
import { ArrowUpRight, ChevronDown, Dices, LayoutGrid, ShoppingCart } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export type EstiloAccesos = 'pildora' | 'iconos' | 'menu' | 'enlaces';
const ACCESOS = [
  { href: '/dashboard/ventas', texto: 'Punto de venta', sub: 'Vender productos', I: ShoppingCart, ic: 'text-sky-400', fondo: 'bg-sky-500/15' },
  { href: '/dashboard/gestion-tragamonedas', texto: 'Tragamonedas', sub: 'Máquinas y cuadre', I: Dices, ic: 'text-amber-400', fondo: 'bg-amber-500/15' },
] as const;

/** Píldora segmentada: los dos accesos unidos, separados por una línea. */
function Pildora() {
  return (
    <nav aria-label="Accesos de la sala" className="inline-flex items-center gap-0.5 rounded-full border border-[#2e2e2e] bg-[#252526] p-1">
      {ACCESOS.map(({ href, texto, I, ic, fondo }, n) => (
        <span key={href} className="inline-flex items-center gap-0.5">
          {n > 0 && <span aria-hidden className="h-4 w-px bg-[#2e2e2e]" />}
          <Link href={href} className="h-7 pl-1 pr-3.5 inline-flex items-center gap-2 rounded-full text-[13px] font-semibold text-slate-200 hover:bg-[#313131] transition-colors">
            <span className={`grid h-5 w-5 place-items-center rounded-full ${fondo}`}><I className={`h-3 w-3 ${ic}`} /></span>{texto}
          </Link>
        </span>
      ))}
    </nav>
  );
}

/** Solo iconos en círculo de color; el nombre se despliega al pasar el cursor o con el teclado. */
function Iconos() {
  return (
    <nav aria-label="Accesos de la sala" className="flex gap-2">
      {ACCESOS.map(({ href, texto, I, ic, fondo }) => (
        <Link key={href} href={href} aria-label={texto} title={texto}
          className={`group/acc h-10 min-w-10 inline-flex items-center rounded-full ${fondo} px-[11px] transition-all`}>
          <I className={`h-[18px] w-[18px] shrink-0 ${ic}`} />
          <span className="max-w-0 overflow-hidden whitespace-nowrap text-[13px] font-semibold text-slate-100 transition-all duration-200 group-hover/acc:max-w-[140px] group-hover/acc:pl-2 group-focus-visible/acc:max-w-[140px] group-focus-visible/acc:pl-2">{texto}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Un solo botón «Ir a» que abre un menú con los accesos y para qué sirve cada uno. */
function Menu() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="h-9 pl-3 pr-2.5 inline-flex items-center gap-2 rounded-full bg-sky-600 text-[13px] font-semibold hover:bg-sky-500 transition-colors" style={{ color: '#ffffff' }}>
          <LayoutGrid className="h-4 w-4" />Ir a<ChevronDown className="h-4 w-4 opacity-80" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-1.5 rounded-2xl bg-[#1e1e1e] border-[#2e2e2e]">
        {ACCESOS.map(({ href, texto, sub, I, ic, fondo }) => (
          <Link key={href} href={href} className="flex items-center gap-3 rounded-xl p-2 hover:bg-[#313131] transition-colors">
            <span className={`grid h-9 w-9 place-items-center rounded-full ${fondo}`}><I className={`h-4 w-4 ${ic}`} /></span>
            <span className="leading-tight"><span className="block text-[13.5px] font-semibold text-slate-100">{texto}</span><span className="block text-[12px] text-slate-400">{sub}</span></span>
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Enlaces de texto sin contenedor, con flecha de salida; lo más ligero posible. */
function Enlaces() {
  return (
    <nav aria-label="Accesos de la sala" className="flex items-center gap-5">
      {ACCESOS.map(({ href, texto, I, ic }) => (
        <Link key={href} href={href} className="group/enl inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-300 hover:text-slate-50 transition-colors">
          <I className={`h-4 w-4 ${ic}`} />
          <span className="underline decoration-[#2e2e2e] decoration-2 underline-offset-[6px] group-hover/enl:decoration-sky-500">{texto}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-transform group-hover/enl:-translate-y-0.5 group-hover/enl:translate-x-0.5" />
        </Link>
      ))}
    </nav>
  );
}

/** Accesos de la sala (Punto de venta y Tragamonedas) a la derecha del título, en cuatro presentaciones distintas. */
export function AccesosSala({ estilo = 'pildora' }: { estilo?: EstiloAccesos }) {
  return estilo === 'iconos' ? <Iconos /> : estilo === 'menu' ? <Menu /> : estilo === 'enlaces' ? <Enlaces /> : <Pildora />;
}
