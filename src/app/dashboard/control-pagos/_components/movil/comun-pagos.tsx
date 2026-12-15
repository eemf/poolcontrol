'use client';

import React, { useEffect, useState } from 'react';
import { useVentaCompleta } from '@/app/dashboard/ventas/_components/movil/venta-completa-movil';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Banknote, Check, Coins, CreditCard, ExternalLink, ReceiptText, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import type { Tono } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { PagoVisual } from '../../_hooks/use-control-pagos';

export const METODO: Record<string, [LucideIcon, Tono]> = {
  Efectivo: [Banknote, 'verde'], Tarjeta: [CreditCard, 'marino'], 'Consumo Interno': [Coins, 'morado'],
};
export const metodoDe = (m: string): [LucideIcon, Tono] => METODO[m] || [ReceiptText, 'teal'];
export const liquidada = (v: PagoVisual['ventas'][number]) => !!v.ventaTotal && Math.abs(v.montoPagadoVenta - v.ventaTotal) < 0.05;
export const esAbono = (p: PagoVisual) => p.ventas.some((v) => v.ventaTotal && !liquidada(v));

/** Lista de opciones con marca en la elegida (filtros y período). */
export function Opciones<T extends string>({ titulo, opciones, valor, onCambio }: { titulo: string; opciones: [T, string][]; valor: T; onCambio: (v: T) => void }) {
  return (
    <section>
      <h3 className="pb-1 text-[13px] font-medium text-[#5A6B85]">{titulo}</h3>
      {opciones.map(([v, t]) => (
        <button key={v} type="button" onClick={() => onCambio(v)} className="w-full flex items-center justify-between gap-3 py-3 text-left text-[16px] border-b border-[#EEF1F6] last:border-0">
          <span className="truncate">{t}</span>{valor === v && <Check className="h-5 w-5 shrink-0 text-[#0B7C77]" strokeWidth={2.6} />}
        </button>
      ))}
    </section>
  );
}

/** Detalle de un pago: monto, datos y, por cada venta cubierta, qué se pagó y un enlace a la venta. */
export function HojaPago({ pago, operador, onCerrar, onEliminar }: { pago: PagoVisual | null; operador: string; onCerrar: () => void; onEliminar?: () => Promise<void> }) {
  const [confirmar, setConfirmar] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const vc = useVentaCompleta('Pago', pago?.id);
  useEffect(() => { setConfirmar(false); setBorrando(false); }, [pago?.id]);
  const eliminar = async () => { setBorrando(true); try { await onEliminar?.(); } finally { setBorrando(false); } };
  const fila = (k: string, v: string, c?: string) => (
    <div key={k} className="flex items-start justify-between gap-4 py-2.5 text-[15px]"><span className="text-[#5A6B85] shrink-0">{k}</span><b className={cn('text-right font-semibold', c)}>{v}</b></div>
  );
  return (
    <HojaMovil open={!!pago} onOpenChange={(o) => !o && onCerrar()} pagina={vc.pagina} capa={vc.capa} bloqueada={vc.bloqueada} titulo={pago ? `Pago ${pago.idsPagoTexto}` : 'Pago'} sub={pago?.clienteNombre}
      accion={onEliminar ? (confirmar ? { texto: 'Sí, eliminar pago', tono: 'peligro', onClick: eliminar, cargando: borrando } : { texto: 'Eliminar pago', tono: 'peligro', onClick: () => setConfirmar(true) }) : undefined}>
      {pago && (
        <>
          {confirmar && (
            <section className="rounded-2xl bg-[#FBEAEA] px-4 py-3 text-[14px]">
              <b className="block text-[15px] text-[#C0392B]">¿Eliminar este pago?</b>
              <p className="mt-1">Todo vuelve a como estaba antes de cobrarlo: los productos quedan otra vez con saldo, la venta vuelve a quedar pendiente (o a crédito si lo era) y {q(pago.montoTotalPagado)} salen de la caja del turno. No se puede deshacer.</p>
              <button type="button" onClick={() => setConfirmar(false)} disabled={borrando} className="mt-2 h-9 px-3.5 rounded-full bg-[#F1F4F8] text-[13.5px] font-semibold text-[#14284B] active:bg-[#F1F4F8]">No, dejarlo</button>
            </section>
          )}
          <p className="text-[34px] font-extrabold tabular-nums leading-none text-[#1F8A4C]">{q(pago.montoTotalPagado)}</p>
          <div className="divide-y divide-[#EEF1F6] -mt-2">
            {fila('Fecha', format(pago.fecha, "d 'de' LLLL yyyy · h:mm a", { locale: es }))}
            {fila('Forma de pago', pago.metodoPago)}
            {fila('Cobró', operador)}
            {pago.esMultiventa && fila('Cubrió', `${pago.ventas.length} ventas`)}
          </div>
          {pago.ventas.map((v) => (
            <section key={v.idVenta} className="border-t border-[#EEF1F6] pt-3">
              <div className="flex items-center justify-between gap-2">
                <b className="text-[15px]">Venta #{v.idVenta}</b>
                <span className={cn('h-6 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center', liquidada(v) ? 'bg-[#E4F4EA] text-[#1F8A4C]' : 'bg-[#FDF0D8] text-[#B26A00]')}>
                  {liquidada(v) ? 'Pagada completa' : 'Abono'}
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-[#5A6B85]">Se cubrió {q(v.montoPagadoVenta)}{v.ventaTotal ? ` de ${q(v.ventaTotal)}` : ''}</p>
              <div className="mt-2 divide-y divide-[#E3E8F0]">
                {v.itemsSaldados?.length ? v.itemsSaldados.map((it, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                    <span className="min-w-0 truncate">{it.cantidad || 1} × {it.nombreProducto}{it.esVirtual && <span className="text-[#6B3FA0]"> · virtual</span>}</span>
                    <b className="tabular-nums shrink-0">{q(it.montoAplicado || 0)}</b>
                  </div>
                )) : <p className="py-2 text-[13.5px] text-[#5A6B85]">Abono al saldo de la venta, sin detalle de productos.</p>}
              </div>
              <button type="button" onClick={() => vc.abrir(v.ventaDocId)} className="mt-2 h-9 px-3.5 rounded-full bg-[#F1F4F8] text-[13.5px] font-semibold text-[#0B7C77] inline-flex items-center gap-1.5 active:bg-[#E3E8F0]">
                <ExternalLink className="h-4 w-4" />Ver venta
              </button>
            </section>
          ))}
        </>
      )}
    </HojaMovil>
  );
}
