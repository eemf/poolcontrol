"use client"

import { conAtras } from '@/hooks/use-atras-cierra'
import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const Dialog = conAtras(DialogPrimitive.Root)

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "velo-movil fixed inset-0 z-50 bg-black/80 max-md:bg-[#14284B]/35 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  disableClose?: boolean;
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(({ className, children, disableClose = false, onPointerDownOutside, onFocusOutside, onInteractOutside, onEscapeKeyDown, ...props }, ref) => {
  React.useEffect(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  }, []);

  // Teléfono: arrastrar la barra de arriba hacia abajo cierra la hoja (como iOS); si no baja lo suficiente, regresa.
  const hoja = React.useRef<HTMLDivElement | null>(null);
  const cerrar = React.useRef<HTMLButtonElement>(null);
  const arrastre = React.useRef<{ y: number; t: number } | null>(null);
  const unirRef = (el: HTMLDivElement | null) => {
    hoja.current = el;
    if (typeof ref === 'function') ref(el); else if (ref) ref.current = el;
  };
  const mover = (dy: number, transicion: string) => {
    const el = hoja.current; if (!el) return;
    el.style.transition = transicion;
    el.style.transform = dy ? `translateY(${dy}px)` : '';
  };
  const barra = {
    onPointerDown: (e: React.PointerEvent) => {
      if (disableClose) return;
      arrastre.current = { y: e.clientY, t: Date.now() };
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (arrastre.current) mover(Math.max(0, e.clientY - arrastre.current.y), 'none');
    },
    onPointerUp: (e: React.PointerEvent) => soltar(e),
    onPointerCancel: (e: React.PointerEvent) => soltar(e),
  };
  function soltar(e: React.PointerEvent) {
    const a = arrastre.current; arrastre.current = null;
    if (!a) return;
    const dy = Math.max(0, e.clientY - a.y);
    const rapido = dy > 30 && dy / Math.max(1, Date.now() - a.t) > 0.5;
    if (dy > 110 || rapido) {
      // La animación de salida (hoja-baja) parte desde donde quedó el dedo, sin saltar arriba.
      hoja.current?.style.setProperty('--hoja-desde', `${dy}px`);
      // Cierra por el mismo botón que la X, así respeta onOpenChange (p. ej. "atrás" en una página de la hoja).
      cerrar.current?.click();
      requestAnimationFrame(() => {
        const el = hoja.current;
        if (el?.dataset.state === 'open') { el.style.removeProperty('--hoja-desde'); mover(0, 'transform 200ms ease-out'); }
      });
    } else {
      mover(0, 'transform 200ms ease-out');
    }
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={unirRef}
        onPointerDownOutside={(e) => {
          e.preventDefault();
          onPointerDownOutside?.(e);
        }}
        onFocusOutside={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest?.('[data-global-alert="true"]')) {
            e.preventDefault();
            return;
          }
          onFocusOutside?.(e);
        }}
        onInteractOutside={(e) => {
          e.preventDefault();
          onInteractOutside?.(e);
        }}
        onEscapeKeyDown={(e) => {
          e.preventDefault();
          onEscapeKeyDown?.(e);
        }}
        className={cn(
          "swal2-modal-anim data-[state=open]:animate-none data-[state=closed]:animate-none inset-0 m-auto h-fit z-50 grid w-[calc(100%-2rem)] sm:w-full max-w-lg gap-4 border border-[#2e2e2e] bg-[#1e1e1e] p-5 sm:p-6 shadow-2xl",
          "max-h-[90vh] flex flex-col",
          className,
          "max-md:!top-[var(--app-vv-offset-top,0px)] max-md:!bottom-[calc(100dvh-var(--app-vv-offset-top,0px)-var(--app-vv-height,100dvh))] max-md:!max-h-[calc(var(--app-vv-height,100dvh)-1.5rem)] max-md:!overflow-y-auto max-md:!overflow-x-hidden",
          "fixed rounded-2xl sm:rounded-2xl",
          // Teléfono: hoja que sube desde abajo, a todo lo ancho y con esquinas superiores redondeadas (estilo iOS).
          "hoja-movil max-md:!top-auto max-md:!w-full max-md:!max-w-none max-md:!rounded-b-none max-md:!rounded-t-[24px] max-md:!border-x-0 max-md:!border-b-0 max-md:!pt-6 max-md:!pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        )}
        {...props}
      >
        <div
          aria-hidden
          {...barra}
          className="md:hidden absolute top-0 inset-x-0 h-6 z-10 flex justify-center pt-2 touch-none cursor-grab"
        >
          <span className="h-[5px] w-10 rounded-full bg-[#A9B8D0]/70" />
        </div>
        {children}
        {/* En el teléfono no se muestra: se cierra con la barra (o tocando fuera / atrás). */}
        <DialogPrimitive.Close
          ref={cerrar}
          disabled={disableClose}
          className="max-md:!hidden absolute right-4 top-4 w-7 h-7 max-md:w-8 max-md:h-8 max-md:top-5 max-md:bg-[#EDF1F7] max-md:!text-[#5A6B85] rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[#313131] transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-40 disabled:pointer-events-none"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
})
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left flex-shrink-0",
      className
    )}
    {...props}
  />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex items-center justify-between gap-3 flex-shrink-0",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
