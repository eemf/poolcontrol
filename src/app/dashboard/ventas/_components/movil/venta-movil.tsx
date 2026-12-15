'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CreditCard, PackagePlus, ReceiptText, ShoppingBag, Trash2 } from '@/components/movil/iconos';
import { HojaMovil, PaginaConfirmar } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import type { DetalleVenta } from '@/lib/tipos';
import { BotonPie, cuando, PaginaHoja, type V } from './comun';
import { ElegirCliente } from './clientes-movil';
import { CargoManual, Catalogo, FichaProducto } from './catalogo-movil';

type Pila = 'catalogo' | 'ficha' | 'manual' | 'clientes' | null;

/**
 * Hoja de venta: primero ¿para quién?, luego la venta (artículos nuevos y los que ya tenía la cuenta) y Guardar.
 * Productos, ficha, cargo manual y las confirmaciones (descartar, quitar, cliente con crédito) son páginas de la
 * misma hoja. Todo pasa por el hook del escritorio, así que guarda, descuenta y devuelve existencia igual.
 */
export function VentaMovil({ v, abierta, onCerrar }: { v: V; abierta: boolean; onCerrar: () => void }) {
  const [pila, setPila] = useState<Pila>(null);
  const [descartando, setDescartando] = useState(false);
  const st = v.formProps.state, a = v.formProps.actions;
  const d = v.dialogsProps.state, da = v.dialogsProps.actions;
  const carrito = v.cartProps.carrito;
  const nuevos = carrito.filter((x) => x.idDetalle === 0);
  const totalNuevos = nuevos.reduce((s, x) => s + x.subtotal, 0);
  const cliente = v.catalogo.clientes.find((c) => c.id === st.clienteSeleccionadoId);
  const idActiva = v.accountsProps.state.idVentaActiva;
  const cuenta = idActiva ? [...v.accountsProps.state.ventasPendientes, ...v.accountsProps.state.ventasACredito].find((x) => x.id === idActiva) : undefined;
  const deudaCredito = v.accountsProps.state.ventasACredito.filter((x) => x.clienteId === st.clienteSeleccionadoId).reduce((s, x) => s + (x.saldo || 0), 0);

  // Al guardar, o al descartar desde el cierre, el hook limpia el cliente: entonces se cierra la hoja.
  const cerrarAlLimpiar = useRef(false);
  const previo = useRef(st.clienteSeleccionadoId);
  useEffect(() => { if (st.procesandoGuardado) cerrarAlLimpiar.current = true; }, [st.procesandoGuardado]);
  useEffect(() => {
    if (abierta && previo.current && !st.clienteSeleccionadoId && cerrarAlLimpiar.current) { cerrarAlLimpiar.current = false; setPila(null); onCerrar(); }
    previo.current = st.clienteSeleccionadoId;
  }, [st.clienteSeleccionadoId, abierta, onCerrar]);
  useEffect(() => { if (!abierta) { setPila(null); cerrarAlLimpiar.current = false; } }, [abierta]);
  // Si la hoja abre con el cliente ya puesto (Agregar desde una cuenta), se va directo a los productos.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (abierta && st.clienteSeleccionadoId) setPila('catalogo'); }, [abierta]);
  // Tras agregar, el hook suelta el producto: se vuelve a la cuadrícula para seguir agregando.
  useEffect(() => { if (pila === 'ficha' && !st.productoSeleccionadoId) setPila('catalogo'); }, [pila, st.productoSeleccionadoId]);

  const cerrar = () => {
    if (nuevos.length > 0) { cerrarAlLimpiar.current = true; da.setAlertaCancelarVentaAbierta(true); return; }
    if (st.clienteSeleccionadoId) a.manejarSeleccionCliente('');
    onCerrar();
  };
  const abrirProducto = (clave: string) => { a.setProductoSeleccionadoId(clave); a.setCantidad(1); a.setPreparacionSeleccionada('base'); setPila('ficha'); };
  const soltarProducto = () => { a.setProductoSeleccionadoId(''); a.setPreparacionSeleccionada(null); setPila('catalogo'); };
  const descartar = async () => { setDescartando(true); try { await da.manejarConfirmarCancelacion(); } finally { setDescartando(false); } };

  const item = d.itemParaEliminar?.item;
  const pagina =
    d.alertaClienteConCreditoAbierta ? {
      alto: 'contenido' as const, onAtras: () => da.setAlertaClienteConCreditoAbierta(false),
      contenido: <PaginaConfirmar atras="Venta" titulo="Cliente con crédito" icono={CreditCard} monto={q(deudaCredito)} textoOcupado="Guardando…"
        texto={`${cliente?.nombre || 'Este cliente'} ya debe esto en crédito. La venta se guarda como una cuenta aparte.`}
        confirmar="Guardar de todos modos" ocupado={st.procesandoGuardado} onAtras={() => da.setAlertaClienteConCreditoAbierta(false)} onConfirmar={da.procederAGuardarVenta} />,
    } : d.alertaCancelarVentaAbierta ? {
      alto: 'contenido' as const, onAtras: () => { cerrarAlLimpiar.current = false; da.manejarPermanecerEnVenta(); },
      contenido: <PaginaConfirmar peligro atras="Venta" titulo="Descartar cambios" icono={Trash2} monto={q(totalNuevos)}
        texto={`Se quitan ${nuevos.length} ${nuevos.length === 1 ? 'artículo nuevo' : 'artículos nuevos'} sin guardar y su existencia regresa al inventario.${idActiva ? ' La cuenta queda como estaba.' : ''}`}
        confirmar="Descartar" ocupado={descartando} onAtras={() => { cerrarAlLimpiar.current = false; da.manejarPermanecerEnVenta(); }} onConfirmar={descartar} />,
    } : d.alertaEliminarItemAbierta && item ? {
      alto: 'contenido' as const, onAtras: () => da.setAlertaEliminarItemAbierta(false),
      contenido: <PaginaConfirmar peligro atras="Venta" titulo="Quitar producto" icono={Trash2} monto={q(item.subtotal || 0)}
        texto={`${item.cantidad} × ${item.nombreProducto}. ${item.idDetalle === 0 ? 'Su existencia regresa al inventario.' : item.idProducto === 'item-manual' || item.idProducto?.startsWith('mesa-') || item.idProducto?.startsWith('division-mesa-') ? 'El cargo se descuenta del saldo de la cuenta.' : 'La existencia regresa al inventario y queda en el kardex.'}`}
        confirmar="Quitar" ocupado={d.procesandoEliminarItem} onAtras={() => da.setAlertaEliminarItemAbierta(false)} onConfirmar={da.confirmarEliminarItem} />,
    } : pila === 'ficha' && st.productoSeleccionado ? {
      alto: 'contenido' as const, onAtras: soltarProducto, contenido: <FichaProducto v={v} onAtras={soltarProducto} />,
    } : pila === 'catalogo' ? {
      alto: 'contenido' as const, onAtras: () => setPila(null), contenido: <Catalogo v={v} onAtras={() => setPila(null)} onElegir={abrirProducto} onListo={() => setPila(null)} />,
    } : pila === 'manual' ? {
      alto: 'contenido' as const, onAtras: () => setPila(null), contenido: <CargoManual v={v} onAtras={() => setPila(null)} onListo={() => setPila(null)} />,
    } : pila === 'clientes' ? {
      onAtras: () => setPila(null),
      contenido: <PaginaHoja atras="Venta" titulo="Cambiar cliente" onAtras={() => setPila(null)}><ElegirCliente v={v} onElegido={() => setPila(null)} /></PaginaHoja>,
    } : undefined;

  const ocupado = st.procesandoGuardado || st.procesandoAnadir || d.procesandoEliminarItem || descartando;

  return (
    <HojaMovil
      open={abierta}
      onOpenChange={(o) => !o && cerrar()}
      bloqueada={ocupado}
      icono={cliente ? undefined : ShoppingBag}
      titulo={cliente ? cliente.nombre : 'Nueva venta'}
      sub={!cliente ? '¿Para quién es la venta?' : cuenta ? `Cuenta #${cuenta.idVenta} · desde ${cuando(cuenta.fecha)}` : 'Venta nueva'}
      pagina={pagina}
      pie={!cliente ? undefined : nuevos.length > 0 ? (
        <BotonPie cargando={st.procesandoGuardado} onClick={a.manejarGuardarVenta}
          texto={cuenta ? `Agregar a la cuenta · ${q(totalNuevos)}` : `Guardar venta · ${q(totalNuevos)}`} />
      ) : cuenta ? (
        <div className="flex items-baseline justify-between px-1 pb-1">
          <span className="text-[14px] text-[#5A6B85]">Saldo</span>
          <span className="text-[20px] font-extrabold tabular-nums tracking-[-0.02em]">{q(st.totalVentaActiva)}</span>
        </div>
      ) : undefined}
    >
      {!cliente ? (
        <ElegirCliente v={v} onElegido={() => setPila('catalogo')} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setPila('catalogo')} className="flex-1 h-12 rounded-full bg-[#0B7C77] text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition">
              <PackagePlus className="h-5 w-5" /> Agregar producto
            </button>
            <button type="button" onClick={() => setPila('manual')} className="py-2 text-[14px] font-semibold text-[#0B7C77] inline-flex items-center gap-1.5 active:opacity-60">
              <ReceiptText className="h-[18px] w-[18px]" /> Cargo
            </button>
          </div>

          {carrito.length === 0 ? (
            // Cambiar de cliente solo tiene sentido antes de agregar algo.
            <div className="py-6 text-center space-y-1">
              {deudaCredito > 0 && <p className="text-[13px] text-[#B26A00]">Debe {q(deudaCredito)} en crédito</p>}
              <button type="button" onClick={() => setPila('clientes')} className="text-[14px] font-semibold text-[#0B7C77] active:opacity-60">Cambiar cliente</button>
            </div>
          ) : (
            <>
              {nuevos.length > 0 && <Lista titulo="Nuevos en esta venta" items={carrito} filtro={(x) => x.idDetalle === 0} onQuitar={v.cartProps.manejarEliminarDelCarrito} />}
              {carrito.length > nuevos.length && <Lista titulo="Ya en la cuenta" items={carrito} filtro={(x) => x.idDetalle !== 0} onQuitar={v.cartProps.manejarEliminarDelCarrito} />}
            </>
          )}
        </div>
      )}
    </HojaMovil>
  );
}

