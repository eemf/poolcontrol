'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, History, Loader2, ReceiptText, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { useHistorialVentas } from '../_hooks/use-historial-ventas';
import { AnularVentaDividido, CambiarMetodoDividido } from './avisos-historial';
import { DetalleVentaEscritorio, cuandoPago, estadoVenta, iconoMetodo } from './detalle-venta-escritorio';

const PASO = 15;

/** Historial de ventas de escritorio con el diseño móvil: a la izquierda las ventas cobradas, a la derecha la elegida. */
export function HistorialEscritorio({ regresar }: { regresar: string }) {
  const h = useHistorialVentas();
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [buscar, setBuscar] = useState(false);
  const buscando = buscar || !!h.filtro;
  // Se lee de la lista viva: un cambio de método se ve al momento y, si se anula, el detalle se vacía.
  const elegida = h.ventasAgrupadas.find((v) => v.ventaDocId === elegidaId || String(v.idVenta) === elegidaId) ?? null;
  // Sin paginación: de 15 en 15 con «Ver más».
  useEffect(() => { h.setItemsPerPage(PASO); }, [h.mostrarTodas, h.filtro]); // eslint-disable-line react-hooks/exhaustive-deps
  // «Ver venta completa» llega con ?ventaId=: se busca en todos los turnos y se abre.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('ventaId');
    if (id) { h.setMostrarTodas(true); setElegidaId(id); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = h.ventasPaginadas, total = h.ventasAgrupadas.length;
  const pagos = h.ventasAgrupadas.flatMap((v) => v.pagos);
  const suma = (m?: string) => pagos.filter((p) => !m || p.metodoPago === m).reduce((t, p) => t + (p.montoTotalPagado || 0), 0);
  const cerrarBuscar = () => { h.setFiltro(''); setBuscar(false); };

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Historial de ventas" descripcion="Cobros y abonos por turno." icono={History}
        accesos={<Link href={regresar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"><ArrowLeft className="h-4 w-4 text-sky-400" />Regresar</Link>} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col gap-3 rounded-[22px] bg-[#1e1e1e] p-4 lg:h-[calc(100dvh-12.5rem)]">
          <div className="flex items-center gap-2">
            {buscando ? (
              <label className="relative block flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={h.filtro} onChange={(e) => h.setFiltro(e.target.value)} placeholder="# de venta, # de pago o cliente" autoFocus
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cerrarBuscar(); } }}
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
              </label>
            ) : (
              <div role="tablist" className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
                {([[false, 'Turno actual'], [true, 'Todas']] as const).map(([todas, t]) => {
                  const on = h.mostrarTodas === todas;
                  return (
                    <button key={t} role="tab" type="button" aria-selected={on} onClick={() => h.setMostrarTodas(todas)} style={on ? BLANCO : undefined}
                      className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold', on ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>
                      {t}{on && !h.isLoading && <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-black text-slate-950">{total}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            <button type="button" onClick={() => (buscando ? cerrarBuscar() : setBuscar(true))} aria-label={buscando ? 'Cerrar búsqueda' : 'Buscar venta'} title={buscando ? 'Cerrar búsqueda' : 'Buscar venta'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#252526] text-slate-300 hover:bg-[#313131]">
              {buscando ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>
          </div>

          {/* Lo cobrado en la vista y, a su lado, cuánto fue en efectivo y cuánto con tarjeta. */}
          <div className="flex items-end justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="text-[13px] text-slate-400">{h.filtro ? `Cobrado en ${total} ${total === 1 ? 'venta' : 'ventas'}` : h.mostrarTodas ? 'Cobrado en los últimos turnos' : 'Cobrado en este turno'}</p>
              <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-emerald-400">{qq(suma())}</p>
            </div>
            <div className="shrink-0 space-y-0.5 pb-1 text-right text-[13px] font-semibold tabular-nums text-slate-200">
              {(['Efectivo', 'Tarjeta', 'Consumo Interno'] as const).map((m) => {
                const n = suma(m), I = iconoMetodo(m);
                return n > 0 || m !== 'Consumo Interno' ? <p key={m} className="flex items-center justify-end gap-1.5" aria-label={m}><I className={cn('h-4 w-4', m === 'Tarjeta' ? 'text-sky-400' : m === 'Efectivo' ? 'text-emerald-400' : 'text-violet-400')} />{qq(n)}</p> : null;
              })}
            </div>
          </div>

          <h3 className="px-1 text-[12.5px] font-medium text-slate-500">{h.filtro ? 'Resultados' : 'Ventas cobradas'}</h3>
          {h.isLoading ? (
            <div className="grid flex-1 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
          ) : h.errorPagos ? (
            <div className="flex min-h-[220px] flex-1 flex-col"><Ilustracion compacto icono={<History className="h-7 w-7" />} tono="rose" titulo="No se pudo cargar el historial" texto={h.errorPagos.message} /></div>
          ) : lista.length === 0 ? (
            <div className="flex min-h-[220px] flex-1 flex-col">
              <Ilustracion compacto icono={<History className="h-7 w-7" />} tono="sky" titulo={h.filtro ? 'Ninguna venta coincide' : h.mostrarTodas ? 'No hay ventas cobradas' : 'Sin ventas cobradas en este turno'}
                texto={!h.mostrarTodas && !h.filtro ? 'Toca Todas para ver los turnos anteriores.' : undefined} />
            </div>
          ) : (
            <ul className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1">
              {lista.map((v) => {
                const [et, ec] = estadoVenta(v), on = elegida?.ventaDocId === v.ventaDocId;
                return (
                  <li key={v.ventaDocId}>
                    <button type="button" onClick={() => setElegidaId(v.ventaDocId)} aria-pressed={on}
                      className={cn('flex w-full items-center gap-4 rounded-[18px] px-4 py-3 text-left transition-colors', on ? 'bg-sky-500/10 ring-1 ring-inset ring-sky-500/60' : 'hover:bg-[#252526]')}>
                      <ReceiptText className="h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.75} />
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[15px] font-semibold text-slate-100">{v.clienteNombre}</span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{[`#${v.idVenta}`, cuandoPago(v.pagos[0]?.fecha), `${v.pagos.length} ${v.pagos.length === 1 ? 'pago' : 'pagos'}`].join(' · ')}</span>
                      </span>
                      <span className="shrink-0 text-right leading-tight">
                        <span className="block text-[15px] font-bold tabular-nums text-emerald-400">+{qq(v.totalPagadoPeriodo)}</span>
                        <span className={cn('mt-0.5 block text-[12px]', ec)}>{et}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {total > lista.length && (
                <li className="pt-2">
                  <button type="button" onClick={() => h.setItemsPerPage(h.itemsPerPage + PASO)} className="h-10 w-full rounded-full bg-[#252526] text-[13.5px] font-semibold text-sky-400 hover:bg-[#313131]">
                    Ver {Math.min(PASO, total - lista.length)} más
                  </button>
                </li>
              )}
            </ul>
          )}
        </section>

        <section className="flex flex-col overflow-y-auto rounded-[22px] bg-[#1e1e1e] p-6 lg:h-[calc(100dvh-12.5rem)]">
          {elegida ? (
            <DetalleVentaEscritorio v={elegida} onAnular={() => h.setVentaAAnular(elegida)} onCambiar={(pago) => h.setPagoACambiar({ pago, ventaDocId: elegida.ventaDocId })} />
          ) : (
            <Ilustracion icono={<ReceiptText className="h-9 w-9" />} tono="sky" titulo="Elige una venta" texto="Toca una venta de la izquierda para ver sus productos y sus pagos." />
          )}
        </section>
      </div>

      <AnularVentaDividido v={h.ventaAAnular} ocupado={h.procesandoAccion} onCerrar={() => h.setVentaAAnular(null)} onConfirmar={h.confirmarAnulacion} />
      <CambiarMetodoDividido pago={h.pagoACambiar?.pago ?? null} ocupado={h.procesandoCambioMetodo} onCerrar={() => h.setPagoACambiar(null)} onConfirmar={h.confirmarCambioMetodo} />
    </div>
  );
}
