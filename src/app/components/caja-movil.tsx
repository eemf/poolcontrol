'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { fuenteTexto } from '@/components/movil/fuentes';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { useDatosCaja } from './cash-display';
import { metricasCaja } from '@/components/movil/barra-informacion';
import { IslaCompleta } from '@/components/movil/isla-completa';
import { usePreferenciaBarra } from '@/hooks/use-preferencia-barra';

/**
 * Barra de caja del teléfono (Isla con iconos), siempre arriba:
 * - Oculta (por defecto): solo una manija; tocarla o deslizarla hacia abajo baja la isla encima de la página.
 * - Fijada: siempre visible, en su propio espacio sobre el contenido (no lo tapa).
 * El alfiler de la isla la fija o la suelta; solo eso se guarda en el usuario. La flecha despliega el detalle.
 */
export function CajaMovil({ features }: { features?: { [key: string]: boolean } }) {
    const d = useDatosCaja();
    const p = usePreferenciaBarra();
    const [visible, setVisible] = useState(false);
    const pathname = usePathname();
    const inicioY = useRef<number | null>(null);
    useEffect(() => { setVisible(false); }, [pathname]);

    const tragamonedas = features?.tragamonedas !== false;
    const metricas = metricasCaja(d, tragamonedas);
    const fijar = async (valor: boolean) => {
        setVisible(false);
        try { await p.guardar(valor); }
        catch (e) { toast({ variant: 'destructive', title: 'No se pudo guardar', description: e instanceof Error ? e.message : 'Intente de nuevo.' }); }
    };

    const barra = d.cargando ? (
        <Skeleton className="h-[52px] w-full rounded-[24px] bg-[#14284B]/80" />
    ) : (
        <IslaCompleta datos={d} metricas={metricas} tragamonedas={tragamonedas} fijada={p.fijada} onFijar={() => fijar(!p.fijada)} />
    );

    // Deslizar: hacia abajo desde la manija la muestra; hacia arriba sobre la barra la oculta.
    const gesto = (alMover: (dy: number) => void) => ({
        onTouchStart: (e: React.TouchEvent) => { inicioY.current = e.touches[0].clientY; },
        onTouchMove: (e: React.TouchEvent) => {
            if (inicioY.current === null) return;
            const dy = e.touches[0].clientY - inicioY.current;
            if (Math.abs(dy) > 24) { alMover(dy); inicioY.current = null; }
        },
        onTouchEnd: () => { inicioY.current = null; },
    });

    if (p.cargando) return null;
    const raiz = cn(fuenteTexto.variable, 'md:hidden w-full text-[#14284B] antialiased');
    const fuente = { fontFamily: 'var(--font-texto)' };

    if (p.fijada) return (
        <div style={fuente} className={cn(raiz, 'px-2.5 pt-2 pb-1')}>{barra}</div>
    );

    return (
        <div style={fuente} className={raiz}>
            {!visible && (
                <button type="button" aria-label="Mostrar caja del turno" onClick={() => setVisible(true)} {...gesto((dy) => dy > 0 && setVisible(true))}
                    className="fixed top-0 left-1/2 -translate-x-1/2 z-40 h-5 w-28 flex items-start justify-center pt-1.5 group">
                    <span className="h-[5px] w-10 rounded-full bg-[#C9D3E1] group-active:bg-[#8A97AB] transition-colors" />
                </button>
            )}
            {visible && (
                <>
                    <div className="fixed inset-0 z-40 bg-[#14284B]/20 animate-in fade-in duration-200" onClick={() => setVisible(false)} />
                    <div className="fixed inset-x-0 top-0 z-50 px-2.5 pt-2 animate-in slide-in-from-top duration-300" {...gesto((dy) => dy < 0 && setVisible(false))}>
                        {barra}
                        <button type="button" aria-label="Ocultar caja" onClick={() => setVisible(false)} className="mx-auto mt-1.5 h-5 w-28 flex items-start justify-center pt-1">
                            <span className="h-[5px] w-10 rounded-full bg-[#C9D3E1]" />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
