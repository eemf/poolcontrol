'use client';

import React, { useEffect, useState } from 'react';
import { ChevronRight, Plus, Truck, X } from '@/components/movil/iconos';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import type { useCompras } from '../../_hooks/use-compras';
import { AgregarItem, ElegirProveedor } from './paginas-compra';
import { abrirTeclado } from '@/app/dashboard/mesas/_components/buscador-cliente-movil';

type C = ReturnType<typeof useCompras>;

/** Nueva o editar compra en el teléfono: proveedor, lo que se compró y guardar; elegir y agregar van en páginas de la misma hoja. */
export function FormCompraMovil({ c }: { c: C }) {
  const [pagina, setPagina] = useState<'proveedor' | 'item' | null>(null);
  const abierta = c.isModalOpen;
  // Compra nueva: lo primero es elegir el proveedor.
  useEffect(() => { setPagina(abierta && !c.editingCompra && !c.proveedorSeleccionadoId ? 'proveedor' : null); }, [abierta]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = c.itemsEnCompra;
  const total = items.reduce((s, it) => s + it.cantidad * it.costoUnitario, 0);
  const proveedor = c.proveedores.find((p) => p.docId === c.proveedorSeleccionadoId)?.nombre;
  const opciones = c.proveedores.map((p) => ({ value: p.docId, label: p.nombre }));

  const contenido = pagina === 'proveedor' ? (
    <ElegirProveedor opciones={opciones} valor={c.proveedorSeleccionadoId} onCrear={c.handleCrearProveedor} onBorrar={c.handleRequestDeleteProveedor}
      onElegir={(id) => { if (!items.length) abrirTeclado(document.activeElement); c.setProveedorSeleccionadoId(id); setPagina(items.length ? null : 'item'); }}
      onAtras={() => (c.proveedorSeleccionadoId ? setPagina(null) : c.setIsModalOpen(false))} />
  ) : pagina === 'item' ? (
    <AgregarItem productos={c.productosConDocId} compras={c.comprasHistorialProveedor} proveedorId={c.proveedorSeleccionadoId} editandoId={c.editingCompra?.docId}
      onAgregar={(it) => { c.setItemsEnCompra([...items, it]); setPagina(null); }} onAtras={() => setPagina(null)} />
  ) : null;

  return (
    <HojaMovil open={abierta} onOpenChange={c.setIsModalOpen} icono={Truck} altoFijo="85dvh"
      titulo={c.editingCompra ? `Editar compra #${c.editingCompra.idCompra}` : 'Nueva compra'}
      sub="Lo que compres entra al inventario."
      pagina={contenido ? { contenido, onAtras: () => (pagina === 'proveedor' && !c.proveedorSeleccionadoId ? c.setIsModalOpen(false) : setPagina(null)) } : undefined}
      accion={{
        texto: items.length ? `${c.editingCompra ? 'Guardar cambios' : 'Guardar compra'} · ${q(total)}` : 'Agrega algo para guardar',
        onClick: () => c.handleSubmit({ preventDefault() {} } as React.FormEvent),
        cargando: c.loading, deshabilitada: !c.proveedorSeleccionadoId || !items.length,
      }}>
      <button type="button" onClick={() => setPagina('proveedor')} className="w-full h-12 pl-5 pr-3 rounded-full bg-[#F4F7FB] flex items-center gap-3 text-left active:bg-[#E9EEF5]">
        <span className="text-[13.5px] text-[#5A6B85]">Proveedor</span>
        <span className={proveedor ? 'flex-1 min-w-0 text-right text-[15.5px] font-semibold truncate' : 'flex-1 text-right text-[15.5px] font-semibold text-[#0B7C77]'}>{proveedor || 'Elegir'}</span>
        <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
      </button>

      <div>
        <p className="text-[13px] font-semibold text-[#5A6B85] mb-1 px-1">{items.length ? `Lo que compraste (${items.length})` : 'Lo que compraste'}</p>
        <div className="divide-y divide-[#EEF1F6]">
          {items.map((it, i) => (
            <div key={i} className="py-2.5 flex items-center gap-3">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold truncate">{it.nombreProducto}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums">{it.tipo === 'producto' ? `${it.cantidad} × ${q(it.costoUnitario)}` : 'Gasto directo'}</span>
              </span>
              <span className="text-[15px] font-bold tabular-nums">{q(it.cantidad * it.costoUnitario)}</span>
              <button type="button" aria-label={`Quitar ${it.nombreProducto}`} onClick={() => c.setItemsEnCompra(items.filter((_, j) => j !== i))}
                className="h-8 w-8 rounded-full bg-[#F1F4F8] grid place-items-center text-[#5A6B85] active:bg-[#FBE3E0] active:text-[#C0392B]"><X className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" disabled={!c.proveedorSeleccionadoId} onClick={(e) => { abrirTeclado(e.currentTarget); setPagina('item'); }}
          className="mt-2 w-full h-12 rounded-full border-2 border-dashed border-[#C9D3E1] text-[#0B7C77] text-[15px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 active:bg-[#F2FAF9]">
          <Plus className="h-5 w-5" />Agregar producto o gasto
        </button>
      </div>
    </HojaMovil>
  );
}
