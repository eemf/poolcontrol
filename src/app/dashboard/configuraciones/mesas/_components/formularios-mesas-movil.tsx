'use client';

import React from 'react';
import { Plus, Trash2, X } from '@/components/movil/iconos';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { Contador } from '@/app/dashboard/mantenimiento/productos/_components/formulario-producto-movil';
import type { useConfigMesas } from '../_hooks/use-config-mesas';
import type { Mesa, Tarifa } from '../_types/mesas-config-types';

type H = ReturnType<typeof useConfigMesas>;
const TIPOS: { valor: Mesa['tipoDeMesa']; texto: string }[] = [
  { valor: 'Billar Pool', texto: 'Pool' }, { valor: 'Carambola', texto: 'Carambola' }, { valor: 'Consola', texto: 'Videojuegos' },
];
const NOMBRE = 'w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold';
const BORRAR = 'w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]';
const num = (v: number | '') => (v === '' ? 0 : v);

/** Nueva / editar estación: número, tipo y tarifa. El número no cambia al editar (es la clave del documento). */
export function FormularioEstacion({ h }: { h: H }) {
  const f = h.mesaForm;
  const editando = h.editingMesa;
  const pon = (p: Partial<typeof f>) => h.setMesaForm((x) => ({ ...x, ...p }));
  const repetida = !editando && h.mesasConDocId.some((m) => m.numeroMesa === f.numeroMesa);
  // Primero las tarifas del mismo tipo de estación.
  const tarifas = [...h.tarifasConDocId].sort((a, b) => Number(b.tipoDeMesa === f.tipoDeMesa) - Number(a.tipoDeMesa === f.tipoDeMesa));
  const cerrar = () => h.setIsMesaModalOpen(false);

  return (
    <HojaMovil open={h.isMesaModalOpen} onOpenChange={h.setIsMesaModalOpen} titulo={editando ? 'Editar estación' : 'Nueva estación'}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar estación', onClick: () => h.handleMesaSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.numeroMesa || !f.tarifaId || repetida }}>
      <div className="shrink-0 rounded-2xl bg-[#F4F7FB] overflow-hidden">
        {editando
          ? <div className="flex items-center pl-4 pr-4 min-h-[52px]"><span className="flex-1 text-[15px] font-semibold">Número</span><span className="text-[17px] font-bold tabular-nums">{f.numeroMesa}</span></div>
          : <Contador etiqueta="Número" valor={f.numeroMesa || ''} onCambio={(v) => pon({ numeroMesa: num(v) })} />}
      </div>
      {repetida && <p className="-mt-2 text-[12.5px] text-[#C0392B]">Ya existe una estación con el número {f.numeroMesa}.</p>}
      {editando && <p className="-mt-2 text-[12.5px] text-[#8A97AB]">El número no se puede cambiar.</p>}

      <Seccion titulo="Tipo">
        <Opciones opciones={TIPOS} valor={f.tipoDeMesa} onChange={(v) => pon({ tipoDeMesa: v })} />
      </Seccion>

      <Seccion titulo="Tarifa">
        {tarifas.length ? <Opciones columnas={2} opciones={tarifas.map((t) => ({ valor: t.docId, texto: t.nombre }))} valor={f.tarifaId} onChange={(v) => pon({ tarifaId: v })} />
          : <p className="text-[14px] text-[#8A97AB]">No hay tarifas. Créalas en la pestaña Tarifas.</p>}
      </Seccion>

      {editando && <button type="button" onClick={() => { h.setMesaToDelete(editando); cerrar(); }} className={BORRAR}><Trash2 className="h-4 w-4" />Eliminar estación</button>}
    </HojaMovil>
  );
}

