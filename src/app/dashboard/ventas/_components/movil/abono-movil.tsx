'use client';

import React, { useState } from 'react';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { BotonPie, PaginaHoja, type V } from './comun';

/**
 * Abono (opción C): el monto que entrega es la cifra grande y se escribe ahí mismo; debajo «de Qx que debe», una barra de
 * avance con el porcentaje y lo que queda, y al final de qué se compone la deuda.
 */
export function Abono({ v, venta, atras, onAtras }: { v: V; venta: Venta; atras: string; onAtras: () => void }) {
  const d = v.dialogsProps.state, da = v.dialogsProps.actions;
  const credito = venta.estado === 'credito';
  const cuenta = credito ? 0 : venta.saldo || 0;
  const deCredito = credito ? venta.saldo || 0 : d.saldoCreditoCliente;
  const total = cuenta + deCredito;
  const monto = Number(d.montoAbono) || 0;
  const queda = Math.max(0, total - monto);
  const pct = total > 0 ? Math.min(100, (monto / total) * 100) : 0;
  // Texto propio para poder escribir "5." sin que el número lo borre; el hook guarda número o ''.
  const [texto, setTexto] = useState(d.montoAbono === '' ? '' : String(d.montoAbono));
  const fila = (t: string, val: string, c?: string) => (
    <div className="flex items-baseline justify-between py-3">
      <span className="text-[15px] text-[#5A6B85]">{t}</span>
      <span className={cn('text-[15.5px] font-bold tabular-nums', c)}>{val}</span>
    </div>
  );

  return (
    <PaginaHoja atras={atras} titulo="Abono" onAtras={onAtras} ocupado={d.procesandoGuardado}
      pie={<BotonPie texto={monto > 0 ? `Recibir ${q(monto)} en efectivo` : 'Escriba el monto'} cargando={d.procesandoGuardado} deshabilitado={monto <= 0} onClick={da.manejarConfirmarAbono} />}>
      <div className="text-center">
        <p className="text-[14px] text-[#5A6B85]">{venta.nombreCliente} entrega</p>
        <label className="flex items-baseline justify-center">
          <span className={cn('text-[48px] leading-[1.05] font-extrabold tracking-[-0.035em]', monto > 0 ? 'text-[#1F8A4C]' : 'text-[#C5CFDD]')}>Q</span>
          <input inputMode="decimal" autoFocus value={texto} placeholder="0.00" aria-label="Monto del abono" size={Math.max(4, texto.length)}
            onChange={(e) => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (/^\d*\.?\d{0,2}$/.test(t)) { setTexto(t); da.setMontoAbono(t === '' || t === '.' ? '' : Number(t)); } }}
            onKeyDown={(e) => { if (e.key === 'Enter' && monto > 0) da.manejarConfirmarAbono(); }}
            className="min-w-0 bg-transparent outline-none text-[48px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.035em] text-[#1F8A4C] placeholder:text-[#C5CFDD] caret-[#0B7C77]" />
        </label>
        <p className="text-[14px] text-[#5A6B85]">de <b className="text-[#14284B] tabular-nums">{q(total)}</b> que debe</p>
      </div>

      <div>
        <div className="h-2.5 rounded-full bg-[#EEF1F6] overflow-hidden">
          <div className="h-full rounded-full bg-[#1F8A4C] transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[13px] tabular-nums">
          <span className="text-[#1F8A4C]">Abona {Math.round(pct)} %</span>
          <span className={queda > 0 ? 'text-[#B26A00]' : 'text-[#1F8A4C] font-semibold'}>
            {monto > total ? `Sobran ${q(monto - total)}` : queda > 0 ? `Queda ${q(queda)}` : 'Queda al día'}
          </span>
        </div>
      </div>

      <section>
        <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">Lo que debe</h3>
        <div className="divide-y divide-[#EEF1F6]">
          {!credito && fila('Cuenta actual', q(cuenta))}
          {deCredito > 0 && fila(credito ? 'Saldo en crédito' : 'Crédito anterior', q(deCredito), 'text-[#B26A00]')}
        </div>
        {deCredito > 0 && <p className="mt-1 text-[12.5px] text-[#8A97AB] leading-snug">El abono se reparte entre la cuenta y los créditos.</p>}
      </section>
    </PaginaHoja>
  );
}
