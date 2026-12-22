'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useInventario } from './_hooks/use-inventario';
import { InventarioMovil } from './_components/inventario-movil';
import { InventarioEscritorio } from './_components/escritorio/inventario-escritorio';

export default function PaginaInventario() {
  const inventario = useInventario();
  if (useIsMobile()) return <InventarioMovil inv={inventario} />;
  return (
    <>
      <InventarioEscritorio inv={inventario} historial="/dashboard/administracion/inventario/historial" />
      <BotonVolverArriba />
    </>
  );
}
