'use client';

import React, { useState } from 'react';
import { ArrowRightLeft, ChevronDown, ChevronRight, CreditCard, ReceiptText } from '@/components/movil/iconos';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import { Avatar, cuando } from '@/app/dashboard/ventas/_components/movil/comun';

/** Lo que debe un cliente fuera de la cuenta abierta: créditos de cierres anteriores y traslados. */
export interface DeudaPrueba { idVenta: number; saldo: number; fecha: Date; traslado: boolean; origen?: string }
export interface CuentaClientePrueba {
  id: string; idVenta: number; nombre: string; fecha: Date; saldo: number;
  creditos: DeudaPrueba[];
}

export const datosCliente = (c: CuentaClientePrueba) => {
  const traslado = c.creditos.filter((d) => d.traslado).reduce((t, d) => t + d.saldo, 0);
  const credito = c.creditos.filter((d) => !d.traslado).reduce((t, d) => t + d.saldo, 0);
  return { credito, traslado, total: c.saldo + credito + traslado };
};

const Icono = () => <ReceiptText className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />;
const Sub = ({ c }: { c: CuentaClientePrueba }) => <>#{c.idVenta} · desde {cuando(c.fecha)}</>;
const FILA = 'w-full flex items-center gap-4 px-5 py-3 text-left active:bg-[#F4F7FB]';

