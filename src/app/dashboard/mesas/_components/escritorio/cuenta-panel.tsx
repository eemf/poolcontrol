'use client';

import { useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { ArrowRightLeft, ChevronDown, ShoppingBag, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Mesa, Tarifa } from '@/lib/tipos';
import { datos, duracion, q, tiempos, type M } from './comun';
import { ListaConsumos } from './anillo-piezas';

/** Precio de la tarifa: por hora si es por minuto; si es por intervalo, el de 1 hora (o el primero) con su duración. */
export const precioTarifa = (tarifa?: Tarifa) => {
  if (!tarifa) return '—';
  if (tarifa.tipoDeCalculo === 'Por minuto' && tarifa.costoPorMinuto) return `${q(tarifa.costoPorMinuto * 60)} / hora`;
  const ints = tarifa.intervalos || [];
  const i = ints.find((x) => x.duracionMinutos === 60) || ints[0];
  if (!i) return tarifa.tipoDeCalculo ?? '—';
  const d = i.duracionMinutos;
  return `${q(i.precio)} / ${d === 60 ? 'hora' : d < 60 ? `${d} min` : d % 60 ? `${Math.floor(d / 60)} h ${d % 60}` : `${d / 60} h`}`;
};

/** Renglón sin caja, como en el móvil: concepto a la izquierda, monto y flecha para desplegar a la derecha. */
function Renglon({ concepto, nota, monto, children }: { concepto: ReactNode; nota?: ReactNode; monto: string; children?: ReactNode }) {
  const [ver, setVer] = useState(false);
  const fila = (
    <>
      <span className="flex min-w-0 flex-1 items-baseline gap-2 text-[14px] text-slate-400">{concepto}{nota}</span>
      <span className="text-[14px] font-semibold tabular-nums text-slate-100">{monto}</span>
      {children ? <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-500 transition-transform', ver && 'rotate-180')} /> : <span className="w-4" />}
    </>
  );
  return (
    <div>
      {children ? (
        <button type="button" onClick={() => setVer((v) => !v)} aria-expanded={ver} className="flex w-full items-center gap-2 py-2 text-left">{fila}</button>
      ) : <div className="flex items-center gap-2 py-2">{fila}</div>}
      {ver && children && <div className="pb-2 pl-3 border-l-2 border-[#2e2e2e] ml-0.5">{children}</div>}
    </div>
  );
}

const Dato = ({ k, v }: { k: string; v: ReactNode }) => (
  <p className="flex justify-between gap-2 py-0.5 text-[12.5px]"><span className="text-slate-500">{k}</span><span className="tabular-nums text-slate-300">{v}</span></p>
);

/** Cuenta de una estación en juego, sin contenedores: alquiler y consumo desplegables y el total tras una línea punteada. */
export function CuentaPanel({ mesa, m, ahora }: { mesa: Mesa; m: M; ahora: number }) {
  const d = datos(mesa, m, ahora);
  const t = tiempos(mesa, m, ahora);
  const tarifa = m.obtenerTarifaMesa(mesa.tarifaId);
  const n = d.consumos.length;
  const definido = mesa.modoJuego === 'definido' && !!mesa.tiempoDefinido;
  const ajustes = (mesa.ajustesDeTiempo || []) as { minutosAgregados: number; pagado?: boolean }[];
  const minAjuste = ajustes.reduce((s, a) => s + a.minutosAgregados, 0);
  const pendiente = definido && (!mesa.alquilerPagado || ajustes.some((a) => !a.pagado));
  return (
    <div>
      <Renglon concepto="Alquiler" monto={q(d.alquiler)}
        nota={definido ? <span className={cn('text-[12px] font-semibold', pendiente ? 'text-amber-400' : 'text-emerald-400')}>{pendiente ? 'Pendiente' : 'Pagado'}</span> : null}>
        <Dato k="Tarifa" v={`${d.tarifa} · ${precioTarifa(tarifa)}`} />
        <Dato k="Inicio" v={t.inicio ? format(t.inicio, 'h:mm a') : '—'} />
        <Dato k="Jugado" v={duracion(t.usado)} />
        {definido && <Dato k="Comprado" v={duracion(mesa.tiempoDefinido! - minAjuste * 60)} />}
        {ajustes.map((a, i) => <Dato key={i} k={`Ajuste +${a.minutosAgregados} min`} v={a.pagado ? 'Pagado' : 'Pendiente'} />)}
        {definido && <Dato k="Restante" v={duracion(t.restante)} />}
        {d.consola && mesa.numControles ? <Dato k="Controles" v={mesa.numControles} /> : null}
        {!d.consola && mesa.numGuantes ? <Dato k="Guantes" v={mesa.numGuantes} /> : null}
      </Renglon>
      <Renglon concepto="Consumo" nota={n ? <span className="text-[12px] text-slate-500">{n} {n === 1 ? 'producto' : 'productos'}</span> : null} monto={q(d.consumo)}>
        {n ? <ListaConsumos mesa={mesa} m={m} /> : null}
      </Renglon>
      <div className="mt-1 flex items-baseline justify-between border-t border-dashed border-[#2e2e2e] pt-2.5">
        <span className="text-[14px] font-bold text-slate-100">Total a pagar</span>
        <span className="text-[22px] font-extrabold tabular-nums tracking-[-0.02em] text-slate-50">{q(d.total)}</span>
      </div>
    </div>
  );
}

/** Acciones al estilo móvil: mosaicos planos con icono arriba y «Finalizar y cobrar» con el total. */
export function AccionesPanel({ mesa, m, ahora }: { mesa: Mesa; m: M; ahora: number }) {
  const d = datos(mesa, m, ahora);
  const accion = (I: typeof Timer, t: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl bg-[#252526] text-[12.5px] font-semibold text-slate-200 hover:bg-[#313131] transition-colors">
      <I className="h-[18px] w-[18px] text-slate-400" strokeWidth={1.75} />{t}
    </button>
  );
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {accion(ShoppingBag, 'Consumo', () => m.handleOpenConsumo(mesa))}
        {accion(ArrowRightLeft, 'Trasladar', () => m.handleOpenTraslado(mesa))}
        {mesa.modoJuego === 'definido' && accion(Timer, 'Tiempo', () => m.handleOpenAjusteTiempo(mesa))}
      </div>
      <button type="button" onClick={() => m.handleOpenModal(mesa, 'cobrar')}
        className={cn('h-11 w-full rounded-full text-[14px] font-bold transition-colors', d.agotado ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-600 hover:bg-sky-500')} style={{ color: '#ffffff' }}>
        Finalizar y cobrar · {q(d.total)}
      </button>
    </div>
  );
}
