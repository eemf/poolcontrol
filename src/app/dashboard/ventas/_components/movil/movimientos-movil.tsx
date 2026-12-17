'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { History } from '@/components/movil/iconos';
import { CreditCard, Gift, HandCoins, ReceiptText, ShoppingBag, Trash2, Wallet, XCircle, Zap, type LucideIcon as Icon } from '@/components/movil/iconos';
import { format, isThisYear, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { ItemMovimientoPOS, MovimientoRecientePOS, TipoMovimientoPOS } from '../../_types/movimiento-pos';
import type { DetalleVenta } from '@/lib/tipos';
import { fecha, PaginaHoja } from './comun';
import { FilaPlana } from '@/components/movil/monto-grande';
import { CuentasAbonadas, useCuentasAbonadas } from './detalle-abono';
import { DetalleTraslado } from './detalle-traslado';
import { doc, getDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';

// Cada tipo: icono Lucide y color (verde azulado venta, verde pago, ámbar abono, rojo baja, violeta consumo).
const TIPO: Record<TipoMovimientoPOS, [Icon, string]> = {
  venta_rapida: [Zap, '#0B7C77'],
  venta_creada: [ReceiptText, '#0B7C77'],
  productos_agregados: [ShoppingBag, '#0B7C77'],
  pago: [Wallet, '#1F8A4C'],
  abono: [HandCoins, '#B26A00'],
  item_eliminado: [Trash2, '#C0392B'],
  consumo_interno: [Gift, '#6B4FBB'],
  venta_anulada: [XCircle, '#C0392B'],
};
export const tipo = (t: TipoMovimientoPOS): [Icon, string] => TIPO[t] ?? [ReceiptText, '#8A97AB'];
// Las mismas tintas como clases fijas, para que el modo oscuro del teléfono las cambie por su versión clara.
const TINTA: Record<string, string> = {
  '#0B7C77': 'text-[#0B7C77]', '#1F8A4C': 'text-[#1F8A4C]', '#B26A00': 'text-[#B26A00]',
  '#C0392B': 'text-[#C0392B]', '#6B4FBB': 'text-[#6B4FBB]', '#8A97AB': 'text-[#8A97AB]',
};

/** Qué pasó, en pocas palabras (el título completo repite el número de venta, que ya va aparte). */
export const accion = (m: MovimientoRecientePOS) => {
  const t = m.titulo;
  if (/^Pago/i.test(t)) return 'Pago';
  if (/^Abono/i.test(t)) return 'Abono';
  if (/^Edición/i.test(t)) return 'Productos agregados';
  if (/^Nueva venta/i.test(t)) return 'Venta nueva';
  if (/trasladada a crédito/i.test(t)) return 'Pasó a crédito';
  const suc = t.match(/^Cuenta trasladada a (.+)/i);
  if (suc) return `Trasladada a ${suc[1]}`;
  // Solo palabras sueltas antes del número: «Venta Rápida #5974» no debe perder la «a» final.
  return t.replace(/\s+(?:(?:en|a|de)\s+)?(?:la\s+)?(?:venta|cuenta)?\s*#\d+/i, '').trim() || t;
};

/** Día de un movimiento para agruparlos: Hoy, Ayer o la fecha con palabras. */
export const dia = (f: Date) => isToday(f) ? 'Hoy' : isYesterday(f) ? 'Ayer' : format(f, isThisYear(f) ? "EEEE d 'de' MMMM" : "d 'de' MMMM yyyy", { locale: es });

/**
 * Lo último que se hizo en ventas, agrupado por día: cada fila dice qué pasó, con quién y cuánto.
 * Tocar una abre su detalle (artículos, método, usuario y hora exacta) como página de la misma hoja.
 */
export function Movimientos({ abierta, onCerrar, lista }: { abierta: boolean; onCerrar: () => void; lista: MovimientoRecientePOS[] }) {
  const [elegido, setElegido] = useState<MovimientoRecientePOS | null>(null);
  useEffect(() => { if (!abierta) setElegido(null); }, [abierta]);
  // Al volver del detalle, la lista regresa a donde estaba (la hoja la vuelve a montar desde arriba).
  const ancla = useRef<HTMLDivElement>(null);
  const posicion = useRef(0);
  const scroller = () => ancla.current?.closest('.overflow-y-auto') as HTMLElement | null;
  const abrir = (m: MovimientoRecientePOS) => { posicion.current = scroller()?.scrollTop ?? 0; setElegido(m); };
  useLayoutEffect(() => { if (!elegido) { const el = scroller(); if (el) el.scrollTop = posicion.current; } }, [elegido]);
  useEffect(() => { if (!abierta) posicion.current = 0; }, [abierta]);
  const grupos: [string, MovimientoRecientePOS[]][] = [];
  for (const m of lista) {
    const d = dia(fecha(m.fecha));
    const g = grupos[grupos.length - 1];
    if (g && g[0] === d) g[1].push(m); else grupos.push([d, [m]]);
  }
  return (
    <HojaMovil open={abierta} onOpenChange={(o) => { if (elegido) setElegido(null); else if (!o) onCerrar(); }} titulo="Movimientos" altoFijo="78dvh"
      pagina={elegido ? { alto: 'contenido', onAtras: () => setElegido(null), contenido: <DetalleMovimiento m={elegido} onAtras={() => setElegido(null)} /> } : undefined}>
      <div ref={ancla} className="hidden" />
      {lista.length === 0 ? (
        <Vacio icono={History} titulo="Aún no hay movimientos" texto="Aquí aparecen las ventas, pagos y abonos del turno." />
      ) : grupos.map(([d, ms]) => (
        <section key={d}>
          <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB] first-letter:uppercase">{d}</h3>
          {/* Línea de tiempo: la hora en dos pisos a la izquierda, el ícono del tipo en su color sobre el riel, qué pasó
              y con quién (sin cortar el texto), y el monto a la derecha (verde con «+» si entra a caja). */}
          <ol className="pt-1">
            {ms.map((m, i) => {
              const entra = m.tipo === 'pago' || m.tipo === 'abono';
              const [I0, color] = tipo(m.tipo);
              const I = /crédito/i.test(m.titulo) ? CreditCard : I0;
              const f = fecha(m.fecha);
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => abrir(m)} className="w-full flex gap-3 text-left rounded-xl active:bg-[#F4F7FB]">
                    <span className="w-[44px] shrink-0 text-right leading-none pt-[3px]">
                      <span className="block text-[14px] font-bold tabular-nums">{format(f, 'h:mm')}</span>
                      <span className="block text-[11px] text-[#8A97AB] mt-0.5">{format(f, 'a')}</span>
                    </span>
                    <span className="relative flex w-5 shrink-0 justify-center">
                      {i > 0 && <span className="absolute top-0 h-1 w-0.5 bg-[#DCE3EE]" />}
                      {i < ms.length - 1 && <span className="absolute top-6 bottom-0 w-0.5 bg-[#DCE3EE]" />}
                      <span className={cn('relative mt-1 grid h-5 w-5 place-items-center', TINTA[color])}><I className="h-4 w-4" strokeWidth={2} /></span>
                    </span>
                    <span className="flex flex-1 min-w-0 items-start justify-between gap-2 pb-4 leading-tight">
                      <span className="min-w-0 break-words">
                        <span className="block text-[15px] font-semibold">{accion(m)}</span>
                        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{[m.clienteNombre, m.idVenta ? `#${m.idVenta}` : null].filter(Boolean).join(' · ')}</span>
                      </span>
                      {m.montoTotal ? <span className={cn('shrink-0 text-[15px] font-bold tabular-nums', entra && 'text-[#1F8A4C]')}>{entra ? '+' : ''}{q(m.montoTotal)}</span> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </HojaMovil>
  );
}

/**
 * Detalle de un movimiento: encabezado centrado con lo que pasó y el monto; debajo, como parte principal, la descripción
 * o los artículos; y al final fecha, método y usuario en una fila de tres casillas pequeñas.
 */
function DetalleMovimiento({ m, onAtras }: { m: MovimientoRecientePOS; onAtras: () => void }) {
  const entra = m.tipo === 'pago' || m.tipo === 'abono';
  const f = fecha(m.fecha);
  const datos = ([
    ['Hora', format(f, 'h:mm a'), format(f, 'EEE d MMM', { locale: es }).replace('.', '')],
    ['Método', m.metodoPago],
    ['Promoción', m.promocionNombre],
    ['Hecho por', m.usuarioNombre],
  ] as [string, string | undefined, string?][]).filter(([, v]) => !!v) as [string, string, string?][];
  const totalItems = (m.items || []).reduce((t, i) => t + (i.subtotal ?? 0), 0);
  const items = m.items && m.items.length > 0;
  const texto = m.descripcion || m.titulo;
  // Abono general o cortesía de varias cuentas: las filas son las ventas, no productos.
  const reparto = !!items && m.items!.every((i) => /^Venta #/.test(i.nombre));
  const cuenta = useCuentaDelPago(m);
  const abonadas = useCuentasAbonadas(m);
  const cliente = m.clienteNombre || abonadas?.find((c) => c.cliente)?.cliente;
  const filas = completarFilas(m.items || [], cuenta?.detalles);
  return (
    <PaginaHoja atras="Movimientos" titulo="Detalle" onAtras={onAtras}>
      <div className="pt-1 pb-3 text-center">
        <p className="text-[15px] font-semibold text-[#5A6B85]">{accion(m)}</p>
        {m.montoTotal ? (
          <p className={cn('mt-0.5 text-[40px] leading-none font-extrabold tabular-nums tracking-[-0.03em]', entra && 'text-[#1F8A4C]')}>{entra ? '+' : ''}{q(m.montoTotal)}</p>
        ) : null}
        <p className="mt-2 text-[14px] text-[#8A97AB]">
          {[cliente, m.idVenta && !reparto && m.tipo !== 'abono' ? `Venta #${m.idVenta}` : null, m.montoTotal && !entra && !m.trasladoId ? 'total de la venta' : null].filter(Boolean).join(' · ')}
        </p>
        {cuenta && (
          <span className={cn('mt-2.5 inline-flex rounded-full px-3 py-1 text-[13px] font-semibold', cuenta.saldo < 0.01 ? 'bg-[#E4F4EA] text-[#1F8A4C]' : 'bg-[#FDF0D8] text-[#B26A00]')}>
            {cuenta.saldo < 0.01 ? (cuenta.actual ? 'La venta ya está pagada' : 'Venta liquidada') : `${cuenta.actual ? 'Hoy la venta debe' : 'Pago parcial · quedaron'} ${q(cuenta.saldo)}`}
          </span>
        )}
      </div>

      {/* Lo principal: los artículos del movimiento o, si no tiene, su descripción completa. */}
      {m.trasladoId ? (
        <DetalleTraslado id={m.trasladoId} />
      ) : abonadas && abonadas.length > 0 ? (
        <CuentasAbonadas cuentas={abonadas} />
      ) : items ? (
        <section>
          <div className="divide-y divide-[#EEF1F6]">
            {filas.map((i, k) => {
              const pago = m.tipo === 'pago';
              // Bajo el nombre: en pagos, si el producto quedó pagado o con saldo; en lo demás, sus unidades.
              const estado = pago && i.saldoItem !== undefined
                ? (i.saldoItem > 0.009 ? [`Saldo ${q(i.saldoItem)}`, 'text-[#B26A00]'] : ['Pagado', 'text-[#1F8A4C]'])
                : !reparto && i.cantidad > 0 ? [`${i.cantidad} ${i.cantidad === 1 ? 'unidad' : 'unidades'}`, 'text-[#8A97AB]'] : null;
              // Bajo el monto: cantidad × precio.
              const precio = !reparto && i.cantidad > 0 && i.precioUnitario !== undefined ? `${i.cantidad} × ${q(i.precioUnitario)}` : null;
              return (
                <div key={k} className="flex items-center gap-3 py-2.5">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold break-words">{i.nombre}</span>
                    {estado && <span className={cn('block mt-0.5 text-[12.5px] font-medium', estado[1])}>{estado[0]}</span>}
                  </span>
                  <span className="shrink-0 text-right leading-tight">
                    {i.subtotal !== undefined && <span className="block text-[15px] font-bold tabular-nums">{q(i.subtotal)}</span>}
                    {precio && <span className="block mt-0.5 text-[12.5px] text-[#8A97AB] tabular-nums">{precio}</span>}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Pago: cuánto era la cuenta, cuánto se pagó y cuánto quedó. */}
          {m.tipo === 'pago' && cuenta && !cuenta.actual && cuenta.total !== undefined ? (
            <div>
              <FilaPlana t="Total de la venta" v={q(cuenta.total)} />
              <FilaPlana t="Pagado en este movimiento" v={q(totalItems)} clase="text-[#1F8A4C]" />
              <FilaPlana t={cuenta.saldo < 0.01 ? 'Venta liquidada' : 'Quedó pendiente'} v={q(cuenta.saldo)} clase={cuenta.saldo < 0.01 ? 'text-[#1F8A4C]' : 'text-[#B26A00]'} fuerte />
            </div>
          ) : totalItems > 0 ? (
            <FilaPlana t={m.tipo === 'productos_agregados' ? 'Agregado en este movimiento' : reparto ? (m.tipo === 'abono' ? 'Abonado' : 'Liquidado') : m.tipo === 'pago' ? 'Pagado' : 'Total'} v={q(totalItems)} fuerte />
          ) : null}
        </section>
      ) : texto ? (
        <p className="py-2 text-center text-[16px] font-medium leading-snug break-words">{texto}</p>
      ) : null}

      {datos.length > 0 && (
        <dl className={cn('mt-3 grid gap-2', datos.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
          {datos.map(([t, v, sub]) => (
            <div key={t} className="py-1 min-w-0">
              <dt className="text-[11.5px] text-[#8A97AB]">{t}</dt>
              <dd className="text-[13.5px] font-semibold leading-tight break-words">{v}</dd>
              {sub && <dd className="text-[11.5px] text-[#8A97AB] first-letter:uppercase">{sub}</dd>}
            </div>
          ))}
        </dl>
      )}
    </PaginaHoja>
  );
}

/**
 * Estado de la cuenta de un pago: lo guardado en el registro (total y saldo que quedó) o, en pagos anteriores que no lo
 * guardaron, el saldo de hoy leído de la cuenta (`actual`).
 */
function useCuentaDelPago(m: MovimientoRecientePOS): { total?: number; saldo: number; actual: boolean; detalles?: DetalleVenta[] } | null {
  const firestore = useFirestore();
  const { sucursalId } = useSucursal();
  const [hoy, setHoy] = useState<{ total?: number; saldo: number; detalles?: DetalleVenta[] } | null>(null);
  const guardado = m.saldoRestante !== undefined;
  useEffect(() => {
    setHoy(null);
    if (m.tipo !== 'pago' || guardado || !m.ventaDocId || !firestore || !sucursalId) return;
    let vivo = true;
    getDoc(doc(firestore, `sucursales/${sucursalId}/ventas`, m.ventaDocId))
      .then((d) => { if (vivo && d.exists()) setHoy({ total: d.data().total, saldo: Number(d.data().saldo) || 0, detalles: d.data().detalles }); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [m.id, m.tipo, m.ventaDocId, guardado, firestore, sucursalId]);
  if (m.tipo !== 'pago') return null;
  if (guardado) return { total: m.totalCuenta, saldo: m.saldoRestante!, actual: false };
  return hoy ? { ...hoy, actual: true } : null;
}

/**
 * Pagos anteriores que no guardaron cantidad, precio ni saldo por producto: se completan con los productos de la
 * cuenta (mismo nombre, cada uno una sola vez). El saldo es el de hoy.
 */
function completarFilas(items: ItemMovimientoPOS[], detalles?: DetalleVenta[]): ItemMovimientoPOS[] {
  if (!detalles?.length) return items;
  const libres = [...detalles];
  return items.map((i) => {
    if (i.cantidad > 0 && i.saldoItem !== undefined) return i;
    const k = libres.findIndex((d) => d.nombreProducto === i.nombre);
    if (k < 0) return i;
    const [d] = libres.splice(k, 1);
    return { ...i, cantidad: i.cantidad || d.cantidad, precioUnitario: i.precioUnitario ?? d.precioUnitario, totalItem: i.totalItem ?? d.subtotal, saldoItem: i.saldoItem ?? (Number(d.saldo) || 0) };
  });
}
