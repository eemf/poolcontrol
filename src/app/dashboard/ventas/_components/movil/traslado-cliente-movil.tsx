'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { AlertTriangle, ArrowRightLeft, Check, ChevronRight } from '@/components/movil/iconos';
import { HojaMovil } from '@/components/movil/hoja';
import { Segmentado } from '@/components/movil/kit-movil';
import { GRUPO, q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { Cliente, Venta } from '@/lib/tipos';
import type { DestinoTraslado, ItemATrasladar } from '@/lib/firebase/servicios/ventas';
import { Avatar, CampoBuscar, PaginaHoja } from './comun';

type Destino = { tipo: 'existente'; venta: Venta } | { tipo: 'nueva'; cliente: Cliente } | null;

/** Tarjeta de ruta: de dónde sale el dinero y a dónde llega, con el saldo antes → después de cada lado. */
export function Ruta({ de, a, onA }: {
  de: { nombre: string; linea: string; antes?: number; despues?: number };
  a: { nombre: string; linea: string; antes?: number; despues?: number } | null;
  onA?: () => void;
}) {
  const saldo = (x: { antes?: number; despues?: number }) => x.despues === undefined ? null : (
    <span className="text-[13px] tabular-nums text-[#5A6B85] shrink-0">{x.antes !== undefined && <>{q(x.antes)} → </>}<b className="text-[#14284B]">{q(x.despues)}</b></span>
  );
  const Lado = onA ? 'button' : 'div';
  return (
    <div className="relative rounded-[16px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#E6EBF2]">
      <div className="flex items-center gap-3 px-3.5 py-3">
        <Avatar nombre={de.nombre} />
        <span className="flex-1 min-w-0 leading-tight">
          <span className="block text-[12px] text-[#5A6B85]">Sale de</span>
          <span className="block text-[15px] font-bold truncate">{de.nombre}</span>
          <span className="block text-[12px] text-[#5A6B85] truncate">{de.linea}</span>
        </span>
        {saldo(de)}
      </div>
      <span className="absolute left-[30px] top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-[#0B7C77] text-white flex items-center justify-center ring-4 ring-[#F4F7FB]">
        <ArrowRightLeft className="h-3.5 w-3.5 rotate-90" strokeWidth={2.4} />
      </span>
      <Lado type="button" onClick={onA} className="w-full flex items-center gap-3 px-3.5 py-3 text-left active:bg-[#EDF1F7] rounded-b-[16px]">
        {a ? <Avatar nombre={a.nombre} /> : <span className="h-10 w-10 shrink-0 rounded-full border-2 border-dashed border-[#B7C1D1]" />}
        <span className="flex-1 min-w-0 leading-tight">
          <span className="block text-[12px] text-[#5A6B85]">Pasa a</span>
          <span className={cn('block text-[15px] font-bold truncate', !a && 'text-[#0B7C77]')}>{a ? a.nombre : 'Elegir destino'}</span>
          {a && <span className="block text-[12px] text-[#5A6B85] truncate">{a.linea}</span>}
        </span>
        {a && saldo(a)}
        {onA && <ChevronRight className="h-4 w-4 text-[#A9B8D0] shrink-0" />}
      </Lado>
    </div>
  );
}

/**
 * Trasladar productos de una cuenta a otro cliente: a una cuenta abierta (se suman) o a una cuenta nueva.
 * Toda la cuenta o productos y cantidades elegidos. Usa el mismo traslado del escritorio.
 */
export function TrasladoClienteMovil({ open, onOpenChange, ventaOrigen, ventasPendientes, clientes, onConfirmarTraslado, procesando }: {
  open: boolean; onOpenChange: (o: boolean) => void; ventaOrigen: Venta | null; ventasPendientes: Venta[]; clientes: Cliente[];
  onConfirmarTraslado: (d: { ventaOrigenId: string; destino: DestinoTraslado; items: ItemATrasladar[] }) => Promise<void>; procesando: boolean;
}) {
  const [ultima, setUltima] = useState(ventaOrigen);
  if (ventaOrigen && ventaOrigen !== ultima) setUltima(ventaOrigen);
  const o = ventaOrigen ?? ultima;
  const [destino, setDestino] = useState<Destino>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [modo, setModo] = useState('Toda la cuenta');
  const [cant, setCant] = useState<Record<number, number>>({});

  const elegibles = useMemo(() => (o?.detalles ?? []).filter((d) => d.estado !== 'Pagada' && d.saldo > 0), [o]);
  useEffect(() => {
    if (open) { setDestino(null); setEligiendo(false); setModo('Toda la cuenta'); setCant(Object.fromEntries(elegibles.map((d) => [d.idDetalle, d.cantidad]))); }
  }, [open, o?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!o) return null;
  const todo = modo === 'Toda la cuenta';
  const items: ItemATrasladar[] = elegibles.map((d) => ({ idDetalle: d.idDetalle, cantidad: todo ? d.cantidad : cant[d.idDetalle] || 0 })).filter((i) => i.cantidad > 0);
  const monto = items.reduce((s, i) => s + Math.round(i.cantidad * (elegibles.find((d) => d.idDetalle === i.idDetalle)!.precioUnitario) * 100) / 100, 0);
  const queda = Math.max(0, (o.saldo || 0) - monto);
  // Solo se elimina si se van todos los productos completos (no basta con que estén todos elegidos).
  const seElimina = queda <= 0.001 || (items.length === elegibles.length && items.every((i) => i.cantidad === elegibles.find((d) => d.idDetalle === i.idDetalle)!.cantidad));
  const listo = items.length > 0 && monto > 0 && !!destino;

  const confirmar = () => {
    if (!listo || procesando) return;
    onConfirmarTraslado({
      ventaOrigenId: o.id, items,
      destino: destino!.tipo === 'existente' ? { tipo: 'existente', ventaId: destino!.venta.id } : { tipo: 'nueva', clienteId: destino!.cliente.id, nombreCliente: destino!.cliente.nombre },
    });
  };
  const a = !destino ? null : destino.tipo === 'existente'
    ? { nombre: destino.venta.nombreCliente, linea: `Se suma a la cuenta #${destino.venta.idVenta}`, antes: destino.venta.saldo || 0, despues: (destino.venta.saldo || 0) + monto }
    : { nombre: destino.cliente.nombre, linea: 'Cuenta nueva', despues: monto };

  return (
    <HojaMovil
      open={open}
      onOpenChange={(v) => !procesando && (eligiendo ? setEligiendo(false) : onOpenChange(v))}
      bloqueada={procesando}
      icono={ArrowRightLeft}
      titulo="Trasladar cuenta"
      sub={`Venta #${o.idVenta} de ${o.nombreCliente}`}
      pagina={eligiendo ? {
        onAtras: () => setEligiendo(false),
        contenido: <ElegirDestino origen={o} ventas={ventasPendientes} clientes={clientes} onElegir={(d) => { setDestino(d); setEligiendo(false); }} onAtras={() => setEligiendo(false)} />,
      } : undefined}
      accion={{ texto: !destino ? 'Elija a quién pasa' : items.length === 0 ? 'Elija qué se traslada' : `Trasladar ${q(monto)}`, onClick: confirmar, cargando: procesando, deshabilitada: !listo }}
    >
      <Ruta de={{ nombre: o.nombreCliente, linea: `Cuenta #${o.idVenta}`, antes: o.saldo || 0, despues: queda }} a={a} onA={() => setEligiendo(true)} />

      {seElimina && monto > 0 && (
        <p className="flex items-start gap-2 rounded-[16px] bg-[#FDF0D8] px-3.5 py-2.5 text-[13px] text-[#8A5200] leading-snug">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> La cuenta de {o.nombreCliente} queda en Q0.00 y se elimina.
        </p>
      )}

      <section className="space-y-2">
        <h3 className="text-[13px] font-semibold text-[#5A6B85]">Qué se traslada</h3>
        <Segmentado opciones={['Toda la cuenta', 'Elegir productos']} valor={modo} onChange={setModo} />
        <div className={GRUPO}>
          {elegibles.map((d) => {
            const n = todo ? d.cantidad : cant[d.idDetalle] || 0;
            const activo = n > 0;
            const alternar = () => setCant((p) => ({ ...p, [d.idDetalle]: p[d.idDetalle] ? 0 : d.cantidad }));
            return (
              <div key={d.idDetalle} className={cn('flex items-center gap-3 px-4 min-h-[56px] py-2', !todo && !activo && 'opacity-55')}>
                {!todo && (
                  <button type="button" aria-pressed={activo} aria-label={`Trasladar ${d.nombreProducto}`} onClick={alternar}
                    className={cn('h-6 w-6 shrink-0 rounded-full flex items-center justify-center', activo ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C5CFDD]')}>
                    {activo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </button>
                )}
                <button type="button" disabled={todo} onClick={alternar} className="flex-1 min-w-0 text-left leading-tight">
                  <span className="block text-[14.5px] font-semibold truncate">{todo ? `${d.cantidad} × ` : ''}{d.nombreProducto}</span>
                  <span className="block text-[12px] text-[#5A6B85]">{q(d.precioUnitario)} c/u{!todo && d.cantidad > 1 ? ` · hasta ${d.cantidad}` : ''}</span>
                </button>
                {!todo && activo && d.cantidad > 1 && (
                  <span className="flex items-center gap-1 rounded-full bg-[#EDF1F7] p-0.5">
                    <button type="button" aria-label="Menos" disabled={n <= 1} onClick={() => setCant((p) => ({ ...p, [d.idDetalle]: n - 1 }))} className="h-7 w-7 rounded-full text-[18px] font-semibold text-[#0B7C77] disabled:opacity-30">−</button>
                    <span className="w-5 text-center text-[14px] font-bold tabular-nums">{n}</span>
                    <button type="button" aria-label="Más" disabled={n >= d.cantidad} onClick={() => setCant((p) => ({ ...p, [d.idDetalle]: n + 1 }))} className="h-7 w-7 rounded-full text-[18px] font-semibold text-[#0B7C77] disabled:opacity-30">+</button>
                  </span>
                )}
                <span className="w-[72px] text-right text-[14.5px] font-bold tabular-nums">{q(n * d.precioUnitario)}</span>
              </div>
            );
          })}
        </div>
      </section>
    </HojaMovil>
  );
}

/** A quién pasa: primero las cuentas abiertas (se suma ahí), luego los demás clientes (cuenta nueva). */
function ElegirDestino({ origen, ventas, clientes, onElegir, onAtras }: {
  origen: Venta; ventas: Venta[]; clientes: Cliente[]; onElegir: (d: Destino) => void; onAtras: () => void;
}) {
  const [texto, setTexto] = useState('');
  const t = texto.trim().toLowerCase();
  const abiertas = ventas.filter((v) => v.id !== origen.id && v.estado === 'Pendiente de pago' && (!t || v.nombreCliente.toLowerCase().includes(t) || String(v.idVenta).includes(t)));
  const conCuenta = new Set(ventas.filter((v) => v.estado === 'Pendiente de pago').map((v) => v.clienteId));
  const otros = clientes.filter((c) => c.id !== origen.clienteId && !conCuenta.has(c.id) && (!t || c.nombre.toLowerCase().includes(t)))
    .sort((a, b) => a.nombre.localeCompare(b.nombre)).slice(0, 40);
  const fila = 'w-full flex items-center gap-3 px-4 py-2.5 text-left active:bg-[#F4F7FB]';
  return (
    <PaginaHoja atras="Traslado" titulo="¿A quién pasa?" onAtras={onAtras}>
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar cliente o cuenta" />
      {abiertas.length > 0 && (
        <section className="space-y-2">
          <h3 className="px-1 text-[13px] font-semibold text-[#5A6B85]">Cuentas abiertas · se suma ahí</h3>
          <div className={GRUPO}>
            {abiertas.map((v) => (
              <button key={v.id} type="button" onClick={() => onElegir({ tipo: 'existente', venta: v })} className={fila}>
                <Avatar nombre={v.nombreCliente} />
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold truncate">{v.nombreCliente}</span>
                  <span className="block text-[12.5px] text-[#5A6B85]">Cuenta #{v.idVenta}</span>
                </span>
                <span className="text-[14.5px] font-bold tabular-nums">{q(v.saldo)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {otros.length > 0 && (
        <section className="space-y-2">
          <h3 className="px-1 text-[13px] font-semibold text-[#5A6B85]">Otros clientes · cuenta nueva</h3>
          <div className={GRUPO}>
            {otros.map((c) => (
              <button key={c.id} type="button" onClick={() => onElegir({ tipo: 'nueva', cliente: c })} className={fila}>
                <Avatar nombre={c.nombre} />
                <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{c.nombre}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {abiertas.length === 0 && otros.length === 0 && <Vacio titulo="Ningún cliente coincide" className="min-h-[24dvh]" />}
    </PaginaHoja>
  );
}
