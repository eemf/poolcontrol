'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ArrowRightLeft, ChevronDown, Dices, Gamepad2, Play, ShoppingBag, Timer, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Mesa } from '@/lib/tipos';
import { toDate } from '@/lib/firebase/servicios/utils';
import MesaTemporizador from '../temporizador';
import { datos, duracion, PUNTO, q, TEXTO, tiempos, tono, type M } from './comun';

const TRAZO = { emerald: 'text-emerald-500', sky: 'text-sky-500', amber: 'text-amber-500', rose: 'text-rose-500' } as const;
type Consumo = { id: string; cantidad: number; nombreProducto: string; total: number; fechaAgregado?: unknown };

/** El reloj circular: en tiempo definido se vacía según lo que queda; en tiempo libre da una vuelta por cada hora jugada. */
export function Anillo({ mesa, m, ahora, tam = 152, grosor = 10 }: { mesa: Mesa; m: M; ahora: number; tam?: number; grosor?: number }) {
  const d = datos(mesa, m, ahora);
  const t = tono(d);
  const tm = tiempos(mesa, m, ahora);
  const r = tam / 2 - grosor / 2 - 4;
  const c = 2 * Math.PI * r;
  const lleno = !d.ocupada ? 0 : tm.total ? tm.restante / tm.total : (tm.usado % 3600) / 3600;
  const pie = tm.total ? (d.agotado ? 'Tiempo agotado' : `Quedan ${duracion(tm.restante)}`) : `Hora ${Math.floor(tm.usado / 3600) + 1} de juego`;
  const chico = tam < 120;
  return (
    <div className="relative shrink-0" style={{ width: tam, height: tam }}>
      <svg viewBox={`0 0 ${tam} ${tam}`} className="h-full w-full -rotate-90">
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="#94a3b8" strokeOpacity={0.2} strokeWidth={grosor} strokeDasharray={d.ocupada ? undefined : '2 6'} />
        {d.ocupada && <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="currentColor" strokeWidth={grosor} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.01, lleno))} className={cn(TRAZO[t], 'transition-[stroke-dashoffset] duration-1000')} />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {d.ocupada ? (
          <>
            <span className={cn('font-bold tabular-nums tracking-[-0.02em]', chico ? 'text-[13px]' : tam > 180 ? 'text-[30px]' : 'text-[22px]', d.agotado ? 'text-rose-400' : 'text-slate-50')}>
              <MesaTemporizador horaInicio={mesa.horaInicio} horaFin={mesa.horaFin} modoJuego={mesa.modoJuego ?? undefined} estado={mesa.estado} tiempoDefinido={mesa.tiempoDefinido} serverOffset={m.serverOffset || 0} />
            </span>
            {!chico && <span className={cn('mt-0.5 max-w-[70%] text-[11.5px] leading-tight', d.agotado ? 'text-rose-400 font-semibold' : 'text-slate-400')}>{pie}</span>}
          </>
        ) : chico ? (tam >= 56 ? <span className="text-[11.5px] font-semibold text-emerald-400">Libre</span> : null) : (
          <button type="button" onClick={() => m.handleOpenModal(mesa, 'iniciar')} aria-label={`Iniciar ${d.nombre}`}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-600 text-white hover:bg-sky-500 transition-colors"><Play className="h-6 w-6 translate-x-0.5" /></button>
        )}
      </div>
    </div>
  );
}

