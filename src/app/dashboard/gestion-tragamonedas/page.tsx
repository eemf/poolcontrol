'use client';

import { useGestionTragamonedas } from './_hooks/use-gestion-tragamonedas';
import { useIsMobile } from '@/hooks/use-mobile';
import { TragamonedasMovil } from './_components/tragamonedas-movil';
import { TragamonedasEscritorio } from './_components/escritorio/tragamonedas-escritorio';

export default function PaginaGestionTragamonedas() {
  const g = useGestionTragamonedas();
  const esMovil = useIsMobile();
  if (!g.isMounted) return null;
  return esMovil ? <TragamonedasMovil g={g} /> : <TragamonedasEscritorio g={g} />;
}
