'use client';

import type { ReactNode } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowRight, Banknote, Calculator, Clock, Coins, CreditCard, MessageSquare, User, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CierreCaja } from '@/lib/tipos';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { toDate } from '@/app/dashboard/cierre-caja/historial/_hooks/use-historial-cierre-caja';

export const conPendiente = (c: CierreCaja) => c.estadoEfectivo === 'pendiente' || ((c.pagosTarjeta ?? 0) > 0 && c.estadoTarjeta === 'pendiente');
export const firmaDif = (d: number) => `${d > 0 ? '+' : d < 0 ? '−' : ''}${qq(Math.abs(d))}`;
export const colorDif = (d: number) => (d === 0 ? 'text-emerald-400' : d > 0 ? 'text-sky-400' : 'text-rose-400');
const textoDif = (d: number) => (d === 0 ? 'Cuadre exacto' : d > 0 ? 'Sobrante' : 'Faltante');

/** Estado de una entrega en texto de color, sin fondo. */
export const Estado = ({ e }: { e?: 'procesado' | 'pendiente' }) => (
  <span className={cn('text-[12.5px] font-semibold', e === 'procesado' ? 'text-emerald-400' : 'text-amber-400')}>{e === 'procesado' ? 'Procesado' : 'Pendiente'}</span>
);

const Linea = ({ t, v, clase, signo }: { t: string; v: string; clase?: string; signo?: string }) => (
  <li className="flex items-center justify-between py-2.5 text-[14px]">
    <span className="text-slate-400">{signo && <span className="mr-1.5 inline-block w-3 text-slate-500">{signo}</span>}{t}</span>
    <span className={cn('font-bold tabular-nums text-slate-100', clase)}>{v}</span>
  </li>
);
const Caja = ({ I, color, t, children }: { I: typeof Coins; color: string; t: string; children: ReactNode }) => (
  <section>
    <h3 className="flex items-center gap-2 text-[13px] font-semibold text-slate-400"><I className={cn('h-4 w-4', color)} />{t}</h3>
    <ul className="divide-y divide-[#2e2e2e]">{children}</ul>
  </section>
);

