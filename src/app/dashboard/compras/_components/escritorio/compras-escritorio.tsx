'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Boxes, Clock, Loader2, Plus, Search, Trash2, Truck, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useCompras } from '@/app/dashboard/compras/_hooks/use-compras';
import { DetalleCompra } from './detalle-compra';
import { ModalCompra } from './modal-compra';

type C = ReturnType<typeof useCompras>;
const PASO = 30;

/** Compras de escritorio, divididas a dos tonos: a la izquierda las compras, a la derecha la elegida. */
export function ComprasEscritorio({ c }: { c: C }) {
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const [buscando, setBuscando] = useState(false);
  const lista = c.filteredCompras;
  useEffect(() => setVer(PASO), [lista]);
  const elegida = lista.find((x) => x.docId === elegidaId) ?? lista[0] ?? null;
  const total = lista.reduce((s, x) => s + x.montoTotal, 0);
  const borrar = c.compraToDelete;
  const prov = c.proveedorToDelete;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Compras" icono={Truck} descripcion="Lo que se compra a proveedores: suma al inventario y queda pendiente hasta pagarse."
        accesos={
          <button type="button" onClick={c.handleNew} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500">
            <Plus className="h-4 w-4" />Nueva compra
          </button>
        } />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex gap-1.5">
            {([[false, 'Pendientes', Clock, c.totalPendientes], [true, 'Todas', Boxes, c.totalCompras]] as const).map(([v, t, I, n]) => {
              const on = c.mostrarTodas === v;
              return (
                <button key={t} type="button" onClick={() => { c.setMostrarTodas(v); setElegidaId(null); }} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && (v ? 'text-sky-400' : 'text-amber-400'))} />{t}
                  {!c.isLoading && (on || !v) && <span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{n}</span>}
                </button>
              );
            })}
            {/* La lupa muestra u oculta el buscador, que aparece en su fila de siempre. */}
            <button type="button" onClick={() => { if (buscando) c.setSearchTerm(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar compra" title="Buscar compra"
              style={buscando ? BLANCO : undefined} className={cn('ml-auto grid h-9 w-9 place-items-center rounded-full', buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}><Search className="h-4 w-4" /></button>
          </div>
          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input autoFocus value={c.searchTerm} onChange={(e) => c.setSearchTerm(e.target.value)} placeholder="Proveedor o # de compra" aria-label="Buscar compra"
                onKeyDown={(e) => { if (e.key === 'Escape') { c.setSearchTerm(''); setBuscando(false); } }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
          )}

          <div className="px-1">
            <p className="text-[13px] text-slate-400">{c.mostrarTodas ? `${lista.length} ${lista.length === 1 ? 'compra' : 'compras'} recientes` : 'Falta pagar a proveedores'}</p>
            <p className={cn('text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em]', c.mostrarTodas ? 'text-slate-50' : 'text-amber-400')}>{qq(total)}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {c.isLoading ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <Truck className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">{c.searchTerm ? 'Ninguna compra coincide' : c.mostrarTodas ? 'Aún no hay compras' : 'No hay compras pendientes'}</p>
                <p className="max-w-[260px] text-[13px] text-slate-400">{c.searchTerm ? 'Prueba con otro nombre o número.' : 'Las compras que registres aparecerán aquí.'}</p>
              </div>
            ) : (
              <ul>
                {lista.slice(0, ver).map((x) => {
                  const on = elegida?.docId === x.docId;
                  return (
                    <li key={x.docId}>
                      <button type="button" onClick={() => setElegidaId(x.docId)}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors', on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{x.proveedorNombre || 'Varios'}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">#{x.idCompra} · {format(x.fecha.toDate(), "d MMM, h:mm a", { locale: es })}</span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className="block text-[15px] font-extrabold tabular-nums text-slate-50">{qq(x.montoTotal)}</span>
                          <span className={cn('block text-[12px] font-semibold', x.estado === 'Pendiente' ? 'text-amber-400' : 'text-emerald-400')}>{x.estado === 'Pendiente' ? 'Pendiente' : 'Pagada'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {lista.length > ver && !c.isLoading && (
              <button type="button" onClick={() => setVer(ver + PASO)} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegida ? <DetalleCompra key={elegida.docId} c={elegida} onEditar={() => c.handleEdit(elegida)} onEliminar={() => c.setCompraToDelete(elegida)} />
            : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Truck className="h-9 w-9" />} tono="sky" titulo="Elige una compra" texto="O registra una nueva con el botón de arriba." /></div>}
        </section>
      </div>

      <ModalCompra c={c} />

      <Molde open={!!borrar} onCerrar={() => c.setCompraToDelete(null)} ocupado={c.loading} onConfirmar={c.handleDeleteConfirm} tono="rose"
        titulo="Eliminar compra" descripcion={borrar ? `#${borrar.idCompra} · ${borrar.proveedorNombre || 'Varios'}` : ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar compra" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Total de la compra" valor={qq(borrar.montoTotal)} color="text-rose-400" pie={`${borrar.items.length} ${borrar.items.length === 1 ? 'artículo' : 'artículos'}`} />}
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al eliminarla</p>
            <p className="text-[14px] leading-snug text-slate-200">Los productos de esta compra se restan del inventario, como si nunca hubieran entrado{borrar?.estado === 'Pendiente' ? ', y deja de contar en lo que se debe al proveedor' : ''}.</p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        } />

      <Molde open={!!prov} onCerrar={() => c.setProveedorToDelete(null)} ocupado={c.deletingProveedor} onConfirmar={c.handleConfirmDeleteProveedor} tono="rose"
        titulo="Eliminar proveedor" descripcion={prov?.nombre || ''} icono={<UserX className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar proveedor" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={<div className="text-center"><UserX className="mx-auto h-12 w-12 text-rose-400" strokeWidth={1.5} /><p className="mt-2 truncate text-[17px] font-bold text-slate-50">{prov?.nombre}</p></div>}
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al eliminarlo</p>
            <p className="text-[14px] leading-snug text-slate-200">Deja de aparecer en la lista de proveedores. Las compras que ya tiene registradas se quedan como están.</p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        } />
    </div>
  );
}
