'use client';

import React, { useMemo, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { collection, limit, query, where } from 'firebase/firestore';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { q } from '@/components/movil/filas';

import { cn } from '@/lib/utils';
import { Minus, Plus } from '@/components/movil/iconos';
import type { Preparacion, Producto, Venta } from '@/lib/tipos';
import { BotonPie, CampoBuscar, Contador, PaginaHoja, type V } from './comun';

type Articulo = { clave: string; id: string; nombre: string; precio: number; stock: number; preps: number; promo?: string; busqueda: string };

/**
 * Productos (físicos y virtuales del POS) con buscador. Tocar un producto suma 1 al instante y su fila muestra «− n +»;
 * los que tienen preparaciones abren la ficha para elegirla, y mantener presionado cualquiera abre la ficha completa.
 * El pie guarda la venta directamente.
 */
export function Catalogo({ v, onAtras, onElegir, onListo }: { v: V; onAtras: () => void; onElegir: (clave: string) => void; onListo: () => void }) {
  const [texto, setTexto] = useState('');
  const { productos, productosVirtuales, promocionesPorProducto } = v.catalogo;
  const carrito = v.cartProps.carrito;

  const articulos = useMemo<Articulo[]>(() => [
    ...productos.map((p) => ({ clave: `prod-${p.id}`, id: p.id, nombre: p.nombre, precio: p.precioVenta || 0, stock: p.existencia ?? 0, preps: p.preparaciones?.length || 0, promo: promocionesPorProducto.get(p.id)?.nombre, busqueda: `${p.nombre} ${p.codigoBusqueda || ''}`.toLowerCase() })),
    ...productosVirtuales.filter((p) => p.incluirEnPOS).map((p) => ({ clave: `virt-${p.id}`, id: p.id, nombre: p.nombre, precio: p.precioVenta || 0, stock: p.existencia ?? 0, preps: 0, promo: promocionesPorProducto.get(p.id)?.nombre, busqueda: `${p.nombre} ${p.codigoBusqueda || ''}`.toLowerCase() })),
  ].sort((a, b) => a.nombre.localeCompare(b.nombre)), [productos, productosVirtuales, promocionesPorProducto]);

  const nuevos = carrito.filter((d) => d.idDetalle === 0);
  const st = v.formProps.state, ac = v.formProps.actions;
  const enCuenta = !!v.accountsProps.state.idVentaActiva;
  // Unidades nuevas de cada producto (solo la línea base; las preparaciones tienen otro nombre).
  const cuantos = (a: Articulo) => nuevos.filter((d) => d.idProducto === a.id && d.nombreProducto === a.nombre).reduce((n, d) => n + d.cantidad, 0);
  const conPrep = (a: Articulo) => nuevos.filter((d) => d.idProducto === a.id && d.nombreProducto !== a.nombre).reduce((n, d) => n + d.cantidad, 0);
  const unidades = nuevos.reduce((n, d) => n + d.cantidad, 0);
  const largo = usePresionLarga(onElegir);
  const t = texto.trim().toLowerCase();
  const favoritos = useFavoritos(v, articulos);
  const filtrados = t ? articulos.filter((a) => a.busqueda.includes(t)) : articulos;
  // Los que más pide el cliente van en su sección; el resto después y al final los agotados.
  const fav = new Set(t ? [] : favoritos.map((f) => f.a.clave));
  const lista = [
    ...favoritos.map((f) => f.a).filter((a) => fav.has(a.clave)),
    ...filtrados.filter((a) => !fav.has(a.clave) && a.stock > 0), ...filtrados.filter((a) => !fav.has(a.clave) && a.stock <= 0),
  ];

  // Nombre, precio y existencia; a la derecha «+» o el contador «− n +» cuando ya se agregó.
  const fila = (a: Articulo) => {
    const agotado = a.stock <= 0;
    const n = cuantos(a), extra = conPrep(a);
    const sumar = () => (a.preps > 0 ? onElegir(a.clave) : ac.ajustarProductoDirecto(a.clave, 1));
    return (
      <div key={a.clave} className={cn('flex items-center gap-3 min-h-[58px] -mx-4 px-4 transition-colors', n > 0 && 'bg-[#F2FAF9]', agotado && n === 0 && 'opacity-40')}>
        <button type="button" disabled={agotado} onClick={() => largo.fue() || sumar()} {...largo.eventos(a.clave)}
          className="flex-1 min-w-0 py-2.5 text-left leading-tight select-none [-webkit-touch-callout:none]">
          <span className="block text-[15.5px] font-semibold truncate">{a.nombre}</span>
          <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums truncate">
            {q(a.precio)} · {a.preps > 0 && `${a.preps} ${a.preps === 1 ? 'preparación' : 'preparaciones'} · `}
            <span className={agotado ? 'text-[#C0392B] font-semibold' : a.stock <= 5 ? 'text-[#B26A00] font-semibold' : undefined}>{agotado ? 'Agotado' : `${a.stock} en stock`}</span>
            {extra > 0 && <span className="text-[#0B7C77] font-semibold"> · {extra} agregadas</span>}
          </span>
        </button>
        {n > 0 ? (
          <span className="shrink-0 h-9 rounded-full bg-[#0B7C77] text-white inline-flex items-center">
            <button type="button" aria-label={`Quitar uno de ${a.nombre}`} onClick={() => ac.ajustarProductoDirecto(a.clave, -1)} className="h-9 w-9 grid place-items-center active:opacity-60"><Minus className="h-4 w-4" strokeWidth={2.4} /></button>
            <span className="min-w-[20px] text-center text-[15px] font-bold tabular-nums">{n}</span>
            <button type="button" aria-label={`Agregar otro ${a.nombre}`} disabled={agotado} onClick={sumar} className="h-9 w-9 grid place-items-center active:opacity-60 disabled:opacity-40"><Plus className="h-4 w-4" strokeWidth={2.4} /></button>
          </span>
        ) : (
          <button type="button" aria-label={`Agregar ${a.nombre}`} disabled={agotado} onClick={sumar}
            className="shrink-0 h-9 w-9 rounded-full border-[1.5px] border-[#DCE3EE] text-[#0B7C77] grid place-items-center active:bg-[#E1F3F2]">
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </button>
        )}
      </div>
    );
  };

  return (
    <PaginaHoja atras="Venta" titulo="Productos" onAtras={onAtras}
      pie={nuevos.length > 0 ? (
        <div className="space-y-1">
          <BotonPie cargando={st.procesandoGuardado} deshabilitado={st.pendientesDirectos > 0} onClick={ac.manejarGuardarVenta}
            texto={`${enCuenta ? 'Agregar a la cuenta' : 'Guardar venta'} · ${unidades} ${unidades === 1 ? 'artículo' : 'artículos'} · ${q(nuevos.reduce((s, d) => s + d.subtotal, 0))}`} />
          <button type="button" onClick={onListo} className="w-full py-1.5 text-[14px] font-semibold text-[#0B7C77] active:opacity-60">Ver la venta</button>
        </div>
      ) : undefined}>
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar producto" />
      {lista.length === 0 ? (
        <Vacio titulo={v.formProps.state.cargando ? 'Cargando productos…' : 'Ningún producto coincide'} texto={v.formProps.state.cargando ? undefined : 'Pruebe con otro nombre.'} />
      ) : (
        <>
          {/* Como en el resto de la app: secciones con título gris y filas planas. Primero lo que más pide el cliente. */}
          {[['Lo que más pide ' + (v.catalogo.clientes.find((c) => c.id === v.formProps.state.clienteSeleccionadoId)?.nombre ?? 'el cliente'), lista.filter((a) => fav.has(a.clave))] as const,
            [fav.size > 0 ? 'Todos los productos' : '', lista.filter((a) => !fav.has(a.clave))] as const]
            .filter(([, l]) => l.length > 0).map(([titulo, l]) => (
              <section key={titulo || 'todos'}>
                {titulo && <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB] border-b border-[#EEF1F6]">{titulo}</h3>}
                <div className="divide-y divide-[#EEF1F6]">{l.map(fila)}</div>
              </section>
            ))}
        </>
      )}
    </PaginaHoja>
  );
}

/**
 * Los productos que más ha pedido el cliente de la venta, contando cantidades en sus ventas guardadas.
 * ponytail: lee hasta 150 ventas del cliente sin ordenar (no hay índice clienteId+fecha); si hace falta "lo más
 * reciente", crear ese índice y ordenar por fecha.
 */
/** Mantener presionado (0.45 s) llama a `alPresionar`; el toque que sigue se ignora con `fue()`. */
function usePresionLarga(alPresionar: (clave: string) => void) {
  const t = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hecho = React.useRef(false);
  const parar = () => clearTimeout(t.current);
  return {
    fue: () => { const f = hecho.current; hecho.current = false; return f; },
    eventos: (clave: string) => ({
      onPointerDown: () => { hecho.current = false; parar(); t.current = setTimeout(() => { hecho.current = true; alPresionar(clave); }, 450); },
      onPointerUp: parar, onPointerLeave: parar, onPointerCancel: parar,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    }),
  };
}

function useFavoritos(v: V, articulos: Articulo[]) {
  const { firestore } = useFirebase();
  const sucursalId = v.dialogsProps.state.sucursalId;
  const clienteId = v.formProps.state.clienteSeleccionadoId;
  const { data: ventas } = useCollection<Venta>(useMemoFirebase(
    () => (firestore && sucursalId && clienteId && clienteId !== '0' ? query(collection(firestore, `sucursales/${sucursalId}/ventas`), where('clienteId', '==', clienteId), limit(150)) : null),
    [firestore, sucursalId, clienteId]));
  return useMemo(() => {
    const veces = new Map<string, number>();
    for (const x of ventas || []) for (const d of x.detalles || []) veces.set(d.idProducto, (veces.get(d.idProducto) || 0) + (d.cantidad || 0));
    return articulos.filter((a) => (veces.get(a.id) || 0) >= 2).map((a) => ({ a, veces: veces.get(a.id)! }))
      .sort((x, y) => y.veces - x.veces).slice(0, 4);
  }, [ventas, articulos]);
}

/** Ficha del producto elegido: preparación, cantidad (hasta la existencia) y Agregar. */
export function FichaProducto({ v, onAtras }: { v: V; onAtras: () => void }) {
  const { productoSeleccionado: p, productoSeleccionadoId, cantidad, preparacionSeleccionada, procesandoAnadir } = v.formProps.state;
  const a = v.formProps.actions;
  if (!p) return null;
  const preps: Preparacion[] = ('preparaciones' in p && (p as Producto).preparaciones) || [];
  const prep = preparacionSeleccionada && preparacionSeleccionada !== 'base' ? preparacionSeleccionada : null;
  const precio = prep ? prep.precioVenta : p.precioVenta || 0;
  const n = Number(cantidad) || 1;
  const stock = p.existencia ?? 0;
  const promo = v.catalogo.promocionesPorProducto.get(productoSeleccionadoId.split('-')[1])?.nombre;

  return (
    <PaginaHoja atras="Productos" titulo={p.nombre} onAtras={onAtras} ocupado={procesandoAnadir}
      pie={<BotonPie texto={`Agregar ${n} · ${q(n * precio)}`} cargando={procesandoAnadir} deshabilitado={n > stock} onClick={a.manejarAnadirProducto} />}>
      {/* La cantidad es lo que se decide aquí: va al centro y en grande. El total ya lo dice el botón de abajo. */}
      <div className="pt-2 flex flex-col items-center">
        <div className="flex items-center gap-8">
          <button type="button" aria-label="Menos" disabled={n <= 1} onClick={() => a.setCantidad(n - 1)}
            className="h-14 w-14 rounded-full bg-[#EDF1F7] text-[28px] font-semibold text-[#0B7C77] flex items-center justify-center active:bg-[#DCE3EE] disabled:opacity-30">−</button>
          <span className="min-w-[2ch] text-center text-[64px] leading-none font-extrabold tabular-nums tracking-[-0.04em]">{n}</span>
          <button type="button" aria-label="Más" disabled={n >= stock} onClick={() => a.setCantidad(n + 1)}
            className="h-14 w-14 rounded-full bg-[#EDF1F7] text-[28px] font-semibold text-[#0B7C77] flex items-center justify-center active:bg-[#DCE3EE] disabled:opacity-30">+</button>
        </div>
        <p className="mt-4 text-[14px] text-[#8A97AB] tabular-nums">
          {q(precio)} c/u · <span className={stock <= 5 ? 'text-[#B26A00]' : undefined}>quedan {stock}</span>
        </p>
        {promo && <p className="mt-1 text-[13px] font-semibold text-[#B26A00]">{promo}: se aplica al agregar</p>}
      </div>

      {/* Monedas se venden por montones: atajos que fijan la cantidad de un toque. */}
      {p.nombre.trim().toLowerCase() === 'monedas' && (
        <div className="grid grid-cols-4 gap-2">
          {[5, 10, 20, 50].map((k) => (
            <button key={k} type="button" disabled={k > stock} aria-pressed={n === k} onClick={() => a.setCantidad(k)}
              className={cn('h-11 rounded-full text-[16px] font-bold tabular-nums transition-colors disabled:opacity-30', n === k ? 'bg-[#14284B] text-white' : 'ring-1 ring-inset ring-[#DCE3EE] active:bg-[#F4F7FB]')}>
              {k}
            </button>
          ))}
        </div>
      )}

      {preps.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {[{ nombre: 'Sola', precioVenta: p.precioVenta || 0, x: 'base' as const }, ...preps.map((x) => ({ nombre: x.nombre, precioVenta: x.precioVenta, x }))].map((o) => {
            const activo = o.x === 'base' ? !prep : prep?.nombre === o.nombre;
            return (
              <button key={o.nombre} type="button" aria-pressed={activo} onClick={() => a.setPreparacionSeleccionada(o.x)}
                className={cn('h-10 px-4 rounded-full text-[14.5px] font-semibold transition-colors', activo ? 'bg-[#14284B] text-white' : 'text-[#14284B] ring-1 ring-inset ring-[#DCE3EE] active:bg-[#F4F7FB]')}>
                {o.nombre}{o.precioVenta !== (p.precioVenta || 0) && <span className={activo ? 'text-white/70' : 'text-[#8A97AB]'}> {q(o.precioVenta)}</span>}
              </button>
            );
          })}
        </div>
      )}
    </PaginaHoja>
  );
}

/** Cargo manual: descripción, precio y cantidad, para lo que no está en el catálogo. */
export function CargoManual({ v, onAtras, onListo }: { v: V; onAtras: () => void; onListo: () => void }) {
  const { descripcionItemManual: desc, precioUnitarioItemManual: precio, cantidadItemManual } = v.formProps.state;
  const a = v.formProps.actions;
  const n = Number(cantidadItemManual) || 1;
  // Texto propio del precio para poder escribir "5." sin que el número lo borre; el hook guarda número o ''.
  const [texto, setTexto] = useState(precio === '' ? '' : String(precio));
  const listo = desc.trim() && Number(precio) > 0;
  const agregar = () => { if (!listo) return; a.manejarAnadirItemManual(); onListo(); };
  return (
    <PaginaHoja atras="Venta" titulo="Cargo manual" onAtras={onAtras}
      pie={<BotonPie texto={!Number(precio) ? 'Escriba el precio' : !desc.trim() ? 'Escriba qué es' : `Agregar ${n > 1 ? `${n} · ` : ''}${q(n * Number(precio))}`} deshabilitado={!listo} onClick={agregar} />}>
      {/* Como el abono: el precio es la cifra grande y se escribe ahí; debajo, qué es, en una sola línea. */}
      <label className="block pt-2">
        <span className="block text-[13px] text-[#8A97AB]">Precio</span>
        <span className="flex items-baseline gap-1">
          <span className={cn('text-[44px] leading-none font-extrabold tracking-[-0.035em]', Number(precio) > 0 ? 'text-[#14284B]' : 'text-[#C5CFDD]')}>Q</span>
          <input inputMode="decimal" autoFocus value={texto} placeholder="0.00" aria-label="Precio" enterKeyHint="next"
            onChange={(e) => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (/^\d*\.?\d{0,2}$/.test(t)) { setTexto(t); a.setPrecioUnitarioItemManual(t === '' || t === '.' ? '' : Number(t)); } }}
            className="min-w-0 flex-1 bg-transparent outline-none text-[44px] leading-none font-extrabold tabular-nums tracking-[-0.035em] text-[#14284B] placeholder:text-[#C5CFDD] caret-[#0B7C77]" />
        </span>
      </label>

      <input value={desc} onChange={(e) => a.setDescripcionItemManual(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') agregar(); }}
        placeholder="¿Qué es? Ej. Bolsa de hielo" aria-label="Descripción" enterKeyHint="done"
        className="w-full py-3 bg-transparent border-b border-[#EEF1F6] focus:border-[#0B7C77] text-[17px] font-semibold outline-none placeholder:font-normal placeholder:text-[#B7C1D1] transition-colors" />

      <div className="flex items-center justify-between gap-3">
        <span className="text-[15px] text-[#5A6B85]">Cantidad</span>
        <Contador valor={n} onCambio={a.setCantidadItemManual} max={999} />
      </div>
    </PaginaHoja>
  );
}
