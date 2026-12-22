'use client';

import { CreditCard } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Ilustracion, Principal, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Inicial } from './traslado-cuenta-dividido';
import type { V } from './comun';

/** Pasar una cuenta a crédito en estilo «Dividido»: a la izquierda quién y cuánto; a la derecha cómo queda su deuda. */
export function CreditoDividido({ state: s, actions: a }: V['dialogsProps']) {
  const v = s.ventaParaPagar;
  const monto = v?.saldo ?? v?.total ?? 0;
  const previo = s.saldoCreditoCliente;
  const ocupado = s.procesandoPagoCredito;
  return (
    <Dialog open={s.alertaCreditoMonedasAbierta && !!v} onOpenChange={(o) => !ocupado && a.setAlertaCreditoMonedasAbierta(o)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[700px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        {v && (
          <div className="grid grid-cols-[260px_minmax(0,1fr)]">
            <aside className="flex h-[380px] flex-col gap-4 bg-[#252526] p-6">
              <div className="text-center">
                <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><CreditCard className="h-[22px] w-[22px] text-amber-400" />Crédito</DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] text-slate-400">Se cobra después</DialogDescription>
              </div>
              <div className="flex items-center gap-3">
                <Inicial n={v.nombreCliente} />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="text-[12px] text-slate-500">Cuenta de</p>
                  <p className="truncate text-[14px] font-bold text-slate-50">{v.nombreCliente} <span className="font-medium text-slate-500">#{v.idVenta}</span></p>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-center text-center">
                <p className="text-[13px] text-slate-400">Pasa a crédito</p>
                <p className="text-[38px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-amber-400">{qq(monto)}</p>
              </div>
              <div className="border-t border-dashed border-[#2e2e2e] pt-3 text-[13px]">
                <div className="flex justify-between py-0.5"><span className="text-slate-500">Ya debía</span><span className="tabular-nums text-slate-200">{qq(previo)}</span></div>
                <div className="flex justify-between py-0.5"><span className="text-slate-400">Deuda total</span><span className="font-bold tabular-nums text-amber-400">{qq(previo + monto)}</span></div>
              </div>
            </aside>

            <div className="flex h-[380px] min-w-0 flex-col gap-4 p-6">
              <Ilustracion tono="amber" icono={<CreditCard className="h-9 w-9" />} titulo="La cuenta pasa a créditos"
                texto={`Sale de pendientes y queda en la pestaña Crédito, donde ${v.nombreCliente} puede pagarla o abonar cuando vuelva.`} />
              <div className="flex gap-2">
                <Secundario onClick={() => a.setAlertaCreditoMonedasAbierta(false)} disabled={ocupado}>Cancelar</Secundario>
                <Principal onClick={() => a.confirmarPasarACredito(v)} disabled={ocupado} cargando={ocupado} className="min-w-0 flex-1">
                  {!ocupado && <CreditCard className="h-4 w-4 shrink-0" />}<span className="truncate">Pasar {qq(monto)} a crédito</span>
                </Principal>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
