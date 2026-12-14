'use client'

import { PantallaCarga } from '@/components/movil/esqueleto';
import {
  Sidebar,
  SidebarProvider,
} from "@/components/ui/sidebar"
import AdminDashboardNav from "@/app/components/admin-dashboard-nav"
import { useUser } from '@/firebase'
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Loader2 } from 'lucide-react'
import { AdminHeader } from "@/app/components/admin-header"
import { BarraMaestroMovil } from "./_components/movil/comun-maestro"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isUserLoading, isAdmin } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (!isUserLoading) {
        if (user) {
            if (!isAdmin) {
                router.push('/dashboard');
            }
        } else {
             router.push('/login');
        }
    }
  }, [user, isUserLoading, isAdmin, router]);


  if (isUserLoading || !user || !isAdmin) {
    return (
      <PantallaCarga />
    )
  }

  return (
    <SidebarProvider>
      {/* En el teléfono el encabezado se cambia por la barra inferior */}
      <div className="hidden md:block"><AdminHeader /></div>
      <div className="flex h-[100dvh] md:h-[calc(100vh-3.5rem)]">
        <Sidebar>
          <AdminDashboardNav />
        </Sidebar>
        <main 
          className="flex-1 overflow-y-auto p-4 pb-28 sm:p-6 sm:pb-28 md:pb-6"
        >
          {children}
        </main>
      </div>
      <BarraMaestroMovil />
    </SidebarProvider>
  )
}
