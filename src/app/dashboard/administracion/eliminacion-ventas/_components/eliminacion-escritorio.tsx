'use client'

import { CheckCircle2, Eraser, Loader2, ShieldAlert, TriangleAlert } from 'lucide-react'
import { Nota } from '@/components/ui/nota'
import { InputNumero } from '@/components/ui/input-numero'
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento'
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas'
import type { useEliminacionVentas } from '../_hooks/use-eliminacion-ventas'
import { DialogoConfirmarPurga } from './dialogo-confirmar-purga'

type E = ReturnType<typeof useEliminacionVentas>

/** Eliminar ventas por rango a dos tonos: a la izquierda qué números y qué se protege; a la derecha lo que va a pasar y el botón. */
export function EliminacionEscritorio({ e }: { e: E }) {
  if (e.cargandoPermisos) return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-sky-400" /></div>
  if (!e.tienePermiso) {
    return <div className="flex h-[60vh]"><Ilustracion icono={<ShieldAlert className="h-9 w-9" />} tono="rose" titulo="Acceso no autorizado" texto="Tu usuario no tiene permiso para eliminar ventas por rango." /></div>
  }
  const alReves = e.desdeId !== '' && e.hastaId !== '' && Number(e.hastaId) < Number(e.desdeId)
  const cuantas = e.puedeEjecutar ? Number(e.hastaId) - Number(e.desdeId) + 1 : 0
  const seDejan = [e.excluirCredito && 'las ventas a crédito', e.excluirPendientes && 'las ventas sin cobrar'].filter(Boolean).join(' y ')

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Eliminar ventas por rango" descripcion="Borra varias ventas a la vez por su número, junto con sus pagos." icono={Eraser} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:min-h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col gap-6 bg-[#252526] p-6">
          <div>
            <h2 className="mb-3 text-[15px] font-bold text-slate-50">Números de venta</h2>
            <div className="grid grid-cols-2 gap-3">
              {([['Desde', e.desdeId, e.setDesdeId, '100'], ['Hasta', e.hastaId, e.setHastaId, '500']] as const).map(([t, v, set, ej]) => (
                <label key={t} className="block">
                  <span className="mb-1.5 block text-[13px] text-slate-400">{t}</span>
                  <InputNumero value={v} placeholder={ej} disabled={e.procesando} aria-label={`${t} la venta`} onChange={(x) => set(x.target.value === '' ? '' : Number(x.target.value))}
                    className="h-11 rounded-full border-[#2e2e2e] bg-[#1e1e1e] text-center text-[16px] font-bold text-slate-100" />
                </label>
              ))}
            </div>
            {alReves && <p className="mt-2 text-[13px] font-semibold text-rose-400">«Hasta» no puede ser menor que «Desde».</p>}
          </div>

          <div>
            <h2 className="mb-1 text-[15px] font-bold text-slate-50">Protección</h2>
            {([['No borrar ventas a crédito', 'Deja intactas las deudas de los clientes.', e.excluirCredito, e.setExcluirCredito], ['No borrar ventas sin cobrar', 'Deja intactas las cuentas abiertas.', e.excluirPendientes, e.setExcluirPendientes]] as const).map(([t, sub, v, set]) => (
              <label key={t} className="flex cursor-pointer items-start gap-3 rounded-xl py-2.5">
                <input type="checkbox" checked={v} disabled={e.procesando} onChange={(x) => set(x.target.checked)} className="mt-0.5 h-[18px] w-[18px] accent-sky-500" />
                <span className="leading-tight"><span className="block text-[14px] font-semibold text-slate-100">{t}</span><span className="mt-0.5 block text-[12.5px] text-slate-400">{sub}</span></span>
              </label>
            ))}
          </div>
          {(!e.excluirCredito || !e.excluirPendientes) && <Nota tono="aviso">Con la protección apagada se pueden borrar deudas o cuentas que aún no se cobraron.</Nota>}
        </section>

        <section className="flex min-h-[360px] flex-col gap-5 p-6">
          {e.procesando ? (
            <Ilustracion icono={<Loader2 className="h-9 w-9 animate-spin" />} tono="sky" titulo={`Eliminando… ${e.progreso}%`} texto="No cierres esta pantalla hasta que termine.">
              <div className="mt-2 h-2 w-72 overflow-hidden rounded-full bg-[#2e2e2e]"><div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${e.progreso}%` }} /></div>
            </Ilustracion>
          ) : e.resultado && !e.puedeEjecutar ? (
            <Ilustracion icono={<CheckCircle2 className="h-9 w-9" />} tono="emerald" titulo="Listo" texto={`Se eliminaron ${e.resultado.total} ${e.resultado.total === 1 ? 'venta' : 'ventas'}.`} />
          ) : cuantas > 0 ? (
            <Ilustracion icono={<TriangleAlert className="h-9 w-9" />} tono="rose" titulo={`Ventas de la #${e.desdeId} a la #${e.hastaId}`}
              texto={`Se revisan ${cuantas} ${cuantas === 1 ? 'número' : 'números'} de venta y se borran con sus pagos${seDejan ? `, excepto ${seDejan}` : ''}. No se puede deshacer.`} />
          ) : (
            <Ilustracion icono={<Eraser className="h-9 w-9" />} tono="sky" titulo="Escribe el primer y el último número" texto="Aquí verás qué se va a borrar antes de confirmarlo. Una venta eliminada no se puede recuperar." />
          )}
          <button type="button" disabled={!e.puedeEjecutar || e.procesando} onClick={() => e.setConfirmacionAbierta(true)} style={BLANCO}
            className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-full bg-rose-600 px-6 text-[14px] font-semibold hover:bg-rose-500 disabled:opacity-50">
            <Eraser className="h-4 w-4" />Eliminar ventas
          </button>
        </section>
      </div>

      <DialogoConfirmarPurga open={e.confirmacionAbierta} onOpenChange={e.setConfirmacionAbierta} desdeId={e.desdeId} hastaId={e.hastaId} procesando={e.procesando} onConfirm={e.manejarEliminacion} />
    </div>
  )
}
