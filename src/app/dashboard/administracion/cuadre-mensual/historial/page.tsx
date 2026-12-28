'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useIsMobile } from '@/hooks/use-mobile'
import { HistorialCuadresDividido } from '@/app/dashboard/administracion/_components/historial-cuadres-dividido'
import { useHistorialCuadreMensual } from './_hooks/use-historial-cuadre-mensual'
import { mes } from './_hooks/use-semanas-mensual'
import { DetalleMensualEscritorio } from './_components/detalle-mensual-escritorio'

export default function HistorialCuadresMensualesPage() {
  const movil = useIsMobile()
  const router = useRouter()
  // En el teléfono el historial es una hoja dentro del cuadre mensual.
  useEffect(() => { if (movil) router.replace('/dashboard/administracion/cuadre-mensual?historial=1') }, [movil, router])
  const h = useHistorialCuadreMensual()
  if (movil) return null

  return (
    <HistorialCuadresDividido titulo="Historial de cuadres mensuales" descripcion="Meses cerrados y las semanas que incluyó cada uno." regresar="/dashboard/administracion/cuadre-mensual"
      buscarPor="# de cuadre u observación" etiqueta="Liquidado" h={h}
      fila={(c) => {
        const n = c.idsCuadresProcesados?.length || 0
        return { titulo: mes(c), sub: `#${c.idCuadreMensual} · ${format(c.fecha.toDate(), "d 'de' MMM yyyy, h:mm a", { locale: es })}`, monto: c.resumen.balanceLiquidado, pie: `${n} ${n === 1 ? 'semana' : 'semanas'}`, tono: 'text-slate-400' }
      }}
      detalle={(c) => <DetalleMensualEscritorio key={c.id} c={c} firestore={h.firestore} sucursalId={h.sucursalId} />} />
  )
}
