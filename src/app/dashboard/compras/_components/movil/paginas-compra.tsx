'use client';

import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DialogTitle } from '@/components/ui/dialog';
import { ChevronLeft, Minus, Plus, Search, Trash2, X } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import type { Compra, ItemCompra, Producto } from '@/lib/tipos';
import { BUSCADOR, CAMPO, LISTA } from '@/components/movil/campos';
import { MontoGrande } from '@/components/movil/monto-grande';

const toDate = (f: any): Date => (typeof f?.toDate === 'function' ? f.toDate() : new Date(f));

/** Encabezado de una página interna de la hoja: atrás y título. */
export function Cabecera({ titulo, sub, derecha, onAtras }: { titulo: string; sub?: string; derecha?: React.ReactNode; onAtras: () => void }) {
  return (
    <div className="shrink-0 flex items-center gap-1 pl-2 pr-5 pt-1 pb-3">
      <button type="button" onClick={onAtras} aria-label="Atrás" className="h-10 w-10 shrink-0 rounded-full grid place-items-center active:bg-[#E3E8F0]"><ChevronLeft className="h-6 w-6" /></button>
      <div className="flex-1 min-w-0 leading-tight">
        <DialogTitle className="text-[18px] font-bold text-[#14284B] truncate">{titulo}</DialogTitle>
        {sub && <p className="text-[13px] text-[#5A6B85] truncate">{sub}</p>}
      </div>
      {derecha}
    </div>
  );
}

