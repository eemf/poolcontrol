'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { BookUser, Plus, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { CAMPO } from '@/components/movil/campos';
import { MontoGrande } from '@/components/movil/monto-grande';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import type { useMantenimientoCuentas } from '../_hooks/use-mantenimiento-cuentas';

type H = ReturnType<typeof useMantenimientoCuentas>;
type Tipo = 'todas' | 'Efectivo' | 'Bancaria';

/** Cuentas en el teléfono: Todas/Efectivo/Bancaria, lupa, hoja para crear o editar y confirmación para eliminar. */
export function CuentasMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [tipo, setTipo] = useState<Tipo>('todas');
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const todas = h.filteredCuentas;
  const lista = useMemo(() => (tipo === 'todas' ? todas : todas.filter((c) => c.tipo === tipo)), [todas, tipo]);
  const conteo = (t: Tipo) => (t === 'todas' ? todas.length : todas.filter((c) => c.tipo === t).length);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Nombre de la cuenta…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Cuentas</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={() => h.handleOpenModal(null)}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nueva</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 p-1 rounded-full bg-[#F1F4F8]">
        {(['todas', 'Efectivo', 'Bancaria'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTipo(t)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1 text-[14px] font-semibold', tipo === t ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {t === 'todas' ? 'Todas' : t}<span className="text-[12.5px] font-semibold text-[#8A97AB] tabular-nums">{conteo(t)}</span>
          </button>
        ))}
      </div>

      {!h.cargando && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'cuenta' : 'cuentas'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={BookUser} titulo={h.searchTerm || tipo !== 'todas' ? 'Sin resultados' : 'Sin cuentas'} texto={h.searchTerm || tipo !== 'todas' ? 'Prueba con otro filtro o búsqueda.' : 'Toca Nueva para agregar una.'} />
          : lista.map((c) => (
            <button key={c.id} type="button" onClick={() => h.handleOpenModal(c)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{c.nombre}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{c.tipo}</span>
              </span>
              <span className={cn('text-[15.5px] font-bold tabular-nums shrink-0', c.saldo < 0 && 'text-[#C0392B]')}>{q(c.saldo)}</span>
            </button>
          ))}
      </div>

      <Formulario h={h} />

      <HojaMovil open={!!h.cuentaToDelete} onOpenChange={(o) => !o && !h.loading && h.setCuentaToDelete(null)} titulo={`¿Eliminar ${h.cuentaToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDelete, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Se borrará de la sucursal. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Formulario({ h }: { h: H }) {
  const f = h.formState;
  const editando = h.editingCuenta;
  return (
    <HojaMovil open={h.isModalOpen} onOpenChange={h.setIsModalOpen} titulo={editando ? 'Editar cuenta' : 'Nueva cuenta'}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar cuenta', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() || f.saldo === '' }}>
      <label className="block shrink-0">
        <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">Nombre</span>
        <input value={f.nombre} onChange={(e) => h.setFormState((p) => ({ ...p, nombre: e.target.value }))} placeholder="Ej. Caja chica" autoFocus={!editando} enterKeyHint="next" className={CAMPO} />
      </label>

      <Seccion titulo="Tipo">
        <Opciones columnas={2} opciones={[{ valor: 'Efectivo', texto: 'Efectivo' }, { valor: 'Bancaria', texto: 'Bancaria' }]} valor={f.tipo}
          onChange={(v) => h.setFormState((p) => ({ ...p, tipo: v as 'Efectivo' | 'Bancaria' }))} />
      </Seccion>

      <div className="shrink-0">
        <MontoGrande etiqueta={editando ? 'Saldo' : 'Saldo inicial'} valor={f.saldo} onCambio={(v) => h.setFormState((p) => ({ ...p, saldo: v }))} autoFocus={false} />
        {editando && <p className="mt-1.5 text-[12.5px] text-[#8A97AB]">Cambiar el saldo aquí no registra ningún movimiento.</p>}
      </div>

      {editando && (
        <button type="button" onClick={() => { h.setCuentaToDelete(editando); h.setIsModalOpen(false); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar cuenta</button>
      )}
    </HojaMovil>
  );
}
