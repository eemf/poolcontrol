'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { Package, Plus, SlidersHorizontal } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonIcono, BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { useCatalogoProductos, ProductoConDocId } from '../_hooks/use-catalogo-productos';

type H = ReturnType<typeof useCatalogoProductos>;
const bajo = (p: ProductoConDocId) => p.existencia <= (p.existenciaMinima || 0);
const ORDEN = [{ valor: 'name-asc', texto: 'A a Z' }, { valor: 'stock-asc', texto: 'Menos existencia' }, { valor: 'stock-desc', texto: 'Más existencia' }];

/** Productos en el teléfono: lista con lupa, Todos/Por acabarse y filtros de ubicación y orden; tocar uno lo abre para editar. */
export function ProductosMovil({ h, onNuevo }: { h: H; onNuevo: () => void }) {
  const [buscando, setBuscando] = useState(false);
  const [filtros, setFiltros] = useState(false);
  const [soloBajos, setSoloBajos] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const bajos = useMemo(() => h.productosFiltrados.filter(bajo).length, [h.productosFiltrados]);
  const lista = useMemo(() => (soloBajos ? h.productosFiltrados.filter(bajo) : h.productosFiltrados), [h.productosFiltrados, soloBajos]);
  useEffect(() => setCuantos(PASO), [lista]);
  const filtrado = h.ubicacionFiltro !== 'todas' || h.sortOrder !== 'name-asc';

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Nombre del producto…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Productos</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <BotonIcono icono={SlidersHorizontal} etiqueta="Filtros" onClick={() => setFiltros(true)} punto={filtrado} />
          <button type="button" onClick={onNuevo}
            className="h-9 pl-3 pr-3.5 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nuevo</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
        {([[false, 'Todos', 0], [true, 'Por acabarse', bajos]] as const).map(([v, t, n]) => (
          <button key={t} type="button" onClick={() => setSoloBajos(v)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold', soloBajos === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {t}
            {!!n && <span className="min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black bg-[#B26A00] text-white">{n}</span>}
          </button>
        ))}
      </div>

      {!h.cargando && lista.length > 0 && (
        <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}{h.ubicacionFiltro !== 'todas' && ` en ${h.ubicacionFiltro}`}</p>
      )}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={Package} titulo={h.searchTerm ? 'Sin resultados' : soloBajos ? 'Nada por acabarse' : 'Sin productos'}
              texto={h.searchTerm ? `Ningún producto con «${h.searchTerm}».` : soloBajos ? 'Todos tienen más de su existencia mínima.' : 'Toca Nuevo para agregar uno.'} />
          : lista.slice(0, cuantos).map((p) => <Fila key={p.docId} p={p} onClick={() => h.setEditingProduct(p)} />)}
      </div>
      {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <HojaMovil open={filtros} onOpenChange={setFiltros} titulo="Filtros"
        accion={filtrado ? { texto: 'Quitar filtros', onClick: () => { h.setUbicacionFiltro('todas'); h.setSortOrder('name-asc'); setFiltros(false); } } : undefined}>
        <div className="space-y-5">
          <Seccion titulo="Ubicación">
            <Opciones columnas={2} opciones={[{ valor: 'todas', texto: 'Todas' }, ...h.ubicacionesDisponibles.map((u) => ({ valor: u, texto: u }))]}
              valor={h.ubicacionFiltro} onChange={h.setUbicacionFiltro} />
          </Seccion>
          <Seccion titulo="Ordenar por">
            <Opciones columnas={1} opciones={ORDEN} valor={h.sortOrder} onChange={h.setSortOrder} />
          </Seccion>
        </div>
      </HojaMovil>

      <HojaMovil open={!!h.productToDelete} onOpenChange={(o) => !o && !h.loading && h.setProductToDelete(null)} titulo={`¿Eliminar ${h.productToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDelete, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Ya no aparecerá en ventas, compras ni inventario. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Fila({ p, onClick }: { p: ProductoConDocId; onClick: () => void }) {
  const prep = p.preparaciones?.length || 0;
  const sub = [p.ubicacion, prep && `${prep} ${prep === 1 ? 'preparación' : 'preparaciones'}`].filter(Boolean).join(' · ');
  return (
    <button type="button" onClick={onClick} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15.5px] font-semibold truncate">{p.nombre}</span>
        <span className={cn('block text-[12.5px] mt-0.5 truncate', bajo(p) ? 'text-[#B26A00] font-semibold' : 'text-[#8A97AB]')}>
          {bajo(p) ? `Quedan ${p.existencia}` : `${p.existencia} en existencia`}{sub && <span className="font-normal text-[#8A97AB]"> · {sub}</span>}
        </span>
      </span>
      <span className="text-[15.5px] font-bold tabular-nums shrink-0">{q(p.precioVenta)}</span>
    </button>
  );
}
