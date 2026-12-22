'use client';

import { useRouter } from 'next/navigation';
import { useIsMobile } from '@/hooks/use-mobile';
import { HojaHistorialVentas } from '../ventas/_components/movil/historial-ventas-movil';
import { HistorialEscritorio } from './_components/historial-escritorio';

export default function HistorialVentasPage() {
  const router = useRouter();
  const esMovil = useIsMobile();
  // En el teléfono esta ruta muestra el historial móvil (también al llegar con «Ver venta completa»).
  if (esMovil) return <HojaHistorialVentas open desdeUrl onOpenChange={() => (window.history.length > 1 ? router.back() : router.push('/dashboard/ventas'))} />;
  return <HistorialEscritorio regresar="/dashboard/ventas" />;
}
