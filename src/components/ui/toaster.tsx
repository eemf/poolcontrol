"use client"

import { useEffect, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useIsMobile } from "@/hooks/use-mobile"
import { tipoAviso } from "@/components/ui/aviso-tipo"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts, toast } = useToast()
  const [mounted, setMounted] = useState(false)
  // En el teléfono los avisos se descartan deslizando hacia arriba, como en iOS
  const movil = useIsMobile()

  useEffect(() => {
    setMounted(true)
  }, [])

  // Solo en desarrollo: el botón "Probar aviso" del emulador muestra avisos de ejemplo.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return
    const probar = (e: Event) => toast((e as CustomEvent).detail)
    window.addEventListener("emulador-aviso", probar)
    return () => window.removeEventListener("emulador-aviso", probar)
  }, [toast])

  if (!mounted) {
    return null
  }

  return (
    <ToastProvider swipeDirection={movil ? "up" : "right"}>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        // Solo escritorio: icono y color según lo que dice el aviso; el teléfono conserva su estilo.
        const auto = movil ? null : tipoAviso(title, variant)
        return (
          <Toast key={id} {...props} variant={auto?.variante ?? variant} icono={auto?.Icono}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
