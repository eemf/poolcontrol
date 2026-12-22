'use client';

import React from 'react';
import { collection, query, where } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useCollection, useMemoFirebase } from '@/firebase';
import { HojaMovil } from '@/components/movil/hoja';
import { EsqueletoLista } from '@/components/movil/esqueleto';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { Pago } from '@/lib/tipos';
import { LISTA } from '@/components/movil/campos';

/** Registro del cuadre semanal que se abre en detalle (el mismo que la fila, con el documento original en `raw`). */
export type RegistroDetalle = { tipo: string; titulo: string; sub: string; monto: number; marcado: boolean; entra: boolean; raw?: any };

export const fechaLarga = (x: any) => {
  const t = x?.toDate ? format(x.toDate(), "EEEE d 'de' MMMM, h:mm a", { locale: es }) : '';
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const hora = (x: any) => (x?.toDate ? format(x.toDate(), 'd MMM · h:mm a', { locale: es }) : '');

function Linea({ t, v, fuerte, clase }: { t: string; v?: React.ReactNode; fuerte?: boolean; clase?: string }) {
  if (v === undefined || v === null || v === '') return null;
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 border-b border-[#EEF1F6] last:border-0">
      <span className={cn('text-[14px]', fuerte ? 'font-semibold' : 'text-[#5A6B85]')}>{t}</span>
      <span className={cn('text-right text-[14.5px] tabular-nums break-words', fuerte ? 'font-bold' : 'font-semibold', clase)}>{v}</span>
    </div>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="pb-1 text-[13px] font-medium text-[#5A6B85]">{titulo}</h3>
      <div className={LISTA}>{children}</div>
    </section>
  );
}

/** Artículos con cantidad, costo unitario y subtotal (compras, traslados de mercancía y cuentas trasladadas). */
function Articulos({ titulo, items }: { titulo: string; items: Articulo[] }) {
  if (!items.length) return null;
  return (
    <Grupo titulo={`${titulo} (${items.length})`}>
      {items.map((i, k) => (
        <div key={k} className="flex items-baseline gap-3 py-2.5 border-b border-[#E3E9F4] last:border-0">
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[15px] font-semibold break-words">
              {i.cantidad !== undefined && <span className="font-medium text-[#8A97AB] tabular-nums">{i.cantidad}× </span>}{i.nombre}
            </span>
            {(i.unitario !== undefined || i.nota) && <span className="block text-[12.5px] text-[#8A97AB]">{i.nota ?? `${q(i.unitario!)} c/u`}</span>}
          </span>
          <span className="text-[15px] font-semibold tabular-nums">{q(i.total)}</span>
        </div>
      ))}
    </Grupo>
  );
}

/** Pagos con tarjeta hechos durante el turno del cierre (misma consulta en móvil y escritorio). */
export function usePagosTarjeta(firestore: any, sucursalId: string, inicio: any, fin: any) {
  const consulta = useMemoFirebase(() => (firestore && sucursalId && inicio && fin
    ? query(collection(firestore, `sucursales/${sucursalId}/pagos`), where('fecha', '>=', inicio), where('fecha', '<=', fin), where('metodoPago', '==', 'Tarjeta'))
    : null), [firestore, sucursalId, inicio, fin]);
  return useCollection<Pago>(consulta);
}

function PagosTarjeta({ firestore, sucursalId, inicio, fin }: { firestore: any; sucursalId: string; inicio: any; fin: any }) {
  const { data: pagos, isLoading } = usePagosTarjeta(firestore, sucursalId, inicio, fin);
  if (isLoading) return <EsqueletoLista filas={3} />;
  if (!pagos?.length) return <p className="text-center text-[14px] text-[#8A97AB] py-3">No hay pagos con tarjeta en este turno.</p>;
  return (
    <Grupo titulo={`Pagos con tarjeta (${pagos.length})`}>
      {pagos.map((p) => (
        <div key={p.id} className="flex items-baseline gap-3 py-2.5 border-b border-[#E3E9F4] last:border-0">
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[15px] font-semibold break-words">{p.clienteNombre || 'Sin cliente'}</span>
            <span className="block text-[12.5px] text-[#8A97AB]">Venta #{p.idVenta} · {hora(p.fecha)}</span>
          </span>
          <span className="text-[15px] font-semibold tabular-nums">{q(p.montoTotalPagado || 0)}</span>
        </div>
      ))}
    </Grupo>
  );
}

export type Fila = { t: string; v?: React.ReactNode; fuerte?: boolean; tono?: 'bueno' | 'malo' };
export type Articulo = { nombre: string; cantidad?: number; unitario?: number; total: number; nota?: string };
/** Lo que muestra el detalle de un registro: filas de datos, artículos o los pagos con tarjeta del turno. */
export type Bloque = { titulo: string; filas?: Fila[]; articulos?: Articulo[]; tarjeta?: { inicio: any; fin: any } };

export function bloquesRegistro(r: RegistroDetalle): Bloque[] {
  const d = r.raw || {};
  switch (r.tipo) {
    case 'ingresoEfectivo':
      return [{ titulo: 'Cierre de caja', filas: [
        { t: 'Efectivo inicial', v: q(d.efectivoInicial) }, { t: 'Mesas', v: q(d.totalIngresoMesas) }, { t: 'Venta de monedas', v: q(d.totalVentaMonedas) },
        { t: 'Consumo', v: q(d.totalVentaConsumo) }, { t: 'Tarjeta', v: d.pagosTarjeta ? q(d.pagosTarjeta) : undefined },
        { t: 'Efectivo esperado', v: q(d.efectivoEsperado) }, { t: 'Efectivo contado', v: q(d.efectivoFinalContado) },
        { t: 'Diferencia', v: d.diferencia ? q(d.diferencia) : undefined, tono: d.diferencia < 0 ? 'malo' : 'bueno' },
        { t: 'Queda para el siguiente turno', v: q(d.cajaSiguienteTurno) }, { t: 'Liquidado', v: q(d.totalLiquidado), fuerte: true },
      ] }];
    case 'ingresoTragamonedas':
      return [{ titulo: 'Cuadre de tragamonedas', filas: [
        { t: 'Máquinas', v: d.maquinas?.length || undefined },
        { t: 'Existencia siguiente', v: d.existenciaSiguiente !== undefined ? q(d.existenciaSiguiente) : undefined },
        { t: 'Ganancia a trasladar', v: q(d.gananciaATrasladar), fuerte: true },
      ] }];
    case 'ingresoTarjeta':
      return [{ titulo: 'Pagos con tarjeta', tarjeta: { inicio: d.inicioDelPeriodo, fin: d.fecha } }];
    case 'ingresoTraslado':
      return [{ titulo: 'Mercancía despachada', articulos: (d.items || []).map((i: any) => ({ nombre: i.nombreProducto, cantidad: i.cantidad, unitario: i.costoUnitario, total: i.costoTotal || i.cantidad * i.costoUnitario })) }];
    case 'compra':
      return [{ titulo: 'Artículos', articulos: (d.items || []).map((i: any) => ({ nombre: i.nombreProducto, cantidad: i.tipo === 'producto' ? i.cantidad : undefined, unitario: i.tipo === 'producto' ? i.costoUnitario : undefined, nota: i.tipo === 'producto' ? undefined : 'Gasto directo', total: (i.cantidad || 1) * (i.costoUnitario || 0) })) }];
    case 'gasto':
      return [{ titulo: 'Gasto', filas: [{ t: 'Descripción', v: d.descripcion }, { t: 'Categoría', v: d.categoria }, { t: 'Número', v: d.idGasto ? `#${d.idGasto}` : undefined }] }];
    case 'ingresoTrasladoCuenta':
    case 'egresoTrasladoCuenta':
      return [
        { titulo: 'Cuenta trasladada', filas: [
          { t: 'De', v: `${d.sucursalOrigenNombre} · cuenta #${d.idVentaOrigen}` }, { t: 'A', v: `${d.sucursalDestinoNombre} · cuenta #${d.idVentaDestino}` },
          { t: 'Monto trasladado', v: q(d.montoTrasladado) }, { t: 'Cobrado en destino', v: q(d.montoPagadoEnDestino) },
          { t: 'Ya liquidado', v: q(r.tipo === 'ingresoTrasladoCuenta' ? d.montoLiquidadoIngresoOrigen : d.montoLiquidadoEgresoDestino) },
          { t: 'Estado', v: d.estadoCobro === 'pagado' ? 'Pagada completa' : d.estadoCobro === 'parcial' ? 'Abono parcial' : 'Pendiente' },
        ] },
        { titulo: 'Productos', articulos: (d.detallesSnapshot || []).map((i: any) => ({ nombre: i.nombreProducto, cantidad: i.cantidad, unitario: i.precioUnitario, total: i.subtotal ?? i.cantidad * i.precioUnitario })) },
      ];
    default:
      return [];
  }
}
/** Si la fila solo decía la fecha, ya va en el encabezado; si dice más (gasto, sucursal), se muestra. */
export const SUB_VISIBLE = (tipo: string) => !['ingresoEfectivo', 'ingresoTragamonedas', 'ingresoTarjeta', 'ingresoTraslado', 'compra'].includes(tipo);
export const cuandoRegistro = (r: RegistroDetalle | null) => { const d = r?.raw || {}; return fechaLarga(d.fecha || d.fechaEnvio || d.fechaTraslado); };

function Contenido({ r, firestore, sucursalId }: { r: RegistroDetalle; firestore: any; sucursalId: string }) {
  return (
    <>
      {bloquesRegistro(r).map((b) => b.tarjeta ? <PagosTarjeta key={b.titulo} firestore={firestore} sucursalId={sucursalId} inicio={b.tarjeta.inicio} fin={b.tarjeta.fin} />
        : b.articulos ? <Articulos key={b.titulo} titulo={b.titulo} items={b.articulos} />
        : <Grupo key={b.titulo} titulo={b.titulo}>{b.filas!.map((l) => <Linea key={l.t} t={l.t} v={l.v} fuerte={l.fuerte} clase={l.tono === 'malo' ? 'text-[#C0392B]' : l.tono === 'bueno' ? 'text-[#1F8A4C]' : undefined} />)}</Grupo>)}
    </>
  );
}

/** Hoja con el detalle de un registro del cuadre semanal; desde aquí también se marca o se quita. */
export function HojaDetalleRegistro({ r, onCerrar, onMarcar, firestore, sucursalId }: {
  r: RegistroDetalle | null; onCerrar: () => void; onMarcar: () => void; firestore: any; sucursalId: string;
}) {
  const d = r?.raw || {};
  return (
    <HojaMovil open={!!r} onOpenChange={(o) => !o && onCerrar()} titulo={r?.titulo || 'Detalle'} sub={cuandoRegistro(r)}
      accion={r ? { texto: r.marcado ? 'Quitar del cuadre' : 'Marcar para el cuadre', onClick: onMarcar, tono: r.marcado ? 'peligro' : undefined } : undefined}>
      {r && (
        <>
          <div className="text-center">
            <p className={cn('text-[34px] leading-none font-extrabold tabular-nums tracking-[-0.03em]', r.entra ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{r.entra ? '+' : '−'}{q(r.monto)}</p>
            {/* Si la fila solo decía la fecha, ya va en el encabezado; si dice más (gasto, sucursal), se muestra. */}
            {SUB_VISIBLE(r.tipo) && <p className="mt-1.5 text-[13.5px] text-[#8A97AB]">{r.sub}</p>}
          </div>
          <Contenido r={r} firestore={firestore} sucursalId={sucursalId} />
          {(d.observaciones || d.observacionesEnvio) && (
            <Grupo titulo="Observaciones"><p className="py-2.5 text-[14.5px] break-words">{d.observaciones || d.observacionesEnvio}</p></Grupo>
          )}
        </>
      )}
    </HojaMovil>
  );
}
