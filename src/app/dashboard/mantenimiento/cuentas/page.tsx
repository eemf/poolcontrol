'use client'

import { BotonVolverArriba } from '@/components/comunes'
import { useIsMobile } from '@/hooks/use-mobile'
import { useMantenimientoCuentas } from './_hooks/use-mantenimiento-cuentas'
import { CuentasMovil } from './_components/cuentas-movil'
import { CuentasEscritorio } from './_components/escritorio/cuentas-escritorio'

/** Página de mantenimiento de cuentas de efectivo y bancarias de la sucursal. */
export default function CuentasPage() {
  const h = useMantenimientoCuentas()
  const movil = useIsMobile()

  if (movil) return <CuentasMovil h={h} />

  return (
    <>
      <CuentasEscritorio h={h} />
      <BotonVolverArriba threshold={150} />
    </>
  )
}
