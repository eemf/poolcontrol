'use client';

import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ExternalLink } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { useFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { RegistroAuditoria, Venta } from '@/lib/tipos';

/** Número de venta al que se refiere un registro (de sus detalles o de un título como «Nueva venta #226»). */
export const ventaDe = (r?: RegistroAuditoria | null): string | null => {
  if (!r) return null;
  const d = (r.detalles || {}) as Record<string, unknown>;
  const v = d.idVenta ?? d.ventaId;
  if (v !== undefined && v !== null && v !== '') return String(v);
  return /venta/i.test(r.titulo || '') ? r.titulo.match(/#(\d+)/)?.[1] ?? null : null;
};

const ESTADO: Record<string, [string, string]> = {
  Pagada: ['Pagada', 'bg-[#E4F4EA] text-[#1F8A4C]'], 'Pendiente de pago': ['Pendiente de pago', 'bg-[#FDF0D8] text-[#B26A00]'], credito: ['A crédito', 'bg-[#EFE8FA] text-[#6B3FA0]'],
};

/** La venta tal como está ahora: undefined mientras carga, null si no existe. */
export function useVentaDoc(id: string) {
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const [venta, setVenta] = useState<(Venta & { id: string }) | null | undefined>(undefined);
  useEffect(() => {
    if (!firestore || !sucursalId) return;
    let vivo = true;
    setVenta(undefined);
    getDoc(doc(firestore, `sucursales/${sucursalId}/ventas`, id))
      .then((s) => vivo && setVenta(s.exists() ? ({ ...(s.data() as Venta), id: s.id }) : null))
      .catch(() => vivo && setVenta(null));
    return () => { vivo = false; };
  }, [firestore, sucursalId, id]);
  return venta;
}

/** Cómo está la venta ahora y todo lo que se le hizo en el período cargado (toca un paso para verlo). */
export function VentaRelacionada({ id, actual, registros, nombreDe, onAbrir, onVerVenta }: {
  id: string; actual: RegistroAuditoria; registros: RegistroAuditoria[]; nombreDe: (r: RegistroAuditoria) => string; onAbrir: (r: RegistroAuditoria) => void; onVerVenta: (id: string) => void;
}) {
  const venta = useVentaDoc(id);

  const pasos = registros.filter((r) => ventaDe(r) === id).sort((a, b) => toDate(a.fecha).getTime() - toDate(b.fecha).getTime());
  const fila = (k: string, v: string, c?: string) => (
    <div className="flex justify-between gap-4 py-1.5 text-[14.5px]"><span className="text-[#5A6B85]">{k}</span><b className={cn('font-semibold tabular-nums text-right', c)}>{v}</b></div>
  );
  const est = venta ? ESTADO[venta.estado] || [venta.estado, 'bg-[#F1F4F8] text-[#5A6B85]'] : null;

  return (
    <section className="border-t border-[#EEF1F6] pt-3">
      <div className="flex items-center justify-between gap-2">
        <b className="text-[15.5px]">Venta #{id}</b>
        {est && <span className={cn('h-6 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center', est[1])}>{est[0]}</span>}
      </div>
      {venta === undefined ? <p className="mt-1 text-[13.5px] text-[#8A97AB]">Buscando la venta…</p>
        : venta === null ? <p className="mt-1 text-[13.5px] text-[#8A97AB]">La venta ya no existe o no se pudo abrir.</p>
        : (
          <div className="mt-1 divide-y divide-[#E3E8F0]">
            {fila('Cliente', venta.nombreCliente || 'Consumidor final')}
            {fila('Total', q(venta.total || 0))}
            {(venta.saldo || 0) > 0 && (venta.total || 0) - (venta.saldo || 0) > 0 && fila('Pagado', q((venta.total || 0) - (venta.saldo || 0)), 'text-[#1F8A4C]')}
            {(venta.saldo || 0) > 0 && fila('Saldo pendiente', q(venta.saldo), 'text-[#B26A00]')}
            {fila('Tipo', venta.tipoVenta === 'Rapida' ? 'Venta rápida' : 'Punto de venta')}
            {venta.metodoPago && fila('Forma de pago', venta.metodoPago)}
            {venta.esTrasladoCuenta && venta.sucursalDestinoNombre && fila('Trasladada a', venta.sucursalDestinoNombre)}
          </div>
        )}

      {pasos.length > 1 && (
        <div className="mt-3">
          <h4 className="text-[12.5px] font-medium text-[#5A6B85] pb-1">Historia de la venta en este período</h4>
          {pasos.map((r, i) => {
            const aqui = r.id === actual.id;
            return (
              <button key={r.id} type="button" disabled={aqui} onClick={() => onAbrir(r)} className="w-full flex gap-2.5 text-left">
                <span className="w-[52px] shrink-0 text-right text-[11.5px] text-[#5A6B85] tabular-nums pt-[2px]">{format(toDate(r.fecha), 'h:mm a', { locale: es })}</span>
                <span className="flex flex-col items-center shrink-0">
                  <i className={cn('mt-[6px] h-2.5 w-2.5 rounded-full', aqui ? 'bg-[#0B7C77] ring-4 ring-[#0B7C77]/15' : 'bg-[#B7C1D1]')} />
                  {i < pasos.length - 1 && <i className="flex-1 w-0.5 bg-[#DCE3EE] mt-0.5" />}
                </span>
                <span className="flex-1 min-w-0 pb-2.5 leading-tight">
                  <span className={cn('block text-[14px] truncate', aqui ? 'font-bold' : 'font-medium')}>{r.titulo}{aqui && ' · este'}</span>
                  <span className="block text-[12px] text-[#8A97AB] truncate">{format(toDate(r.fecha), 'd MMM', { locale: es })} · {nombreDe(r)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {venta && (
        <button type="button" onClick={() => onVerVenta(venta.id)} className="mt-1 h-9 px-3.5 rounded-full bg-white text-[13.5px] font-semibold text-[#0B7C77] inline-flex items-center gap-1.5 active:bg-[#E3E8F0]">
          <ExternalLink className="h-4 w-4" />Ver venta completa
        </button>
      )}
    </section>
  );
}
