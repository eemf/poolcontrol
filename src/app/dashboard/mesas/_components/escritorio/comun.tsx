'use client';

import { useEffect, useState } from 'react';
import { ArrowRightLeft, MoreHorizontal, ShoppingBag, Timer } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { Mesa } from '@/lib/tipos';
import type { UseMesasReturn } from '../../_hooks/use-mesas';
import { useResumenSala } from '../income-summary';

export type M = UseMesasReturn;
export const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Todo lo que un estilo necesita saber de una estación, calculado igual que en la tarjeta actual. */
export function datos(mesa: Mesa, m: M, ahora: number) {
  const ocupada = mesa.estado === 'ocupado';
  const consola = mesa.tipoDeMesa === 'Consola';
  const alquiler = ocupada ? Number(m.calcularCostoAlquilerReal(mesa)) || 0 : 0;
  const consumo = (mesa.consumos || []).reduce((a: number, x: { total: number }) => a + (x.total || 0), 0);
  const agotado = ocupada && mesa.modoJuego === 'definido' && !!mesa.horaInicio && !!mesa.tiempoDefinido &&
    ahora + (m.serverOffset || 0) > toDate(mesa.horaInicio).getTime() + mesa.tiempoDefinido * 1000;
  return {
    ocupada, consola, alquiler, consumo, agotado, total: alquiler + consumo,
    nombre: `${consola ? 'Consola' : 'Mesa'} ${mesa.numeroMesa}`,
    tarifa: m.obtenerTarifaMesa(mesa.tarifaId)?.nombre || 'Sin tarifa',
    modo: !ocupada ? 'Libre' : agotado ? 'Tiempo agotado' : mesa.modoJuego === 'definido' ? 'Tiempo definido' : 'Tiempo libre',
    consumos: (mesa.consumos || []) as { id: string; cantidad: number; nombreProducto: string; total: number }[],
  };
}

/** Reloj que se refresca solo para recalcular el alquiler y el aviso de tiempo agotado. */
export function useAhora(cada = 5000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setAhora(Date.now()), cada); return () => clearInterval(id); }, [cada]);
  return ahora;
}

/** Color del estado: verde libre, azul tiempo libre, ámbar tiempo definido, rojo agotado. */
export const tono = (d: ReturnType<typeof datos>) =>
  !d.ocupada ? 'emerald' : d.agotado ? 'rose' : d.modo === 'Tiempo definido' ? 'amber' : 'sky';
export const PUNTO = { emerald: 'bg-emerald-400', sky: 'bg-sky-400', amber: 'bg-amber-400', rose: 'bg-rose-500' } as const;
export const TEXTO = { emerald: 'text-emerald-400', sky: 'text-sky-400', amber: 'text-amber-400', rose: 'text-rose-400' } as const;

/** Franja superior con las cifras de la sala en vivo. */
export function ResumenSala({ m, ahora }: { m: M; ahora: number }) {
  const { totalGeneral } = useResumenSala(m.generalesRef, m.sucursalId);
  const lista = m.mesasData ?? [];
  const enJuego = lista.filter((x) => x.estado === 'ocupado');
  const porCobrar = enJuego.reduce((a, x) => a + datos(x, m, ahora).total, 0);
  const agotadas = enJuego.filter((x) => datos(x, m, ahora).agotado).length;
  const cifras = [
    { t: 'En juego', v: `${enJuego.length} de ${lista.length}` },
    { t: 'Por cobrar ahora', v: q(porCobrar) },
    { t: 'Cobrado en el turno', v: q(totalGeneral) },
    { t: 'Tiempo agotado', v: String(agotadas), alerta: agotadas > 0 },
  ];
  return (
    <div className="grid grid-cols-4 divide-x divide-[#2e2e2e] rounded-2xl border border-[#2e2e2e] bg-[#1e1e1e]">
      {cifras.map((c) => (
        <div key={c.t} className="px-5 py-3.5">
          <p className="text-[12.5px] text-slate-400">{c.t}</p>
          <p className={`mt-0.5 text-[20px] font-bold tabular-nums tracking-[-0.02em] ${c.alerta ? 'text-rose-400' : 'text-slate-50'}`}>{c.v}</p>
        </div>
      ))}
    </div>
  );
}

/** Menú «más» con las acciones secundarias de una estación ocupada. */
export function MasAcciones({ mesa, m }: { mesa: Mesa; m: M }) {
  const [abierto, setAbierto] = useState(false);
  const ir = (fn: () => void) => () => { setAbierto(false); fn(); };
  const op = 'flex w-full items-center gap-2 h-9 px-3 rounded-full text-[13px] font-semibold text-slate-200 hover:bg-[#252526]';
  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Más acciones" className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-full border border-[#2e2e2e] bg-[#252526] text-slate-300 hover:bg-[#313131]">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-52 p-1.5 rounded-2xl bg-[#1e1e1e] border-[#2e2e2e]">
        <button type="button" className={op} onClick={ir(() => m.handleOpenConsumo(mesa))}><ShoppingBag className="h-4 w-4 text-sky-400" />Añadir consumo</button>
        <button type="button" className={op} onClick={ir(() => m.handleOpenTraslado(mesa))}><ArrowRightLeft className="h-4 w-4 text-amber-400" />Trasladar estación</button>
        {mesa.modoJuego === 'definido' && <button type="button" className={op} onClick={ir(() => m.handleOpenAjusteTiempo(mesa))}><Timer className="h-4 w-4 text-emerald-400" />Ajustar tiempo</button>}
      </PopoverContent>
    </Popover>
  );
}

/** Botón principal: «Iniciar» si está libre, «Cobrar» si está en juego. */
export function BotonPrincipal({ mesa, m, ocupada, ancho }: { mesa: Mesa; m: M; ocupada: boolean; ancho?: boolean }) {
  return (
    <button type="button" onClick={() => m.handleOpenModal(mesa, ocupada ? 'cobrar' : 'iniciar')}
      className={`h-8 px-4 rounded-full text-[13px] font-semibold text-white transition-colors ${ancho ? 'w-full h-9' : ''} ${ocupada ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-600 hover:bg-sky-500'}`}>
      {ocupada ? 'Cobrar' : 'Iniciar'}
    </button>
  );
}

/** Segundos usados, comprados (solo tiempo definido) y restantes de una estación en juego. */
export function tiempos(mesa: Mesa, m: M, ahora: number) {
  const inicio = mesa.horaInicio ? toDate(mesa.horaInicio).getTime() : 0;
  const usado = inicio > 0 ? Math.max(0, (ahora + (m.serverOffset || 0) - inicio) / 1000) : 0;
  const total = mesa.modoJuego === 'definido' ? mesa.tiempoDefinido || 0 : 0;
  return { inicio, usado, total, restante: total ? Math.max(0, total - usado) : 0 };
}

/** 47 min · 1 h 05 min */
export const duracion = (seg: number) => {
  const min = Math.floor(seg / 60);
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
};
