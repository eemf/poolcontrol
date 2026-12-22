'use client';

import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Package, RotateCcw, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { catKardex, signo, type CatKardex, type M } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Barra, Hito, Lista } from './piezas-monitoreo';
import { cuando, porFecha, useLista } from './listas';

type Mov = NonNullable<M['inventario']>[number];
const esMoneda = (nombre?: string) => (nombre || '').toLowerCase().includes('moneda');
const unidades = (movs: { cantidad?: number }[]) => movs.reduce((s, x) => s + Math.abs(Number(x.cantidad) || 0), 0);

/**
 * Kardex del turno solo de productos (sin monedas): por producto, la existencia al abrir, lo que salió y entró, y con
 * cuánto quedó; y los movimientos uno por uno.
 */
export function useKardex(m: M) {
  return useMemo(() => {
    const movs = (m.inventario || []).filter((x) => !esMoneda(x.nombreProducto)).sort(porFecha(true));
    const abierto = !m.configPeriodo?.fin;
    const catalogo = new Map((m.productos || []).map((p) => [p.id, p]));
    type P = { id: string; nombre: string; inicial: number; final: number; vendidas: number; entraron: number; devueltas: number; ajuste: number; movs: number; neto: number; valido: number | null; despues: number; lista: Mov[] };
    const mapa = new Map<string, P>();
    movs.forEach((x) => {
      const id = x.productoId || x.nombreProducto || '?';
      const p = mapa.get(id) ?? { id, nombre: x.nombreProducto || 'Producto', inicial: 0, final: 0, vendidas: 0, entraron: 0, devueltas: 0, ajuste: 0, movs: 0, neto: 0, valido: null, despues: 0, lista: [] };
      const c = Number(x.cantidad) || 0, cat = catKardex(x);
      if (cat === 'ventas') p.vendidas += Math.abs(c); else if (cat === 'entradas') p.entraron += Math.abs(c); else if (cat === 'eliminados') p.devueltas += Math.abs(c); else if (cat === 'ajustes') p.ajuste += c;
      p.neto += c; p.movs++; p.lista.push(x);
      // Hay registros con la existencia mal guardada (p. ej. consumo de mesa «0 → 0»): solo se confía en los que cuadran con su cantidad.
      const ant = Number(x.existenciaAnterior), nue = Number(x.existenciaNueva);
      if (Number.isFinite(ant) && Number.isFinite(nue) && nue - ant === c) { p.valido = nue; p.despues = 0; } else p.despues += c;
      mapa.set(id, p);
    });
    // Existencia final: la de hoy en el turno abierto; en uno cerrado, la del último registro que cuadra más lo que vino después.
    // La de apertura sale hacia atrás: final menos todo lo que se movió en el turno.
    mapa.forEach((p) => {
      const hoy = catalogo.get(p.id)?.existencia;
      p.final = abierto && hoy !== undefined ? hoy : (p.valido ?? 0) + p.despues;
      p.inicial = p.final - p.neto;
    });
    const queda = new Map<Mov, number>();
    mapa.forEach((p) => { let n = p.inicial; p.lista.forEach((x) => { n += Number(x.cantidad) || 0; queda.set(x, n); }); });
    // En el turno abierto también salen los productos sin movimientos: su existencia de hoy es la del inicio.
    if (abierto) (m.productos || []).forEach((p) => {
      if (!p.esVirtual && !esMoneda(p.nombre) && !mapa.has(p.id)) mapa.set(p.id, { id: p.id, nombre: p.nombre, inicial: p.existencia || 0, final: p.existencia || 0, vendidas: 0, entraron: 0, devueltas: 0, ajuste: 0, movs: 0, neto: 0, valido: null, despues: 0, lista: [] });
    });
    const productos = [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
    const de = (c: CatKardex) => movs.filter((x) => catKardex(x) === c);
    return { movs, productos, queda, vendidas: unidades(de('ventas')), entraron: unidades(de('entradas')), devueltas: unidades(de('eliminados')), ajustes: de('ajustes').length };
  }, [m.inventario, m.productos, m.configPeriodo]);
}

type Filtro = 'todos' | Exclude<CatKardex, 'otro'>;

/** Icono, color y nombre de cada movimiento del kardex. */
const estilo = (x: Mov): [LucideIcon, string, string] => {
  const c = Number(x.cantidad) || 0, cat = catKardex(x);
  const nombre = x.tipoMovimiento || (c > 0 ? 'Entrada' : 'Salida');
  return cat === 'eliminados' ? [RotateCcw, 'text-rose-400', nombre] : cat === 'ajustes' ? [SlidersHorizontal, 'text-amber-400', nombre] : c > 0 ? [ArrowUpRight, 'text-emerald-400', nombre] : [ArrowDownRight, 'text-amber-400', nombre];
};
const colorDe = (x: Mov) => (catKardex(x) === 'eliminados' ? 'text-rose-400' : (Number(x.cantidad) || 0) > 0 ? 'text-emerald-400' : 'text-amber-400');

/**
 * Una sola línea de tiempo con los movimientos de productos en el orden en que pasaron. Al buscar, se queda solo con
 * ese producto y, si es uno solo, empieza con su existencia al abrir y termina con la de ahora (o al cerrar).
 */
export function ListaKardex({ m }: { m: M }) {
  const k = useKardex(m), l = useLista<Filtro>('todos'), hora = cuando(m);
  const turnoAbierto = !m.configPeriodo?.fin;
  const cuenta = (c: CatKardex) => k.movs.filter((x) => catKardex(x) === c).length;
  // k.movs ya viene en orden; al invertirlo (y no reordenar) los de la misma hora conservan su secuencia real.
  const movs = useMemo(() => {
    const r = k.movs
      .filter((x) => !l.t || [x.nombreProducto, x.tipoMovimiento, x.referencia].some((v) => (v || '').toLowerCase().includes(l.t)))
      .filter((x) => l.filtro === 'todos' || catKardex(x) === l.filtro);
    return l.asc ? r : r.reverse();
  }, [k.movs, l.t, l.filtro, l.asc]);
  // Producto buscado: el único que coincide por nombre.
  const coinciden = l.t ? k.productos.filter((p) => p.nombre.toLowerCase().includes(l.t)) : [];
  const p = coinciden.length === 1 ? coinciden[0] : null;
  const inicio = p && <Hito marca {...hora(m.configPeriodo!.inicio)} I={Package} color="text-sky-400" titulo={`Apertura · ${p.nombre}`} sub="Existencia al abrir el turno" cifra={String(p.inicial)} cifraColor="text-slate-100" pie="Al abrir" />;
  const fin = p && <Hito marca {...hora(m.configPeriodo!.fin ?? new Date())} I={Package} color="text-sky-400" titulo={`${turnoAbierto ? 'Existencia ahora' : 'Cierre del turno'} · ${p.nombre}`}
    sub={[p.vendidas && `${p.vendidas} vendidas`, p.entraron && `${p.entraron} entraron`, p.devueltas && `${p.devueltas} devueltas`, p.ajuste && `ajuste ${signo(p.ajuste)}`].filter(Boolean).join(' · ') || 'Sin movimientos en el turno'}
    cifra={String(p.final)} cifraColor="text-slate-100" pie={turnoAbierto ? 'Ahora' : 'Al cerrar'} />;

  return (
    <>
      <Barra texto={l.texto} onTexto={l.setTexto} placeholder="Buscar producto, referencia o motivo" asc={l.asc} onAsc={l.setAsc} filtro={l.filtro} onFiltro={l.setFiltro}
        filtros={[['todos', 'Todos', k.movs.length], ['ventas', 'Ventas', cuenta('ventas')], ['entradas', 'Entradas', cuenta('entradas')], ['eliminados', 'Devueltos', cuenta('eliminados')], ['ajustes', 'Ajustes', cuenta('ajustes')]]} />
      {!l.t && <p className="-mt-1 text-[12.5px] text-slate-400">Busca un producto para ver solo su línea de tiempo, desde la existencia al abrir.</p>}
      <Lista cargando={m.isLoadingInventario} asc={l.asc} resto={movs.length - l.ver} onMas={l.mas}
        apertura={inicio} cierre={fin}
        vacio={movs.length ? null : l.t ? (p ? 'Este producto no tuvo movimientos en el turno.' : 'Nada coincide con la búsqueda.') : 'Todavía no hay movimientos de productos en este turno.'}>
        {movs.slice(0, l.ver).map((x, i) => {
          const c = Number(x.cantidad) || 0, [I, color, nombre] = estilo(x);
          return <Hito key={x.id || i} {...hora(x.fecha)} I={I} color={color} titulo={p ? nombre : x.nombreProducto || 'Producto'} sub={[p ? '' : nombre, x.referencia].filter(Boolean).join(' · ')}
            cifra={signo(c)} cifraColor={colorDe(x)} pie={`Quedan ${k.queda.get(x) ?? x.existenciaNueva ?? '—'}`} />;
        })}
      </Lista>
    </>
  );
}
