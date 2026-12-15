'use client';

import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowDownRight, ArrowUpRight, Banknote, Coins, Landmark, MinusCircle, ShoppingCart, SlidersHorizontal, Trophy, type LucideIcon } from '@/components/movil/iconos';
import { Vacio } from '@/components/movil/vacio';
import { Buscador, Chips, FilaApertura, FilaMov, PASO, VerMas, catMoneda, qN, fechaLarga, hace, hora, q, qSigno, signo, toDate, type CatMoneda, type Detalle, type M, type Tono } from './comun';

export type FiltroMonedas = 'todos' | Exclude<CatMoneda, 'otro'>;

/** Por tipo de movimiento: icono, tono, nombre y si saca (−) o mete (+) monedas a la existencia. */
const TIPOS: Record<string, [LucideIcon, Tono, string, 1 | -1 | 0]> = {
  venta_rapida: [ShoppingCart, 'verde', 'Venta rápida', -1], venta: [ShoppingCart, 'verde', 'Venta rápida', -1],
  despacho: [ArrowDownRight, 'marino', 'Despacho a cuenta', -1], eliminacion: [ArrowUpRight, 'ambar', 'Monedas devueltas', 1],
  abono: [Banknote, 'verde', 'Cobro / abono', 0], cobro: [Banknote, 'verde', 'Cobro / abono', 0],
  premio: [Trophy, 'morado', 'Premio pagado', 1], base: [Landmark, 'marino', 'Base de máquina', -1],
  extraccion: [MinusCircle, 'teal', 'Extracción', 1], ajuste: [SlidersHorizontal, 'ambar', 'Ajuste manual', 1],
};
const tipoDe = (t: string) => TIPOS[t] || [Coins, 'marino', 'Movimiento', 1] as const;
/** Cambio de existencia con signo (el ajuste ya trae su signo). */
const cambio = (mov: { tipo: string; cantidad: number }) => (mov.tipo === 'ajuste' ? mov.cantidad : tipoDe(mov.tipo)[3] * mov.cantidad);

/** Monedas: búsqueda (descripción o referencia), Todos / Ventas y despachos / Premios / Máquinas, orden y apertura. */
export function ListaMonedas({ m, inicial = 'todos', onDetalle }: { m: M; inicial?: FiltroMonedas; onDetalle: (d: Detalle) => void }) {
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<FiltroMonedas>(inicial);
  const [asc, setAsc] = useState(false);
  const [limite, setLimite] = useState(PASO);
  const todos = m.flujoMonedasObj.lista;
  const cuenta = (c: CatMoneda) => todos.filter((x) => catMoneda(x.tipo) === c).length;

  const lista = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return todos
      .filter((x) => !t || (x.desc || '').toLowerCase().includes(t) || (x.ref || '').toLowerCase().includes(t))
      .filter((x) => tipo === 'todos' || catMoneda(x.tipo) === tipo)
      .sort((a, b) => (toDate(a.fecha).getTime() - toDate(b.fecha).getTime()) * (asc ? 1 : -1));
  }, [todos, texto, tipo, asc]);
  const visibles = lista.slice(0, limite);
  const cp = m.configPeriodo!;
  const cargando = m.isLoadingTraga || m.isLoadingPagos || m.isLoadingInventario;

  const apertura = (
    <FilaApertura icono={Coins} tono="morado" titulo="Apertura de monedas" sub={format(cp.inicio, 'dd/MM/yyyy h:mm a', { locale: es })}
      cifra={`${cp.monedasIniciales.toLocaleString('es-GT')} monedas`} pie={`efectivo ${q(cp.efectivoInicialMonedas || 0)}`} />
  );

  return (
    <>
      <Buscador valor={texto} onCambio={setTexto} placeholder="Cliente, premio o máquina" asc={asc} onOrden={setAsc} filtrado={tipo !== 'todos'}
        filtros={<Chips<FiltroMonedas> valor={tipo} onCambio={setTipo} opciones={[
        ['todos', 'Todos', todos.length], ['ventas_despachos', 'Ventas y despachos', cuenta('ventas_despachos')],
        ['premios', 'Premios', cuenta('premios')], ['maquinas', 'Máquinas', cuenta('maquinas')],
      ]} />} />
      <div className="flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {(asc || lista.length === 0) && apertura}
        {cargando ? <Vacio titulo="Cargando movimientos…" /> : lista.length === 0 ? (
          <Vacio icono={Coins} titulo={texto ? 'Ningún movimiento coincide' : 'Sin ventas ni premios en este turno'} texto="Los movimientos de monedas y tragamonedas aparecerán aquí." />
        ) : visibles.map((x, i) => {
          const [I, tono, etiqueta] = tipoDe(x.tipo);
          const c = cambio(x);
          const sinStock = x.tipo === 'abono' || x.tipo === 'cobro';
          return (
            <FilaMov key={i} icono={I} tono={tono} titulo={etiqueta} sub={x.monto && !sinStock ? `${hora(x.fecha)} · ${signo(c)} monedas` : hora(x.fecha)}
              cifra={x.monto ? qSigno(x.monto) : `${signo(c)} monedas`} cifraClase={x.monto > 0 ? 'text-[#1F8A4C]' : x.monto < 0 ? 'text-[#B26A00]' : 'text-[#6B3FA0]'}
              onClick={() => onDetalle({
                titulo: etiqueta, sub: x.desc,
                filas: [
                  ['Fecha', fechaLarga(x.fecha)], ['Hace', hace(x.fecha)], ...(x.ref ? [['Referencia', x.ref] as [string, string]] : []),
                  ['Efectivo', x.monto ? qSigno(x.monto) : 'Sin efectivo', x.monto > 0 ? 'text-[#1F8A4C]' : x.monto < 0 ? 'text-[#B26A00]' : undefined],
                  ['Monedas', sinStock ? 'Sin salida de existencia' : signo(c)],
                  ['Efectivo del período después', qN(x.cashAcumulado), x.cashAcumulado < 0 ? 'text-[#B26A00]' : undefined],
                  ['Monedas en existencia después', x.stockAcumulado.toLocaleString('es-GT'), 'text-[#6B3FA0]'],
                ],
              })} />
          );
        })}
        <VerMas resto={lista.length - visibles.length} onClick={() => setLimite(limite + PASO)} />
        {!asc && lista.length > 0 && apertura}
      </div>
    </>
  );
}
