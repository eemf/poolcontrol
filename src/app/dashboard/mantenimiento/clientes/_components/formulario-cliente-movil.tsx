'use client';

import React, { useRef } from 'react';
import { Phone, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { CAMPO } from '@/components/movil/campos';
import type { Cliente } from '@/lib/tipos';
import type { useClientes } from '../_hooks/use-clientes';

type H = ReturnType<typeof useClientes>;
const TIPOS: Cliente['tipoCliente'][] = ['Cliente', 'Proveedor', 'Ambos'];
const etiqueta = 'block pb-1.5 text-[13px] font-medium text-[#5A6B85]';

/** Hoja para crear o editar un cliente: campos en píldora con la etiqueta arriba, permisos con interruptores y PIN en cuatro casillas. */
export function FormularioClienteMovil({ h }: { h: H }) {
  const f = h.formData;
  const set = (p: Partial<typeof f>) => h.setFormData((prev) => ({ ...prev, ...p }));
  const editando = h.editingCustomer;
  const abierto = h.isModalOpen || !!editando;
  const cerrar = () => { h.setIsModalOpen(false); h.setEditingCustomer(null); };
  const pinIncompleto = f.consumoInterno && f.pinConsumoInterno.length > 0 && f.pinConsumoInterno.length < 4;

  return (
    <HojaMovil open={abierto} onOpenChange={(o) => !o && cerrar()} titulo={editando ? 'Editar cliente' : 'Nuevo cliente'} sub={editando ? `Cliente #${editando.idcliente}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar cliente', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() || pinIncompleto }}>
      <div className="space-y-5">
        <label className="block">
          <span className={etiqueta}>Nombre</span>
          <input value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Ej. Juan Pérez" autoFocus={!editando} enterKeyHint="next" autoCapitalize="words"
            className={CAMPO} />
        </label>

        <label className="block">
          <span className={etiqueta}>Teléfono (opcional)</span>
          <span className="relative block">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#8A97AB] pointer-events-none" />
            <input value={f.telefono} onChange={(e) => set({ telefono: e.target.value })} placeholder="Ej. 5555 1234" inputMode="tel"
              className={cn(CAMPO, 'pl-11')} />
          </span>
        </label>

        <div>
          <p className={etiqueta}>Se registra como</p>
          <div className="grid grid-cols-3 h-12 p-1 rounded-full bg-[#F4F7FB]">
            {TIPOS.map((t) => (
              <button key={t} type="button" onClick={() => set({ tipoCliente: t })} aria-pressed={f.tipoCliente === t}
                className={cn('rounded-full text-[14.5px] font-semibold', f.tipoCliente === t ? 'bg-[#0B7C77] text-white' : 'text-[#5A6B85]')}>{t}</button>
            ))}
          </div>
        </div>

        <div>
          <p className={etiqueta}>Permisos</p>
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
