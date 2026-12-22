'use client';

import { CalendarCheck, CheckCheck, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { q as qq } from '@/components/movil/filas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import type { S } from '@/app/dashboard/administracion/cuadre-semanal/_components/grupos-semanal';

const qN = (n: number) => (n < 0 ? `−${qq(-n)}` : qq(n));

function Cuenta({ etiqueta, valor, onCambio, cuentas }: { etiqueta: string; valor: string; onCambio: (v: string) => void; cuentas: any[] }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-center text-[13px] text-slate-400">{etiqueta}</span>
      <Select value={valor} onValueChange={onCambio}>
        <SelectTrigger className="h-11 rounded-full border-[#2e2e2e] bg-[#252526] px-4 text-[14px] text-slate-100 hover:bg-[#313131]"><SelectValue placeholder="Elegir cuenta" /></SelectTrigger>
        <SelectContent className="border-[#2e2e2e] bg-[#1e1e1e] text-slate-100">
          {cuentas.map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
        </SelectContent>
      </Select>
    </label>
  );
}

/** Derecha: el balance de lo marcado, el monto a liquidar, las cuentas y el botón para procesar. */
export function LiquidarSemanal({ s, marcados }: { s: S; marcados: number }) {
  const t = s.totalesCalculados;
  const nombre = (id: string) => s.cuentas.find((c: any) => c.id === id)?.nombre || 'Sin cuenta';
  return (
    <section className="flex min-h-0 flex-col overflow-y-auto p-6">
      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col gap-6">
        <div className="text-center">
          <p className="text-[13px] text-slate-400">Balance de lo marcado</p>
          <p className={cn('text-[44px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', t.balanceNeto < 0 ? 'text-rose-400' : 'text-sky-400')}>{qN(t.balanceNeto)}</p>
          <p className="text-[13.5px] tabular-nums text-slate-400">Entra <b className="text-emerald-400">{qq(t.ingresos)}</b> · sale <b className="text-rose-400">{qq(t.egresos)}</b></p>
        </div>

        <div className="space-y-4">
          <MontoCentrado etiqueta="Monto a liquidar" valor={s.balanceALiquidar === '' ? '' : String(Math.round(Number(s.balanceALiquidar) * 100) / 100)}
            onCambio={(v) => s.setBalanceALiquidar(v === '' ? '' : Number(v))} />
          {/* Siempre visibles: de qué cuenta sale el dinero y a cuál va, aunque haya una sola. */}
          {(
            <div className="grid grid-cols-2 gap-3">
              <Cuenta etiqueta="Sale de" valor={s.cuentaOrigenId} onCambio={s.setCuentaOrigenId} cuentas={s.cuentas} />
              <Cuenta etiqueta="Va a" valor={s.cuentaDestinoId} onCambio={s.setCuentaDestinoId} cuentas={s.cuentas} />
            </div>
          )}
          <label className="block">
            <span className="mb-1.5 block text-center text-[13px] text-slate-400">Nota (opcional)</span>
            <textarea value={s.observaciones} onChange={(e) => s.setObservaciones(e.target.value)} rows={2} placeholder="Ej.: cuadre de la semana"
              className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#252526] px-4 py-3 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>
        </div>

        <button type="button" onClick={() => s.setIsConfirmOpen(true)} disabled={!marcados || s.isProcessing} style={BLANCO}
          className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
          <CheckCheck className="h-4 w-4" />{marcados ? `Procesar ${marcados} ${marcados === 1 ? 'registro' : 'registros'}` : 'Marca lo que entra en el cuadre'}
        </button>
      </div>

      <Molde open={s.isConfirmOpen} onCerrar={() => s.setIsConfirmOpen(false)} ocupado={s.isProcessing} tono="sky"
        icono={<CalendarCheck className="h-6 w-6 text-sky-400" />} titulo="Procesar cuadre" descripcion={`${marcados} ${marcados === 1 ? 'registro' : 'registros'}`}
        izquierda={<Cifra etiqueta="A liquidar" valor={qN(Number(s.balanceALiquidar) || 0)} color="text-sky-400" pie={`Entra ${qq(t.ingresos)} · sale ${qq(t.egresos)}`} />}
        derecha={<div className="space-y-3">
          <p className="text-[15px] font-semibold text-slate-100">Al procesar el cuadre:</p>
          <Efecto I={CheckCheck} color="text-emerald-400" t="Los registros marcados quedan liquidados" d="Ya no aparecen como pendientes en la próxima semana." />
          {<Efecto I={Landmark} color="text-sky-400" t="Se mueve el dinero entre cuentas" d={`De ${nombre(s.cuentaOrigenId)} a ${nombre(s.cuentaDestinoId)}.`} />}
        </div>}
        confirmar="Procesar cuadre" iconoConfirmar={<CheckCheck className="h-4 w-4" />} onConfirmar={s.handleProcess} />
    </section>
  );
}
