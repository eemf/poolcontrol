'use client';

import { Dices, Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import { ESTADOS, type HT } from './tragamonedas-config-escritorio';

/** Modal dividido para crear o editar una máquina: vista previa a la izquierda; nombre, modelo y estado a la derecha. */
export function ModalMaquina({ h }: { h: HT }) {
  const f = h.formState, editando = h.editingMaquina;
  const e = ESTADOS[f.estado];
  const cerrar = () => { if (!h.loading) h.handleCloseModal(); };
  return (
    <Dialog open={h.isModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(ev) => ev.preventDefault()} className="max-w-[780px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[250px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="text-[22px] font-bold text-slate-50">{editando ? 'Editar máquina' : 'Nueva máquina'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? `Máquina #${editando.idTragamonedas}` : 'Recibirá el siguiente número.'}</DialogDescription>
            </div>
            <div className="my-auto flex flex-col items-center text-center">
              <Dices className="h-16 w-16 text-amber-400" strokeWidth={1.4} />
              <p className="mt-3 max-w-[200px] truncate text-[17px] font-bold text-slate-100">{f.nombre.trim() || 'Sin nombre todavía'}</p>
              <p className="max-w-[200px] truncate text-[12.5px] text-slate-400">{f.modelo?.trim() || 'Sin modelo'}</p>
              <p className={cn('mt-1 inline-flex items-center gap-1 text-[13px] font-semibold', e.color)}><e.I className="h-4 w-4" />{e.t}</p>
            </div>
          </aside>
          <form onSubmit={h.handleSubmit} className="flex flex-col gap-4 p-6">
            <label className="block"><span className={ETIQUETA}>Nombre</span>
              <input value={f.nombre} onChange={(ev) => h.handleFormChange('nombre', ev.target.value)} placeholder="Ej.: Máquina 5" className={CAMPO} />
            </label>
            <label className="block"><span className={ETIQUETA}>Modelo (opcional)</span>
              <input value={f.modelo || ''} onChange={(ev) => h.handleFormChange('modelo', ev.target.value)} placeholder="Ej.: Cherry Master" className={CAMPO} />
            </label>
            <div><span className={ETIQUETA}>Estado</span>
              <div className="grid gap-1.5">
                {(Object.keys(ESTADOS) as (keyof typeof ESTADOS)[]).map((k) => {
                  const x = ESTADOS[k], on = f.estado === k;
                  return (
                    <button key={k} type="button" onClick={() => h.handleFormChange('estado', k)}
                      className={cn('flex items-center gap-3 rounded-2xl px-4 py-2.5 text-left', on ? 'bg-sky-600/15 ring-1 ring-sky-500' : 'bg-[#252526] hover:bg-[#313131]')}>
                      <x.I className={cn('h-5 w-5 shrink-0', x.color)} />
                      <span className="leading-tight"><span className="block text-[14px] font-semibold text-slate-100">{x.t}</span><span className="block text-[12.5px] text-slate-400">{x.d}</span></span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              {!f.nombre.trim() && <Nota tono="info" className="mr-auto">Falta el nombre.</Nota>}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !f.nombre.trim()} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Crear máquina'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
