'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Pencil, Receipt, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { CompraConDocId } from '@/app/dashboard/compras/_hooks/use-compras';

/** Detalle de una compra: proveedor, total, estado y lo que se compró; abajo, editar o eliminar. */
export function DetalleCompra({ c, onEditar, onEliminar }: { c: CompraConDocId; onEditar: () => void; onEliminar: () => void }) {
  const unidades = c.items.filter((i) => i.tipo === 'producto').reduce((s, i) => s + i.cantidad, 0);
  const gastos = c.items.filter((i) => i.tipo === 'gasto').length;
  const pendiente = c.estado === 'Pendiente';
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <p className="text-[13.5px] text-slate-400">Compra #{c.idCompra}</p>
      <h2 className="mt-0.5 text-[26px] font-bold leading-tight text-slate-50">{c.proveedorNombre || 'Varios'}</h2>
      <p className="mt-1 text-[14px] text-slate-400">{format(c.fecha.toDate(), "EEEE d 'de' MMMM yyyy, h:mm a", { locale: es })}</p>

      <p className="mt-5 text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-50">{qq(c.montoTotal)}</p>
      <p className={cn('mt-1.5 text-[14px] font-semibold', pendiente ? 'text-amber-400' : 'text-emerald-400')}>
        {pendiente ? 'Pendiente de pago al proveedor' : 'Pagada al proveedor'}
      </p>

      <h3 className="mt-7 text-[13px] font-medium text-slate-400">
        {unidades ? `${unidades} ${unidades === 1 ? 'unidad' : 'unidades'} al inventario` : 'Sin productos'}{gastos ? ` · ${gastos} ${gastos === 1 ? 'gasto directo' : 'gastos directos'}` : ''}
      </h3>
      <ul className="mt-1">
        {c.items.map((it, i) => (
          <li key={i} className="flex items-baseline justify-between gap-4 py-[7px]">
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[15px] font-semibold text-slate-100">{it.nombreProducto}</span>
              <span className="block text-[12.5px] text-slate-400">{it.tipo === 'producto' ? `${it.cantidad} × ${qq(it.costoUnitario)}` : 'Gasto directo'}</span>
            </span>
            <span className="shrink-0 text-[15px] font-bold tabular-nums text-slate-100">{qq(it.cantidad * it.costoUnitario)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7 flex gap-2">
        <button type="button" onClick={onEditar} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500">
          <Pencil className="h-4 w-4" />Editar compra
        </button>
        <button type="button" onClick={onEliminar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]">
          <Trash2 className="h-4 w-4 text-rose-400" />Eliminar
        </button>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-slate-500"><Receipt className="h-3.5 w-3.5" />Al editar o eliminar, el inventario se corrige solo.</p>
    </div>
  );
}
