'use client'

import { BotonVolverArriba } from "@/components/comunes"
import { useIsMobile } from "@/hooks/use-mobile"
import { useCatalogoProductos } from "./_hooks/use-catalogo-productos"
import { ProductosMovil } from "./_components/productos-movil"
import { FormularioProductoMovil } from "./_components/formulario-producto-movil"
import { ProductosEscritorio } from "./_components/escritorio/productos-escritorio"

export default function PaginaCatalogoProductos() {
  const h = useCatalogoProductos()
  const movil = useIsMobile()
  if (!h.isMounted) return null
  if (movil) return <><ProductosMovil h={h} onNuevo={() => { h.resetForm(); h.setIsModalOpen(true); }} /><FormularioProductoMovil h={h} /></>
  return <><ProductosEscritorio h={h} /><BotonVolverArriba /></>
}
