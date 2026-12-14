'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Plus, ShieldAlert, UserCheck } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { FormularioUsuarioMovil, HojaContrasenaMovil } from './formulario-usuario-movil';
import type { useUsuariosSucursal } from '../_hooks/use-usuarios-sucursal';

type H = ReturnType<typeof useUsuariosSucursal>;

export const iniciales = (t: string) => t.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';

/** Usuarios de la sucursal en el teléfono: lista con lupa; nuevo, editar, contraseña y eliminar en hojas. */
export function UsuariosMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const lista = h.usuariosFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Nombre, correo o rol…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Usuarios</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" disabled={h.errorPermisos} onClick={() => { h.resetForm(); h.setIsModalOpen(true); }}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90 disabled:opacity-40"><Plus className="h-4 w-4" />Nuevo</button>
        </div>
      )}

      {!h.cargando && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'usuario' : 'usuarios'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista avatar className="mt-1" />
          : h.errorPermisos ? <Vacio icono={ShieldAlert} titulo="Sin permiso" texto="Tu usuario no puede ver los usuarios de esta sucursal." />
          : lista.length === 0 ? <Vacio icono={UserCheck} titulo={h.searchTerm ? 'Sin resultados' : 'Sin usuarios'} texto={h.searchTerm ? `Ninguno con «${h.searchTerm}».` : 'Toca Nuevo para dar acceso a alguien.'} />
          : lista.slice(0, cuantos).map((u) => (
            <button key={u.docId} type="button" onClick={() => h.setEditingUser(u)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
              <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] grid place-items-center text-[13px] font-bold">{iniciales(u.nombre || u.email || '')}</span>
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{u.nombre}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{u.email}</span>
              </span>
              <span className="text-[13px] font-semibold text-[#0B7C77] shrink-0 max-w-[35%] truncate">{u.rol}</span>
            </button>
          ))}
      </div>
      {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <FormularioUsuarioMovil h={h} />
      <HojaContrasenaMovil usuario={h.usuarioParaPassword} abierto={h.modalPasswordOpen} onOpenChange={h.setModalPasswordOpen} />

      <HojaMovil open={!!h.userToDelete} onOpenChange={(o) => !o && !h.loading && h.setUserToDelete(null)} titulo={`¿Quitar a ${h.userToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, quitar', onClick: h.handleDelete, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Se quitará de esta sucursal y ya no podrá entrar a ella.</p>
      </HojaMovil>
    </div>
  );
}
