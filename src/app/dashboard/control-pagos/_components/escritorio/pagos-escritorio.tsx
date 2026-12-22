'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Banknote, Clock, Coins, CreditCard, Loader2, ReceiptText, Search, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useSucursal } from '@/hooks/use-sucursal';
import { toDate } from '@/lib/firebase/servicios/utils';
import { eliminarPagos } from '@/lib/firebase/servicios/pagos-eliminar';
import { esAbono } from '@/app/dashboard/control-pagos/_components/movil/comun-pagos';
import type { PagoVisual, useControlPagos } from '@/app/dashboard/control-pagos/_hooks/use-control-pagos';
import { COLOR_METODO, DetallePago } from './detalle-pago';

type CP = ReturnType<typeof useControlPagos>;
const PASO = 25;
const PERIODOS: [string, string][] = [['actual', 'Turno actual'], ['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7dias', 'Últimos 7 días'], ['mes', 'Este mes'], ['todos', 'Últimos 150 pagos'], ['personalizado', 'Elegir fechas']];
const METODOS: [string, string, LucideIcon][] = [['todos', 'Todos', ReceiptText], ['Efectivo', 'Efectivo', Banknote], ['Tarjeta', 'Tarjeta', CreditCard], ['Consumo Interno', 'Consumo interno', Coins]];
const ICONO: Record<string, LucideIcon> = { Efectivo: Banknote, Tarjeta: CreditCard, 'Consumo Interno': Coins };
const selector = 'h-10 rounded-full border-[#2e2e2e] bg-[#1e1e1e] px-4 text-[13px] font-semibold text-slate-100';
const fecha = 'h-10 rounded-full border border-[#2e2e2e] bg-[#1e1e1e] px-4 text-[13px] text-slate-100 [color-scheme:dark] focus:border-sky-500 focus:outline-none';

