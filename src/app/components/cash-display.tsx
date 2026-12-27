'use client'

import React, { useMemo } from 'react';
import { useFirebase, useDoc, useMemoFirebase, useCollection } from '@/firebase'
import { collection, doc, query, where } from 'firebase/firestore'
import type { Generales, ProductoVirtual, GeneralesTragamonedas } from '@/lib/tipos'
import { Coins, CreditCard, Banknote, Dices } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils';
import { useSucursal } from '@/hooks/use-sucursal';

/** Datos de caja y monedas de la sucursal activa (los usan la barra de escritorio y la del teléfono). */
export function useDatosCaja() {
    const { firestore } = useFirebase();
    const { sucursalId, isLoading: isLoadingSucursal } = useSucursal();

    const generalesRef = useMemoFirebase(() =>
        (firestore && sucursalId) ? doc(firestore, `sucursales/${sucursalId}/generales/actual`) : null
    , [firestore, sucursalId]);
    
    const monedaVirtualQuery = useMemoFirebase(() => {
        if (!firestore || !sucursalId) return null;
        return query(
          collection(firestore, `sucursales/${sucursalId}/productos_virtuales`),
          where("nombre", "==", "Monedas")
        );
    }, [firestore, sucursalId]);

    const generalesTragamonedasQuery = useMemoFirebase(() => {
        if (!firestore || !sucursalId) return null;
        return query(collection(firestore, `sucursales/${sucursalId}/generales_tragamonedas`));
    }, [firestore, sucursalId]);


    const { data: monedaVirtualData, isLoading: isLoadingMonedas } = useCollection<ProductoVirtual>(monedaVirtualQuery);
    const { data: estadoCaja, isLoading: cargandoContext } = useDoc<Generales>(generalesRef);
    const { data: generalesTragamonedas, isLoading: isLoadingGeneralesTragamonedas } = useCollection<GeneralesTragamonedas>(generalesTragamonedasQuery);

    const monedaVirtual = useMemo(() => (monedaVirtualData && monedaVirtualData.length > 0) ? monedaVirtualData[0] : null, [monedaVirtualData]);

    const { totalDeuda, totalBase, totalExtraccion } = useMemo(() => {
        if (!generalesTragamonedas) {
            return { totalDeuda: 0, totalBase: 0, totalExtraccion: 0 };
        }
        return generalesTragamonedas.reduce((acc, maquina) => {
            acc.totalDeuda += maquina.totalDeuda || 0;
            acc.totalBase += maquina.totalBase || 0;
            acc.totalExtraccion += maquina.totalExtraccion || 0;
            return acc;
        }, { totalDeuda: 0, totalBase: 0, totalExtraccion: 0 });
    }, [generalesTragamonedas]);


    const cargando = cargandoContext || isLoadingMonedas || isLoadingGeneralesTragamonedas || isLoadingSucursal;
    const {
        totalVentasMonedas = 0,
        efectivoAcumuladoMonedas = 0,
        monedasIniciales = 0,
        totalMonedasCredito = 0,
        acumuladoMonedasTarjeta = 0,
        acumuladoMonedasTraslado = 0,
    } = estadoCaja || {};
    const totalEfectivo = (estadoCaja?.efectivoInicial || 0) + (estadoCaja?.totalEfectivo || 0) + (estadoCaja?.totalMesas || 0);
    // Todo lo cobrado con tarjeta en el turno, monedas incluidas: el mismo total que muestra el cierre de caja.
    const totalTarjeta = (estadoCaja?.totalVentasTarjeta || 0) + (estadoCaja?.totalMonedasTarjeta || 0);
    return {
        cargando, monedas: monedaVirtual?.existencia ?? 0, totalDeuda, totalBase, totalExtraccion,
        totalVentasMonedas, efectivoAcumuladoMonedas, monedasIniciales, totalMonedasCredito,
        acumuladoMonedasTarjeta, acumuladoMonedasTraslado, totalEfectivo, totalTarjeta,
    };
}

