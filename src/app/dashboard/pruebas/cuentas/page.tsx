'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useMantenimientoCuentas } from '@/app/dashboard/mantenimiento/cuentas/_hooks/use-mantenimiento-cuentas';
import { CuentasEscritorio } from '@/app/dashboard/mantenimiento/cuentas/_components/escritorio/cuentas-escritorio';

/** Prueba de Cuentas Financieras en escritorio (comparte los mismos componentes de la vista real). */
export default function PruebaCuentasPage() {
  return (
    <>
      <CuentasEscritorio h={useMantenimientoCuentas()} />
      <BotonVolverArriba />
    </>
  );
}
