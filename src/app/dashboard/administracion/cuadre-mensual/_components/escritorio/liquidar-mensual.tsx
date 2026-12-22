'use client';

import { CalendarCheck, CheckCheck, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import type { M, totalesMes } from '@/app/dashboard/administracion/cuadre-mensual/_components/totales-mes';

export const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));

function Cuenta({ etiqueta, valor, onCambio, cuentas }: { etiqueta: string; valor: string; onCambio: (v: string) => void; cuentas: { id: string; nombre: string }[] }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-center text-[13px] text-slate-400">{etiqueta}</span>
      <Select value={valor} onValueChange={onCambio}>
        <SelectTrigger className="h-11 rounded-full border-[#2e2e2e] bg-[#252526] px-4 text-[14px] text-slate-100 hover:bg-[#313131]"><SelectValue placeholder="Elegir cuenta" /></SelectTrigger>
        <SelectContent className="border-[#2e2e2e] bg-[#1e1e1e] text-slate-100">{cuentas.map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
      </Select>
    </label>
  );
}

/** Derecha: lo liquidado en las semanas marcadas, su cálculo, el monto a liquidar, las cuentas y el botón para cerrar el mes. */
export function LiquidarMensual({ m, tot }: { m: M; tot: ReturnType<typeof totalesMes> }) {
  const r = m.resumenMensual;
  const { n, filas, entra, sale } = tot;
  const cuentas = m.cuentas || [];
  const nombre = (id: string) => cuentas.find((c) => c.id === id)?.nombre || 'Sin cuenta';
  const semanas = `${n} ${n === 1 ? 'semana' : 'semanas'}`;
  return (
    <section className="flex min-h-0 flex-col overflow-y-auto p-6">
      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col gap-6">
        <div className="text-center">
          <p className="text-[13px] text-slate-400">Liquidado en las semanas marcadas</p>
          <p className={cn('text-[44px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', r.balanceLiquidado < 0 ? 'text-rose-400' : 'text-sky-400')}>{qN(r.balanceLiquidado)}</p>
          <p className="text-[13.5px] tabular-nums text-slate-400">Entra <b className="text-emerald-400">{q(entra)}</b> · sale <b className="text-rose-400">{q(sale)}</b></p>
        </div>

        {n > 0 && (
          <div>
            <p className="mb-1 text-[13px] font-semibold text-slate-400">Cálculo del mes</p>
            {filas.map((f) => (
              <div key={f.t} className="flex justify-between py-[5px] text-[14px]">
                <span className="text-slate-300">{f.t}</span><span className={cn('tabular-nums', f.sale ? 'text-rose-300' : 'text-slate-100')}>{f.sale ? '−' : ''}{q(f.v)}</span>
              </div>
            ))}
            <div className="flex justify-between py-[5px] text-[14px]"><span className="text-slate-300">Balance calculado</span><span className="tabular-nums text-slate-100">{qN(r.balanceNeto)}</span></div>
            <div className="flex justify-between py-[5px] text-[14.5px] font-semibold text-slate-100"><span>Liquidado en las semanas</span><span className="tabular-nums">{qN(r.balanceLiquidado)}</span></div>
          </div>
        )}

        <div className="space-y-4">
          <MontoCentrado etiqueta="Monto a liquidar" valor={m.balanceALiquidar === '' ? '' : String(Math.round(Number(m.balanceALiquidar) * 100) / 100)}
            onCambio={(v) => m.setBalanceALiquidar(v === '' ? '' : Number(v))} />
          <div className="grid grid-cols-2 gap-3">
            <Cuenta etiqueta="Sale de" valor={m.cuentaOrigenId} onCambio={m.setCuentaOrigenId} cuentas={cuentas} />
            <Cuenta etiqueta="Va a" valor={m.cuentaDestinoId} onCambio={m.setCuentaDestinoId} cuentas={cuentas} />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-center text-[13px] text-slate-400">Nota (opcional)</span>
            <textarea value={m.observaciones} onChange={(e) => m.setObservaciones(e.target.value)} rows={2} placeholder="Ej.: cierre de diciembre"
              className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#252526] px-4 py-3 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>
        </div>

        <button type="button" onClick={() => m.setIsConfirmOpen(true)} disabled={!n || m.isProcessing || !m.cuentaOrigenId} style={BLANCO}
          className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
          <CalendarCheck className="h-4 w-4" />{n ? `Cerrar el mes con ${semanas}` : 'Marca las semanas del mes'}
        </button>
      </div>

      <Molde open={m.isConfirmOpen} onCerrar={() => m.setIsConfirmOpen(false)} ocupado={m.isProcessing} tono="sky"
        icono={<CalendarCheck className="h-6 w-6 text-sky-400" />} titulo="Cerrar el mes" descripcion={semanas}
        izquierda={<Cifra etiqueta="A liquidar" valor={qN(Number(m.balanceALiquidar) || 0)} color="text-sky-400" pie={`Entra ${q(entra)} · sale ${q(sale)}`} />}
        derecha={<div className="space-y-3">
          <p className="text-[15px] font-semibold text-slate-100">Al cerrar el mes:</p>
          <Efecto I={CheckCheck} color="text-emerald-400" t={`Las ${semanas} quedan cerradas`} d="Pasan al historial del cuadre mensual." />
          <Efecto I={Landmark} color="text-sky-400" t="Se mueve el dinero entre cuentas" d={`De ${nombre(m.cuentaOrigenId)} a ${nombre(m.cuentaDestinoId)}.`} />
        </div>}
        confirmar="Cerrar el mes" iconoConfirmar={<CalendarCheck className="h-4 w-4" />} onConfirmar={m.handleProcess} />
    </section>
  );
}
