'use client'

import { useEffect, useMemo, useState } from 'react';
import { useFirebase, useDoc, useMemoFirebase, useCollection, useUser } from '@/firebase'
import { collection, doc } from 'firebase/firestore'
import type { ProductoVirtual, GeneralesTragamonedas, Sucursal, Mesa, Tarifa, Producto, Cliente } from '@/lib/tipos'
import { LogOut, Mic } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import QuickDispatchInput from './quick-dispatch-input'
import VoiceAssistantDialog from './voice-assistant-dialog'
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useSucursal } from '@/hooks/use-sucursal';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UserNav } from './user-nav';
import { BolaBillarIcon } from '@/components/comunes';
import { appVersion } from '@/lib/version';
import Link from 'next/link';
import { CashDisplay, CajaMovil } from './cash-display';
import { fuenteTexto } from '@/components/movil/fuentes';

export function Header() {
  const { firestore } = useFirebase();
  const { sucursalId, isLoading: isLoadingSucursal } = useSucursal();
  const { isAdmin } = useUser();
  const router = useRouter();
  const [voiceDialogOpen, setVoiceDialogOpen] = useState(false);
  // El menú Más del teléfono abre el asistente con este evento.
  useEffect(() => {
    const abrir = () => setVoiceDialogOpen(true);
    window.addEventListener('abrir-asistente-voz', abrir);
    return () => window.removeEventListener('abrir-asistente-voz', abrir);
  }, []);

  const sucursalRef = useMemoFirebase(() => 
    (firestore && sucursalId) ? doc(firestore, 'sucursales', sucursalId) : null,
    [firestore, sucursalId]
  );
  const { data: sucursalData, isLoading: isLoadingSucursalData } = useDoc<Sucursal>(sucursalRef);

  const mesasQuery = useMemoFirebase(() => 
    (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/mesas_de_billar`) : null,
    [firestore, sucursalId]
  );
  const { data: mesasData } = useCollection<Mesa>(mesasQuery);

  const productosQuery = useMemoFirebase(() => 
    (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/productos`) : null,
    [firestore, sucursalId]
  );
  const { data: productosData } = useCollection<Producto>(productosQuery);

  const productosVirtualesQuery = useMemoFirebase(() => 
    (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/productos_virtuales`) : null,
    [firestore, sucursalId]
  );
  const { data: productosVirtualesData } = useCollection<ProductoVirtual>(productosVirtualesQuery);

  const todosLosProductos = useMemo(() => {
    const fisicos = productosData || [];
    const virtuales = (productosVirtualesData || []).map(pv => ({ ...pv, esVirtual: true }));
    return [...fisicos, ...virtuales];
  }, [productosData, productosVirtualesData]);

  const tarifasQuery = useMemoFirebase(() => 
    (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/tarifas`) : null,
    [firestore, sucursalId]
  );
  const { data: tarifasData } = useCollection<Tarifa>(tarifasQuery);

  const clientesQuery = useMemoFirebase(() => 
    (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/clientes`) : null,
    [firestore, sucursalId]
  );
  const { data: clientesData } = useCollection<Cliente>(clientesQuery);

  const maquinasQuery = useMemoFirebase(() => 
    (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/generales_tragamonedas`) : null,
    [firestore, sucursalId]
  );
  const { data: maquinasData } = useCollection<GeneralesTragamonedas>(maquinasQuery);
  
  const showQuickDispatch = !isLoadingSucursalData && sucursalData?.features?.ventasRapidas !== false;

  const handleExitImpersonation = () => {
    localStorage.removeItem('selectedSucursalId');
    router.push('/admin-success');
  };

  return (
    <header className="flex h-auto flex-col md:flex-row md:h-14 items-center justify-between gap-1 md:border-b max-md:bg-[#F4F7FB] md:bg-card/80 md:p-3 md:backdrop-blur-sm md:sticky top-0 z-40">
      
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

        {sucursalId && sucursalData?.features?.asistenteVoz !== false && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setVoiceDialogOpen(true)}
                  className="h-8 w-8 rounded-full border-blue-500/30 hover:border-blue-400 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 shrink-0 aspect-square shadow-sm cursor-pointer"
                >
                  <Mic className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Asistente de Voz Inteligente</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        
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
      {/* Teléfono: solo la franja de caja (voz, sesión y Panel Maestro están en el menú Más). Se desplaza con el contenido. */}
      {sucursalId && !isLoadingSucursal && !isLoadingSucursalData && (
        <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, "w-full md:hidden text-[#14284B] px-4 pt-3")}>
          <CajaMovil features={sucursalData?.features} />
        </div>
      )}

      {/* Diálogo del Asistente de Voz */}
      <VoiceAssistantDialog
        open={voiceDialogOpen}
        onOpenChange={setVoiceDialogOpen}
        mesas={mesasData || []}
        productos={todosLosProductos}
        tarifas={tarifasData || []}
        clientes={clientesData?.map(c => c.nombre) || []}
        maquinas={maquinasData || []}
      />
    </header>
  )
}