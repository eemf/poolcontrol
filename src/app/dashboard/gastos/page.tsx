'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useGastos } from './_hooks/use-gastos';
import { GastosMovil } from './_components/gastos-movil';
import { GastosEscritorio } from './_components/escritorio/gastos-escritorio';

/** Página de administración de gastos operativos de la sucursal. */
export default function PaginaGastos() {
  const g = useGastos();
  if (!useIsMobile()) {
    return (
      <>
        <GastosEscritorio g={g} />
        <BotonVolverArriba />
      </>
    );
  }
  return (
    <div className="font-body">
      <GastosMovil g={g} />
    </div>
  );
}
