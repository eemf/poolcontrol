'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Banknote, Clock, Coins, Loader2, MonitorCheck, PackageSearch } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { q, qN, toDate, type M } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Linea } from './piezas-monitoreo';
import { ListaGaveta, ListaMonedas } from './listas';
import { ListaKardex, useKardex } from './kardex';

const PESTANAS = [['gaveta', 'Flujo de gaveta', Banknote], ['monedas', 'Flujo de monedas', Coins], ['inventario', 'Kardex de productos', PackageSearch]] as const;
const Grande = ({ t, v, color, pie }: { t: string; v: string; color: string; pie: string }) => (
  <div>
    <p className="text-[13px] text-slate-400">{t}</p>
    <p className={cn('text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em]', color)}>{v}</p>
    <p className="mt-1.5 text-[13px] text-slate-400">{pie}</p>
  </div>
);

/** Resumen de la pestaña elegida, en el panel de la izquierda. */
function Resumen({ m }: { m: M }) {
  const cp = m.configPeriodo!;
  if (m.tabActiva === 'gaveta') {
    const g = m.resumenGaveta;
    return (
      <>
        <Grande t="Efectivo en gaveta" v={q(g.totalGaveta)} color="text-emerald-400" pie={`${m.flujoGavetaList.length} cobros en efectivo`} />
        <ul className="divide-y divide-[#2e2e2e] border-y border-[#2e2e2e]">
          <Linea t="Fondo inicial" v={q(g.inicial)} />
          <Linea t="Ventas de productos" v={q(g.ventas)} />
          <Linea t="Alquiler de mesas" v={q(g.alquileres)} />
        </ul>
        <p className="text-[12.5px] leading-snug text-slate-400">Solo cuenta lo cobrado en efectivo; las monedas y la tarjeta no entran a la gaveta.</p>
      </>
    );
  }
  if (m.tabActiva === 'monedas') {
    const f = m.flujoMonedasObj, premios = f.lista.filter((x) => x.tipo === 'premio');
    return (
      <>
        <Grande t="Monedas en existencia" v={f.stockFinal.toLocaleString('es-GT')} color="text-violet-400" pie={`Al abrir había ${cp.monedasIniciales.toLocaleString('es-GT')}`} />
        <ul className="divide-y divide-[#2e2e2e] border-y border-[#2e2e2e]">
          <Linea t="Venta neta del turno" v={qN(f.ventaNetaPeriodo)} color={f.ventaNetaPeriodo < 0 ? 'text-amber-400' : 'text-emerald-400'} />
          <Linea t="Efectivo de monedas" v={qN(f.efectivoFinal)} />
          <Linea t={`Premios pagados (${premios.length})`} v={q(premios.reduce((s, x) => s - x.monto, 0))} color={premios.length ? 'text-violet-400' : undefined} />
        </ul>
      </>
    );
  }
  return <ResumenKardex m={m} />;
}

function ResumenKardex({ m }: { m: M }) {
  const k = useKardex(m);
  return (
    <>
      <Grande t="Productos con movimiento" v={String(k.productos.filter((p) => p.movs).length)} color="text-sky-400" pie={`${k.movs.length} movimientos en todo el turno`} />
      <ul className="divide-y divide-[#2e2e2e] border-y border-[#2e2e2e]">
        <Linea t="Vendidas" v={`${k.vendidas} uds`} color="text-amber-400" />
        <Linea t="Entraron" v={`${k.entraron} uds`} color="text-emerald-400" />
        <Linea t="Devueltas al inventario" v={`${k.devueltas} uds`} color="text-rose-400" />
        <Linea t="Ajustes" v={String(k.ajustes)} />
      </ul>
      <p className="text-[12.5px] leading-snug text-slate-400">
        Suma de todos los productos durante este turno, sin monedas. <b className="font-semibold text-slate-300">Vendidas</b> son las que salieron en ventas;
        <b className="font-semibold text-slate-300"> entraron</b>, las compras y entradas; <b className="font-semibold text-slate-300">devueltas</b>, las que regresaron
        al quitarlas de una cuenta o anular una venta.
      </p>
    </>
  );
}

/** Monitoreo integral de escritorio: el turno a la izquierda con el resumen de la pestaña, y sus movimientos a la derecha. */
export function MonitoreoEscritorio({ m }: { m: M }) {
  const cp = m.configPeriodo;
  if (m.isLoading || !cp) return <div className="flex h-80 items-center justify-center"><Loader2 className="h-9 w-9 animate-spin text-sky-400" /></div>;

  return (
    <div className="flex flex-col gap-5 pb-10 font-body">
      <EncabezadoAcento titulo="Monitoreo integral" icono={MonitorCheck} descripcion="Efectivo, monedas e inventario del turno, movimiento por movimiento."
        accesos={
          <Select value={m.periodoId} onValueChange={m.setPeriodoId}>
            <SelectTrigger aria-label="Turno" className="h-10 w-[280px] rounded-full border-none bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-100">
              <div className="flex min-w-0 items-center gap-2 truncate"><Clock className="h-4 w-4 shrink-0 text-sky-400" /><SelectValue /></div>
            </SelectTrigger>
            <SelectContent className="max-h-[320px] font-body">
              <SelectItem value="actual" className="text-[13.5px] font-semibold">Turno actual</SelectItem>
              {(m.cierres || []).map((c) => (
                <SelectItem key={c.id} value={c.id} className="text-[13.5px]">Turno #{c.idCuadre} · {format(toDate(c.fecha), "d MMM, h:mm a", { locale: es })}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        } />

      <section className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:grid-cols-[320px_1fr]">
        <aside className="flex flex-col gap-5 bg-[#252526] p-6">
          <div>
            <p className="flex items-center justify-between gap-2 text-[15px] font-bold text-slate-50">
              {cp.label}<span className={cn('text-[12.5px] font-semibold', cp.esTurnoAbierto ? 'text-emerald-400' : 'text-slate-400')}>{cp.esTurnoAbierto ? 'Abierto' : 'Cerrado'}</span>
            </p>
            <p className="mt-0.5 text-[13px] text-slate-400">
              {format(cp.inicio, "d MMM, h:mm a", { locale: es })}{cp.fin ? ` – ${format(cp.fin, "d MMM, h:mm a", { locale: es })}` : ''}{m.duracionPeriodoTexto && ` · ${m.duracionPeriodoTexto}`}
            </p>
          </div>
          <nav role="tablist" aria-label="Qué ver" className="flex flex-col gap-1 rounded-[22px] bg-[#1e1e1e] p-1">
            {PESTANAS.map(([id, t, I]) => {
              const on = m.tabActiva === id;
              return (
                <button key={id} role="tab" type="button" aria-selected={on} onClick={() => m.setTabActiva(id)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-10 items-center gap-2.5 rounded-full px-4 text-[13.5px] font-semibold', on ? 'bg-sky-600' : 'text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && 'text-sky-400')} />{t}
                </button>
              );
            })}
          </nav>
          <Resumen m={m} />
        </aside>
        <div className="flex min-w-0 flex-col gap-4 p-6">
          {m.tabActiva === 'gaveta' ? <ListaGaveta key={m.periodoId} m={m} /> : m.tabActiva === 'monedas' ? <ListaMonedas key={m.periodoId} m={m} /> : <ListaKardex key={m.periodoId} m={m} />}
        </div>
      </section>
    </div>
  );
}
