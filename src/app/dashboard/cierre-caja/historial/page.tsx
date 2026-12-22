'use client'

import { useRouter } from 'next/navigation'
import { BotonVolverArriba } from '@/components/comunes'
import { useIsMobile } from '@/hooks/use-mobile'
import { HojaHistorialCierres } from './_components/historial-cierres-movil'
import { HistorialCierresEscritorio } from './_components/escritorio/historial-escritorio'

export default function HistorialCierresCajaPage() {
  const router = useRouter()
  // La hoja móvil se abre en un portal: solo se monta en el teléfono para que no tape el escritorio.
  if (useIsMobile()) return <HojaHistorialCierres open onOpenChange={() => router.push('/dashboard/cierre-caja')} />
  return (
    <>
      <HistorialCierresEscritorio regresar="/dashboard/cierre-caja" />
      <BotonVolverArriba />
    </>
  )
}