/** Nombre, estado, tipo · tarifa y controles de consola, como en la tarjeta original. */
export function Cabecera({ mesa, m, ahora, grande }: { mesa: Mesa; m: M; ahora: number; grande?: boolean }) {
  const d = datos(mesa, m, ahora);
  const t = tono(d);
  const Icono = d.consola ? Gamepad2 : Dices;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Icono className={cn('shrink-0', grande ? 'h-6 w-6' : 'h-5 w-5', TEXTO[t])} />
        <div className="min-w-0">
          <p className={cn('font-bold leading-tight text-slate-50', grande ? 'text-[20px]' : 'text-[15px]')}>{d.nombre}</p>
          <p className="text-[12px] text-slate-400 truncate">{d.tarifa === mesa.tipoDeMesa ? d.tarifa : `${mesa.tipoDeMesa} · ${d.tarifa}`}{d.consola && d.ocupada && mesa.numControles ? ` · ${mesa.numControles} controles` : ''}{!d.consola && d.ocupada && mesa.numGuantes ? ` · ${mesa.numGuantes} ${mesa.numGuantes === 1 ? 'guante' : 'guantes'}` : ''}</p>
        </div>
      </div>
      <span className={cn('inline-flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap', TEXTO[t])}>
        <span className={cn('h-2 w-2 rounded-full', PUNTO[t], d.agotado && 'animate-pulse')} />{d.ocupada ? d.modo : 'Disponible'}
      </span>
    </div>
  );
}

/** Tiempo definido: lo comprado y los ajustes, cada uno con «pagado» o «pendiente». */
export function Tramos({ mesa }: { mesa: Mesa }) {
  if (mesa.modoJuego !== 'definido' || !mesa.tiempoDefinido) return null;
  const ajustes = (mesa.ajustesDeTiempo || []) as { minutosAgregados: number; pagado?: boolean }[];
  const pag = ajustes.filter((a) => a.pagado).reduce((s, a) => s + a.minutosAgregados, 0);
  const pen = ajustes.filter((a) => !a.pagado).reduce((s, a) => s + a.minutosAgregados, 0);
  const tramos = [
    { t: `Comprado ${duracion(mesa.tiempoDefinido - (pag + pen) * 60)}`, ok: !!mesa.alquilerPagado },
    ...(pag ? [{ t: `Ajuste +${pag} min`, ok: true }] : []),
    ...(pen ? [{ t: `Ajuste +${pen} min`, ok: false }] : []),
  ];
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
      {tramos.map((x) => <span key={x.t} className="text-slate-400">{x.t} · <b className={x.ok ? 'text-emerald-400' : 'text-amber-400'}>{x.ok ? 'pagado' : 'pendiente'}</b></span>)}
    </div>
  );
}

/** Lista de consumos con hora y botón para quitar cada uno. */
export function ListaConsumos({ mesa, m, max = 'max-h-40' }: { mesa: Mesa; m: M; max?: string }) {
  const consumos = (mesa.consumos || []) as Consumo[];
  if (!consumos.length) return <p className="py-1 text-[12.5px] text-slate-500">Sin consumos todavía.</p>;
  return (
    <ul className={cn('overflow-y-auto space-y-0.5', max)}>
      {consumos.map((c, i) => (
        <li key={c.id || i} className="flex items-center gap-2 py-1 text-[12.5px]">
          <span className="min-w-0 flex-1 truncate text-slate-200">{c.cantidad}× {c.nombreProducto}</span>
          {c.fechaAgregado ? <span className="text-slate-500 tabular-nums">{format(toDate(c.fechaAgregado), 'h:mm a')}</span> : null}
          <span className="w-16 text-right tabular-nums text-slate-200">{q(c.total)}</span>
          <button type="button" aria-label={`Quitar ${c.nombreProducto}`} onClick={() => m.handleOpenEliminarConsumo(mesa.id, c.id)}
            className="h-6 w-6 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"><Trash2 className="h-3 w-3" /></button>
        </li>
      ))}
    </ul>
  );
}

