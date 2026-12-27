'use client';

import React from 'react';
import { ArrowRightLeft, ShoppingBag, Timer, Trash2 } from '@/components/movil/iconos';
import { format } from 'date-fns';
import type { Mesa, Tarifa } from '@/lib/tipos';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import { HojaMovil } from '@/components/movil/hoja';
import MesaTemporizador from './temporizador';
import { DesgloseTiempo } from './tiempo-definido-movil';

export const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const hora = (f: unknown) => {
  const d = toDate(f);
  return isNaN(d.getTime()) ? '' : format(d, 'h:mm a');
};

export const nombreEstacion = (m: Mesa) => `${m.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} ${m.numeroMesa}`;
const totalConsumo = (m: Mesa) => (m.consumos ?? []).reduce((a: number, c: any) => a + c.total, 0);

const Reloj = ({ mesa, serverOffset }: { mesa: Mesa; serverOffset: number }) => (
  <MesaTemporizador horaInicio={mesa.horaInicio} horaFin={mesa.horaFin} modoJuego={mesa.modoJuego ?? undefined} estado={mesa.estado} tiempoDefinido={mesa.tiempoDefinido} serverOffset={serverOffset} />
);

/** Tarjeta de una estación en juego (opción B): nombre y modo, reloj grande, total y «Cobrar». Tocarla abre su hoja. */
export function TarjetaEstacion({ mesa, alquiler, agotado, serverOffset, onAbrir, onCobrar }: {
  mesa: Mesa; alquiler: number; agotado: boolean; serverOffset: number; onAbrir: () => void; onCobrar: () => void;
}) {
  const n = (mesa.consumos ?? []).length;
  return (
    <div role="button" tabIndex={0} onClick={onAbrir} onKeyDown={(e) => e.key === 'Enter' && onAbrir()}
      className={cn('rounded-[22px] p-4 active:scale-[0.99] transition', agotado ? 'bg-[#FDF1EF]' : 'bg-[#F1F4F8]')}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-bold truncate">{nombreEstacion(mesa)}</span>
        <span className={cn('text-[13.5px] shrink-0', agotado ? 'text-[#C0392B] font-semibold' : 'text-[#8A97AB]')}>
          {agotado ? 'tiempo agotado' : mesa.modoJuego === 'definido' ? 'tiempo definido' : 'tiempo libre'}
        </span>
      </div>
      <p className={cn('mt-1 text-[40px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]', agotado && 'text-[#C0392B]')}>
        <Reloj mesa={mesa} serverOffset={serverOffset} />
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-[13.5px] text-[#5A6B85] tabular-nums truncate">
          {q(alquiler + totalConsumo(mesa))}{n > 0 && ` · ${n} ${n === 1 ? 'consumo' : 'consumos'}`}
        </span>
        <button type="button" onClick={(e) => { e.stopPropagation(); onCobrar(); }}
          className={cn('h-9 px-4 shrink-0 rounded-full text-white text-[14px] font-bold active:scale-[0.97] transition', agotado ? 'bg-[#C0392B]' : 'bg-[#0B7C77]')}>
          Cobrar
        </button>
      </div>
    </div>
  );
}

/** Estación libre (opción B): un círculo con su número; un toque la inicia. En mantenimiento queda tenue. */
export function CirculoLibre({ mesa, onIniciar }: { mesa: Mesa; onIniciar: () => void }) {
  const mant = mesa.estado === 'mantenimiento';
  return (
    <button type="button" disabled={mant} onClick={onIniciar} aria-label={`Iniciar ${nombreEstacion(mesa)}`}
      className="w-full aspect-square rounded-full border-[1.5px] border-[#D3DBE7] flex flex-col items-center justify-center leading-none active:bg-[#E1F3F2] active:border-[#0B7C77] disabled:opacity-40">
      <span className="text-[18px] font-extrabold tabular-nums">{mesa.numeroMesa}</span>
      <span className="mt-1 text-[10px] font-semibold text-[#8A97AB]">{mant ? 'Mant.' : mesa.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'}</span>
    </button>
  );
}

/** Hoja de una estación ocupada: reloj grande, desglose, consumos y las acciones del escritorio. */
export function HojaEstacion({ mesa, tarifa, alquiler, agotado, serverOffset, onCerrar, onCobrar, onConsumo, onTraslado, onAjuste, onEliminarConsumo }: {
  mesa: Mesa | null; tarifa?: Tarifa; alquiler: number; agotado: boolean; serverOffset: number; onCerrar: () => void;
  onCobrar: () => void; onConsumo: () => void; onTraslado: () => void; onAjuste: () => void; onEliminarConsumo: (id: string) => void;
}) {
  if (!mesa) return null;
  const definido = mesa.modoJuego === 'definido';
  const consumos = mesa.consumos ?? [];
  const consumo = totalConsumo(mesa);
  const fila = (t: string, v: string, fuerte?: boolean) => (
    <div className={cn('flex items-baseline justify-between py-2.5', fuerte && 'border-t border-dashed border-[#DCE3EE] mt-1')}>
      <span className={cn('text-[15px]', fuerte ? 'font-bold' : 'text-[#5A6B85]')}>{t}</span>
      <span className={cn('tabular-nums', fuerte ? 'text-[17px] font-extrabold' : 'text-[15px] font-semibold')}>{v}</span>
    </div>
  );
  const accion = (I: typeof Timer, t: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex-1 h-[68px] rounded-2xl bg-[#F1F4F8] flex flex-col items-center justify-center gap-1.5 text-[13px] font-semibold active:bg-[#E3E8F0]">
      <I className="h-5 w-5 text-[#5A6B85]" strokeWidth={1.75} />{t}
    </button>
  );

  return (
    <HojaMovil open onOpenChange={(o) => !o && onCerrar()} titulo={nombreEstacion(mesa)}
      sub={`${tarifa?.nombre || 'Sin tarifa'} · desde ${hora(mesa.horaInicio)}`}
      accion={{ texto: `Finalizar y cobrar · ${q(alquiler + consumo)}`, onClick: onCobrar }}>
      <div className="space-y-5">
        <div className="text-center pt-1">
          <p className={cn('text-[13.5px]', agotado ? 'text-[#C0392B] font-semibold' : 'text-[#5A6B85]')}>
            {agotado ? 'Tiempo agotado' : definido ? 'Tiempo restante' : 'Tiempo transcurrido'}
          </p>
          <p className={cn('text-[44px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]', agotado && 'text-[#C0392B]')}>
            <Reloj mesa={mesa} serverOffset={serverOffset} />
          </p>
          {mesa.tipoDeMesa === 'Consola' && !!mesa.numControles && <p className="text-[13px] text-[#8A97AB] mt-1">{mesa.numControles} controles</p>}
          {mesa.tipoDeMesa !== 'Consola' && !!mesa.numGuantes && <p className="text-[13px] text-[#8A97AB] mt-1">{mesa.numGuantes} {mesa.numGuantes === 1 ? 'guante entregado' : 'guantes entregados'}</p>}
        </div>

        <div className="flex gap-2">
          {accion(ShoppingBag, 'Consumo', onConsumo)}
          {accion(ArrowRightLeft, 'Trasladar', onTraslado)}
          {definido && accion(Timer, 'Tiempo', onAjuste)}
        </div>

        {definido && <DesgloseTiempo mesa={mesa} />}

        {consumos.length > 0 && (
          <section>
            <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">Consumos</h3>
            <div className="divide-y divide-[#EEF1F6]">
              {consumos.map((c: any, i: number) => (
                <div key={c.id || i} className="flex items-center gap-3 py-2.5">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{c.cantidad}× {c.nombreProducto}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{hora(c.fechaAgregado)}</span>
                  </span>
                  <span className="text-[15px] font-bold tabular-nums">{q(c.total)}</span>
                  <button type="button" onClick={() => onEliminarConsumo(c.id)} aria-label={`Quitar ${c.nombreProducto}`} className="h-9 w-9 -mr-2 grid place-items-center text-[#8A97AB] active:text-[#C0392B]">
                    <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          {fila('Alquiler', q(alquiler))}
          {fila('Consumo', q(consumo))}
          {fila('Total a pagar', q(alquiler + consumo), true)}
        </section>
      </div>
    </HojaMovil>
  );
}
