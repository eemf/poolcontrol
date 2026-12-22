'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { usePermisosConfig } from './_hooks/use-permisos-config';
import { PermisosMovil } from './_components/permisos-movil';
import { PermisosEscritorio } from './_components/escritorio/permisos-escritorio';

/** Roles y permisos de la sucursal: vista móvil o escritorio a dos tonos. */
export default function PaginaGestionPermisos() {
  const h = usePermisosConfig();
  if (useIsMobile()) return <PermisosMovil h={h} />;
  return <><PermisosEscritorio h={h} /><BotonVolverArriba threshold={150} /></>;
}
