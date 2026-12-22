'use client'

import { Trash2 } from 'lucide-react'
import { ModalConfirmacion, BotonVolverArriba } from '@/components/comunes'
import { useIsMobile } from '@/hooks/use-mobile'
import { usePromociones } from './_hooks/use-promociones'
import { PromocionesMovil } from './_components/promociones-movil'
import { FormularioPromocionMovil } from './_components/formulario-promocion-movil'
import { PromocionesEscritorio } from './_components/escritorio/promociones-escritorio'

/**
 * Página de mantenimiento de promociones, combos y descuentos por volumen de la sucursal.
 */
export default function PaginaPromociones() {
  const h = usePromociones()
  const movil = useIsMobile()

  if (!h.isMounted) return null

  if (!movil) {
    return (
      <>
        <PromocionesEscritorio h={h} />
        <BotonVolverArriba threshold={150} />
      </>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-2">
      <PromocionesMovil h={h} />
      <FormularioPromocionMovil h={h} />
      <ModalConfirmacion
        open={!!h.promoToDelete}
        onOpenChange={(o) => !o && h.setPromoToDelete(null)}
        tipo="destructivo"
        swalTipo="error"
        titulo="¿Eliminar promoción?"
        subtitulo={`Se eliminará permanentemente "${h.promoToDelete?.nombre || ''}". Los precios del catálogo no se verán afectados.`}
        textoCancelar="Cancelar"
        textoConfirmar="Sí, eliminar"
        iconoConfirmar={Trash2}
        procesando={h.loading}
        onConfirmar={h.handleDelete}
      />
    </div>
  )
}
