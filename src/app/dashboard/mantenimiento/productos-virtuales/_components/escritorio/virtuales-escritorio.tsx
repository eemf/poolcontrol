'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown01, ArrowDownAZ, ArrowUp01, ArrowUpZA, EyeOff, Loader2, Pencil, Plus, Search, ShoppingCart, Sparkles, Trash2, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { q } from '@/components/movil/filas';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useProductosVirtuales, ProductoVirtualConDocId } from '../../_hooks/use-productos-virtuales';
import { ModalVirtualEscritorio } from './modal-virtual-escritorio';

export type HV = ReturnType<typeof useProductosVirtuales>;
type Filtro = 'todos' | 'ventas' | 'compras';
const ORDENES = [
  { id: 'name-asc', label: 'A-Z', icon: ArrowDownAZ }, { id: 'name-desc', label: 'Z-A', icon: ArrowUpZA },
  { id: 'price-asc', label: 'Menor precio', icon: ArrowUp01 }, { id: 'price-desc', label: 'Mayor precio', icon: ArrowDown01 },
] as const;
const BOTON = 'grid h-9 w-9 shrink-0 place-items-center rounded-full';
export const donde = (p: { incluirEnPOS?: boolean; incluirEnCompras?: boolean }) =>
  [p.incluirEnPOS && 'ventas', p.incluirEnCompras && 'compras'].filter(Boolean).join(' y ');

const Celda = ({ t, v, color }: { t: string; v: string; color?: string }) => (
  <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
    <p className="text-[12px] text-slate-400">{t}</p>
    <p className={cn('mt-0.5 truncate text-[16px] font-bold tabular-nums text-slate-100', color)}>{v}</p>
  </div>
);

