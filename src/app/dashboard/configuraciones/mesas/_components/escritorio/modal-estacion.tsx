'use client';

import { Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import { IconoTipo, nombreEstacion, resumenPrecio, type HM } from './mesas-config-escritorio';

export const TIPOS = ['Billar Pool', 'Carambola', 'Consola'] as const;
export const Pildora = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} style={on ? BLANCO : undefined} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>{children}</button>
);

/** Modal dividido para crear o editar una estación: vista previa a la izquierda; número, tipo y tarifa a la derecha. */
export function ModalEstacion({ h }: { h: HM }) {
  const f = h.mesaForm, set = h.setMesaForm, editando = h.editingMesa;
  const tarifas = h.tarifasConDocId.filter((t) => t.tipoDeMesa === f.tipoDeMesa);
  const tarifa = h.tarifasConDocId.find((t) => t.docId === f.tarifaId);
  const repetido = !editando && h.mesasConDocId.some((m) => m.numeroMesa === Number(f.numeroMesa));
  const falta = !f.numeroMesa ? 'el número' : repetido ? 'otro número: ese ya existe' : !f.tarifaId ? 'elegir una tarifa' : '';
  const cerrar = () => { if (!h.loading) h.setIsMesaModalOpen(false); };

  return (
    <Dialog open={h.isMesaModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[780px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[250px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="text-[22px] font-bold text-slate-50">{editando ? 'Editar estación' : 'Nueva estación'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Cambia su tipo o su tarifa.' : 'Aparecerá en la sala, lista para usar.'}</DialogDescription>
            </div>
            <div className="my-auto flex flex-col items-center text-center">
              <IconoTipo tipo={f.tipoDeMesa} className="h-16 w-16" />
              <p className="mt-3 text-[20px] font-bold text-slate-100">{f.numeroMesa ? nombreEstacion(f) : 'Sin número'}</p>
              <p className={cn('mt-0.5 text-[13px] font-semibold', tarifa ? 'text-sky-400' : 'text-amber-400')}>{tarifa ? resumenPrecio(tarifa) : 'Sin tarifa'}</p>
            </div>
          </aside>
          <form onSubmit={h.handleMesaSubmit} className="flex flex-col gap-4 p-6">
            <label className="block"><span className={ETIQUETA}>Número{editando && ' (no se puede cambiar)'}</span>
              <input type="number" min={1} inputMode="numeric" value={f.numeroMesa || ''} disabled={!!editando} onChange={(e) => set({ ...f, numeroMesa: Number(e.target.value) })} placeholder="Ej.: 5" className={cn(CAMPO, 'disabled:opacity-60')} />
            </label>
            <div><span className={ETIQUETA}>Tipo</span>
              <div className="flex flex-wrap gap-1.5">{TIPOS.map((t) => <Pildora key={t} on={f.tipoDeMesa === t} onClick={() => set({ ...f, tipoDeMesa: t, tarifaId: '' })}><IconoTipo tipo={t} className={cn('h-4 w-4', f.tipoDeMesa === t && 'text-white')} />{t}</Pildora>)}</div>
            </div>
            <div><span className={ETIQUETA}>Tarifa</span>
              <div className="flex flex-wrap gap-1.5">{tarifas.map((t) => <Pildora key={t.docId} on={f.tarifaId === t.docId} onClick={() => set({ ...f, tarifaId: t.docId })}>{t.nombre}<span className={f.tarifaId === t.docId ? 'text-white/80' : 'text-slate-500'}>{resumenPrecio(t)}</span></Pildora>)}</div>
              {!tarifas.length && <Nota tono="aviso" className="pl-1">No hay tarifas de {f.tipoDeMesa}: créala primero en la pestaña Tarifas.</Nota>}
            </div>
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              {falta && <Nota tono={repetido ? 'aviso' : 'info'} className="mr-auto">Falta {falta}.</Nota>}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !!falta} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Crear estación'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