/** Nueva / editar tarifa: nombre, tipo, cálculo (por minuto o por intervalos) y controles si es de videojuegos. */
export function FormularioTarifa({ h }: { h: H }) {
  const f = h.tarifaForm;
  const editando = h.editingTarifa;
  const pon = (p: Partial<typeof f>) => h.setTarifaForm((x) => ({ ...x, ...p }));
  const nuevo = h.nuevoIntervalo;
  const porMinuto = f.tipoDeCalculo === 'Por minuto';
  const listo = f.nombre.trim() && (porMinuto ? (f.costoPorMinuto || 0) > 0 : (f.intervalos?.length || 0) > 0);

  return (
    <HojaMovil open={h.isTarifaModalOpen} onOpenChange={h.setIsTarifaModalOpen} titulo={editando ? 'Editar tarifa' : 'Nueva tarifa'} sub={editando ? `#${editando.idTarifa}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar tarifa', onClick: () => h.handleTarifaSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !listo }}>
      <input value={f.nombre} onChange={(e) => pon({ nombre: e.target.value })} placeholder="Nombre (ej. Estándar pool)" autoFocus={!editando} className={NOMBRE} />

      <Seccion titulo="Para">
        <Opciones opciones={TIPOS} valor={f.tipoDeMesa} onChange={(v) => pon({ tipoDeMesa: v })} />
      </Seccion>

      <Seccion titulo="Cobro">
        <Opciones columnas={2} opciones={[{ valor: 'Por minuto' as Tarifa['tipoDeCalculo'], texto: 'Por minuto' }, { valor: 'Por intervalo' as Tarifa['tipoDeCalculo'], texto: 'Por intervalos' }]}
          valor={f.tipoDeCalculo} onChange={(v) => pon({ tipoDeCalculo: v })} />
      </Seccion>

      {porMinuto ? (
        <div className="shrink-0 rounded-2xl bg-[#F4F7FB] overflow-hidden">
          <FilaMonto etiqueta="Costo por minuto" valor={f.costoPorMinuto ?? ''} onCambio={(v) => pon({ costoPorMinuto: num(v) })} />
        </div>
      ) : (
        <Seccion titulo="Intervalos" ayuda="Ej. 60 minutos por Q10.00. Se cobran en el orden de la lista.">
          <div className="space-y-2">
            {(f.intervalos || []).map((i, idx) => (
              <div key={idx} className="flex items-center gap-2 rounded-[14px] bg-[#F4F7FB] pl-4 pr-1.5 min-h-[48px]">
                <span className="flex-1 text-[15px] font-semibold tabular-nums">{i.duracionMinutos} min</span>
                <span className="text-[15px] font-bold tabular-nums">{q(i.precio)}</span>
                <button type="button" aria-label="Quitar intervalo" onClick={() => h.handleRemoveIntervalo(idx)} className="h-9 w-9 rounded-full grid place-items-center text-[#C0392B] active:bg-[#FBEAEA]"><X className="h-4 w-4" /></button>
              </div>
            ))}
            <div className="shrink-0 rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden ring-1 ring-inset ring-[#E6EBF2]">
              <Contador etiqueta="Minutos" valor={nuevo.duracionMinutos || ''} onCambio={(v) => h.setNuevoIntervalo((p) => ({ ...p, duracionMinutos: num(v) }))} />
              <FilaMonto etiqueta="Precio" valor={nuevo.precio || ''} onCambio={(v) => h.setNuevoIntervalo((p) => ({ ...p, precio: num(v) }))} />
            </div>
            <button type="button" onClick={h.handleAddIntervalo} disabled={!(nuevo.duracionMinutos > 0 && nuevo.precio > 0)}
              className="w-full h-11 rounded-full bg-[#E6F4F3] text-[15px] font-semibold text-[#0B7C77] inline-flex items-center justify-center gap-1.5 disabled:opacity-40"><Plus className="h-4 w-4" />Agregar intervalo</button>
          </div>
        </Seccion>
      )}

      {f.tipoDeMesa === 'Consola' && (
        <Seccion titulo="Controles">
          <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
            <Contador etiqueta="Incluidos" valor={f.controlesBase ?? ''} onCambio={(v) => pon({ controlesBase: num(v) })} />
            <FilaMonto etiqueta="Extra por control / hora" valor={f.costoControlExtra ?? ''} onCambio={(v) => pon({ costoControlExtra: num(v) })} />
          </div>
        </Seccion>
      )}

      {editando && <button type="button" onClick={() => { h.setTarifaToDelete(editando); h.setIsTarifaModalOpen(false); }} className={BORRAR}><Trash2 className="h-4 w-4" />Eliminar tarifa</button>}
    </HojaMovil>
  );
}
