'use client';

import { useConfigTragamonedas } from '@/app/dashboard/configuraciones/tragamonedas/_hooks/use-config-tragamonedas';
import { TragamonedasConfigEscritorio } from '@/app/dashboard/configuraciones/tragamonedas/_components/escritorio/tragamonedas-config-escritorio';

/** Pruebas: muestra el diseño de escritorio que ya usa la página real. */
export default function Prueba() {
  const h = useConfigTragamonedas();
  if (!h.isMounted) return null;
  return <TragamonedasConfigEscritorio h={h} />;
}
