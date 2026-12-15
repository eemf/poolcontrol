'use client';

import { EsqueletoTarjetas } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { IconoMesa, Gamepad2 } from '@/components/movil/iconos';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { HojaMovil } from '@/components/movil/hoja';
import type { UseMesasReturn } from '../_hooks/use-mesas';
import { useResumenSala, type ResumenPorMesa } from './income-summary';
import { CirculoLibre, HojaEstacion, TarjetaEstacion, q } from './estacion-movil';

/**
 * Sala en el teléfono (opción B, minimalista): lo cobrado en el turno (abre los cobros), las estaciones en juego como
 * tarjetas con reloj grande y «Cobrar», y las libres como círculos que se inician con un toque. Mismo hook y diálogos que el escritorio;
 * mientras está visible, `dialogos-claros` en <body> pinta esos diálogos en claro (ver globals.css).
 */
export function SalaMovil({ mesas }: { mesas: UseMesasReturn }) {
  const { mesasData, isLoading, serverOffset, generalesRef, sucursalId } = mesas;
  const { resumen, cargandoResumen, totalGeneral } = useResumenSala(generalesRef, sucursalId);
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  const [cobros, setCobros] = useState(false);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    const id = setInterval(() => setAhora(Date.now()), 15000);
    return () => { document.body.classList.remove(...clases); clearInterval(id); };
  }, []);

  const lista = mesasData ?? [];
  const enJuego = lista.filter((m) => m.estado === 'ocupado');
  const libres = lista.filter((m) => m.estado !== 'ocupado');
  const agotado = (m: (typeof lista)[number]) =>
    m.estado === 'ocupado' && m.modoJuego === 'definido' && !!m.horaInicio && !!m.tiempoDefinido &&
    ahora + (serverOffset || 0) > toDate(m.horaInicio).getTime() + m.tiempoDefinido * 1000;

  // La hoja sigue a la mesa: si se cobra o se traslada (deja de estar ocupada), se cierra sola.
  const abierta = lista.find((m) => m.id === abiertaId && m.estado === 'ocupado') ?? null;
  // Las acciones abren sus propios diálogos: antes se cierra la hoja de la estación.
  const desde = (fn: () => void) => () => { setAbiertaId(null); fn(); };

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Sala</h1>
      <button type="button" onClick={() => setCobros(true)} className="mt-0.5 text-[14px] text-[#5A6B85] active:opacity-60">
        Cobrado en el turno <b className="text-[#1F8A4C] tabular-nums">{q(totalGeneral)}</b> ›
      </button>

      {isLoading ? (
        <EsqueletoTarjetas className="mt-3" />
      ) : lista.length === 0 ? (
        <p className="py-16 text-center text-[15px] font-bold">Esta sucursal no tiene estaciones</p>
      ) : (
        <>
          {libres.length > 0 && (
            <>
              <h3 className="mt-6 text-[13px] font-medium text-[#5A6B85]">Libres · toque para iniciar</h3>
              <div className="mt-2.5 grid grid-cols-5 gap-2.5">
                {libres.map((m) => <CirculoLibre key={m.id} mesa={m} onIniciar={() => mesas.handleOpenModal(m, 'iniciar')} />)}
              </div>
            </>
          )}

          <h3 className="mt-6 text-[13px] font-medium text-[#5A6B85]">En juego</h3>
          {enJuego.length === 0 ? (
            <p className="mt-2 rounded-[22px] border-[1.5px] border-dashed border-[#D3DBE7] py-6 text-center text-[14px] text-[#8A97AB]">Ninguna estación en juego</p>
          ) : (
            <div className="mt-2 space-y-2.5">
              {enJuego.map((m) => (
                <TarjetaEstacion key={m.id} mesa={m} alquiler={mesas.calcularCostoAlquilerReal(m)} agotado={agotado(m)} serverOffset={serverOffset || 0}
                  onAbrir={() => setAbiertaId(m.id)} onCobrar={() => mesas.handleOpenModal(m, 'cobrar')} />
              ))}
            </div>
          )}
        </>
      )}

      <HojaEstacion mesa={abierta} tarifa={abierta ? mesas.obtenerTarifaMesa(abierta.tarifaId) : undefined}
        alquiler={abierta ? mesas.calcularCostoAlquilerReal(abierta) : 0} agotado={!!abierta && agotado(abierta)} serverOffset={serverOffset || 0}
        onCerrar={() => setAbiertaId(null)}
        onCobrar={desde(() => abierta && mesas.handleOpenModal(abierta, 'cobrar'))}
        onConsumo={desde(() => abierta && mesas.handleOpenConsumo(abierta))}
        onTraslado={desde(() => abierta && mesas.handleOpenTraslado(abierta))}
        onAjuste={desde(() => abierta && mesas.handleOpenAjusteTiempo(abierta))}
        onEliminarConsumo={(id) => { const m = abierta; setAbiertaId(null); if (m) mesas.handleOpenEliminarConsumo(m.id, id); }} />

      <HojaMovil open={cobros} onOpenChange={setCobros} titulo="Cobros del turno" sub={`Total ${q(totalGeneral)}`} altoFijo="78dvh">
        {cargandoResumen ? (
          <EsqueletoTarjetas className="mt-3" />
        ) : resumen.length === 0 ? (
          <Vacio icono={IconoMesa} titulo="Sin cobros de tiempo" texto="Aquí aparecen los cobros de mesas y consolas del turno." />
        ) : (
          <div className="space-y-4">
            {resumen.map((r) => (
              <section key={`${r.tipoDeMesa}-${r.numeroMesa}`}>
                <h3 className="flex justify-between pb-0.5 text-[13px] font-medium text-[#5A6B85]">
                  <span>{r.tipoDeMesa} {r.numeroMesa}</span><span className="tabular-nums">{q(r.total)}</span>
                </h3>
                <div className="divide-y divide-[#EEF1F6]">
                  {[...r.sesiones].sort((a, b) => b.fecha.getTime() - a.fecha.getTime()).map((s) => <FilaCobro key={s.id} r={r} s={s} />)}
                </div>
              </section>
            ))}
          </div>
        )}
      </HojaMovil>
    </div>
  );
}

/** Un cobro de tiempo: estación y tiempo jugado; método y hora; el monto en verde (entra a caja). */
function FilaCobro({ r, s }: { r: ResumenPorMesa; s: ResumenPorMesa['sesiones'][number] }) {
  const I = r.tipoDeMesa === 'Consola' ? Gamepad2 : IconoMesa;
  return (
    <div className="flex items-center gap-4 py-3">
      <I className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15.5px] font-semibold truncate">{r.tipoDeMesa} {r.numeroMesa} · {s.tiempo}</span>
        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">{s.metodoPago} · {format(s.fecha, 'h:mm a')}</span>
      </span>
      <span className="text-[15.5px] font-bold tabular-nums text-[#1F8A4C]">+{q(s.costo)}</span>
    </div>
  );
}
