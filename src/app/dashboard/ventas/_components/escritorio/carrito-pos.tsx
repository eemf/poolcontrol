'use client';

import { format } from 'date-fns';
import { ShoppingCart, Trash2, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DetalleVenta } from '@/lib/tipos';
import { Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { aFecha, type V } from './comun';

/** Estado de un producto de la cuenta como etiqueta corta (nada si está pendiente y ya guardado). */
export function Estado({ d }: { d: DetalleVenta }) {
  const pagado = d.estado === 'Pagada';
  const parcial = !pagado && d.saldo < d.subtotal && d.saldo > 0.001;
  const nuevo = d.idDetalle === 0;
  if (!pagado && !parcial && !nuevo) return null;
  const [t, c] = pagado ? ['Pagado', 'bg-emerald-500/15 text-emerald-400'] : parcial ? [`Debe ${qq(d.saldo)}`, 'bg-amber-500/15 text-amber-400'] : ['Nuevo', 'bg-sky-500/15 text-sky-400'];
  return <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold', c)}>{t}</span>;
}

/** Fila de producto: cantidad en el círculo, nombre y estado, precio y hora, monto y quitar. */
export function FilaProducto({ d, onQuitar, compacta }: { d: DetalleVenta; onQuitar?: () => void; compacta?: boolean }) {
  const manual = d.idProducto === 'item-manual';
  const pagado = d.estado === 'Pagada';
  const conAbono = pagado || d.saldo < d.subtotal;
  return (
    <li className={cn('flex items-center gap-3 rounded-2xl px-2', compacta ? 'py-1.5' : 'py-2 hover:bg-[#252526]')}>
      <span className={cn('grid shrink-0 place-items-center rounded-full font-extrabold tabular-nums', compacta ? 'h-7 w-7 text-[11.5px]' : 'h-9 w-9 text-[13px]', manual ? 'bg-indigo-500/10 text-indigo-300' : 'bg-[#252526] text-slate-200')}>{d.cantidad}×</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-slate-100">
          <span className={cn('truncate', pagado && 'text-slate-500 line-through')}>{d.nombreProducto}</span><Estado d={d} />
        </p>
        <p className="truncate text-[12px] tabular-nums text-slate-500">
          {manual ? 'Cargo manual · ' : ''}{qq(d.precioUnitario ?? 0)} c/u · {format(aFecha(d.fechaAgregado), 'h:mm a')}
          {d.promocionAplicada && <span className="font-semibold text-emerald-400"> · {d.promocionAplicada.nombre}</span>}
        </p>
      </div>
      <div className="text-right leading-tight">
        {d.promocionAplicada && d.precioOriginal !== undefined && <p className="text-[11px] tabular-nums text-slate-500 line-through">{qq(d.precioOriginal * d.cantidad)}</p>}
        <p className={cn('text-[14px] font-semibold tabular-nums', pagado ? 'text-slate-500 line-through' : d.promocionAplicada ? 'text-emerald-400' : 'text-slate-100')}>{qq(d.subtotal)}</p>
      </div>
      {onQuitar && (
        <button type="button" onClick={onQuitar} disabled={conAbono} aria-label={`Quitar ${d.nombreProducto}`} title={conAbono ? 'Tiene pagos: no se puede quitar' : 'Quitar'}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 disabled:pointer-events-none disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
      )}
    </li>
  );
}

/** Productos de la venta abierta. */
export function CarritoPOS({ carrito, clienteSeleccionadoId, manejarEliminarDelCarrito }: V['cartProps']) {
  if (!carrito.length) {
    return (
      <div className="flex min-h-[260px] flex-col">
        {clienteSeleccionadoId
          ? <Ilustracion compacto icono={<ShoppingCart className="h-7 w-7" />} titulo="Sin productos todavía" texto="Busca un producto o cambia a cargo manual para agregarlo a la venta." />
          : <Ilustracion compacto icono={<UserRound className="h-7 w-7" />} titulo="Elige un cliente para empezar" texto="Busca al cliente arriba o escribe un nombre nuevo para crearlo. También puedes abrir una cuenta de la derecha." />}
      </div>
    );
  }
  return (
    <ul className="max-h-[calc(100vh-22rem)] min-h-[260px] overflow-y-auto pr-1">
      {carrito.map((d, i) => <FilaProducto key={d.idDetalle || `n${i}`} d={d} onQuitar={() => manejarEliminarDelCarrito(i)} />)}
    </ul>
  );
}
