'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useState } from 'react';
import { Building, ChevronRight, LogIn, MicOff, Pencil, Trash2 } from '@/components/movil/iconos';
import { HojaMovil, Interruptor } from '@/components/movil/hoja';
import { Vacio } from '@/components/movil/vacio';
import { RaizMaestro, BarraTitulo, Segmento, FilaAccion } from '../../_components/movil/comun-maestro';
import { FormularioSucursalMovil } from './formulario-sucursal-movil';
import type { useSucursalesAdmin, SucursalConDocId } from '../_hooks/use-sucursales-admin';
import { GRUPO } from '@/components/movil/campos';
import { cn } from '@/lib/utils';

type H = ReturnType<typeof useSucursalesAdmin>;

/** Sucursales del panel maestro en el teléfono: lista, hoja de acciones (entrar, voz, editar, eliminar) y formulario. */
export function SucursalesMovil({ h }: { h: H }) {
  const [sel, setSel] = useState<SucursalConDocId | null>(null);
  const [voz, setVoz] = useState(true);
  const abrir = (s: SucursalConDocId) => { setSel(s); setVoz(s.features?.asistenteVoz !== false); };
  const lista = h.filteredSucursales;
  const filtrando = !!h.searchTerm || h.filtroVoz !== 'todas';

  return (
    <RaizMaestro>
      <BarraTitulo titulo="Sucursales" lupa={{ valor: h.searchTerm, onCambio: h.setSearchTerm, placeholder: 'Nombre o dirección…' }}
        nuevo={h.hasPermissionError ? undefined : { texto: 'Nueva', onClick: () => h.handleOpenModal(null) }} />

      <Segmento valor={h.filtroVoz} onChange={h.setFiltroVoz} opciones={[
        { id: 'todas', texto: 'Todas', n: h.conteos.todas },
        { id: 'con-voz', texto: 'Con voz', n: h.conteos.conVoz },
        { id: 'sin-voz', texto: 'Sin voz', n: h.conteos.sinVoz },
      ]} />

      {!h.isLoading && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'sucursal' : 'sucursales'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.isLoading ? <EsqueletoLista avatar className="mt-1" />
          : h.hasPermissionError ? <Vacio icono={Building} titulo="Sin permiso" texto="Tu usuario no puede administrar las sucursales." />
          : lista.length === 0 ? <Vacio icono={Building} titulo={filtrando ? 'Sin resultados' : 'Sin sucursales'} texto={filtrando ? 'Prueba con otro filtro o búsqueda.' : 'Toca Nueva para registrar la primera.'} />
          : lista.map((s) => (
            <button key={s.docId} type="button" onClick={() => abrir(s)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
              <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] grid place-items-center text-[13px] font-bold tabular-nums">{s.idSucursal}</span>
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{s.nombre}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{s.direccion || 'Sin dirección'}</span>
              </span>
              {s.features?.asistenteVoz === false && <MicOff className="h-4 w-4 text-[#8A97AB] shrink-0" aria-label="Sin voz" />}
              <ChevronRight className="h-4 w-4 text-[#B7C1D1] shrink-0" />
            </button>
          ))}
      </div>

      <HojaMovil open={!!sel} onOpenChange={(o) => !o && setSel(null)} titulo={sel?.nombre || ''} sub={sel?.direccion || undefined}
        accion={{ texto: 'Entrar a la sucursal', onClick: () => sel && h.handleLoginAsSucursal(sel) }}>
        <Interruptor titulo="Asistente de voz" sub="Comandos de voz en esta sucursal" activo={voz}
          onChange={(v) => { if (!sel) return; setVoz(v); h.handleToggleVoice(sel, v); }} />
        <div className={cn('shrink-0', GRUPO)}>
          <FilaAccion icono={Pencil} texto="Editar sucursal" sub="Nombre, dirección y módulos" onClick={() => { const s = sel; setSel(null); h.handleOpenModal(s); }} />
          <FilaAccion icono={Trash2} texto="Eliminar sucursal" peligro onClick={() => { const s = sel; setSel(null); h.setSucursalToDelete(s); }} />
        </div>
        <p className="text-[12.5px] text-[#8A97AB] flex items-center gap-1.5"><LogIn className="h-3.5 w-3.5" />Entrar abre el panel de la sucursal con tu usuario.</p>
      </HojaMovil>

      <FormularioSucursalMovil h={h} />

      <HojaMovil open={!!h.sucursalToDelete} onOpenChange={(o) => !o && !h.loading && h.setSucursalToDelete(null)} titulo={`¿Eliminar ${h.sucursalToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar todo', onClick: h.handleDeleteSucursal, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Se borrarán sus inventarios, ventas y personal. Esto no se puede deshacer.</p>
      </HojaMovil>
    </RaizMaestro>
  );
}
