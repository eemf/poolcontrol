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
  "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-xl border p-6 pr-8 shadow-lg transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-left-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
  {
    variants: {
      variant: {
        default: "border-sky-500/50 bg-sky-500/10 backdrop-blur-md text-sky-950 dark:text-sky-50 shadow-sky-500/10",
        destructive: "border-red-500/50 bg-red-500/10 backdrop-blur-md text-red-950 dark:text-red-50 shadow-red-500/10",
        success: "border-emerald-500/50 bg-emerald-500/10 backdrop-blur-md text-emerald-950 dark:text-emerald-50 shadow-emerald-500/10",
        warning: "border-amber-500/50 bg-amber-500/10 backdrop-blur-md text-amber-950 dark:text-amber-50 shadow-amber-500/10",
        info: "border-sky-500/50 bg-sky-500/10 backdrop-blur-md text-sky-950 dark:text-sky-50 shadow-sky-500/10",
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
    VariantProps<typeof toastVariants>
>(({ className, variant, movil, children, ...props }, ref) => {
  // Color del icono en el teléfono (cuadro tipo icono de app)
  const fondoMovil = {
    default: "max-md:bg-[#0B7C77]",
    info: "max-md:bg-[#0B7C77]",
    success: "max-md:bg-[#1F8A4C]",
    destructive: "max-md:bg-[#C0392B]",
    warning: "max-md:bg-[#E8A33D]",
  }[variant || "default"];
  const Icon = {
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
      {...props}
    >
      <div className="flex gap-4 max-md:gap-3 items-center w-full">
        <span className={cn("shrink-0 max-md:h-[38px] max-md:w-[38px] max-md:rounded-full max-md:flex max-md:items-center max-md:justify-center max-md:text-white", fondoMovil)}>
          <Icon className="h-8 w-8 max-md:h-5 max-md:w-5" />
        </span>
        <div className="flex-1 min-w-0">{children}</div>
      </div>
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
      "max-md:hidden absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-0 transition-opacity hover:text-foreground focus:opacity-100 focus:outline-none focus:ring-2 group-hover:opacity-100",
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
    className={cn("text-sm font-bold leading-tight max-md:text-[15px] max-md:font-semibold max-md:text-[#14284B]", className)}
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
    className={cn("text-xs opacity-90 leading-normal max-md:text-[13.5px] max-md:leading-snug max-md:opacity-100 max-md:text-[#5A6B85]", className)}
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
