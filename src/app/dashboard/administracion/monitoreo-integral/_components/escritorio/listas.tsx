'use client';

import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowDownRight, ArrowUpRight, Banknote, Coins, Landmark, LayoutGrid, MinusCircle, ShoppingCart, SlidersHorizontal, Trophy, type LucideIcon } from 'lucide-react';
import { catMoneda, esAlquiler, q, qSigno, signo, toDate, type CatMoneda, type M } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Barra, Hito, Lista, Renglones } from './piezas-monitoreo';

export const PASO = 40;
/** Hora y, si el turno cruza la medianoche, también el día de cada punto de la línea de tiempo. */
export const cuando = (m: M) => {
  const cp = m.configPeriodo!;
  const largo = (cp.fin ?? new Date()).toDateString() !== cp.inicio.toDateString();
  return (f: unknown) => ({ hora: format(toDate(f), 'h:mm a', { locale: es }), dia: largo ? format(toDate(f), 'd MMM', { locale: es }) : undefined });
};
export const porFecha = (asc: boolean) => (a: { fecha: unknown }, b: { fecha: unknown }) => (toDate(a.fecha).getTime() - toDate(b.fecha).getTime()) * (asc ? 1 : -1);

/** Estado común de las tres listas: búsqueda, filtro, orden y cuántas se ven. */
export function useLista<T extends string>(inicial: T) {
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<T>(inicial);
  const [asc, setAsc] = useState(false);
  const [ver, setVer] = useState(PASO);
  return { texto, setTexto: (v: string) => { setTexto(v); setVer(PASO); }, filtro, setFiltro: (v: T) => { setFiltro(v); setVer(PASO); }, asc, setAsc, ver, mas: () => setVer(ver + PASO), t: texto.trim().toLowerCase() };
}

