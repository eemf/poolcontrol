'use client';

import { useRoles } from '@/app/dashboard/mantenimiento/roles/_hooks/use-roles';
import { RolesEscritorio } from '@/app/dashboard/mantenimiento/roles/_components/escritorio/roles-escritorio';

/** Pruebas: el rediseño ya vive en la página real de roles. */
export default function PruebaRoles() {
  return <RolesEscritorio h={useRoles()} />;
}
