'use client';

import { EsqueletoResumen } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { HojaHistorialCuadres } from '../historial/_components/historial-cuadres-movil';
import { ChevronRight, History, PiggyBank } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { FilaPlana } from '@/components/movil/monto-grande';
import type { useCuadreTragamonedasCierre } from '../_hooks/use-cuadre-tragamonedas-cierre';
import { CAMPO_LARGO } from '@/components/movil/campos';

type C = ReturnType<typeof useCuadreTragamonedasCierre>;
const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
const limpiar = (t: string) => t.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');

/** Cuadre de tragamonedas en el teléfono: ganancia arriba, lo sacado a mano por máquina, lo del siguiente período y finalizar. */
export function CuadreTragamonedasMovil({ c }: { c: C }) {
  const [calculo, setCalculo] = useState(false);
  // Se abre también al llegar con ?historial=1 (enlace viejo a la página de historial).
  const [historial, setHistorial] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).has('historial')) setHistorial(true); }, []);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const r = c.resumen;
  const maquinas = c.maquinasConGenerales;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <div className="flex items-center gap-2">
        <h1 className={cn(TITULO, 'flex-1')}>Cuadre de tragamonedas</h1>
        <button type="button" onClick={() => setHistorial(true)} aria-label="Historial de cuadres"
          className="h-9 w-9 shrink-0 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]"><History className="h-[18px] w-[18px]" /></button>
      </div>

      {c.isLoading ? <EsqueletoResumen className="mt-4" />
        : !maquinas.length ? <Vacio icono={PiggyBank} titulo="No hay máquinas" texto="Agrega máquinas en Tragamonedas para hacer el cuadre." />
        : (
        <>
          <button type="button" onClick={() => setCalculo(true)} className="mt-4 text-left">
            <p className="text-[13.5px] text-[#5A6B85]">Ganancia estimada ({c.porcentajeGanancia}%)</p>
            <p className={cn(CIFRA, 'text-[32px] leading-tight', c.gananciaEstimada < 0 && 'text-[#C0392B]')}>{qN(c.gananciaEstimada)}</p>
            <p className="text-[13px] font-semibold text-[#0B7C77] inline-flex items-center gap-0.5">Ver cálculo<ChevronRight className="h-4 w-4" /></p>
          </button>

          <section className="mt-5">
            <h2 className="text-[13px] font-semibold text-[#5A6B85] px-1">Lo que sacaste a mano de cada máquina</h2>
            <div className="divide-y divide-[#EEF1F6]">
              {maquinas.map((m: any) => {
                const manual = c.montosManuales[m.id] ?? '';
                const total = Number(manual || 0) + (m.totalExtraccion || 0) - (m.totalBase || 0) - (m.totalDeuda || 0);
                return (
                  <div key={m.id} className="py-3 flex items-center gap-3">
                    <span className="flex-1 min-w-0 leading-tight">
                      <span className="block text-[15.5px] font-semibold truncate">{m.nombre}</span>
                      <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate tabular-nums">
                        Base {q(m.totalBase || 0)}{m.totalDeuda ? ` · deuda ${q(m.totalDeuda)}` : ''} · extracción {q(m.totalExtraccion || 0)}
                      </span>
                      <span className={cn('block text-[12.5px] font-semibold mt-0.5 tabular-nums', total < 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]')}>Queda {qN(total)}</span>
                    </span>
                    <CampoQ etiqueta={`Sacado a mano de ${m.nombre}`} valor={manual} onCambio={(t) => c.handleMontoManualChange(m.id, t)} />
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-5">
            <h2 className="text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5">Para el siguiente período</h2>
            <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
              <label className="w-full flex items-center gap-3 px-4 min-h-[50px] py-2.5 text-[15px]">
                <span className="flex-1 font-semibold">Monedas que se quedan</span>
                <input inputMode="numeric" placeholder="0" value={c.existenciaSiguiente} onFocus={(e) => e.target.select()}
                  onChange={(e) => { const t = e.target.value.replace(/\D/g, ''); c.setExistenciaSiguiente(t === '' ? '' : Number(t)); }}
                  className="w-24 bg-transparent text-right text-[17px] font-bold tabular-nums outline-none placeholder:text-[#C5CFDD]" />
              </label>
              <FilaMonto etiqueta="Efectivo que se queda" valor={aMonto(c.efectivoSiguientePeriodo)} onCambio={c.setEfectivoSiguientePeriodo} />
              <FilaMonto etiqueta="Ganancia a Caja Chica" valor={aMonto(c.gananciaATrasladar)} onCambio={c.setGananciaATrasladar} />
            </div>
            {c.gananciaEstimada > 0 && Number(c.gananciaATrasladar) !== Math.round(c.gananciaEstimada * 100) / 100 && (
              <button type="button" onClick={() => c.setGananciaATrasladar(Math.round(c.gananciaEstimada * 100) / 100)}
                className="mt-2 h-9 px-3.5 rounded-full bg-[#E1F3F2] text-[#0B7C77] text-[13.5px] font-semibold">Usar la ganancia estimada · {q(c.gananciaEstimada)}</button>
            )}
          </section>

          <label className="mt-5 block">
            <span className="block text-[13px] font-semibold text-[#5A6B85] mb-1.5 px-1">Nota (opcional)</span>
            <textarea value={c.observaciones} onChange={(e) => c.setObservaciones(e.target.value)} rows={2} placeholder="Ej. cuadre semanal"
              className={CAMPO_LARGO} />
          </label>

          <button type="button" onClick={() => c.setAlertaAbierta(true)} disabled={c.procesando}
            className="mt-5 w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold disabled:opacity-50">Finalizar cuadre</button>
        </>
      )}

      <HojaHistorialCuadres open={historial} onOpenChange={setHistorial} />

      <HojaMovil open={calculo} onOpenChange={setCalculo} titulo="Cómo se calcula">
        <div>
          <FilaPlana t="Sacado a mano" v={q(r.totalManual)} />
          <FilaPlana t="+ Extracción registrada" v={q(r.totalExtraccionNeta)} />
          <FilaPlana t="= Total sacado" v={q(r.totalExtraido)} fuerte />
          <FilaPlana t="− Base devuelta" v={q(r.totalBase)} clase="text-[#C0392B]" />
          <FilaPlana t="= Neto" v={qN(r.totalNeto)} fuerte />
          <FilaPlana t={`Ganancia (${c.porcentajeGanancia}% del neto)`} v={qN(c.gananciaEstimada)} fuerte clase="text-[#0B7C77]" />
        </div>
      </HojaMovil>

      <HojaMovil open={c.alertaAbierta} onOpenChange={(o) => !c.procesando && c.setAlertaAbierta(o)} titulo="¿Finalizar el cuadre?"
        accion={{ texto: 'Sí, finalizar cuadre', onClick: c.handleFinalizarCuadre, cargando: c.procesando }}>
        <p className="text-[15px] text-[#5A6B85]">Se guardará en el historial y la base, la deuda y la extracción de todas las máquinas vuelven a cero.</p>
        <div>
          <FilaPlana t="Ganancia estimada" v={qN(c.gananciaEstimada)} />
          <FilaPlana t="A Caja Chica" v={q(Number(c.gananciaATrasladar) || 0)} />
          <FilaPlana t="Monedas que se quedan" v={String(Number(c.existenciaSiguiente) || 0)} />
          <FilaPlana t="Efectivo que se queda" v={q(Number(c.efectivoSiguientePeriodo) || 0)} />
        </div>
      </HojaMovil>
    </div>
  );
}

/** Monto en píldora que guarda su propio texto (para poder escribir «5.»). */
// El estado guarda número o texto (el escritorio escribe texto); el campo móvil trabaja con número o vacío.
const aMonto = (v: number | string): number | '' => (v === '' ? '' : Number(v));

function CampoQ({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number | ''; onCambio: (t: string) => void }) {
  const [texto, setTexto] = useState(valor === '' ? '' : String(valor));
  useEffect(() => { if ((texto === '' ? '' : Number(texto)) !== valor) setTexto(valor === '' ? '' : String(valor)); }, [valor]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <label className="h-11 w-[7.5rem] shrink-0 rounded-full bg-[#F1F4F8] flex items-center gap-1 px-3.5 focus-within:ring-2 focus-within:ring-[#0B7C77]">
      <span className="text-[14px] font-semibold text-[#8A97AB]">Q</span>
      <input inputMode="decimal" placeholder="0.00" aria-label={etiqueta} value={texto} onFocus={(e) => e.target.select()}
        onChange={(e) => { const t = limpiar(e.target.value); setTexto(t); onCambio(t === '.' ? '' : t); }}
        className="w-full min-w-0 bg-transparent text-right text-[16px] font-bold tabular-nums outline-none placeholder:text-[#B7C1D1]" />
    </label>
  );
}
