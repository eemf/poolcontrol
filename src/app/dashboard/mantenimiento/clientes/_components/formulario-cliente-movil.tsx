'use client';

import React, { useRef } from 'react';
import { Phone, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import type { Cliente } from '@/lib/tipos';
import type { useClientes } from '../_hooks/use-clientes';

type H = ReturnType<typeof useClientes>;
const TIPOS: Cliente['tipoCliente'][] = ['Cliente', 'Proveedor', 'Ambos'];
const titulo = 'text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5';

/** Hoja para crear o editar un cliente: inicial y nombre arriba, datos en un grupo, permisos con interruptores y PIN en cuatro casillas. */
export function FormularioClienteMovil({ h }: { h: H }) {
  const f = h.formData;
  const set = (p: Partial<typeof f>) => h.setFormData((prev) => ({ ...prev, ...p }));
  const editando = h.editingCustomer;
  const abierto = h.isModalOpen || !!editando;
  const cerrar = () => { h.setIsModalOpen(false); h.setEditingCustomer(null); };
  const pinIncompleto = f.consumoInterno && f.pinConsumoInterno.length > 0 && f.pinConsumoInterno.length < 4;

  return (
    <HojaMovil open={abierto} onOpenChange={(o) => !o && cerrar()} titulo={editando ? 'Editar cliente' : 'Nuevo cliente'}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar cliente', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() || pinIncompleto }}>
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-2 pt-1">
          <span className="h-[72px] w-[72px] rounded-full bg-[#E1F3F2] text-[#0B7C77] grid place-items-center text-[30px] font-bold">{f.nombre.trim().charAt(0).toUpperCase() || '?'}</span>
          {editando && <span className="text-[12.5px] text-[#8A97AB]">#{editando.idcliente}</span>}
          <input value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Nombre" autoFocus={!editando} enterKeyHint="next"
            className="w-full text-center text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />
        </div>

        <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-white">
          <label className="flex items-center gap-3 px-4 min-h-[52px]">
            <Phone className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
            <input value={f.telefono} onChange={(e) => set({ telefono: e.target.value })} placeholder="Teléfono (opcional)" inputMode="tel"
              className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
          </label>
          <div className="px-4 py-3">
            <p className="text-[13px] text-[#5A6B85] mb-2">Se registra como</p>
            <div className="grid grid-cols-3 p-1 rounded-full bg-[#E6EBF2]">
              {TIPOS.map((t) => (
                <button key={t} type="button" onClick={() => set({ tipoCliente: t })} aria-pressed={f.tipoCliente === t}
                  className={cn('h-9 rounded-full text-[14px] font-semibold', f.tipoCliente === t ? 'bg-white shadow-sm text-[#14284B]' : 'text-[#5A6B85]')}>{t}</button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p className={titulo}>Permisos</p>
          <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-white">
            <Interruptor titulo="Puede dejar cuenta" sub="Se le puede vender al crédito" activo={f.permiteCredito} onChange={(v) => set({ permiteCredito: v })} />
            <Interruptor titulo="Consumo interno" sub="Para personal autorizado" activo={f.consumoInterno} onChange={(v) => set({ consumoInterno: v })} />
            {f.consumoInterno && (
              <div className="px-4 py-3">
                <p className="text-[13px] text-[#5A6B85] mb-2">PIN para autorizar el consumo</p>
                <Pin valor={f.pinConsumoInterno} onCambio={(v) => set({ pinConsumoInterno: v })} />
                {pinIncompleto && <p className="mt-2 text-[12.5px] text-[#B26A00]">El PIN lleva 4 números.</p>}
              </div>
            )}
          </div>
        </div>

        {editando && (
          <button type="button" onClick={() => { h.setCustomerToDelete(editando); h.setEditingCustomer(null); }}
            className="w-full h-11 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar cliente</button>
        )}
      </div>
    </HojaMovil>
  );
}

function Interruptor({ titulo, sub, activo, onChange }: { titulo: string; sub: string; activo: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={activo} onClick={() => onChange(!activo)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold">{titulo}</span>
        <span className="block text-[12.5px] text-[#5A6B85] mt-0.5">{sub}</span>
      </span>
      <span className={cn('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200', activo ? 'bg-[#0B7C77]' : 'bg-[#C9D3E1]')}>
        <span className={cn('absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(20,40,75,0.25)] transition-transform duration-200', activo && 'translate-x-5')} />
      </span>
    </button>
  );
}

/** Cuatro casillas con puntos; un solo campo numérico invisible encima recibe lo que se escribe. */
function Pin({ valor, onCambio }: { valor: string; onCambio: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative flex gap-2.5" onClick={() => ref.current?.focus()}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={cn('h-12 flex-1 rounded-[14px] bg-white grid place-items-center ring-1 ring-inset', i === valor.length ? 'ring-[#0B7C77] ring-[1.5px]' : 'ring-[#E3E8F0]')}>
          {i < valor.length && <span className="h-2.5 w-2.5 rounded-full bg-[#14284B]" />}
        </span>
      ))}
      <input ref={ref} value={valor} onChange={(e) => onCambio(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" aria-label="PIN"
        className="absolute inset-0 opacity-0 w-full" />
    </div>
  );
}
