'use client';

import { useEffect, useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronRight, Clock, Coins, Gift, HandCoins, ReceiptText, ShoppingBasket, Trash2, Undo2, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { MovimientoRecientePOS, TipoMovimientoPOS } from '../../_types/movimiento-pos';

export const TIPOS: Partial<Record<TipoMovimientoPOS, { I: typeof Zap; c: string; t: string }>> = {
  venta_rapida: { I: Zap, c: 'text-amber-400', t: 'Venta rápida' },
  venta_creada: { I: ReceiptText, c: 'text-emerald-400', t: 'Cuenta creada' },
  productos_agregados: { I: ShoppingBasket, c: 'text-sky-400', t: 'Productos agregados' },
  pago: { I: HandCoins, c: 'text-teal-400', t: 'Cobro de cuenta' },
  abono: { I: Coins, c: 'text-teal-400', t: 'Abono a cuenta' },
  item_eliminado: { I: Trash2, c: 'text-rose-400', t: 'Producto quitado' },
  consumo_interno: { I: Gift, c: 'text-violet-400', t: 'Cortesía' },
  venta_anulada: { I: Undo2, c: 'text-rose-400', t: 'Venta anulada' },
};

/** Última operación del turno: icono por tipo, qué pasó y a quién, monto y hace cuánto; abre los movimientos. */
export function UltimaOperacion({ u, onAbrir }: { u: MovimientoRecientePOS | null; onAbrir: () => void }) {
  const [, tic] = useState(0);
  useEffect(() => { const t = setInterval(() => tic((n) => n + 1), 10000); return () => clearInterval(t); }, []);
  const tipo = (u && TIPOS[u.tipo]) || { I: Clock, c: 'text-slate-400', t: 'Venta' };
  const num = u ? String(u.idVenta ?? '').trim() || (u.titulo.match(/#(\d+)/)?.[1] ?? '') : '';
  const cliente = u ? (u.clienteNombre || u.titulo.match(/\(([^)]+)\)/)?.[1] || '').trim() : '';
  const hace = u ? formatDistanceToNowStrict(new Date(u.fecha), { locale: es }) : '';
  return (
    <button type="button" onClick={onAbrir} title="Ver los movimientos del turno"
      className="group/ult flex w-full items-center gap-3 rounded-[22px] bg-[#1e1e1e] p-2.5 pr-4 text-left shadow-lg shadow-black/20 hover:bg-[#252526]">
      <tipo.I className={cn('ml-1.5 h-6 w-6 shrink-0', tipo.c)} />
      <div className="min-w-0 flex-1">
        {u ? (
          <>
            <p className="flex items-center gap-2 text-[14px] font-semibold text-slate-100">
              <span className="truncate">{tipo.t}{cliente && cliente.toLowerCase() !== 'venta rápida' ? ` · ${cliente}` : ''}</span>
              {num && num !== 'undefined' && num !== '0' && <span className="shrink-0 text-[12px] font-medium tabular-nums text-slate-500">#{num}</span>}
            </p>
            <p className="truncate text-[12.5px] text-slate-500">{u.descripcion}</p>
          </>
        ) : (
          <>
            <p className="text-[14px] font-semibold text-slate-100">Sin operaciones todavía</p>
            <p className="truncate text-[12.5px] text-slate-500">Aquí verás cada venta, cobro o producto agregado del turno.</p>
          </>
        )}
      </div>
      {u && (
        <div className="shrink-0 text-right leading-tight">
          {u.montoTotal !== undefined && <p className="text-[15px] font-bold tabular-nums text-slate-50">{qq(u.montoTotal)}</p>}
          <p className="text-[12px] text-sky-400">Hace {hace}</p>
        </div>
      )}
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover/ult:translate-x-0.5" />
    </button>
  );
}

/** Último movimiento al final de las cuentas, como en el móvil: encabezado con «Ver todos» y una fila plana. */
export function UltimoMovimiento({ u, onAbrir }: { u: MovimientoRecientePOS; onAbrir: () => void }) {
  const [, tic] = useState(0);
  useEffect(() => { const t = setInterval(() => tic((n) => n + 1), 10000); return () => clearInterval(t); }, []);
  const tipo = TIPOS[u.tipo] || { I: Clock, c: 'text-slate-400', t: 'Operación' };
  const entra = u.tipo === 'pago' || u.tipo === 'abono';
  const num = String(u.idVenta ?? '').trim();
  const sub = [u.clienteNombre, num && !['undefined', '0'].includes(num) ? `#${num}` : null, `hace ${formatDistanceToNowStrict(new Date(u.fecha), { locale: es })}`].filter(Boolean).join(' · ');
  return (
    <div className="border-t border-[#2e2e2e] px-1 pt-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[12.5px] font-medium text-slate-500">Último movimiento</h3>
        <button type="button" onClick={onAbrir} className="text-[13px] font-semibold text-sky-400 hover:text-sky-300">Ver todos</button>
      </div>
      <button type="button" onClick={onAbrir} className="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-2.5 text-left hover:bg-[#252526]">
        <tipo.I className={cn('h-5 w-5 shrink-0', tipo.c)} strokeWidth={1.75} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[14.5px] font-semibold text-slate-100">{tipo.t}</span>
          <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{sub}</span>
        </span>
        {u.montoTotal ? <span className={cn('text-[14.5px] font-bold tabular-nums', entra ? 'text-emerald-400' : 'text-slate-100')}>{entra ? '+' : ''}{qq(u.montoTotal)}</span> : null}
      </button>
    </div>
  );
}
