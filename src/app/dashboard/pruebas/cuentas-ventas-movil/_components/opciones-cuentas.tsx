'use client';

import React, { useState } from 'react';
import {
  ArrowRightLeft,
  BadgeCheck,
  BadgeHelp,
  ChevronDown,
  Clock,
  Coins,
  GlassWater,
  PieChart,
  ReceiptText,
} from '@/components/movil/iconos';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { DetalleVenta, Venta } from '@/lib/tipos';
import { cuando, fecha } from '@/app/dashboard/ventas/_components/movil/comun';

export interface CuentaDetallePrueba {
  venta: Venta;
  saldoCreditoLocal: number;
  saldoCreditoTrasladado: number;
  esRecienActualizada: boolean;
}

const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const qCorto = (n: number) => (Number.isInteger(n) ? `Q${n}` : q(n));
const nCorto = (n: number) => (Number.isInteger(n) ? String(n) : (n || 0).toFixed(2));
const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]';

function calcularMetricas(c: CuentaDetallePrueba) {
  const { venta, saldoCreditoLocal, saldoCreditoTrasladado } = c;
  const esCredito = venta.estado === 'credito';
  const totalMonedas = venta.detalles.filter((d) => d.esVirtual).reduce((s, i) => s + (i.subtotal || 0), 0);
  const saldoMonedas = venta.detalles.filter((d) => d.esVirtual).reduce((s, i) => s + (i.saldo || 0), 0);
  const pagadoMonedas = Math.max(0, totalMonedas - saldoMonedas);

  const totalConsumo = venta.detalles.filter((d) => !d.esVirtual).reduce((s, i) => s + (i.subtotal || 0), 0);
  const saldoConsumo = venta.detalles.filter((d) => !d.esVirtual).reduce((s, i) => s + (i.saldo || 0), 0);
  const pagadoConsumo = Math.max(0, totalConsumo - saldoConsumo);

  const saldoCreditoTotal = esCredito ? 0 : saldoCreditoLocal + saldoCreditoTrasladado;
  const totalCliente = (venta.saldo || 0) + saldoCreditoTotal;
  const esTraslado = !!(venta.esTrasladoCuenta || venta.detalles?.some((d) => d.esTrasladoCuenta));

  return { esCredito, totalMonedas, pagadoMonedas, totalConsumo, pagadoConsumo, saldoCreditoTotal, totalCliente, esTraslado };
}

