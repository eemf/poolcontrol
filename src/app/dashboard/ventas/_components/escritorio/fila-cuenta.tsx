'use client';

import React, { useEffect, useRef } from 'react';
import { ArrowRightLeft, Banknote, Building2, Coins, CreditCard, Gift, Loader2, PackagePlus, ClipboardList, ShoppingBag, UserPlus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { usePermissions } from '@/hooks/use-permissions';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { cuando } from '../movil/comun';
import type { V } from './comun';

type P = V['accountsProps'];
export type Deuda = { credito: number; traslado: number };
const monedasQ = (n: number) => `Q${Math.round(n)}`; // Las monedas son enteras.

/** Monedas y consumo de una cuenta: total, lo que falta y lo ya abonado. */
const partesDe = (x: Venta) => ([[true, 'Monedas', Coins, 'text-amber-400'], [false, 'Consumo', ShoppingBag, 'text-teal-400']] as const).map(([virtual, nombre, I, color]) => {
  const items = (x.detalles || []).filter((i) => !!i.esVirtual === virtual);
  const total = items.reduce((t, i) => t + (i.subtotal || 0), 0), falta = items.reduce((t, i) => t + (i.saldo || 0), 0);
  return { nombre, I, color, total, falta, abonado: Math.max(0, total - falta), f: virtual ? monedasQ : qq };
}).filter((p) => p.total > 0.001);

/** Detalle de la cuenta abierta: acciones como iconos con nombre, artículos en lista plana y el cobro. */
function Detalle({ x, p, deudaCredito, eliminado, traslado }: { x: Venta; p: P; deudaCredito: number; eliminado: boolean; traslado: boolean }) {
  const { state: s, actions: a } = p;
  const { hasPermission } = usePermissions();
  const credito = x.estado === 'credito';
  const activa = s.idVentaActiva === x.id;
  const procesando = s.procesandoCredito === x.id;
  const acciones: [string, LucideIcon, () => void, string][] = [];
  if (!credito || hasPermission('ventas.editar_credito')) acciones.push(['Agregar', PackagePlus, () => a.manejarClickEditar(x), 'text-teal-400']);
  if (!credito) acciones.push(['Crédito', CreditCard, () => a.manejarClickPasarACredito(x), 'text-amber-400']);
  if (s.clientesConConsumoInternoIds.has(x.clienteId)) acciones.push(['Cortesía', Gift, () => a.abrirDialogoConsumoInterno(x), 'text-violet-400']);
  if (!credito && a.abrirDialogoTraslado) acciones.push(['Trasladar', ArrowRightLeft, () => a.abrirDialogoTraslado!(x), 'text-sky-400']);
  if (credito && a.abrirDialogoTrasladoSucursal && (x.saldo || 0) > 0 && hasPermission('ventas.trasladar_sucursal')) acciones.push(['Sucursal', Building2, () => a.abrirDialogoTrasladoSucursal!(x), 'text-cyan-400']);
  if (eliminado && a.manejarRestaurarCliente) acciones.push(['Restaurar', UserPlus, () => a.manejarRestaurarCliente!(x), 'text-teal-400']);
  if ((x.saldo || 0) > 0) acciones.push([credito ? 'Liquidar' : 'Cobrar', Banknote, () => a.abrirDialogoPago(x), 'text-emerald-400']);
  return (
    <div className="space-y-3 px-4 pb-4">
      <div className="flex justify-between gap-1 border-b border-[#2e2e2e] pb-1">
        {acciones.map(([t, I, fn, color]) => (
          <button key={t} type="button" onClick={fn} disabled={activa || (t === 'Crédito' && procesando)} className="flex flex-1 flex-col items-center gap-1 rounded-xl py-2 hover:bg-[#313131] disabled:opacity-40">
            {t === 'Crédito' && procesando ? <Loader2 className={cn('h-5 w-5 animate-spin', color)} /> : <I className={cn('h-5 w-5', color)} strokeWidth={1.8} />}
            <span className="text-[11.5px] font-semibold text-slate-200">{t}</span>
          </button>
        ))}
      </div>

      <section>
        <h3 className="text-[12.5px] font-semibold text-slate-500">{x.detalles.length} {x.detalles.length === 1 ? 'artículo' : 'artículos'}</h3>
        <div className="divide-y divide-[#2e2e2e]">
          {x.detalles.map((i) => {
            const pagado = i.estado === 'Pagada', parcial = !pagado && i.saldo < i.subtotal - 0.001;
            return (
              <div key={i.idDetalle} className="flex items-center gap-3 py-2.5">
                <span className={cn('inline-flex h-7 min-w-[32px] shrink-0 items-center justify-center rounded-full bg-slate-500/15 px-2 text-[13px] font-bold tabular-nums', pagado ? 'text-slate-500' : 'text-slate-100')}>{i.cantidad}×</span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className={cn('block truncate text-[14px] font-semibold text-slate-100', pagado && 'text-slate-500 line-through')}>{i.nombreProducto}</span>
                  <span className="mt-0.5 block text-[12.5px] text-slate-500">
                    {cuando(i.fechaAgregado)}{pagado && <span className="font-semibold text-emerald-400"> · Pagado</span>}{parcial && <span className="font-semibold text-amber-400"> · Debe {qq(i.saldo)}</span>}
                    {i.promocionAplicada && <span className="font-semibold text-amber-400"> · {i.promocionAplicada.nombre}</span>}
                  </span>
                </span>
                <span className="text-right leading-tight">
                  {i.promocionAplicada && i.precioOriginal !== undefined && <span className="block text-[12.5px] tabular-nums text-slate-500 line-through">{qq(i.precioOriginal * i.cantidad)}</span>}
                  <span className={cn('block text-[14px] font-bold tabular-nums text-slate-100', pagado && 'text-slate-500 line-through')}>{qq(i.subtotal)}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}

/** Una cuenta en la lista: icono, cliente, número, deuda aparte, monedas y consumo, y su saldo; al tocarla se despliega. */
export function FilaCuenta({ x, p, buscando, abierta, onAbrir, deudaDe, origenDe }: {
  x: Venta; p: P; buscando: boolean; abierta: boolean; onAbrir: () => void; deudaDe: (id: string) => Deuda; origenDe: (x: Venta) => string | undefined;
}) {
  const { state: s, actions: a } = p;
  const nueva = !!s.ultimaCuentaModificadaId && (s.ultimaCuentaModificadaId === x.id || String(s.ultimaCuentaModificadaId) === String(x.idVenta));
  const esCredito = x.estado === 'credito';
  const deuda = !esCredito && !buscando ? deudaDe(x.clienteId) : { credito: 0, traslado: 0 };
  const extra = deuda.credito + deuda.traslado > 0.001;
  const traslado = !!(x.esTrasladoCuenta || x.detalles?.some((i) => i.esTrasladoCuenta));
  const eliminado = Boolean(s.clientesExistentesIds?.size && x.clienteId && x.clienteId !== '0' && !s.clientesExistentesIds.has(x.clienteId));
  const partes = partesDe(x);
  const verPartes = partes.some((q) => q.nombre === 'Monedas') || partes.some((q) => q.abonado > 0.001);
  const Icono = esCredito ? CreditCard : ClipboardList;
  const li = useRef<HTMLLIElement>(null);
  // Al desplegarla se desplaza hasta que se vea el detalle (o su inicio, si no cabe). Espera a que pase
  // el tiempo del doble clic: si la fila se moviera antes, el segundo clic caería en otra cuenta.
  useEffect(() => {
    if (!abierta) return;
    const t = setTimeout(() => li.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 300);
    return () => clearTimeout(t);
  }, [abierta]);
  return (
    <li ref={li} className={cn('relative rounded-[18px] transition-colors duration-700 before:pointer-events-none before:absolute before:inset-x-4 before:-top-px before:h-px before:bg-slate-500/20 first:before:hidden', s.idVentaActiva === x.id ? 'bg-sky-500/10 ring-1 ring-inset ring-sky-500/60' : abierta ? 'bg-[#252526]' : nueva ? 'bg-teal-500/10' : 'hover:bg-[#252526]')}>
      <button type="button" onClick={() => { onAbrir(); if (!esCredito) a.handleTap(x); }} onDoubleClick={esCredito ? undefined : () => a.manejarClickEditar(x)} aria-expanded={abierta}
        className="flex w-full items-center gap-4 px-4 py-3 text-left">
        <Icono className="h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.75} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold text-slate-100">{x.nombreCliente}</span>
            {traslado && <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-violet-400" aria-label="Traslado" />}
            {nueva && <span className="h-2 w-2 shrink-0 rounded-full bg-teal-400" aria-label="Actualizada" />}
          </span>
          <span className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] tabular-nums text-slate-400">
            <span className="truncate">#{x.idVenta}{!extra && ` · desde ${cuando(x.fecha)}`}{buscando && esCredito && <span className="text-amber-400"> · crédito</span>}</span>
            {deuda.credito > 0.001 && <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-400" aria-label="Crédito"><CreditCard className="h-3.5 w-3.5" />{qq(deuda.credito)}</span>}
            {deuda.traslado > 0.001 && <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-violet-400" aria-label="Traslado"><ArrowRightLeft className="h-3.5 w-3.5" />{qq(deuda.traslado)}</span>}
          </span>
          {verPartes && (
            <span className="mt-0.5 flex items-center gap-3 text-[13px] tabular-nums text-slate-300">
              {partes.map(({ nombre, I, color, total, abonado, f }) => (
                <span key={nombre} className="inline-flex shrink-0 items-center gap-1" aria-label={`${nombre}: abonado ${f(abonado)} de ${f(total)}`}>
                  <I className={cn('h-3.5 w-3.5', color)} /><span><span className="font-semibold text-emerald-400">{f(abonado)}</span>/{f(total)}</span>
                </span>
              ))}
            </span>
          )}
          {esCredito && traslado && <span className="mt-0.5 block break-words text-[12.5px] text-violet-400">Traslado{origenDe(x) ? ` de ${origenDe(x)}` : ''}</span>}
        </span>
        <span className="shrink-0 text-right leading-tight">
          <span className={cn('block text-[15px] font-bold tabular-nums', esCredito ? 'text-amber-400' : 'text-slate-50')}>{qq(x.saldo)}</span>
          {extra && <span className="mt-0.5 block text-[13px] font-semibold tabular-nums text-sky-400">Total {qq(x.saldo + deuda.credito + deuda.traslado)}</span>}
        </span>
      </button>
      {abierta && <Detalle x={x} p={p} deudaCredito={esCredito ? 0 : deuda.credito + deuda.traslado} eliminado={eliminado} traslado={traslado} />}
    </li>
  );
}