/** Alquiler, consumo (se abre para ver los productos) y total a pagar. */
export function Cuenta({ mesa, m, ahora, abierta = false }: { mesa: Mesa; m: M; ahora: number; abierta?: boolean }) {
  const d = datos(mesa, m, ahora);
  const [ver, setVer] = useState(abierta);
  return (
    <dl className="divide-y divide-[#2e2e2e] border-y border-[#2e2e2e] text-[13px]">
      <div className="flex justify-between py-2"><dt className="text-slate-400">Alquiler</dt><dd className="tabular-nums text-slate-200">{q(d.alquiler)}</dd></div>
      <div className="py-2">
        <button type="button" disabled={!d.consumos.length} onClick={() => setVer((v) => !v)} className="flex w-full items-center justify-between disabled:cursor-default">
          <dt className="flex items-center gap-1.5 text-slate-400">Consumo
            {d.consumos.length > 0 && <><span className="text-sky-400">· {d.consumos.length}</span><ChevronDown className={cn('h-3.5 w-3.5 transition-transform', ver && 'rotate-180')} /></>}
          </dt>
          <dd className="tabular-nums text-slate-200">{q(d.consumo)}</dd>
        </button>
        {ver && <div className="mt-1.5"><ListaConsumos mesa={mesa} m={m} /></div>}
      </div>
      <div className="flex items-baseline justify-between py-2.5"><dt className="font-semibold text-slate-200">Total a pagar</dt><dd className="text-[20px] font-bold tabular-nums tracking-[-0.02em] text-slate-50">{q(d.total)}</dd></div>
    </dl>
  );
}

const SEC = 'h-9 flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#2e2e2e] bg-[#252526] text-[12.5px] font-semibold text-slate-200 hover:bg-[#313131] transition-colors';

/** Todas las acciones a la vista: consumo, trasladar, ajustar (tiempo definido) y finalizar y cobrar; o iniciar si está libre. */
export function Acciones({ mesa, m, ocupada, compactas }: { mesa: Mesa; m: M; ocupada: boolean; compactas?: boolean }) {
  if (!ocupada) {
    return <button type="button" onClick={() => m.handleOpenModal(mesa, 'iniciar')} className="h-10 w-full rounded-full bg-sky-600 text-[14px] font-semibold text-white hover:bg-sky-500 transition-colors">Iniciar tiempo</button>;
  }
  const cobrar = <button type="button" onClick={() => m.handleOpenModal(mesa, 'cobrar')} className={cn('h-10 rounded-full bg-rose-600 text-[14px] font-semibold text-white hover:bg-rose-500 transition-colors', compactas ? 'flex-[1.6] h-9' : 'w-full')}>Finalizar y cobrar</button>;
  const sec = (
    <>
      <button type="button" className={SEC} onClick={() => m.handleOpenConsumo(mesa)} aria-label="Añadir consumo" title="Añadir consumo"><ShoppingBag className="h-4 w-4 text-sky-400" />{!compactas && 'Consumo'}</button>
      <button type="button" className={SEC} onClick={() => m.handleOpenTraslado(mesa)} aria-label="Trasladar estación" title="Trasladar estación"><ArrowRightLeft className="h-4 w-4 text-amber-400" />{!compactas && 'Trasladar'}</button>
      {mesa.modoJuego === 'definido' && <button type="button" className={SEC} onClick={() => m.handleOpenAjusteTiempo(mesa)} aria-label="Ajustar tiempo" title="Ajustar tiempo"><Timer className="h-4 w-4 text-emerald-400" />{!compactas && 'Ajustar'}</button>}
    </>
  );
  return compactas ? <div className="flex gap-2">{sec}{cobrar}</div> : <div className="space-y-2"><div className="flex gap-2">{sec}</div>{cobrar}</div>;
}

/** Fila superior: conteo de la sala (los accesos van junto al título). */
export function BarraSala({ m, ahora }: { m: M; ahora: number }) {
  const lista = m.mesasData ?? [];
  const enJuego = lista.filter((x) => x.estado === 'ocupado');
  const porCobrar = enJuego.reduce((s, x) => s + datos(x, m, ahora).total, 0);
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-[14px] text-slate-400"><b className="text-slate-100">{enJuego.length}</b> en juego · <b className="text-slate-100">{lista.length - enJuego.length}</b> libres · por cobrar ahora <b className="text-slate-100 tabular-nums">{q(porCobrar)}</b></p>
    </div>
  );
}

/** Estaciones en juego primero (las agotadas arriba), luego las libres. */
export const ordenar = (m: M, ahora: number) => [...(m.mesasData ?? [])].sort((a, b) => {
  const da = datos(a, m, ahora), db = datos(b, m, ahora);
  return Number(db.ocupada) - Number(da.ocupada) || Number(db.agotado) - Number(da.agotado) || a.numeroMesa - b.numeroMesa;
});
