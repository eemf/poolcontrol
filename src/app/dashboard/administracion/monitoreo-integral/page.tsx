'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useMonitoreoIntegral } from './_hooks/use-monitoreo-integral';
import { MonitoreoMovil } from './_components/movil/monitoreo-movil';
import { MonitoreoEscritorio } from './_components/escritorio/monitoreo-escritorio';

export default function PaginaMonitoreoIntegral() {
  const monitoreo = useMonitoreoIntegral();
  if (useIsMobile()) return <MonitoreoMovil m={monitoreo} />;
  return (
    <>
      <MonitoreoEscritorio m={monitoreo} />
      <BotonVolverArriba />
    </>
  );
}