export function ListaGaveta({ m }: { m: M }) {
  const l = useLista<'todos' | 'consumo' | 'alquiler'>('todos');
  const flujo = m.flujoGavetaList, hora = cuando(m);
  const mesas = flujo.filter(esAlquiler).length;
  const lista = useMemo(() => flujo
    .filter((p) => !l.t || (p.clienteNombre || '').toLowerCase().includes(l.t) || String(p.idPago || '').includes(l.t) || String(p.idVenta || '').includes(l.t))
    .filter((p) => l.filtro === 'todos' || (l.filtro === 'alquiler') === esAlquiler(p)).sort(porFecha(l.asc)), [flujo, l.t, l.filtro, l.asc]);
  return (
    <>
      <Barra texto={l.texto} onTexto={l.setTexto} placeholder="Cliente, # pago o # venta" asc={l.asc} onAsc={l.setAsc} filtro={l.filtro} onFiltro={l.setFiltro}
        filtros={[['todos', 'Todos', flujo.length], ['consumo', 'Productos', flujo.length - mesas], ['alquiler', 'Mesas', mesas]]} />
      <Lista cargando={m.isLoadingPagos} asc={l.asc} resto={lista.length - l.ver} onMas={l.mas}
        vacio={lista.length ? null : l.t ? 'Ningún cobro coincide.' : 'Todavía no hay cobros en efectivo en este turno.'}
        apertura={<Hito marca {...hora(m.configPeriodo!.inicio)} I={Banknote} color="text-teal-400" titulo="Apertura del turno" sub="Fondo inicial de caja" cifra={q(m.resumenGaveta.inicial)} cifraColor="text-slate-100" pie="En gaveta" />}>
        {lista.slice(0, l.ver).map((p) => {
          const mesa = esAlquiler(p);
          const items = (p.itemsSaldados || []).filter((it) => !it.esVirtual);
          return <Hito key={p.id || p.idPago} {...hora(p.fecha)} I={mesa ? LayoutGrid : ShoppingCart} color={mesa ? 'text-sky-400' : 'text-teal-400'} titulo={p.clienteNombre || 'Consumidor final'}
            sub={`Pago #${p.idPago}${p.idVenta ? ` · Venta #${p.idVenta}` : ''} · ${mesa ? 'Mesa' : 'Productos'}`}
            detalle={items.length > 0 && <Renglones filas={items.map((it) => [`${(it.cantidad ?? 1) > 1 ? `${it.cantidad} × ` : ''}${it.nombreProducto || 'Producto'}`, q(it.montoAplicado || 0)])} />}
            cifra={`+${q(p.montoConsumo)}`} cifraColor="text-emerald-400" pie={`En gaveta ${q(p.saldoAcumulado)}`} />;
        })}
      </Lista>
    </>
  );
}

/** Por tipo de movimiento de monedas: icono, color, nombre y si saca (−1) o mete (+1) monedas. */
const TIPOS: Record<string, [LucideIcon, string, string, number]> = {
  venta_rapida: [ShoppingCart, 'text-emerald-400', 'Venta rápida', -1], despacho: [ArrowDownRight, 'text-sky-400', 'Despacho a cuenta', -1],
  eliminacion: [ArrowUpRight, 'text-amber-400', 'Monedas devueltas', 1], abono: [Banknote, 'text-emerald-400', 'Cobro de monedas', 0],
  premio: [Trophy, 'text-violet-400', 'Premio pagado', 1], base: [Landmark, 'text-sky-400', 'Base de máquina', -1],
  extraccion: [MinusCircle, 'text-teal-400', 'Extracción', 1], ajuste: [SlidersHorizontal, 'text-amber-400', 'Ajuste manual', 1],
};
const tipoDe = (t: string) => TIPOS[t] || [Coins, 'text-slate-400', 'Movimiento', 1];

export function ListaMonedas({ m }: { m: M }) {
  const l = useLista<'todos' | Exclude<CatMoneda, 'otro'>>('todos');
  const todos = m.flujoMonedasObj.lista, hora = cuando(m), cp = m.configPeriodo!;
  const cuenta = (c: CatMoneda) => todos.filter((x) => catMoneda(x.tipo) === c).length;
  const lista = useMemo(() => todos
    .filter((x) => !l.t || (x.desc || '').toLowerCase().includes(l.t) || (x.ref || '').toLowerCase().includes(l.t))
    .filter((x) => l.filtro === 'todos' || catMoneda(x.tipo) === l.filtro).sort(porFecha(l.asc)), [todos, l.t, l.filtro, l.asc]);
  return (
    <>
      <Barra texto={l.texto} onTexto={l.setTexto} placeholder="Cliente, premio o máquina" asc={l.asc} onAsc={l.setAsc} filtro={l.filtro} onFiltro={l.setFiltro}
        filtros={[['todos', 'Todos', todos.length], ['ventas_despachos', 'Ventas y despachos', cuenta('ventas_despachos')], ['premios', 'Premios', cuenta('premios')], ['maquinas', 'Máquinas', cuenta('maquinas')]]} />
      <Lista cargando={m.isLoadingTraga || m.isLoadingPagos || m.isLoadingInventario} asc={l.asc} resto={lista.length - l.ver} onMas={l.mas}
        vacio={lista.length ? null : l.t ? 'Ningún movimiento coincide.' : 'Todavía no hay ventas de monedas ni premios en este turno.'}
        apertura={<Hito marca {...hora(cp.inicio)} I={Coins} color="text-violet-400" titulo="Apertura del turno" sub={`Efectivo de monedas ${q(cp.efectivoInicialMonedas || 0)}`}
          cifra={`${cp.monedasIniciales.toLocaleString('es-GT')}`} cifraColor="text-slate-100" pie="Monedas al abrir" />}>
        {lista.slice(0, l.ver).map((x, i) => {
          const [I, color, etiqueta, dir] = tipoDe(x.tipo);
          const c = x.tipo === 'ajuste' ? x.cantidad : dir * x.cantidad;
          return <Hito key={i} {...hora(x.fecha)} I={I} color={color} titulo={etiqueta} sub={[x.desc, x.ref].filter(Boolean).join(' · ')}
            cifra={x.monto ? qSigno(x.monto) : `${signo(c)} monedas`} cifraColor={x.monto > 0 ? 'text-emerald-400' : x.monto < 0 ? 'text-amber-400' : 'text-violet-400'}
            pie={`${x.monto && c ? `${signo(c)} monedas · ` : ''}Quedan ${x.stockAcumulado.toLocaleString('es-GT')}`} />;
        })}
      </Lista>
    </>
  );
}
