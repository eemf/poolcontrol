'use client'

import { BotonVolverArriba } from "@/components/comunes"
import { useIsMobile } from "@/hooks/use-mobile"
import { useCuadreTragamonedasCierre } from "./_hooks/use-cuadre-tragamonedas-cierre"
import { CuadreTragamonedasMovil } from "./_components/cuadre-tragamonedas-movil"
import { CuadreEscritorio } from "./_components/escritorio/cuadre-escritorio"

/** Cuadre y cierre periódico de las máquinas tragamonedas. */
export default function PaginaCuadreTragamonedas() {
  const c = useCuadreTragamonedasCierre()
  if (useIsMobile()) return <CuadreTragamonedasMovil c={c} />
  return (<><CuadreEscritorio c={c} /><BotonVolverArriba /></>)
}
