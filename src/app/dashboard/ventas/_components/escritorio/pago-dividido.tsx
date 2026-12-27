'use client';

import { useState } from 'react';
import { SignoQ } from '@/components/ui/signo-q';
import { Banknote, Check, Coins, CreditCard, History, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { InputNumero } from '@/components/ui/input-numero';
import { cn } from '@/lib/utils';
import { BLANCO, Ilustracion, Principal, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { V } from './comun';

type D = V['dialogsProps'];
const Fila = ({ t, v, c }: { t: string; v: number; c?: string }) => (
  <p className="flex justify-between text-[13.5px]"><span className="text-slate-400">{t}</span><span className={cn('font-semibold tabular-nums text-slate-100', c)}>{qq(v)}</span></p>
);

/** Abono dentro de la misma ventana: saldos, monto y lo que queda. */
function Abono({ d, credito }: { d: D; credito: boolean }) {
  const { state: s, actions: a, refs } = d;
  const actual = credito ? 0 : s.ventaParaPagar?.saldo || 0;
  const cred = credito ? s.ventaParaPagar?.saldo || 0 : s.saldoCreditoCliente;
  const [metodo, setMetodo] = useState<'Efectivo' | 'Tarjeta'>('Efectivo');
  const deuda = actual + cred, abono = Number(s.montoAbono) || 0;
  return (
    <div className="flex h-full flex-col gap-4">
      <p className="text-[16px] font-bold text-slate-50">Registrar abono</p>
      <div className="space-y-1.5 rounded-2xl bg-[#252526] p-4">
        {!credito && cred > 0 && <><Fila t="Cuenta actual" v={actual} /><Fila t="Crédito" v={cred} c="text-amber-400" /></>}
        <Fila t={credito ? 'Saldo en crédito' : cred > 0 ? 'Deuda total' : 'Saldo de la cuenta'} v={deuda} c="text-sky-400" />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-slate-400">Monto que recibes</span>
        <div className="relative">
          <SignoQ className="inset-y-3.5 w-16 text-[20px]" />
          <InputNumero ref={refs.abonoInputRef as React.RefObject<HTMLInputElement>} value={s.montoAbono} placeholder="0.00" autoFocus onFocus={(e) => e.target.select()}
            onChange={(e) => a.setMontoAbono(e.target.value === '' ? '' : Number(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); a.manejarConfirmarAbono(metodo); } }}
            className="text-center h-14 rounded-full border-[#2e2e2e] bg-[#252526] pl-20 text-[22px] font-bold tabular-nums text-slate-50" />
        </div>
      </label>
      <div role="radiogroup" aria-label="Forma de pago del abono" className="grid grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
        {(['Efectivo', 'Tarjeta'] as const).map((x) => (
          <button key={x} type="button" role="radio" aria-checked={metodo === x} onClick={() => setMetodo(x)} disabled={s.procesandoGuardado} style={metodo === x ? BLANCO : undefined}
            className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold transition-colors', metodo === x ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>
            {x === 'Tarjeta' ? <CreditCard className="h-4 w-4" /> : <Banknote className="h-4 w-4" />}{x}
          </button>
        ))}
      </div>
      <p className={cn('flex justify-between px-1 text-[13.5px]', abono > 0 ? 'text-emerald-400' : 'text-slate-500')}>
        <span>Queda después del abono</span><span className="font-bold tabular-nums">{qq(Math.max(0, deuda - abono))}</span>
      </p>
      <div className="mt-auto flex justify-end gap-2">
        <Secundario onClick={() => a.setDialogoAbonoAbierto(false)} disabled={s.procesandoGuardado}>Volver</Secundario>
        <Principal onClick={() => a.manejarConfirmarAbono(metodo)} disabled={!abono || abono <= 0 || s.procesandoGuardado} cargando={s.procesandoGuardado}>
          {!s.procesandoGuardado && <Check className="h-4 w-4" />}Abonar {qq(abono)} {metodo === 'Tarjeta' ? 'con tarjeta' : 'en efectivo'}
        </Principal>
      </div>
    </div>
  );
}

/** Cobro de una cuenta del punto de venta: resumen a la izquierda; productos, abono o tarjeta a la derecha. */
export function PagoDividido(d: D) {
  const { state: s, actions: a, refs } = d;
  const v = s.ventaParaPagar;
  const credito = v?.estado === 'credito';
  const pend = v?.detalles.filter((x) => x.estado !== 'Pagada') || [];
  const sel = s.itemsSeleccionadosParaPagar;
  const todos = pend.length > 0 && sel.size === pend.length;
  const ocupado = s.procesandoGuardado;
  const tarjeta = s.vistaDialogo === 'confirmarTarjeta';
  const sinMonto = s.montoAPagarDialogo <= 0 || ocupado;
  const marcar = (id: number) => a.setItemsSeleccionadosParaPagar((p: Set<number>) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const cerrar = (open: boolean) => {
    if (ocupado) return;
    if (!open && s.dialogoAbonoAbierto) return a.setDialogoAbonoAbierto(false);
    if (!open && tarjeta) return a.setVistaDialogo('pago');
    a.setDialogoPagoAbierto(open);
  };
  const abrirAbono = () => { a.setMontoAbono(''); a.setDialogoAbonoAbierto(true); setTimeout(() => refs.abonoInputRef.current?.select(), 60); };

  return (
    <Dialog open={s.dialogoPagoAbierto} onOpenChange={cerrar}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => ocupado && e.preventDefault()}
        className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[minmax(0,250px)_minmax(0,1fr)] lg:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="flex h-[460px] flex-col gap-3 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><Banknote className="h-[22px] w-[22px] text-emerald-400" />{credito ? 'Liquidar crédito' : 'Cobrar cuenta'}</DialogTitle>
              <DialogDescription className="mt-0.5 truncate text-[13px] text-slate-400">{v?.nombreCliente} · Venta #{v?.idVenta}</DialogDescription>
            </div>
            {/* El total y sus datos quedan centrados en el alto libre del lado izquierdo. */}
            <div className="flex flex-1 flex-col justify-center gap-3">
            <div className="text-center">
              <p className="text-[13px] text-slate-400">Total a liquidar</p>
              <p className="text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">{qq(s.montoAPagarDialogo)}</p>
            </div>
            <div className="space-y-1.5">
              <Fila t={credito ? 'Saldo en crédito' : 'Saldo de la cuenta'} v={v?.saldo || 0} />
              {s.incluirCreditoEnPago && <Fila t="Crédito anterior" v={s.saldoCreditoCliente} c="text-amber-400" />}
              <p className="flex justify-between text-[13.5px]"><span className="text-slate-400">Productos elegidos</span><span className="font-semibold tabular-nums text-slate-100">{credito ? pend.length : sel.size} de {pend.length}</span></p>
            </div>
            </div>
            {s.saldoCreditoCliente > 0 && !credito && (
              <button type="button" onClick={() => a.setIncluirCreditoEnPago(!s.incluirCreditoEnPago)} aria-pressed={s.incluirCreditoEnPago}
                className={cn('flex items-center gap-3 rounded-2xl p-3 text-left transition-colors', s.incluirCreditoEnPago ? 'bg-amber-500/15' : 'bg-[#1e1e1e] hover:bg-[#313131]')}>
                <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', s.incluirCreditoEnPago ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-500')}>{s.incluirCreditoEnPago && <Check className="h-3 w-3" strokeWidth={3} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-slate-100">Sumar su crédito</span>
                  <span className="flex items-center gap-1 text-[11.5px] text-slate-400"><History className="h-3 w-3 text-amber-400" />Cierres anteriores</span>
                </span>
                <span className="text-[13.5px] font-bold tabular-nums text-amber-400">{qq(s.saldoCreditoCliente)}</span>
              </button>
            )}
          </aside>

          <div className="flex h-[460px] flex-col p-6">
            {s.dialogoAbonoAbierto ? <Abono d={d} credito={credito} /> : tarjeta ? (
              <>
                <Ilustracion icono={<CreditCard className="h-9 w-9" />} titulo={`Cobrar ${qq(s.montoAPagarDialogo)} con tarjeta`} texto="Se registra como pago con tarjeta y no suma al efectivo de la caja. Verifica el monto antes de confirmar." />
                <div className="flex justify-end gap-2">
                  <Secundario onClick={() => a.setVistaDialogo('pago')} disabled={ocupado}>Volver</Secundario>
                  <Principal onClick={() => a.procederConPago('Tarjeta')} disabled={ocupado} cargando={ocupado}>{!ocupado && <CreditCard className="h-4 w-4" />}Confirmar pago</Principal>
                </div>
              </>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between pr-8">
                  <p className="text-[16px] font-bold text-slate-50">{credito ? 'Productos en deuda' : 'Elige qué se paga'}</p>
                  {!credito && pend.length > 0 && (
                    <button type="button" onClick={() => a.setItemsSeleccionadosParaPagar(new Set(todos ? [] : pend.map((x) => x.idDetalle)))} className="h-8 rounded-full px-3 text-[12.5px] font-semibold text-sky-400 hover:bg-sky-500/10">
                      {todos ? 'Quitar todos' : 'Elegir todos'}
                    </button>
                  )}
                </div>
                <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
                  {pend.map((x) => {
                    const on = credito || sel.has(x.idDetalle);
                    return (
                      <li key={x.idDetalle}>
                        <button type="button" disabled={credito} onClick={() => marcar(x.idDetalle)} aria-pressed={on}
                          className={cn('flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left', !credito && 'hover:bg-[#252526]', on ? '' : 'opacity-60')}>
                          <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-[13px] font-extrabold tabular-nums', on ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#252526] text-slate-400')}>
                            {on && !credito ? <Check className="h-4 w-4" strokeWidth={3} /> : `${x.cantidad}×`}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-semibold text-slate-100">{on && !credito ? `${x.cantidad}× ` : ''}{x.nombreProducto}</span>
                            {x.saldo < x.subtotal && <span className="block text-[12px] text-amber-400">Saldo parcial de {qq(x.subtotal)}</span>}
                          </span>
                          <span className="text-[14px] font-semibold tabular-nums text-slate-100">{qq(x.saldo)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  <Secundario className="mr-auto px-3" onClick={() => cerrar(false)} disabled={ocupado}>Cancelar</Secundario>
                  <button type="button" onClick={abrirAbono} disabled={sinMonto} className="h-11 inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 text-[14px] font-semibold text-amber-400 hover:bg-amber-500/25 disabled:opacity-50"><Coins className="h-4 w-4" />Abono</button>
                  <button type="button" onClick={() => a.setVistaDialogo('confirmarTarjeta')} disabled={sinMonto} className="h-11 inline-flex items-center gap-2 rounded-full bg-[#252526] px-3 text-[14px] font-semibold text-slate-200 hover:bg-[#313131] disabled:opacity-50"><CreditCard className="h-4 w-4 text-sky-400" />Tarjeta</button>
                  {/* Al cobrar, el monto sigue ocupando su lugar detrás del giro: el botón no cambia de tamaño ni mueve la lista. */}
                  <Principal tono="emerald" className="relative whitespace-nowrap px-4" onClick={() => a.procederConPago('Efectivo')} disabled={sinMonto}>
                    <span className={cn(ocupado && 'opacity-0')}>Efectivo · {qq(s.montoAPagarDialogo)}</span>
                    {ocupado && <Loader2 aria-label="Cobrando" className="absolute inset-0 m-auto h-5 w-5 animate-spin" />}
                  </Principal>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
