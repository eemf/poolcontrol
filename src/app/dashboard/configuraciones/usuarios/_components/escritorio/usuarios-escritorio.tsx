'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownAZ, ArrowUpZA, KeyRound, Loader2, LogIn, Pencil, Plus, Search, ShieldAlert, ShieldCheck, Trash2, UserX, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { ALL_PERMISSION_KEYS } from '@/lib/config/permisos';
import { useUser } from '@/firebase';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useUsuariosSucursal, UsuarioConDocId } from '@/app/dashboard/configuraciones/usuarios/_hooks/use-usuarios-sucursal';
import { ModalUsuarioEscritorio } from './modal-usuario-escritorio';
import { ModalPasswordEscritorio } from './modal-password-escritorio';

export type HU = ReturnType<typeof useUsuariosSucursal>;
export type RolId = { id: string; nombre: string; permisos?: string[] };
const ORDENES = [{ id: 'name-asc', label: 'A-Z', icon: ArrowDownAZ }, { id: 'name-desc', label: 'Z-A', icon: ArrowUpZA }, { id: 'rol-asc', label: 'Por rol', icon: ShieldCheck }] as const;
const BOTON = 'grid h-9 w-9 shrink-0 place-items-center rounded-full';
export const iniciales = (n: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';

/** Usuarios de escritorio a dos tonos: a la izquierda la lista con filtro por rol; a la derecha el usuario elegido. */
export function UsuariosEscritorio({ h }: { h: HU }) {
  const { user } = useUser();
  const [rolFiltro, setRolFiltro] = useState('todos');
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const roles = (h.roles || []) as unknown as RolId[];
  const todos = h.usuariosFiltrados;
  const nombresRol = useMemo(() => Array.from(new Set(todos.map((u) => u.rol || 'Sin rol'))).sort(), [todos]);
  const lista = rolFiltro === 'todos' ? todos : todos.filter((u) => (u.rol || 'Sin rol') === rolFiltro);
  const elegido = lista.find((u) => u.docId === elegidoId) ?? lista[0] ?? null;
  const borrar = h.userToDelete;
  const ordenIdx = Math.max(0, ORDENES.findIndex((o) => o.id === h.sortOrder));
  const Orden = ORDENES[ordenIdx];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Usuarios" icono={Users} descripcion="Quiénes entran a esta sucursal, con qué correo y con qué rol."
        accesos={<button type="button" disabled={h.errorPermisos} onClick={() => { h.resetForm(); h.setIsModalOpen(true); }} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500 disabled:opacity-50"><Plus className="h-4 w-4" />Nuevo usuario</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {['todos', ...nombresRol].map((r) => {
                const on = rolFiltro === r;
                const n = r === 'todos' ? todos.length : todos.filter((u) => (u.rol || 'Sin rol') === r).length;
                return (
                  <button key={r} type="button" onClick={() => setRolFiltro(r)} style={on ? BLANCO : undefined}
                    className={cn('inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                    {r === 'todos' ? <Users className={cn('h-4 w-4', !on && 'text-slate-400')} /> : <ShieldCheck className={cn('h-4 w-4', !on && 'text-cyan-400')} />}
                    {r === 'todos' ? 'Todos' : r}{!h.cargando && <span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{n}</span>}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => h.setSortOrder(ORDENES[(ordenIdx + 1) % ORDENES.length].id)} title={`Orden: ${Orden.label} (clic para cambiar)`}
              aria-label={`Cambiar orden, actual: ${Orden.label}`} className={cn(BOTON, 'bg-[#1e1e1e] hover:bg-[#313131]')}><Orden.icon className="h-4 w-4 text-sky-400" /></button>
            <button type="button" onClick={() => { if (buscando) h.setSearchTerm(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar usuario" title="Buscar usuario"
              style={buscando ? BLANCO : undefined} className={cn(BOTON, buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}><Search className="h-4 w-4" /></button>
          </div>

          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input autoFocus value={h.searchTerm} onChange={(e) => h.setSearchTerm(e.target.value)} placeholder="Nombre, correo o rol" aria-label="Buscar usuario"
                onKeyDown={(e) => { if (e.key === 'Escape') { h.setSearchTerm(''); setBuscando(false); } }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
          )}

          <div className="px-1">
            <p className="text-[13px] text-slate-400">{rolFiltro === 'todos' ? 'Usuarios de la sucursal' : `Con el rol ${rolFiltro}`}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{lista.length}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.errorPermisos ? <Ilustracion compacto icono={<ShieldAlert className="h-8 w-8" />} tono="rose" titulo="Sin permiso" texto="Tu rol no puede ver los usuarios de esta sucursal." />
              : h.cargando ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : !lista.length ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <Users className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                  <p className="text-[15px] font-semibold text-slate-200">{h.searchTerm ? 'Ningún usuario coincide' : 'Aún no hay usuarios'}</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">{h.searchTerm ? `No hay usuarios con «${h.searchTerm}».` : 'Agrega el primero con Nuevo usuario.'}</p>
                </div>
              ) : lista.map((u) => (
                <button key={u.docId} type="button" onClick={() => setElegidoId(u.docId)}
                  className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', elegido?.docId === u.docId ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1e1e1e] text-[13px] font-bold text-slate-300">{iniciales(u.nombre)}</span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[14.5px] font-bold text-slate-50">{u.nombre}{u.authUid === user?.uid && <span className="ml-1.5 text-[12px] font-semibold text-sky-400">Tú</span>}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{u.email}</span>
                  </span>
                  <span className={cn('shrink-0 text-[12.5px] font-semibold', u.rol ? 'text-cyan-400' : 'text-amber-400')}>{u.rol || 'Sin rol'}</span>
                </button>
              ))}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? <Detalle u={elegido} roles={roles} soyYo={elegido.authUid === user?.uid} onEditar={() => h.setEditingUser(elegido)}
              onPassword={() => { h.setUsuarioParaPassword(elegido); h.setModalPasswordOpen(true); }} onEliminar={() => h.setUserToDelete(elegido)} />
            : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Users className="h-9 w-9" />} tono="sky" titulo="Elige un usuario" texto="Selecciona uno de la lista o crea uno nuevo con el botón de arriba." /></div>}
        </section>
      </div>

      <ModalUsuarioEscritorio h={h} roles={roles} />
      <ModalPasswordEscritorio usuario={h.usuarioParaPassword} abierto={h.modalPasswordOpen} onCerrar={() => h.setModalPasswordOpen(false)} />

      <Molde open={!!borrar} onCerrar={() => h.setUserToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDelete} tono="rose"
        titulo="Quitar acceso" descripcion={borrar?.email ?? ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, quitar acceso" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Pierde el acceso" valor={iniciales(borrar.nombre)} color="text-rose-400" pie={<span className="block truncate font-semibold text-slate-300">{borrar.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al quitarle el acceso a <strong className="font-semibold text-slate-100">{borrar?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={UserX} color="text-rose-400" t="Ya no podrá entrar a esta sucursal" d="Su usuario sale de la lista y pierde su rol aquí." />
            <Efecto I={LogIn} color="text-sky-400" t="Su historial se conserva" d="Las ventas, cierres y movimientos que hizo siguen registrados." />
          </ul>
          <Nota tono="final" className="text-[12.5px]">Para que vuelva a entrar habrá que crearlo de nuevo.</Nota>
        </>} />
    </div>
  );
}

const Celda = ({ t, v, color }: { t: string; v: string; color?: string }) => (
  <div className="min-w-0 rounded-2xl bg-[#252526] px-4 py-3.5">
    <p className="text-[12px] text-slate-400">{t}</p>
    <p className={cn('mt-0.5 truncate text-[15px] font-bold text-slate-100', color)}>{v}</p>
  </div>
);

function Detalle({ u, roles, soyYo, onEditar, onPassword, onEliminar }: { u: UsuarioConDocId; roles: RolId[]; soyYo: boolean; onEditar: () => void; onPassword: () => void; onEliminar: () => void }) {
  const rol = roles.find((r) => u.roles?.includes(r.id)) ?? roles.find((r) => r.nombre === u.rol);
  const permisos = (rol?.permisos || []).filter((k) => ALL_PERMISSION_KEYS.includes(k)).length;
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#252526] text-[18px] font-extrabold text-sky-400">{iniciales(u.nombre)}</span>
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">{soyYo ? 'Tu usuario' : 'Usuario de la sucursal'}</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{u.nombre}</h2>
          <p className="mt-0.5 truncate text-[14px] text-slate-400">{u.email}</p>
        </div>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Celda t="Rol" v={u.rol || 'Sin rol'} color={u.rol ? 'text-cyan-400' : 'text-amber-400'} />
        <Celda t="Permisos del rol" v={rol ? `${permisos} de ${ALL_PERMISSION_KEYS.length}` : '—'} />
        <Celda t="Acceso" v={u.accesoGlobal ? 'Todas las sucursales' : 'Solo esta sucursal'} />
      </div>
      {!u.rol && <Nota tono="aviso" className="mt-3 text-[13.5px]">No tiene rol: asígnale uno con Editar para que pueda usar la aplicación.</Nota>}
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={onEditar} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Pencil className="h-4 w-4" />Editar usuario</button>
        <button type="button" onClick={onPassword} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"><KeyRound className="h-4 w-4 text-amber-400" />Cambiar contraseña</button>
        <button type="button" onClick={onEliminar} disabled={soyYo} title={soyYo ? 'No puedes quitarte el acceso a ti mismo' : undefined}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131] disabled:opacity-40"><Trash2 className="h-4 w-4" />Eliminar</button>
      </div>
    </div>
  );
}
