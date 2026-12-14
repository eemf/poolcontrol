'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useState } from 'react';
import { Building2, ChevronDown, Users } from '@/components/movil/iconos';
import { HojaMovil, ListaEleccion } from '@/components/movil/hoja';
import { Vacio } from '@/components/movil/vacio';
import { RaizMaestro, BarraTitulo, Segmento } from '../../_components/movil/comun-maestro';
import { FormularioUsuarioMaestroMovil } from './formulario-usuario-maestro-movil';
import type { useUsuariosMaestro } from '../_hooks/use-usuarios-maestro';

type H = ReturnType<typeof useUsuariosMaestro>;

const iniciales = (t: string) => t.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';

/** Usuarios del panel maestro en el teléfono: se elige la sucursal arriba y se ve, crea, edita o quita su personal. */
export function UsuariosMaestroMovil({ h }: { h: H }) {
  const [eligiendo, setEligiendo] = useState(false);
  const lista = h.filteredUsuarios;
  const filtrando = !!h.searchTerm || h.filtroAcceso !== 'todos';

  return (
    <RaizMaestro>
      <BarraTitulo titulo="Usuarios" lupa={{ valor: h.searchTerm, onCambio: h.setSearchTerm, placeholder: 'Nombre, correo o rol…' }}
        nuevo={h.selectedSucursalId ? { texto: 'Nuevo', onClick: () => h.handleOpenModal(null) } : undefined} />

      <button type="button" onClick={() => setEligiendo(true)} className="mt-4 h-11 w-full rounded-full bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 flex items-center gap-2 text-left active:bg-[#EDF1F7]">
        <Building2 className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />
        <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{h.selectedSucursalNombre || (h.isLoadingSucursales ? 'Cargando…' : 'Elige una sucursal')}</span>
        <ChevronDown className="h-4 w-4 text-[#8A97AB] shrink-0" />
      </button>

      <Segmento valor={h.filtroAcceso} onChange={h.setFiltroAcceso} opciones={[
        { id: 'todos', texto: 'Todos', n: h.conteos.todos },
        { id: 'global', texto: 'Varias', n: h.conteos.global },
        { id: 'base', texto: 'Solo esta', n: h.conteos.base },
      ]} />

      {!h.isLoading && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'usuario' : 'usuarios'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.isLoading ? <EsqueletoLista avatar className="mt-1" />
          : lista.length === 0 ? <Vacio icono={Users} titulo={filtrando ? 'Sin resultados' : 'Sin usuarios'} texto={filtrando ? 'Prueba con otro filtro o búsqueda.' : 'Toca Nuevo para agregar personal a esta sucursal.'} />
          : lista.map((u) => (
            <button key={u.docId} type="button" onClick={() => h.handleOpenModal(u)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
              <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] grid place-items-center text-[13px] font-bold">{iniciales(u.nombre || u.email || '')}</span>
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{u.nombre}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{u.email}</span>
              </span>
              <span className="text-right shrink-0 leading-tight">
                <span className="block text-[13px] font-semibold text-[#5A6B85]">{u.rol}</span>
                {u.accesoGlobal && <span className="block text-[11.5px] text-[#0B7C77] mt-0.5">Varias sucursales</span>}
              </span>
            </button>
          ))}
      </div>

      <HojaMovil open={eligiendo} onOpenChange={setEligiendo} titulo="Sucursal">
        <ListaEleccion vacio="No hay sucursales." valor={h.selectedSucursalId}
          opciones={h.sucursales.map((s) => ({ valor: s.id, texto: s.nombre, sub: `Sucursal ${s.idSucursal}` }))}
          onChange={(id) => { h.setSelectedSucursalId(id); setEligiendo(false); }} />
      </HojaMovil>

      <FormularioUsuarioMaestroMovil h={h} />

      <HojaMovil open={!!h.userToDelete} onOpenChange={(o) => !o && !h.loading && h.setUserToDelete(null)} titulo={`¿Eliminar a ${h.userToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDeleteUser, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Se quita de {h.selectedSucursalNombre || 'la sucursal'}. Su cuenta para entrar no se borra.</p>
      </HojaMovil>
    </RaizMaestro>
  );
}
