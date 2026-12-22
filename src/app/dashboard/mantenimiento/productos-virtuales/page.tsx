'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useProductosVirtuales } from './_hooks/use-productos-virtuales';
import { ProductosVirtualesMovil } from './_components/productos-virtuales-movil';
import { VirtualesEscritorio } from './_components/escritorio/virtuales-escritorio';

/** Catálogo de productos virtuales de la sucursal. */
export default function PaginaProductosVirtuales() {
  const h = useProductosVirtuales();
  const movil = useIsMobile();
  if (!h.isMounted) return null;
  if (movil) return <ProductosVirtualesMovil h={h} />;
  return <><VirtualesEscritorio h={h} /><BotonVolverArriba /></>;
}
