'use client';

import React, { useEffect, useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowRightLeft, History, Trash2 } from '@/components/movil/iconos';
import { PermissionGuard } from '@/components/permission-guard';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { HojaMovil } from '@/components/movil/hoja';
import { Vacio } from '@/components/movil/vacio';
import { EsqueletoLista } from '@/components/movil/esqueleto';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaPlana } from '@/components/movil/monto-grande';
import { toDate } from '@/lib/firebase/servicios/utils';
import { useHistorialVentas, type PagoConDocId, type VentaAgrupada } from '@/app/dashboard/historial-ventas/_hooks/use-historial-ventas';
import { PaginaHoja } from './comun';

const PASO = 10;
const cuando = (f: unknown) => {
  const d = toDate(f);
  return `${isToday(d) ? 'Hoy' : isYesterday(d) ? 'Ayer' : format(d, 'd MMM', { locale: es })} ${format(d, 'h:mm a')}`;
};
const estado = (v: VentaAgrupada): [string, string] =>
  v.estadoVenta === 'credito' ? ['Crédito', 'text-[#B26A00]']
    : v.estadoVenta === 'abierta' || v.saldoActual > 0 ? ['Abierta', 'text-[#0B7C77]']
      : v.fueCredito ? ['Pagada (crédito)', 'text-[#1F8A4C]'] : ['Pagada', 'text-[#1F8A4C]'];

/**
 * Historial de ventas del teléfono: Turno actual / Todas, lupa y las ventas cobradas en filas; un toque abre la venta
 * con sus productos y todos sus pagos. Usa el hook del escritorio; solo está montado mientras la hoja está abierta.
 */
export function HojaHistorialVentas({ open, onOpenChange, desdeUrl }: { open: boolean; onOpenChange: (o: boolean) => void; /** Abre la venta de `?ventaId=` (página /historial-ventas). */ desdeUrl?: boolean }) {
  const [usada, setUsada] = useState(open);
  // Al cerrar se desmonta tras la animación: deja de escuchar pagos y ventas mientras está cerrado.
  useEffect(() => {
    if (open) { setUsada(true); return; }
    const t = setTimeout(() => setUsada(false), 400);
    return () => clearTimeout(t);
  }, [open]);
  return usada ? <Historial open={open} onOpenChange={onOpenChange} desdeUrl={desdeUrl} /> : null;
}

