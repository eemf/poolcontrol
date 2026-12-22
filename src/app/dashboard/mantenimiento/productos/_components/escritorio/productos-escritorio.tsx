'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown01, ArrowDownAZ, ArrowUp01, ArrowUpZA, Loader2, MapPin, Package, PackageX, Plus, Search, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { q } from '@/components/movil/filas';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useCatalogoProductos, ProductoConDocId } from '@/app/dashboard/mantenimiento/productos/_hooks/use-catalogo-productos';
import { DetalleProducto } from './detalle-producto';
import { ModalProductoEscritorio } from './modal-producto-escritorio';

export type H = ReturnType<typeof useCatalogoProductos>;
export const bajo = (p: ProductoConDocId) => p.existencia <= (p.existenciaMinima || 0);
const PASO = 40;
const ORDENES = [
  { id: 'name-asc', label: 'A-Z', icon: ArrowDownAZ }, { id: 'name-desc', label: 'Z-A', icon: ArrowUpZA },
  { id: 'stock-asc', label: 'Menos existencia', icon: ArrowUp01 }, { id: 'stock-desc', label: 'Más existencia', icon: ArrowDown01 },
] as const;
const BOTON = 'grid h-9 w-9 shrink-0 place-items-center rounded-full';

/** Productos de escritorio a dos tonos: a la izquierda el catálogo con filtros en una fila; a la derecha el producto elegido. */
export function ProductosEscritorio({ h }: { h: H }) {
  const [soloBajos, setSoloBajos] = useState(false);
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [ver, setVer] = useState(PASO);

  const todos = h.productosFiltrados;
  const bajos = useMemo(() => todos.filter(bajo), [todos]);
  const lista = soloBajos ? bajos : todos;
  useEffect(() => setVer(PASO), [lista]);
  const valor = useMemo(() => lista.reduce((a, p) => a + (p.precioCompra || 0) * Math.max(0, p.existencia || 0), 0), [lista]);
  const elegido = lista.find((p) => p.docId === elegidoId) ?? lista[0] ?? null;
  const borrar = h.productToDelete;

  const ordenIdx = Math.max(0, ORDENES.findIndex((o) => o.id === h.sortOrder));
  const Orden = ORDENES[ordenIdx];
  const filtroUbic = h.ubicacionFiltro !== 'todas';
  const nuevo = () => { h.resetForm(); h.setIsModalOpen(true); };

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Productos" icono={Package} descripcion="Catálogo de la sucursal: precios, existencias, ubicación y preparaciones."
        accesos={<button type="button" onClick={nuevo} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Plus className="h-4 w-4" />Nuevo producto</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          {/* Una sola fila: Todos / Por acabarse a la izquierda; ubicación, orden y lupa a la derecha. */}
          <div className="flex items-center gap-1.5">
            {([[false, 'Todos', todos.length, Package], [true, 'Por acabarse', bajos.length, PackageX]] as const).map(([v, t, n, I]) => {
              const on = soloBajos === v;
              return (
                <button key={t} type="button" onClick={() => setSoloBajos(v)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && (v ? 'text-amber-400' : 'text-slate-400'))} />{t}
                  {!h.cargando && <span className={cn('tabular-nums', on ? 'text-white/80' : v && n ? 'text-amber-400' : 'text-slate-500')}>{n}</span>}
                </button>
              );
            })}
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <Select value={h.ubicacionFiltro} onValueChange={h.setUbicacionFiltro}>
                <SelectTrigger aria-label="Filtrar por ubicación" title={filtroUbic ? `Ubicación: ${h.ubicacionFiltro}` : 'Filtrar por ubicación'}
                  className={cn(BOTON, 'justify-center border-0 p-0 focus:ring-0 data-[state=open]:ring-0 [&>svg:last-child]:hidden', filtroUbic ? 'bg-sky-600' : 'bg-[#1e1e1e] hover:bg-[#313131]')}>
                  <MapPin className={cn('h-4 w-4', filtroUbic ? 'text-white' : 'text-sky-400')} />
                </SelectTrigger>
                <SelectContent className="border-[#2e2e2e] bg-[#1e1e1e] text-slate-100">
                  <SelectItem value="todas">Todas las ubicaciones</SelectItem>
                  {h.ubicacionesDisponibles.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                </SelectContent>
              </Select>
              <button type="button" onClick={() => h.setSortOrder(ORDENES[(ordenIdx + 1) % ORDENES.length].id)} title={`Orden: ${Orden.label} (clic para cambiar)`}
                aria-label={`Cambiar orden, actual: ${Orden.label}`} className={cn(BOTON, 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                <Orden.icon className="h-4 w-4 text-sky-400" />
              </button>
              <button type="button" onClick={() => { if (buscando) h.setSearchTerm(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar producto" title="Buscar producto"
                style={buscando ? BLANCO : undefined} className={cn(BOTON, buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                <Search className="h-4 w-4" />
              </button>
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
            <p className="text-[13px] text-slate-400">{soloBajos ? 'Por acabarse' : 'Productos'}{filtroUbic && ` en ${h.ubicacionFiltro}`}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{lista.length}</p>
            <p className="text-[12.5px] text-slate-400">Valor en existencia, a precio de compra: {q(valor)}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : !lista.length ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <Package className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                  <p className="text-[15px] font-semibold text-slate-200">{h.searchTerm ? 'Ningún producto coincide' : soloBajos ? 'Nada por acabarse' : 'Aún no hay productos'}</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">{h.searchTerm ? `No hay productos con «${h.searchTerm}».` : soloBajos ? 'Todos tienen más de su existencia mínima.' : 'Agrega el primero con Nuevo producto.'}</p>
                </div>
              ) : lista.slice(0, ver).map((p) => {
                const on = elegido?.docId === p.docId;
                return (
                  <button key={p.docId} type="button" onClick={() => setElegidoId(p.docId)}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{p.nombre}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">#{p.idProducto ?? p.docId}{p.ubicacion && ` · ${p.ubicacion}`}</span>
                    </span>
                    <span className="shrink-0 text-right leading-tight">
                      <span className="block text-[14px] font-bold tabular-nums text-slate-100">{q(p.precioVenta)}</span>
                      <span className={cn('block text-[12px] font-semibold tabular-nums', bajo(p) ? 'text-amber-400' : 'text-slate-500')}>{bajo(p) ? `Quedan ${p.existencia}` : `${p.existencia} en existencia`}</span>
                    </span>
                  </button>
                );
              })}
            {lista.length > ver && !h.cargando && (
              <button type="button" onClick={() => setVer(ver + PASO)} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? <DetalleProducto key={elegido.docId} p={elegido} onEditar={() => h.setEditingProduct(elegido)} onEliminar={() => h.setProductToDelete(elegido)} />
            : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Package className="h-9 w-9" />} tono="sky" titulo="Elige un producto" texto="Selecciona uno de la lista o crea uno nuevo con el botón de arriba." /></div>}
        </section>
      </div>

      <ModalProductoEscritorio h={h} />

      <Molde open={!!borrar} onCerrar={() => h.setProductToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDelete} tono="rose"
        titulo="Eliminar" descripcion={borrar ? `${borrar.existencia} en existencia · ${q(borrar.precioVenta)}` : ''}
        icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />} confirmar="Sí, eliminar" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Se eliminará" valor={`#${borrar.idProducto ?? borrar.docId}`} color="text-rose-400" pie={<span className="block truncate font-semibold text-slate-300">{borrar.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{borrar?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={PackageX} color="text-rose-400" t="Sale del catálogo" d="Ya no aparece en ventas, compras ni inventario." />
            <Efecto I={Package} color="text-sky-400" t="El historial se conserva" d="Las ventas y compras anteriores siguen mostrando este producto." />
          </ul>
          <Nota tono="final" className="text-[12.5px]">No se puede deshacer.</Nota>
        </>} />
    </div>
  );
}
