'use client';

import { SignoQ } from '@/components/ui/signo-q';
import { format } from 'date-fns';
import { Plus, Search, Trash2 } from 'lucide-react';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { Input } from '@/components/ui/input';
import { InputNumero } from '@/components/ui/input-numero';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { Preparacion, Producto } from '@/lib/tipos';
import type { ConsumptionDialogProps } from '../consumption-dialog';
import { BLANCO, qq } from './cobro-piezas';

type P = { p: ConsumptionDialogProps };
const CAMPO = 'h-11 rounded-full border-[#2e2e2e] bg-[#252526] text-[14px] text-slate-100';

/** Fila de entrada: cantidad + producto (o descripción y precio en modo manual) + Agregar. */
export function Entrada({ p }: P) {
  const manual = p.isConsumoManual;
  const listoManual = !!p.descripcionConsumoManual.trim() && Number(p.precioConsumoManual) > 0 && Number(p.cantidadConsumo) > 0;
  const listoProducto = !!p.mesaParaConsumo && !!p.productoConsumoId && !p.procesandoAnadir && Number(p.cantidadConsumo) > 0;
  const cant = (ref: React.RefObject<HTMLInputElement | null>, sig: () => void) => (
    <InputNumero ref={ref as React.RefObject<HTMLInputElement>} value={p.cantidadConsumo} aria-label="Cantidad" onFocus={(e) => e.target.select()}
      onChange={(e) => p.setCantidadConsumo(Number(e.target.value) || 1)} disabled={!p.mesaParaConsumo}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); sig(); } }} className={cn(CAMPO, 'w-16 shrink-0 px-2 text-center font-bold')} />
  );
  return (
    <div className="flex gap-2">
      {manual ? (
        <>
          {cant(p.itemManualCantRef, () => p.itemManualDescRef.current?.focus())}
          <Input ref={p.itemManualDescRef as React.RefObject<HTMLInputElement>} value={p.descripcionConsumoManual} placeholder="Descripción del cargo…" onFocus={(e) => e.target.select()}
            onChange={(e) => p.setDescripcionConsumoManual(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); p.itemManualPrecioRef.current?.focus(); } }} className={cn(CAMPO, 'min-w-0 flex-1 px-4')} />
          <div className="relative w-28 shrink-0">
            <SignoQ className="w-9 text-[14px]" />
            <InputNumero ref={p.itemManualPrecioRef as React.RefObject<HTMLInputElement>} value={p.precioConsumoManual} placeholder="0.00" aria-label="Precio" onFocus={(e) => e.target.select()}
              onChange={(e) => p.setPrecioConsumoManual(e.target.value === '' ? '' : Number(e.target.value))}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); listoManual ? p.onAddConsumo() : p.itemManualAddBtnRef.current?.focus(); } }} className={cn(CAMPO, 'pl-11 pr-4')} />
          </div>
        </>
      ) : (
        <>
          {cant(p.cantidadConsumoInputRef, () => p.productoInputRef.current?.focus())}
          <div className="min-w-0 flex-1">
            <AutocompleteInput id="producto-consumo" ref={p.productoInputRef as React.RefObject<HTMLInputElement>} options={p.productosOptions} value={p.productoConsumoId} onValueChange={p.setProductoConsumoId}
              placeholder={p.isLoadingProductos ? 'Cargando…' : 'Buscar producto…'} icon={Search} disabled={p.isLoadingProductos || !p.mesaParaConsumo} onEnterKey={p.onProductoEnter} onFocus={(e) => e.target.select()} />
          </div>
        </>
      )}
      <button ref={(manual ? p.itemManualAddBtnRef : p.anadirConsumoButtonRef) as React.RefObject<HTMLButtonElement>} type="button" onClick={p.onAddConsumo}
        disabled={manual ? !listoManual : !listoProducto} aria-label="Agregar" style={BLANCO}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50"><Plus className="h-5 w-5" /></button>
    </div>
  );
}

/** Preparaciones del producto elegido como píldoras (base o cada preparación con su precio). */
export function Preparaciones({ p }: P) {
  const prod = p.productoConsumoSeleccionado as Producto | undefined;
  if (p.isConsumoManual || !prod?.preparaciones?.length) return null;
  const sel = p.preparacionSeleccionada;
  const opciones: { id: string; t: string; v: number; val: Preparacion | 'base' }[] = [
    { id: 'base', t: 'Base', v: prod.precioVenta ?? 0, val: 'base' },
    ...prod.preparaciones.map((x) => ({ id: x.nombre, t: x.nombre, v: x.precioVenta, val: x })),
  ];
  const activa = (id: string) => (sel === null || sel === 'base' ? id === 'base' : sel.nombre === id);
  return (
    <div ref={p.preparacionesContainerRef as React.RefObject<HTMLDivElement>} tabIndex={0} className="flex flex-wrap gap-1.5 rounded-2xl focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-500"
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); p.anadirConsumoButtonRef.current?.focus(); } }}>
      {opciones.map((o) => (
        <button key={o.id} type="button" onClick={() => p.setPreparacionSeleccionada(o.val)} aria-pressed={activa(o.id)} style={activa(o.id) ? BLANCO : undefined}
          className={cn('h-8 rounded-full px-3.5 text-[12.5px] font-semibold', activa(o.id) ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>
          {o.t} · {qq(o.v)}
        </button>
      ))}
    </div>
  );
}

/** Productos de la cuenta: los nuevos de esta vez se marcan; cada uno se puede quitar. */
export function ListaCarrito({ items, nuevos, onQuitar }: { items: any[]; nuevos: Set<string>; onQuitar: (item: any) => void }) {
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto pr-1">
      {items.map((it, i) => {
        const manual = it.idProducto === 'item-manual';
        return (
          <li key={it.id || i} className="group/it flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-[#252526]">
            <span title={`${it.cantidad} unidad${it.cantidad === 1 ? '' : 'es'}`} className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-[13px] font-extrabold tabular-nums', manual ? 'bg-indigo-500/10 text-indigo-300' : 'bg-[#252526] text-slate-200 group-hover/it:bg-[#1e1e1e]')}>{it.cantidad}×</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[14px] font-semibold text-slate-100">
                <span className="truncate">{it.nombreProducto}</span>
                {nuevos.has(it.id) && <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-400">Nuevo</span>}
              </p>
              <p className="text-[12px] tabular-nums text-slate-500">{manual ? 'Cargo manual · ' : ''}{qq(Number(it.precioUnitario ?? 0))} c/u{it.fechaAgregado ? ` · ${format(toDate(it.fechaAgregado), 'h:mm a')}` : ''}</p>
            </div>
            <span className="text-[14px] font-semibold tabular-nums text-slate-100">{qq(Number(it.total || 0))}</span>
            <button type="button" onClick={() => onQuitar(it)} aria-label={`Quitar ${it.nombreProducto}`}
              className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
          </li>
        );
      })}
    </ul>
  );
}
