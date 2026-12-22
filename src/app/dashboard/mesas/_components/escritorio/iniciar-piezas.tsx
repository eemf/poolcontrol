'use client';

import { useEffect, useState } from 'react';
import { addMinutes, format } from 'date-fns';
import { Dices, Gamepad2, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { Tarifa } from '@/lib/tipos';
import { calcularCosto } from '@/lib/firebase/servicios/mesas';
import { q, type M } from './comun';
import { precioTarifa } from './cuenta-panel';

export const DURACIONES = [30, 60, 90, 120, 150, 180, 210, 240];
export const etiqueta = (min: number) => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60}` : `${min / 60} h`);
const BLANCO = { color: '#ffffff' };

/** Estado y cálculos compartidos por los cuatro diseños del modal de inicio. */
export function useInicio(m: M) {
  const [enviando, setEnviando] = useState(false);
  useEffect(() => { if (!m.isStartModalOpen) setEnviando(false); }, [m.isStartModalOpen]);
  const mesa = m.selectedTable;
  const consola = mesa?.tipoDeMesa === 'Consola';
  const tarifa = mesa ? (m.obtenerTarifaMesa(mesa.tarifaId) as Tarifa | undefined) : undefined;
  const costoDe = (min: number) => (tarifa ? calcularCosto(min * 60, tarifa, consola ? m.numControles : 0) : 0);
  const finDe = (min: number) => format(addMinutes(new Date(), min), 'h:mm a');
  const definido = m.modoJuego === 'definido';
  const iniciar = async () => {
    if (enviando) return;
    setEnviando(true);
    try { await m.handleStartTime(); } finally { setEnviando(false); }
  };
  return {
    m, mesa, consola, tarifa, definido, enviando, iniciar, costoDe, finDe,
    costo: definido ? costoDe(m.selectedInterval) : 0, fin: finDe(m.selectedInterval),
    nombre: mesa ? `${consola ? 'Consola' : 'Mesa'} ${mesa.numeroMesa}` : '',
    detalle: `${tarifa?.nombre ?? 'Sin tarifa'} · ${precioTarifa(tarifa)}`,
    abierto: m.isStartModalOpen, cambiar: (o: boolean) => !enviando && m.setIsStartModalOpen(o),
  };
}
export type Inicio = ReturnType<typeof useInicio>;

export function IconoEstacion({ i, tam = 'md' }: { i: Inicio; tam?: 'md' | 'lg' }) {
  const I = i.consola ? Gamepad2 : Dices;
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-full', tam === 'lg' ? 'h-14 w-14' : 'h-11 w-11', i.consola ? 'bg-violet-500/15' : 'bg-emerald-500/15')}>
      <I className={cn(tam === 'lg' ? 'h-6 w-6' : 'h-5 w-5', i.consola ? 'text-violet-400' : 'text-emerald-400')} />
    </span>
  );
}

/** Fila de opciones en píldora, sin caja alrededor. */
export function Fichas<T extends number>({ opciones, valor, onChange, texto, columnas }: { opciones: T[]; valor: T; onChange: (v: T) => void; texto: (v: T) => string; columnas: number }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
      {opciones.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={valor === o} style={valor === o ? BLANCO : undefined}
          className={cn('h-9 rounded-full text-[13px] font-semibold transition-colors', valor === o ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>{texto(o)}</button>
      ))}
    </div>
  );
}

export const Titulo = ({ children }: { children: string }) => <p className="mb-2 text-[13px] font-medium text-slate-400">{children}</p>;

export function Modo({ i }: { i: Inicio }) {
  return (
    <div role="tablist" aria-label="Modo de juego" className="grid grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
      {(['libre', 'definido'] as const).map((x) => (
        <button key={x} role="tab" type="button" aria-selected={i.m.modoJuego === x} onClick={() => i.m.setModoJuego(x)} style={i.m.modoJuego === x ? BLANCO : undefined}
          className={cn('h-9 rounded-full text-[13.5px] font-semibold transition-colors', i.m.modoJuego === x ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{x === 'libre' ? 'Tiempo libre' : 'Tiempo definido'}</button>
      ))}
    </div>
  );
}

export function CobrarAhora({ i }: { i: Inicio }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span className="leading-tight">
        <span className="block text-[14px] font-medium text-slate-200">Cobrar ahora</span>
        <span className="block text-[12.5px] text-slate-500">El cliente paga el tiempo por adelantado.</span>
      </span>
      <Switch checked={i.m.pagadoDeContado} onCheckedChange={i.m.setPagadoDeContado} />
    </label>
  );
}

/** Controles para consolas o guantes para mesas. */
export function Extras({ i }: { i: Inicio }) {
  return i.consola
    ? <div><Titulo>Controles</Titulo><Fichas columnas={4} opciones={[1, 2, 3, 4]} valor={i.m.numControles} onChange={i.m.setNumControles} texto={String} /></div>
    : <div><Titulo>Guantes entregados</Titulo><Fichas columnas={5} opciones={[0, 1, 2, 3, 4]} valor={i.m.numGuantes} onChange={i.m.setNumGuantes} texto={(n) => (n ? String(n) : 'Ninguno')} /></div>;
}

export const textoIniciar = (i: Inicio) =>
  i.enviando ? 'Iniciando…' : i.definido ? `Iniciar ${etiqueta(i.m.selectedInterval)}${i.m.pagadoDeContado ? ` · cobrar ${q(i.costo)}` : ''}` : 'Iniciar tiempo libre';

export function Botones({ i, className }: { i: Inicio; className?: string }) {
  return (
    <div className={cn('flex gap-2', className)}>
      <button type="button" disabled={i.enviando} onClick={() => i.cambiar(false)} className="h-11 rounded-full px-5 text-[14px] font-semibold text-slate-300 hover:bg-[#313131] disabled:opacity-50">Cancelar</button>
      <button type="button" disabled={i.enviando} onClick={i.iniciar} style={BLANCO}
        className="h-11 flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-70">
        {i.enviando && <Loader2 className="h-4 w-4 animate-spin" />}{textoIniciar(i)}
      </button>
    </div>
  );
}
