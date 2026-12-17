'use client';

import React from 'react';
import { ArrowRightLeft, Coins, CreditCard, ReceiptText, ShoppingBag } from '@/components/movil/iconos';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { cuando } from './comun';

type Deuda = { credito: number; traslado: number };

/** Una cuenta en la lista de Ventas: cliente, número, deuda aparte, monedas y consumo, y su saldo. */
export function FilaCuenta({ x, ultimaId, buscando, deudaDe, origenDe, onAbrir }: {
  x: Venta; ultimaId?: string | number | null; buscando: boolean;
  deudaDe: (clienteId: string) => Deuda; origenDe: (x: Venta) => string | undefined; onAbrir: (id: string) => void;
}) {
  const nueva = !!ultimaId && (ultimaId === x.id || String(ultimaId) === String(x.idVenta));
  const esCredito = x.estado === 'credito';
  const deuda = !esCredito && !buscando ? deudaDe(x.clienteId) : { credito: 0, traslado: 0 };
  const extra = deuda.credito + deuda.traslado > 0.001;
  const traslado = x.esTrasladoCuenta || x.detalles?.some((i) => i.esTrasladoCuenta);
  const IconoCuenta = esCredito ? CreditCard : ReceiptText;
  // Monedas y consumo: lo que falta y lo ya abonado de cada parte; se muestra si hay monedas o algún abono.
  const partes = ([[true, 'Monedas', Coins, 'text-[#B26A00]'], [false, 'Consumo', ShoppingBag, 'text-[#0B7C77]']] as const).map(([virtual, nombre, I, color]) => {
    const items = (x.detalles || []).filter((i) => !!i.esVirtual === virtual);
    const total = items.reduce((t, i) => t + (i.subtotal || 0), 0), falta = items.reduce((t, i) => t + (i.saldo || 0), 0);
    return { nombre, I, color, total, abonado: Math.max(0, total - falta) };
  }).filter((p) => p.total > 0.001);
  const verPartes = partes.some((p) => p.nombre === 'Monedas') || partes.some((p) => p.abonado > 0.001);
  return (
    <button key={x.id} type="button" onClick={() => onAbrir(x.id)} className={cn('w-full flex items-center gap-4 px-5 py-3 text-left active:bg-[#F4F7FB] transition-colors duration-700', nueva && 'bg-[#F2FAF9]')}>
      <IconoCuenta className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="text-[16px] font-semibold truncate">{x.nombreCliente}</span>
          {traslado && <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-[#6B4FBB]" aria-label="Traslado" />}
          {nueva && <span className="shrink-0 h-2 w-2 rounded-full bg-[#0B7C77]" aria-label="Actualizada" />}
        </span>
        {/* Con deuda aparte, la hora cede su lugar al crédito y al traslado, cada uno con su ícono y color. */}
        <span className="flex items-center gap-2 text-[13px] text-[#8A97AB] mt-0.5 min-w-0 tabular-nums">
          <span className="truncate">
            #{x.idVenta}{!extra && ` · desde ${cuando(x.fecha)}`}
            {buscando && esCredito && <span className="text-[#B26A00]"> · crédito</span>}
          </span>
          {deuda.credito > 0.001 && <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#B26A00]" aria-label="Crédito"><CreditCard className="h-3.5 w-3.5" />{q(deuda.credito)}</span>}
          {deuda.traslado > 0.001 && <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#6B4FBB]" aria-label="Traslado"><ArrowRightLeft className="h-3.5 w-3.5" />{q(deuda.traslado)}</span>}
        </span>
        {/* Abonado/total de cada parte en una sola línea; lo abonado en verde. */}
        {verPartes && (
          <span className="flex items-center gap-3 text-[12.5px] text-[#5A6B85] mt-0.5 tabular-nums">
            {partes.map(({ nombre, I, color, total, abonado }) => (
              <span key={nombre} className="inline-flex items-center gap-1 shrink-0" aria-label={`${nombre}: abonado ${q(abonado)} de ${q(total)}`}>
                <I className={cn('h-3.5 w-3.5', color)} />
                {/* Las monedas son enteras: sin decimales. */}
                {(() => { const f = nombre === 'Monedas' ? (n: number) => `Q${Math.round(n)}` : q; return <span><span className="font-semibold text-[#1F8A4C]">{f(abonado)}</span>/{f(total)}</span>; })()}
              </span>
            ))}
          </span>
        )}
        {/* De dónde viene un traslado, en su propia línea para que el nombre de la sucursal se lea completo. */}
        {esCredito && traslado && (
          <span className="block text-[13px] text-[#6B4FBB] mt-0.5 break-words">Traslado{origenDe(x) ? ` de ${origenDe(x)}` : ''}</span>
        )}
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className={cn('block text-[16px] font-bold tabular-nums', esCredito && 'text-[#B26A00]')}>{q(x.saldo)}</span>
        {extra && <span className="block text-[12px] text-[#5A6B85] tabular-nums mt-0.5">Total {q(x.saldo + deuda.credito + deuda.traslado)}</span>}
      </span>
    </button>
  );
}
