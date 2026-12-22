'use client'

import { BotonVolverArriba } from "@/components/comunes"
import { useIsMobile } from "@/hooks/use-mobile"
import { useUsuariosSucursal } from "./_hooks/use-usuarios-sucursal"
import { UsuariosMovil } from "./_components/usuarios-movil"
import { UsuariosEscritorio } from "./_components/escritorio/usuarios-escritorio"

export default function PaginaUsuariosSucursal() {
  const h = useUsuariosSucursal()
  const movil = useIsMobile()
  if (!h.isMounted) return null
  if (movil) return <UsuariosMovil h={h} />
  return <><UsuariosEscritorio h={h} /><BotonVolverArriba threshold={150} /></>
}
