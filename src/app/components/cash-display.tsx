'use client'

import { useMemo, useState } from 'react';
import { useFirebase, useDoc, useMemoFirebase, useCollection } from '@/firebase'
import { collection, doc, query, where } from 'firebase/firestore'
import type { Generales, ProductoVirtual, GeneralesTragamonedas } from '@/lib/tipos'
import { Coins, CreditCard, Banknote, Dices, ChevronDown } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils';
import { useSucursal } from '@/hooks/use-sucursal';

/** Datos de caja y monedas de la sucursal activa (los usan la barra de escritorio y la del teléfono). */
function useDatosCaja() {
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
    // Solo consumos y tiempos (las monedas por tarjeta van en su propia ficha)
    const totalVentasTarjeta = estadoCaja?.totalVentasTarjeta || 0;
    return {
        cargando, monedas: monedaVirtual?.existencia ?? 0, totalDeuda, totalBase, totalExtraccion,
        totalVentasMonedas, efectivoAcumuladoMonedas, monedasIniciales, totalMonedasCredito,
        acumuladoMonedasTarjeta, acumuladoMonedasTraslado, totalEfectivo, totalVentasTarjeta,
    };
}

/** Fichas de monedas y caja (barra de escritorio). */
export function CashDisplay({ features }: { features?: { [key: string]: boolean } }) {
    const c = { amber: 'text-amber-400', rose: 'text-rose-400', sky: 'text-sky-400', emerald: 'text-emerald-400', indigo: 'text-indigo-400', violet: 'text-violet-400', sep: 'text-slate-500' };
    const {
        cargando, monedas, totalDeuda, totalBase, totalExtraccion, totalVentasMonedas, efectivoAcumuladoMonedas,
        monedasIniciales, totalMonedasCredito, acumuladoMonedasTarjeta, acumuladoMonedasTraslado, totalEfectivo, totalVentasTarjeta,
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
             {totalVentasTarjeta > 0 && (
                 <div className={cn(cardClasses, "font-semibold")}>
                    <CreditCard className={cn("h-3.5 w-3.5", c.indigo)} />
                    <span>Q{totalVentasTarjeta.toFixed(2)}</span>
                </div>
            )}
        </div>
    );
}

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const qCorto = (n: number) => `Q${n.toLocaleString('es-GT', { maximumFractionDigits: 0 })}`;

/**
 * Caja en el teléfono: una franja de una línea con las cifras principales siempre visibles
 * (montos sin decimales). Al tocarla se despliegan los montos exactos y los extras de monedas.
 */
export function CajaMovil({ features }: { features?: { [key: string]: boolean } }) {
    const d = useDatosCaja();
    const [abierta, setAbierta] = useState(false);
    if (d.cargando) return <Skeleton className="h-[52px] w-full rounded-[16px] bg-white" />;

    const tragamonedas = features?.tragamonedas !== false;
    const principales: [string, string][] = [['Efectivo', qCorto(d.totalEfectivo)], ['Tarjeta', qCorto(d.totalVentasTarjeta)]];
    if (tragamonedas) principales.push(['Monedas', `${d.monedas}/${d.monedasIniciales}`], ['V. monedas', qCorto(d.totalVentasMonedas)]);

    const detalle: [string, string][] = [['Efectivo en caja', q(d.totalEfectivo)], ['Ventas con tarjeta', q(d.totalVentasTarjeta)]];
    if (tragamonedas) {
        detalle.push(['Monedas actuales / iniciales', `${d.monedas} / ${d.monedasIniciales}`], ['Venta de monedas', q(d.totalVentasMonedas)], ['Efectivo de monedas', q(d.efectivoAcumuladoMonedas)]);
        if (d.totalDeuda > 0) detalle.push(['Monedas en deuda', d.totalDeuda.toFixed(0)]);
        if (d.totalBase > 0) detalle.push(['Monedas de base', d.totalBase.toFixed(0)]);
        if (d.totalExtraccion > 0) detalle.push(['Monedas extraídas', d.totalExtraccion.toFixed(0)]);
        if (d.totalMonedasCredito > 0) detalle.push(['Monedas a crédito', q(d.totalMonedasCredito)]);
        if (d.acumuladoMonedasTarjeta > 0) detalle.push(['Monedas con tarjeta', q(d.acumuladoMonedasTarjeta)]);
        if (d.acumuladoMonedasTraslado > 0) detalle.push(['Monedas trasladadas', q(d.acumuladoMonedasTraslado)]);
    }

    return (
        <section className="rounded-[16px] bg-white border border-[#DCE3EE] overflow-hidden">
            <button onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} aria-label="Caja del turno" className="w-full flex items-stretch text-left active:bg-[#F4F7FB]">
                <span className="flex-1 grid divide-x divide-[#E6EBF2] py-2" style={{ gridTemplateColumns: `repeat(${principales.length}, minmax(0, 1fr))` }}>
                    {principales.map(([k, v]) => (
                        <span key={k} className="px-2.5 min-w-0 leading-tight">
                            <span className="block text-[11px] text-[#5A6B85] truncate">{k}</span>
                            <span className="block text-[14.5px] font-extrabold tracking-[-0.02em] tabular-nums truncate">{v}</span>
                        </span>
                    ))}
                </span>
                <ChevronDown className={cn('h-4 w-4 self-center mr-2 text-[#A9B8D0] shrink-0 transition-transform', abierta && 'rotate-180')} />
            </button>
            {abierta && (
                <dl className="border-t border-[#DCE3EE] divide-y divide-[#E6EBF2] bg-[#F7F9FC]">
                    {detalle.map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between gap-3 px-3.5 py-2 text-[13px]">
                            <dt className="text-[#5A6B85]">{k}</dt>
                            <dd className="font-bold tabular-nums">{v}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </section>
    );
}
