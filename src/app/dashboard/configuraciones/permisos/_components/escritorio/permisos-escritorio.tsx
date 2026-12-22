'use client';

import { useState } from 'react';
import { AlertTriangle, Loader2, Plus, ShieldCheck, ShieldOff, Trash2, UserX, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ALL_PERMISSION_KEYS } from '@/lib/config/permisos';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { usePermisosConfig } from '@/app/dashboard/configuraciones/permisos/_hooks/use-permisos-config';
import type { Rol } from '@/lib/tipos';
import { iniciales } from '@/app/dashboard/configuraciones/usuarios/_components/escritorio/usuarios-escritorio';
import { DetalleRolPermisos, DetallePersona } from './detalle-permisos';
import { ModalRolPermisos } from './modal-rol-permisos';

export type HP = ReturnType<typeof usePermisosConfig>;
export const idDe = (r: Rol) => (r as any).id as string;
export const validos = (p?: string[]) => (p || []).filter((k) => ALL_PERMISSION_KEYS.includes(k));

/** Permisos de escritorio a dos tonos: a la izquierda roles o personal; a la derecha sus permisos. */
export function PermisosEscritorio({ h }: { h: HP }) {
  const [rolId, setRolId] = useState<string | null>(null);
  const [personaId, setPersonaId] = useState<string | null>(null);
  const roles = h.roles || [];
  const gente = h.usuarios || [];
  const enRoles = h.activeTab === 'roles';
  const rol = roles.find((r) => idDe(r) === rolId) ?? roles[0] ?? null;
  const persona = gente.find((u) => u.authUid === personaId) ?? gente[0] ?? null;
  const cargando = enRoles ? h.cargandoRoles : h.cargandoUsuarios;
  const borrar = h.rolToDelete;
  const conBorrar = borrar ? gente.filter((u) => u.roles?.includes(idDe(borrar))).length : 0;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Permisos" icono={ShieldCheck} descripcion="Qué puede hacer cada rol y qué rol tiene cada persona."
        accesos={<button type="button" onClick={h.abrirNuevoRol} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Plus className="h-4 w-4" />Nuevo rol</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex gap-1.5">
            {([['roles', 'Roles', ShieldCheck, roles.length], ['usuarios', 'Personal', Users, gente.length]] as const).map(([id, t, I, n]) => {
              const on = h.activeTab === id;
              return (
                <button key={id} type="button" onClick={() => h.setActiveTab(id)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && (id === 'roles' ? 'text-cyan-400' : 'text-slate-400'))} />{t}<span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{n}</span>
                </button>
              );
            })}
          </div>
          <p className="px-1 text-[13px] text-slate-400">{enRoles ? 'Elige un rol para marcar lo que puede hacer.' : 'Elige a una persona para darle o quitarle roles.'}</p>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {cargando ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : enRoles ? (!roles.length ? <Vacio I={ShieldCheck} t="Aún no hay roles" d="Crea el primero con Nuevo rol." /> : roles.map((r) => {
                const n = validos(r.permisos).length;
                return (
                  <button key={idDe(r)} type="button" onClick={() => setRolId(idDe(r))} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', rol && idDe(rol) === idDe(r) ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <ShieldCheck className={cn('h-5 w-5 shrink-0', n ? 'text-cyan-400' : 'text-amber-400')} />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{r.nombre}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{r.descripcion || `${gente.filter((u) => u.roles?.includes(idDe(r))).length} con este rol`}</span>
                    </span>
                    <span className={cn('shrink-0 text-[12.5px] font-semibold tabular-nums', n ? 'text-slate-300' : 'text-amber-400')}>{n} de {ALL_PERMISSION_KEYS.length}</span>
                  </button>
                );
              }))
              : (!gente.length ? <Vacio I={Users} t="No hay personal" d="Agrega usuarios en Configuraciones → Usuarios." /> : gente.map((u) => {
                const n = u.roles?.length || 0;
                return (
                  <button key={u.authUid} type="button" onClick={() => setPersonaId(u.authUid)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', persona?.authUid === u.authUid ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1e1e1e] text-[13px] font-bold text-slate-300">{iniciales(u.nombre)}</span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{u.nombre}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{u.email}</span>
                    </span>
                    <span className={cn('shrink-0 text-[12.5px] font-semibold', n ? 'text-cyan-400' : 'text-amber-400')}>{n ? `${n} ${n === 1 ? 'rol' : 'roles'}` : 'Sin rol'}</span>
                  </button>
                );
              }))}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {enRoles ? (rol ? <DetalleRolPermisos key={idDe(rol)} h={h} rol={rol} usan={gente.filter((u) => u.roles?.includes(idDe(rol))).length} />
              : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<ShieldCheck className="h-9 w-9" />} tono="sky" titulo="Elige un rol" texto="Selecciona uno de la lista o crea uno nuevo." /></div>)
            : (persona ? <DetallePersona h={h} u={persona} />
              : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Users className="h-9 w-9" />} tono="sky" titulo="Elige a una persona" texto="Selecciona a alguien de la lista para ver sus roles." /></div>)}
        </section>
      </div>

      <ModalRolPermisos h={h} />

      <Molde open={!!borrar} onCerrar={() => h.setRolToDelete(null)} ocupado={h.loading} onConfirmar={h.confirmarEliminarRol} tono="rose"
        titulo="Eliminar" descripcion={borrar?.nombre ?? ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar rol" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Permisos que se pierden" valor={`${validos(borrar.permisos).length}`} color="text-rose-400" pie={<span className="block truncate font-semibold text-slate-300">{borrar.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{borrar?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={ShieldOff} color="text-rose-400" t="El rol desaparece de la sucursal" d="Ya no podrás asignarlo a nadie." />
            <Efecto I={UserX} color="text-amber-400" t={conBorrar ? `${conBorrar} ${conBorrar === 1 ? 'persona pierde' : 'personas pierden'} sus permisos` : 'Nadie lo tiene asignado'} d={conBorrar ? 'Quedan sin lo que este rol les daba hasta que les asignes otro.' : 'No afecta a ningún usuario.'} />
          </ul>
        </>} />
    </div>
  );
}

const Vacio = ({ I, t, d }: { I: typeof Users; t: string; d: string }) => (
  <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
    <I className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
    <p className="text-[15px] font-semibold text-slate-200">{t}</p>
    <p className="max-w-[260px] text-[13px] text-slate-400">{d}</p>
  </div>
);
