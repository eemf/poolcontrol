'use client';

import React, { useState } from 'react';
import { ArrowRightLeft, ChevronDown, Dices, Gamepad2, Play, ShoppingBag, Timer, Trash2, Users } from 'lucide-react';
import { format } from 'date-fns';
import type { Mesa, Tarifa } from '@/lib/tipos';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import { Etiqueta } from '@/components/movil/kit-movil';
import { CIFRA } from '@/components/movil/fuentes';
import MesaTemporizador from './temporizador';
import { DesgloseTiempo } from './tiempo-definido-movil';

export const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const hora = (f: unknown) => {
  const d = toDate(f);
  return isNaN(d.getTime()) ? '' : format(d, 'h:mm a');
};

interface Props {
  mesa: Mesa;
  tarifa?: Tarifa;
  alquiler: number;
  agotado: boolean;
  onIniciar: () => void;
  onCobrar: () => void;
  onConsumo: () => void;
  onTraslado: () => void;
  onAjuste: () => void;
  onEliminarConsumo: (consumoId: string) => void;
  serverOffset: number;
}

/** Tarjeta de una mesa o consola en el teléfono (modo claro). Mismas acciones que la tarjeta de escritorio. */
export function EstacionMovil({ mesa, tarifa, alquiler, agotado, onIniciar, onCobrar, onConsumo, onTraslado, onAjuste, onEliminarConsumo, serverOffset }: Props) {
  const [verConsumos, setVerConsumos] = useState(false);
  const ocupada = mesa.estado === 'ocupado';
  const consola = mesa.tipoDeMesa === 'Consola';
  const definido = mesa.modoJuego === 'definido';
  const Icono = consola ? Gamepad2 : Dices;
  const nombre = `${consola ? 'Consola' : 'Mesa'} ${mesa.numeroMesa}`;
  const consumos = mesa.consumos ?? [];
  const totalConsumo = consumos.reduce((a: number, c: any) => a + c.total, 0);

  const cabecera = (
    <div className="flex items-center gap-3">
      <span className={cn('h-10 w-10 shrink-0 rounded-full flex items-center justify-center', 'bg-[#E1F3F2] text-[#0B7C77]')}>
        <Icono className="h-5 w-5" strokeWidth={1.9} />
      </span>
      <div className="flex-1 min-w-0 leading-tight">
        <p className="text-[15px] font-bold truncate">{nombre}</p>
        <p className="text-[12.5px] text-[#5A6B85] truncate mt-0.5">
          {mesa.tipoDeMesa} · {tarifa?.nombre || 'Sin tarifa'}
        </p>
      </div>
      {agotado ? (
        <Etiqueta texto="Tiempo agotado" tono="rose" />
      ) : (
        <Etiqueta texto={definido ? 'Tiempo definido' : 'Tiempo libre'} tono={definido ? 'amber' : 'sky'} />
      )}
    </div>
  );

  if (!ocupada) {
    return (
      <section className="rounded-[16px] bg-white border border-[#DCE3EE] px-3.5 py-3 flex items-center gap-3">
        <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] flex items-center justify-center text-[#0B7C77]">
          <Icono className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <div className="flex-1 min-w-0 leading-tight">
          <p className="text-[15px] font-bold truncate">{nombre}</p>
          <p className="text-[12.5px] truncate mt-0.5">
            <span className={mesa.estado === 'mantenimiento' ? 'text-[#5A6B85]' : 'text-[#1F8A4C] font-semibold'}>
              {mesa.estado === 'mantenimiento' ? 'Mantenimiento' : 'Libre'}
            </span>
            <span className="text-[#5A6B85]"> · {tarifa?.nombre || 'Sin tarifa'}</span>
          </p>
        </div>
        <button onClick={onIniciar} className="h-9 px-4 shrink-0 rounded-full bg-[#0B7C77] text-white text-[13px] font-bold inline-flex items-center gap-1.5 active:brightness-90">
          <Play className="h-3.5 w-3.5" fill="currentColor" /> Iniciar
        </button>
      </section>
    );
  }

  const accion = 'h-9 rounded-full bg-[#EDF1F7] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:bg-[#DCE3EE]';

  return (
    <section className={cn('rounded-[16px] bg-white border p-3.5 space-y-3', agotado ? 'border-[#C0392B] ring-2 ring-[#C0392B]/25' : 'border-[#DCE3EE]')}>
      {cabecera}

      <div className="rounded-[16px] bg-[#F4F7FB] px-3.5 py-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] text-[#5A6B85]">{definido ? 'Tiempo restante' : 'Tiempo transcurrido'}</p>
          <p className={cn(CIFRA, 'text-[28px] leading-none mt-1', agotado && 'text-[#C0392B]')}>
            <MesaTemporizador horaInicio={mesa.horaInicio} horaFin={mesa.horaFin} modoJuego={mesa.modoJuego ?? undefined} estado={mesa.estado} tiempoDefinido={mesa.tiempoDefinido} serverOffset={serverOffset} />
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[12px] text-[#5A6B85]">Total a pagar</p>
          <p className={cn(CIFRA, 'text-[20px] leading-none mt-1 text-[#0B7C77]')}>{q(alquiler + totalConsumo)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[#5A6B85]">
        <span>Alquiler <b className="text-[#14284B] tabular-nums">{q(alquiler)}</b></span>
        <span>Consumo <b className="text-[#14284B] tabular-nums">{q(totalConsumo)}</b></span>
        {consola && !!mesa.numControles && (
          <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {mesa.numControles} controles</span>
        )}
      </div>

      {definido && <DesgloseTiempo mesa={mesa} />}

      {consumos.length > 0 && (
        <div className="rounded-[16px] border border-[#DCE3EE]">
          <button onClick={() => setVerConsumos((v) => !v)} className="w-full h-10 px-3.5 flex items-center justify-between text-[13px] font-semibold">
            <span>Consumos ({consumos.length})</span>
            <ChevronDown className={cn('h-4 w-4 text-[#5A6B85] transition-transform', verConsumos && 'rotate-180')} />
          </button>
          {verConsumos && (
            <ul className="divide-y divide-[#DCE3EE] border-t border-[#DCE3EE]">
              {consumos.map((c: any, i: number) => (
                <li key={c.id || i} className="flex items-center gap-2 px-3.5 py-2">
                  <div className="flex-1 min-w-0 leading-tight">
                    <p className="text-[13px] font-semibold truncate">{c.cantidad}x {c.nombreProducto}</p>
                    <p className="text-[11.5px] text-[#5A6B85]">{hora(c.fechaAgregado)}</p>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{q(c.total)}</span>
                  <button onClick={() => onEliminarConsumo(c.id)} aria-label={`Quitar ${c.nombreProducto}`} className="h-8 w-8 rounded-full bg-[#FBE3E0] text-[#C0392B] inline-flex items-center justify-center active:brightness-95">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={cn('grid gap-2', definido ? 'grid-cols-3' : 'grid-cols-2')}>
        <button onClick={onConsumo} className={accion}><ShoppingBag className="h-4 w-4 text-[#0B7C77]" /> Consumo</button>
        <button onClick={onTraslado} className={accion}><ArrowRightLeft className="h-4 w-4 text-[#0B7C77]" /> Trasladar</button>
        {definido && <button onClick={onAjuste} className={accion}><Timer className="h-4 w-4 text-[#0B7C77]" /> Tiempo</button>}
      </div>

      <button onClick={onCobrar} className="w-full h-11 rounded-full bg-[#0B7C77] text-white text-[14px] font-bold active:brightness-90">
        Finalizar y cobrar {q(alquiler + totalConsumo)}
      </button>
    </section>
  );
}
