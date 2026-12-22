'use client';

import { EsqueletoResumen } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarCheck, Check, ChevronRight, History } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { CAMPO } from '@/components/movil/campos';
import { FilaPlana } from '@/components/movil/monto-grande';
import { Opciones } from '@/app/dashboard/control-pagos/_components/movil/comun-pagos';
import { HojaHistorialMensual } from '../historial/_components/historial-mensual-movil';
import { totalesMes, type M } from './totales-mes';

const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));

/** Cuadre mensual en el teléfono: marca los cuadres semanales que cierran el mes, revisa el balance y procesa. */
export function CuadreMensualMovil({ m }: { m: M }) {
  const [cuenta, setCuenta] = useState<'origen' | 'destino' | null>(null);
  const [calculo, setCalculo] = useState(false);
  // Se abre también al llegar con ?historial=1 (enlace viejo a la página de historial).
  const [historial, setHistorial] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).has('historial')) setHistorial(true); }, []);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const { lista, n, filas, entra, sale } = totalesMes(m);
  const r = m.resumenMensual;
  const todos = lista.length > 0 && n === lista.length;
  const cuentas = m.cuentas || [];
  const nombreCuenta = (id: string) => cuentas.find((c) => c.id === id)?.nombre || 'Elegir';

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <div className="flex items-center gap-2">
        <h1 className={cn(TITULO, 'flex-1')}>Cuadre mensual</h1>
        <button type="button" onClick={() => setHistorial(true)} aria-label="Historial de cuadres mensuales" className="h-9 w-9 shrink-0 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]"><History className="h-[18px] w-[18px]" /></button>
      </div>

      {m.error ? <Vacio icono={CalendarCheck} titulo="No se pudo cargar" texto="Revisa tus permisos de administración." />
        : m.cargando ? <EsqueletoResumen className="mt-4" />
        : lista.length === 0 ? <Vacio icono={CalendarCheck} titulo="Todo está al día" texto="No hay cuadres semanales pendientes de cerrar." />
        : (
        <>
          <button type="button" onClick={() => n && setCalculo(true)} className="mt-4 text-left">
            <p className="text-[13.5px] text-[#5A6B85]">Liquidado en las semanas marcadas</p>
            <p className={cn(CIFRA, 'text-[32px] leading-tight', r.balanceLiquidado < 0 && 'text-[#C0392B]')}>{qN(r.balanceLiquidado)}</p>
            <p className="text-[13px] text-[#5A6B85] tabular-nums">
              Entra <b className="text-[#1F8A4C]">{q(entra)}</b> · sale <b className="text-[#C0392B]">{q(sale)}</b>
              {!!n && <span className="text-[#0B7C77] font-semibold"> · Ver cálculo</span>}
            </p>
          </button>

          <section className="mt-5">
            <div className="flex items-center justify-between px-1 mb-0.5">
              <h2 className="text-[13px] font-semibold text-[#5A6B85]">Cuadres semanales ({lista.length})</h2>
              <button type="button" onClick={m.handleSelectAll} className="text-[13.5px] font-semibold text-[#0B7C77]">{todos ? 'Quitar todo' : 'Marcar todo'}</button>
            </div>
            <div className="divide-y divide-[#EEF1F6]">
              {lista.map((c) => {
                const marcado = m.selectedCuadres.has(c.id);
                return (
                  <button key={c.id} type="button" onClick={() => m.handleSelectCuadre(c.id, !marcado)} aria-pressed={marcado}
                    className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                    <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center border-2', marcado ? 'bg-[#0B7C77] border-[#0B7C77] text-white' : 'border-[#C9D3E1]')}>
                      {marcado && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span className="flex-1 min-w-0 leading-tight">
                      <span className="block text-[15px] font-semibold truncate">Cuadre semanal #{c.idCuadreSemanal}</span>
                      <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{format(c.fecha.toDate(), 'd MMM yyyy · h:mm a', { locale: es })}</span>
                    </span>
                    <span className={cn('text-[15px] font-bold tabular-nums shrink-0', !marcado && 'text-[#8A97AB]')}>{qN(c.resumen.balanceLiquidado || 0)}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-6">
            <h2 className="text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5">Liquidar</h2>
            {/* Campos de formulario en píldora: etiqueta arriba de cada uno. */}
            <div className="space-y-3">
              <FilaMonto pildora etiqueta="Monto a liquidar" valor={typeof m.balanceALiquidar === 'number' ? Math.round(m.balanceALiquidar * 100) / 100 : m.balanceALiquidar} onCambio={m.setBalanceALiquidar} />
              <label className="block">
                <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">Nota</span>
                <input value={m.observaciones} onChange={(e) => m.setObservaciones(e.target.value)} placeholder="Opcional" className={CAMPO} />
              </label>
            </div>
            {cuentas.length > 1 && (
              <div className="mt-3 rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
                {(['origen', 'destino'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setCuenta(k)} className="w-full flex items-center gap-3 px-4 min-h-[50px] text-[15px] text-left active:bg-[#E9EEF5]">
                  <span className="flex-1 font-semibold">{k === 'origen' ? 'Sale de' : 'Va a'}</span>
                  <span className="text-[#5A6B85] truncate">{nombreCuenta(k === 'origen' ? m.cuentaOrigenId : m.cuentaDestinoId)}</span>
                  <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
                </button>
                ))}
              </div>
            )}
          </section>

          <button type="button" disabled={!n || m.isProcessing || !m.cuentaOrigenId} onClick={() => m.setIsConfirmOpen(true)}
            className="mt-4 w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold disabled:opacity-40">
            {n ? `Cerrar el mes con ${n} ${n === 1 ? 'semana' : 'semanas'}` : 'Marca las semanas del mes'}
          </button>
        </>
      )}

      <HojaHistorialMensual open={historial} onOpenChange={setHistorial} />

      <HojaMovil open={calculo} onOpenChange={setCalculo} titulo="Cálculo del mes" sub={`${n} ${n === 1 ? 'semana marcada' : 'semanas marcadas'}`}>
        <div>
          {filas.map((f) => <FilaPlana key={f.t} t={f.t} v={f.sale ? `−${q(f.v)}` : q(f.v)} clase={f.sale ? 'text-[#C0392B]' : undefined} />)}
          <FilaPlana t="Balance calculado" v={qN(r.balanceNeto)} />
          <FilaPlana t="Liquidado en las semanas" v={qN(r.balanceLiquidado)} fuerte />
        </div>
      </HojaMovil>

      <HojaMovil open={!!cuenta} onOpenChange={(o) => !o && setCuenta(null)} titulo={cuenta === 'origen' ? 'Sale de' : 'Va a'}>
        <Opciones titulo="Cuenta" valor={cuenta === 'origen' ? m.cuentaOrigenId : m.cuentaDestinoId} opciones={cuentas.map((c) => [c.id, c.nombre] as [string, string])}
          onCambio={(v) => { (cuenta === 'origen' ? m.setCuentaOrigenId : m.setCuentaDestinoId)(v); setCuenta(null); }} />
      </HojaMovil>

      <HojaMovil open={m.isConfirmOpen} onOpenChange={(o) => !m.isProcessing && m.setIsConfirmOpen(o)} titulo="¿Cerrar el mes?"
        accion={{ texto: 'Sí, cerrar el mes', onClick: m.handleProcess, cargando: m.isProcessing }}>
        <p className="text-[15px] text-[#5A6B85]">Las {n} semanas marcadas quedan cerradas y se guarda el movimiento en las cuentas.</p>
        <div>
          <FilaPlana t="Semanas" v={String(n)} />
          <FilaPlana t="A liquidar" v={qN(Number(m.balanceALiquidar) || 0)} fuerte />
        </div>
      </HojaMovil>
    </div>
  );
}
