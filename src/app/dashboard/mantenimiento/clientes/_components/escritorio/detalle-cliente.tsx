'use client';

import { Contact, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { ClienteConDocId } from '../../_hooks/use-clientes';

const TIPO_ESTILO = {
  Cliente: { texto: 'Cliente habitual', color: 'text-sky-400' },
  Proveedor: { texto: 'Proveedor de mercadería', color: 'text-amber-400' },
  Ambos: { texto: 'Cliente y proveedor', color: 'text-teal-400' },
} as const;

const iniciales = (nombre: string) =>
  (nombre || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';

/** Detalle de un cliente en el panel derecho: sin líneas divisorias, celdas suaves y acciones directas. */
export function DetalleCliente({
  cliente,
  onEditar,
  onEliminar,
}: {
  cliente: ClienteConDocId;
  onEditar: () => void;
  onEliminar: () => void;
}) {
  const credito = cliente.permiteCredito !== false;
  const interno = !!cliente.consumoInterno;
  const tipo = TIPO_ESTILO[cliente.tipoCliente] ?? TIPO_ESTILO.Cliente;

  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-sky-500/15 text-[18px] font-extrabold text-sky-400">
          {iniciales(cliente.nombre)}
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">Registro #{cliente.idcliente}</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">
            {cliente.nombre}
          </h2>
          <p className={cn('mt-0.5 text-[14px] font-semibold', tipo.color)}>{tipo.texto}</p>
        </div>
      </div>

      {/* Ficha en 3 celdas suaves sin líneas divisorias */}
      <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
          <p className="text-[12px] text-slate-400">Teléfono</p>
          <p className="mt-0.5 truncate text-[15px] font-bold tabular-nums text-slate-100">
            {cliente.telefono || 'No registrado'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
          <p className="text-[12px] text-slate-400">Línea de crédito</p>
          <p className={cn('mt-0.5 flex items-center gap-1.5 text-[15px] font-bold', credito ? 'text-emerald-400' : 'text-rose-400')}>
            <span className={cn('h-2 w-2 rounded-full', credito ? 'bg-emerald-400' : 'bg-rose-400')} />
            {credito ? 'Habilitada' : 'Bloqueada'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
          <p className="text-[12px] text-slate-400">Consumo interno</p>
          <p className={cn('mt-0.5 flex items-center gap-1.5 text-[15px] font-bold', interno ? 'text-amber-400' : 'text-slate-400')}>
            {interno && <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />}
            {interno ? (cliente.pinConsumoInterno ? 'Con PIN' : 'Habilitado') : 'Deshabilitado'}
          </p>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onEditar}
          style={BLANCO}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
        >
          <Pencil className="h-4 w-4" />Editar cliente
        </button>
        <button
          type="button"
          onClick={onEliminar}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"
        >
          <Trash2 className="h-4 w-4 text-rose-400" />Eliminar
        </button>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-slate-500">
        <Contact className="h-3.5 w-3.5" />
        {credito
          ? 'Puede pasar cuentas a crédito desde el punto de venta y mesas.'
          : 'Solo puede pagar de contado; el paso a crédito está bloqueado.'}
      </p>
    </div>
  );
}
