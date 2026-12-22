'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowRightLeft, Check, Dices, Gamepad2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Mesa, Tarifa } from '@/lib/tipos';
import MesaTemporizador from '../temporizador';
import { BLANCO, Ilustracion, Principal, qq, Secundario } from './cobro-piezas';
import { precioTarifa } from './cuenta-panel';

const nombre = (m: Mesa) => `${m.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} ${m.numeroMesa}`;
const Icono = ({ m, activo, className }: { m: Mesa; activo?: boolean; className?: string }) => {
  const I = m.tipoDeMesa === 'Consola' ? Gamepad2 : Dices;
  return <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', activo ? 'bg-sky-600' : 'bg-sky-500/10 text-sky-400', className)} style={activo ? BLANCO : undefined}><I className="h-5 w-5" /></span>;
};

/** Traslado en el estilo «Dividido»: a la izquierda el recorrido y lo que se lleva; a la derecha las estaciones libres. */
export function TrasladoDividido({ isOpen, onOpenChange, mesaParaTraslado: mesa, mesaDestinoId, setMesaDestinoId, mesasDisponibles: libres, onConfirm, processingTraslado: procesando, tarifas, serverOffset }: {
  isOpen: boolean; onOpenChange: (o: boolean) => void; mesaParaTraslado: Mesa | null; mesaDestinoId: string; setMesaDestinoId: (id: string) => void;
  mesasDisponibles: Mesa[]; onConfirm: () => void | Promise<void>; processingTraslado: boolean; tarifas?: Tarifa[]; serverOffset?: number;
}) {
  const tipos = useMemo<string[]>(() => [...new Set(libres.map((m) => (m.tipoDeMesa === 'Consola' ? 'Consolas' : 'Mesas')))], [libres]);
  const [tipo, setTipo] = useState('');
  const tipoActivo = tipos.includes(tipo) ? tipo : mesa?.tipoDeMesa === 'Consola' && tipos.includes('Consolas') ? 'Consolas' : tipos[0];
  const visibles = libres.filter((m) => (m.tipoDeMesa === 'Consola' ? 'Consolas' : 'Mesas') === tipoActivo);
  const tarifa = (m?: Mesa | null) => tarifas?.find((t) => t.id === m?.tarifaId);
  const destino = libres.find((m) => m.id === mesaDestinoId);
  const otraTarifa = !!destino && !!mesa && destino.tarifaId !== mesa.tarifaId;
  const consumos = (mesa?.consumos ?? []) as { total?: number }[];
  const totalConsumo = consumos.reduce((s, c) => s + (Number(c.total) || 0), 0);
  const definido = mesa?.modoJuego === 'definido';
  const lleva = mesa ? [
    ['Tiempo', definido ? 'Definido y ajustes' : 'Libre, sigue corriendo'],
    ['Consumo', consumos.length ? `${consumos.length} · ${qq(totalConsumo)}` : 'Sin consumos'],
    mesa.nombreCliente ? ['Cliente', mesa.nombreCliente] : null,
    mesa.numControles ? ['Controles', String(mesa.numControles)] : null,
    mesa.numGuantes ? ['Guantes', String(mesa.numGuantes)] : null,
  ].filter(Boolean) as string[][] : [];

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (procesando) return; if (!o) setMesaDestinoId(''); onOpenChange(o); }}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[780px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="grid grid-cols-[280px_minmax(0,1fr)]">
          <aside className="flex h-[440px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><ArrowRightLeft className="h-[22px] w-[22px] text-sky-400" />Trasladar</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">La sesión pasa completa a otra estación</DialogDescription>
            </div>
            {mesa && (
              <div className="text-[14px]">
                <div className="flex items-center gap-3">
                  <Icono m={mesa} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-[12px] text-slate-500">Sale de</p>
                    <p className="truncate font-bold text-slate-50">{nombre(mesa)}</p>
                    <p className="truncate text-[12px] text-slate-400">{tarifa(mesa)?.nombre || mesa.tipoDeMesa}</p>
                  </div>
                  <div className="text-right leading-tight">
                    <p className="text-[12px] text-slate-500">{definido ? 'Restante' : 'Jugado'}</p>
                    <p className="font-bold tabular-nums text-slate-100"><MesaTemporizador horaInicio={mesa.horaInicio} horaFin={mesa.horaFin} modoJuego={mesa.modoJuego ?? undefined} estado={mesa.estado} tiempoDefinido={mesa.tiempoDefinido} serverOffset={serverOffset ?? 0} /></p>
                  </div>
                </div>
                <div className="ml-5 flex h-8 items-center border-l-2 border-dashed border-[#2e2e2e] pl-5"><ArrowDown className="-ml-[33px] h-5 w-5 rounded-full bg-[#252526] text-sky-400" /></div>
                <div className="flex items-center gap-3">
                  {destino ? <Icono m={destino} activo /> : <span className="h-10 w-10 shrink-0 rounded-full border-2 border-dashed border-[#2e2e2e]" />}
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-[12px] text-slate-500">Pasa a</p>
                    <p className={cn('truncate font-bold', destino ? 'text-slate-50' : 'text-slate-500')}>{destino ? nombre(destino) : 'Sin elegir'}</p>
                    {destino && <p className="truncate text-[12px] text-slate-400">{tarifa(destino)?.nombre || destino.tipoDeMesa}</p>}
                  </div>
                </div>
              </div>
            )}
            <div className="mt-auto border-t border-dashed border-[#2e2e2e] pt-3 text-[13px]">
              <p className="pb-1 text-slate-500">Se lleva</p>
              {lleva.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-0.5"><span className="text-slate-500">{k}</span><span className="truncate text-slate-200">{v}</span></div>)}
            </div>
          </aside>

          <div className="flex h-[440px] flex-col gap-4 p-6">
            <div>
              <p className="mb-2 pr-8 text-[13px] font-medium text-slate-400">Estaciones libres</p>
              {tipos.length > 1 && (
                <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
                  {tipos.map((t) => (
                    <button key={t} role="tab" type="button" aria-selected={tipoActivo === t} onClick={() => setTipo(t)} style={tipoActivo === t ? BLANCO : undefined}
                      className={cn('h-9 rounded-full text-[13px] font-semibold transition-colors', tipoActivo === t ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{t}</button>
                  ))}
                </div>
              )}
            </div>
            {libres.length === 0 ? (
              <Ilustracion icono={<ArrowRightLeft className="h-9 w-9" />} titulo="No hay estaciones libres" texto="Cuando se libere una mesa o consola podrás trasladar la sesión." />
            ) : (
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                {visibles.map((m) => {
                  const activo = m.id === mesaDestinoId;
                  const distinta = !!mesa && m.tarifaId !== mesa.tarifaId;
                  return (
                    <button key={m.id} type="button" aria-pressed={activo} onClick={() => setMesaDestinoId(m.id)}
                      className={cn('flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors', activo ? 'bg-sky-500/10' : 'bg-[#252526] hover:bg-[#313131]')}>
                      <Icono m={m} activo={activo} />
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[14px] font-semibold text-slate-100">{nombre(m)}</span>
                        <span className="block truncate text-[12px] text-slate-400">{tarifa(m)?.nombre || 'Sin tarifa'}{distinta && <span className="font-semibold text-amber-400"> · Otra tarifa</span>}</span>
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-slate-200">{precioTarifa(tarifa(m))}</span>
                      <span className={cn('grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full', activo ? 'bg-sky-600' : 'ring-[1.5px] ring-inset ring-slate-500/60')} style={activo ? BLANCO : undefined}>{activo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {otraTarifa && (
              <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] leading-snug text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{nombre(destino!)} cobra con «{tarifa(destino)?.nombre || 'sin tarifa'}»; el alquiler se calculará con esa tarifa.
              </p>
            )}
            <div className="flex gap-2">
              <Secundario onClick={() => onOpenChange(false)} disabled={procesando}>Cancelar</Secundario>
              <Principal onClick={onConfirm} disabled={!destino || procesando} cargando={procesando} className="flex-1">
                {!procesando && <ArrowRightLeft className="h-4 w-4" />}{destino ? `Trasladar a ${nombre(destino)}` : 'Elige una estación libre'}
              </Principal>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
