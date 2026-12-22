'use client';

import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Pencil, ReceiptText, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { GastoConDocId } from '@/app/dashboard/gastos/_hooks/use-gastos';

const mayus = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');

/** Detalle de un gasto en el panel derecho: sin líneas divisorias, con celdas suaves y acciones directas. */
export function DetalleGasto({
  gasto,
  onEditar,
  onEliminar,
}: {
  gasto: GastoConDocId;
  onEditar: () => void;
  onEliminar: () => void;
}) {
  const pendiente = gasto.estado === 'pendiente';
  const fecha = gasto.fecha?.toDate ? gasto.fecha.toDate() : null;

  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <p className="text-[13.5px] text-slate-400">Gasto #{gasto.idGasto}</p>
      <h2 className="mt-0.5 text-[26px] font-bold leading-tight text-slate-50">
        {gasto.descripcion}
      </h2>
      {fecha && (
        <p className="mt-1 text-[14px] text-slate-400">
          {mayus(formatDistanceToNow(fecha, { addSuffix: true, locale: es }))} ·{' '}
          {format(fecha, "d 'de' MMMM yyyy, h:mm a", { locale: es })}
        </p>
      )}

      <p className="mt-5 text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-50">
        {qq(gasto.monto)}
      </p>
      <p className={cn('mt-1.5 text-[14px] font-semibold', pendiente ? 'text-amber-400' : 'text-emerald-400')}>
        {pendiente ? 'Pendiente · se descontará al cerrar caja' : 'Procesado · ya incluido en un cierre de caja'}
      </p>

      {/* Ficha compacta en celdas suaves sin líneas divisorias */}
      <div className="mt-6 grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[#252526] px-4 py-3">
          <p className="text-[12px] text-slate-400">Registro</p>
          <p className="mt-0.5 text-[15px] font-bold tabular-nums text-slate-100">#{gasto.idGasto}</p>
        </div>
        <div className="rounded-2xl bg-[#252526] px-4 py-3">
          <p className="text-[12px] text-slate-400">Estado</p>
          <p className={cn('mt-0.5 flex items-center gap-1.5 text-[15px] font-bold', pendiente ? 'text-amber-400' : 'text-emerald-400')}>
            <span className={cn('h-2 w-2 rounded-full', pendiente ? 'bg-amber-400' : 'bg-emerald-400')} />
            {pendiente ? 'Pendiente' : 'Procesado'}
          </p>
        </div>
        <div className="rounded-2xl bg-[#252526] px-4 py-3">
          <p className="text-[12px] text-slate-400">En caja</p>
          <p className="mt-0.5 text-[15px] font-bold text-slate-100">
            {pendiente ? 'Por descontar' : 'Descontado'}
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
          <Pencil className="h-4 w-4" />Editar gasto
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
        <ReceiptText className="h-3.5 w-3.5" />
        Al editar o eliminar un gasto pendiente, el total por descontar en caja se actualiza al instante.
      </p>
    </div>
  );
}
