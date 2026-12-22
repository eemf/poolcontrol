'use client';

import { Banknote, BookUser, Landmark, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { CuentaConId } from '@/app/dashboard/mantenimiento/cuentas/_hooks/use-mantenimiento-cuentas';

/** Detalle de una cuenta en el panel derecho: sin líneas divisorias, celdas suaves y acciones directas. */
export function DetalleCuenta({
  cuenta,
  saldoTotalGlobal,
  onEditar,
  onEliminar,
}: {
  cuenta: CuentaConId;
  saldoTotalGlobal: number;
  onEditar: () => void;
  onEliminar: () => void;
}) {
  const esEfectivo = cuenta.tipo === 'Efectivo';
  const Icono = esEfectivo ? Banknote : Landmark;
  const saldo = Number(cuenta.saldo) || 0;
  const pct = saldoTotalGlobal > 0 && saldo > 0 ? Math.round((saldo / saldoTotalGlobal) * 100) : 0;

  const estadoTexto =
    saldo > 0 ? 'Con fondos disponibles' : saldo < 0 ? 'Saldo negativo' : 'Sin fondos en cuenta';
  const estadoColor =
    saldo > 0 ? 'text-emerald-400' : saldo < 0 ? 'text-rose-400' : 'text-slate-400';

  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <Icono
          className={cn('h-10 w-10 shrink-0', esEfectivo ? 'text-emerald-400' : 'text-sky-400')}
          strokeWidth={1.6}
        />
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">Cuenta financiera</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{cuenta.nombre}</h2>
          <p className={cn('mt-0.5 text-[14px] font-semibold', esEfectivo ? 'text-emerald-400' : 'text-sky-400')}>
            {esEfectivo ? 'Efectivo en caja o resguardo' : 'Cuenta bancaria'}
          </p>
        </div>
      </div>

      <p
        className={cn(
          'mt-6 text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em]',
          saldo < 0 ? 'text-rose-400' : 'text-slate-50',
        )}
      >
        {qq(saldo)}
      </p>
      <p className={cn('mt-1.5 text-[14px] font-semibold', estadoColor)}>{estadoTexto}</p>

      {/* Ficha en 3 celdas suaves sin líneas divisorias */}
      <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
          <p className="text-[12px] text-slate-400">Tipo</p>
          <p className={cn('mt-0.5 text-[15px] font-bold', esEfectivo ? 'text-emerald-400' : 'text-sky-400')}>
            {cuenta.tipo}
          </p>
        </div>

        <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
          <p className="text-[12px] text-slate-400">Participación</p>
          <p className="mt-0.5 text-[15px] font-bold tabular-nums text-slate-100">{pct}% del total</p>
        </div>

        <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
          <p className="text-[12px] text-slate-400">Estado</p>
          <p className={cn('mt-0.5 flex items-center gap-1.5 text-[15px] font-bold', estadoColor)}>
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                saldo > 0 ? 'bg-emerald-400' : saldo < 0 ? 'bg-rose-400' : 'bg-slate-500',
              )}
            />
            {saldo > 0 ? 'Activa' : saldo < 0 ? 'Sobregiro' : 'En cero'}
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
          <Pencil className="h-4 w-4" />Editar cuenta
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
        <BookUser className="h-3.5 w-3.5" />
        Los cuadres semanales y movimientos de caja utilizan estas cuentas para llevar el saldo real.
      </p>
    </div>
  );
}
