'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eraser, ShieldAlert, TriangleAlert } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { HojaMovil, Interruptor } from '@/components/movil/hoja';
import { Vacio } from '@/components/movil/vacio';
import { AVISO, AVISO_AMBAR, AVISO_ROJO, AVISO_VERDE, CAMPO } from '@/components/movil/campos';
import { PEGADO } from '@/app/dashboard/administracion/inventario/_components/inventario-movil';
import type { useEliminacionVentas } from '../_hooks/use-eliminacion-ventas';

type E = ReturnType<typeof useEliminacionVentas>;

/**
 * Eliminar ventas por rango en el teléfono: aviso de que es irreversible, desde/hasta, las dos reglas de protección
 * y un botón rojo fijo que pide confirmar en una hoja. Muestra el avance mientras borra. Usa el hook del escritorio.
 */
export function EliminacionMovil({ e }: { e: E }) {
  const [confirmando, setConfirmando] = useState(false);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const numero = (t: string) => (t === '' ? '' : Math.max(0, Math.floor(Number(t)) || 0));
  const cuantas = e.puedeEjecutar ? Number(e.hastaId) - Number(e.desdeId) + 1 : 0;
  const alReves = e.desdeId !== '' && e.hastaId !== '' && Number(e.hastaId) < Number(e.desdeId);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[13rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Eliminar ventas</h1>
      <p className="mt-1 text-[14px] text-[#5A6B85]">Borra varias ventas a la vez por su número.</p>

      {e.cargandoPermisos ? null : !e.tienePermiso ? (
        <Vacio icono={ShieldAlert} titulo="Acceso no autorizado" texto="Su usuario no tiene permiso para eliminar ventas por rango." />
      ) : (
        <>
          <div className={cn(AVISO, AVISO_ROJO, 'mt-5')}>
            <TriangleAlert className="h-[18px] w-[18px] shrink-0 mt-0.5" />
            <span>No se puede deshacer. Se borran las ventas y también sus pagos.</span>
          </div>

          <section className="mt-6">
            <h3 className="pb-1.5 text-[13px] font-medium text-[#5A6B85]">Números de venta</h3>
            <div className="grid grid-cols-2 gap-3">
              {([['Desde', e.desdeId, e.setDesdeId, '1'], ['Hasta', e.hastaId, e.setHastaId, '500']] as const).map(([t, v, set, ej]) => (
                <label key={t} className="block">
                  <span className="block pb-1 text-[12.5px] text-[#8A97AB]">{t}</span>
                  <input inputMode="numeric" value={v} placeholder={ej} disabled={e.procesando} aria-label={`${t} la venta`}
                    onChange={(x) => set(numero(x.target.value.replace(/\D/g, '')))}
                    className={cn(CAMPO, 'text-[18px] font-bold tabular-nums placeholder:font-normal')} />
                </label>
              ))}
            </div>
            <p className={cn('mt-2 text-[13px]', alReves ? 'text-[#C0392B] font-semibold' : 'text-[#5A6B85]')}>
              {alReves ? '«Hasta» no puede ser menor que «Desde».' : cuantas > 0 ? `Revisa ${cuantas} ${cuantas === 1 ? 'número' : 'números'} de venta.` : 'Escriba el primer y el último número.'}
            </p>
          </section>

          <section className="mt-5 space-y-2">
            <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">Protección</h3>
            <Interruptor titulo="No borrar ventas a crédito" sub="Deja intactas las deudas de los clientes." activo={e.excluirCredito} onChange={(v) => !e.procesando && e.setExcluirCredito(v)} />
            <Interruptor titulo="No borrar ventas sin cobrar" sub="Deja intactas las cuentas abiertas." activo={e.excluirPendientes} onChange={(v) => !e.procesando && e.setExcluirPendientes(v)} />
            {(!e.excluirCredito || !e.excluirPendientes) && (
              <div className={cn(AVISO, AVISO_AMBAR)}>
                <TriangleAlert className="h-[18px] w-[18px] shrink-0 mt-0.5" />
                <span>Con la protección apagada se pueden borrar deudas o cuentas que aún no se cobraron.</span>
              </div>
            )}
          </section>

          {e.procesando && (
            <section className="mt-5">
              <div className="flex justify-between text-[13.5px]"><span className="text-[#5A6B85]">Eliminando…</span><b className="tabular-nums">{e.progreso} %</b></div>
              <div className="mt-1.5 h-2.5 rounded-full bg-[#EEF1F6] overflow-hidden">
                <div className="h-full rounded-full bg-[#C0392B] transition-[width] duration-300" style={{ width: `${e.progreso}%` }} />
              </div>
              <p className="mt-1.5 text-[12.5px] text-[#8A97AB]">No cierre esta pantalla hasta que termine.</p>
            </section>
          )}

          {e.resultado && !e.procesando && (
            <div className={cn(AVISO, AVISO_VERDE, 'mt-5')}>
              <CheckCircle2 className="h-[18px] w-[18px] shrink-0 mt-0.5" />
              <span>Listo: se eliminaron {e.resultado.total} {e.resultado.total === 1 ? 'venta' : 'ventas'}.</span>
            </div>
          )}

          <div className={PEGADO}>
            <button type="button" disabled={!e.puedeEjecutar || e.procesando} onClick={() => setConfirmando(true)}
              className="w-full h-[52px] rounded-full bg-[#C0392B] text-white text-[16px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-45 disabled:active:scale-100">
              <Eraser className="h-5 w-5" /> {e.procesando ? 'Eliminando…' : 'Eliminar ventas'}
            </button>
          </div>

          <HojaMovil open={confirmando} onOpenChange={(o) => !o && !e.procesando && setConfirmando(false)} bloqueada={e.procesando}
            titulo="¿Eliminar estas ventas?" sub="No se puede deshacer"
            accion={{ texto: e.procesando ? 'Eliminando…' : 'Sí, eliminar', tono: 'peligro', cargando: e.procesando, onClick: async () => { await e.manejarEliminacion(); setConfirmando(false); } }}>
            <p className="text-[15px] leading-snug">
              Se borrarán las ventas de la <b>#{e.desdeId}</b> a la <b>#{e.hastaId}</b> y sus pagos
              {e.excluirCredito || e.excluirPendientes ? `, excepto las ${[e.excluirCredito && 'ventas a crédito', e.excluirPendientes && 'ventas sin cobrar'].filter(Boolean).join(' y las ')}` : ''}.
            </p>
          </HojaMovil>
        </>
      )}
    </div>
  );
}
