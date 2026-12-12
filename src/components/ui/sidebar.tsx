'use client'

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { VariantProps, cva } from "class-variance-authority"
import { PanelLeft } from "lucide-react"

import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { fuenteTexto } from "@/components/movil/fuentes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const SIDEBAR_COOKIE_NAME = "sidebar_state"
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
const SIDEBAR_WIDTH = "16rem"
const SIDEBAR_WIDTH_MOBILE = "16rem"
const SIDEBAR_WIDTH_ICON = "3.5rem"
const SIDEBAR_KEYBOARD_SHORTCUT = "b"

type SidebarContext = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
  isLocked: boolean
  setIsLocked: (locked: boolean) => void
}

const SidebarContext = React.createContext<SidebarContext | null>(null)

function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }

  return context
}

const SidebarProvider = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    defaultOpen?: boolean
    open?: boolean
    onOpenChange?: (open: boolean) => void
  }
>(
  (
    {
      defaultOpen = false,
      open: openProp,
      onOpenChange: setOpenProp,
      className,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const isMobile = useIsMobile()
    const [openMobile, setOpenMobile] = React.useState(false)
    const [isLocked, setIsLocked] = React.useState(false)

    const [_open, _setOpen] = React.useState(defaultOpen)
    const open = openProp ?? _open
    const setOpen = React.useCallback(
      (value: boolean | ((value: boolean) => boolean)) => {
        const openState = typeof value === "function" ? value(open) : value
        if (isLocked && !openState) return
        if (setOpenProp) {
          setOpenProp(openState)
        } else {
          _setOpen(openState)
        }
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`
      },
      [setOpenProp, open, isLocked]
    )

    const toggleSidebar = React.useCallback(() => {
      return isMobile
        ? setOpenMobile((open) => !open)
        : setOpen((open) => !open)
    }, [isMobile, setOpen, setOpenMobile])

    React.useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (
          event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
          (event.metaKey || event.ctrlKey)
        ) {
          event.preventDefault()
          toggleSidebar()
        }
      }

      window.addEventListener("keydown", handleKeyDown)
      return () => window.removeEventListener("keydown", handleKeyDown)
    }, [toggleSidebar])

    const state = open ? "expanded" : "collapsed"

    const contextValue = React.useMemo<SidebarContext>(
      () => ({
        state,
        open,
        setOpen,
        isMobile,
        openMobile,
        setOpenMobile,
        toggleSidebar,
        isLocked,
        setIsLocked,
      }),
      [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar, isLocked]
    )

    return (
      <SidebarContext.Provider value={contextValue}>
        <TooltipProvider delayDuration={0}>
          <div
            style={
              {
                "--sidebar-width": SIDEBAR_WIDTH,
                "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
                ...style,
              } as React.CSSProperties
            }
            ref={ref}
            className={cn("group", className)}
            data-state={state}
            {...props}
          >
            {children}
          </div>
        </TooltipProvider>
      </SidebarContext.Provider>
    )
  }
)
SidebarProvider.displayName = "SidebarProvider"

const Sidebar = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    side?: "left" | "right"
    variant?: "sidebar" | "floating" | "inset"
    collapsible?: "offcanvas" | "icon" | "none"
  }
>(
  (
    {
      side = "left",
      variant = "sidebar",
      collapsible = "icon",
      className,
      children,
      ...props
    },
    ref
  ) => {
    const { isMobile, state, setOpen, openMobile, setOpenMobile, isLocked } = useSidebar()
    const containerRef = React.useRef<HTMLDivElement | null>(null)

    React.useEffect(() => {
      if (!isLocked && containerRef.current && !isMobile) {
        const isHovering = containerRef.current.matches(':hover')
        if (!isHovering) {
          setOpen(false)
        }
      }
    }, [isLocked, isMobile, setOpen])

    React.useEffect(() => {
      if (isMobile) return
      const handleClickOutside = (event: MouseEvent) => {
        if (!isLocked && containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setOpen(false)
        }
      }
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [isMobile, isLocked, setOpen])

    if (collapsible === "none") {
      return (
        <div
          className={cn(
            "flex h-full w-[--sidebar-width] flex-col bg-sidebar text-sidebar-foreground",
            className
          )}
          ref={ref}
          {...props}
        >
          {children}
        </div>
      )
    }

    if (isMobile) {
      return (
        <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
          <SheetContent
            data-sidebar="sidebar"
            data-mobile="true"
            className={cn(fuenteTexto.variable, "menu-movil-claro w-[var(--sidebar-width-mobile)] p-0 border-[#DCE3EE]")}
            style={
              {
                "--sidebar-width-mobile": SIDEBAR_WIDTH_MOBILE,
              } as React.CSSProperties
            }
            side={side}
          >
            <SheetTitle className="sr-only">Navegación</SheetTitle>
            <SheetDescription className="sr-only">
              Menú de navegación principal del sistema
            </SheetDescription>
            <div className="flex h-full w-full flex-col">{children}</div>
          </SheetContent>
        </Sheet>
      )
    }

    return (
      <div
        className="relative hidden md:block shrink-0 h-full w-[var(--sidebar-width-icon)] z-30 overflow-visible"
        data-sidebar-rail="true"
      >
          <div
            ref={(node) => {
              containerRef.current = node
              if (typeof ref === "function") {
                ref(node)
              } else if (ref) {
                ref.current = node
              }
            }}
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => {
              if (isLocked) return
              setOpen(false)
            }}
            className={cn(
              "absolute top-0 bottom-0 left-0 h-full flex flex-col bg-card text-sidebar-foreground transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] overflow-x-hidden border-r",
              "w-[var(--sidebar-width)] shadow-2xl z-50",
              "group-data-[state=collapsed]:w-[var(--sidebar-width-icon)] group-data-[state=collapsed]:shadow-none group-data-[state=collapsed]:z-30",
              className
            )}
            data-collapsible={state === "collapsed" ? collapsible : ""}
            data-variant={variant}
            data-side={side}
            {...props}
          >
            <div data-sidebar="sidebar" className="flex h-full w-full flex-col">
              {children}
            </div>
          </div>
        </div>
        )
  }
        )
        Sidebar.displayName = "Sidebar"

        const SidebarTrigger = React.forwardRef<
          React.ElementRef<typeof Button>,
        React.ComponentProps<typeof Button>
>(({className, onClick, children, ...props }, ref) => {
  const {toggleSidebar} = useSidebar()

          return (
          <Button
            ref={ref}
            data-sidebar="trigger"
            variant="ghost"
            size="icon"
            className={cn(className)}
            onClick={(event) => {
              onClick?.(event)
              toggleSidebar()
            }}
            {...props}
          >
            {children ?? <PanelLeft />}
            <span className="sr-only">Toggle Sidebar</span>
          </Button>
          )
})
          SidebarTrigger.displayName = "SidebarTrigger"

          const SidebarHeader = React.forwardRef<
            HTMLDivElement,
          React.ComponentProps<"div">
>(({className, ...props }, ref) => {
  return (
          <div
            ref={ref}
            data-sidebar="header"
            className={cn("flex flex-col gap-2", className)}
            {...props}
          />
          )
})
          SidebarHeader.displayName = "SidebarHeader"

          const SidebarContent = React.forwardRef<
            HTMLDivElement,
          React.ComponentProps<"div">
>(({className, ...props }, ref) => {
  return (
          <div
            ref={ref}
            data-sidebar="content"
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden group-data-[state=collapsed]:overflow-hidden p-2 custom-scrollbar",
              className
            )}
            {...props}
          />
          )
})
          SidebarContent.displayName = "SidebarContent"

          const SidebarMenu = React.forwardRef<
            HTMLUListElement,
          React.ComponentProps<"ul">
>(({className, ...props }, ref) => (
          <ul
            ref={ref}
            data-sidebar="menu"
            className={cn("flex w-full min-w-0 flex-col gap-1", className)}
            {...props}
          />
          ))
          SidebarMenu.displayName = "SidebarMenu"

          const SidebarMenuItem = React.forwardRef<
            HTMLLIElement,
          React.ComponentProps<"li">
>(({className, ...props }, ref) => (
          <li
            ref={ref}
            data-sidebar="menu-item"
            className={cn("group/menu-item relative", className)}
            {...props}
          />
          ))
          SidebarMenuItem.displayName = "SidebarMenuItem"

          const SidebarInset = React.forwardRef<
            HTMLDivElement,
          React.ComponentProps<"main">
>(({className, ...props }, ref) => {
  return (
          <main
            ref={ref}
            className={cn(
              "relative flex min-h-svh flex-1 flex-col bg-background",
              className
            )}
            {...props}
          />
          )
})
          SidebarInset.displayName = "SidebarInset"

          export {
            Sidebar,
            SidebarContent,
            SidebarHeader,
            SidebarMenu,
            SidebarMenuItem,
            SidebarProvider,
            SidebarTrigger,
            SidebarInset,
            useSidebar,
}
