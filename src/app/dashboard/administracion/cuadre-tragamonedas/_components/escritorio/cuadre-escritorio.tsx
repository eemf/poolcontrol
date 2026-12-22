'use client';

import Link from 'next/link';
import { MontoCentrado } from './monto-centrado';
import { History, Loader2, PiggyBank, RotateCcw } from 'lucide-react';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useCuadreTragamonedasCierre } from '@/app/dashboard/administracion/cuadre-tragamonedas/_hooks/use-cuadre-tragamonedas-cierre';
import { ResumenCuadre } from './resumen-cuadre';

export type C = ReturnType<typeof useCuadreTragamonedasCierre>;

/** Izquierda: cada máquina con lo que se sacó a mano; derecha: la ganancia y el cierre. */
export function CuadreEscritorio({ c }: { c: C }) {
  const maquinas = c.maquinasConGenerales;
  return (
    <div className="space-y-5 pb-2">
      <EncabezadoAcento titulo="Cuadre de tragamonedas" descripcion="Cuenta lo que tiene cada máquina y cierra el período de todas a la vez." icono={PiggyBank}
        accesos={<Link href="/dashboard/administracion/cuadre-tragamonedas/historial" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
          <History className="h-4 w-4 text-emerald-400" />Historial</Link>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-end justify-between px-1">
            <div>
              <p className="text-[13px] text-slate-400">Total extraído de las máquinas</p>
              <p className="text-[28px] font-extrabold leading-tight tabular-nums tracking-[-0.02em] text-emerald-400">{qq(c.resumen.totalExtraido)}</p>
            </div>
            <p className="pb-1 text-[13px] text-slate-400">{maquinas.length} {maquinas.length === 1 ? 'máquina' : 'máquinas'}</p>
          </div>

          <div className="-mx-2 min-h-0 flex-1 space-y-1 overflow-y-auto px-2">
            {c.isLoading ? <div className="grid h-40 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-sky-400" /></div>
              : !maquinas.length ? <Ilustracion compacto icono={<PiggyBank className="h-7 w-7" />} titulo="No hay máquinas" texto="Agrega tragamonedas en Configuraciones para poder cuadrarlas." />
              : maquinas.map((m) => {
                const manual = Number(c.montosManuales[m.id] || 0);
                const total = manual + (m.totalExtraccion || 0) - (m.totalBase || 0) - (m.totalDeuda || 0);
                return (
                  <div key={m.id} className="rounded-2xl px-3 py-2.5 hover:bg-[#2e2e2e]">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-slate-100">{m.nombre}</p>
                        <p className="flex flex-wrap gap-x-3 text-[12.5px] text-slate-400">
                          <span>Base {qq(m.totalBase || 0)}</span><span className="text-rose-300">Deuda {qq(m.totalDeuda || 0)}</span><span className="text-emerald-300">Extraído {qq(m.totalExtraccion || 0)}</span>
                        </p>
                      </div>
                      <div className="w-32 shrink-0" title="Lo que se sacó a mano de la máquina">
                        <MontoCentrado compacto aria={`Extraído a mano de ${m.nombre}`} valor={String(c.montosManuales[m.id] ?? '')} onCambio={(v) => c.handleMontoManualChange(m.id, v)} />
                      </div>
                      <p title="Lo que deja la máquina: a mano + extraído − base − deuda" className={`w-24 shrink-0 text-right text-[15px] font-bold tabular-nums ${total < 0 ? 'text-rose-400' : 'text-slate-100'}`}>{qq(total)}</p>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        <ResumenCuadre c={c} />
      </div>

      <Molde open={c.alertaAbierta} onCerrar={() => c.setAlertaAbierta(false)} ocupado={c.procesando} tono="sky"
        icono={<PiggyBank className="h-6 w-6 text-sky-400" />} titulo="Cerrar cuadre" descripcion={`${maquinas.length} ${maquinas.length === 1 ? "máquina" : "máquinas"}`}
        izquierda={<Cifra etiqueta={`Ganancia (${c.porcentajeGanancia}%)`} valor={qq(c.gananciaEstimada)} color="text-sky-400" pie={`Neto ${qq(c.resumen.totalNeto)}`} />}
        derecha={<div className="space-y-3">
          <p className="text-[15px] font-semibold text-slate-100">Al cerrar el cuadre:</p>
          <Efecto I={History} color="text-emerald-400" t="Queda guardado en el historial" d="Con lo que se sacó de cada máquina y tus notas." />
          <Efecto I={RotateCcw} color="text-amber-400" t="Las máquinas empiezan de cero" d="Base, deuda y extracción vuelven a Q0.00 en todas." />
        </div>}
        confirmar="Cerrar cuadre" iconoConfirmar={<PiggyBank className="h-4 w-4" />} onConfirmar={c.handleFinalizarCuadre} />
    </div>
  );
}
