'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { Archive, CalendarDays, Clock, CreditCard, Search, UserRound, Wallet, X, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { HojaMovil } from '@/components/movil/hoja';
import { PaginaHoja } from '@/app/dashboard/ventas/_components/movil/comun';
import { FilaPlana } from '@/components/movil/monto-grande';
import type { CierreCaja } from '@/lib/tipos';
import { toDate, useHistorialCierreCaja } from '../_hooks/use-historial-cierre-caja';

const PASO = 10;
const pendiente = (c: CierreCaja) => c.estadoEfectivo === 'pendiente' || (c.pagosTarjeta > 0 && c.estadoTarjeta === 'pendiente');
const cuando = (f: unknown) => {
  const d = toDate(f);
  return `${isToday(d) ? 'Hoy' : isYesterday(d) ? 'Ayer' : format(d, 'd MMM', { locale: es })} ${format(d, 'h:mm a')}`;
};
const liquida = (c: CierreCaja) => (c.efectivoFinalContado || 0) - (c.cajaSiguienteTurno || 0);
const difTexto = (d: number) => (Math.abs(d) < 0.005 ? ['cuadre exacto', 'text-[#1F8A4C]'] : d < 0 ? [`faltan ${q(-d)}`, 'text-[#C0392B]'] : [`sobran ${q(d)}`, 'text-[#B26A00]']);

/**
 * Historial de cierres del teléfono como hoja: Pendientes/Todos con su número, buscador y los cierres en filas
 * («Por liquidar» y «Procesados»); un toque abre el detalle en una segunda hoja encima.
 * La consulta se monta la primera vez que se abre y se conserva.
 */
