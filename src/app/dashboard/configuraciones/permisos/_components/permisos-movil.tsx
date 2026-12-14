'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Plus, ShieldCheck, Trash2, Users } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { Cabecera } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { PERMISSIONS_GROUPS } from '@/lib/config/permisos';
import type { Rol } from '@/lib/tipos';
import type { usePermisosConfig } from '../_hooks/use-permisos-config';

type H = ReturnType<typeof usePermisosConfig>;
const idDe = (r: Rol) => (r as unknown as { id: string }).id;
const iniciales = (t: string) => t.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';

function Marca({ si }: { si: boolean }) {
  return <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center', si ? 'bg-[#0B7C77] text-white' : 'ring-2 ring-inset ring-[#C9D3E1]')}>{si && <Check className="h-4 w-4" strokeWidth={3} />}</span>;
}

/** Permisos en el teléfono: Roles (qué puede hacer cada rol) y Personal (qué roles tiene cada usuario). */
export function PermisosMovil({ h }: { h: H }) {
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const roles = h.roles || [];
  const usuarios = h.usuarios || [];
  const nombreRol = new Map(roles.map((r) => [idDe(r), r.nombre]));
  const enRoles = h.activeTab === 'roles';
  const cargando = enRoles ? h.cargandoRoles : h.cargandoUsuarios;
  const usuario = usuarios.find((u) => u.authUid === usuarioId) || null;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <div className="flex items-center gap-2">
        <h1 className={cn(TITULO, 'flex-1')}>Permisos</h1>
        {enRoles && (
          <button type="button" onClick={h.abrirNuevoRol}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nuevo rol</button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
        {([['roles', 'Roles', roles.length], ['usuarios', 'Personal', usuarios.length]] as const).map(([v, t, n]) => (
          <button key={v} type="button" onClick={() => h.setActiveTab(v)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1 text-[14px] font-semibold', h.activeTab === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {t}<span className="text-[12.5px] font-semibold text-[#8A97AB] tabular-nums">{n}</span>
          </button>
        ))}
      </div>

      <p className="mt-3 text-[12.5px] text-[#8A97AB]">{enRoles ? 'Toca un rol para elegir lo que puede hacer.' : 'Toca una persona para asignarle roles.'}</p>

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {cargando ? <EsqueletoLista className="mt-1" />
          : enRoles ? (roles.length === 0 ? <Vacio icono={ShieldCheck} titulo="Sin roles" texto="Toca Nuevo rol para crear uno." />
            : roles.map((r) => {
              const n = r.permisos?.length || 0;
              return (
                <button key={idDe(r)} type="button" onClick={() => h.abrirEditarRol(r)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15.5px] font-semibold truncate">{r.nombre}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{r.descripcion || 'Sin descripción'}</span>
                  </span>
                  <span className={cn('text-[13px] font-semibold tabular-nums shrink-0', n ? 'text-[#0B7C77]' : 'text-[#B26A00]')}>{n ? `${n} ${n === 1 ? 'permiso' : 'permisos'}` : 'Sin permisos'}</span>
                </button>
              );
            }))
          : usuarios.length === 0 ? <Vacio icono={Users} titulo="Sin personal" texto="Agrega usuarios en Usuarios." />
          : usuarios.map((u) => {
            const suyos = (u.roles || []).map((id) => nombreRol.get(id)).filter(Boolean);
            return (
              <button key={u.authUid} type="button" onClick={() => setUsuarioId(u.authUid)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] grid place-items-center text-[13px] font-bold">{iniciales(u.nombre || u.email || '')}</span>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15.5px] font-semibold truncate">{u.nombre}</span>
                  <span className={cn('block text-[12.5px] mt-0.5 truncate', suyos.length ? 'text-[#8A97AB]' : 'text-[#B26A00]')}>{suyos.length ? suyos.join(', ') : 'Sin roles'}</span>
                </span>
                <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
              </button>
            );
          })}
      </div>

      <FormularioRol h={h} />

      <HojaMovil open={!!usuario} onOpenChange={(o) => !o && setUsuarioId(null)} titulo={usuario?.nombre || ''} sub="Toca un rol para darlo o quitarlo">
        <div className="divide-y divide-[#EEF1F6]">
          {roles.length === 0 ? <p className="py-6 text-center text-[14px] text-[#8A97AB]">No hay roles. Créalos en la pestaña Roles.</p>
            : roles.map((r) => {
              const si = !!usuario?.roles?.includes(idDe(r));
              return (
                <button key={idDe(r)} type="button" onClick={() => usuario && h.toggleRolAUsuario(usuario.authUid, idDe(r), usuario.roles || [])}
                  className="w-full py-3 flex items-center gap-3 text-left active:opacity-70">
                  <span className="flex-1 min-w-0 text-[15.5px] font-semibold truncate">{r.nombre}</span>
                  <Marca si={si} />
                </button>
              );
            })}
        </div>
      </HojaMovil>

      <HojaMovil open={!!h.rolToDelete} onOpenChange={(o) => !o && !h.loading && h.setRolToDelete(null)} titulo={`¿Eliminar ${h.rolToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.confirmarEliminarRol, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Se borrará el rol con sus permisos. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

/** Nuevo / editar rol: nombre, descripción y permisos por grupo (cada grupo en su página interna). */
function FormularioRol({ h }: { h: H }) {
  const f = h.modalForm;
  const editando = h.editingRol;
  const [grupo, setGrupo] = useState<string | null>(null);
  const cerrar = () => { setGrupo(null); h.handleCloseModal(); };
  const g = PERMISSIONS_GROUPS.find((x) => x.groupName === grupo);
  const todos = !!g && g.permissions.every((p) => f.permisos.has(p.key));
  const alternarTodos = () => g?.permissions.forEach((p) => { if (f.permisos.has(p.key) === todos) f.onTogglePermiso(p.key); });

  const pagina = g ? {
    onAtras: () => setGrupo(null),
    contenido: (
      <>
        <Cabecera titulo={g.groupName} sub={`${g.permissions.filter((p) => f.permisos.has(p.key)).length} de ${g.permissions.length}`} onAtras={() => setGrupo(null)}
          derecha={<button type="button" onClick={alternarTodos} className="h-9 px-3.5 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">{todos ? 'Ninguno' : 'Todos'}</button>} />
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 divide-y divide-[#EEF1F6]">
          {g.permissions.map((p) => (
            <button key={p.key} type="button" onClick={() => f.onTogglePermiso(p.key)} className="w-full py-3 flex items-center gap-3 text-left active:opacity-70">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold">{p.label}</span>
                {p.description && <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{p.description}</span>}
              </span>
              <Marca si={f.permisos.has(p.key)} />
            </button>
          ))}
        </div>
      </>
    ),
  } : undefined;

  return (
    <HojaMovil open={h.isRolModalOpen || !!editando} onOpenChange={(o) => !o && cerrar()} pagina={pagina} titulo={editando ? 'Editar rol' : 'Nuevo rol'}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar rol', onClick: () => h.manejarGuardarRol({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() }}>
      <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Nombre (ej. Cajero)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />

      <Seccion titulo="Qué hace" ayuda="Opcional.">
        <input value={f.descripcion} onChange={(e) => f.setDescripcion(e.target.value)} placeholder="Ej. Cobra ventas y atiende mesas"
          className="w-full h-12 rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 text-[16px] outline-none focus:ring-[#0B7C77] placeholder:text-[#8A97AB]" />
      </Seccion>

      <Seccion titulo={`Permisos · ${f.permisos.size}`}>
        <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
          {PERMISSIONS_GROUPS.map((x) => {
            const n = x.permissions.filter((p) => f.permisos.has(p.key)).length;
            return (
              <button key={x.groupName} type="button" onClick={() => setGrupo(x.groupName)} className="w-full min-h-[52px] pl-4 pr-3 flex items-center gap-2 text-left active:bg-[#EDF1F7]">
                <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{x.groupName}</span>
                <span className={cn('text-[13px] tabular-nums', n ? 'font-semibold text-[#0B7C77]' : 'text-[#8A97AB]')}>{n} de {x.permissions.length}</span>
                <ChevronRight className="h-5 w-5 text-[#8A97AB] shrink-0" />
              </button>
            );
          })}
        </div>
      </Seccion>

      {editando && (
        <button type="button" onClick={() => { h.setRolToDelete(editando); cerrar(); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar rol</button>
      )}
    </HojaMovil>
  );
}