/** Fichas de monedas y caja (barra de escritorio). */
export function CashDisplay({ features }: { features?: { [key: string]: boolean } }) {
    const c = { amber: 'text-amber-400', rose: 'text-rose-400', sky: 'text-sky-400', emerald: 'text-emerald-400', indigo: 'text-indigo-400', violet: 'text-violet-400', sep: 'text-slate-500' };
    const {
        cargando, monedas, totalDeuda, totalBase, totalExtraccion, totalVentasMonedas, efectivoAcumuladoMonedas,
        monedasIniciales, totalMonedasCredito, acumuladoMonedasTarjeta, acumuladoMonedasTraslado, totalEfectivo, totalTarjeta,
    } = useDatosCaja();

    if (cargando) {
        return (
            <div className="flex items-center gap-4">
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-6 w-28 rounded-full" />
            </div>
        )
    }

    const cardClasses = "flex-shrink-0 flex items-center gap-1.5 rounded-full bg-[#252526] border border-[#2e2e2e] px-2.5 py-1 text-slate-100 shadow-sm tabular-nums";

    // Solo mostrar datos de monedas si el módulo de tragamonedas está activo
    const showSlotMachineData = features?.tragamonedas !== false;

    return (
        <div 
          className="flex items-center justify-start md:justify-center gap-2 text-xs overflow-x-auto hide-scrollbar"
        >
            {showSlotMachineData && (
                <>
                    <div className={cn(cardClasses, "font-semibold")}>
                        <Dices className={cn("h-3.5 w-3.5", c.amber)} />
                        <div>
                            <span>{monedas}</span>
                            {totalDeuda > 0 && (
                                <span className={cn("ml-1", c.rose)}>
                                    {' '}+ {totalDeuda.toFixed(0)} Deuda
                                </span>
                            )}
                            {totalBase > 0 && (
                                <span className={cn("ml-1", c.sky)}>
                                    {' '}+ {totalBase.toFixed(0)} Base
                                </span>
                            )}
                            <span className={c.sep}> / </span>
                            <span>{monedasIniciales}</span>
                            {totalExtraccion > 0 && (
                                <span className={cn("ml-1", c.emerald)}>
                                    {' '}+ {totalExtraccion.toFixed(0)} Ext.
                                </span>
                            )}
                        </div>
                    </div>
                    <div className={cn(cardClasses)}>
                        <Coins className={cn("h-3.5 w-3.5", c.emerald)} />
                        <div>
                            <span className="font-bold">Q{totalVentasMonedas.toFixed(0)}</span> <span className={c.sep}>/</span> <span>Q{efectivoAcumuladoMonedas.toFixed(0)}</span>
                            {totalMonedasCredito > 0 && (
                                <span className={cn("ml-1", c.sky)}>+ Q{totalMonedasCredito.toFixed(0)} Créd</span>
                            )}
                            {acumuladoMonedasTarjeta > 0 && (
                                <span className={cn("ml-1", c.indigo)}>+ Q{acumuladoMonedasTarjeta.toFixed(0)} Tarj.</span>
                            )}
                            {acumuladoMonedasTraslado > 0 && (
                                <span className={cn("ml-1", c.violet)}>+ Q{acumuladoMonedasTraslado.toFixed(0)} Trasl.</span>
                            )}
                        </div>
                    </div>
                </>
            )}
             {totalEfectivo > 0 && (
                <div className={cn(cardClasses, "font-semibold")}>
                    <Banknote className={cn("h-3.5 w-3.5", c.emerald)} />
                    <span>Q{totalEfectivo.toFixed(2)}</span>
                </div>
             )}
             {totalTarjeta > 0 && (
                 <div className={cn(cardClasses, "font-semibold")}>
                    <CreditCard className={cn("h-3.5 w-3.5", c.indigo)} />
                    <span>Q{totalTarjeta.toFixed(2)}</span>
                </div>
            )}
        </div>
    );
}
