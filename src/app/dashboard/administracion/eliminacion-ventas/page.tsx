'use client'

import { useEliminacionVentas } from './_hooks/use-eliminacion-ventas'
import { EliminacionEscritorio } from './_components/eliminacion-escritorio'
import { EliminacionMovil } from './_components/eliminacion-movil'

/**
 * Eliminación de ventas por rango de número.
 * Requiere permiso explícito (`reportes.eliminar_rango` o `ventas.eliminar_rango`).
 */
export default function PaginaMantenimientoVentas() {
  const e = useEliminacionVentas()
  return (
    <>
      <EliminacionMovil e={e} />
      <div className="hidden md:block"><EliminacionEscritorio e={e} /></div>
    </>
  )
}
