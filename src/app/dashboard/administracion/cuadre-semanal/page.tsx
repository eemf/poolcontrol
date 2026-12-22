'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useCuadreSemanal } from './_hooks/use-cuadre-semanal';
import { CuadreSemanalMovil } from './_components/cuadre-semanal-movil';
import { SemanalEscritorio } from './_components/escritorio/semanal-escritorio';

export default function CuadreSemanalPage() {
  const s = useCuadreSemanal();
  if (useIsMobile()) return <CuadreSemanalMovil s={s} />;
  return (<><SemanalEscritorio s={s} /><BotonVolverArriba /></>);
}
