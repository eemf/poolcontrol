'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useControlPagos } from './_hooks/use-control-pagos';
import { PagosMovil } from './_components/movil/pagos-movil';
import { PagosEscritorio } from './_components/escritorio/pagos-escritorio';

export default function PaginaControlPagos() {
  const control = useControlPagos();
  if (useIsMobile()) return <PagosMovil c={control} />;
  return (<><PagosEscritorio c={control} /><BotonVolverArriba /></>);
}
