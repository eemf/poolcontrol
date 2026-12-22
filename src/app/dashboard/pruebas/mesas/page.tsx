'use client';

import { useConfigMesas } from '@/app/dashboard/configuraciones/mesas/_hooks/use-config-mesas';
import { MesasConfigEscritorio } from '@/app/dashboard/configuraciones/mesas/_components/escritorio/mesas-config-escritorio';

/** Pruebas: muestra el diseño de escritorio que ya usa la página real. */
export default function Prueba() {
  const h = useConfigMesas();
  if (!h.isMounted) return null;
  return <MesasConfigEscritorio h={h} />;
}