/** Productos virtuales de escritorio a dos tonos: catálogo con filtros en una fila a la izquierda; el elegido a la derecha. */
export function VirtualesEscritorio({ h }: { h: HV }) {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const todos = h.productosFiltrados;
  const cuenta = useMemo(() => ({ todos: todos.length, ventas: todos.filter((p) => p.incluirEnPOS).length, compras: todos.filter((p) => p.incluirEnCompras).length }), [todos]);
  const lista = filtro === 'ventas' ? todos.filter((p) => p.incluirEnPOS) : filtro === 'compras' ? todos.filter((p) => p.incluirEnCompras) : todos;
  const ocultos = todos.filter((p) => !p.incluirEnPOS && !p.incluirEnCompras).length;
  const elegido = lista.find((p) => p.docId === elegidoId) ?? lista[0] ?? null;
  const borrar = h.productToDelete;

  const ordenIdx = Math.max(0, ORDENES.findIndex((o) => o.id === h.sortOrder));
  const Orden = ORDENES[ordenIdx];
  const pestanas: [Filtro, string, typeof Sparkles, string][] = [['todos', 'Todos', Sparkles, 'text-slate-400'], ['ventas', 'En ventas', ShoppingCart, 'text-sky-400'], ['compras', 'En compras', Truck, 'text-amber-400']];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Productos virtuales" icono={Sparkles} descripcion="Servicios, tiempo de juego y recargas que se cobran sin ser mercadería."
        accesos={<button type="button" onClick={() => { h.setEditingProduct(null); h.setIsModalOpen(true); }} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Plus className="h-4 w-4" />Nuevo producto</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            {pestanas.map(([id, t, I, color]) => {
              const on = filtro === id;
              return (
                <button key={id} type="button" onClick={() => setFiltro(id)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && color)} />{t}
                  {!h.cargando && <span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{cuenta[id]}</span>}
                </button>
              );
            })}
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => h.setSortOrder(ORDENES[(ordenIdx + 1) % ORDENES.length].id)} title={`Orden: ${Orden.label} (clic para cambiar)`}
                aria-label={`Cambiar orden, actual: ${Orden.label}`} className={cn(BOTON, 'bg-[#1e1e1e] hover:bg-[#313131]')}><Orden.icon className="h-4 w-4 text-sky-400" /></button>
              <button type="button" onClick={() => { if (buscando) h.setSearchTerm(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar producto" title="Buscar producto"
                style={buscando ? BLANCO : undefined} className={cn(BOTON, buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}><Search className="h-4 w-4" /></button>
            </div>
          </div>

          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input autoFocus value={h.searchTerm} onChange={(e) => h.setSearchTerm(e.target.value)} placeholder="Nombre del producto" aria-label="Buscar producto"
                onKeyDown={(e) => { if (e.key === 'Escape') { h.setSearchTerm(''); setBuscando(false); } }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
          )}

          <div className="px-1">
            <p className="text-[13px] text-slate-400">{filtro === 'ventas' ? 'Se cobran en ventas' : filtro === 'compras' ? 'Se registran en compras' : 'Productos virtuales'}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{lista.length}</p>
            <p className={cn('text-[12.5px]', ocultos ? 'text-amber-400' : 'text-slate-400')}>{ocultos ? `${ocultos} no ${ocultos === 1 ? 'aparece' : 'aparecen'} en ventas ni compras` : 'Todos aparecen en ventas o compras'}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : !lista.length ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <Sparkles className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                  <p className="text-[15px] font-semibold text-slate-200">{h.searchTerm ? 'Ningún producto coincide' : 'Aún no hay productos aquí'}</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">{h.searchTerm ? `No hay productos con «${h.searchTerm}».` : 'Agrega uno con Nuevo producto.'}</p>
                </div>
              ) : lista.map((p) => {
                const on = elegido?.docId === p.docId;
                const d = donde(p);
                return (
                  <button key={p.docId} type="button" onClick={() => setElegidoId(p.docId)}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{p.nombre}</span>
                      <span className={cn('mt-0.5 block truncate text-[12.5px]', d ? 'text-slate-400' : 'text-amber-400')}>#{p.idProductoVirtual} · {d ? `En ${d}` : 'Oculto'}</span>
                    </span>
                    <span className="shrink-0 text-[14px] font-bold tabular-nums text-slate-100">{q(p.precioVenta)}</span>
                  </button>
                );
              })}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? <Detalle p={elegido} onEditar={() => h.setEditingProduct(elegido)} onEliminar={() => h.setProductToDelete(elegido)} />
            : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Sparkles className="h-9 w-9" />} tono="sky" titulo="Elige un producto" texto="Selecciona uno de la lista o crea uno nuevo con el botón de arriba." /></div>}
        </section>
      </div>

      <ModalVirtualEscritorio h={h} />

      <Molde open={!!borrar} onCerrar={() => h.setProductToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDelete} tono="rose"
        titulo="Eliminar" descripcion={borrar ? q(borrar.precioVenta) : ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Se eliminará" valor={`#${borrar.idProductoVirtual}`} color="text-rose-400" pie={<span className="block truncate font-semibold text-slate-300">{borrar.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{borrar?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={EyeOff} color="text-rose-400" t="Sale del catálogo" d="Ya no aparece en ventas ni en compras." />
            <Efecto I={Sparkles} color="text-sky-400" t="El historial se conserva" d="Las ventas anteriores siguen mostrando este producto." />
          </ul>
          <Nota tono="final" className="text-[12.5px]">No se puede deshacer.</Nota>
        </>} />
    </div>
  );
}

function Detalle({ p, onEditar, onEliminar }: { p: ProductoVirtualConDocId; onEditar: () => void; onEliminar: () => void }) {
  const d = donde(p);
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-sky-500/15 text-sky-400"><Sparkles className="h-7 w-7" strokeWidth={1.7} /></span>
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">Producto virtual #{p.idProductoVirtual}</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{p.nombre}</h2>
          <p className="mt-0.5 truncate text-[14px] text-slate-400">Se busca como «{p.codigoBusqueda || p.nombre.toLowerCase()}»</p>
        </div>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Celda t="Precio de venta" v={q(p.precioVenta)} color="text-sky-400" />
        <Celda t="Existencia" v={String(p.existencia ?? 0)} />
        <Celda t="Aparece en" v={d ? d[0].toUpperCase() + d.slice(1) : 'Ningún lado'} color={d ? 'text-emerald-400' : 'text-amber-400'} />
      </div>
      {!d && <Nota tono="aviso" className="mt-3 text-[13.5px]">Está oculto: actívalo en ventas o compras desde Editar para poder usarlo.</Nota>}
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={onEditar} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Pencil className="h-4 w-4" />Editar producto</button>
        <button type="button" onClick={onEliminar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"><Trash2 className="h-4 w-4" />Eliminar</button>
      </div>
    </div>
  );
}
