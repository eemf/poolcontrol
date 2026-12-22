'use client';

import { useTraslados } from '@/app/dashboard/administracion/traslados/_hooks/use-traslados';
import { TrasladosEscritorio } from '@/app/dashboard/administracion/traslados/_components/escritorio/traslados-escritorio';

/** Prueba de Traslados en escritorio (comparte los mismos componentes de la vista real). */
export default function PruebaTrasladosPage() {
  return <TrasladosEscritorio t={useTraslados()} />;
}
