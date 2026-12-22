'use client'

import { useState, useEffect } from "react"
import { getAuth, signOut } from "firebase/auth"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogOut, Moon, Sun, Monitor } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { olvidarSesion } from "@/firebase/provider"
import { useUser } from "@/firebase"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

export function UserNav() {
  const { user, isUserLoading, profile } = useUser()
  const router = useRouter()
  const auth = getAuth()
  const [isMounted, setIsMounted] = useState(false)
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleLogout = async () => {
    if (typeof window !== 'undefined') {
      olvidarSesion()
    }
    await signOut(auth)
    router.push('/login')
  }

  if (!isMounted || isUserLoading) {
    return <Skeleton className="h-9 w-9 rounded-full" />
  }

  if (!user) {
    return null;
  }

  const getInitials = (name?: string | null, email?: string | null) => {
    if (name) {
      const nameParts = name.split(' ');
      if (nameParts.length > 1 && nameParts[0] && nameParts[1]) {
          return nameParts[0][0] + nameParts[1][0];
      }
      return name.substring(0, 2).toUpperCase();
    }
    if (email) {
      return email.substring(0, 2).toUpperCase();
    }
    return 'U';
  }

  const displayName = profile?.nombre || user.displayName || user.email;
  const displayEmail = profile?.email || user.email;

  const nombre = profile?.nombre || user.displayName || '';
  const temas = [{ id: 'light', n: 'Claro', I: Sun }, { id: 'dark', n: 'Oscuro', I: Moon }, { id: 'system', n: 'Sistema', I: Monitor }] as const;

  // Tarjeta de perfil: arriba avatar grande, nombre, correo y rol; abajo el tema en tres cuadros y cerrar sesión.
  return (
    <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0 hover:bg-primary/5 transition-colors shrink-0">
                <Avatar className="h-9 w-9 border border-primary/20 shadow-sm mx-auto">
                    <AvatarFallback className="bg-primary text-primary-foreground text-[0.625rem] font-black">
                    {getInitials(displayName, displayEmail)}
                    </AvatarFallback>
                </Avatar>
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="mt-2 w-72 overflow-hidden rounded-[22px] border border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] font-body" align="end" forceMount>
            <DropdownMenuLabel className="flex flex-col items-center gap-2 bg-[#252526] px-5 pb-5 pt-6 text-center font-normal">
                <span style={{ color: '#fff' }} className="grid h-16 w-16 place-items-center rounded-full bg-sky-600 text-[20px] font-bold">{getInitials(displayName, displayEmail)}</span>
                <span className="min-w-0 max-w-full leading-tight">
                    <span className="block truncate text-[15px] font-bold text-slate-50">{nombre || 'Sin nombre'}</span>
                    <span className="block truncate text-[12.5px] text-slate-400">{displayEmail}</span>
                </span>
                {profile?.rol && <span className="inline-flex h-6 items-center rounded-full bg-sky-500/10 px-2.5 text-[11.5px] font-semibold text-sky-300">{profile.rol}</span>}
            </DropdownMenuLabel>
            <div className="p-4">
                <p className="mb-2 text-[12.5px] font-medium text-slate-400">Apariencia</p>
                <DropdownMenuGroup className="grid grid-cols-3 gap-2">
                    {temas.map(({ id, n, I }) => (
                        <DropdownMenuItem key={id} onSelect={(e) => { e.preventDefault(); setTheme(id) }}
                            className={cn('flex h-16 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl text-[12.5px] font-semibold', theme === id ? 'bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/50 focus:bg-sky-500/15 focus:text-sky-300' : 'bg-[#252526] text-slate-300 focus:bg-[#313131] focus:text-slate-100')}>
                            <I className="h-5 w-5" />{n}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuGroup>
                <div className="mt-3 border-t border-[#2e2e2e] pt-2">
                    <DropdownMenuItem onSelect={handleLogout} className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold text-rose-400 focus:bg-rose-500/10 focus:text-rose-400">
                        <LogOut className="h-4 w-4" />Cerrar sesión
                    </DropdownMenuItem>
                </div>
            </div>
        </DropdownMenuContent>
    </DropdownMenu>
  )
}
