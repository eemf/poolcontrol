'use client';

import React, { useState } from 'react';
import { ChevronRight, MapPin, Minus, Plus, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { MontoGrande } from '@/components/movil/monto-grande';
import { ElegirProveedor } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { EditarPreparacion } from './preparacion-movil';
import type { useCatalogoProductos } from '../_hooks/use-catalogo-productos';
import { CAMPO, GRUPO } from '@/components/movil/campos';

type H = ReturnType<typeof useCatalogoProductos>;
type Pagina = { tipo: 'ubicacion' } | { tipo: 'prep'; i: number | null } | null;
const tituloSec = 'text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5';
const etiqueta = 'block pb-1.5 text-[13px] font-medium text-[#5A6B85]';

/** Hoja para crear o editar un producto: nombre, precios con la ganancia, existencia, ubicación y preparaciones. */
export function FormularioProductoMovil({ h }: { h: H }) {
  const f = h.form;
  const editando = h.editingProduct;
  const [pagina, setPagina] = useState<Pagina>(null);
  const abierto = h.isModalOpen || !!editando;
  const cerrar = () => { setPagina(null); h.setIsModalOpen(false); h.setEditingProduct(null); };
  const venta = Number(f.precioVenta) || 0, compra = Number(f.precioCompra) || 0;
  const ganancia = venta - compra;
  const listo = f.nombre.trim() && f.precioVenta !== '' && f.existencia !== '';

  const contenidoPagina = pagina?.tipo === 'ubicacion' ? (
    <ElegirProveedor titulo="Ubicación" opciones={h.ubicacionesDisponibles.map((u) => ({ value: u, label: u }))} valor={f.ubicacion}
      onElegir={(u) => { f.setUbicacion(u); setPagina(null); }} onCrear={async (n) => { await h.agregarUbicacion(n); setPagina(null); }}
      onBorrar={(o) => h.eliminarUbicacion(o.value)} onAtras={() => setPagina(null)} />
  ) : pagina?.tipo === 'prep' ? (
    <EditarPreparacion inicial={pagina.i === null ? null : f.preparaciones[pagina.i]} productos={h.productosConDocId.filter((p) => p.docId !== editando?.docId)}
      onAtras={() => setPagina(null)}
      onQuitar={pagina.i === null ? undefined : () => { f.setPreparaciones(f.preparaciones.filter((_, j) => j !== pagina.i)); setPagina(null); }}
      onListo={(p) => { f.setPreparaciones(pagina.i === null ? [...f.preparaciones, p] : f.preparaciones.map((x, j) => (j === pagina.i ? p : x))); setPagina(null); }} />
  ) : null;

  return (
    <HojaMovil open={abierto} onOpenChange={(o) => !o && cerrar()} titulo={editando ? 'Editar producto' : 'Nuevo producto'} sub={editando ? `#${editando.idProducto}` : undefined}
      pagina={contenidoPagina ? { contenido: contenidoPagina, onAtras: () => setPagina(null) } : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar producto', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !listo }}>
      <label className="block">
        <span className={etiqueta}>Nombre</span>
        <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Ej. Cerveza Gallo" autoFocus={!editando} enterKeyHint="next" className={CAMPO} />
      </label>

      <div>
        <div className="grid grid-cols-2 gap-3">
          <MontoGrande etiqueta="Precio de venta" valor={f.precioVenta} onCambio={f.setPrecioVenta} autoFocus={false} />
          <MontoGrande etiqueta="Precio de compra" valor={f.precioCompra} onCambio={f.setPrecioCompra} autoFocus={false} />
        </div>
        {venta > 0 && compra > 0 && (
          <p className={cn('mt-1.5 px-1 text-[13px] font-semibold tabular-nums', ganancia < 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]')}>
            {ganancia < 0 ? `Pierdes ${q(-ganancia)} por unidad` : `Ganas ${q(ganancia)} por unidad (${Math.round((ganancia / venta) * 100)}%)`}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CampoNumero etiqueta="Existencia" valor={f.existencia} onCambio={f.setExistencia} />
        <CampoNumero etiqueta="Avisar cuando queden" valor={f.existenciaMinima} onCambio={f.setExistenciaMinima} />
      </div>

      <div>
        <p className={etiqueta}>Ubicación</p>
        <button type="button" onClick={() => setPagina({ tipo: 'ubicacion' })} className="w-full h-12 pl-4 pr-3 rounded-full bg-[#F4F7FB] flex items-center gap-3 text-[16px] text-left active:bg-[#E9EEF5]">
          <MapPin className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
          <span className={cn('flex-1 truncate', f.ubicacion ? 'font-semibold' : 'text-[#8A97AB]')}>{f.ubicacion || 'Ninguna'}</span>
          <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
        </button>
      </div>

      <div>
        <p className={etiqueta}>Preparaciones</p>
        {f.preparaciones.length > 0 && <div className={cn(GRUPO, 'mb-2')}>
          {f.preparaciones.map((p, i) => (
            <button key={`${p.nombre}-${i}`} type="button" onClick={() => setPagina({ tipo: 'prep', i })} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-[#E9EEF5]">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold truncate">{p.nombre}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">
                  {p.ingredientes?.length ? `Descuenta ${p.ingredientes.length} ${p.ingredientes.length === 1 ? 'producto' : 'productos'}` : 'No descuenta otros productos'}
                </span>
              </span>
              <span className="text-[15px] font-bold tabular-nums">{q(p.precioVenta)}</span>
              <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
            </button>
          ))}
        </div>}
        <button type="button" onClick={() => setPagina({ tipo: 'prep', i: null })}
          className="w-full h-12 rounded-full border-2 border-dashed border-[#C9D3E1] text-[#0B7C77] text-[15px] font-semibold inline-flex items-center justify-center gap-2 active:bg-[#F2FAF9]">
          <Plus className="h-5 w-5" />Agregar preparación
        </button>
        <p className="mt-1.5 px-1 text-[12.5px] text-[#8A97AB]">Otra forma de vender este producto con su propio precio, por ejemplo una michelada.</p>
      </div>

      {editando && (
        <button type="button" onClick={() => { h.setProductToDelete(editando); cerrar(); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar producto</button>
      )}
    </HojaMovil>
  );
}

/** Número entero en una píldora con − y +, y la etiqueta arriba. */
export function CampoNumero({ etiqueta: e, valor, onCambio }: { etiqueta: string; valor: number | ''; onCambio: (v: number | '') => void }) {
  const n = Number(valor) || 0;
  return (
    <div>
      <p className={etiqueta}>{e}</p>
      <div className="h-12 rounded-full bg-[#F4F7FB] flex items-center px-1">
        <button type="button" aria-label={`${e}: menos`} onClick={() => onCambio(Math.max(0, n - 1))} className="h-10 w-10 shrink-0 rounded-full bg-white grid place-items-center active:bg-[#E3E8F0]"><Minus className="h-4 w-4" /></button>
        <input value={valor} onChange={(ev) => { const t = ev.target.value.replace(/\D/g, ''); onCambio(t === '' ? '' : Number(t)); }} inputMode="numeric" placeholder="0"
          onFocus={(ev) => ev.target.select()} aria-label={e}
          className="flex-1 min-w-0 bg-transparent text-center text-[18px] font-bold tabular-nums outline-none placeholder:text-[#C5CFDD]" />
        <button type="button" aria-label={`${e}: más`} onClick={() => onCambio(n + 1)} className="h-10 w-10 shrink-0 rounded-full bg-white grid place-items-center active:bg-[#E3E8F0]"><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/** Fila con número entero: menos, campo y más. */
export function Contador({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number | ''; onCambio: (v: number | '') => void }) {
  const n = Number(valor) || 0;
  return (
    <div className="flex items-center gap-2 pl-4 pr-2 min-h-[52px]">
      <span className="flex-1 text-[15px] font-semibold">{etiqueta}</span>
      <button type="button" aria-label={`${etiqueta}: menos`} onClick={() => onCambio(Math.max(0, n - 1))} className="h-8 w-8 rounded-full bg-white grid place-items-center active:bg-[#E3E8F0]"><Minus className="h-4 w-4" /></button>
      <input value={valor} onChange={(e) => { const t = e.target.value.replace(/\D/g, ''); onCambio(t === '' ? '' : Number(t)); }} inputMode="numeric" placeholder="0"
        onFocus={(e) => e.target.select()} aria-label={etiqueta}
        className="w-14 h-9 rounded-[10px] bg-white text-center text-[17px] font-bold tabular-nums outline-none focus:ring-2 focus:ring-[#0B7C77] placeholder:text-[#C5CFDD]" />
      <button type="button" aria-label={`${etiqueta}: más`} onClick={() => onCambio(n + 1)} className="h-8 w-8 rounded-full bg-white grid place-items-center active:bg-[#E3E8F0]"><Plus className="h-4 w-4" /></button>
    </div>
  );
}
