'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Save, ShieldCheck, UserPlus, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import { iniciales, type HU, type RolId } from './usuarios-escritorio';

/** Modal dividido para crear o editar un usuario: vista previa a la izquierda; datos, rol y contraseña a la derecha. */
export function ModalUsuarioEscritorio({ h, roles }: { h: HU; roles: RolId[] }) {
  const f = h.form;
  const editando = h.editingUser;
  const abierto = h.isModalOpen || !!editando;
  const ref = useRef<HTMLInputElement>(null);
  const [ver, setVer] = useState(false);
  useEffect(() => { if (abierto) { setVer(false); setTimeout(() => ref.current?.focus(), 20); } }, [abierto]);
  const cerrar = () => { if (h.loading) return; h.setIsModalOpen(false); h.setEditingUser(null); };

  const corta = f.password.length > 0 && f.password.length < 6;
  const falta = !f.nombre.trim() ? 'el nombre' : !f.email.trim() ? 'el correo' : !f.rol ? 'elegir un rol' : !editando && !f.password ? 'la contraseña' : corta ? 'una contraseña de 6 caracteres o más' : '';
  const rolNombre = roles.find((r) => r.id === f.rol)?.nombre;

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                {editando ? <UserRound className="h-[22px] w-[22px] text-sky-400" /> : <UserPlus className="h-[22px] w-[22px] text-sky-400" />}{editando ? 'Editar usuario' : 'Nuevo usuario'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Cambia el nombre, el rol o la contraseña.' : 'Entrará a la sucursal con este correo y contraseña.'}</DialogDescription>
            </div>
            <div className="my-auto flex flex-col items-center text-center">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-[#1e1e1e] text-[24px] font-extrabold text-sky-400">{f.nombre.trim() ? iniciales(f.nombre) : <UserRound className="h-9 w-9" strokeWidth={1.5} />}</span>
              <p className="mt-3 max-w-[200px] truncate text-[16px] font-bold text-slate-100">{f.nombre.trim() || 'Sin nombre todavía'}</p>
              <p className="max-w-[200px] truncate text-[12.5px] text-slate-400">{f.email.trim() || 'sin correo'}</p>
              <p className={cn('mt-1 text-[13px] font-semibold', rolNombre ? 'text-cyan-400' : 'text-amber-400')}>{rolNombre || 'Sin rol'}</p>
            </div>
          </aside>

          <form onSubmit={h.handleSubmit} className="flex flex-col gap-4 p-6">
            <label className="block"><span className={ETIQUETA}>Nombre</span>
              <input ref={ref} value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Ej.: Ana López" className={CAMPO} />
            </label>
            <label className="block"><span className={ETIQUETA}>Correo{editando && ' (no se puede cambiar)'}</span>
              <input type="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} disabled={!!editando} placeholder="Ej.: ana@correo.com" autoComplete="off"
                className={cn(CAMPO, 'disabled:opacity-60')} />
            </label>
            <div>
              <span className={ETIQUETA}>Rol</span>
              <div className="flex flex-wrap gap-1.5">
                {roles.map((r) => {
                  const on = f.rol === r.id;
                  return (
                    <button key={r.id} type="button" onClick={() => f.setRol(r.id)} style={on ? BLANCO : undefined}
                      className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>
                      <ShieldCheck className={cn('h-4 w-4', !on && 'text-cyan-400')} />{r.nombre}
                    </button>
                  );
                })}
                {!roles.length && <Nota tono="aviso" className="pl-1 text-[13px]">No hay roles: crea uno en Mantenimiento → Roles.</Nota>}
              </div>
            </div>
            <label className="block"><span className={ETIQUETA}>{editando ? 'Nueva contraseña (déjala vacía para no cambiarla)' : 'Contraseña'}</span>
              <span className="relative block">
                <input type={ver ? 'text' : 'password'} value={f.password} onChange={(e) => f.setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" autoComplete="new-password" className={cn(CAMPO, 'pr-12')} />
                <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-[#313131]">
                  {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
              {corta && <span className="mt-1 block pl-1 text-[12.5px] text-amber-300">Le faltan {6 - f.password.length} caracteres.</span>}
            </label>
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              {falta && <Nota tono="info" className="mr-auto text-[12.5px]">Falta {falta}.</Nota>}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !!falta} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Crear usuario'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
