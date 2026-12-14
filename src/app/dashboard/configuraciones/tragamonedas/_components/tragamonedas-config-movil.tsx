'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Dices, Plus, ShieldAlert, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import type { useConfigTragamonedas, EstadoTragamonedas } from '../_hooks/use-config-tragamonedas';

type H = ReturnType<typeof useConfigTragamonedas>;
type Filtro = 'todas' | EstadoTragamonedas;
const ESTADOS: { valor: EstadoTragamonedas; texto: string; color: string }[] = [
  { valor: 'activo', texto: 'Activa', color: 'text-[#0B7C77]' },
  { valor: 'mantenimiento', texto: 'Mantenimiento', color: 'text-[#B26A00]' },
  { valor: 'inactivo', texto: 'Inactiva', color: 'text-[#C0392B]' },
];

/** Tragamonedas en el teléfono: Todas/Activas/Mant./Inactivas, lupa y hojas para crear, editar y eliminar. */
export function TragamonedasConfigMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const todas = h.maquinasConDocId;
  const t = busca.trim().toLowerCase();
  const lista = todas.filter((m) => (filtro === 'todas' || m.estado === filtro) && (!t || `${m.nombre} ${m.modelo || ''}`.toLowerCase().includes(t)));
  const cuenta = (f: Filtro) => (f === 'todas' ? todas.length : todas.filter((m) => m.estado === f).length);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={busca} onCambio={setBusca} placeholder="Nombre o modelo…" onCerrar={() => { setBuscando(false); setBusca(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Tragamonedas</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" disabled={!!h.error} onClick={() => h.handleOpenModal(null)}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90 disabled:opacity-40"><Plus className="h-4 w-4" />Nueva</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-4 p-1 rounded-full bg-[#F1F4F8]">
        {([['todas', 'Todas'], ['activo', 'Activas'], ['mantenimiento', 'Mant.'], ['inactivo', 'Inact.']] as const).map(([v, txt]) => (
          <button key={v} type="button" onClick={() => setFiltro(v)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1 text-[13.5px] font-semibold', filtro === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {txt}<span className="text-[12px] font-semibold text-[#8A97AB] tabular-nums">{cuenta(v)}</span>
          </button>
        ))}
      </div>

      {!h.isLoading && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'máquina' : 'máquinas'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.isLoading ? <EsqueletoLista className="mt-1" />
          : h.error ? <Vacio icono={ShieldAlert} titulo="Sin permiso" texto="Tu usuario no puede ver las máquinas de esta sucursal." />
          : lista.length === 0 ? <Vacio icono={Dices} titulo={t || filtro !== 'todas' ? 'Sin resultados' : 'Sin máquinas'} texto={t || filtro !== 'todas' ? 'Prueba con otro filtro o búsqueda.' : 'Toca Nueva para agregar una.'} />
          : lista.map((m) => {
            const e = ESTADOS.find((x) => x.valor === m.estado);
            return (
              <button key={m.docId} type="button" onClick={() => h.handleOpenModal(m)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15.5px] font-semibold truncate">{m.nombre}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">#{m.idTragamonedas}{m.modelo && ` · ${m.modelo}`}</span>
                </span>
                <span className={cn('text-[13px] font-semibold shrink-0', e?.color || 'text-[#8A97AB]')}>{e?.texto || m.estado}</span>
              </button>
            );
          })}
      </div>

      <Formulario h={h} />

      <HojaMovil open={!!h.maquinaToDelete} onOpenChange={(o) => !o && h.setMaquinaToDelete(null)} titulo={`¿Eliminar ${h.maquinaToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDeleteMaquina, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Ya no aparecerá en la lista de máquinas. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Formulario({ h }: { h: H }) {
  const f = h.formState;
  const editando = h.editingMaquina;
  return (
    <HojaMovil open={h.isModalOpen} onOpenChange={(o) => (o ? h.setIsModalOpen(true) : h.handleCloseModal())} titulo={editando ? 'Editar máquina' : 'Nueva máquina'} sub={editando ? `#${editando.idTragamonedas}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar máquina', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() }}>
      <input value={f.nombre} onChange={(e) => h.handleFormChange('nombre', e.target.value)} placeholder="Nombre (ej. Máquina 01)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />

      <Seccion titulo="Modelo" ayuda="Opcional.">
        <input value={f.modelo || ''} onChange={(e) => h.handleFormChange('modelo', e.target.value)} placeholder="Ej. Cherry Master"
          className="w-full h-12 rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 text-[16px] outline-none focus:ring-[#0B7C77] placeholder:text-[#8A97AB]" />
      </Seccion>

      <Seccion titulo="Estado">
        <Opciones opciones={ESTADOS.map(({ valor, texto }) => ({ valor, texto }))} valor={f.estado} onChange={(v) => h.handleFormChange('estado', v)} />
      </Seccion>

      {editando && (
        <button type="button" onClick={() => { h.setMaquinaToDelete(editando); h.handleCloseModal(); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar máquina</button>
      )}
    </HojaMovil>
  );
}
