'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowRightLeft, Check, IconoMesa, Gamepad2 } from '@/components/movil/iconos';
import type { Mesa, Tarifa } from '@/lib/tipos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { Segmentado } from '@/components/movil/kit-movil';
import MesaTemporizador from './temporizador';

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const nombre = (m: Mesa) => `${m.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} ${m.numeroMesa}`;
const Icono = (m: Mesa) => (m.tipoDeMesa === 'Consola' ? Gamepad2 : IconoMesa);

/**
 * Traslado en el teléfono: arriba el recorrido (de dónde sale, qué se lleva y a dónde va), debajo las estaciones
 * libres agrupadas por tipo con su tarifa. Si la elegida cobra con otra tarifa se avisa antes de trasladar.
 */
export function TrasladoMovil({ isOpen, onOpenChange, mesa, destinoId, setDestinoId, libres, tarifas, onConfirm, procesando, serverOffset }: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  mesa: Mesa | null;
  destinoId: string;
  setDestinoId: (id: string) => void;
  libres: Mesa[];
  tarifas?: Tarifa[];
  onConfirm: () => void | Promise<void>;
  procesando: boolean;
  serverOffset?: number;
}) {
  const tipos = useMemo<string[]>(() => [...new Set(libres.map((m) => (m.tipoDeMesa === 'Consola' ? 'Consolas' : 'Mesas')))], [libres]);
  const [tipo, setTipo] = useState<string>('');
  const tipoActivo = tipos.includes(tipo) ? tipo : (mesa?.tipoDeMesa === 'Consola' && tipos.includes('Consolas') ? 'Consolas' : tipos[0]);
  const visibles = libres.filter((m) => (m.tipoDeMesa === 'Consola' ? 'Consolas' : 'Mesas') === tipoActivo);

  const tarifa = (m?: Mesa | null) => tarifas?.find((t) => t.id === m?.tarifaId);
  const destino = libres.find((m) => m.id === destinoId);
  const otraTarifa = !!destino && !!mesa && destino.tarifaId !== mesa.tarifaId;
  const consumos = mesa?.consumos ?? [];
  const totalConsumo = consumos.reduce((s: number, c: any) => s + (Number(c.total) || 0), 0);
  const definido = mesa?.modoJuego === 'definido';

  return (
    <HojaMovil
      open={isOpen}
      onOpenChange={(o) => { if (!o) setDestinoId(''); onOpenChange(o); }}
      bloqueada={procesando}
      icono={ArrowRightLeft}
      titulo={`Trasladar ${mesa ? nombre(mesa) : ''}`}
      sub="Elija a qué estación pasa la sesión"
      accion={{ texto: destino ? `Trasladar a ${nombre(destino)}` : 'Elija una estación libre', onClick: onConfirm, cargando: procesando, deshabilitada: !destino }}
    >
      {mesa && (
        <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <Circulo mesa={mesa} />
            <span className="flex-1 min-w-0 leading-tight">
              <span className="block text-[12px] text-[#5A6B85]">Sale de</span>
              <span className="block text-[15px] font-bold truncate">{nombre(mesa)}</span>
              <span className="block text-[12px] text-[#5A6B85] truncate">{tarifa(mesa)?.nombre || mesa.tipoDeMesa}</span>
            </span>
            <span className="text-right leading-tight">
              <span className="block text-[12px] text-[#5A6B85]">{definido ? 'Restante' : 'Jugado'}</span>
              <span className="block text-[15px] font-bold tabular-nums">
                <MesaTemporizador horaInicio={mesa.horaInicio} horaFin={mesa.horaFin} modoJuego={mesa.modoJuego ?? undefined} estado={mesa.estado} tiempoDefinido={mesa.tiempoDefinido} serverOffset={serverOffset ?? 0} />
              </span>
            </span>
          </div>

          <div className="relative h-px bg-[#EEF1F6] mx-4">
            <span className="absolute left-[6px] -top-3.5 h-7 w-7 rounded-full bg-[#0B7C77] text-white flex items-center justify-center ring-4 ring-white">
              <ArrowDown className="h-4 w-4" strokeWidth={2.5} />
            </span>
          </div>

          <div className="flex items-center gap-3 px-4 py-3">
            {destino ? <Circulo mesa={destino} activo /> : <span className="h-10 w-10 shrink-0 rounded-full border-[1.5px] border-dashed border-[#B7C1D1]" />}
            <span className="flex-1 min-w-0 leading-tight">
              <span className="block text-[12px] text-[#5A6B85]">Pasa a</span>
              <span className={cn('block text-[15px] font-bold truncate', !destino && 'text-[#8A97AB] font-semibold')}>{destino ? nombre(destino) : 'Sin elegir'}</span>
              {destino && <span className="block text-[12px] text-[#5A6B85] truncate">{tarifa(destino)?.nombre || destino.tipoDeMesa}</span>}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 px-4 py-2.5 bg-[#F4F7FB] text-[12px] text-[#5A6B85]">
            <span>Se lleva:</span>
            <span className="font-semibold text-[#14284B]">{definido ? 'tiempo definido y ajustes' : 'tiempo corrido'}</span>
            <span>·</span>
            <span className="font-semibold text-[#14284B]">{consumos.length ? `${consumos.length} ${consumos.length === 1 ? 'consumo' : 'consumos'} (${q(totalConsumo)})` : 'sin consumos'}</span>
            {mesa.nombreCliente && <><span>·</span><span className="font-semibold text-[#14284B] truncate">{mesa.nombreCliente}</span></>}
          </div>
        </div>
      )}

      {otraTarifa && (
        <p className="flex items-start gap-2 rounded-[16px] bg-[#FDF0D8] px-4 py-3 text-[13px] leading-snug text-[#8A5300]">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{nombre(destino!)} cobra con la tarifa «{tarifa(destino)?.nombre || 'sin tarifa'}». El alquiler se calculará con esa tarifa.</span>
        </p>
      )}

      <section className="space-y-2">
        <h3 className="text-[13px] font-semibold text-[#5A6B85] px-1">Estaciones libres</h3>
        {tipos.length > 1 && <Segmentado opciones={tipos} valor={tipoActivo} onChange={setTipo} />}
        {libres.length === 0 ? (
          <p className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] px-4 py-6 text-center text-[14px] text-[#5A6B85]">No hay estaciones libres en este momento.</p>
        ) : (
          <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6] overflow-hidden">
            {visibles.map((m) => {
              const activo = m.id === destinoId;
              const distinta = !!mesa && m.tarifaId !== mesa.tarifaId;
              return (
                <button key={m.id} type="button" aria-pressed={activo} onClick={() => setDestinoId(m.id)} className={cn('w-full flex items-center gap-3 px-4 py-3 text-left active:bg-[#F4F7FB]', activo && 'bg-[#F2FAF9]')}>
                  <Circulo mesa={m} activo={activo} />
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{nombre(m)}</span>
                    <span className="block text-[12.5px] text-[#5A6B85] truncate">
                      {tarifa(m)?.nombre || 'Sin tarifa'}{distinta && <span className="text-[#B26A00] font-semibold"> · otra tarifa</span>}
                    </span>
                  </span>
                  <span className={cn('h-[22px] w-[22px] shrink-0 rounded-full flex items-center justify-center', activo ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C5CFDD]')}>
                    {activo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </HojaMovil>
  );
}

function Circulo({ mesa, activo }: { mesa: Mesa; activo?: boolean }) {
  const I = Icono(mesa);
  return (
    <span className={cn('h-10 w-10 shrink-0 rounded-full flex items-center justify-center', activo ? 'bg-[#0B7C77] text-white' : 'bg-[#E1F3F2] text-[#0B7C77]')}>
      <I className="h-5 w-5" strokeWidth={1.9} />
    </span>
  );
}
