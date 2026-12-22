'use client'

import { BotonVolverArriba } from "@/components/comunes"
import { useIsMobile } from "@/hooks/use-mobile"
import { useConfigMesas } from "./_hooks/use-config-mesas"
import { MesasConfigMovil } from "./_components/mesas-config-movil"
import { MesasConfigEscritorio } from "./_components/escritorio/mesas-config-escritorio"

export default function PaginaConfiguracionMesasUnificada() {
  const h = useConfigMesas()
  const movil = useIsMobile()
  if (!h.isMounted) return null
  if (movil) return <MesasConfigMovil h={h} />
  return <><MesasConfigEscritorio h={h} /><BotonVolverArriba threshold={150} /></>
}