function ListaArticulosCompacta({ detalles }: { detalles: DetalleVenta[] }) {
  return (
    <ul className="divide-y divide-[#EEF1F6]">
      {detalles.map((item) => {
        const pagado = item.estado === 'Pagada';
        const parcial = !pagado && item.saldo < item.subtotal - 0.001;
        const manual = item.idProducto === 'item-manual';
        const Icono = manual ? ReceiptText : pagado ? BadgeCheck : parcial ? PieChart : BadgeHelp;
        const color = manual ? 'text-[#6B4FBB]' : pagado ? 'text-[#1F8A4C]' : parcial ? 'text-[#B26A00]' : 'text-[#C0392B]';
        return (
          <li key={item.idDetalle} className="flex items-center justify-between gap-2 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <Icono className={cn('h-3.5 w-3.5 shrink-0', color)} strokeWidth={2.1} />
              <div className="min-w-0 leading-tight">
                <p className={cn('text-[13px] font-semibold truncate', pagado && 'line-through text-[#8A97AB]')}>
                  {item.nombreProducto}
                </p>
                <p className="text-[11px] text-[#8A97AB] flex items-center gap-1 tabular-nums">
                  <span>{item.cantidad}×{q(item.precioUnitario ?? 0)}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" />{format(fecha(item.fechaAgregado), 'h:mm a')}</span>
                  {parcial && <span className="text-[#B26A00] font-semibold">· Debe {q(item.saldo)}</span>}
                </p>
              </div>
            </div>
            <span className={cn('text-[13px] font-bold tabular-nums shrink-0', pagado && 'line-through text-[#8A97AB]')}>
              {q(item.subtotal)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Expandible({ abierta, children }: { abierta: boolean; children: React.ReactNode }) {
  return (
    <div aria-hidden={!abierta} className={cn('grid transition-[grid-template-rows,opacity] duration-250', EASE, abierta ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none')}>
      <div className="overflow-hidden min-h-0">{children}</div>
    </div>
  );
}

/**
 * OPCIÓN 1: Compacta de 2 líneas con acento lateral (~58 px).
 * Línea 1: Cliente + #id + hora | Saldo. Línea 2: Monedas + Consumo | Crédito/Traslado → Total.
 */
export function OpcionCompactaAcento({ c }: { c: CuentaDetallePrueba }) {
  const [abierta, setAbierta] = useState(false);
  const m = calcularMetricas(c);
  const v = c.venta;
  const borde = m.esCredito ? 'bg-[#B26A00]' : m.esTraslado ? 'bg-[#6B4FBB]' : c.esRecienActualizada ? 'bg-[#0B7C77]' : 'bg-transparent';

  return (
    <div className={cn('relative bg-white border-b border-[#EEF1F6]', c.esRecienActualizada && 'bg-[#F2FAF9]')}>
      <span className={cn('absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full', borde)} />
      <button type="button" onClick={() => setAbierta((o) => !o)} className="w-full pl-4 pr-4 py-2.5 text-left active:bg-[#F4F7FB] space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[15px] font-bold text-[#14284B] truncate">{v.nombreCliente}</span>
            <span className="text-[11.5px] text-[#8A97AB] shrink-0">#{v.idVenta} · {cuando(v.fecha)}</span>
          </div>
          <span className={cn('text-[15px] font-extrabold tabular-nums shrink-0', m.esCredito ? 'text-[#B26A00]' : 'text-[#14284B]')}>
            {q(v.saldo)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11.5px] tabular-nums">
          <span className="flex items-center gap-2 text-[#5A6B85] min-w-0 truncate">
            {m.totalMonedas > 0 && (
              <span className="inline-flex items-center gap-0.5 shrink-0">
                <Coins className="h-3 w-3 text-[#B26A00]" />{nCorto(m.pagadoMonedas)}/{nCorto(m.totalMonedas)}
              </span>
            )}
            {m.totalConsumo > 0 && (
              <span className="inline-flex items-center gap-0.5 shrink-0">
                <GlassWater className="h-3 w-3 text-[#0B7C77]" />{nCorto(m.pagadoConsumo)}/{nCorto(m.totalConsumo)}
              </span>
            )}
            {m.esTraslado && <span className="text-[#6B4FBB] font-semibold truncate">· {v.sucursalOrigenNombre || 'Traslado'}</span>}
          </span>

          {m.saldoCreditoTotal > 0 && (
            <span className="shrink-0 flex items-center gap-1">
              {c.saldoCreditoLocal > 0 && <span className="text-[#B26A00] font-semibold">Cr.{qCorto(c.saldoCreditoLocal)}</span>}
              {c.saldoCreditoTrasladado > 0 && <span className="text-[#6B4FBB] font-semibold">Tr.{qCorto(c.saldoCreditoTrasladado)}</span>}
              <span className="text-[#1F8A4C] font-extrabold">· {q(m.totalCliente)}</span>
            </span>
          )}
        </div>
      </button>
      <Expandible abierta={abierta}>
        <div className="px-4 pb-2.5 pt-1 border-t border-[#EEF1F6] bg-[#F7F9FC]">
          <ListaArticulosCompacta detalles={v.detalles} />
        </div>
      </Expandible>
    </div>
  );
}

/**
 * OPCIÓN 2: Doble columna simétrica (~60 px).
 * Izquierda: Nombre + #id + avance monedas/consumo. Derecha: Saldo arriba + Total (con crédito) abajo.
 */
export function OpcionCompactaDobleColumna({ c }: { c: CuentaDetallePrueba }) {
  const [abierta, setAbierta] = useState(false);
  const m = calcularMetricas(c);
  const v = c.venta;

  return (
    <div className={cn('bg-white border-b border-[#EEF1F6]', c.esRecienActualizada && 'bg-[#F2FAF9]')}>
      <button type="button" onClick={() => setAbierta((o) => !o)} className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left active:bg-[#F4F7FB]">
        <div className="min-w-0 leading-tight space-y-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[15px] font-bold text-[#14284B] truncate">{v.nombreCliente}</span>
            <span className="text-[11.5px] text-[#8A97AB] shrink-0">#{v.idVenta}</span>
            {m.esTraslado && <ArrowRightLeft className="h-3 w-3 text-[#6B4FBB] shrink-0" />}
            {c.esRecienActualizada && <span className="h-1.5 w-1.5 rounded-full bg-[#0B7C77] shrink-0" />}
          </div>
          <div className="flex items-center gap-2 text-[11.5px] text-[#5A6B85] tabular-nums">
            <span className="text-[#8A97AB]">{cuando(v.fecha)}</span>
            {m.totalMonedas > 0 && (
              <span className="inline-flex items-center gap-0.5"><Coins className="h-3 w-3 text-[#B26A00]" />{nCorto(m.pagadoMonedas)}/{nCorto(m.totalMonedas)}</span>
            )}
            {m.totalConsumo > 0 && (
              <span className="inline-flex items-center gap-0.5"><GlassWater className="h-3 w-3 text-[#0B7C77]" />{nCorto(m.pagadoConsumo)}/{nCorto(m.totalConsumo)}</span>
            )}
          </div>
        </div>

        <div className="text-right shrink-0 leading-tight space-y-0.5">
          <span className={cn('block text-[15.5px] font-extrabold tabular-nums', m.esCredito ? 'text-[#B26A00]' : 'text-[#14284B]')}>
            {q(v.saldo)}
          </span>
          {m.saldoCreditoTotal > 0 && (
            <span className="block text-[11.5px] font-bold tabular-nums">
              <span className="text-[#B26A00]">+{qCorto(m.saldoCreditoTotal)}</span>
              <span className="text-[#8A97AB] mx-1">=</span>
              <span className="text-[#1F8A4C]">{q(m.totalCliente)}</span>
            </span>
          )}
        </div>
      </button>
      <Expandible abierta={abierta}>
        <div className="px-4 pb-2.5 pt-1.5 border-t border-[#EEF1F6] bg-[#F7F9FC] space-y-1.5">
          {m.saldoCreditoTotal > 0 && (
            <p className="text-[11.5px] text-[#5A6B85] tabular-nums">
              {c.saldoCreditoLocal > 0 && <>Crédito local <b className="text-[#B26A00]">{q(c.saldoCreditoLocal)}</b></>}
              {c.saldoCreditoLocal > 0 && c.saldoCreditoTrasladado > 0 && ' · '}
              {c.saldoCreditoTrasladado > 0 && <>Traslado <b className="text-[#6B4FBB]">{q(c.saldoCreditoTrasladado)}</b></>}
            </p>
          )}
          <ListaArticulosCompacta detalles={v.detalles} />
        </div>
      </Expandible>
    </div>
  );
}

/**
 * OPCIÓN 3: Tarjeta delgada compacta (~66 px).
 * Borde suave redondeado, 2 líneas densas con micro-etiquetas de colores.
 */
export function OpcionTarjetaDelgada({ c }: { c: CuentaDetallePrueba }) {
  const [abierta, setAbierta] = useState(false);
  const m = calcularMetricas(c);
  const v = c.venta;

  return (
    <div className={cn('rounded-[14px] bg-white border overflow-hidden', c.esRecienActualizada ? 'border-[#0B7C77]/50 bg-[#F2FAF9]/70' : 'border-[#DCE3EE]')}>
      <button type="button" onClick={() => setAbierta((o) => !o)} className="w-full px-3 py-2 text-left active:bg-[#F4F7FB] space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[14.5px] font-bold text-[#14284B] truncate">{v.nombreCliente}</span>
            <span className="text-[11px] text-[#8A97AB] shrink-0">#{v.idVenta} · {cuando(v.fecha)}</span>
          </div>
          <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
            <span className={cn('text-[14.5px] font-extrabold', m.esCredito ? 'text-[#B26A00]' : 'text-[#14284B]')}>{q(v.saldo)}</span>
            {m.saldoCreditoTotal > 0 && (
              <span className="text-[11.5px] font-extrabold text-[#1F8A4C]">({q(m.totalCliente)})</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-semibold tabular-nums overflow-x-auto hide-scrollbar">
          {m.totalMonedas > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FDF0D8] text-[#B26A00] shrink-0">
              <Coins className="h-2.5 w-2.5" />{nCorto(m.pagadoMonedas)}/{nCorto(m.totalMonedas)}
            </span>
          )}
          {m.totalConsumo > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#E1F3F2] text-[#0B7C77] shrink-0">
              <GlassWater className="h-2.5 w-2.5" />{nCorto(m.pagadoConsumo)}/{nCorto(m.totalConsumo)}
            </span>
          )}
          {c.saldoCreditoLocal > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#F1F4F8] text-[#B26A00] shrink-0">Créd. {qCorto(c.saldoCreditoLocal)}</span>
          )}
          {c.saldoCreditoTrasladado > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#EEE8FB] text-[#6B4FBB] shrink-0">Trasl. {qCorto(c.saldoCreditoTrasladado)}</span>
          )}
        </div>
      </button>
      <Expandible abierta={abierta}>
        <div className="px-3 pb-2 pt-1 border-t border-[#EEF1F6] bg-[#F7F9FC]">
          <ListaArticulosCompacta detalles={v.detalles} />
        </div>
      </Expandible>
    </div>
  );
}

/**
 * OPCIÓN 4: Ultra-densa tipo tabla móvil (~54 px cerrada).
 * Máxima densidad para listas largas: todo el dato clave visible en 2 líneas ultra finas + chevron.
 */
export function OpcionUltraDensa({ c }: { c: CuentaDetallePrueba }) {
  const [abierta, setAbierta] = useState(false);
  const m = calcularMetricas(c);
  const v = c.venta;

  return (
    <div className={cn('bg-white border-b border-[#EEF1F6]', c.esRecienActualizada && 'bg-[#F2FAF9]')}>
      <button type="button" onClick={() => setAbierta((o) => !o)} className="w-full px-4 py-2 flex items-center gap-2 text-left active:bg-[#F4F7FB]">
        <div className="flex-1 min-w-0 leading-tight space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <span className="text-[14.5px] font-bold text-[#14284B] truncate">{v.nombreCliente}</span>
              <span className="text-[11px] text-[#8A97AB] shrink-0">#{v.idVenta}</span>
              {m.esTraslado && <ArrowRightLeft className="h-3 w-3 text-[#6B4FBB] shrink-0" />}
            </span>
            <span className={cn('text-[14.5px] font-extrabold tabular-nums shrink-0', m.esCredito ? 'text-[#B26A00]' : 'text-[#14284B]')}>
              {q(v.saldo)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[#8A97AB] tabular-nums">
            <span className="truncate">
              {cuando(v.fecha)}
              {m.totalMonedas > 0 && <span className="text-[#B26A00]"> · M {nCorto(m.pagadoMonedas)}/{nCorto(m.totalMonedas)}</span>}
              {m.totalConsumo > 0 && <span className="text-[#0B7C77]"> · C {nCorto(m.pagadoConsumo)}/{nCorto(m.totalConsumo)}</span>}
            </span>
            {m.saldoCreditoTotal > 0 && (
              <span className="shrink-0 font-bold text-[#1F8A4C]">Total {q(m.totalCliente)}</span>
            )}
          </div>
        </div>

        <ChevronDown className={cn('h-4 w-4 text-[#A9B8D0] shrink-0 transition-transform duration-200', abierta && 'rotate-180 text-[#0B7C77]')} />
      </button>
      <Expandible abierta={abierta}>
        <div className="px-4 pb-2.5 pt-1.5 border-t border-[#EEF1F6] bg-[#F7F9FC] space-y-1.5">
          {m.saldoCreditoTotal > 0 && (
            <div className="flex items-center gap-3 text-[11.5px] tabular-nums">
              {c.saldoCreditoLocal > 0 && <span className="text-[#B26A00] font-semibold">Crédito: {q(c.saldoCreditoLocal)}</span>}
              {c.saldoCreditoTrasladado > 0 && <span className="text-[#6B4FBB] font-semibold">Traslado: {q(c.saldoCreditoTrasladado)}</span>}
            </div>
          )}
          <ListaArticulosCompacta detalles={v.detalles} />
        </div>
      </Expandible>
    </div>
  );
}