/** Detalle de un cierre: cifras en grande arriba y, debajo, de dónde sale el efectivo, la liquidación, las entregas y las monedas. */
export function DetalleCierre({ c }: { c: CierreCaja }) {
  const fin = toDate(c.fecha);
  const ini = c.inicioDelPeriodo ? toDate(c.inicioDelPeriodo) : null;
  const iniOk = ini && ini.getTime() > 0;
  const m = c.snapshotMonedas;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[22px] font-bold text-slate-50">Cierre #{c.idCuadre}</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[13px] text-slate-400">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-slate-500" />
              {iniOk ? `${format(ini!, "d MMM, h:mm a", { locale: es })} – ${format(fin, "d MMM, h:mm a", { locale: es })}` : format(fin, "d 'de' MMMM, h:mm a", { locale: es })}</span>
            {c.usuarioNombre && <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-sky-400" />{c.usuarioNombre}</span>}
          </p>
        </div>
        <span className={cn('shrink-0 pt-1.5 text-[13px] font-semibold', conPendiente(c) ? 'text-amber-400' : 'text-emerald-400')}>{conPendiente(c) ? 'Con entregas pendientes' : 'Todo procesado'}</span>
      </header>

      <div className="grid grid-cols-2 gap-y-4 border-y border-[#2e2e2e] py-4 2xl:grid-cols-4 2xl:divide-x 2xl:divide-[#2e2e2e]">
        {([['Esperado', qq(c.efectivoEsperado), 'text-emerald-400', 'Calculado en sistema'],
          ['Contado', qq(c.efectivoFinalContado), 'text-slate-50', textoDif(c.diferencia) + (c.diferencia ? ` ${firmaDif(c.diferencia)}` : '')],
          ['Fondo siguiente', qq(c.cajaSiguienteTurno), 'text-slate-200', 'Se quedó en caja'],
          ['Liquidado', qq(c.totalLiquidado ?? 0), 'text-sky-400', 'Contado menos fondo']] as const).map(([t, v, col, d], i) => (
          <div key={t} className="min-w-0 2xl:px-5 2xl:first:pl-0">
            <p className="text-[12.5px] text-slate-400">{t}</p>
            <p className={cn('text-[22px] font-extrabold tabular-nums tracking-[-0.02em]', col)}>{v}</p>
            <p className={cn('truncate text-[12px]', i === 1 ? colorDif(c.diferencia) : 'text-slate-500')}>{d}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-x-10 gap-y-6 xl:grid-cols-2">
        <Caja I={Calculator} color="text-emerald-400" t="Origen del efectivo">
          <Linea signo="+" t="Fondo inicial" v={qq(c.efectivoInicial)} />
          <Linea signo="+" t="Alquiler de mesas" v={qq(c.totalIngresoMesas)} />
          <Linea signo="+" t="Ventas en efectivo" v={qq(c.totalVentaConsumo)} />
          <Linea signo="=" t="Efectivo esperado" v={qq(c.efectivoEsperado)} clase="text-emerald-400" />
          <Linea t="Contado" v={qq(c.efectivoFinalContado)} />
          <Linea t={textoDif(c.diferencia)} v={firmaDif(c.diferencia)} clase={colorDif(c.diferencia)} />
        </Caja>
        <div className="flex flex-col gap-6">
          <Caja I={Wallet} color="text-sky-400" t="Liquidación">
            <Linea t="Efectivo contado" v={qq(c.efectivoFinalContado)} />
            <Linea signo="−" t="Fondo siguiente turno" v={qq(c.cajaSiguienteTurno)} />
            <Linea signo="=" t="A liquidar" v={qq(c.totalLiquidado ?? 0)} clase="text-sky-400" />
          </Caja>
          <Caja I={ArrowRight} color="text-amber-400" t="Entregas">
            <li className="flex items-center gap-3 py-2.5 text-[14px]">
              <Banknote className="h-4 w-4 text-emerald-400" /><span className="flex-1 text-slate-300">Efectivo</span>
              <span className="font-bold tabular-nums text-slate-100">{qq(c.totalLiquidado ?? 0)}</span><span className="w-20 text-right"><Estado e={c.estadoEfectivo} /></span>
            </li>
            <li className="flex items-center gap-3 py-2.5 text-[14px]">
              <CreditCard className="h-4 w-4 text-sky-400" /><span className="flex-1 text-slate-300">Tarjeta</span>
              <span className="font-bold tabular-nums text-slate-100">{qq(c.pagosTarjeta ?? 0)}</span>
              <span className="w-20 text-right">{(c.pagosTarjeta ?? 0) > 0 ? <Estado e={c.estadoTarjeta} /> : <span className="text-[12.5px] text-slate-500">Sin cobros</span>}</span>
            </li>
          </Caja>
        </div>
      </div>

      <Caja I={Coins} color="text-amber-400" t="Monedas">
        <Linea t="Existencia en caja" v={typeof m?.existenciaAlInicio === 'number' ? `${m.existenciaAlInicio} → ${m?.existencia ?? 0} monedas` : `${m?.existencia ?? 0} monedas`} clase="text-amber-400" />
        <Linea t="Venta neta del turno" v={qq(c.totalVentaMonedas ?? m?.totalMonedasNetoPeriodo ?? 0)} />
        <Linea t="Efectivo acumulado" v={qq(m?.efectivoAcumulado ?? 0)} />
      </Caja>

      {c.observaciones && (
        <p className="flex items-start gap-3 border-t border-[#2e2e2e] pt-4 text-[14px] leading-snug text-slate-300">
          <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />{c.observaciones}
        </p>
      )}
    </div>
  );
}
