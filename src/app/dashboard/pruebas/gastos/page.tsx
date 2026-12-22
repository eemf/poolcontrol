'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useGastos } from '@/app/dashboard/gastos/_hooks/use-gastos';
import { GastosEscritorio } from '@/app/dashboard/gastos/_components/escritorio/gastos-escritorio';

/** Prueba de Gastos en escritorio (comparte los mismos componentes de la vista real). */
export default function PruebaGastosPage() {
  return (
    <>
      <GastosEscritorio g={useGastos()} />
      <BotonVolverArriba />
    </>
  );
}
