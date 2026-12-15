'use client';

import React from 'react';
import { ArrowRightLeft, CreditCard, ReceiptText } from '@/components/movil/iconos';
import { q } from '@/components/movil/filas';
import { cuando } from '@/app/dashboard/ventas/_components/movil/comun';
import { datosCliente, type CuentaClientePrueba } from './disenos-cliente';

/** Variantes del diseño 1 (etiquetas de deuda): misma idea, distinto peso visual y lugar para el total. */

const FILA = 'w-full flex items-center gap-4 px-5 py-3 text-left active:bg-[#F4F7FB]';
const Icono = () => <ReceiptText className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />;
const Nombre = ({ c }: { c: CuentaClientePrueba }) => <span className="block text-[16px] font-semibold truncate">{c.nombre}</span>;
const Sub = ({ c }: { c: CuentaClientePrueba }) => (
  <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">#{c.idVenta} · desde {cuando(c.fecha)}</span>
);

/** 1A · Contorno sutil: etiquetas con borde de color y fondo blanco, sin íconos; pesan menos que el nombre. */
export function VarianteContorno({ c }: { c: CuentaClientePrueba }) {
  const d = datosCliente(c);
  const extra = d.credito + d.traslado > 0;
  return (
    <button type="button" className={FILA}>
      <Icono />
      <span className="flex-1 min-w-0 leading-tight">
        <Nombre c={c} /><Sub c={c} />
        {extra && (
          <span className="flex flex-wrap gap-1.5 mt-1.5">
            {d.credito > 0 && <span className="rounded-full border border-[#EBC57A] px-2 py-px text-[11.5px] font-semibold text-[#B26A00] tabular-nums">Crédito {q(d.credito)}</span>}
            {d.traslado > 0 && <span className="rounded-full border border-[#C9BBF0] px-2 py-px text-[11.5px] font-semibold text-[#6B4FBB] tabular-nums">Traslado {q(d.traslado)}</span>}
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

/** 1B · Etiqueta única: una sola etiqueta «Debe Q30.50 más» con puntos que dicen si es crédito, traslado o ambos. */
export function VarianteUnica({ c }: { c: CuentaClientePrueba }) {
  const d = datosCliente(c);
  const otro = d.credito + d.traslado;
  return (
    <button type="button" className={FILA}>
      <Icono />
      <span className="flex-1 min-w-0 leading-tight">
        <Nombre c={c} /><Sub c={c} />
        {otro > 0 && (
          <span className="inline-flex items-center gap-1.5 mt-1.5 rounded-full bg-[#F4F7FB] px-2.5 py-0.5 text-[12px] font-semibold text-[#14284B] tabular-nums">
            {d.credito > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#E3A93B]" aria-label="Crédito" />}
            {d.traslado > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#8E74D6]" aria-label="Traslado" />}
            Debe {q(otro)} más
          </span>
        )}
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className="block text-[16px] font-bold tabular-nums">{q(c.saldo)}</span>
        {otro > 0 && <span className="block text-[12px] text-[#5A6B85] tabular-nums mt-0.5">Total {q(d.total)}</span>}
      </span>
    </button>
  );
}

/** 1C · Total al frente: a la derecha manda lo que debe el cliente en total; la cuenta abierta queda como una etiqueta más. */
export function VarianteTotal({ c }: { c: CuentaClientePrueba }) {
  const d = datosCliente(c);
  const extra = d.credito + d.traslado > 0;
  return (
    <button type="button" className={FILA}>
      <Icono />
      <span className="flex-1 min-w-0 leading-tight">
        <Nombre c={c} /><Sub c={c} />
        {extra && (
          <span className="flex flex-wrap gap-1.5 mt-1.5 text-[12px] font-semibold tabular-nums">
            <span className="rounded-full bg-[#E1F3F2] px-2 py-0.5 text-[#0B7C77]">Cuenta {q(c.saldo)}</span>
            {d.credito > 0 && <span className="rounded-full bg-[#FDF0D8] px-2 py-0.5 text-[#B26A00]">Crédito {q(d.credito)}</span>}
            {d.traslado > 0 && <span className="rounded-full bg-[#EEE8FB] px-2 py-0.5 text-[#6B4FBB]">Traslado {q(d.traslado)}</span>}
          </span>
        )}
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className="block text-[16px] font-bold tabular-nums">{q(d.total)}</span>
        {extra && <span className="block text-[12px] text-[#5A6B85] mt-0.5">en total</span>}
      </span>
    </button>
  );
}

/** 1D · Compacta: sin tercera línea; los montos con su ícono de color van en la misma línea del número de cuenta. */
export function VarianteCompacta({ c }: { c: CuentaClientePrueba }) {
  const d = datosCliente(c);
  const extra = d.credito + d.traslado > 0;
  return (
    <button type="button" className={FILA}>
      <Icono />
      <span className="flex-1 min-w-0 leading-tight">
        <Nombre c={c} />
        <span className="flex items-center gap-2 text-[13px] text-[#8A97AB] mt-0.5 min-w-0 tabular-nums">
          <span className="truncate">#{c.idVenta}{!extra && ` · desde ${cuando(c.fecha)}`}</span>
          {d.credito > 0 && <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#B26A00]"><CreditCard className="h-3.5 w-3.5" />{q(d.credito)}</span>}
          {d.traslado > 0 && <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#6B4FBB]"><ArrowRightLeft className="h-3.5 w-3.5" />{q(d.traslado)}</span>}
        </span>
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className="block text-[16px] font-bold tabular-nums">{q(c.saldo)}</span>
        {extra && <span className="block text-[12px] text-[#5A6B85] tabular-nums mt-0.5">Total {q(d.total)}</span>}
      </span>
    </button>
  );
}
