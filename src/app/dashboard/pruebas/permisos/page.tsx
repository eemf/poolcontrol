'use client';

import { usePermisosConfig } from '@/app/dashboard/configuraciones/permisos/_hooks/use-permisos-config';
import { PermisosEscritorio } from '@/app/dashboard/configuraciones/permisos/_components/escritorio/permisos-escritorio';

/** Pruebas: muestra el diseño de permisos de escritorio que ya usa la página real. */
export default function PruebaPermisos() {
  return <PermisosEscritorio h={usePermisosConfig()} />;
}
