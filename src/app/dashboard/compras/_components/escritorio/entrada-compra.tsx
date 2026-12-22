'use client';

import { SignoQ } from '@/components/ui/signo-q';
import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { History, Loader2, Plus, ReceiptText, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { ItemCompra } from '@/lib/tipos';
import type { CompraConDocId, ProductoConDocId } from '@/app/dashboard/compras/_hooks/use-compras';

const campo = 'h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none disabled:opacity-50';
const numero = (v: string) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
const enfocar = (r: React.RefObject<HTMLInputElement | null>) => setTimeout(() => { r.current?.focus(); r.current?.select(); }, 20);

/**
 * Para agregar un artículo a la compra: producto (o gasto directo, F6), cantidad y precio.
 * Enter pasa al siguiente campo; al elegir el producto se propone el último precio pagado a este proveedor.
 */
export function EntradaCompra({ abierto, proveedorId, productos, compras, editandoId, items, onItems }: {
  abierto: boolean; proveedorId: string; productos: ProductoConDocId[]; compras: CompraConDocId[]; editandoId?: string;
  items: ItemCompra[]; onItems: (i: ItemCompra[]) => void;
}) {
  const [gasto, setGasto] = useState(false);
  const [productoId, setProductoId] = useState('');
  const [concepto, setConcepto] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [precio, setPrecio] = useState('');
  const [aviso, setAviso] = useState('');
  const [agregando, setAgregando] = useState(false);
  const rCantidad = useRef<HTMLInputElement>(null);
  const rProducto = useRef<HTMLInputElement>(null);
  const rConcepto = useRef<HTMLInputElement>(null);
  const rPrecio = useRef<HTMLInputElement>(null);
  const bloqueado = !proveedorId;

  // Últimos 5 precios pagados a este proveedor por este producto.
  const historial = useMemo(() => {
    if (!productoId || gasto || !proveedorId) return [];
    return compras.filter((c) => c.docId !== editandoId && c.proveedorId === proveedorId)
      .flatMap((c) => (c.items || []).filter((i) => i.tipo === 'producto' && i.productoId === productoId && i.costoUnitario != null)
        .map((i) => ({ id: c.idCompra, fecha: c.fecha.toDate(), precio: Number(i.costoUnitario), cantidad: i.cantidad })))
      .slice(0, 5);
  }, [productoId, gasto, proveedorId, compras, editandoId]);

  useEffect(() => {
    if (gasto) return;
    const p = historial[0]?.precio ?? productos.find((x) => x.docId === productoId)?.precioCompra;
    setPrecio(productoId && p != null ? String(p) : '');
  }, [productoId, gasto, historial, productos]);

  useEffect(() => {
    const f6 = (e: KeyboardEvent) => { if (e.key === 'F6' && abierto && !bloqueado) { e.preventDefault(); cambiarModo(!gasto); } };
    document.addEventListener('keydown', f6);
    return () => document.removeEventListener('keydown', f6);
  });
  useEffect(() => { if (!bloqueado) enfocar(rCantidad); }, [bloqueado]);

  const cambiarModo = (g: boolean) => { setGasto(g); setAviso(''); enfocar(g ? rConcepto : rProducto); };

  const agregar = () => {
    if (bloqueado || agregando) return;
    const n = Number(cantidad), q = Number(precio);
    if (gasto) {
      if (!concepto.trim()) { setAviso('Escribe en qué se gastó.'); return enfocar(rConcepto); }
      if (!(q > 0)) { setAviso('Escribe cuánto costó el gasto.'); return enfocar(rPrecio); }
      onItems([...items, { tipo: 'gasto', nombreProducto: concepto.trim(), cantidad: 1, costoUnitario: q }]);
    } else {
      const p = productos.find((x) => x.docId === productoId);
      if (!(n > 0)) { setAviso('La cantidad debe ser mayor que cero.'); return enfocar(rCantidad); }
      if (!p) { setAviso('Busca y elige un producto de la lista.'); return enfocar(rProducto); }
      if (precio === '' || q < 0) { setAviso('Escribe el precio de cada unidad.'); return enfocar(rPrecio); }
      onItems([...items, { tipo: 'producto', productoId: p.docId, nombreProducto: p.nombre, cantidad: n, costoUnitario: q }]);
    }
    setAgregando(true); setAviso('');
    setProductoId(''); setConcepto(''); setCantidad('1'); setPrecio(''); setGasto(false);
    enfocar(rCantidad);
    setTimeout(() => setAgregando(false), 250);
  };

  const interruptor = (
    <button type="button" onClick={() => cambiarModo(!gasto)} aria-pressed={gasto} title="Gasto directo (F6)" style={gasto ? BLANCO : undefined}
      className={cn('mr-1.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors', gasto ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25')}>
      <ReceiptText className="h-4 w-4" />Gasto<kbd className={cn('rounded px-1 font-sans text-[10.5px]', gasto ? 'bg-indigo-800/60' : 'bg-indigo-500/15 text-indigo-300/80')}>F6</kbd>
    </button>
  );
  return (
    <div className={cn('flex flex-col gap-3', bloqueado && 'pointer-events-none opacity-50')}>
      <div className="flex items-end gap-2">
        {!gasto && (
          <label className="w-[84px] shrink-0">
            <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Cantidad</span>
            <input ref={rCantidad} inputMode="numeric" value={cantidad} onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ''))} onFocus={(e) => e.target.select()}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enfocar(rProducto); } }} className={cn(campo, 'text-center font-bold tabular-nums')} />
          </label>
        )}
        <div className="min-w-0 flex-1">
          <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">{gasto ? 'En qué se gastó' : 'Producto'}</span>
          {/* Como en el punto de venta: el interruptor de gasto va dentro del buscador. */}
          <div className={cn('flex h-11 items-center rounded-full border bg-[#252526] focus-within:border-sky-500', gasto ? 'border-indigo-500/50' : 'border-[#2e2e2e]')}>
            {gasto ? (<>
              <input ref={rConcepto} value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder="Ej.: flete, hielo, reparación…" aria-label="En qué se gastó"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enfocar(rPrecio); } }} className="h-11 min-w-0 flex-1 bg-transparent px-4 text-[15px] text-slate-100 placeholder:text-slate-500 focus:outline-none" />
              {interruptor}
            </>) : (
              <AutocompleteInput ref={rProducto} placeholder="Buscar producto…" icon={Search} value={productoId} aria-label="Producto" sufijo={interruptor}
                options={productos.map((p) => ({ value: p.docId, label: p.nombre, description: `Hay ${p.existencia}` }))}
                onValueChange={(v) => { setProductoId(v); setAviso(''); if (v) enfocar(rPrecio); }} onEnterKey={() => enfocar(rPrecio)}
                onClick={(e) => e.currentTarget.select()} className="h-11 rounded-full !border-0 !bg-transparent text-[15px] !shadow-none focus-visible:!ring-0 focus-visible:!ring-offset-0" />
            )}
          </div>
        </div>
        <label className="w-[120px] shrink-0">
          <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">{gasto ? 'Costo' : 'Precio c/u'}</span>
          <span className="relative block">
            <SignoQ className="w-9 text-[14px]" />
            <input ref={rPrecio} inputMode="decimal" value={precio} placeholder="0.00" onChange={(e) => setPrecio(numero(e.target.value))} onFocus={(e) => e.target.select()}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } }} className={cn(campo, 'pl-11 font-bold tabular-nums')} />
          </span>
        </label>
        <button type="button" onClick={agregar} disabled={bloqueado || agregando} aria-label="Agregar" title="Agregar (Enter)" style={BLANCO}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50">
          {agregando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>

      {aviso ? <p className="pl-1 text-[13px] font-medium text-amber-400">{aviso}</p>
        : productoId && !gasto && (
          <div className="flex flex-wrap items-center gap-1.5 pl-1 text-[12.5px] text-slate-400">
            <History className="h-3.5 w-3.5 text-sky-400" />
            {historial.length ? <>Antes le pagaste:{historial.map((h, i) => (
              <button key={i} type="button" onClick={() => { setPrecio(String(h.precio)); enfocar(rPrecio); }} title={`Compra #${h.id}: ${h.cantidad} unidades`}
                className={cn('rounded-full px-2.5 py-0.5 font-semibold tabular-nums', Number(precio) === h.precio ? 'bg-sky-600 text-white' : 'bg-[#252526] text-slate-200 hover:bg-[#313131]')}>
                {qq(h.precio)} <span className="font-normal opacity-70">{format(h.fecha, 'd/MM/yy')}</span>
              </button>
            ))}</> : 'Primera vez que se le compra este producto a este proveedor.'}
          </div>
        )}
    </div>
  );
}
