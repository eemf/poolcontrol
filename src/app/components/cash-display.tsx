'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFirebase, useDoc, useMemoFirebase, useCollection } from '@/firebase'
import { collection, doc, query, where } from 'firebase/firestore'
import type { Generales, ProductoVirtual, GeneralesTragamonedas } from '@/lib/tipos'
import { Coins, CreditCard, Banknote, Dices, ChevronDown } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { fuenteTexto } from '@/components/movil/fuentes'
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

const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const entero = (n: number) => Math.round(n || 0).toLocaleString('es-GT');

/** Curva suave estilo iOS para el morph de la Isla Dinámica. */
const EASE_ISLA = 'ease-[cubic-bezier(0.32,0.72,0,1)]';

/**
 * Caja en el teléfono (Isla Dinámica · Variante 1B): oculta por defecto (solo una manija arriba, sin ocupar espacio).
 * Al tocar o deslizar la manija baja la cápsula con micro-etiquetas encima de la página; al tocarla se despliega de
 * forma fluida el detalle complementario sin datos duplicados.
 */
export function CajaMovil({ features }: { features?: { [key: string]: boolean } }) {
    const [visible, setVisible] = useState(false);
    const [abierta, setAbierta] = useState(false);
    const pathname = usePathname();
    const inicioY = useRef<number | null>(null);
    useEffect(() => { setVisible(false); setAbierta(false); }, [pathname]);
    const ocultar = () => { setVisible(false); setAbierta(false); };

    // Deslizar: hacia abajo desde la manija la muestra; hacia arriba sobre la isla la oculta.
    const gesto = (alMover: (dy: number) => void) => ({
        onTouchStart: (e: React.TouchEvent) => { inicioY.current = e.touches[0].clientY; },
        onTouchMove: (e: React.TouchEvent) => {
            if (inicioY.current === null) return;
            const dy = e.touches[0].clientY - inicioY.current;
            if (Math.abs(dy) > 24) { alMover(dy); inicioY.current = null; }
        },
        onTouchEnd: () => { inicioY.current = null; },
    });

    return (
        <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, 'md:hidden text-[#14284B] antialiased')}>
            {/* Oculta: solo una manija en el borde superior (no ocupa espacio). Tocarla o deslizarla hacia abajo muestra la caja. */}
            {!visible && (
                <button type="button" aria-label="Mostrar caja del turno" onClick={() => setVisible(true)} {...gesto((dy) => dy > 0 && setVisible(true))}
                    className="fixed top-0 left-1/2 -translate-x-1/2 z-40 h-5 w-28 flex items-start justify-center pt-1.5 group">
                    <span className="h-[5px] w-10 rounded-full bg-[#C9D3E1] group-active:bg-[#8A97AB] transition-colors" />
                </button>
            )}
            {visible && (
                <>
                    <div className="fixed inset-0 z-40 bg-[#14284B]/20 animate-in fade-in duration-200" onClick={ocultar} />
                    <div className="fixed inset-x-0 top-0 z-50 px-2.5 pt-2 animate-in slide-in-from-top duration-300" {...gesto((dy) => dy < 0 && ocultar())}>
                        <Franja features={features} abierta={abierta} setAbierta={setAbierta} />
                        <button type="button" aria-label="Ocultar caja" onClick={ocultar} className="mx-auto mt-1.5 h-5 w-28 flex items-start justify-center pt-1">
                            <span className="h-[5px] w-10 rounded-full bg-[#C9D3E1]" />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

function Franja({ features, abierta, setAbierta }: {
    features?: { [key: string]: boolean };
    abierta: boolean;
    setAbierta: React.Dispatch<React.SetStateAction<boolean>>;
}) {
    const d = useDatosCaja();
    if (d.cargando) {
        return (
            <div className="flex justify-center">
                <Skeleton className="h-[52px] w-full max-w-[376px] rounded-[24px] bg-[#14284B]/80" />
            </div>
        );
    }

    const tragamonedas = features?.tragamonedas !== false;
    const hayTarjeta = d.totalVentasTarjeta > 0;

    // Datos principales en la isla compacta (con decimales exactos; Tarjeta solo si > 0).
    // En monedas: existencia actual y efectivo de ventas de monedas del período (totalVentasMonedas).
    const metricas: { etiqueta: string; valor: string; clase?: string; compacto?: boolean }[] = [
        { etiqueta: 'Efectivo', valor: q(d.totalEfectivo) },
    ];
    if (hayTarjeta) {
        metricas.push({ etiqueta: 'Tarjeta', valor: q(d.totalVentasTarjeta), clase: 'text-[#2DD4BF]' });
    }
    if (tragamonedas) {
        metricas.push(
            { etiqueta: 'Monedas', valor: entero(d.monedas), compacto: true },
            { etiqueta: 'V. monedas', valor: q(d.totalVentasMonedas) },
        );
    }
    const cuatro = metricas.length >= 4;

    // Datos complementarios al extender (cero duplicados respecto a la isla superior).
    const unidades: { etiqueta: string; valor: string; chipClase: string }[] = [];
    const montos: { etiqueta: string; valor: string; clase?: string }[] = [];
    if (tragamonedas) {
        if (d.monedasIniciales > 0) unidades.push({ etiqueta: 'Iniciales', valor: entero(d.monedasIniciales), chipClase: 'bg-white/10 text-white' });
        if (d.totalDeuda > 0) unidades.push({ etiqueta: 'Deuda', valor: entero(d.totalDeuda), chipClase: 'bg-[#FF6B5E]/15 text-[#FF8A80]' });
        if (d.totalBase > 0) unidades.push({ etiqueta: 'Base', valor: entero(d.totalBase), chipClase: 'bg-[#2DD4BF]/15 text-[#2DD4BF]' });
        if (d.totalExtraccion > 0) unidades.push({ etiqueta: 'Extraídas', valor: entero(d.totalExtraccion), chipClase: 'bg-[#4ADE80]/15 text-[#4ADE80]' });

        if (d.efectivoAcumuladoMonedas > 0) montos.push({ etiqueta: 'Acumulado monedas', valor: q(d.efectivoAcumuladoMonedas) });
        if (d.totalMonedasCredito > 0) montos.push({ etiqueta: 'Monedas a crédito', valor: q(d.totalMonedasCredito), clase: 'text-[#F5B94A]' });
        if (d.acumuladoMonedasTarjeta > 0) montos.push({ etiqueta: 'Monedas con tarjeta', valor: q(d.acumuladoMonedasTarjeta), clase: 'text-[#2DD4BF]' });
        if (d.acumuladoMonedasTraslado > 0) montos.push({ etiqueta: 'Monedas trasladadas', valor: q(d.acumuladoMonedasTraslado), clase: 'text-[#C4B5FD]' });
    }
    const hayDetalle = unidades.length > 0 || montos.length > 0;

    return (
        <div className="flex justify-center">
            <section
                style={{ background: 'linear-gradient(135deg, #14284B 0%, #1C3764 70%, #105560 100%)' }}
                className={cn(
                    'text-white shadow-[0_12px_30px_rgba(14,32,64,0.30)] ring-1 ring-white/15 overflow-hidden transition-[max-width,border-radius] duration-300',
                    EASE_ISLA,
                    abierta ? 'w-full max-w-full rounded-[26px]' : 'w-full max-w-[376px] rounded-[24px]',
                )}
            >
                <button
                    type="button"
                    disabled={!hayDetalle}
                    onClick={hayDetalle ? () => setAbierta((v) => !v) : undefined}
                    aria-expanded={hayDetalle ? abierta : undefined}
                    aria-label="Caja del turno"
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left active:opacity-90"
                >
                    <span className={cn('flex-1 min-w-0 flex items-center overflow-x-auto hide-scrollbar', cuatro ? 'gap-2.5' : 'gap-4')}>
                        {metricas.map((m) => (
                            <span key={m.etiqueta} className={cn('leading-tight min-w-0', m.compacto ? 'shrink-0' : 'flex-1')}>
                                <span className="block text-[10px] font-medium text-white/60 whitespace-nowrap">{m.etiqueta}</span>
                                <span className={cn('block mt-0.5 font-extrabold tabular-nums tracking-[-0.02em] whitespace-nowrap', cuatro ? 'text-[13px]' : 'text-[15px]', m.clase)}>
                                    {m.valor}
                                </span>
                            </span>
                        ))}
                    </span>
                    {hayDetalle && (
                        <span className="h-7 w-7 shrink-0 rounded-full bg-white/10 text-[#2DD4BF] grid place-items-center">
                            <ChevronDown className={cn('h-4 w-4 transition-transform duration-300', EASE_ISLA, abierta && 'rotate-180')} strokeWidth={2.4} />
                        </span>
                    )}
                </button>

                {hayDetalle && (
                    <div
                        aria-hidden={!abierta}
                        className={cn(
                            'grid transition-[grid-template-rows,opacity] duration-300',
                            EASE_ISLA,
                            abierta ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none',
                        )}
                    >
                        <div className="overflow-hidden min-h-0">
                            <div className={cn('px-3.5 pb-3.5 pt-2.5 border-t border-white/10 space-y-2.5 transition-transform duration-300', EASE_ISLA, abierta ? 'translate-y-0' : '-translate-y-1.5')}>
                                {unidades.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {unidades.map((u) => (
                                            <span key={u.etiqueta} className={cn('px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums', u.chipClase)}>
                                                {u.etiqueta} <b>{u.valor}</b>
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {montos.length > 0 && (
                                    <dl className="divide-y divide-white/10">
                                        {montos.map((m) => (
                                            <div key={m.etiqueta} className="flex items-baseline justify-between gap-3 py-2 text-[13.5px] first:pt-0 last:pb-0">
                                                <dt className="text-white/75 truncate">{m.etiqueta}</dt>
                                                <dd className={cn('font-bold tabular-nums shrink-0', m.clase ?? 'text-white')}>{m.valor}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}
