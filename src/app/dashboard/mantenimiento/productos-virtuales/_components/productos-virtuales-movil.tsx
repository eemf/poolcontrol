'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Plus, Sparkles, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil, Interruptor, Opciones, Seccion } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Contador } from '@/app/dashboard/mantenimiento/productos/_components/formulario-producto-movil';
import type { useProductosVirtuales, ProductoVirtualConDocId } from '../_hooks/use-productos-virtuales';

type H = ReturnType<typeof useProductosVirtuales>;

/** Productos virtuales (servicios, tiempo de juego, recargas) en el teléfono: lista con lupa y una hoja para crear o editar. */
export function ProductosVirtualesMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const lista = h.productosFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Nombre del producto…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Prod. virtuales</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={() => { h.setEditingProduct(null); h.setIsModalOpen(true); }}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nuevo</button>
        </div>
      )}

      {!h.cargando && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={Sparkles} titulo={h.searchTerm ? 'Sin resultados' : 'Sin productos virtuales'} texto={h.searchTerm ? `Ninguno con «${h.searchTerm}».` : 'Toca Nuevo para agregar uno.'} />
          : lista.slice(0, cuantos).map((p) => <Fila key={p.docId} p={p} onClick={() => h.setEditingProduct(p)} />)}
      </div>
      {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <Formulario h={h} />

      <HojaMovil open={!!h.productToDelete} onOpenChange={(o) => !o && !h.loading && h.setProductToDelete(null)} titulo={`¿Eliminar ${h.productToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDelete, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Ya no aparecerá en ventas ni en compras. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Fila({ p, onClick }: { p: ProductoVirtualConDocId; onClick: () => void }) {
  const donde = [p.incluirEnPOS && 'ventas', p.incluirEnCompras && 'compras'].filter(Boolean).join(' y ');
  return (
    <button type="button" onClick={onClick} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15.5px] font-semibold truncate">{p.nombre}</span>
        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">
          {donde ? `En ${donde}` : <span className="text-[#B26A00]">No aparece en ventas ni compras</span>}
        </span>
      </span>
      <span className="text-[15.5px] font-bold tabular-nums shrink-0">{q(p.precioVenta)}</span>
    </button>
  );
}

function Formulario({ h }: { h: H }) {
  const f = h.form;
  const editando = h.editingProduct;
  const abierto = h.isModalOpen || !!editando;
  const cerrar = () => { h.setIsModalOpen(false); h.setEditingProduct(null); };
  return (
    <HojaMovil open={abierto} onOpenChange={(o) => !o && cerrar()} titulo={editando ? 'Editar producto virtual' : 'Nuevo producto virtual'} sub={editando ? `#${editando.idProductoVirtual}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar producto', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() || f.precioVenta === '' }}>
      <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Nombre (ej. Hora de mesa)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />

      <div className="shrink-0 rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
        <FilaMonto etiqueta="Precio de venta" valor={f.precioVenta} onCambio={f.setPrecioVenta} />
        <Contador etiqueta="Existencia" valor={f.existencia} onCambio={f.setExistencia} />
      </div>

      <Seccion titulo="Aparece en">
        <div className="space-y-2">
          <Interruptor titulo="Ventas" sub="Se puede buscar y cobrar en el punto de venta" activo={f.incluirEnPOS} onChange={f.setIncluirEnPOS} />
          <Interruptor titulo="Compras" sub="Se puede agregar al registrar una compra" activo={f.incluirEnCompras} onChange={f.setIncluirEnCompras} />
        </div>
      </Seccion>

      <Seccion titulo="Palabra para buscarlo" ayuda="Opcional. Si la dejas vacía se busca por el nombre.">
        <input value={f.codigoBusqueda} onChange={(e) => f.setCodigoBusqueda(e.target.value)} placeholder="Ej. hora"
          className="w-full h-12 rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 text-[16px] outline-none focus:ring-[#0B7C77] placeholder:text-[#8A97AB]" />
      </Seccion>

      {editando && (
        <button type="button" onClick={() => { h.setProductToDelete(editando); cerrar(); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar producto</button>
      )}
    </HojaMovil>
  );
}
