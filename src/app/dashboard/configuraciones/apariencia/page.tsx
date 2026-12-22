'use client';

import { useIsMobile } from '@/hooks/use-mobile';
import { usePreferenciaFuente } from './_hooks/use-preferencia-fuente';
import { FuenteMovil } from './_components/fuente-movil';
import { FuenteEscritorio } from './_components/escritorio/fuente-escritorio';

/** Tamaño de fuente por equipo: vista móvil o escritorio a dos tonos. */
export default function PaginaTamanoFuente() {
  const h = usePreferenciaFuente();
  if (useIsMobile()) return <FuenteMovil h={h} />;
  return <FuenteEscritorio />;
}
