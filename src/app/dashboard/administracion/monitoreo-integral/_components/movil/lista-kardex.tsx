'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, PackageSearch, RotateCcw, SlidersHorizontal } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { Vacio } from '@/components/movil/vacio';
import { Buscador, Chips, FilaApertura, FilaMov, PASO, VerMas, catKardex, fechaLarga, hace, hora, signo, toDate, type CatKardex, type Detalle, type M } from './comun';

export type FiltroKardex = 'todos' | Exclude<CatKardex, 'otro'>;
type Mov = NonNullable<M['inventario']>[number];

/**
 * Kardex del turno: búsqueda (producto, tipo o referencia), Todos / Ventas / Entradas / Eliminados / Ajustes, orden,
 * existencia al abrir de cada producto y, al buscar, un resumen del producto (al abrir, vendidas y al final).
 */
export function ListaKardex({ m, inicial = 'todos', onDetalle }: { m: M; inicial?: FiltroKardex; onDetalle: (d: Detalle) => void }) {
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<FiltroKardex>(inicial);
  const [asc, setAsc] = useState(false);
  const [limite, setLimite] = useState(PASO);
  const inv = useMemo(() => m.inventario || [], [m.inventario]);
  const t = texto.trim().toLowerCase();
  const coincide = (x: Mov) => !t || [x.nombreProducto, x.tipoMovimiento, x.referencia].some((v) => (v || '').toLowerCase().includes(t));
  const cuenta = (c: CatKardex) => inv.filter((x) => catKardex(x) === c).length;

  const lista = useMemo(() => inv.filter(coincide).filter((x) => tipo === 'todos' || catKardex(x) === tipo)
    .sort((a, b) => (toDate(a.fecha).getTime() - toDate(b.fecha).getTime()) * (asc ? 1 : -1)), [inv, t, tipo, asc]); // eslint-disable-line react-hooks/exhaustive-deps
  const visibles = lista.slice(0, limite);

  // Existencia con que cada producto empezó el turno: la "anterior" de su primer movimiento; al buscar, también los del catálogo sin movimientos.
  const aperturas = useMemo(() => {
    const mapa = new Map<string, { nombre: string; inicial: number }>();
    [...inv].sort((a, b) => toDate(a.fecha).getTime() - toDate(b.fecha).getTime()).forEach((x) => {
      const k = x.productoId || x.nombreProducto;
      if (k && !mapa.has(k)) mapa.set(k, { nombre: x.nombreProducto || 'Producto', inicial: Number(x.existenciaAnterior) || 0 });
    });
    if (t) (m.productos || []).forEach((p) => { if ((p.nombre || '').toLowerCase().includes(t) && !mapa.has(p.id)) mapa.set(p.id, { nombre: p.nombre, inicial: Number(p.existencia) || 0 }); });
    return [...mapa.entries()].filter(([, a]) => !t || a.nombre.toLowerCase().includes(t)).sort(([, a], [, b]) => a.nombre.localeCompare(b.nombre));
  }, [inv, m.productos, t]);
  const verAperturas = (tipo === 'todos' || !!t) && aperturas.length > 0;

  const resumen = useMemo(() => {
    if (!t) return null;
    const movs = inv.filter(coincide);
    const vendidas = movs.filter((x) => catKardex(x) === 'ventas').reduce((s, x) => s + Math.abs(Number(x.cantidad) || 0), 0);
    if (aperturas.length !== 1) return { nombre: `Resultados para «${texto.trim()}»`, vendidas };
    const [id, a] = aperturas[0];
    const suyos = movs.filter((x) => (x.productoId || x.nombreProducto) === id).sort((x, y) => toDate(x.fecha).getTime() - toDate(y.fecha).getTime());
    const suma = (c: CatKardex) => suyos.filter((x) => catKardex(x) === c).reduce((s, x) => s + Math.abs(Number(x.cantidad) || 0), 0);
    return { nombre: a.nombre, vendidas, inicial: a.inicial, final: suyos.at(-1)?.existenciaNueva ?? a.inicial, compras: suma('entradas'), reingresadas: suma('eliminados') };
  }, [inv, t, aperturas]); // eslint-disable-line react-hooks/exhaustive-deps

  const abierto = !m.configPeriodo?.fin;
  const bloqueAperturas = verAperturas && aperturas.map(([k, a]) => (
    <FilaApertura key={k} icono={PackageSearch} tono="marino" titulo={a.nombre} sub="Apertura · inicio de turno" cifra={`${a.inicial} uds`} pie="existencia al abrir" />
  ));

  return (
    <>
      <Buscador valor={texto} onCambio={setTexto} placeholder="Producto, referencia o motivo" asc={asc} onOrden={setAsc} filtrado={tipo !== 'todos'}
        filtros={<Chips<FiltroKardex> valor={tipo} onCambio={setTipo} opciones={[
        ['todos', 'Todos', inv.length], ['ventas', 'Ventas', cuenta('ventas')], ['entradas', 'Entradas', cuenta('entradas')],
        ['eliminados', 'Eliminados', cuenta('eliminados')], ['ajustes', 'Ajustes', cuenta('ajustes')],
      ]} />} />
      {resumen && (
        <div className="shrink-0 rounded-2xl bg-[#E6EDF8] p-3">
          <p className="text-[15px] font-bold truncate">{resumen.nombre}</p>
          {resumen.inicial !== undefined ? (
            <>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([[resumen.inicial, 'al abrir', ''], [resumen.vendidas, 'vendidas', 'text-[#B26A00]'], [resumen.final, abierto ? 'ahora' : 'al cerrar', '']] as const).map(([v, e, c]) => (
                  <div key={e} className="rounded-xl bg-white px-3 py-2"><b className={cn('block text-[20px] font-extrabold tabular-nums', c)}>{v}</b><span className="text-[12px] text-[#5A6B85]">{e}</span></div>
                ))}
              </div>
              {(resumen.compras! > 0 || resumen.reingresadas! > 0) && (
                <p className="mt-2 text-[12.5px] text-[#5A6B85]">
                  {[resumen.compras && `+${resumen.compras} en entradas`, resumen.reingresadas && `+${resumen.reingresadas} reingresadas por eliminación`].filter(Boolean).join(' · ')}
                </p>
              )}
            </>
          ) : <p className="mt-1 text-[14px] text-[#5A6B85]">Vendidas en el turno: <b className="text-[#14284B]">{resumen.vendidas} uds.</b></p>}
        </div>
      )}
      <div className="flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {asc && bloqueAperturas}
        {m.isLoadingInventario ? <Vacio titulo="Cargando movimientos…" /> : lista.length === 0 && !verAperturas ? (
          <Vacio icono={PackageSearch} titulo={t ? 'Ningún movimiento coincide' : 'Sin movimientos de inventario en este turno'} texto="Los movimientos del kardex aparecerán aquí." />
        ) : lista.length === 0 ? (
          <p className="py-4 text-center text-[13.5px] text-[#8A97AB]">Sin movimientos posteriores en este turno.</p>
        ) : visibles.map((x, i) => {
          const c = Number(x.cantidad) || 0;
          const cat = catKardex(x);
          const elim = cat === 'eliminados';
          const [I, tono] = elim ? [RotateCcw, 'rojo' as const] : cat === 'ajustes' ? [SlidersHorizontal, 'ambar' as const] : c > 0 ? [ArrowUpRight, 'verde' as const] : [ArrowDownRight, 'ambar' as const];
          const tipoTxt = x.tipoMovimiento || (elim ? 'Producto eliminado' : c > 0 ? 'Entrada' : 'Salida');
          return (
            <FilaMov key={x.id || i} icono={I} tono={tono} resaltada={elim} titulo={x.nombreProducto || 'Producto'}
              sub={`${hora(x.fecha)} · ${tipoTxt}`}
              cifra={signo(c)} cifraClase={elim ? 'text-[#C0392B]' : c > 0 ? 'text-[#1F8A4C]' : 'text-[#B26A00]'}
              onClick={() => onDetalle({
                titulo: x.nombreProducto || 'Producto', sub: tipoTxt,
                filas: [
                  ['Fecha', fechaLarga(x.fecha)], ['Hace', hace(x.fecha)], ...(x.referencia ? [['Referencia', x.referencia] as [string, string]] : []),
                  ['Cantidad', signo(c), elim ? 'text-[#C0392B]' : c > 0 ? 'text-[#1F8A4C]' : 'text-[#B26A00]'],
                  ['Existencia antes', String(x.existenciaAnterior ?? '—')], ['Existencia después', String(x.existenciaNueva ?? '—')],
                ],
                nota: elim ? 'Este producto se eliminó de una cuenta o se anuló la venta, y su existencia se reingresó al inventario.' : undefined,
              })} />
          );
        })}
        <VerMas resto={lista.length - visibles.length} onClick={() => setLimite(limite + PASO)} />
        {!asc && bloqueAperturas}
      </div>
    </>
  );
}