/** 1 · Etiquetas: debajo del nombre, una etiqueta por cada deuda que tenga el cliente; el total del cliente a la derecha. */
export function DisenoEtiquetas({ c }: { c: CuentaClientePrueba }) {
  const d = datosCliente(c);
  const extra = d.credito + d.traslado > 0;
  return (
    <button type="button" className={FILA}>
      <Icono />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[16px] font-semibold truncate">{c.nombre}</span>
        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate"><Sub c={c} /></span>
        {extra && (
          <span className="flex flex-wrap gap-1.5 mt-1.5">
            {d.credito > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF0D8] px-2 py-0.5 text-[12px] font-semibold text-[#B26A00]"><CreditCard className="h-3 w-3" />Crédito {q(d.credito)}</span>}
            {d.traslado > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-[#EEE8FB] px-2 py-0.5 text-[12px] font-semibold text-[#6B4FBB]"><ArrowRightLeft className="h-3 w-3" />Traslado {q(d.traslado)}</span>}
          </span>
        )}
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className="block text-[16px] font-bold tabular-nums">{q(c.saldo)}</span>
        {extra && <span className="block text-[12px] text-[#5A6B85] tabular-nums mt-0.5">Total {q(d.total)}</span>}
      </span>
    </button>
  );
}

/** 2 · Desplegable: la fila es igual a la actual; la flecha abre el desglose del cliente debajo, sin salir de la lista. */
export function DisenoDesplegable({ c }: { c: CuentaClientePrueba }) {
  const [abierto, setAbierto] = useState(false);
  const d = datosCliente(c);
  const extra = d.credito + d.traslado > 0;
  return (
    <div className={cn(abierto && 'bg-[#F7F9FC]')}>
      <div className="flex items-center gap-4 pl-5 pr-2 py-3">
        <Icono />
        <span className="flex-1 min-w-0 leading-tight">
          <span className="flex items-center gap-1.5">
            <span className="text-[16px] font-semibold truncate">{c.nombre}</span>
            {extra && <span className="h-2 w-2 shrink-0 rounded-full bg-[#E3A93B]" aria-label="Debe más" />}
          </span>
          <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate"><Sub c={c} /></span>
        </span>
        <span className="text-[16px] font-bold tabular-nums">{q(c.saldo)}</span>
        <button type="button" onClick={() => setAbierto(!abierto)} aria-label="Ver datos del cliente" aria-expanded={abierto}
          className="h-9 w-9 rounded-full flex items-center justify-center text-[#5A6B85] active:bg-[#EEF1F6]">
          <ChevronDown className={cn('h-5 w-5 transition-transform duration-300', abierto && 'rotate-180')} />
        </button>
      </div>
      <div className={cn('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]', abierto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="overflow-hidden">
          <dl className="mx-5 mb-3 ml-14 divide-y divide-[#EEF1F6] text-[14px]">
            {[['Esta cuenta', c.saldo, ''], ['Crédito anterior', d.credito, 'text-[#B26A00]'], ['Traslados', d.traslado, 'text-[#6B4FBB]']]
              .filter(([, n], i) => i === 0 || (n as number) > 0)
              .map(([t, n, col]) => (
                <div key={t as string} className="flex justify-between py-1.5"><dt className="text-[#5A6B85]">{t}</dt><dd className={cn('font-semibold tabular-nums', col as string)}>{q(n as number)}</dd></div>
              ))}
            <div className="flex justify-between py-1.5"><dt className="font-semibold">Total del cliente</dt><dd className="font-extrabold tabular-nums">{q(d.total)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}

/** 3 · Barra de proporción: el total del cliente manda; una barra fina muestra cuánto es cuenta, crédito y traslado. */
export function DisenoBarra({ c }: { c: CuentaClientePrueba }) {
  const d = datosCliente(c);
  const pct = (n: number) => `${(n / (d.total || 1)) * 100}%`;
  const extra = d.credito + d.traslado > 0;
  return (
    <button type="button" className={FILA}>
      <Avatar nombre={c.nombre} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[16px] font-semibold truncate">{c.nombre}</span>
          <span className="text-[16px] font-bold tabular-nums shrink-0">{q(d.total)}</span>
        </span>
        {extra && (
          <span className="flex h-1.5 mt-1.5 rounded-full overflow-hidden bg-[#EEF1F6]">
            <span className="bg-[#0B7C77]" style={{ width: pct(c.saldo) }} />
            <span className="bg-[#E3A93B]" style={{ width: pct(d.credito) }} />
            <span className="bg-[#8E74D6]" style={{ width: pct(d.traslado) }} />
          </span>
        )}
        <span className="block text-[12.5px] text-[#8A97AB] mt-1 truncate tabular-nums">
          {extra ? (
            <>
              <span className="text-[#0B7C77]">{q(c.saldo)}</span>
              {d.credito > 0 && <span className="text-[#B26A00]"> + {q(d.credito)}</span>}
              {d.traslado > 0 && <span className="text-[#6B4FBB]"> + {q(d.traslado)}</span>}
            </>
          ) : <Sub c={c} />}
        </span>
      </span>
    </button>
  );
}

/** 4 · Ficha del cliente: la lista queda limpia; al tocar se abre una hoja con todo lo que debe y de dónde viene. */
export function DisenoFicha({ c }: { c: CuentaClientePrueba }) {
  const [abierta, setAbierta] = useState(false);
  const d = datosCliente(c);
  const extra = d.credito + d.traslado > 0;
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} className={FILA}>
        <Avatar nombre={c.nombre} />
        <span className="flex-1 min-w-0 leading-tight">
          <span className="flex items-center gap-1.5">
            <span className="text-[16px] font-semibold truncate">{c.nombre}</span>
            {d.credito > 0 && <span className="h-2 w-2 rounded-full bg-[#E3A93B]" aria-label="Tiene crédito" />}
            {d.traslado > 0 && <span className="h-2 w-2 rounded-full bg-[#8E74D6]" aria-label="Tiene traslado" />}
          </span>
          <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate"><Sub c={c} /></span>
        </span>
        <span className="text-[16px] font-bold tabular-nums">{q(c.saldo)}</span>
        <ChevronRight className="h-4 w-4 text-[#A9B4C4]" />
      </button>
      <HojaMovil open={abierta} onOpenChange={setAbierta} titulo={c.nombre} sub={extra ? 'Todo lo que debe este cliente' : 'Solo debe esta cuenta'}>
        <div className="text-center py-2">
          <p className="text-[13.5px] text-[#5A6B85]">Total del cliente</p>
          <p className="text-[40px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]">{q(d.total)}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-3">
          {[['Cuenta', c.saldo, 'text-[#0B7C77]'], ['Crédito', d.credito, 'text-[#B26A00]'], ['Traslado', d.traslado, 'text-[#6B4FBB]']].map(([t, n, col]) => (
            <div key={t as string} className="rounded-2xl bg-[#F4F7FB] px-3 py-2.5">
              <p className="text-[12px] text-[#5A6B85]">{t}</p>
              <p className={cn('text-[15px] font-bold tabular-nums', (n as number) > 0 ? col as string : 'text-[#A9B4C4]')}>{q(n as number)}</p>
            </div>
          ))}
        </div>
        <h3 className="mt-5 pb-1 text-[13px] font-medium text-[#5A6B85]">Cuentas</h3>
        <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-[#E3E9F4]">
          {[{ idVenta: c.idVenta, saldo: c.saldo, fecha: c.fecha, traslado: false, abierta: true } as DeudaPrueba & { abierta?: boolean }, ...c.creditos].map((x) => (
            <div key={x.idVenta} className="flex items-center gap-3 px-4 py-3">
              {x.traslado ? <ArrowRightLeft className="h-4 w-4 text-[#6B4FBB]" /> : 'abierta' in x ? <ReceiptText className="h-4 w-4 text-[#0B7C77]" /> : <CreditCard className="h-4 w-4 text-[#B26A00]" />}
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[14.5px] font-semibold">#{x.idVenta} · {'abierta' in x ? 'Abierta' : x.traslado ? 'Traslado' : 'Crédito'}</span>
                <span className="block text-[12.5px] text-[#8A97AB]">{cuando(x.fecha)}{x.origen ? ` · de ${x.origen}` : ''}</span>
              </span>
              <span className="text-[15px] font-bold tabular-nums">{q(x.saldo)}</span>
            </div>
          ))}
        </div>
      </HojaMovil>
    </>
  );
}
