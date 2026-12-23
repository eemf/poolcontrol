import * as React from "react"
import pantalla from "@/lib/pantalla-movil.json"

/** Vista móvil: ventana angosta, o teléfono/plegable girado. En CSS lo aplica postcss-movil.cjs. */
export const CONSULTA_MOVIL = `(max-width: 767px), ${pantalla.girada}`

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(CONSULTA_MOVIL)
    const onChange = () => setIsMobile(mql.matches)
    mql.addEventListener("change", onChange)
    onChange()
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
