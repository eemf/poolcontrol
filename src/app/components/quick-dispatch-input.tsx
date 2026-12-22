'use client';

import { useState, useRef, useMemo } from 'react';
import { useFirebase, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { procesarVentaRapidaConId, registrarCacheUsuario } from '@/lib/firebase/servicios';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Zap, Coins, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Producto, ProductoVirtual, Promocion } from '@/lib/tipos';
import { analizarComando, type ComandoAnalizado } from '@/lib/utils/analizar-comando';
import { collection } from 'firebase/firestore';
import { useSucursal } from '@/hooks/use-sucursal';
import { useEffect } from 'react';
import { OpcionesVentaRapida } from './opciones-venta-rapida';

const ATAJOS_MONEDAS = [
    { cmd: '-5', etiqueta: 'Q5' },
    { cmd: '-10', etiqueta: 'Q10' },
    { cmd: '-20', etiqueta: 'Q20' },
    { cmd: '-50', etiqueta: 'Q50' },
];

type FrecuenteItem = { cmd: string; etiqueta: string; usos: number };
const claveFrecuentes = (sucursalId: string) => `poolcontrol_vr_frecuentes:${sucursalId}`;

function leerFrecuentes(sucursalId: string): FrecuenteItem[] {
    try {
        const raw = localStorage.getItem(claveFrecuentes(sucursalId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function guardarFrecuente(sucursalId: string, cmd: string, etiqueta: string): FrecuenteItem[] {
    const limpio = cmd.trim().toLowerCase();
    if (!limpio) return leerFrecuentes(sucursalId);
    const actual = leerFrecuentes(sucursalId);
    const idx = actual.findIndex((x) => x.cmd.toLowerCase() === limpio);
    if (idx >= 0) {
        actual[idx] = { ...actual[idx], etiqueta: etiqueta || actual[idx].etiqueta, usos: (actual[idx].usos || 0) + 1 };
    } else {
        actual.push({ cmd: cmd.trim(), etiqueta: etiqueta || cmd.trim(), usos: 1 });
    }
    const ordenado = actual.sort((a, b) => b.usos - a.usos).slice(0, 12);
    try { localStorage.setItem(claveFrecuentes(sucursalId), JSON.stringify(ordenado)); } catch {}
    return ordenado;
}

/** `claro`: versión de la hoja de venta rápida del teléfono (estilo Dist. La Fe 2.0). */
export default function QuickDispatchInput({
    claro = false,
    autoFocus = false,
    mostrarAtajos = false,
    tragamonedas = true,
    opciones = false,
}: {
    /** Escritorio oscuro: al enfocar el campo se abre un panel con monedas y productos más usados. */
    opciones?: boolean;
    claro?: boolean;
    autoFocus?: boolean;
    mostrarAtajos?: boolean;
    tragamonedas?: boolean;
} = {}) {
    const { firestore } = useFirebase();
    const { user, profile } = useUser();
    const { toast } = useToast();
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const [frecuentes, setFrecuentes] = useState<FrecuenteItem[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);
    const { sucursalId, isLoading: isLoadingSucursal } = useSucursal();
    const conAtajos = mostrarAtajos || opciones;
    const [panel, setPanel] = useState(false);

    useEffect(() => {
        if (conAtajos && sucursalId) {
            setFrecuentes(leerFrecuentes(sucursalId));
        }
    }, [conAtajos, sucursalId]);

    useEffect(() => {
        if (user) {
            registrarCacheUsuario(user.uid, {
                nombre: profile?.nombre || user.displayName || user.email || 'Operador',
                email: user.email || '',
                rol: profile?.rol || 'Operador',
            });
        }
    }, [user, profile]);

    // Acceso directo global con F8 para enfocar Venta Rápida
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'F8') {
                e.preventDefault();
                inputRef.current?.focus();
                inputRef.current?.select();
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    // Cargar todos los productos (físicos y virtuales) una vez
    const productosFisicosQuery = useMemoFirebase(() =>
        (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/productos`) : null,
        [firestore, sucursalId]
    );
    const { data: productosFisicos, isLoading: isLoadingProductos } = useCollection<Producto>(productosFisicosQuery);

    const productosVirtualesQuery = useMemoFirebase(() =>
        (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/productos_virtuales`) : null,
        [firestore, sucursalId]
    );
    const { data: productosVirtuales, isLoading: isLoadingVirtuales } = useCollection<ProductoVirtual>(productosVirtualesQuery);

    const promocionesQuery = useMemoFirebase(() =>
        (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/promociones`) : null,
        [firestore, sucursalId]
    );
    const { data: promociones } = useCollection<Promocion>(promocionesQuery);

    const handleDispatch = async () => {
        if (!inputValue.trim() || !firestore || !user || !productosFisicos || !productosVirtuales || !sucursalId) return;
        setLoading(true);

        try {
            const comando: ComandoAnalizado = analizarComando(inputValue);

            // Lógica de búsqueda en el frontend
            let productoEncontrado: (Producto | ProductoVirtual) & { esVirtual: boolean } | null = null;
            const terminoBusqueda = comando.nombreProducto.toLowerCase();

            // 1. Buscar coincidencia exacta en `codigoBusqueda` (más prioritario)
            const virtualMatchByCode = productosVirtuales.find(p => p.codigoBusqueda?.toLowerCase() === terminoBusqueda);
            if (virtualMatchByCode) {
                productoEncontrado = { ...virtualMatchByCode, esVirtual: true };
            } else {
                const fisicoMatchByCode = productosFisicos.find(p => p.codigoBusqueda?.toLowerCase() === terminoBusqueda);
                if (fisicoMatchByCode) {
                    productoEncontrado = { ...fisicoMatchByCode, esVirtual: false };
                }
            }

            // 1.5 Lógica de respaldo para "moneda-virtual" si el codigoBusqueda no está configurado
            if (!productoEncontrado && terminoBusqueda === 'moneda-virtual') {
                const monedaMatchByName = productosVirtuales.find(p => p.nombre.toLowerCase() === 'monedas');
                if (monedaMatchByName) {
                    productoEncontrado = { ...monedaMatchByName, esVirtual: true };
                }
            }

            // 2. Si no se encuentra por código, buscar por nombre (más flexible)
            if (!productoEncontrado) {
                const virtualMatchByName = productosVirtuales.find(p => p.nombre.toLowerCase().includes(terminoBusqueda));
                if (virtualMatchByName) {
                    productoEncontrado = { ...virtualMatchByName, esVirtual: true };
                } else {
                    const fisicoMatchByName = productosFisicos.find(p =>
                        p.nombre.toLowerCase().includes(terminoBusqueda)
                    );
                    if (fisicoMatchByName) {
                        productoEncontrado = { ...fisicoMatchByName, esVirtual: false };
                    }
                }
            }

            if (!productoEncontrado) {
                throw new Error(`Producto no encontrado para: "${comando.nombreProducto}"`);
            }

            const resultado = await procesarVentaRapidaConId(
                firestore,
                sucursalId,
                user.uid,
                comando,
                productoEncontrado.id,
                productoEncontrado as Producto | ProductoVirtual,
                productoEncontrado.esVirtual,
                'Efectivo',
                promociones || []
            );

            // Generar descripción detallada con rastro de stock
            const stockMain = resultado.stockInfo.producto;
            const promoTag = resultado.promocionAplicada ? ` [${resultado.promocionAplicada.nombre}]` : '';
            let infoDetallada = `${resultado.cantidad}x ${resultado.nombreProducto} (Q${resultado.totalVenta.toFixed(2)})${promoTag}. Stock: ${stockMain.inicial} → ${stockMain.final}`;

            if (resultado.stockInfo.ingredientes.length > 0) {
                const ingInfo = resultado.stockInfo.ingredientes.map(i => `${i.nombre}: ${i.inicial} → ${i.final}`).join(' | ');
                infoDetallada += ` | Ingredientes: ${ingInfo}`;
            }

            toast({
                variant: 'success',
                title: resultado.promocionAplicada
                    ? `Venta Rápida • ${resultado.promocionAplicada.nombre}`
                    : 'Venta Rápida Exitosa',
                description: infoDetallada,
            });

            const idVentaFinal = (resultado as any)?.idVenta;
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('pos:accion-reciente', {
                    detail: {
                        id: Date.now().toString(),
                        tipo: 'venta_rapida',
                        titulo: 'Venta Rápida',
                        descripcion: `${resultado.cantidad}x ${resultado.nombreProducto}${promoTag} • Total: Q${resultado.totalVenta.toFixed(2)} (Efectivo)`,
                        idVenta: idVentaFinal || undefined,
                        montoTotal: resultado.totalVenta,
                        metodoPago: 'Efectivo',
                        promocionNombre: resultado.promocionAplicada?.nombre,
                        fecha: new Date(),
                        usuarioNombre: profile?.nombre || user.displayName || 'Operador',
                        items: [{
                            nombre: resultado.nombreProducto,
                            cantidad: resultado.cantidad,
                            subtotal: resultado.totalVenta
                        }]
                    }
                }));
            }

            if (sucursalId) {
                const etiqueta = comando.nombreProducto === 'moneda-virtual'
                    ? `Monedas Q${Math.round(resultado.totalVenta)}`
                    : `${resultado.cantidad > 1 ? `${resultado.cantidad}× ` : ''}${resultado.nombreProducto}`;
                setFrecuentes(guardarFrecuente(sucursalId, inputValue, etiqueta));
            }
            setInputValue('');

        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error en Venta Rápida',
                description: error instanceof Error ? error.message : 'Ocurrió un error desconocido.',
            });
        } finally {
            setLoading(false);
            inputRef.current?.blur();
        }
    };

    const isLoading = isLoadingProductos || isLoadingVirtuales || isLoadingSucursal;

    // Atajos de productos más usados (historial de esta sucursal + respaldo con productos con stock)
    const atajosProductos = useMemo(() => {
        if (!conAtajos) return [];
        const lista: { cmd: string; etiqueta: string; frecuente?: boolean }[] = [];
        const vistos = new Set<string>(ATAJOS_MONEDAS.map((m) => m.cmd.toLowerCase()));

        for (const f of frecuentes) {
            const k = f.cmd.toLowerCase();
            if (vistos.has(k)) continue;
            vistos.add(k);
            lista.push({ cmd: f.cmd, etiqueta: f.etiqueta, frecuente: true });
            if (lista.length >= 6) break;
        }

        if (lista.length < 6 && productosFisicos) {
            const disponibles = [...productosFisicos]
                .filter((p) => (p.existencia || 0) > 0)
                .sort((a, b) => (b.existencia || 0) - (a.existencia || 0));
            for (const p of disponibles) {
                const cmd = (p.codigoBusqueda || p.nombre).trim();
                const k = cmd.toLowerCase();
                if (!cmd || vistos.has(k)) continue;
                vistos.add(k);
                lista.push({ cmd, etiqueta: p.nombre });
                if (lista.length >= 6) break;
            }
        }
        return lista;
    }, [conAtajos, frecuentes, productosFisicos]);

    // Tocar la misma sugerencia otra vez suma: -5 → -10 → -15; casino → 2*casino → 3*casino.
    const elegirAtajo = (cmd: string) => {
        setInputValue((actual) => {
            const a = actual.trim();
            const monedas = /^-(\d+)$/;
            const ma = a.match(monedas), mc = cmd.match(monedas);
            if (ma && mc) return `-${Number(ma[1]) + Number(mc[1])}`;
            const partir = (t: string) => {
                const m = t.match(/^(\d+)\s*\*\s*(.+)$/);
                return m ? { n: Number(m[1]), base: m[2] } : { n: 1, base: t };
            };
            const pa = partir(a), pc = partir(cmd.trim());
            if (a && !mc && pa.base.toLowerCase() === pc.base.toLowerCase()) return `${pa.n + pc.n}*${pc.base}`;
            return cmd;
        });
    };

    const campo = (
        <div className={cn(
            "relative w-full items-center flex rounded-full text-sm",
            opciones
                ? "h-10 w-[320px] border border-[#2e2e2e] bg-[#252526] text-slate-100 focus-within:border-sky-500"
                : claro
                ? "h-12 border-[1.5px] border-[#0B7C77] bg-white text-[#14284B] shadow-[0_0_0_4px_rgba(11,124,119,0.12)]"
                : "max-w-sm h-9 border border-input bg-background ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        )}>
            <Zap className={cn("absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none", claro ? "left-4 h-[18px] w-[18px] text-[#0B7C77]" : opciones ? "left-3.5 text-amber-400" : "text-muted-foreground")} />
            <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onFocus={() => opciones && setPanel(true)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape' && opciones) { setPanel(false); inputRef.current?.blur(); }
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleDispatch();
                    }
                }}
                placeholder={isLoading ? "Cargando productos..." : claro ? "Ej: 2*cerveza, 3*coca*p1, -20" : "ej: 3*coca*p1 (F8)"}
                autoFocus={autoFocus}
                autoCapitalize="none"
                autoCorrect="off"
                className={cn(
                    "pl-9 pr-24 h-full bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0",
                    opciones && "pl-10 text-[13.5px] text-slate-100 placeholder:text-slate-400",
                    claro && "pl-11 pr-[8.5rem] text-[16px] font-semibold text-[#14284B] caret-[#0B7C77] placeholder:text-[#8A97AB] placeholder:font-medium"
                )}
                disabled={loading || isLoading}
            />
            {inputValue && !loading && (
                <button type="button" aria-label="Borrar texto" onClick={() => { setInputValue(''); inputRef.current?.focus(); }}
                    className={cn("absolute top-1/2 -translate-y-1/2 h-[18px] w-[18px] rounded-full bg-[#9AA8BD] text-white flex items-center justify-center", claro ? "right-[6.75rem] h-6 w-6" : opciones ? "right-[5.25rem] h-7 w-7 bg-transparent text-slate-400 hover:bg-[#313131] hover:text-slate-100" : "right-[4.5rem]")}
                    onMouseDown={(e) => opciones && e.preventDefault()}>
                    <X className={claro ? "h-3.5 w-3.5" : opciones ? "h-4 w-4" : "h-3 w-3"} strokeWidth={claro ? 3 : opciones ? 2.2 : 3} />
                </button>
            )}
            <Button
                type="submit"
                size="sm"
                className={cn("absolute right-1 top-1/2 -translate-y-1/2 h-7", claro && "right-1.5 h-9 px-5 rounded-full bg-[#0B7C77] hover:bg-[#096964] text-white text-[14px] font-bold", opciones && "right-1 h-8 px-4 rounded-full bg-sky-600 hover:bg-sky-500 text-white text-[13px] font-bold")}
                onClick={handleDispatch}
                disabled={loading || isLoading || !inputValue}
            >
                {loading || isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Vender'}
            </Button>
        </div>
    );

    if (opciones) {
        // El panel se cierra al salir del campo y de sus opciones.
        return (
            <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPanel(false); }}>
                {campo}
                {panel && !loading && (
                    <OpcionesVentaRapida monedas={tragamonedas ? ATAJOS_MONEDAS : []} productos={atajosProductos} valor={inputValue}
                        onElegir={(cmd) => { elegirAtajo(cmd); inputRef.current?.focus(); }} />
                )}
            </div>
        );
    }

    if (!mostrarAtajos) return campo;

    return (
        <div className="space-y-4">
            {campo}

            {tragamonedas && (
                <section className="space-y-2">
                    <h3 className="text-[13px] font-semibold text-[#5A6B85] flex items-center gap-1.5">
                        <Coins className="h-3.5 w-3.5 text-[#B26A00]" />
                        Monedas rápidas
                    </h3>
                    <div className="grid grid-cols-4 gap-2">
                        {ATAJOS_MONEDAS.map((m) => {
                            const activo = inputValue.trim().toLowerCase() === m.cmd;
                            return (
                                <button
                                    key={m.cmd}
                                    type="button"
                                    onClick={() => elegirAtajo(m.cmd)}
                                    className={cn(
                                        'h-10 rounded-full text-[14px] font-bold tabular-nums transition active:scale-[0.97]',
                                        activo
                                            ? 'bg-[#E1F3F2] text-[#0B7C77] ring-[1.5px] ring-inset ring-[#0B7C77]'
                                            : 'bg-[#F1F4F8] text-[#14284B] active:bg-[#E3E8F0]',
                                    )}
                                >
                                    {m.etiqueta}
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}

            {atajosProductos.length > 0 && (
                <section className="space-y-2">
                    <h3 className="text-[13px] font-semibold text-[#5A6B85] flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-[#0B7C77]" />
                        Más usados
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {atajosProductos.map((a) => {
                            const activo = inputValue.trim().toLowerCase() === a.cmd.toLowerCase();
                            return (
                                <button
                                    key={a.cmd}
                                    type="button"
                                    onClick={() => elegirAtajo(a.cmd)}
                                    className={cn(
                                        'h-9 px-3.5 rounded-full text-[13.5px] font-semibold inline-flex items-center gap-1.5 max-w-full transition active:scale-[0.97]',
                                        activo
                                            ? 'bg-[#E1F3F2] text-[#0B7C77] ring-[1.5px] ring-inset ring-[#0B7C77]'
                                            : 'bg-[#F1F4F8] text-[#14284B] active:bg-[#E3E8F0]',
                                    )}
                                >
                                    <span className="truncate">{a.etiqueta}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}