export function CampoBuscar({ valor, onCambio, placeholder, autoFocus }: { valor: string; onCambio: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <label className={cn(BUSCADOR, 'mx-5 mb-2 shrink-0')}>
      <Search className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
      <input value={valor} onChange={(e) => onCambio(e.target.value)} placeholder={placeholder} enterKeyHint="search" autoFocus={autoFocus}
        className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
      {valor && <button type="button" aria-label="Borrar" onClick={() => onCambio('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white grid place-items-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
    </label>
  );
}

/** Cantidad con − y + en una píldora (estilo de los campos); `max` limita y avisa cuando se pasa. */
export function CampoCantidad({ valor, onCambio, max }: { valor: number; onCambio: (n: number) => void; max?: number }) {
  const pasa = max !== undefined && valor > max;
  return (
    <div>
      <p className="pb-1.5 text-[13px] font-medium text-[#5A6B85]">Cantidad</p>
      <div className="h-12 rounded-full bg-[#F4F7FB] flex items-center px-1">
        <button type="button" aria-label="Menos" disabled={valor <= 1} onClick={() => onCambio(valor - 1)} className="h-10 w-10 rounded-full bg-white grid place-items-center disabled:opacity-40 active:bg-[#E3E8F0]"><Minus className="h-4 w-4" /></button>
        <input inputMode="numeric" value={valor} aria-label="Cantidad" onFocus={(e) => e.target.select()} onChange={(e) => onCambio(Math.max(0, parseInt(e.target.value.replace(/\D/g, '') || '0', 10)))}
          className={cn('flex-1 min-w-0 text-center bg-transparent text-[18px] font-bold tabular-nums outline-none', pasa && 'text-[#C0392B]')} />
        <button type="button" aria-label="Más" disabled={max !== undefined && valor >= max} onClick={() => onCambio(valor + 1)} className="h-10 w-10 rounded-full bg-white grid place-items-center disabled:opacity-40 active:bg-[#E3E8F0]"><Plus className="h-4 w-4" /></button>
      </div>
      {max !== undefined && <p className={cn('mt-1.5 text-[12.5px]', pasa ? 'text-[#C0392B] font-semibold' : 'text-[#8A97AB]')}>{pasa ? `Solo hay ${max} disponibles` : `${max} disponibles`}</p>}
    </div>
  );
}

/** Costo con dos decimales (lo que se ve y se cobra). */
export const dos = (n: number) => Math.round(n * 100) / 100;

export const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Elegir proveedor: lista con búsqueda; si no existe, se crea con el nombre escrito. */
export function ElegirProveedor({ opciones, valor, onElegir, onCrear, onBorrar, onAtras, titulo = 'Proveedor' }: {
  titulo?: string;
  opciones: { value: string; label: string }[]; valor: string; onElegir: (id: string) => void;
  onCrear: (nombre: string) => Promise<string | null | undefined | void>; onBorrar: (o: { value: string; label: string }) => void; onAtras: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [creando, setCreando] = useState(false);
  const lista = opciones.filter((o) => norm(o.label).includes(norm(texto)));
  const exacto = opciones.some((o) => norm(o.label) === norm(texto.trim()));
  const crear = async () => {
    setCreando(true);
    const id = await onCrear(texto.trim());
    setCreando(false);
    if (id) onElegir(id);
  };
  return (
    <>
      <Cabecera titulo={titulo} onAtras={onAtras} />
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar o escribir uno nuevo…" />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
        <div className={LISTA}>
          {texto.trim() && !exacto && (
            <button type="button" disabled={creando} onClick={crear} className="w-full px-4 py-3.5 flex items-center gap-3 text-left text-[#0B7C77] font-semibold active:bg-[#F4F7FB]">
              <Plus className="h-5 w-5" />{creando ? 'Creando…' : `Crear «${texto.trim()}»`}
            </button>
          )}
          {lista.map((o) => (
            <div key={o.value} className="flex items-center">
              <button type="button" onClick={() => onElegir(o.value)} className={cn('flex-1 min-w-0 px-4 py-3.5 text-left text-[15.5px] font-semibold truncate active:bg-[#F4F7FB]', o.value === valor && 'text-[#0B7C77]')}>{o.label}</button>
              <button type="button" aria-label={`Eliminar ${o.label}`} onClick={() => onBorrar(o)} className="h-10 w-10 mr-1.5 rounded-full grid place-items-center text-[#B7C1D1] active:text-[#C0392B]"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          {!lista.length && !texto.trim() && <p className="px-4 py-6 text-center text-[14px] text-[#8A97AB]">Escribe el nombre para crear el primero.</p>}
        </div>
      </div>
    </>
  );
}

/** Agregar a la compra: un producto del inventario (cantidad y costo) o un gasto directo. */
export function AgregarItem({ productos, compras, proveedorId, editandoId, onAgregar, onAtras }: {
  productos: (Producto & { docId: string })[]; compras: (Compra & { docId: string })[]; proveedorId: string; editandoId?: string;
  onAgregar: (it: ItemCompra) => void; onAtras: () => void;
}) {
  const [gasto, setGasto] = useState(false);
  const [texto, setTexto] = useState('');
  const [prod, setProd] = useState<(Producto & { docId: string }) | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [costo, setCosto] = useState<number | ''>('');

  // Precios anteriores de este producto con este proveedor (el más reciente primero).
  const historial = useMemo(() => {
    if (!prod) return [];
    const r: { id: number; fecha: Date; costo: number; cantidad: number }[] = [];
    for (const c of compras) {
      if (c.docId === editandoId || c.proveedorId !== proveedorId) continue;
      for (const it of c.items || []) if (it.tipo === 'producto' && it.productoId === prod.docId && it.costoUnitario != null) r.push({ id: c.idCompra, fecha: toDate(c.fecha), costo: Number(it.costoUnitario), cantidad: it.cantidad });
    }
    return r.slice(0, 4);
  }, [prod, compras, proveedorId, editandoId]);

  const elegir = (p: Producto & { docId: string }) => {
    setProd(p); setCantidad(1);
    setCosto(historialDe(p) ?? p.precioCompra ?? '');
  };
  const historialDe = (p: Producto & { docId: string }) => {
    for (const c of compras) {
      if (c.docId === editandoId || c.proveedorId !== proveedorId) continue;
      const it = (c.items || []).find((i) => i.tipo === 'producto' && i.productoId === p.docId && i.costoUnitario != null);
      if (it) return Number(it.costoUnitario);
    }
    return undefined;
  };

  const lista = productos.filter((p) => norm(p.nombre).includes(norm(texto))).slice(0, 60);
  const listo = gasto ? !!texto.trim() && Number(costo) > 0 : !!prod && cantidad > 0 && costo !== '' && Number(costo) >= 0;
  const agregar = () => {
    if (!listo) return;
    onAgregar(gasto
      ? { tipo: 'gasto', nombreProducto: texto.trim(), cantidad: 1, costoUnitario: Number(costo) }
      : { tipo: 'producto', productoId: prod!.docId, nombreProducto: prod!.nombre, cantidad, costoUnitario: Number(costo) });
  };
  const atras = prod ? () => setProd(null) : onAtras;

  return (
    <>
      <Cabecera titulo={prod ? prod.nombre : 'Agregar'} onAtras={atras} />
      {!prod && (
        <div className="mx-5 mb-3 shrink-0 grid grid-cols-2 p-1 rounded-full bg-[#E3E8F0]">
          {([[false, 'Producto'], [true, 'Gasto directo']] as const).map(([v, t]) => (
            <button key={t} type="button" onClick={() => { setGasto(v); setTexto(''); setCosto(''); }}
              className={cn('h-9 rounded-full text-[14px] font-semibold', gasto === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>{t}</button>
          ))}
        </div>
      )}

      {gasto ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 space-y-4">
          <label className="block">
            <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">Concepto</span>
            <input autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej. flete, hielo, reparación" enterKeyHint="next"
              className={CAMPO} />
          </label>
          <MontoGrande etiqueta="Monto" valor={costo} onCambio={setCosto} onListo={agregar} autoFocus={false} />
        </div>
      ) : !prod ? (
        <>
          <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar producto…" autoFocus />
          <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
            <div className={LISTA}>
              {lista.map((p) => (
                <button key={p.docId} type="button" onClick={() => elegir(p)} className="w-full px-4 py-3 flex items-center gap-3 text-left active:bg-[#F4F7FB]">
                  <span className="flex-1 min-w-0 text-[15.5px] font-semibold truncate">{p.nombre}</span>
                  <span className="text-[12.5px] text-[#8A97AB] tabular-nums shrink-0">{p.existencia} en existencia</span>
                </button>
              ))}
              {!lista.length && <p className="px-4 py-6 text-center text-[14px] text-[#8A97AB]">Ningún producto coincide.</p>}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 space-y-4">
          <CampoCantidad valor={cantidad} onCambio={setCantidad} />
          <MontoGrande key={prod.docId} etiqueta="Costo por unidad" valor={costo} onCambio={setCosto} onListo={agregar} autoFocus={false} />
          {historial.length > 0 && (
            <div>
              <p className="text-[13px] font-semibold text-[#5A6B85] mb-1.5 px-1">Precios anteriores con este proveedor</p>
              <div className="flex flex-wrap gap-1.5">
                {historial.map((h, i) => (
                  <button key={i} type="button" onClick={() => setCosto(h.costo)}
                    className={cn('h-9 px-3 rounded-full text-[13.5px] font-semibold tabular-nums', costo === h.costo ? 'bg-[#0B7C77] text-white' : 'bg-[#F1F4F8]')}>
                    {q(h.costo)} <span className="font-normal opacity-70">· {format(h.fecha, 'd MMM', { locale: es })}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {(gasto || prod) && (
        <div className="shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#E3E8F0] bg-white">
          <button type="button" disabled={!listo} onClick={agregar} className="w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold disabled:opacity-40">
            Agregar{listo ? ` · ${q((gasto ? 1 : cantidad) * Number(costo))}` : ''}
          </button>
        </div>
      )}
    </>
  );
}
