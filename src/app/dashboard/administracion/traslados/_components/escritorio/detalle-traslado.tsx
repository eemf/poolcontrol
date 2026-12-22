'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowRight, PackageCheck, RotateCcw, Truck, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { TrasladoInterSucursal } from '@/lib/tipos';

const fecha = (f: any) => (f?.toDate ? format(f.toDate(), "EEEE d 'de' MMMM yyyy, h:mm a", { locale: es }) : '—');

const ESTADO = {
  en_transito: { texto: 'En tránsito · esperando recepción', color: 'text-amber-400' },
  recibido: { texto: 'Recibido en sucursal destino', color: 'text-emerald-400' },
  cancelado: { texto: 'Cancelado · stock reintegrado a origen', color: 'text-rose-400' },
} as const;

/** Detalle de un traslado en el panel derecho: ruta, total, estado, participantes, productos y acciones. */
export function DetalleTraslado({
  t,
  sucursalId,
  onRecibir,
  onCancelar,
}: {
  t: TrasladoInterSucursal;
  sucursalId?: string | null;
  onRecibir: () => void;
  onCancelar: () => void;
}) {
  const esDestino = t.sucursalDestinoId === sucursalId;
  const esOrigen = t.sucursalOrigenId === sucursalId;
  const enTransito = t.estado === 'en_transito';
  const est = ESTADO[t.estado] ?? ESTADO.en_transito;

  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <p className="text-[13.5px] text-slate-400">Traslado #TR-{t.idTraslado}</p>
      <h2 className="mt-0.5 flex flex-wrap items-center gap-2 text-[24px] font-bold leading-tight text-slate-50">
        <span>{t.sucursalOrigenNombre}</span>
        <ArrowRight className="h-5 w-5 shrink-0 text-sky-400" />
        <span>{t.sucursalDestinoNombre}</span>
      </h2>
      <p className="mt-1 text-[13.5px] text-slate-400">{fecha(t.fechaEnvio)}</p>

      <p className="mt-5 text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-50">
        {qq(t.costoTotalTraslado)}
      </p>
      <p className={cn('mt-1.5 text-[14px] font-semibold', est.color)}>{est.texto}</p>

      {/* Participantes y observaciones */}
      <dl className="mt-6 divide-y divide-[#2e2e2e]/70 border-y border-[#2e2e2e]/70 text-[13.5px]">
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="flex items-center gap-2 text-slate-400"><User className="h-3.5 w-3.5 text-slate-500" />Enviado por</dt>
          <dd className="font-semibold text-slate-100">{t.usuarioEnvioNombre || '—'}</dd>
        </div>
        {t.estado === 'recibido' && (
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="flex items-center gap-2 text-slate-400"><PackageCheck className="h-3.5 w-3.5 text-emerald-400" />Recibido por</dt>
            <dd className="text-right leading-tight">
              <span className="block font-semibold text-slate-100">{t.usuarioRecepcionNombre || '—'}</span>
              {t.fechaRecepcion && <span className="text-[12px] text-slate-400">{fecha(t.fechaRecepcion)}</span>}
            </dd>
          </div>
        )}
        {t.observacionesEnvio && (
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-slate-400">Nota de envío</dt>
            <dd className="text-right text-slate-200">{t.observacionesEnvio}</dd>
          </div>
        )}
        {t.observacionesRecepcion && (
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-slate-400">Nota de recepción</dt>
            <dd className="text-right text-slate-200">{t.observacionesRecepcion}</dd>
          </div>
        )}
      </dl>

      {/* Productos */}
      <h3 className="mt-6 text-[13px] font-medium text-slate-400">
        {t.items.length} {t.items.length === 1 ? 'producto' : 'productos'} · {t.cantidadTotalItems}{' '}
        {t.cantidadTotalItems === 1 ? 'unidad' : 'unidades'}
      </h3>
      <ul className="mt-1 divide-y divide-[#2e2e2e]/60">
        {t.items.map((it, i) => (
          <li key={i} className="flex items-baseline justify-between gap-4 py-2">
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[15px] font-semibold text-slate-100">{it.nombreProducto}</span>
              <span className="block text-[12.5px] text-slate-400 tabular-nums">
                {it.cantidad} × {qq(it.costoUnitario)}
              </span>
            </span>
            <span className="shrink-0 text-[15px] font-bold tabular-nums text-slate-100">{qq(it.costoTotal)}</span>
          </li>
        ))}
      </ul>

      {/* Acciones disponibles según rol de la sucursal */}
      {enTransito && (esDestino || esOrigen) && (
        <div className="mt-7 flex flex-wrap gap-2">
          {esDestino && (
            <button
              type="button"
              onClick={onRecibir}
              style={BLANCO}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-600 px-5 text-[13.5px] font-semibold hover:bg-emerald-500"
            >
              <PackageCheck className="h-4 w-4" />Recibir traslado
            </button>
          )}
          {esOrigen && (
            <button
              type="button"
              onClick={onCancelar}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"
            >
              <RotateCcw className="h-4 w-4 text-rose-400" />Cancelar envío
            </button>
          )}
        </div>
      )}

      {enTransito && (
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-slate-500">
          <Truck className="h-3.5 w-3.5" />
          {esDestino
            ? 'Al confirmar la recepción, los productos se sumarán al inventario de esta sucursal.'
            : 'El stock ya se descontó de origen; si cancelas, las unidades regresan automáticamente.'}
        </p>
      )}
    </div>
  );
}
