'use client';

import { SignoQ } from '@/components/ui/signo-q';
import { useState } from 'react';
import { Plus, ReceiptText, Save, Search, UserRoundPen } from 'lucide-react';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { Input } from '@/components/ui/input';
import { InputNumero } from '@/components/ui/input-numero';
import { cn } from '@/lib/utils';
import type { Preparacion, Producto } from '@/lib/tipos';
import { BLANCO, Principal, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CarritoPOS } from './carrito-pos';
import { CambioClienteDividido } from './cambio-cliente-dividido';
import type { V } from './comun';

const CAMPO = 'h-11 rounded-full border-[#2e2e2e] bg-[#252526] text-[14px] text-slate-100';
const SIN_BORDE = 'h-11 rounded-full !border-0 !bg-transparent !shadow-none text-[14px] text-slate-100 focus-visible:!ring-0 focus-visible:!ring-offset-0';
type F = V['formProps'];

/** Cantidad aparte; buscador (o descripción) con el interruptor Manual dentro; en manual, el precio aparte; y el botón +. */
function Entrada({ f }: { f: F }) {
  const { refs: r, state: s, actions: a } = f;
  const manual = s.mostrarItemManual;
  const listoManual = !!s.descripcionItemManual.trim() && Number(s.precioUnitarioItemManual) > 0 && Number(s.cantidadItemManual) > 0;
  const listoProducto = !!s.productoSeleccionadoId && !s.procesandoAnadir && Number(s.cantidad) > 0;
  const interruptor = (
    <button type="button" onClick={() => a.setMostrarItemManual(!manual)} aria-pressed={manual} title="Cargo manual (F6)" style={manual ? BLANCO : undefined}
      className={cn('h-8 shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors', manual ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25')}>
      <ReceiptText className="h-4 w-4" />Manual<kbd className={cn('rounded px-1 font-sans text-[10.5px]', manual ? 'bg-indigo-800/60' : 'bg-indigo-500/15 text-indigo-300/80')}>F6</kbd>
    </button>
  );
  return (
    <div className="flex gap-2">
      {manual ? (
        <InputNumero id="item-manual-cant" ref={r.itemManualCantRef as React.RefObject<HTMLInputElement>} value={s.cantidadItemManual} aria-label="Cantidad" onFocus={(e) => e.target.select()}
          onChange={(e) => a.setCantidadItemManual(Number(e.target.value) || 1)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); r.itemManualDescRef.current?.focus(); } }}
          className={cn(CAMPO, 'w-24 shrink-0 px-3 text-center text-[16px] font-bold')} />
      ) : (
        <InputNumero id="cantidad" ref={r.cantidadInputRef as React.RefObject<HTMLInputElement>} value={s.cantidad} aria-label="Cantidad" onFocus={(e) => e.target.select()}
          onChange={(e) => a.setCantidad(e.target.value === '' ? '' : parseInt(e.target.value, 10))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); r.productoInputRef.current?.focus(); } }}
          className={cn(CAMPO, 'w-24 shrink-0 px-3 text-center text-[16px] font-bold')} />
      )}
      <div className={cn('flex h-11 min-w-0 flex-1 items-center rounded-full border bg-[#252526] pr-1.5 focus-within:border-sky-500', manual ? 'border-indigo-500/50' : 'border-[#2e2e2e]')}>
        <div className="min-w-0 flex-1">
          {manual ? (
            <Input id="item-manual-desc" ref={r.itemManualDescRef as React.RefObject<HTMLInputElement>} value={s.descripcionItemManual} placeholder="Descripción del cargo…" onFocus={(e) => e.target.select()}
              onChange={(e) => a.setDescripcionItemManual(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); r.itemManualPrecioRef.current?.focus(); } }} className={cn(SIN_BORDE, 'px-4')} />
          ) : (
            <AutocompleteInput id="producto-search" ref={r.productoInputRef as React.RefObject<HTMLInputElement>} options={s.opcionesProductos} value={s.productoSeleccionadoId} onValueChange={a.setProductoSeleccionadoId}
              placeholder={s.cargando ? 'Cargando…' : 'Buscar producto…'} icon={Search} disabled={s.cargando} onEnterKey={a.onProductoEnter} onFocus={(e) => e.target.select()} className={SIN_BORDE} />
          )}
        </div>
        {interruptor}
      </div>
      {manual && (
        <div className="relative w-32 shrink-0">
          <SignoQ className="w-9 text-[14px]" />
          <InputNumero id="item-manual-precio" ref={r.itemManualPrecioRef as React.RefObject<HTMLInputElement>} value={s.precioUnitarioItemManual} placeholder="0.00" aria-label="Precio" onFocus={(e) => e.target.select()}
            onChange={(e) => a.setPrecioUnitarioItemManual(e.target.value === '' ? '' : Number(e.target.value))}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); listoManual ? a.manejarAnadirItemManual() : r.itemManualAddBtnRef.current?.focus(); } }} className={cn(CAMPO, 'pl-11 pr-4 font-semibold')} />
        </div>
      )}
      <button ref={(manual ? r.itemManualAddBtnRef : r.anadirButtonRef) as React.RefObject<HTMLButtonElement>} type="button" aria-label="Agregar" style={BLANCO}
        onClick={manual ? a.manejarAnadirItemManual : a.manejarAnadirProducto} disabled={manual ? !listoManual : !listoProducto}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50"><Plus className="h-5 w-5" /></button>
    </div>
  );
}

