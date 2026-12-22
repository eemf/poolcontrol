'use client';

import { Pause, Pencil, Percent, Play, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { Promocion } from '@/lib/tipos';
import type { ProductoElegiblePromo, PromocionConDocId } from '@/app/dashboard/mantenimiento/promociones/_hooks/use-promociones';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export const TIPO_LABEL: Record<Promocion['tipo'], string> = {
  nxm: 'NxM',
  precio_especial: 'Precio especial',
  combo: 'Combo',
  porcentaje: 'Descuento %',
};

export function beneficioCorto(p: Pick<Promocion, 'tipo' | 'cantidadLleva' | 'cantidadPaga' | 'precioPromocion' | 'cantidadRequerida' | 'precioPaquete' | 'porcentajeDescuento'>) {
  if (p.tipo === 'nxm') return `${p.cantidadLleva || 2}×${p.cantidadPaga || 1}`;
  if (p.tipo === 'precio_especial') return qq(p.precioPromocion ?? 0);
  if (p.tipo === 'combo') return `${p.cantidadRequerida || 2} × ${qq(p.precioPaquete ?? 0)}`;
  return `${p.porcentajeDescuento || 0}% off`;
}

export function textoVigencia(v?: Promocion['vigencia'] | null) {
  if (!v) return 'Siempre activa';
  const dias = v.diasSemana?.length ? v.diasSemana.map((d) => DIAS[d]).filter(Boolean).join(', ') : 'Todos los días';
  const horas = v.horaInicio && v.horaFin ? `${v.horaInicio}–${v.horaFin}` : '';
  return horas ? `${dias} · ${horas}` : dias;
}

/** Detalle de una promoción en el panel derecho: sin líneas divisorias, celdas suaves, productos y acciones. */
export function DetallePromocion({
  promo,
  mapaProductos,
  onEditar,
  onToggleActiva,
  onEliminar,
}: {
  promo: PromocionConDocId;
  mapaProductos: Map<string, ProductoElegiblePromo>;
  onEditar: () => void;
  onToggleActiva: () => void;
  onEliminar: () => void;
}) {
  const productos = (promo.productosIds || []).map((id) => ({
    id,
    info: mapaProductos.get(id),
  }));

  const subTipo =
    promo.tipo === 'nxm'
      ? promo.combinable
        ? 'NxM · combinable'
        : 'NxM · mismo producto'
      : TIPO_LABEL[promo.tipo];

  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <p className="text-[13.5px] text-slate-400">Promoción #{promo.idPromocion}</p>
      <h2 className="mt-0.5 text-[26px] font-bold leading-tight text-slate-50">{promo.nombre}</h2>
      {promo.descripcion && <p className="mt-1 text-[14px] text-slate-400">{promo.descripcion}</p>}

      <p className="mt-5 text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-50">
        {beneficioCorto(promo)}
      </p>
      <p className={cn('mt-1.5 text-[14px] font-semibold', promo.activa ? 'text-emerald-400' : 'text-slate-400')}>
        {promo.activa ? 'Activa · se aplica automáticamente en punto de venta' : 'Pausada · no se aplica en ventas'}
      </p>

      {/* Ficha en 3 celdas suaves sin líneas divisorias */}
      <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#252526] px-4 py-3">
          <p className="text-[12px] text-slate-400">Modalidad</p>
          <p className="mt-0.5 truncate text-[14.5px] font-bold text-slate-100">{subTipo}</p>
        </div>
        <div className="rounded-2xl bg-[#252526] px-4 py-3">
          <p className="text-[12px] text-slate-400">Vigencia</p>
          <p className="mt-0.5 truncate text-[14.5px] font-bold text-slate-100">{textoVigencia(promo.vigencia)}</p>
        </div>
        <div className="rounded-2xl bg-[#252526] px-4 py-3">
          <p className="text-[12px] text-slate-400">Alcance</p>
          <p className="mt-0.5 text-[14.5px] font-bold tabular-nums text-sky-400">
            {productos.length} {productos.length === 1 ? 'producto' : 'productos'}
          </p>
        </div>
      </div>

      {/* Productos aplicables sin líneas divisorias */}
      <h3 className="mt-7 text-[13px] font-medium text-slate-400">Productos aplicables</h3>
      {productos.length > 0 ? (
        <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {productos.map(({ id, info }, idx) => (
            <li
              key={`${id}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-xl bg-[#252526] px-3.5 py-2.5 text-[13.5px]"
            >
              <span className="min-w-0 truncate font-semibold text-slate-100">
                {info?.nombre || 'Producto no disponible'}
              </span>
              {info && (
                <span className="shrink-0 font-bold tabular-nums text-slate-400">{qq(info.precioVenta)}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[13.5px] text-slate-500">Sin productos asignados.</p>
      )}

      {/* Acciones */}
      <div className="mt-7 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onEditar}
          style={BLANCO}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
        >
          <Pencil className="h-4 w-4" />Editar promoción
        </button>
        <button
          type="button"
          onClick={onToggleActiva}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold hover:bg-[#313131]',
            promo.activa ? 'text-amber-300' : 'text-emerald-400',
          )}
        >
          {promo.activa ? <Pause className="h-4 w-4 text-amber-400" /> : <Play className="h-4 w-4 text-emerald-400" />}
          {promo.activa ? 'Pausar' : 'Activar'}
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
        <Percent className="h-3.5 w-3.5" />
        Las promociones ajustan el precio al cobrar sin alterar el precio base ni el descuento real de stock.
      </p>
    </div>
  );
}
