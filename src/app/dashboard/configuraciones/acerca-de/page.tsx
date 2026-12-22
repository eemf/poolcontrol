'use client';

import { useIsMobile } from '@/hooks/use-mobile';
import { AcercaMovil } from './_components/acerca-movil';
import { AcercaEscritorio } from './_components/escritorio/acerca-escritorio';

/** Versión en uso e historial de cambios: vista móvil o escritorio a dos tonos. */
export default function AcercaDePage() {
  if (useIsMobile()) return <AcercaMovil />;
  return <AcercaEscritorio />;
}
