'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Dices, LayoutGrid, Menu, ShoppingCart, X, Zap, type LucideIcon as Icon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto } from '@/components/movil/fuentes';
import QuickDispatchInput from './quick-dispatch-input';
import { MenuMovil } from './menu-movil';

const EJEMPLOS = ['2*cerveza', '3*coca*p1', 'michelada', '-20'];

/**
 * Barra inferior del teléfono (estilo Dist. La Fe 2.0): Sala, Ventas, venta rápida al centro, Tragamonedas y Más.
 * Más abre el menú lateral con el resto de módulos.
 */
export function BarraInferiorMovil({ ventaRapida, tragamonedas }: { ventaRapida: boolean; tragamonedas: boolean }) {
  const pathname = usePathname();
  const [hoja, setHoja] = useState(false);
  const [mas, setMas] = useState(false);

  // Al cambiar de página se cierra la hoja de venta rápida
  useEffect(() => { setHoja(false); setMas(false); }, [pathname]);

  // Pestaña activa: el mismo contorno con trazo más grueso.
  const pestana = (href: string, etiqueta: string, Icono: Icon) => {
    const activa = !hoja && !mas && pathname.startsWith(href);
    return (
      <Link key={href} href={href} className={cn('flex flex-col items-center gap-1 pt-1 transition-colors', activa ? 'text-[#2DD4BF]' : 'text-[#A9B8D0]')}>
        <Icono size={23} strokeWidth={activa ? 2.3 : 1.75} />
        <span className={cn('text-[11px] leading-tight', activa ? 'font-bold' : 'font-medium')}>{etiqueta}</span>
      </Link>
    );
  };

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, 'md:hidden')}>
      {hoja && (
        <div className="fixed inset-0 z-40 bg-[#060E1C]/40 backdrop-blur-[2px] flex flex-col justify-end animate-in fade-in duration-200" onClick={() => setHoja(false)}>
          <div className="rounded-t-[24px] bg-white px-4 pt-2 pb-[calc(6rem+env(safe-area-inset-bottom))] space-y-3 text-[#14284B] animate-in slide-in-from-bottom duration-300" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-1 w-10 rounded-full bg-[#DCE3EE]" />
            <div>
              <p className="text-[17px] font-bold">Venta rápida</p>
              <p className="text-[12.5px] text-[#5A6B85]">Cantidad * producto * preparación. Para monedas, escribe -20.</p>
            </div>
            <QuickDispatchInput claro autoFocus />
            <p className="text-[12px] text-[#5A6B85]">Ejemplos: {EJEMPLOS.join(', ')}</p>
          </div>
        </div>
      )}

      <nav
        style={{ gridTemplateColumns: `repeat(${3 + Number(ventaRapida) + Number(tragamonedas)}, minmax(0, 1fr))` }}
        className="fixed z-50 inset-x-0 bottom-0 grid items-start pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-[#14284B] border-t border-[#2B4573]"
      >
        {pestana('/dashboard/mesas', 'Sala', LayoutGrid)}
        {pestana('/dashboard/ventas', 'Ventas', ShoppingCart)}
        {ventaRapida && (
          <div className="flex justify-center">
            <button
              onClick={() => { setMas(false); setHoja(!hoja); }}
              aria-label="Venta rápida"
              aria-expanded={hoja}
              className="-mt-5 h-[60px] w-[60px] rounded-full bg-[#0B7C77] text-white border-[5px] border-[#14284B] shadow-[0_6px_20px_rgba(11,124,119,0.45)] flex items-center justify-center active:scale-95 transition-transform"
            >
              {hoja ? <X size={24} strokeWidth={2.4} /> : <Zap size={25} strokeWidth={2.2} fill="currentColor" />}
            </button>
          </div>
        )}
        {tragamonedas && pestana('/dashboard/gestion-tragamonedas', 'Tragamonedas', Dices)}
        <button
          onClick={() => { setHoja(false); setMas(true); }}
          className={cn('flex flex-col items-center gap-1 pt-1 transition-colors', mas ? 'text-[#2DD4BF]' : 'text-[#A9B8D0]')}
        >
          <Menu size={23} strokeWidth={mas ? 2.3 : 1.75} />
          <span className={cn('text-[11px] leading-tight', mas ? 'font-bold' : 'font-medium')}>Más</span>
        </button>
      </nav>
      <MenuMovil open={mas} onOpenChange={setMas} />
    </div>
  );
}
