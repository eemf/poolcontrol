'use client'

import { BotonVolverArriba } from "@/components/comunes"
import { useIsMobile } from "@/hooks/use-mobile"
import { useConfigTragamonedas } from "./_hooks/use-config-tragamonedas"
import { TragamonedasConfigMovil } from "./_components/tragamonedas-config-movil"
import { TragamonedasConfigEscritorio } from "./_components/escritorio/tragamonedas-config-escritorio"

/** Máquinas tragamonedas de la sucursal: vista móvil o escritorio a dos tonos. */
export default function PaginaConfiguracionTragamonedas() {
  const h = useConfigTragamonedas()
  const movil = useIsMobile()
  if (!h.isMounted) return null
  if (movil) return <TragamonedasConfigMovil h={h} />
  return <><TragamonedasConfigEscritorio h={h} /><BotonVolverArriba threshold={150} /></>
}
