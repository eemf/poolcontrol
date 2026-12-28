'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useIsMobile } from '@/hooks/use-mobile'
import { HistorialCuadresDividido } from '@/app/dashboard/administracion/_components/historial-cuadres-dividido'
import { useHistorialCuadreSemanal } from './_hooks/use-historial-cuadre-semanal'
import { DetalleSemanalEscritorio } from './_components/detalle-semanal-escritorio'

export default function HistorialCuadresSemanalesPage() {
  const movil = useIsMobile()
  const router = useRouter()
  // En el teléfono el historial es una hoja dentro del cuadre semanal.
  useEffect(() => { if (movil) router.replace('/dashboard/administracion/cuadre-semanal?historial=1') }, [movil, router])
  const h = useHistorialCuadreSemanal()
  if (movil) return null

  return (
    <HistorialCuadresDividido titulo="Historial de cuadres semanales" descripcion="Semanas liquidadas y las que faltan por entrar al cuadre mensual." regresar="/dashboard/administracion/cuadre-semanal"
      buscarPor="# de cuadre u observación" etiqueta="Liquidado" h={h}
      fila={(c) => {
        const listo = c.estadoMensual === 'procesado'
        return { titulo: `Cuadre #${c.idCuadreSemanal}`, sub: format(c.fecha.toDate(), "EEE d 'de' MMM yyyy, h:mm a", { locale: es }), monto: c.resumen.balanceLiquidado, pie: listo ? 'Procesado' : 'Pendiente', tono: listo ? 'text-emerald-400' : 'text-amber-400' }
      }}
      detalle={(c) => <DetalleSemanalEscritorio key={c.id} c={c} firestore={h.firestore} sucursalId={h.sucursalId} />} />
  )
}
