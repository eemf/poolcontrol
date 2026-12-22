'use client';

import { AlertTriangle, Save } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Principal, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Inicial } from './traslado-cuenta-dividido';
import type { V } from './comun';

/** Aviso al guardar una venta nueva para un cliente que ya debe: a la izquierda su deuda; a la derecha sus créditos y qué hacer. */
export function DeudaActivaDividida({ v }: { v: V }) {
  const { state: s, actions: a } = v.dialogsProps;
  const { state: cs, actions: ca } = v.accountsProps;
  const creditos = cs.ventasACredito.filter((x) => x.clienteId === v.cartProps.clienteSeleccionadoId);
  const deuda = creditos.reduce((t, x) => t + (x.saldo || 0), 0);
  const nombre = creditos[0]?.nombreCliente ?? 'El cliente';
  const ocupado = s.procesandoGuardado;
  const revisar = () => { a.setAlertaClienteConCreditoAbierta(false); ca.setVistaCuentas('credito'); ca.setFiltroCuentas(nombre); };

  return (
    <Dialog open={s.alertaClienteConCreditoAbierta} onOpenChange={(o) => !ocupado && a.setAlertaClienteConCreditoAbierta(o)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[700px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex h-[380px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><AlertTriangle className="h-[22px] w-[22px] text-amber-400" />Tiene deuda</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">Antes de abrir otra cuenta</DialogDescription>
            </div>
            <div className="flex items-center gap-3">
              <Inicial n={nombre} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-[12px] text-slate-500">Cliente</p>
                <p className="truncate text-[14px] font-bold text-slate-50">{nombre}</p>
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-center text-center">
              <p className="text-[13px] text-slate-400">Debe en créditos</p>
              <p className="text-[38px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-amber-400">{qq(deuda)}</p>
              <p className="text-[12.5px] text-slate-500">{creditos.length} {creditos.length === 1 ? 'crédito' : 'créditos'}</p>
            </div>
            <div className="flex justify-between border-t border-dashed border-[#2e2e2e] pt-3 text-[13px]">
              <span className="text-slate-400">Venta nueva</span><span className="font-bold tabular-nums text-slate-100">{qq(v.formProps.state.totalVentaActiva)}</span>
            </div>
          </aside>

          <div className="flex h-[380px] min-w-0 flex-col gap-3 p-6">
            <p className="pr-8 text-[13px] font-medium text-slate-400">Créditos pendientes</p>
            <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
              {creditos.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 rounded-2xl px-2 py-2.5">
                  <span className="text-[14px] font-semibold text-slate-100">Venta #{x.idVenta}</span>
                  <span className="text-[14px] font-bold tabular-nums text-amber-400">{qq(x.saldo || 0)}</span>
                </li>
              ))}
            </ul>
            <p className="text-[13px] leading-snug text-slate-400">Puedes guardar la venta como una cuenta aparte, o revisar primero sus créditos para cobrarlos.</p>
            <div className="flex gap-2">
              <Secundario onClick={revisar} disabled={ocupado} className="bg-[#252526]">Revisar deuda</Secundario>
              <Principal onClick={a.procederAGuardarVenta} disabled={ocupado} cargando={ocupado} className="min-w-0 flex-1">
                {!ocupado && <Save className="h-4 w-4 shrink-0" />}<span className="truncate">Guardar venta aparte</span>
              </Principal>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
