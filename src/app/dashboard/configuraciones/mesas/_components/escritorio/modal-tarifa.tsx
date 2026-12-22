'use client';

import { Loader2, Plus, Save, Tag, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { Nota } from '@/components/ui/nota';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import { IconoTipo, type HM } from './mesas-config-escritorio';
import { Pildora, TIPOS } from './modal-estacion';

const txt = (n?: number) => (n ? String(n) : '');

/** Modal dividido para crear o editar una tarifa: a la izquierda cuánto cobra; a la derecha el formulario. */
export function ModalTarifa({ h }: { h: HM }) {
  const f = h.tarifaForm, set = h.setTarifaForm, editando = h.editingTarifa, ni = h.nuevoIntervalo;
  const porMin = f.tipoDeCalculo === 'Por minuto', consola = f.tipoDeMesa === 'Consola';
  const falta = !f.nombre.trim() ? 'el nombre' : porMin ? (!Number(f.costoPorMinuto) ? 'el precio por minuto' : '') : !f.intervalos?.length ? 'al menos un precio por tiempo' : '';
  const cerrar = () => { if (!h.loading) h.setIsTarifaModalOpen(false); };

  return (
    <Dialog open={h.isTarifaModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[860px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50"><Tag className="h-[22px] w-[22px] text-amber-400" />{editando ? 'Editar tarifa' : 'Nueva tarifa'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Los cambios aplican a quien la use.' : 'Después asígnala a tus estaciones.'}</DialogDescription>
            </div>
            <div className="my-auto text-center">
              <IconoTipo tipo={f.tipoDeMesa} className="mx-auto h-10 w-10" />
              <p className="mt-2 truncate text-[16px] font-bold text-slate-100">{f.nombre.trim() || 'Sin nombre todavía'}</p>
              {porMin ? (<>
                <p className="mt-3 text-[13px] text-slate-400">Una hora cuesta</p>
                <p className="text-[30px] font-extrabold tabular-nums text-sky-400">{q((Number(f.costoPorMinuto) || 0) * 60)}</p>
              </>) : (
                <div className="mt-3 space-y-1">{(f.intervalos || []).map((i, n) => <p key={n} className="flex justify-between text-[13.5px]"><span className="text-slate-400">{i.duracionMinutos} min</span><span className="font-bold tabular-nums text-sky-400">{q(i.precio)}</span></p>)}
                  {!f.intervalos?.length && <p className="text-[13px] text-slate-500">Sin precios todavía</p>}</div>
              )}
              {consola && <p className="mt-3 text-[12.5px] text-violet-300">{f.controlesBase ?? 0} controles incluidos · extra {q(Number(f.costoControlExtra) || 0)}/h</p>}
            </div>
          </aside>
          <form onSubmit={h.handleTarifaSubmit} className="flex max-h-[80vh] flex-col gap-4 overflow-y-auto p-6 custom-scrollbar">
            <label className="block"><span className={ETIQUETA}>Nombre</span>
              <input value={f.nombre} onChange={(e) => set({ ...f, nombre: e.target.value })} placeholder="Ej.: Billar normal" className={CAMPO} />
            </label>
            <div><span className={ETIQUETA}>Para</span>
              <div className="flex flex-wrap gap-1.5">{TIPOS.map((t) => <Pildora key={t} on={f.tipoDeMesa === t} onClick={() => set({ ...f, tipoDeMesa: t })}><IconoTipo tipo={t} className={cn('h-4 w-4', f.tipoDeMesa === t && 'text-white')} />{t}</Pildora>)}</div>
            </div>
            <div><span className={ETIQUETA}>Cobra</span>
              <div className="flex flex-wrap gap-1.5">
                <Pildora on={porMin} onClick={() => set({ ...f, tipoDeCalculo: 'Por minuto' })}>Por minuto</Pildora>
                <Pildora on={!porMin} onClick={() => set({ ...f, tipoDeCalculo: 'Por intervalo' })}>Por tiempo fijo</Pildora>
              </div>
            </div>
            {porMin ? <div className="max-w-[260px]"><MontoCentrado etiqueta="Precio por minuto" valor={txt(f.costoPorMinuto)} onCambio={(v) => set({ ...f, costoPorMinuto: Number(v) || 0 })} /></div> : (
              <div>
                <span className={ETIQUETA}>Precios por tiempo</span>
                <div className="flex flex-wrap gap-1.5">
                  {(f.intervalos || []).map((i, n) => (
                    <span key={n} className="inline-flex h-9 items-center gap-2 rounded-full bg-[#252526] pl-3.5 pr-1 text-[13px] font-semibold text-slate-200">{i.duracionMinutos} min · <span className="tabular-nums text-sky-400">{q(i.precio)}</span>
                      <button type="button" onClick={() => h.handleRemoveIntervalo(n)} aria-label={`Quitar ${i.duracionMinutos} min`} className="grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-[#313131] hover:text-rose-300"><X className="h-3.5 w-3.5" /></button>
                    </span>
                  ))}
                </div>
                <div className="mt-2.5 flex items-end gap-2">
                  <label className="block w-[120px]"><span className={ETIQUETA}>Minutos</span><input type="number" min={1} value={ni.duracionMinutos || ''} onChange={(e) => h.setNuevoIntervalo({ ...ni, duracionMinutos: Number(e.target.value) })} className={cn(CAMPO, 'text-center')} /></label>
                  <div className="w-[170px]"><MontoCentrado etiqueta="Precio" valor={txt(ni.precio)} onCambio={(v) => h.setNuevoIntervalo({ ...ni, precio: Number(v) || 0 })} /></div>
                  <button type="button" onClick={h.handleAddIntervalo} disabled={!(ni.duracionMinutos > 0 && ni.precio > 0)} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#252526] px-4 text-[13.5px] font-semibold text-sky-300 hover:bg-[#313131] disabled:opacity-40"><Plus className="h-4 w-4" />Agregar</button>
                </div>
              </div>
            )}
            {consola && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className={ETIQUETA}>Controles incluidos</span><input type="number" min={0} value={f.controlesBase ?? ''} onChange={(e) => set({ ...f, controlesBase: Number(e.target.value) })} className={cn(CAMPO, 'text-center')} /></label>
                <div className="[&_span.mb-1\.5]:pl-1 [&_span.mb-1\.5]:text-left [&_span.mb-1\.5]:text-[12.5px]"><MontoCentrado etiqueta="Control extra, por hora" valor={txt(f.costoControlExtra)} onCambio={(v) => set({ ...f, costoControlExtra: Number(v) || 0 })} /></div>
              </div>
            )}
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              {falta && <Nota tono="info" className="mr-auto">Falta {falta}.</Nota>}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !!falta} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Crear tarifa'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
