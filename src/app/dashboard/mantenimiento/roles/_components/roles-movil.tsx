'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { useRoles } from '../_hooks/use-roles';

type H = ReturnType<typeof useRoles>;

/** Roles en el teléfono: lista con lupa, hoja para crear o editar y confirmación para eliminar. */
export function RolesMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const lista = h.rolesFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Nombre del rol…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Roles</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={() => { h.setEditingRol(null); h.setIsModalOpen(true); }}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nuevo</button>
        </div>
      )}

      {!h.cargando && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'rol' : 'roles'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={ShieldCheck} titulo={h.searchTerm ? 'Sin resultados' : 'Sin roles'} texto={h.searchTerm ? `Ninguno con «${h.searchTerm}».` : 'Toca Nuevo para crear uno.'} />
          : lista.slice(0, cuantos).map((r) => (
            <button key={r.docId} type="button" onClick={() => h.setEditingRol(r)} className="w-full py-3 text-left leading-tight active:bg-[#F6F8FB]">
              <span className="block text-[15.5px] font-semibold truncate">{r.nombre}</span>
              {r.descripcion && <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 line-clamp-2">{r.descripcion}</span>}
            </button>
          ))}
      </div>
      {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <Formulario h={h} />

      <HojaMovil open={!!h.rolToDelete} onOpenChange={(o) => !o && !h.loading && h.setRolToDelete(null)} titulo={`¿Eliminar ${h.rolToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDelete, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Se borrará de la sucursal. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Formulario({ h }: { h: H }) {
  const f = h.form;
  const editando = h.editingRol;
  const cerrar = () => { h.setIsModalOpen(false); h.setEditingRol(null); };
  return (
    <HojaMovil open={h.isModalOpen || !!editando} onOpenChange={(o) => !o && cerrar()} titulo={editando ? 'Editar rol' : 'Nuevo rol'} sub={editando ? `#${editando.idRol}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar rol', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() }}>
      <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Nombre (ej. Cajero)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />

      <Seccion titulo="Qué hace" ayuda="Opcional.">
        <textarea value={f.descripcion} onChange={(e) => f.setDescripcion(e.target.value)} placeholder="Ej. Cobra ventas y atiende mesas" rows={3}
          className="w-full rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 py-3 text-[16px] outline-none resize-none focus:ring-[#0B7C77] placeholder:text-[#8A97AB]" />
      </Seccion>

      {editando && (
        <button type="button" onClick={() => { h.setRolToDelete(editando); cerrar(); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar rol</button>
      )}
    </HojaMovil>
  );
}
