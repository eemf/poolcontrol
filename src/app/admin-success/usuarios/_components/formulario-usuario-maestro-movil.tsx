'use client';

import React, { useState } from 'react';
import { Check, Eye, EyeOff, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil, Interruptor, Seccion } from '@/components/movil/hoja';
import type { useUsuariosMaestro } from '../_hooks/use-usuarios-maestro';
import { CAMPO, LISTA } from '@/components/movil/campos';

type H = ReturnType<typeof useUsuariosMaestro>;

const ETIQUETA = 'block pb-1.5 text-[13px] font-medium text-[#5A6B85]';

/** Marca redonda a la derecha de una fila para elegir (como los módulos del formulario de sucursal). */
function Marca({ si }: { si: boolean }) {
  return (
    <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center', si ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C9D3E1]')}>
      {si && <Check className="h-4 w-4" strokeWidth={3} />}
    </span>
  );
}

/**
 * Crear o editar un usuario de la sucursal elegida, con el mismo estilo del formulario de sucursal: cada campo con su
 * etiqueta, y el rol y las sucursales permitidas como listas planas para marcar (sin caja).
 */
export function FormularioUsuarioMaestroMovil({ h }: { h: H }) {
  const [ver, setVer] = useState(false);
  const f = h.form;
  const editando = h.editingUser;
  const listo = f.nombre.trim() && f.email.trim() && f.rol && (editando || f.password.length >= 6);
  const entra = f.accesoGlobal ? new Set([h.selectedSucursalId, ...f.sucursalesPermitidas]).size : 1;

  return (
    <HojaMovil open={h.isModalOpen} onOpenChange={(o) => !o && !h.loading && h.handleCloseModal()} titulo={editando ? 'Editar usuario' : 'Nuevo usuario'}
      sub={h.selectedSucursalNombre ? `Sucursal base: ${h.selectedSucursalNombre}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Crear usuario', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !listo }}>
      {/* shrink-0 en cada campo: con el teclado abierto la hoja se achica y los campos no deben aplastarse. */}
      <label className="block shrink-0">
        <span className={ETIQUETA}>Nombre completo</span>
        <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Ej. Samuel López" autoFocus={!editando} enterKeyHint="next" className={CAMPO} />
      </label>
      <label className="block shrink-0">
        <span className={ETIQUETA}>Correo</span>
        <input type="email" inputMode="email" autoCapitalize="none" value={f.email} onChange={(e) => f.setEmail(e.target.value)} disabled={!!editando}
          placeholder="correo@sucursal.com" enterKeyHint="next" className={CAMPO} />
        {editando && <span className="block pt-1.5 text-[12.5px] text-[#8A97AB]">El correo no se puede cambiar.</span>}
      </label>
      <label className="block shrink-0">
        <span className={ETIQUETA}>{editando ? 'Nueva contraseña' : 'Contraseña'}</span>
        <span className="relative block">
          <input type={ver ? 'text' : 'password'} autoComplete="new-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)}
            placeholder={editando ? 'Déjala vacía para no cambiarla' : 'Mínimo 6 caracteres'} className={cn(CAMPO, 'pr-12')} />
          <button type="button" aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVer(!ver)}
            className="absolute right-1.5 top-1.5 h-9 w-9 rounded-full grid place-items-center text-[#5A6B85] active:bg-[#E3E8F0]">{ver ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}</button>
        </span>
        {!editando && f.password && f.password.length < 6 && <span className="block pt-1.5 text-[12.5px] text-[#B45309]">Faltan {6 - f.password.length} caracteres.</span>}
      </label>

      <Seccion titulo="Rol">
        {h.roles.length === 0 ? <p className="py-2 text-[14px] text-[#5A6B85]">{h.isLoadingRoles ? 'Cargando roles…' : 'Esta sucursal no tiene roles.'}</p> : (
          <div role="radiogroup" aria-label="Rol" className={LISTA}>
            {h.roles.map((r) => {
              const id = (r as unknown as { id: string }).id;
              return (
                <button key={id} type="button" role="radio" aria-checked={f.rol === id} onClick={() => f.setRol(id)} className="w-full min-h-[52px] py-2 flex items-center gap-3 text-left active:opacity-70">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15.5px] font-semibold truncate">{r.nombre}</span>
                    {r.descripcion && <span className="block mt-0.5 text-[12.5px] text-[#8A97AB] truncate">{r.descripcion}</span>}
                  </span>
                  <Marca si={f.rol === id} />
                </button>
              );
            })}
          </div>
        )}
      </Seccion>

      <Interruptor titulo="Entrar a otras sucursales" sub="Podrá cambiar de sucursal sin volver a iniciar sesión" activo={f.accesoGlobal}
        onChange={(v) => { f.setAccesoGlobal(v); if (v && f.sucursalesPermitidas.length === 0) f.setSucursalesPermitidas(h.sucursales.map((s) => s.id)); }} />

      {f.accesoGlobal && (
        <Seccion titulo="Sucursales permitidas" ayuda={`Entra a ${entra === 1 ? '1 sucursal' : `${entra} sucursales`}. La base siempre queda incluida.`}>
          <div className={LISTA}>
            {h.sucursales.map((s) => {
              const base = s.id === h.selectedSucursalId;
              const marcada = base || f.sucursalesPermitidas.includes(s.id);
              return (
                <button key={s.id} type="button" role="checkbox" aria-checked={marcada} disabled={base}
                  onClick={() => f.setSucursalesPermitidas((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                  className="w-full min-h-[48px] py-2 flex items-center gap-3 text-left active:opacity-70 disabled:active:opacity-100">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className={cn('block text-[15.5px] truncate', marcada ? 'font-semibold' : 'text-[#5A6B85]')}>{s.nombre}</span>
                    {base && <span className="block mt-0.5 text-[12.5px] text-[#0B7C77] font-semibold">Base</span>}
                  </span>
                  <Marca si={marcada} />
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
