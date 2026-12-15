'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Dices, LayoutGrid, Menu, ShoppingCart, X, Zap, type LucideIcon as Icon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto } from '@/components/movil/fuentes';
import { HojaMovil } from '@/components/movil/hoja';
import QuickDispatchInput from './quick-dispatch-input';
import { MenuMovil } from './menu-movil';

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
      <Link key={href} href={href} className={cn('pestana-movil flex flex-col items-center gap-1 pt-1 transition-colors', activa ? 'text-[#2DD4BF]' : 'text-[#A9B8D0]')}>
        <Icono size={23} strokeWidth={activa ? 2.3 : 1.75} />
        <span className={cn('text-[11px] leading-tight', activa ? 'font-bold' : 'font-medium')}>{etiqueta}</span>
      </Link>
    );
  };

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, 'md:hidden')}>
      <HojaMovil
        open={hoja}
        onOpenChange={setHoja}
        icono={Zap}
        titulo="Venta rápida"
        sub="Cantidad * producto * preparación · -20 para monedas"
      >
        <QuickDispatchInput claro mostrarAtajos tragamonedas={tragamonedas} />
      </HojaMovil>

      <nav
        style={{ gridTemplateColumns: `repeat(${3 + Number(ventaRapida) + Number(tragamonedas)}, minmax(0, 1fr))` }}
        className="barra-inferior-movil fixed z-50 inset-x-0 bottom-0 grid items-start pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-[#14284B] border-t border-[#2B4573]"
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
          className={cn('pestana-movil flex flex-col items-center gap-1 pt-1 transition-colors', mas ? 'text-[#2DD4BF]' : 'text-[#A9B8D0]')}
        >
          <Menu size={23} strokeWidth={mas ? 2.3 : 1.75} />
          <span className={cn('text-[11px] leading-tight', mas ? 'font-bold' : 'font-medium')}>Más</span>
        </button>
      </nav>
      <MenuMovil open={mas} onOpenChange={setMas} />
    </div>
  );
}