function Lista({ titulo, items, filtro, onQuitar }: { titulo: string; items: DetalleVenta[]; filtro: (d: DetalleVenta) => boolean; onQuitar: (i: number) => void }) {
  return (
    <section>
      <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB] border-b border-[#EEF1F6]">{titulo}</h3>
      <div className="divide-y divide-[#EEF1F6]">
        {items.map((x, i) => {
          if (!filtro(x)) return null;
          const pagado = x.estado === 'Pagada';
          const parcial = !pagado && x.saldo < x.subtotal - 0.001;
          return (
            <div key={`${x.idDetalle}-${i}`} className="flex items-center gap-3 py-2.5">
              <span className="w-7 shrink-0 text-[15px] font-bold tabular-nums text-[#8A97AB]">{x.cantidad}×</span>
              <span className="flex-1 min-w-0 leading-tight">
                <span className={cn('block text-[15.5px] font-semibold truncate', pagado && 'line-through text-[#8A97AB]')}>{x.nombreProducto}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">
                  {q(x.precioUnitario ?? 0)} c/u · {cuando(x.fechaAgregado)}
                  {pagado && <span className="text-[#1F8A4C] font-semibold"> · Pagado</span>}
                  {parcial && <span className="text-[#B26A00] font-semibold"> · Debe {q(x.saldo)}</span>}
                </span>
                {x.promocionAplicada && <span className="block text-[12.5px] text-[#B26A00] font-semibold mt-0.5">Promoción: {x.promocionAplicada.nombre}</span>}
              </span>
              <span className="text-right leading-tight">
                {x.promocionAplicada && x.precioOriginal !== undefined && <span className="block text-[11.5px] text-[#8A97AB] line-through tabular-nums">{q(x.precioOriginal * x.cantidad)}</span>}
                <span className={cn('block text-[14.5px] font-bold tabular-nums', pagado && 'line-through text-[#8A97AB]')}>{q(x.subtotal)}</span>
              </span>
              <button type="button" aria-label={`Quitar ${x.nombreProducto}`} disabled={pagado || parcial} onClick={() => onQuitar(i)}
                className="-mr-2 h-9 w-9 shrink-0 rounded-full text-[#C0392B] flex items-center justify-center active:bg-[#FBE3E0] disabled:opacity-25">
                <Trash2 className="h-[18px] w-[18px]" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
