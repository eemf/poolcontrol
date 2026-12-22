'use client';

import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Building, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ALL_FEATURES, FEATURE_GROUPS, type SucursalConDocId } from '../_hooks/use-sucursales-admin';
import { Campo, FilaModulo } from './campos-sucursal';

type Formulario = { nombre: string; direccion: string; features: { [key: string]: boolean } };

const CORTO: Record<string, string> = {
  'Módulos Base': 'Base',
  'Reportes': 'Reportes',
  'Administración': 'Administración',
  'Configuraciones y Mantenimiento': 'Configuración',
};

/**
 * Nueva / editar sucursal en escritorio, «Dos columnas»: a la izquierda los datos y las cuatro áreas como índice
 * (con su conteo); a la derecha solo los módulos del área elegida.
 */
export function ModalSucursalColumnas({ abierto, onCerrar, editando, form, setForm, onSubmit, guardando }: {
  abierto: boolean;
  onCerrar: () => void;
  editando: SucursalConDocId | null;
  form: Formulario;
  setForm: Dispatch<SetStateAction<Formulario>>;
  onSubmit: (e: FormEvent) => void;
  guardando: boolean;
}) {
  const [area, setArea] = useState(0);
  useEffect(() => { if (abierto) setArea(0); }, [abierto]);
  const on = (id: string) => form.features[id] !== false;
  const poner = (ids: string[], v: boolean) => setForm((f) => ({ ...f, features: { ...f.features, ...Object.fromEntries(ids.map((i) => [i, v])) } }));
  const g = FEATURE_GROUPS[area];
  const ids = g.features.map((f) => f.id);
  const n = ids.filter(on).length;
  const encendidos = ALL_FEATURES.filter((f) => on(f.id)).length;

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && !guardando && onCerrar()}>
      <DialogContent className="sm:max-w-[860px] p-0 sm:p-0 gap-0 outline-none focus:outline-none focus-visible:outline-none overflow-hidden bg-[#1e1e1e] border-[#2e2e2e] rounded-3xl text-slate-100">
        <form onSubmit={onSubmit} className="grid grid-cols-[300px_minmax(0,1fr)] h-[560px]">
          <aside className="flex flex-col border-r border-[#2e2e2e] bg-[#252526] p-6">
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 shrink-0 rounded-full bg-sky-500/10 border border-sky-500/20 grid place-items-center text-sky-400"><Building className="h-5 w-5" /></span>
              <div className="min-w-0">
                <DialogTitle className="text-[18px] leading-tight font-bold text-slate-50 truncate">{editando ? 'Editar sucursal' : 'Nueva sucursal'}</DialogTitle>
                <DialogDescription className="mt-0.5 text-[12.5px] leading-snug text-slate-400">{editando ? `Sucursal #${editando.idSucursal}` : 'Datos del local y sus módulos'}</DialogDescription>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              <Campo etiqueta="Nombre comercial" valor={form.nombre} onCambiar={(v) => setForm((f) => ({ ...f, nombre: v }))} ejemplo="Ej: Pool Centro" autoFocus />
              <Campo etiqueta="Dirección" valor={form.direccion} onCambiar={(v) => setForm((f) => ({ ...f, direccion: v }))} ejemplo="Ej: 5ta Avenida 12-30 Zona 1" />
            </div>
            <nav className="mt-6 space-y-1" aria-label="Áreas de módulos">
              {FEATURE_GROUPS.map((x, i) => {
                const c = x.features.filter((f) => on(f.id)).length;
                return (
                  <button key={x.name} type="button" onClick={() => setArea(i)} aria-current={i === area}
                    className={cn('w-full h-10 px-4 rounded-full flex items-center justify-between text-[13.5px] transition-colors', i === area ? 'bg-sky-600 text-white font-semibold' : 'text-slate-300 hover:bg-[#313131]')}>
                    {CORTO[x.name] ?? x.name}
                    <span className={cn('text-[12px] tabular-nums', i === area ? 'text-white' : c < x.features.length ? 'text-amber-400' : 'text-slate-400')}>{c}/{x.features.length}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <section className="flex flex-col min-h-0">
            <header className="flex items-center justify-between gap-3 px-6 pt-6 pb-3 pr-14">
              <h3 className="text-[16px] font-bold text-slate-100">{g.name}</h3>
              <span className="flex gap-1 text-[12.5px] font-semibold">
                <button type="button" onClick={() => poner(ids, true)} disabled={n === ids.length} className={cn('h-7 px-2.5 rounded-full', n === ids.length ? 'text-slate-500' : 'text-sky-400 hover:bg-[#252526]')}>Todos</button>
                <button type="button" onClick={() => poner(ids, false)} disabled={n === 0} className={cn('h-7 px-2.5 rounded-full', n === 0 ? 'text-slate-500' : 'text-sky-400 hover:bg-[#252526]')}>Ninguno</button>
              </span>
            </header>
            <div className="flex-1 overflow-y-auto px-3">
              {g.features.map((f) => <FilaModulo key={f.id} id={f.id} nombre={f.label} Icono={f.icon} on={on(f.id)} onCambiar={(v) => poner([f.id], v)} />)}
            </div>
            <footer className="flex items-center gap-3 border-t border-[#2e2e2e] px-6 py-4">
              <p className="text-[13px] text-slate-400 whitespace-nowrap"><span className="font-semibold tabular-nums text-slate-200">{encendidos} de {ALL_FEATURES.length}</span> módulos encendidos</p>
              <button type="button" onClick={onCerrar} disabled={guardando} className="ml-auto h-9 px-4 rounded-full text-[13px] font-semibold text-slate-300 hover:bg-[#252526] disabled:opacity-50">Cancelar</button>
              <button type="submit" disabled={!form.nombre.trim() || guardando} className="h-9 px-5 whitespace-nowrap rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] disabled:opacity-50 text-white text-[13px] font-semibold">
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />}{editando ? 'Guardar cambios' : 'Crear sucursal'}
              </button>
            </footer>
          </section>
        </form>
      </DialogContent>
    </Dialog>
  );
}
