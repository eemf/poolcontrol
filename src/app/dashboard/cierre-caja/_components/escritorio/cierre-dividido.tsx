'use client';

import type { ReactNode } from 'react';
import { Banknote, Calculator, CheckCircle2, Coins, CreditCard, Scale, Wallet } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { BLANCO, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CampoQ, datosCierre, Etiqueta, Notas, type C } from './piezas-cierre';

const Linea = ({ t, v, clase }: { t: string; v: string; clase?: string }) => (
  <li className="flex items-center justify-between py-2.5 text-[14px]"><span className="text-slate-400">{t}</span><span className={cn('font-bold tabular-nums text-slate-100', clase)}>{v}</span></li>
);
const Bloque = ({ I, color, t, children }: { I: typeof Coins; color: string; t: string; children: ReactNode }) => (
  <section className="flex flex-col gap-4">
    <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-50"><I className={cn('h-[18px] w-[18px]', color)} />{t}</h2>
    {children}
  </section>
);

/**
 * Cierre de caja dividido, como los modales nuevos: a la izquierda (panel claro) lo que dice el
 * sistema; a la derecha el arqueo, la liquidación y el botón para finalizar.
 */
export function CierreDividido({ c }: { c: C }) {
  const k = datosCierre(c);
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:grid-cols-[360px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-6 bg-[#252526] p-7">
        <div>
          <p className="text-[13px] text-slate-400">Período desde</p>
          <p className="text-[15px] font-semibold text-slate-100">{k.periodo}</p>
        </div>

        <div className="text-center">
          <p className="flex items-center justify-center gap-1.5 text-[13px] text-slate-400"><Banknote className="h-4 w-4 text-emerald-400" />Efectivo esperado</p>
          <p className="text-[42px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-emerald-400">{qq(c.efectivoEnCaja)}</p>
        </div>
        <ul className="-mt-2 divide-y divide-[#2e2e2e] border-y border-[#2e2e2e]">
          {k.desglose.map(([t, v]) => <Linea key={t} t={t} v={qq(v)} />)}
        </ul>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Coins className="h-5 w-5 shrink-0 text-amber-400" />
            <span className="flex-1 text-[14px] text-slate-300">Venta de monedas</span>
            <span className="text-[17px] font-extrabold tabular-nums text-amber-400">{qq(c.netoMonedasPeriodo)}</span>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 shrink-0 text-sky-400" />
              <span className="flex-1 text-[14px] text-slate-300">Pagado con tarjeta</span>
              <span className="text-[17px] font-extrabold tabular-nums text-sky-400">{qq(c.totalPagosTarjeta)}</span>
            </div>
            <p className="pl-8 text-[12px] tabular-nums text-slate-500">Ventas {qq(c.totalVentasTarjeta)} · monedas {qq(c.totalMonedasTarjeta)}</p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-7 p-7">
        <div className="grid grid-cols-1 gap-7 xl:grid-cols-2">
          <Bloque I={Calculator} color="text-sky-400" t="Conteo">
            <div>
              <Etiqueta htmlFor="fisico">Total físico en caja</Etiqueta>
              <CampoQ id="fisico" autoFocus inputRef={c.efectivoFinalInputRef} valor={c.efectivoFinalContado} onCambio={c.setEfectivoFinalContado} />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-[#252526] px-5 py-4">
              <span className="flex items-center gap-2 text-[13.5px] text-slate-400"><Scale className={cn('h-4 w-4', k.contado ? k.colorDif : 'text-slate-500')} />{k.contado ? k.estadoDif : 'Diferencia'}</span>
              <span className={cn('text-[24px] font-extrabold tabular-nums', k.contado ? k.colorDif : 'text-slate-600')}>{k.contado ? k.dif : qq(0)}</span>
            </div>
          </Bloque>

          <Bloque I={Wallet} color="text-emerald-400" t="Liquidación">
            <div>
              <Etiqueta htmlFor="fondo">Efectivo para el siguiente período</Etiqueta>
              <CampoQ id="fondo" valor={c.cajaSiguienteTurno} onCambio={c.setCajaSiguienteTurno} />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-[#252526] px-5 py-4">
              <span className="leading-tight"><span className="block text-[13.5px] text-slate-400">Total a liquidar</span><span className="block text-[12px] text-slate-500">Físico menos siguiente período</span></span>
              <span className="text-[24px] font-extrabold tabular-nums text-sky-400">{qq(k.contado && k.fondo ? c.retiro : 0)}</span>
            </div>
          </Bloque>
        </div>

        <div className="grid grid-cols-1 gap-7 border-t border-[#2e2e2e] pt-6 xl:grid-cols-2">
          <div>
            <Etiqueta htmlFor="cuenta-destino">Cuenta destino de la liquidación</Etiqueta>
            <Select value={c.cuentaDestinoId} onValueChange={c.setCuentaDestinoId}>
              <SelectTrigger id="cuenta-destino" className="h-11 rounded-full border-[#2e2e2e] bg-[#252526] px-4 text-[14px] text-slate-100">
                <SelectValue placeholder="Elige la cuenta destino" />
              </SelectTrigger>
              <SelectContent className="font-body">
                {(c.cuentasData ?? []).map((x) => <SelectItem key={x.id} value={x.id} className="text-[14px]">{x.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Etiqueta htmlFor="notas-cierre">Observaciones del cierre</Etiqueta>
            <Notas c={c} filas={2} />
          </div>
        </div>

        <div className="mt-auto flex items-center justify-end gap-3">
          {!(k.contado && k.fondo) && <p className="mr-auto text-[13px] text-slate-500">Escribe el total físico y el efectivo del siguiente período.</p>}
          <button type="button" onClick={() => c.setAlertaAbierta(true)} disabled={!(k.contado && k.fondo)} style={BLANCO}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
            <CheckCircle2 className="h-4 w-4" />Finalizar y registrar cierre
          </button>
        </div>
      </div>
    </div>
  );
}
