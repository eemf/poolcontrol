'use client';

import { useEffect, useRef } from 'react';
import { Loader2, Save, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import type { HR } from './roles-escritorio';

/** Modal dividido para crear o renombrar un rol: vista previa a la izquierda; nombre y descripción a la derecha. */
export function ModalRolEscritorio({ h }: { h: HR }) {
  const f = h.form;
  const editando = h.editingRol;
  const abierto = h.isModalOpen || !!editando;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (abierto) setTimeout(() => ref.current?.focus(), 20); }, [abierto]);
  const cerrar = () => { if (h.loading) return; h.setIsModalOpen(false); h.setEditingRol(null); };
  const listo = !!f.nombre.trim();

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[760px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[250px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50"><ShieldCheck className="h-[22px] w-[22px] text-sky-400" />{editando ? `Rol #${editando.idRol}` : 'Nuevo rol'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Cambia el nombre o la descripción.' : 'Después elige sus permisos en Permisos.'}</DialogDescription>
            </div>
            <div className="my-auto flex flex-col items-center text-center">
              <ShieldCheck className="h-14 w-14 text-sky-400" strokeWidth={1.4} />
              <p className="mt-3 max-w-[200px] truncate text-[16px] font-bold text-slate-100">{f.nombre.trim() || 'Sin nombre todavía'}</p>
              <p className="mt-0.5 line-clamp-2 max-w-[200px] text-[12.5px] text-slate-400">{f.descripcion.trim() || 'Sin descripción'}</p>
            </div>
          </aside>
          <form onSubmit={h.handleSubmit} className="flex flex-col gap-4 p-6">
            <label className="block"><span className={ETIQUETA}>Nombre</span>
              <input ref={ref} required value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Ej.: Cajero" className={CAMPO} />
            </label>
            <label className="block"><span className={ETIQUETA}>Descripción (opcional)</span>
              <textarea value={f.descripcion} onChange={(e) => f.setDescripcion(e.target.value)} rows={3} placeholder="Ej.: Atiende el punto de venta y las mesas"
                className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#252526] px-4 py-3 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !listo} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Guardar rol'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
