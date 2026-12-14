'use client';

import React, { useState } from 'react';
import { Check, Eye, EyeOff, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil, Interruptor, ListaEleccion, Seccion } from '@/components/movil/hoja';
import type { useUsuariosMaestro } from '../_hooks/use-usuarios-maestro';

type H = ReturnType<typeof useUsuariosMaestro>;
const CAMPO = 'w-full h-12 shrink-0 rounded-[14px] bg-[#F4F7FB] px-4 text-[16px] outline-none ring-1 ring-inset ring-[#E6EBF2] focus:ring-[#0B7C77] placeholder:text-[#8A97AB] disabled:opacity-60';

/** Crear o editar un usuario de la sucursal elegida: datos, contraseña, rol y acceso a varias sucursales. */
export function FormularioUsuarioMaestroMovil({ h }: { h: H }) {
  const [ver, setVer] = useState(false);
  const f = h.form;
  const editando = h.editingUser;
  const listo = f.nombre.trim() && f.email.trim() && f.rol && (editando || f.password.length >= 6);

  return (
    <HojaMovil open={h.isModalOpen} onOpenChange={(o) => !o && !h.loading && h.handleCloseModal()} titulo={editando ? 'Editar usuario' : 'Nuevo usuario'} sub={h.selectedSucursalNombre}
      accion={{ texto: editando ? 'Guardar cambios' : 'Crear usuario', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !listo }}>
      <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Nombre (ej. Samuel L.)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />
      <input type="email" inputMode="email" autoCapitalize="none" value={f.email} onChange={(e) => f.setEmail(e.target.value)} disabled={!!editando} placeholder="Correo" className={CAMPO} />
      <label className="relative block shrink-0">
        <input type={ver ? 'text' : 'password'} autoComplete="new-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)}
          placeholder={editando ? 'Nueva contraseña (opcional)' : 'Contraseña, mínimo 6'} className={cn(CAMPO, 'pr-12')} />
        <button type="button" aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVer(!ver)}
          className="absolute right-1.5 top-1.5 h-9 w-9 rounded-full grid place-items-center text-[#5A6B85] active:bg-[#E3E8F0]">{ver ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}</button>
      </label>
      {editando && <p className="-mt-2 text-[12.5px] text-[#8A97AB]">Déjala vacía para no cambiarla.</p>}

      <Seccion titulo="Rol">
        <ListaEleccion vacio={h.isLoadingRoles ? 'Cargando roles…' : 'Esta sucursal no tiene roles.'} valor={f.rol} onChange={f.setRol}
          opciones={h.roles.map((r) => ({ valor: (r as unknown as { id: string }).id, texto: r.nombre, sub: r.descripcion }))} />
      </Seccion>

      <Interruptor titulo="Varias sucursales" sub="Puede ver y cambiar entre sucursales" activo={f.accesoGlobal}
        onChange={(v) => { f.setAccesoGlobal(v); if (v && f.sucursalesPermitidas.length === 0) f.setSucursalesPermitidas(h.sucursales.map((s) => s.id)); }} />

      {f.accesoGlobal && (
        <Seccion titulo={`Sucursales permitidas · ${f.sucursalesPermitidas.length} de ${h.sucursales.length}`}>
          <div className="rounded-[16px] bg-[#EDF1F7] divide-y divide-[#DCE3EE] overflow-hidden">
            {h.sucursales.map((s) => {
              const marcada = f.sucursalesPermitidas.includes(s.id) || s.id === h.selectedSucursalId;
              const base = s.id === h.selectedSucursalId;
              return (
                <button key={s.id} type="button" disabled={base} onClick={() => f.setSucursalesPermitidas((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                  className="w-full min-h-[48px] px-4 flex items-center gap-3 text-left active:bg-[#DCE3EE]">
                  <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{s.nombre}</span>
                  {base && <span className="text-[12px] text-[#8A97AB]">Base</span>}
                  <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center', marcada ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C9D3E1]')}>
                    {marcada && <Check className="h-4 w-4" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </Seccion>
      )}

      {editando && (
        <button type="button" onClick={() => { h.handleCloseModal(); h.setUserToDelete(editando); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar usuario</button>
      )}
    </HojaMovil>
  );
}
