'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Package, Plus, Save, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { q } from '@/components/movil/filas';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import type { H } from './productos-escritorio';
import { margen } from './detalle-producto';
import { PreparacionesEscritorio } from './preparaciones-escritorio';

export const CAMPO = 'h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none';
export const ETIQUETA = 'mb-1.5 block pl-1 text-[12.5px] text-slate-400';
const num = (v: string) => (v === '' ? '' : Number(v));

/** Modal dividido para crear o editar un producto: a la izquierda la vista previa con su ganancia; a la derecha el formulario. */
export function ModalProductoEscritorio({ h }: { h: H }) {
  const f = h.form;
  const editando = h.editingProduct;
  const abierto = h.isModalOpen || !!editando;
  const nombreRef = useRef<HTMLInputElement>(null);
  const [nueva, setNueva] = useState<string | null>(null);
  const [quitar, setQuitar] = useState<string | null>(null);
  useEffect(() => { if (abierto) { setNueva(null); setQuitar(null); setTimeout(() => nombreRef.current?.focus(), 20); } }, [abierto]);

  const cerrar = () => { if (h.loading) return; h.setIsModalOpen(false); h.setEditingProduct(null); };
  const { g, pct } = margen(Number(f.precioCompra) || 0, Number(f.precioVenta) || 0);
  const listo = !!f.nombre.trim() && f.precioVenta !== '' && Number(f.precioVenta) > 0 && f.existencia !== '';
  const guardarUbicacion = async () => { if (nueva?.trim()) await h.agregarUbicacion(nueva); setNueva(null); };

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[900px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid h-[min(640px,88dvh)] grid-cols-[270px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50"><Package className="h-[22px] w-[22px] text-sky-400" />{editando ? `Producto #${editando.idProducto ?? editando.docId}` : 'Nuevo producto'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Cambia precios, existencia, ubicación o preparaciones.' : 'Agrégalo al catálogo para venderlo y llevar su existencia.'}</DialogDescription>
            </div>
            <div className="my-auto text-center">
              <p className="mx-auto max-w-[220px] truncate text-[16px] font-bold text-slate-100">{f.nombre.trim() || 'Sin nombre todavía'}</p>
              <p className="text-[38px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-sky-400">{q(Number(f.precioVenta) || 0)}</p>
              <p className={cn('text-[13px] font-semibold', g < 0 ? 'text-rose-400' : 'text-emerald-400')}>
                {f.precioCompra === '' || !f.precioVenta ? 'Escribe los precios para ver la ganancia' : `${g < 0 ? 'Pierdes' : 'Ganas'} ${q(Math.abs(g))} por unidad${pct !== null ? ` (${pct}%)` : ''}`}
              </p>
              <p className="mt-2 text-[12.5px] text-slate-400">{f.existencia === '' ? 'Sin existencia' : `${f.existencia} en existencia`}{f.ubicacion && ` · ${f.ubicacion}`}</p>
              {f.preparaciones.length > 0 && <p className="text-[12.5px] text-slate-400">{f.preparaciones.length} {f.preparaciones.length === 1 ? 'preparación' : 'preparaciones'}</p>}
            </div>
          </aside>

          <form onSubmit={h.handleSubmit} className="flex min-h-0 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 pb-3 custom-scrollbar">
              <label className="block"><span className={ETIQUETA}>Nombre</span>
                <input ref={nombreRef} required value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Ej.: Coca-Cola 600 ml" className={CAMPO} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <MontoCentrado compacto etiqueta="Precio de compra" valor={String(f.precioCompra)} onCambio={(v) => f.setPrecioCompra(num(v))} />
                <MontoCentrado compacto etiqueta="Precio de venta" valor={String(f.precioVenta)} onCambio={(v) => f.setPrecioVenta(num(v))} />
                {([['Existencia', f.existencia, f.setExistencia], ['Existencia mínima', f.existenciaMinima, f.setExistenciaMinima]] as const).map(([t, v, set]) => (
                  <label key={t} className="block"><span className={cn(ETIQUETA, 'text-center pl-0')}>{t}</span>
                    <input inputMode="numeric" value={v} onChange={(e) => set(num(e.target.value.replace(/[^\d-]/g, '')))} onFocus={(e) => e.currentTarget.select()} placeholder="0"
                      className={cn(CAMPO, 'text-center font-semibold tabular-nums')} />
                  </label>
                ))}
              </div>

              <div>
                <span className={ETIQUETA}>Ubicación</span>
                <div className="flex flex-wrap gap-1.5">
                  {['', ...h.ubicacionesDisponibles].map((u) => {
                    const on = f.ubicacion === u;
                    return (
                      <span key={u || '-'} className={cn('inline-flex h-9 items-center rounded-full text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')} style={on ? BLANCO : undefined}>
                        <button type="button" onClick={() => { f.setUbicacion(u); setQuitar(null); }} className={cn('h-full', on && u ? 'pl-3.5 pr-1' : 'px-3.5')}>{u || 'Sin ubicación'}</button>
                        {on && u && <button type="button" onClick={() => setQuitar(u)} aria-label={`Quitar ${u} de la lista`} title="Quitar de la lista" className="mr-1 grid h-7 w-7 place-items-center rounded-full hover:bg-white/15"><X className="h-3.5 w-3.5" /></button>}
                      </span>
                    );
                  })}
                  {nueva === null
                    ? <button type="button" onClick={() => setNueva('')} className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-sky-400 hover:bg-[#252526]"><Plus className="h-4 w-4" />Nueva</button>
                    : <span className="inline-flex items-center gap-1">
                        <input autoFocus value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Ej.: Bodega 2" aria-label="Nombre de la nueva ubicación"
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); guardarUbicacion(); } if (e.key === 'Escape') { e.stopPropagation(); setNueva(null); } }}
                          className="h-9 w-40 rounded-full border border-[#2e2e2e] bg-[#252526] px-3.5 text-[13px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
                        <button type="button" onClick={guardarUbicacion} aria-label="Agregar ubicación" className="grid h-9 w-9 place-items-center rounded-full bg-sky-600 hover:bg-sky-500" style={BLANCO}><Check className="h-4 w-4" /></button>
                        <button type="button" onClick={() => setNueva(null)} aria-label="Cancelar" className="grid h-9 w-9 place-items-center rounded-full text-slate-400 hover:bg-[#252526]"><X className="h-4 w-4" /></button>
                      </span>}
                </div>
                {quitar && (
                  <p className="mt-2 flex flex-wrap items-center gap-2 pl-1 text-[13px] text-slate-300">
                    ¿Quitar «{quitar}» de la lista? Los productos que ya la tienen la conservan.
                    <button type="button" onClick={async () => { await h.eliminarUbicacion(quitar); setQuitar(null); }} className="rounded-full px-2.5 py-1 font-semibold text-rose-300 hover:bg-[#252526]">Sí, quitar</button>
                    <button type="button" onClick={() => setQuitar(null)} className="rounded-full px-2.5 py-1 font-semibold text-slate-400 hover:bg-[#252526]">No</button>
                  </p>
                )}
              </div>

              <PreparacionesEscritorio h={h} />
            </div>

            <div className="flex items-center justify-end gap-2 p-6 pt-3">
              {!listo && <Nota tono="info" className="mr-auto text-[12.5px]">Falta nombre, precio de venta o existencia.</Nota>}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !listo} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Guardar producto'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
