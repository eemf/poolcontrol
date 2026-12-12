'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Loader2, Minus, Package, Plus, ReceiptText, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { format } from 'date-fns';
import type { Preparacion, Producto } from '@/lib/tipos';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { HojaMovil, PaginaConfirmar } from '@/components/movil/hoja';
import { Segmentado } from '@/components/movil/kit-movil';
import type { ConsumptionDialogProps } from './consumption-dialog';

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hora = (f: unknown) => { const d = toDate(f); return isNaN(d.getTime()) ? '' : format(d, 'h:mm a'); };
const LIMITE = 60;

type Pagina = null | 'producto' | 'cuenta' | { quitar: any };

/**
 * Consumos de una mesa en el teléfono: buscador y lista de productos; al tocar uno, la MISMA hoja pasa a su ficha
 * (preparación, cantidad, Agregar). Lo agregado se ve en "En la cuenta" desde el pie, y Guardar lo deja en la mesa.
 * Usa los mismos manejadores del escritorio (stock temporal, devolución al quitar, guardar y cancelar).
 */
export function ConsumoMovil(p: ConsumptionDialogProps) {
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState<Pagina>(null);
  const [quitando, setQuitando] = useState(false);
  const cuenta = p.carritoConsumoTemporal;
  const largo = useRef(cuenta.length);
  largo.current = cuenta.length;

  const mesa = p.mesaParaConsumo;
  const nombre = `${mesa?.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} ${mesa?.numeroMesa ?? ''}`;
  const total = cuenta.reduce((s, i) => s + (Number(i.total) || 0), 0);
  const unidades = cuenta.reduce((s, i) => s + (Number(i.cantidad) || 0), 0);

  const lista = useMemo(() => {
    const t = normal(busqueda.trim());
    const todos = (p.productos ?? []).filter((x) => !t || normal(x.nombre).includes(t));
    return { filas: todos.slice(0, LIMITE), resto: Math.max(0, todos.length - LIMITE), hay: todos.length };
  }, [p.productos, busqueda]);

  const abrir = (o: boolean) => {
    if (!o) { setPagina(null); setBusqueda(''); }
    p.onOpenChange(o);
  };
  const elegir = (x: Producto) => {
    p.setProductoConsumoId(x.id);
    p.setCantidadConsumo(1);
    p.setPreparacionSeleccionada(null);
    setPagina('producto');
  };
  const agregar = async () => {
    const antes = largo.current;
    await p.onAddConsumo();
    // onAddConsumo avisa por su cuenta si falla (sin stock); solo se vuelve a la lista si se agregó.
    if (largo.current > antes || p.isConsumoManual) setPagina(null);
  };
  const quitar = async (item: any) => {
    setQuitando(true);
    try { await p.onRemoveFromTempCart(item.id); setPagina('cuenta'); } finally { setQuitando(false); }
  };

  const pie = (
    <div className="space-y-2.5">
      <button type="button" disabled={!cuenta.length} onClick={() => setPagina('cuenta')} className="w-full h-11 px-4 rounded-full bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] flex items-center gap-2.5 text-[14px] active:bg-[#EDF1F7] disabled:opacity-60">
        <ShoppingBag className="h-[18px] w-[18px] text-[#0B7C77]" />
        <span className="flex-1 text-left font-semibold">{cuenta.length ? `${unidades} ${unidades === 1 ? 'artículo' : 'artículos'} en la cuenta` : 'La cuenta está vacía'}</span>
        <span className="font-bold tabular-nums">{q(total)}</span>
        {!!cuenta.length && <ChevronRight className="h-4 w-4 text-[#5A6B85]" />}
      </button>
      <button type="button" disabled={p.processingConsumption} onClick={p.onSave} className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60">
        {p.processingConsumption ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Guardar en {nombre}
      </button>
    </div>
  );

  let contenidoPagina: React.ReactNode = null;
  let alto: 'completo' | 'contenido' = 'contenido';
  if (pagina === 'producto' && p.productoConsumoSeleccionado) {
    contenidoPagina = <FichaProducto p={p} onAtras={() => setPagina(null)} onAgregar={agregar} />;
  } else if (pagina === 'cuenta') {
    alto = cuenta.length > 6 ? 'completo' : 'contenido';
    contenidoPagina = <PaginaCuenta items={cuenta} total={total} nombre={nombre} onAtras={() => setPagina(null)} onQuitar={(item) => setPagina({ quitar: item })} />;
  } else if (pagina && typeof pagina === 'object') {
    const it = pagina.quitar;
    contenidoPagina = (
      <PaginaConfirmar
        peligro
        atras="Cuenta"
        titulo="Quitar consumo"
        icono={Trash2}
        monto={q(Number(it.total) || 0)}
        texto={`${it.cantidad} × ${it.nombreProducto}. ${it.idProducto === 'item-manual' ? 'Se descuenta este cargo del total de la mesa.' : `${it.cantidad === 1 ? 'La unidad vuelve' : `Las ${it.cantidad} unidades vuelven`} al inventario.`}`}
        confirmar="Quitar de la cuenta"
        ocupado={quitando}
        onAtras={() => setPagina('cuenta')}
        onConfirmar={() => quitar(it)}
      />
    );
  }

  return (
    <HojaMovil
      open={p.isOpen}
      onOpenChange={abrir}
      icono={ShoppingBag}
      titulo={`Consumo de ${nombre}`}
      sub={mesa?.nombreCliente || 'Productos y cargos'}
      pie={pie}
      bloqueada={p.processingConsumption || quitando}
      pagina={contenidoPagina ? { contenido: contenidoPagina, alto, onAtras: () => { if (!quitando) setPagina(typeof pagina === 'object' ? 'cuenta' : null); } } : undefined}
    >
      <div className="space-y-4">
        <Segmentado opciones={['Productos', 'Cargo manual']} valor={p.isConsumoManual ? 'Cargo manual' : 'Productos'} onChange={(v) => p.setIsConsumoManual(v === 'Cargo manual')} />

        {p.isConsumoManual ? (
          <CargoManual p={p} />
        ) : (
          <>
            <label className="h-11 rounded-full border border-[#DCE3EE] bg-[#EDF1F7] focus-within:bg-white focus-within:border-[#0B7C77] focus-within:shadow-[0_0_0_3px_rgba(11,124,119,0.15)] flex items-center gap-2 px-4 transition-colors">
              <Search className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} enterKeyHint="search" placeholder={p.isLoadingProductos ? 'Cargando productos…' : 'Buscar producto'} className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
              {busqueda && (
                <button type="button" aria-label="Borrar búsqueda" onClick={() => setBusqueda('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white flex items-center justify-center"><X className="h-3 w-3" strokeWidth={3} /></button>
              )}
            </label>

            {lista.hay === 0 ? (
              <div className="py-8 text-center space-y-1">
                <Package className="h-8 w-8 mx-auto text-[#B7C1D1]" />
                <p className="text-[14px] font-semibold">{busqueda ? `Sin resultados para «${busqueda}»` : 'No hay productos'}</p>
                <p className="text-[13px] text-[#5A6B85]">Pruebe otro nombre o agregue un cargo manual.</p>
              </div>
            ) : (
              <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6] overflow-hidden">
                {lista.filas.map((x) => <FilaProducto key={x.id} x={x} enCuenta={cuenta.filter((i) => i.idProducto === x.id).reduce((s, i) => s + i.cantidad, 0)} onClick={() => elegir(x)} />)}
              </div>
            )}
            {lista.resto > 0 && <p className="text-center text-[12.5px] text-[#5A6B85]">{lista.resto} productos más. Escriba para encontrarlos.</p>}
          </>
        )}
      </div>
    </HojaMovil>
  );
}

function Stock({ x }: { x: Producto }) {
  const n = x.existencia ?? 0;
  if (n <= 0) return <span className="text-[#C0392B] font-semibold">Agotado</span>;
  if (x.existenciaMinima != null && n <= x.existenciaMinima) return <span className="text-[#B26A00] font-semibold">Quedan {n}</span>;
  return <span>{n} en stock</span>;
}

function FilaProducto({ x, enCuenta, onClick }: { x: Producto; enCuenta: number; onClick: () => void }) {
  const agotado = (x.existencia ?? 0) <= 0;
  return (
    <button type="button" onClick={onClick} disabled={agotado} className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left active:bg-[#F4F7FB] disabled:opacity-55">
      <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] text-[#1E3762] flex items-center justify-center text-[13px] font-bold">
        {x.nombre.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
      </span>
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold truncate">{x.nombre}</span>
        <span className="block text-[12.5px] text-[#5A6B85] mt-0.5">
          <Stock x={x} />{!!x.preparaciones?.length && ' · con preparaciones'}
        </span>
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className="block text-[15px] font-bold tabular-nums">{q(x.precioVenta ?? 0)}</span>
        {enCuenta > 0 && <span className="block text-[11.5px] font-semibold text-[#0B7C77]">{enCuenta} en cuenta</span>}
      </span>
      <span className="h-8 w-8 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] flex items-center justify-center"><Plus className="h-4 w-4" strokeWidth={2.6} /></span>
    </button>
  );
}

function Cabecera({ atras, titulo, descripcion, onAtras, deshabilitado }: { atras: string; titulo: string; descripcion: string; onAtras: () => void; deshabilitado?: boolean }) {
  return (
    <div className="shrink-0 px-4 pt-1 pb-2">
      <div className="relative flex items-center justify-center h-8">
        <button type="button" disabled={deshabilitado} onClick={onAtras} className="absolute left-0 -ml-1 flex items-center text-[16px] text-[#0B7C77] disabled:opacity-40">
          <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />{atras}
        </button>
        <DialogTitle className="max-w-[55%] truncate text-[16px] font-semibold">{titulo}</DialogTitle>
        <DialogDescription className="sr-only">{descripcion}</DialogDescription>
      </div>
    </div>
  );
}

function Contador({ valor, onCambio, max }: { valor: number; onCambio: (n: number) => void; max: number }) {
  const btn = 'h-11 w-11 rounded-full bg-[#EDF1F7] text-[#14284B] flex items-center justify-center active:bg-[#DCE3EE] disabled:opacity-35';
  return (
    <div className="flex items-center justify-center gap-6">
      <button type="button" aria-label="Menos" disabled={valor <= 1} onClick={() => onCambio(valor - 1)} className={btn}><Minus className="h-5 w-5" /></button>
      <span className="w-12 text-center text-[30px] font-bold tabular-nums">{valor}</span>
      <button type="button" aria-label="Más" disabled={valor >= max} onClick={() => onCambio(valor + 1)} className={btn}><Plus className="h-5 w-5" /></button>
    </div>
  );
}

function FichaProducto({ p, onAtras, onAgregar }: { p: ConsumptionDialogProps; onAtras: () => void; onAgregar: () => void }) {
  const x = p.productoConsumoSeleccionado as Producto;
  const preps = x.preparaciones ?? [];
  const prep = p.preparacionSeleccionada && p.preparacionSeleccionada !== 'base' ? (p.preparacionSeleccionada as Preparacion) : null;
  const precio = prep ? prep.precioVenta : x.precioVenta ?? 0;
  const cant = Number(p.cantidadConsumo) || 1;
  const stock = Math.max(1, x.existencia ?? 0);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F7FB]">
      <Cabecera atras="Productos" titulo={x.nombre} descripcion="Elija la cantidad y agréguela a la cuenta." onAtras={onAtras} deshabilitado={p.procesandoAnadir} />
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 space-y-4">
        <div className="text-center pt-1">
          <p className="text-[30px] leading-tight font-bold tabular-nums tracking-[-0.02em]">{q(precio)}</p>
          <p className="text-[13px] text-[#5A6B85]"><Stock x={x} /></p>
        </div>

        {preps.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-[13px] font-semibold text-[#5A6B85] px-1">Preparación</h3>
            <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6] overflow-hidden">
              {[{ nombre: 'Sola', precioVenta: x.precioVenta ?? 0, base: true }, ...preps.map((r) => ({ ...r, base: false }))].map((r) => {
                const activo = r.base ? !prep : prep?.nombre === r.nombre;
                return (
                  <button key={r.nombre} type="button" onClick={() => p.setPreparacionSeleccionada(r.base ? 'base' : (preps.find((z) => z.nombre === r.nombre) ?? null))} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-[#F4F7FB]">
                    <span className="flex-1 text-[15px] font-medium">{r.nombre}</span>
                    <span className="text-[14px] tabular-nums text-[#5A6B85]">{q(r.precioVenta)}</span>
                    <span className={cn('h-[22px] w-[22px] rounded-full flex items-center justify-center', activo ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C5CFDD]')}>{activo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] px-4 py-4 space-y-2">
          <p className="text-center text-[13px] font-semibold text-[#5A6B85]">Cantidad</p>
          <Contador valor={cant} onCambio={p.setCantidadConsumo} max={stock} />
          {cant >= stock && (x.existencia ?? 0) > 0 && <p className="text-center text-[12.5px] text-[#B26A00]">Es todo lo que hay en stock.</p>}
        </section>
      </div>
      <div className="shrink-0 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#E6EBF2] bg-white">
        <button type="button" disabled={p.procesandoAnadir} onClick={onAgregar} className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60">
          {p.procesandoAnadir ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" strokeWidth={2.6} />} Agregar {q(precio * cant)}
        </button>
      </div>
    </div>
  );
}

function CargoManual({ p }: { p: ConsumptionDialogProps }) {
  const [precio, setPrecio] = useState(p.precioConsumoManual === '' ? '' : String(p.precioConsumoManual));
  const cant = Number(p.cantidadConsumo) || 1;
  const listo = p.descripcionConsumoManual.trim() && Number(p.precioConsumoManual) > 0;
  const campo = 'w-full bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]';
  return (
    <div className="space-y-4">
      <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6]">
        <label className="flex items-center gap-3 px-4 h-12">
          <span className="w-[86px] shrink-0 text-[14px] text-[#5A6B85]">Descripción</span>
          <input value={p.descripcionConsumoManual} onChange={(e) => p.setDescripcionConsumoManual(e.target.value)} placeholder="Ej. Bolsa de hielo" enterKeyHint="next" className={campo} />
        </label>
        <label className="flex items-center gap-3 px-4 h-12">
          <span className="w-[86px] shrink-0 text-[14px] text-[#5A6B85]">Precio</span>
          <span className="text-[16px] font-semibold text-[#5A6B85]">Q</span>
          <input
            value={precio}
            inputMode="decimal"
            enterKeyHint="done"
            placeholder="0.00"
            onFocus={(e) => e.target.setSelectionRange(0, e.target.value.length)}
            onChange={(e) => {
              const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
              setPrecio(t);
              p.setPrecioConsumoManual(t === '' || t === '.' ? '' : Number(t));
            }}
            className={cn(campo, 'tabular-nums')}
          />
        </label>
      </div>
      <section className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] px-4 py-4 space-y-2">
        <p className="text-center text-[13px] font-semibold text-[#5A6B85]">Cantidad</p>
        <Contador valor={cant} onCambio={p.setCantidadConsumo} max={999} />
      </section>
      <button type="button" disabled={!listo} onClick={() => { p.onAddConsumo(); setPrecio(''); }} className="w-full h-12 rounded-full bg-[#E1F3F2] text-[#0B7C77] text-[15px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45">
        <ReceiptText className="h-[18px] w-[18px]" /> Agregar cargo{listo ? ` ${q(cant * Number(p.precioConsumoManual))}` : ''}
      </button>
    </div>
  );
}

function PaginaCuenta({ items, total, nombre, onAtras, onQuitar }: { items: any[]; total: number; nombre: string; onAtras: () => void; onQuitar: (i: any) => void }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F7FB]">
      <Cabecera atras="Productos" titulo="En la cuenta" descripcion={`Consumos de ${nombre}.`} onAtras={onAtras} />
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 space-y-4">
        <div className="text-center pt-1">
          <p className="text-[13px] text-[#5A6B85]">Consumo de {nombre}</p>
          <p className="text-[34px] leading-tight font-bold tabular-nums tracking-[-0.02em]">{q(total)}</p>
        </div>
        {items.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-[#5A6B85]">Todavía no hay consumos.</p>
        ) : (
          <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6] overflow-hidden">
            {items.map((i, k) => (
              <div key={i.id || k} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className="h-9 min-w-9 px-1.5 shrink-0 rounded-full bg-[#EDF1F7] text-[13px] font-bold tabular-nums flex items-center justify-center">{i.cantidad}×</span>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[14.5px] font-semibold truncate">{i.nombreProducto}</span>
                  <span className="block text-[12px] text-[#5A6B85]">{i.idProducto === 'item-manual' ? 'Cargo manual' : `${q(Number(i.precioUnitario) || 0)} c/u`} · {hora(i.fechaAgregado)}</span>
                </span>
                <span className="text-[14.5px] font-bold tabular-nums">{q(Number(i.total) || 0)}</span>
                <button type="button" aria-label={`Quitar ${i.nombreProducto}`} onClick={() => onQuitar(i)} className="h-8 w-8 shrink-0 rounded-full bg-[#FBE3E0] text-[#C0392B] flex items-center justify-center active:brightness-95">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="text-center text-[12.5px] text-[#5A6B85]">Los cambios quedan en la mesa al tocar Guardar.</p>
      </div>
    </div>
  );
}
