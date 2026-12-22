'use client';

import { useRouter } from 'next/navigation';
import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { HojaHistorialInventario } from './_components/historial-inventario-movil';
import { HistorialInventarioEscritorio } from './_components/escritorio/historial-inventario-escritorio';

export default function PaginaHistorialAjustes() {
  const router = useRouter();
  // La hoja móvil se abre en un portal: solo se monta en el teléfono para que no tape el escritorio.
  if (useIsMobile()) return <HojaHistorialInventario open onOpenChange={() => router.push('/dashboard/administracion/inventario')} />;
  return (
    <>
      <HistorialInventarioEscritorio regresar="/dashboard/administracion/inventario" />
      <BotonVolverArriba />
    </>
  );
}
