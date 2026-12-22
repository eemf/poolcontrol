'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, ExternalLink, Lock, Trash2, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import { liquidada } from '@/app/dashboard/control-pagos/_components/movil/comun-pagos';
import type { PagoVisual } from '@/app/dashboard/control-pagos/_hooks/use-control-pagos';

export const COLOR_METODO: Record<string, string> = { Efectivo: 'text-emerald-400', Tarjeta: 'text-sky-400', 'Consumo Interno': 'text-violet-400' };

/** Detalle de un pago: cifras arriba y, por cada venta que cubrió, qué se pagó; abajo, eliminarlo si es del turno abierto. */
export function DetallePago({ p, operador, onEliminar }: { p: PagoVisual; operador: string; onEliminar?: () => Promise<void> }) {
  const [confirmar, setConfirmar] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const eliminar = async () => { setBorrando(true); try { await onEliminar?.(); setConfirmar(false); } finally { setBorrando(false); } };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[22px] font-bold text-slate-50">Pago {p.idsPagoTexto}</p>
          <p className="truncate text-[14px] text-slate-300">{p.clienteNombre}</p>
        </div>
        {onEliminar ? (
          <button type="button" onClick={() => setConfirmar(true)} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-[#252526] px-3.5 text-[13px] font-semibold text-rose-300 hover:bg-[#313131]">
            <Trash2 className="h-4 w-4 text-rose-400" />Eliminar pago
          </button>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 pt-1.5 text-[12.5px] text-slate-400" title="La caja de ese turno ya se cuadró; solo se eliminan pagos del turno abierto.">
            <Lock className="h-3.5 w-3.5" />Turno cerrado: no se puede eliminar
          </span>
        )}
      </header>

      <div className="grid grid-cols-2 gap-y-4 border-y border-[#2e2e2e] py-4 xl:grid-cols-4 xl:divide-x xl:divide-[#2e2e2e]">
        {([['Monto', qq(p.montoTotalPagado), 'text-emerald-400 text-[26px]', p.esMultiventa ? `Cubrió ${p.ventas.length} ventas` : `Venta #${p.ventas[0]?.idVenta ?? '—'}`],
          ['Forma de pago', p.metodoPago, cn('text-[18px]', COLOR_METODO[p.metodoPago] ?? 'text-slate-100'), ''],
          ['Cobró', operador, 'text-[18px] text-slate-100', ''],
          ['Fecha', format(p.fecha, 'h:mm a', { locale: es }), 'text-[18px] text-slate-100', format(p.fecha, "d 'de' MMMM yyyy", { locale: es })]] as const).map(([t, v, c, d], i) => (
          <div key={t} className={cn('min-w-0', i % 2 && 'pl-5', 'xl:px-5 xl:first:pl-0')}>
            <p className="text-[13px] text-slate-400">{t}</p>
            <p className={cn('truncate font-extrabold leading-tight tabular-nums tracking-[-0.01em]', c)}>{v}</p>
            {d && <p className="text-[12px] text-slate-400">{d}</p>}
          </div>
        ))}
      </div>

      {p.ventas.map((v) => (
        <section key={v.idVenta}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold text-slate-50">Venta #{v.idVenta}
              <span className={cn('ml-2.5 text-[12.5px] font-semibold', liquidada(v) ? 'text-emerald-400' : 'text-amber-400')}>{liquidada(v) ? 'Pagada completa' : 'Abono'}</span>
            </h3>
            <Link href={`/dashboard/historial-ventas?ventaId=${v.ventaDocId}`} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#252526] px-3.5 text-[12.5px] font-semibold text-slate-200 hover:bg-[#313131]">
              <ExternalLink className="h-3.5 w-3.5 text-sky-400" />Ver venta
            </Link>
          </div>
          <p className="mt-0.5 text-[13px] text-slate-400">Se cubrió {qq(v.montoPagadoVenta)}{v.ventaTotal ? ` de ${qq(v.ventaTotal)}` : ''}</p>
          <ul className="mt-1 divide-y divide-[#2e2e2e]">
            {v.itemsSaldados?.length ? v.itemsSaldados.map((it, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                <span className="min-w-0 truncate text-slate-200">{it.cantidad || 1} × {it.nombreProducto}{it.esVirtual && <span className="text-violet-400"> · virtual</span>}</span>
                <span className="shrink-0 font-bold tabular-nums text-slate-100">{qq(it.montoAplicado || 0)}</span>
              </li>
            )) : <li className="py-2.5 text-[13.5px] text-slate-400">Abono al saldo de la venta, sin detalle de productos.</li>}
          </ul>
        </section>
      ))}

      <p className="flex flex-wrap gap-x-4 text-[12.5px] text-slate-500">
        <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{format(p.fecha, "EEEE d 'de' MMMM, h:mm:ss a", { locale: es })}</span>
        <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" />{operador}</span>
      </p>

      <Molde open={confirmar} onCerrar={() => setConfirmar(false)} ocupado={borrando} onConfirmar={eliminar} tono="rose"
        titulo="Eliminar pago" descripcion={`Pago ${p.idsPagoTexto} · ${p.clienteNombre}`} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar pago" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={<Cifra etiqueta="Sale de la caja" valor={qq(p.montoTotalPagado)} color="text-rose-400" pie={p.metodoPago} />}
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al eliminarlo</p>
            <p className="text-[14px] leading-snug text-slate-200">Todo vuelve a como estaba antes de cobrarlo: los productos quedan otra vez con saldo y {p.esMultiventa ? 'las ventas vuelven' : 'la venta vuelve'} a quedar pendiente (o a crédito si lo era).</p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        } />
    </div>
  );
}
