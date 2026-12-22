'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { usePromociones } from '@/app/dashboard/mantenimiento/promociones/_hooks/use-promociones';
import { PromocionesEscritorio } from '@/app/dashboard/mantenimiento/promociones/_components/escritorio/promociones-escritorio';

/** Prueba de Promociones en escritorio (comparte los mismos componentes de la vista real). */
export default function PruebaPromocionesPage() {
  const h = usePromociones();
  if (!h.isMounted) return null;
  return (
    <>
      <PromocionesEscritorio h={h} />
      <BotonVolverArriba />
    </>
  );
}
