'use client'

import { useFirebase, useDoc, useMemoFirebase, useUser } from '@/firebase'
import { doc } from 'firebase/firestore'
import type { Sucursal } from '@/lib/tipos'
import { LogOut } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import QuickDispatchInput from './quick-dispatch-input'

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useSucursal } from '@/hooks/use-sucursal';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UserNav } from './user-nav';
import { BolaBillarIcon } from '@/components/comunes';
import { appVersion } from '@/lib/version';
import Link from 'next/link';
import { CashDisplay } from './cash-display';
import { CajaMovil } from './caja-movil';

export function Header() {
  const { firestore } = useFirebase();
  const { sucursalId, isLoading: isLoadingSucursal } = useSucursal();
  const { isAdmin } = useUser();
  const router = useRouter();
  const sucursalRef = useMemoFirebase(() => 
    (firestore && sucursalId) ? doc(firestore, 'sucursales', sucursalId) : null,
    [firestore, sucursalId]
  );
  const { data: sucursalData, isLoading: isLoadingSucursalData } = useDoc<Sucursal>(sucursalRef);

  const showQuickDispatch = !isLoadingSucursalData && sucursalData?.features?.ventasRapidas !== false;

  const handleExitImpersonation = () => {
    localStorage.removeItem('selectedSucursalId');
    router.push('/admin-success');
  };

  return (
    <header className="flex h-auto flex-col md:flex-row md:h-14 items-center justify-between md:gap-1 md:border-b md:bg-card/80 md:p-3 md:backdrop-blur-sm md:sticky top-0 z-40">
      
      {/* Desktop View */}
      <div className="hidden md:flex items-center justify-start gap-4">
        {/* Title */}
        <div className="flex items-center gap-3">
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/dashboard/configuraciones/acerca-de"
                  className="flex items-center justify-center transition-transform hover:scale-105 shrink-0"
                  aria-label={`Versión v${appVersion.version} (Build ${appVersion.build})`}
                >
                  <BolaBillarIcon className="h-10 w-10 shrink-0" />
                </Link>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                align="start"
                className="bg-[#252526] border border-[#383838] text-slate-100 text-xs font-body px-3 py-1.5 shadow-xl"
              >
                <p className="font-semibold">v{appVersion.version} (Build {appVersion.build})</p>
                <p className="text-[0.625rem] text-slate-400">Clic para ver historial de versiones</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-headline font-bold leading-none text-slate-100">Pool Control</h2>
            <p className="text-[0.6875rem] text-sky-400 font-medium mt-1 truncate max-w-[165px]">
              {sucursalData?.nombre || 'Cargando sucursal...'}
            </p>
          </div>
        </div>
        <div className="h-8 w-px bg-border" />
        
        {/* Cash Display */}
        <div className="flex items-center gap-4">
          {isLoadingSucursal || isLoadingSucursalData ? (
              <div className="flex items-center gap-4">
                  <Skeleton className="h-6 w-28 rounded-full" />
                  <Skeleton className="h-6 w-28 rounded-full" />
              </div>
          ) : sucursalId ? (
              <CashDisplay features={sucursalData?.features} />
          ) : null}
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2">
        {showQuickDispatch && <QuickDispatchInput />}

        <div className="flex items-center gap-2 ml-2">
            <UserNav />
            {isAdmin && sucursalId && (
                <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                    <Button 
                        onClick={handleExitImpersonation} 
                        variant="destructive" 
                        size="icon"
                        className="h-8 w-8 rounded-full p-0 flex-shrink-0 flex items-center justify-center aspect-square"
                    >
                        <LogOut className="h-4 w-4" />
                    </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                    <p>Salir al Panel Maestro</p>
                    </TooltipContent>
                </Tooltip>
                </TooltipProvider>
            )}
        </div>
      </div>

      {/* Vista móvil: siempre clara (estilo Dist. La Fe 2.0); la venta rápida y el menú están en la barra inferior */}
      {/* Teléfono: solo la franja de caja (sesión y Panel Maestro están en el menú Más). Se desplaza con el contenido. */}
      {sucursalId && !isLoadingSucursal && !isLoadingSucursalData && (
        <CajaMovil features={sucursalData?.features} />
      )}

    </header>
  )
}