/** Preparaciones del producto elegido como píldoras con su precio. */
function Preparaciones({ f }: { f: F }) {
  const { refs: r, state: s, actions: a } = f;
  const prod = s.productoSeleccionado as Producto | undefined;
  if (s.mostrarItemManual || !prod?.preparaciones?.length) return null;
  const sel = s.preparacionSeleccionada;
  const ops: { id: string; t: string; v: number; val: Preparacion | 'base' }[] = [
    { id: 'base', t: 'Base', v: prod.precioVenta ?? 0, val: 'base' },
    ...prod.preparaciones.map((x) => ({ id: x.nombre, t: x.nombre, v: x.precioVenta, val: x })),
  ];
  const activa = (id: string) => (sel === null || sel === 'base' ? id === 'base' : sel.nombre === id);
  return (
    <div ref={r.preparacionesContainerRef as React.RefObject<HTMLDivElement>} tabIndex={0} className="flex flex-wrap gap-1.5 rounded-2xl focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-500"
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); r.anadirButtonRef.current?.focus(); } }}>
      {ops.map((o) => (
        <button key={o.id} type="button" onClick={() => a.setPreparacionSeleccionada(o.val)} aria-pressed={activa(o.id)} style={activa(o.id) ? BLANCO : undefined}
          className={cn('h-8 rounded-full px-3.5 text-[12.5px] font-semibold', activa(o.id) ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>{o.t} · {qq(o.v)}</button>
      ))}
    </div>
  );
}

/** Venta abierta: cliente, total y guardar arriba; agregar productos; la lista de la cuenta. */
export function VentaPanel({ f, c }: { f: F; c: V['cartProps'] }) {
  const { refs: r, state: s, actions: a } = f;
  const [cambio, setCambio] = useState(false);
  // Con una cuenta abierta en edición, el campo trae integrado el botón para corregir su cliente.
  const botonCambio = s.ventaActiva && (
    <button type="button" onClick={() => setCambio(true)} disabled={s.tieneItemsNuevos || s.cargando}
      title={s.tieneItemsNuevos ? 'Guarda o descarta los productos nuevos antes de cambiar el cliente' : 'Corregir el cliente de esta cuenta'}
      className="ml-2 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#252526] px-4 text-[13px] font-semibold text-slate-200 hover:bg-[#313131] disabled:opacity-50">
      <UserRoundPen className="h-4 w-4 text-sky-400" />Cambiar
    </button>
  );
  return (
    <section className="flex flex-col gap-4 rounded-[22px] bg-[#1e1e1e] p-5 lg:sticky lg:top-0">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="mb-1.5 text-[13px] font-medium text-slate-400">Cliente</p>
          <AutocompleteInput id="cliente-search" ref={r.clienteInputRef as React.RefObject<HTMLInputElement>} options={s.opcionesClientes} value={s.clienteSeleccionadoId} onValueChange={a.manejarSeleccionCliente}
            placeholder="Buscar o crear cliente…" icon={Search} onCreateNew={a.manejarCrearCliente} onOptionAction={a.manejarAbrirAlertaEliminar} disabled={s.cargando}
            onFocus={(e) => e.target.select()} onEnterKey={() => r.cantidadInputRef.current?.focus()} sufijo={botonCambio || undefined} />
        </div>
        <div className="shrink-0 text-center">
          <p className="text-[13px] text-slate-400">Total de la venta</p>
          <p className="text-[30px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">{qq(s.totalVentaActiva)}</p>
        </div>
        <Principal onClick={a.manejarGuardarVenta} disabled={s.puedeOperar || s.procesandoGuardado} cargando={s.procesandoGuardado} className="self-end px-6">
          {!s.procesandoGuardado && <Save className="h-4 w-4" />}Guardar <span className="font-semibold opacity-70">F3</span>
        </Principal>
      </div>

      {s.clienteSeleccionadoId && (
        <div className="space-y-3 border-t border-dashed border-[#2e2e2e] pt-4">
          <Entrada f={f} />
          <Preparaciones f={f} />
        </div>
      )}
      <CarritoPOS {...c} />
      <CambioClienteDividido open={cambio} onOpenChange={setCambio} s={s} onConfirmar={a.manejarCambiarClienteCuenta} />
    </section>
  );
}
