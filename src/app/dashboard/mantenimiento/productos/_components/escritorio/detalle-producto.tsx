'use client';

import { MapPin, Package, Pencil, Trash2, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { q } from '@/components/movil/filas';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { ProductoConDocId } from '@/app/dashboard/mantenimiento/productos/_hooks/use-catalogo-productos';

const Celda = ({ t, v, color }: { t: string; v: string; color?: string }) => (
  <div className="rounded-2xl bg-[#252526] px-4 py-3.5">
    <p className="text-[12px] text-slate-400">{t}</p>
    <p className={cn('mt-0.5 truncate text-[16px] font-bold tabular-nums text-slate-100', color)}>{v}</p>
  </div>
);

/** Ganancia por unidad y su porcentaje sobre el precio de compra. */
export function margen(compra: number, venta: number) {
  const g = (venta || 0) - (compra || 0);
  return { g, pct: compra > 0 ? Math.round((g / compra) * 100) : null };
}

/** Producto elegido en el panel derecho: precios, existencia, ubicación y preparaciones, con editar y eliminar. */
export function DetalleProducto({ p, onEditar, onEliminar }: { p: ProductoConDocId; onEditar: () => void; onEliminar: () => void }) {
  const { g, pct } = margen(p.precioCompra, p.precioVenta);
  const min = p.existenciaMinima || 0;
  const bajo = p.existencia <= min;
  const preps = p.preparaciones || [];
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-sky-500/15 text-sky-400"><Package className="h-7 w-7" strokeWidth={1.7} /></span>
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">Producto #{p.idProducto ?? p.docId}</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{p.nombre}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold text-sky-400"><MapPin className="h-4 w-4" />{p.ubicacion || 'Sin ubicación'}</p>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Celda t="Precio de venta" v={q(p.precioVenta)} color="text-sky-400" />
        <Celda t="Precio de compra" v={p.precioCompra ? q(p.precioCompra) : 'Sin registrar'} />
        <Celda t="Ganancia por unidad" v={`${q(g)}${pct !== null ? ` · ${pct}%` : ''}`} color={g < 0 ? 'text-rose-400' : 'text-emerald-400'} />
        <Celda t="Existencia" v={`${p.existencia}${min ? ` / mín. ${min}` : ''}`} color={bajo ? 'text-amber-400' : undefined} />
      </div>

      {bajo && (
        <Nota tono="aviso" className="mt-3 text-[13.5px]">
          {p.existencia <= 0 ? 'Se terminó: ya no hay existencia.' : `Por acabarse: quedan ${p.existencia} y el mínimo es ${min}.`} Regístralo en la próxima compra.
        </Nota>
      )}

      <div className="mt-7">
        <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-slate-400"><Utensils className="h-4 w-4 text-amber-400" />Preparaciones</p>
        {preps.length ? preps.map((x, i) => (
          <div key={i} className="flex items-baseline justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block truncate text-[14.5px] font-semibold text-slate-100">{x.nombre}</span>
              <span className="block truncate text-[12.5px] text-slate-400">{x.ingredientes?.length ? `Descuenta ${x.ingredientes.map((n) => `${n.cantidad} × ${n.nombreProducto}`).join(', ')}` : 'No descuenta otros productos'}</span>
            </span>
            <span className="shrink-0 text-[14.5px] font-bold tabular-nums text-slate-100">{q(x.precioVenta)}</span>
          </div>
        )) : <Nota tono="info" className="py-2 text-[13.5px]">Se vende tal cual, sin variantes.</Nota>}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={onEditar} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Pencil className="h-4 w-4" />Editar producto</button>
        <button type="button" onClick={onEliminar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"><Trash2 className="h-4 w-4" />Eliminar</button>
      </div>
    </div>
  );
}