function Historial({ open, onOpenChange, desdeUrl }: { open: boolean; onOpenChange: (o: boolean) => void; desdeUrl?: boolean }) {
  const h = useHistorialVentas();
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  // Se lee de la lista viva: tras cambiar un método se ve al momento y, si la venta se anula, la página se cierra sola.
  // Auditoría enlaza con el número de venta y Control de pagos con el id del documento: sirve cualquiera.
  const abierta = h.ventasAgrupadas.find((v) => v.ventaDocId === abiertaId || String(v.idVenta) === abiertaId) ?? null;
  const setAbierta = (v: VentaAgrupada | null) => setAbiertaId(v?.ventaDocId ?? null);
  // «Ver venta completa» desde otras pantallas llega con ?ventaId=: se busca en todos los turnos y se abre.
  useEffect(() => {
    const id = desdeUrl ? new URLSearchParams(window.location.search).get('ventaId') : null;
    if (id) { h.setMostrarTodas(true); setAbiertaId(id); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pc = h.pagoACambiar?.pago, va = h.ventaAAnular;
  const ocupado = h.procesandoAccion || h.procesandoCambioMetodo;
  const capa = <CapaConfirmar va={va} pc={pc} ocupado={ocupado} onConfirmar={va ? h.confirmarAnulacion : h.confirmarCambioMetodo}
    onCancelar={() => { h.setVentaAAnular(null); h.setPagoACambiar(null); }} />;
  const [buscando, setBuscando] = useState(!!h.filtro);
  // En el teléfono no hay paginación: de 10 en 10 con «Ver más».
  useEffect(() => { h.setItemsPerPage(PASO); }, [h.mostrarTodas, h.filtro]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = h.ventasPaginadas;
  const total = h.ventasAgrupadas.length;

  return (
    <HojaMovil open={open} onOpenChange={(o) => { if (!o) setAbierta(null); onOpenChange(o); }} titulo="Historial de ventas" altoFijo="90dvh" capa={capa} bloqueada={ocupado}
      pagina={abierta ? {
        contenido: <DetalleVenta v={abierta} onAtras={() => setAbierta(null)} onAnular={() => h.setVentaAAnular(abierta)}
          onCambiar={(pago) => h.setPagoACambiar({ pago, ventaDocId: abierta.ventaDocId })} />,
        onAtras: () => setAbierta(null),
      } : undefined}>
      <div className="flex-1 flex flex-col">
        <div className="flex items-center gap-2">
          <div className="flex-1 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
            {([[false, 'Turno actual'], [true, 'Todas']] as const).map(([todas, t]) => {
              const activo = h.mostrarTodas === todas;
              return (
                <button key={t} type="button" onClick={() => h.setMostrarTodas(todas)}
                  className={cn('h-9 rounded-full inline-flex items-center justify-center gap-2 text-[14.5px] font-semibold transition', activo ? 'bg-white text-[#14284B] shadow-[0_1px_3px_rgba(20,40,75,0.12)]' : 'text-[#5A6B85]')}>
                  {t}
                  {activo && !h.isLoading && <span className="min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black tabular-nums bg-[#14284B] text-white">{total}</span>}
                </button>
              );
            })}
          </div>
          {!buscando && <BotonLupa onClick={() => setBuscando(true)} />}
        </div>
        {buscando && <CampoLupa className="mt-3" valor={h.filtro} onCambio={h.setFiltro} placeholder="# de venta, # de pago o cliente" onCerrar={() => setBuscando(false)} />}

        {h.isLoading ? <EsqueletoLista className="mt-1" />
          : h.errorPagos ? <Vacio icono={History} titulo="No se pudo cargar el historial" texto={h.errorPagos.message} />
          : lista.length === 0 ? (
            <Vacio icono={History} titulo={h.filtro ? 'Ninguna venta coincide' : h.mostrarTodas ? 'No hay ventas cobradas' : 'Sin ventas cobradas en este turno'}
              texto={!h.mostrarTodas && !h.filtro ? 'Toque Todas para ver los turnos anteriores.' : undefined} />
          ) : (
            <>
              <div className="mt-3 divide-y divide-[#EEF1F6]">
                {lista.map((v) => {
                  const [et, ec] = estado(v);
                  return (
                    <button key={v.ventaDocId} type="button" onClick={() => setAbierta(v)} className="w-full flex items-center gap-4 py-3 text-left active:opacity-60">
                      <span className="flex-1 min-w-0 leading-tight">
                        <span className="block text-[16px] font-semibold truncate">{v.clienteNombre}</span>
                        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">
                          {[`#${v.idVenta}`, cuando(v.pagos[0]?.fecha), `${v.pagos.length} ${v.pagos.length === 1 ? 'pago' : 'pagos'}`].join(' · ')}
                        </span>
                      </span>
                      <span className="text-right leading-tight shrink-0">
                        <span className="block text-[16px] font-bold tabular-nums text-[#1F8A4C]">+{q(v.totalPagadoPeriodo)}</span>
                        <span className={cn('block text-[12.5px] mt-0.5', ec)}>{et}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {total > lista.length && (
                <button type="button" onClick={() => h.setItemsPerPage(h.itemsPerPage + PASO)} className="mt-4 w-full h-11 shrink-0 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
                  Ver {Math.min(PASO, total - lista.length)} más
                </button>
              )}
            </>
          )}
      </div>
    </HojaMovil>
  );
}

/** Una venta: lo cobrado y su estado arriba; los productos de la cuenta; y cada pago con hora, forma, turno y lo que saldó. */
function DetalleVenta({ v, onAtras, onAnular, onCambiar }: { v: VentaAgrupada; onAtras: () => void; onAnular: () => void; onCambiar: (p: PagoConDocId) => void }) {
  return (
    <PaginaHoja atras="Historial" titulo={`Venta #${v.idVenta}`} onAtras={onAtras}>
      <CuerpoVenta v={v} onAnular={onAnular} onCambiar={onCambiar} />
    </PaginaHoja>
  );
}

/** El contenido de una venta (también lo usa la hoja «Ver venta completa»); sin acciones, queda solo de consulta. */
export function CuerpoVenta({ v, onAnular, onCambiar }: { v: VentaAgrupada; onAnular?: () => void; onCambiar?: (p: PagoConDocId) => void }) {
  const [et, ec] = estado(v);
  const productos = v.ventaOriginal?.detalles || [];
  return (
      <div className="space-y-5">
        <div className="text-center">
          <p className="text-[14px] text-[#5A6B85] truncate">{v.clienteNombre}</p>
          <p className="text-[36px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]">{q(v.ventaTotal)}</p>
          <p className={cn('mt-1 text-[13.5px] font-semibold', ec)}>{et}{v.saldoActual > 0 ? ` · debe ${q(v.saldoActual)}` : ''}</p>
        </div>

        {productos.length > 0 && (
          <section>
            <h3 className="text-[13px] font-medium text-[#5A6B85]">Productos</h3>
            <div className="divide-y divide-[#EEF1F6]">
              {productos.map((d) => (
                <div key={d.idDetalle} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{d.nombreProducto}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums">
                      {d.cantidad} × {q(d.precioUnitario || 0)}
                      {d.precioOriginal && d.precioOriginal > (d.precioUnitario || 0) ? <s className="ml-1.5">{q(d.precioOriginal)}</s> : null}
                    </span>
                  </span>
                  <span className="shrink-0 text-[15.5px] font-bold tabular-nums">{q(d.subtotal || 0)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="text-[13px] font-medium text-[#5A6B85]">Pagos</h3>
          <div className="divide-y divide-[#EEF1F6]">
            {v.pagos.map((p) => (
              <div key={p.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold">Pago #{p.idPago} · {p.metodoPago}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{[cuando(p.fecha), p.turnoLabel].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="shrink-0 text-[15.5px] font-bold tabular-nums text-[#1F8A4C]">+{q(p.montoTotalPagado || 0)}</span>
                </div>
                {(p.itemsSaldados || []).length > 0 && (
                  <p className="mt-1 text-[12.5px] text-[#5A6B85] leading-snug">
                    {p.itemsSaldados.map((i) => `${i.nombreProducto}${i.cantidad && i.cantidad > 1 ? ` × ${i.cantidad}` : ''} ${q(i.montoAplicado || 0)}`).join(' · ')}
                  </p>
                )}
                {onCambiar && p.metodoPago !== 'Consumo Interno' && (
                  <PermissionGuard permission="ventas.anular">
                    <button type="button" onClick={() => onCambiar(p)}
                      className="mt-2 h-8 px-3.5 rounded-full bg-[#F1F4F8] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
                      <ArrowRightLeft className="h-3.5 w-3.5" /> Cambiar a {p.metodoPago === 'Efectivo' ? 'Tarjeta' : 'Efectivo'}
                    </button>
                  </PermissionGuard>
                )}
              </div>
            ))}
          </div>
          <FilaPlana t="Total pagado" v={q(v.totalPagadoPeriodo)} fuerte />
        </section>

        {onAnular && <PermissionGuard permission="ventas.anular">
          <button type="button" onClick={onAnular}
            className="w-full h-12 rounded-full bg-[#FBE3E0] inline-flex items-center justify-center gap-2 text-[15px] font-bold text-[#C0392B] active:opacity-70">
            <Trash2 className="h-[18px] w-[18px]" /> Anular venta
          </button>
        </PermissionGuard>}
      </div>
  );
}

/** Confirmación encima de la hoja para anular la venta (`va`) o cambiar la forma de un pago (`pc`). */
export function CapaConfirmar({ va, pc, ocupado, onConfirmar, onCancelar }: {
  va: VentaAgrupada | null; pc?: PagoConDocId | null; ocupado: boolean; onConfirmar: () => void; onCancelar: () => void;
}) {
  if (!va && !pc) return null;
  const nuevo = pc?.metodoPago === 'Efectivo' ? 'Tarjeta' : 'Efectivo';
  return (
    <div className="absolute inset-0 z-10 rounded-t-[inherit] bg-white/95 flex flex-col items-center justify-center text-center px-8 gap-3">
      <p className="text-[18px] font-bold">{va ? `¿Anular la venta #${va.idVenta}?` : `¿Cambiar el pago #${pc!.idPago} a ${nuevo}?`}</p>
      <p className="text-[14.5px] text-[#5A6B85] leading-snug">
        {va ? <>Se descuentan <b className="text-[#C0392B] tabular-nums">{q(va.totalPagadoPeriodo)}</b> de la caja y los productos vuelven al inventario. No se puede deshacer.</>
          : <>El pago de <b className="text-[#14284B] tabular-nums">{q(pc!.montoTotalPagado || 0)}</b> pasa de {pc!.metodoPago} a {nuevo}.</>}
      </p>
      <button type="button" disabled={ocupado} onClick={onConfirmar}
        className={cn('mt-2 w-full h-[52px] rounded-full text-white text-[16px] font-bold active:scale-[0.98] transition disabled:opacity-60', va ? 'bg-[#C0392B]' : 'bg-[#0B7C77]')}>
        {ocupado ? (va ? 'Anulando…' : 'Cambiando…') : va ? 'Anular venta' : `Cambiar a ${nuevo}`}
      </button>
      <button type="button" disabled={ocupado} onClick={onCancelar} className="h-11 text-[15px] font-semibold text-[#5A6B85]">Cancelar</button>
    </div>
  );
}
