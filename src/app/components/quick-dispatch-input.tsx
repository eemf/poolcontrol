'use client';

import { useState, useRef, useMemo } from 'react';
import { useFirebase, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { procesarVentaRapidaConId, registrarCacheUsuario } from '@/lib/firebase/servicios';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Producto, ProductoVirtual, Promocion } from '@/lib/tipos';
import { analizarComando, type ComandoAnalizado } from '@/lib/utils/analizar-comando';
import { collection } from 'firebase/firestore';
import { useSucursal } from '@/hooks/use-sucursal';
import { useEffect } from 'react';

/** `claro`: versión de la hoja de venta rápida del teléfono (estilo Dist. La Fe 2.0). */
export default function QuickDispatchInput({ claro = false, autoFocus = false }: { claro?: boolean; autoFocus?: boolean } = {}) {
    const { firestore } = useFirebase();
    const { user, profile } = useUser();
    const { toast } = useToast();
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const { sucursalId, isLoading: isLoadingSucursal } = useSucursal();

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

    return (
        <div className={cn(
            "relative w-full items-center flex rounded-full text-sm",
            claro
                ? "h-12 border-[1.5px] border-[#0B7C77] bg-white text-[#14284B] shadow-[0_0_0_4px_rgba(11,124,119,0.12)]"
                : "max-w-sm h-9 border border-input bg-background ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        )}>
            <Zap className={cn("absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none", claro ? "left-4 h-[18px] w-[18px] text-[#0B7C77]" : "text-muted-foreground")} />
            <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleDispatch();
                    }
                }}
                placeholder={isLoading ? "Cargando productos..." : claro ? "3*coca*p1" : "ej: 3*coca*p1 (F8)"}
                autoFocus={autoFocus}
                autoCapitalize="none"
                autoCorrect="off"
                className={cn("pl-9 pr-20 h-full bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0", claro && "pl-11 pr-28 text-[16px] font-semibold placeholder:text-[#A9B8D0] placeholder:font-medium")}
                disabled={loading || isLoading}
            />
            <Button
                type="submit"
                size="sm"
                className={cn("absolute right-1 top-1/2 -translate-y-1/2 h-7", claro && "right-1.5 h-9 px-5 rounded-full bg-[#14284B] hover:bg-[#1E3762] text-white text-[14px] font-bold")}
                onClick={handleDispatch}
                disabled={loading || isLoading || !inputValue}
            >
                {loading || isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Vender'}
            </Button>
        </div>
    );
}
