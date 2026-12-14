'use client';

import { EsqueletoResumen } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, ChevronDown, Clock, History, MonitorCheck } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { CuerpoDetalle, Circulo, q, qN, toDate, type Detalle, type M } from './comun';
import { ListaGaveta } from './lista-gaveta';
import { ListaMonedas } from './lista-monedas';
import { ListaKardex } from './lista-kardex';

const PESTANAS = [['gaveta', 'Gaveta'], ['monedas', 'Monedas'], ['inventario', 'Inventario']] as const;

/**
 * Monitoreo integral en el teléfono, sencillo: turno arriba, tres botones (Gaveta / Monedas / Inventario), una cifra
 * principal y la lista de movimientos; filtros y orden en un botón, y el detalle de cada movimiento en una hoja.
 */
export function MonitoreoMovil({ m }: { m: M }) {
  const [turnos, setTurnos] = useState(false);
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const cp = m.configPeriodo;
  const tab = m.tabActiva;
  const [cifra, nota] = !cp ? ['', ''] : tab === 'gaveta'
    ? [q(m.resumenGaveta.totalGaveta), `en gaveta · ${m.flujoGavetaList.length} cobros en efectivo`]
    : tab === 'monedas' ? [`${m.flujoMonedasObj.stockFinal.toLocaleString('es-GT')} monedas`, `efectivo del turno ${qN(m.flujoMonedasObj.efectivoFinal)} · abrió con ${cp.monedasIniciales.toLocaleString('es-GT')}`]
    : [`${(m.inventario || []).length} movimientos`, 'de inventario en el turno'];

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Monitoreo</h1>
      {cp && (
        <button type="button" onClick={() => setTurnos(true)} className="mt-2 self-start h-9 pl-3 pr-2.5 rounded-full bg-[#F1F4F8] text-[13px] font-semibold inline-flex items-center gap-2 active:bg-[#E3E8F0] max-w-full">
          <span className={cn('h-2 w-2 rounded-full shrink-0', cp.esTurnoAbierto ? 'bg-[#1F8A4C]' : 'bg-[#8A97AB]')} />
          <span className="truncate">{cp.esTurnoAbierto ? 'Turno actual' : cp.label} · desde {format(cp.inicio, 'd MMM h:mm a', { locale: es })}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#5A6B85]" />
        </button>
      )}

      {m.isLoading ? (
        <EsqueletoResumen className="mt-4" />
      ) : !cp ? (
        <Vacio icono={MonitorCheck} titulo="No hay un turno para mostrar" texto="Cuando se abra un turno, aquí verá sus movimientos." />
      ) : (
        <div className="flex-1 flex flex-col gap-4 mt-4">
          <div className="grid grid-cols-3 p-1 rounded-full bg-[#F1F4F8] shrink-0">
            {PESTANAS.map(([id, t]) => (
              <button key={id} type="button" onClick={() => m.setTabActiva(id)}
                className={cn('h-9 rounded-full text-[14px] font-semibold', tab === id ? 'bg-[#14284B] text-white' : 'text-[#5A6B85]')}>{t}</button>
            ))}
          </div>
          <div className="pr-24">
            <p className={cn(CIFRA, 'text-[32px] leading-tight')}>{cifra}</p>
            <p className="text-[13.5px] text-[#5A6B85]">{nota}</p>
          </div>
          {tab === 'gaveta' && <ListaGaveta m={m} onDetalle={setDetalle} />}
          {tab === 'monedas' && <ListaMonedas m={m} onDetalle={setDetalle} />}
          {tab === 'inventario' && <ListaKardex m={m} onDetalle={setDetalle} />}
        </div>
      )}

      <HojaMovil open={!!detalle} onOpenChange={(o) => !o && setDetalle(null)} titulo={detalle?.titulo || 'Detalle'}>
        {detalle && <CuerpoDetalle d={detalle} />}
      </HojaMovil>

      <HojaMovil open={turnos} onOpenChange={setTurnos} titulo="Turno" sub="Elija el turno que quiere revisar" altoFijo={(m.cierres?.length || 0) > 6 ? '80dvh' : undefined}>
        <div className="divide-y divide-[#EEF1F6] -mt-2">
          {[['actual', 'Turno actual', 'El que está abierto ahora', true] as const,
            ...(m.cierres || []).map((c) => [c.id, `Turno #${c.idCuadre}`, `Cerró ${format(toDate(c.fecha), 'd MMM yyyy · h:mm a', { locale: es })}`, false] as const)]
            .map(([id, t, s, actual]) => (
              <button key={id} type="button" onClick={() => { m.setPeriodoId(id); setTurnos(false); }} className="w-full flex items-center gap-3 py-3 text-left active:bg-[#F6F8FB]">
                <Circulo icono={actual ? Clock : History} tono={actual ? 'verde' : 'marino'} chico />
                <span className="flex-1 min-w-0 leading-tight"><span className="block text-[15.5px] font-semibold">{t}</span><span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{s}</span></span>
                {m.periodoId === id && <Check className="h-5 w-5 text-[#0B7C77]" strokeWidth={2.6} />}
              </button>
            ))}
        </div>
      </HojaMovil>
    </div>
  );
}
