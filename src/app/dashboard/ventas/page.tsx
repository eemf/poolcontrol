'use client';

import { Loader2 } from 'lucide-react';
import { useVentas } from './_hooks/use-ventas';
import { useIsMobile } from '@/hooks/use-mobile';
import { VentasMovil } from './_components/movil/ventas-movil';
import { PuntoVentaEscritorio } from './_components/escritorio/punto-venta-escritorio';

export default function PaginaVentasPOS() {
  const v = useVentas();
  const esMovil = useIsMobile();
  if (v.isLoadingSucursal) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-sky-400" /></div>;
  // Teléfono: vista propia en modo claro (cuentas, hoja de venta y hoja de cuenta), con el mismo hook.
  if (esMovil) return <VentasMovil v={v} />;
  return <PuntoVentaEscritorio v={v} />;
}