/** Control de pagos de escritorio, dividido: a la izquierda el total y los pagos, a la derecha el pago elegido. */
export function PagosEscritorio({ c }: { c: CP }) {
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const { sucursalId } = useSucursal();
  const lista = c.pagosFiltrados;
  useEffect(() => setVer(PASO), [lista]);
  const elegido = lista.find((p) => p.id === elegidoId) ?? lista[0] ?? null;
  const cargando = c.isLoadingSucursal || c.cargandoEstadoCaja || c.cargandoPagos;
  const total = lista.reduce((s, p) => s + p.montoTotalPagado, 0);
  const suma = (m: string) => lista.filter((p) => p.metodoPago === m).reduce((s, p) => s + p.montoTotalPagado, 0);

  // Solo se pueden eliminar pagos del turno abierto: la caja de un turno cerrado ya se cuadró.
  const inicioTurno = c.estadoCaja?.fechaInicioPeriodo ? toDate(c.estadoCaja.fechaInicioPeriodo) : null;
  const eliminar = async (p: PagoVisual) => {
    if (!firestore || !sucursalId || !user) return;
    try {
      await eliminarPagos(firestore, sucursalId, p.rawPagos.map((x) => x.id), user.uid);
      toast({ title: 'Pago eliminado', description: `Se revirtió el pago ${p.idsPagoTexto}; la venta quedó otra vez con saldo.` });
      setElegidoId(null);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'No se pudo eliminar el pago', description: e?.message || 'Inténtalo de nuevo.' });
    }
  };

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Control de pagos" icono={ReceiptText} descripcion="Cada cobro: cuánto, cómo se pagó, quién lo cobró y qué cubrió."
        accesos={
          <Select value={c.periodoFiltro} onValueChange={(v) => { c.setPeriodoFiltro(v); setElegidoId(null); }}>
            <SelectTrigger aria-label="Período" className="h-10 w-[260px] rounded-full border-none bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-100">
              <div className="flex min-w-0 items-center gap-2 truncate"><Clock className="h-4 w-4 shrink-0 text-sky-400" /><SelectValue /></div>
            </SelectTrigger>
            <SelectContent className="max-h-[340px] font-body">
              {PERIODOS.map(([v, t]) => <SelectItem key={v} value={v} className="text-[13.5px]">{t}</SelectItem>)}
              {(c.cierres || []).slice(0, 15).map((x) => (
                <SelectItem key={x.id} value={x.id} className="text-[13.5px]">Turno #{x.idCuadre} · {format(toDate(x.fecha), 'd MMM, h:mm a', { locale: es })}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        } />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={c.filtroTexto} onChange={(e) => c.setFiltroTexto(e.target.value)} placeholder="# pago, venta, cliente, producto u operador" onKeyDown={(e) => e.key === 'Escape' && c.setFiltroTexto('')}
              className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>
          {c.periodoFiltro === 'personalizado' && (
            <div className="flex items-center gap-2 text-[13px] text-slate-400">
              <input type="date" value={c.fechaInicioPers} onChange={(e) => c.setFechaInicioPers(e.target.value)} aria-label="Desde" className={cn(fecha, 'flex-1')} />
              a
              <input type="date" value={c.fechaFinPers} onChange={(e) => c.setFechaFinPers(e.target.value)} aria-label="Hasta" className={cn(fecha, 'flex-1')} />
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {METODOS.map(([v, t, I]) => {
              const on = c.metodoFiltro === v;
              return (
                <button key={v} type="button" onClick={() => c.setMetodoFiltro(v)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && (COLOR_METODO[v] ?? 'text-slate-400'))} />{t}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select value={c.operadorFiltro} onValueChange={c.setOperadorFiltro}>
              <SelectTrigger aria-label="Quién cobró" className={selector}><SelectValue /></SelectTrigger>
              <SelectContent className="font-body">
                <SelectItem value="todos" className="text-[13px]">Todos los que cobran</SelectItem>
                {c.operadoresDisponibles.map((o) => <SelectItem key={o.uid} value={o.uid} className="text-[13px]">{o.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={c.tipoCoberturaFiltro} onValueChange={c.setTipoCoberturaFiltro}>
              <SelectTrigger aria-label="Tipo de pago" className={selector}><SelectValue /></SelectTrigger>
              <SelectContent className="font-body">
                <SelectItem value="todos" className="text-[13px]">Completos y abonos</SelectItem>
                <SelectItem value="completo" className="text-[13px]">Solo completos</SelectItem>
                <SelectItem value="abono" className="text-[13px]">Solo abonos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="px-1">
            <p className="text-[13px] text-slate-400">Cobrado en {lista.length} {lista.length === 1 ? 'pago' : 'pagos'}</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-emerald-400">{qq(total)}</p>
            <p className="text-[12.5px] text-slate-400">Efectivo {qq(suma('Efectivo'))} · Tarjeta {qq(suma('Tarjeta'))}{suma('Consumo Interno') > 0 && ` · Consumo interno ${qq(suma('Consumo Interno'))}`}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {cargando ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <ReceiptText className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">{c.filtroTexto ? 'Ningún pago coincide' : 'No hay pagos en este período'}</p>
                <p className="max-w-[260px] text-[13px] text-slate-400">Prueba con otro período o quita los filtros.</p>
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]/70">
                {lista.slice(0, ver).map((p) => {
                  const on = elegido?.id === p.id, I = ICONO[p.metodoPago] ?? ReceiptText;
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => setElegidoId(p.id)}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors', on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                        <I className={cn('h-[18px] w-[18px] shrink-0', COLOR_METODO[p.metodoPago] ?? 'text-slate-400')} />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="flex items-center gap-2 text-[14.5px] font-bold text-slate-50"><span className="truncate">{p.clienteNombre}</span></span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">
                            {format(p.fecha, c.periodoFiltro === 'actual' || c.periodoFiltro === 'hoy' ? 'h:mm a' : "d MMM, h:mm a", { locale: es })} · {p.idsPagoTexto} · {c.resolverNombreOperador(p.usuarioId)}
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className="block text-[15px] font-extrabold tabular-nums text-slate-50">{qq(p.montoTotalPagado)}</span>
                          <span className={cn('block text-[12px] font-semibold', esAbono(p) ? 'text-amber-400' : 'text-slate-500')}>{esAbono(p) ? 'Abono' : p.esMultiventa ? `${p.ventas.length} ventas` : 'Completo'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {lista.length > ver && !cargando && (
              <button type="button" onClick={() => setVer(ver + PASO)} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? (
            <DetallePago key={elegido.id} p={elegido} operador={c.resolverNombreOperador(elegido.usuarioId)}
              onEliminar={inicioTurno && elegido.fecha >= inicioTurno ? () => eliminar(elegido) : undefined} />
          ) : (
            <div className="flex h-full min-h-[360px]"><Ilustracion icono={<ReceiptText className="h-9 w-9" />} tono="sky" titulo="Elige un pago" texto="Toca un pago de la lista para ver qué cubrió." /></div>
          )}
        </section>
      </div>
    </div>
  );
}
