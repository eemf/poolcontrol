'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useCuadreMensual } from './_hooks/use-cuadre-mensual';
import { CuadreMensualMovil } from './_components/cuadre-mensual-movil';
import { MensualEscritorio } from './_components/escritorio/mensual-escritorio';

export default function CuadreMensualPage() {
  const m = useCuadreMensual();
  if (useIsMobile()) return <CuadreMensualMovil m={m} />;
  return (<><MensualEscritorio m={m} /><BotonVolverArriba /></>);
}
