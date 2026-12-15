'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { ClipboardCheck, History, Package, Search, X } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { PermissionGuard } from '@/components/permission-guard';
import type { ProductoConAjuste, useInventario } from '../_hooks/use-inventario';
import { HojaRevision } from './revision-movil';
import { HojaHistorialInventario } from '../historial/_components/historial-inventario-movil';
import { BUSCADOR } from '@/components/movil/campos';

type I = ReturnType<typeof useInventario>;
const PASO = 20;
const ORDENES = [['nombre-asc', 'Nombre (A-Z)'], ['nombre-desc', 'Nombre (Z-A)'], ['stock-asc', 'Menos existencia primero'], ['stock-desc', 'Más existencia primero']] as const;
export const esBajo = (p: ProductoConAjuste) => p.existenciaMinima !== undefined && p.existencia <= p.existenciaMinima;
/** Botón ancho fijo justo encima de la barra inferior del teléfono (la página deja espacio abajo para no tapar filas). */
export const PEGADO = 'fixed z-20 inset-x-0 px-5 pt-6 pb-1 bg-gradient-to-t from-white from-60% to-white/0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))]';

/**
 * Inventario en el teléfono (opción A): resumen, buscador, ubicaciones y orden, y los productos en filas con la
 * existencia grande a la derecha (ámbar si está bajo el mínimo). «Hacer revisión» abre el conteo físico en una hoja. Usa el hook del escritorio.
 */
export function InventarioMovil({ inv }: { inv: I }) {
  const [historial, setHistorial] = useState(false);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  // En el teléfono no hay paginación: se muestran de 20 en 20 con «Ver más».
  useEffect(() => { inv.setItemsPerPage(PASO); }, [inv.filtro, inv.ubicacionFiltro]); // eslint-disable-line react-hooks/exhaustive-deps

  const bajos = inv.productosAjuste.filter(esBajo).length;
  const lista = inv.paginatedProductos;
  const ubic = [['todas', 'Todas'], ...inv.ubicacionesDisponibles.map((u) => [u, u.charAt(0).toUpperCase() + u.slice(1)]), ['sin_ubicacion', 'Sin ubicación']];

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[13rem] text-[#14284B] antialiased')}>
      <div className="flex items-center gap-3">
        <h1 className={cn(TITULO, 'flex-1')}>Inventario</h1>
        <button type="button" onClick={() => setHistorial(true)} aria-label="Historial de revisiones" className="h-10 w-10 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]">
          <History className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </button>
      </div>
      <HojaHistorialInventario open={historial} onOpenChange={setHistorial} />
      <p className="mt-1 flex gap-4 text-[13.5px] text-[#5A6B85]">
        <span><b className="text-[#14284B]">{inv.productosAjuste.length}</b> productos</span>
        {bajos > 0 && <span className="text-[#B26A00]"><b>{bajos}</b> bajo el mínimo</span>}
      </p>

      <label className={cn(BUSCADOR, 'mt-3')}>
        <Search className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
        <input value={inv.filtro} onChange={(e) => inv.setFiltro(e.target.value)} enterKeyHint="search" placeholder="Buscar producto"
          className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
        {inv.filtro && <button type="button" aria-label="Borrar búsqueda" onClick={() => inv.setFiltro('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white grid place-items-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
      </label>

      <div className="mt-3 -mx-5 px-5 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {ubic.map(([v, t]) => (
          <button key={v} type="button" onClick={() => inv.setUbicacionFiltro(v)}
            className={cn('h-9 px-4 shrink-0 rounded-full text-[14px] font-semibold', inv.ubicacionFiltro === v ? 'bg-[#14284B] text-white' : 'bg-[#F1F4F8] text-[#5A6B85]')}>
            {t}
          </button>
        ))}
      </div>

      <label className="mt-3 self-start relative text-[13px] font-medium text-[#5A6B85]">
        {ORDENES.find(([v]) => v === inv.orden)?.[1]} ▾
        <select value={inv.orden} onChange={(e) => inv.setOrden(e.target.value)} aria-label="Orden" className="absolute inset-0 opacity-0">
          {ORDENES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </label>

      {inv.isLoading ? (
        <EsqueletoLista className="mt-1" />
      ) : lista.length === 0 ? (
        <Vacio icono={Package} titulo="Ningún producto coincide" texto="Pruebe con otro nombre o ubicación." />
      ) : (
        <div className="divide-y divide-[#EEF1F6]">
          {lista.map((p) => <Fila key={p.id} p={p} />)}
        </div>
      )}
      {inv.totalItems > lista.length && (
        <button type="button" onClick={() => inv.setItemsPerPage(inv.itemsPerPage + PASO)} className="mt-3 w-full h-11 shrink-0 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
          Ver {Math.min(PASO, inv.totalItems - lista.length)} más
        </button>
      )}

      <PermissionGuard permission="inventario.revisar">
          <div className={PEGADO}>
            <button type="button" onClick={inv.iniciarModoRevision} className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(11,124,119,0.3)] active:scale-[0.98] transition">
              <ClipboardCheck className="h-5 w-5" /> Hacer revisión
            </button>
          </div>
        <HojaRevision inv={inv} />
      </PermissionGuard>
    </div>
  );
}

function Fila({ p }: { p: ProductoConAjuste }) {
  const bajo = esBajo(p);
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[16px] font-semibold truncate">{p.nombre}</span>
        <span className={cn('block text-[13px] mt-0.5 truncate', bajo ? 'text-[#B26A00]' : 'text-[#8A97AB]')}>
          {[p.ubicacion?.trim() || 'Sin ubicación', `mínimo ${p.existenciaMinima || 0}`].join(' · ')}
        </span>
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className={cn('block text-[19px] font-extrabold tabular-nums', bajo && 'text-[#B26A00]')}>{p.existencia ?? 0}</span>
        {bajo && <span className="block text-[12px] text-[#B26A00]">bajo</span>}
      </span>
    </div>
  );
}
