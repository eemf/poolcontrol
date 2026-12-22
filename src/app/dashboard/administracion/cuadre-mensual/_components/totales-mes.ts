import type { useCuadreMensual } from '../_hooks/use-cuadre-mensual';

export type M = ReturnType<typeof useCuadreMensual>;
type Resumen = Record<string, number | undefined>;
export type FilaCalculo = { t: string; v: number; sale?: boolean };

/** Lo que entra y lo que sale de un resumen (de una semana o del mes), solo con lo que tiene monto. */
export function filasCalculo(r: Resumen): FilaCalculo[] {
  const f: FilaCalculo[] = [
    { t: 'Efectivo', v: r.totalIngresosEfectivo || 0 }, { t: 'Tarjeta', v: r.totalIngresosTarjeta || 0 },
    { t: 'Tragamonedas', v: r.totalIngresosTragamonedas || 0 }, { t: 'Traslados', v: r.totalIngresosTraslados || 0 },
    { t: 'Cuentas cobradas en otra sucursal', v: r.totalIngresosTrasladosCuentas || 0 },
    { t: 'Compras', v: r.totalCompras || 0, sale: true }, { t: 'Gastos', v: r.totalGastos || 0, sale: true },
    { t: 'Cuentas de otra sucursal', v: r.totalEgresosTrasladosCuentas || 0, sale: true },
  ];
  return f.filter((x) => x.v > 0);
}

/** Totales de las semanas marcadas (el resumen del hook solo trae efectivo, tarjeta, compras y gastos). */
export function totalesMes(m: M) {
  const lista = m.cuadresSemanales || [];
  const sel = lista.filter((c) => m.selectedCuadres.has(c.id)).map((c) => c.resumen as unknown as Resumen);
  const sum = (k: string) => sel.reduce((a, x) => Math.round((a + Math.round((Number(x[k]) || 0) * 100) / 100) * 100) / 100, 0);
  const r = m.resumenMensual;
  const todo: Resumen = {
    totalIngresosEfectivo: r.totalIngresosEfectivo, totalIngresosTarjeta: r.totalIngresosTarjeta, totalCompras: r.totalCompras, totalGastos: r.totalGastos,
    totalIngresosTragamonedas: sum('totalIngresosTragamonedas'), totalIngresosTraslados: sum('totalIngresosTraslados'),
    totalIngresosTrasladosCuentas: sum('totalIngresosTrasladosCuentas'), totalEgresosTrasladosCuentas: sum('totalEgresosTrasladosCuentas'),
  };
  const filas = filasCalculo(todo);
  const entra = filas.filter((x) => !x.sale).reduce((a, x) => a + x.v, 0);
  const sale = filas.filter((x) => x.sale).reduce((a, x) => a + x.v, 0);
  return { lista, n: m.selectedCuadres.size, filas, entra, sale };
}