export function HojaHistorialCierres({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [usada, setUsada] = useState(open);
  useEffect(() => { if (open) setUsada(true); }, [open]);
  return usada ? <Historial open={open} onOpenChange={onOpenChange} /> : null;
}

function Historial({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const h = useHistorialCierreCaja();
  const [abierto, setAbierto] = useState<CierreCaja | null>(null);
  // En el teléfono no hay paginación: se muestran de 10 en 10 con «Ver más».
  useEffect(() => { h.setCurrentPage(1); h.setItemsPerPage(PASO); }, [h.mostrarTodos, h.filtro]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = h.cierresPaginados;
  const grupos = ([['Por liquidar', lista.filter(pendiente)], ['Procesados', lista.filter((c) => !pendiente(c))]] as const).filter(([, l]) => l.length > 0);

  return (
    <HojaMovil open={open} onOpenChange={(o) => { if (!o) setAbierto(null); onOpenChange(o); }} titulo="Historial de cierres" altoFijo="90dvh"
      pagina={abierto ? { contenido: <DetalleCierre c={abierto} onCerrar={() => setAbierto(null)} />, onAtras: () => setAbierto(null) } : undefined}>
      <div className="flex-1 flex flex-col">
      <div className="grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
        {([[false, 'Pendientes', h.totalPendientes], [true, 'Todos', h.mostrarTodos ? h.totalCargados : null]] as const).map(([todos, t, n]) => {
          const activo = h.mostrarTodos === todos;
          return (
            <button key={t} type="button" onClick={() => h.setMostrarTodos(todos)}
              className={cn('h-9 rounded-full inline-flex items-center justify-center gap-2 text-[14.5px] font-semibold transition', activo ? 'bg-white text-[#14284B] shadow-[0_1px_3px_rgba(20,40,75,0.12)]' : 'text-[#5A6B85]')}>
              {t}
              {n !== null && (
                <span className={cn('min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black tabular-nums', activo ? 'bg-[#14284B] text-white' : 'bg-[#DCE3EE] text-[#5A6B85]')}>{n}</span>
              )}
            </button>
          );
        })}
      </div>

      <label className="mt-3 h-11 rounded-full bg-[#F1F4F8] flex items-center gap-2 px-4">
        <Search className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
        <input value={h.filtro} onChange={(e) => h.setFiltro(e.target.value)} enterKeyHint="search" placeholder="Buscar # de cierre o usuario"
          className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
        {h.filtro && <button type="button" aria-label="Borrar búsqueda" onClick={() => h.setFiltro('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white grid place-items-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
      </label>

      {h.isLoading ? (
        <EsqueletoLista className="mt-1" />
      ) : h.error ? (
        <Vacio icono={Archive} titulo="No se pudo cargar el historial" texto={h.error.message} />
      ) : lista.length === 0 ? (
        <Vacio icono={Archive} titulo={h.filtro ? 'Ningún cierre coincide' : h.mostrarTodos ? 'No hay cierres registrados' : 'No hay cierres por liquidar'}
          texto={!h.mostrarTodos && !h.filtro ? 'Toque Todos para ver los anteriores.' : undefined} />
      ) : (
        <>
          {grupos.map(([titulo, l]) => (
            <section key={titulo} className="mt-5">
              <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">{titulo}</h3>
              <div className="divide-y divide-[#EEF1F6]">
                {l.map((c) => {
                  const [dt, dc] = difTexto(c.diferencia || 0);
                  return (
                    <button key={c.id} type="button" onClick={() => setAbierto(c)} className="w-full flex items-center gap-4 py-3 text-left active:opacity-60">
                      <Archive className={cn('h-5 w-5 shrink-0', pendiente(c) ? 'text-[#B26A00]' : 'text-[#5A6B85]')} strokeWidth={1.75} />
                      <span className="flex-1 min-w-0 leading-tight">
                        <span className="block text-[16px] font-semibold">Cierre #{c.idCuadre}</span>
                        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">{[cuando(c.fecha), c.usuarioNombre].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="text-right leading-tight shrink-0">
                        <span className="block text-[16px] font-bold tabular-nums">{q(liquida(c))}</span>
                        <span className={cn('block text-[12.5px] mt-0.5', dc)}>{dt}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {h.totalItems > lista.length && (
            <button type="button" onClick={() => h.setItemsPerPage(h.itemsPerPage + PASO)} className="mt-4 w-full h-11 shrink-0 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
              Ver {Math.min(PASO, h.totalItems - lista.length)} más
            </button>
          )}
        </>
      )}
      </div>

    </HojaMovil>
  );
}

/**
 * Detalle de un cierre como recibo: icono y lo liquidado en grande con la diferencia y el estado; datos con icono gris;
 * el cuadre; los ingresos del período; las monedas en tres cifras y la nota.
 */
function DetalleCierre({ c, onCerrar }: { c: CierreCaja; onCerrar: () => void }) {
  const [dt, dc] = difTexto(c.diferencia || 0);
  const porLiquidar = pendiente(c);
  const m = c.snapshotMonedas;
  const fecha = (f: unknown) => format(toDate(f), "EEEE d 'de' MMMM, h:mm a", { locale: es }).replace(/^./, (x) => x.toUpperCase());
  const dato = (I: LucideIcon, t: string, v: React.ReactNode) => (
    <div className="flex items-start gap-4 py-3">
      <I className="h-5 w-5 shrink-0 mt-0.5 text-[#5A6B85]" strokeWidth={1.75} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[12.5px] text-[#8A97AB]">{t}</span>
        <span className="block text-[15px] font-semibold mt-0.5">{v}</span>
      </span>
    </div>
  );
  const estado = (e?: string) => <span className={e === 'pendiente' ? 'text-[#B26A00]' : 'text-[#1F8A4C]'}>{e === 'pendiente' ? 'Por liquidar' : 'Procesado'}</span>;

  return (
    <PaginaHoja atras="Historial" titulo={`Cierre #${c.idCuadre}`} onAtras={onCerrar}>
      <div className="space-y-6">
        <div className="text-center">
          <span className="mx-auto h-14 w-14 rounded-full bg-[#F1F4F8] grid place-items-center">
            <Archive className={cn('h-6 w-6', porLiquidar ? 'text-[#B26A00]' : 'text-[#5A6B85]')} strokeWidth={1.75} />
          </span>
          <p className="mt-3 text-[14px] text-[#5A6B85]">Se liquidó</p>
          <p className="text-[40px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]">{q(liquida(c))}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <span className={cn('inline-flex h-7 px-3 rounded-full items-center text-[12.5px] font-bold', Math.abs(c.diferencia || 0) < 0.005 ? 'bg-[#E4F4EA]' : (c.diferencia || 0) < 0 ? 'bg-[#FBE3E0]' : 'bg-[#FDF0D8]', dc)}>
              {dt.replace(/^./, (x) => x.toUpperCase())}
            </span>
            <span className={cn('inline-flex h-7 px-3 rounded-full items-center text-[12.5px] font-bold', porLiquidar ? 'bg-[#FDF0D8] text-[#B26A00]' : 'bg-[#F1F4F8] text-[#5A6B85]')}>
              {porLiquidar ? 'Por liquidar' : 'Procesado'}
            </span>
          </div>
        </div>

        <section>
          <h3 className="text-[13px] font-medium text-[#5A6B85]">Datos</h3>
          <div className="divide-y divide-[#EEF1F6]">
            {dato(CalendarDays, 'Cerrado', fecha(c.fecha))}
            {dato(Clock, 'Período desde', fecha(c.inicioDelPeriodo))}
            {c.usuarioNombre && dato(UserRound, 'Hecho por', c.usuarioNombre)}
            {dato(Wallet, 'Efectivo', estado(c.estadoEfectivo))}
            {c.pagosTarjeta > 0 && dato(CreditCard, 'Tarjeta', estado(c.estadoTarjeta))}
          </div>
        </section>

        <section>
          <h3 className="text-[13px] font-medium text-[#5A6B85]">Cuadre</h3>
          <div className="divide-y divide-[#EEF1F6]">
            <FilaPlana t="Debía haber" v={q(c.efectivoEsperado || 0)} />
            <FilaPlana t="Contado" v={q(c.efectivoFinalContado || 0)} />
            <FilaPlana t="Diferencia" v={`${(c.diferencia || 0) > 0 ? '+' : ''}${q(c.diferencia || 0)}`} clase={dc} />
            <FilaPlana t="Queda para el siguiente turno" v={q(c.cajaSiguienteTurno || 0)} />
          </div>
          <FilaPlana t="Se liquidó" v={q(liquida(c))} fuerte />
        </section>

        <section>
          <h3 className="text-[13px] font-medium text-[#5A6B85]">Ingresos del período</h3>
          <div className="divide-y divide-[#EEF1F6]">
            <FilaPlana t="Fondo inicial" v={q(c.efectivoInicial || 0)} />
            <FilaPlana t="Mesas" v={q(c.totalIngresoMesas || 0)} />
            <FilaPlana t="Ventas" v={q(c.totalVentaConsumo || 0)} />
            <FilaPlana t="Venta de monedas" v={q(c.totalVentaMonedas || 0)} clase={(c.totalVentaMonedas || 0) < 0 ? 'text-[#C0392B]' : undefined} />
            <FilaPlana t="Pagado con tarjeta" v={q(c.pagosTarjeta || 0)} />
          </div>
        </section>

        {m && (
          <section>
            <h3 className="pb-2 text-[13px] font-medium text-[#5A6B85]">Monedas</h3>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F1F4F8] px-4 py-3.5 text-center">
              {([['Al inicio', m.existenciaAlInicio], ['Al cierre', m.existencia], ['Neto', m.totalMonedasNetoPeriodo]] as const).map(([t, n]) => (
                <div key={t}>
                  <p className="text-[12px] text-[#8A97AB]">{t}</p>
                  <p className="text-[18px] font-extrabold tabular-nums">{(n ?? 0).toLocaleString('es-GT')}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {c.observaciones && (
          <section>
            <h3 className="pb-2 text-[13px] font-medium text-[#5A6B85]">Nota</h3>
            <p className="rounded-2xl bg-[#F1F4F8] px-4 py-3.5 text-[15px] leading-snug">{c.observaciones}</p>
          </section>
        )}
      </div>
    </PaginaHoja>
  );
}
