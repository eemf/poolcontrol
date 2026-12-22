'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuditoria } from './_hooks/use-auditoria';
import { AuditoriaMovil } from './_components/movil/auditoria-movil';
import { AuditoriaEscritorio } from './_components/escritorio/auditoria-escritorio';

export default function PaginaAuditoria() {
  const auditoria = useAuditoria();
  if (useIsMobile()) return <AuditoriaMovil a={auditoria} />;
  return (<><AuditoriaEscritorio a={auditoria} /><BotonVolverArriba /></>);
}
