'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutGrid, Building, Users, CalendarClock } from "lucide-react"
import { cn } from "@/lib/utils"

export const adminNavItems = [
  { href: '/admin-success', label: 'Dashboard', icon: LayoutGrid },
  { href: '/admin-success/sucursales', label: 'Sucursales', icon: Building },
  { href: '/admin-success/usuarios', label: 'Usuarios', icon: Users },
  { href: '/admin-success/suscripciones', label: 'Suscripciones', icon: CalendarClock },
];

const ITEM = "h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-[13.5px] font-semibold whitespace-nowrap transition-colors"
const estilo = (activo: boolean) => cn(ITEM, activo ? "bg-sky-600 text-white" : "text-slate-300 hover:bg-[#252526] hover:text-slate-100")

/** Menú horizontal del panel maestro en escritorio, dentro de la barra superior. */
export default function AdminDashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Panel maestro" className="flex items-center gap-1 min-w-0 overflow-x-auto hide-scrollbar">
      {adminNavItems.map((item) => (
        <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className={estilo(pathname === item.href)}>
          <item.icon className="h-4 w-4 shrink-0" />{item.label}
        </Link>
      ))}
    </nav>
  )
}
