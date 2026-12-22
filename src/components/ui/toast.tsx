"use client"

import * as React from "react"
import * as ToastPrimitives from "@radix-ui/react-toast"
import { cva, type VariantProps } from "class-variance-authority"
import { X, CheckCircle2, XCircle, Info, AlertTriangle } from "lucide-react"

import { cn } from "@/lib/utils"

const ToastProvider = ToastPrimitives.Provider

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    // Al cerrar un aviso, Radix pasa el foco a la zona de avisos y ahí pausa todos los temporizadores;
    // se suelta ese foco para que los siguientes avisos sí se cierren solos.
    onFocus={(e) => { if (e.target === e.currentTarget) e.currentTarget.blur() }}
    className={cn(
      "fixed bottom-0 left-0 z-[100] flex max-h-screen w-full flex-col p-4 md:max-w-[420px]",
      // Teléfono: avisos arriba, como las notificaciones de iOS
      "max-md:top-0 max-md:bottom-auto max-md:gap-2 max-md:px-2.5 max-md:pt-[calc(env(safe-area-inset-top)+8px)] max-md:pb-0",
      className
    )}
    {...props}
  />
))
ToastViewport.displayName = ToastPrimitives.Viewport.displayName

const toastVariants = cva(
  "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-[20px] border border-[#2e2e2e] bg-[#252526] p-4 pr-10 text-slate-50 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)] transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-left-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
  {
    variants: {
      variant: {
        default: "",
        destructive: "",
        success: "",
        warning: "",
        info: "",
      },
      // Teléfono (siempre claro): tarjeta blanca esmerilada que baja desde arriba y se descarta deslizando hacia arriba
      movil: {
        si: "max-md:!rounded-[24px] max-md:!border-0 max-md:!bg-white/85 max-md:backdrop-blur-xl max-md:backdrop-saturate-150 max-md:ring-1 max-md:ring-black/5 max-md:!text-[#14284B] max-md:!shadow-[0_14px_40px_-10px_rgba(20,40,75,0.35)] max-md:!p-3 max-md:!pr-3.5 max-md:!space-x-0 max-md:[font-family:var(--font-texto,inherit)] max-md:data-[state=open]:!slide-in-from-top-full max-md:data-[state=open]:duration-500 max-md:data-[state=closed]:!slide-out-to-top-full max-md:data-[state=closed]:!fade-out-0 max-md:data-[swipe=move]:!translate-x-0 max-md:data-[swipe=move]:translate-y-[min(0px,var(--radix-toast-swipe-move-y))] max-md:data-[swipe=end]:!translate-x-0 max-md:data-[swipe=end]:!slide-out-to-top-full",
      },
    },
    defaultVariants: {
      variant: "default",
      movil: "si",
    },
  }
)

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> &
    VariantProps<typeof toastVariants> & { icono?: React.ElementType }
>(({ className, variant, movil, icono, children, onPause, onResume, ...props }, ref) => {
  // La línea de tiempo se detiene cuando Radix pausa el cierre (ratón encima, foco o ventana sin foco).
  const [pausado, setPausado] = React.useState(false)
  // Color del icono en el teléfono (cuadro tipo icono de app)
  const fondoMovil = {
    default: "max-md:bg-[#0B7C77]",
    info: "max-md:bg-[#0B7C77]",
    success: "max-md:bg-[#1F8A4C]",
    destructive: "max-md:bg-[#C0392B]",
    warning: "max-md:bg-[#E8A33D]",
  }[variant || "default"];
  // Escritorio: línea de tiempo del color del aviso; dura lo mismo que el mensaje (5 s por omisión) y se pausa al pasar el ratón.
  const barra = {
    default: "bg-sky-400", info: "bg-sky-400", success: "bg-emerald-400", destructive: "bg-rose-400", warning: "bg-amber-400",
  }[variant || "default"];
  const duracion = props.duration ?? 5000;
  // Escritorio: el icono toma el color del aviso (en el teléfono va blanco sobre el círculo de color).
  const colorIcono = {
    default: "md:text-sky-400", info: "md:text-sky-400", success: "md:text-emerald-400", destructive: "md:text-rose-400", warning: "md:text-amber-400",
  }[variant || "default"];
  const Icon = icono || {
    default: Info,
    success: CheckCircle2,
    destructive: XCircle,
    warning: AlertTriangle,
    info: Info,
  }[variant || "default"] || Info;

  return (
    <ToastPrimitives.Root
      ref={ref}
      className={cn(toastVariants({ variant, movil }), className)}
      onPause={() => { setPausado(true); onPause?.() }}
      onResume={() => { setPausado(false); onResume?.() }}
      {...props}
    >
      <div className="flex gap-3.5 max-md:gap-3 items-center w-full">
        <span className={cn("shrink-0 max-md:h-[38px] max-md:w-[38px] max-md:rounded-full max-md:flex max-md:items-center max-md:justify-center max-md:text-white", fondoMovil)}>
          <Icon className={cn("h-7 w-7 max-md:h-5 max-md:w-5", colorIcono)} strokeWidth={1.8} />
        </span>
        <div className="flex-1 min-w-0">{children}</div>
      </div>
      {duracion !== Infinity && (
        <span aria-hidden className="absolute inset-x-0 bottom-0 !m-0 h-[3px] bg-[#1e1e1e] max-md:hidden">
          <span className={cn("block h-full origin-left rounded-r-full", barra)} style={{ animation: `aviso-tiempo ${duracion}ms linear forwards`, animationPlayState: pausado ? "paused" : "running" }} />
        </span>
      )}
    </ToastPrimitives.Root>
  )
})
Toast.displayName = ToastPrimitives.Root.displayName

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Action
    ref={ref}
    className={cn(
      "inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 group-[.destructive]:border-muted/40 group-[.destructive]:hover:border-destructive/30 group-[.destructive]:hover:bg-destructive group-[.destructive]:hover:text-destructive-foreground group-[.destructive]:focus:ring-destructive",
      className
    )}
    {...props}
  />
))
ToastAction.displayName = ToastPrimitives.Action.displayName

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    className={cn(
      "max-md:hidden absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 transition-colors hover:bg-[#313131] hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
      className
    )}
    toast-close=""
    {...props}
  >
    <X className="h-4 w-4" />
    <span className="sr-only">Close</span>
  </ToastPrimitives.Close>
))
ToastClose.displayName = ToastPrimitives.Close.displayName

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn("text-[14px] font-bold leading-snug text-slate-50 max-md:text-[15px] max-md:font-semibold max-md:text-[#14284B]", className)}
    {...props}
  />
))
ToastTitle.displayName = ToastPrimitives.Title.displayName

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn("text-[13px] leading-snug text-slate-400 max-md:text-[13.5px] max-md:leading-snug max-md:opacity-100 max-md:text-[#5A6B85]", className)}
    {...props}
  />
))
ToastDescription.displayName = ToastPrimitives.Description.displayName

type ToastProps = React.ComponentPropsWithoutRef<typeof Toast>

type ToastActionElement = React.ReactElement<typeof ToastAction>

export {
  type ToastProps,
  type ToastActionElement,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
}
