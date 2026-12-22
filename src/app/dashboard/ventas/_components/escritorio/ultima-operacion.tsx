'use client';

import { useEffect, useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, Coins, Gift, HandCoins, ReceiptText, ShoppingBasket, Trash2, Undo2, Zap } from 'lucide-react';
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

/** Último movimiento del turno, en píldora junto a los accesos del encabezado; abre todos los movimientos. */
export function UltimoMovimiento({ u, onAbrir }: { u: MovimientoRecientePOS; onAbrir: () => void }) {
  const [, tic] = useState(0);
  useEffect(() => { const t = setInterval(() => tic((n) => n + 1), 10000); return () => clearInterval(t); }, []);
  const tipo = TIPOS[u.tipo] || { I: Clock, c: 'text-slate-400', t: 'Operación' };
  const entra = u.tipo === 'pago' || u.tipo === 'abono';
  const num = String(u.idVenta ?? '').trim();
  const sub = [u.clienteNombre, num && !['undefined', '0'].includes(num) ? `#${num}` : null, `hace ${formatDistanceToNowStrict(new Date(u.fecha), { locale: es })}`].filter(Boolean).join(' · ');
  return (
    <button type="button" onClick={onAbrir} title={`Último movimiento: ${tipo.t} · ${sub}. Ver todos`}
      className="flex h-10 min-w-0 max-w-[230px] items-center gap-2.5 rounded-full bg-[#1e1e1e] px-4 text-left transition-colors hover:bg-[#313131] xl:max-w-[420px]">
      <tipo.I className={cn('h-4 w-4 shrink-0', tipo.c)} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[12.5px] font-semibold text-slate-100">{tipo.t}</span>
        <span className="block truncate text-[11.5px] text-slate-400">{sub}</span>
      </span>
      {u.montoTotal ? <span className={cn('shrink-0 text-[13.5px] font-bold tabular-nums', entra ? 'text-emerald-400' : 'text-slate-100')}>{entra ? '+' : ''}{qq(u.montoTotal)}</span> : null}
    </button>
  );
}
