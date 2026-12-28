'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useIsMobile } from '@/hooks/use-mobile'
import { HistorialCuadresDividido } from '@/app/dashboard/administracion/_components/historial-cuadres-dividido'
import { toDate, useHistorialCuadreTragamonedas } from './_hooks/use-historial-cuadre-tragamonedas'
import { DetalleTragamonedasEscritorio } from './_components/detalle-tragamonedas-escritorio'

export default function HistorialCuadresTragamonedasPage() {
  const movil = useIsMobile()
  const router = useRouter()
  // En el teléfono el historial es una hoja dentro del cuadre.
  useEffect(() => { if (movil) router.replace('/dashboard/administracion/cuadre-tragamonedas?historial=1') }, [movil, router])
  const h = useHistorialCuadreTragamonedas()
  if (movil) return null

  return (
    <HistorialCuadresDividido titulo="Historial de cuadres de tragamonedas" descripcion="Lo que dejó cada cuadre y lo que se trasladó." regresar="/dashboard/administracion/cuadre-tragamonedas"
      buscarPor="# de cuadre" etiqueta="Trasladado" h={h}
      fila={(c) => {
        const listo = c.estado === 'procesado'
        return { titulo: `Cuadre #${c.idCuadre}`, sub: format(toDate(c.fecha), "EEE d 'de' MMM yyyy, h:mm a", { locale: es }), monto: c.gananciaATrasladar || 0, pie: listo ? 'Procesado' : 'Pendiente', tono: listo ? 'text-emerald-400' : 'text-amber-400' }
      }}
      detalle={(c) => <DetalleTragamonedasEscritorio c={c} />} />
  )
}
