'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useRoles } from './_hooks/use-roles';
import { RolesMovil } from './_components/roles-movil';
import { RolesEscritorio } from './_components/escritorio/roles-escritorio';

/** Roles de usuario de la sucursal. */
export default function PaginaRoles() {
  const h = useRoles();
  const movil = useIsMobile();
  if (!h.isMounted) return null;
  if (movil) return <RolesMovil h={h} />;
  return <><RolesEscritorio h={h} /><BotonVolverArriba /></>;
}
