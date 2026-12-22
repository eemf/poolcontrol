import { useMemo } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { useCuadreSemanal } from '../_hooks/use-cuadre-semanal';

export type S = ReturnType<typeof useCuadreSemanal>;
export type Tipo = Parameters<S['handleSelect']>[2];
export type Item = { key: string; id: string; tipo: Tipo; titulo: string; sub: string; monto: number; marcado: boolean; raw?: any };
export type Grupo = { titulo: string; items: Item[] };
const f = (x: any) => (x?.toDate ? format(x.toDate(), 'd MMM · h:mm a', { locale: es }) : '');

/** Entradas y salidas pendientes del cuadre semanal, agrupadas por sección (la misma lista en móvil y escritorio). */
export function useGruposSemanal(s: S): [Grupo[], Grupo[]] {
  // Mismas secciones y orden que en escritorio, para no mezclar efectivo, tarjeta, traslados, compras y gastos.
  return useMemo(() => {
    const en: Grupo[] = [
      { titulo: 'Efectivo y monedas', items: s.ingresosFisicosPendientes.map((i: any): Item => i.tipoItem === 'tragamonedas'
        ? { key: `tg-${i.id}`, id: i.id, tipo: 'ingresoTragamonedas', titulo: `Tragamonedas · cuadre #${i.idCuadre}`, sub: f(i.fecha), monto: i.gananciaATrasladar || 0, marcado: s.selectedIngresosTragamonedas.has(i.id), raw: i }
        : { key: `ef-${i.id}`, id: i.id, tipo: 'ingresoEfectivo', titulo: `Caja · cierre #${i.idCuadre}`, sub: f(i.fecha), monto: i.totalLiquidado || 0, marcado: s.selectedIngresosEfectivo.has(i.id), raw: i }) },
      { titulo: 'Tarjeta', items: s.ingresosTarjetaPendientes.map((i: any): Item => ({ key: `tj-${i.id}`, id: i.id, tipo: 'ingresoTarjeta', titulo: `Cierre #${i.idCuadre}`, sub: f(i.fecha), monto: i.pagosTarjeta || 0, marcado: s.selectedIngresosTarjeta.has(i.id), raw: i })) },
      { titulo: 'Traslados por cobrar', items: s.trasladosCobroPendientes.map((t): Item => ({ key: `tr-${t.id}`, id: t.id, tipo: 'ingresoTraslado', titulo: `#TR-${t.idTraslado} a ${t.sucursalDestinoNombre}`, sub: f(t.fechaEnvio), monto: t.costoTotalTraslado || 0, marcado: s.selectedIngresosTraslados.has(t.id), raw: t })) },
      { titulo: 'Cuentas cobradas en otra sucursal', items: s.ingresosTrasladosCuentasPendientes.map((t: any): Item => ({ key: `ci-${t.id}`, id: t.id, tipo: 'ingresoTrasladoCuenta', titulo: `Cuenta de ${t.clienteDestinoNombre}`, sub: `Cobrada en ${t.sucursalDestinoNombre} · ${f(t.fechaTraslado)}`, monto: Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoIngresoOrigen || 0)), marcado: s.selectedIngresosTrasladosCuentas.has(t.id), raw: t })) },
    ];
    const sa: Grupo[] = [
      { titulo: 'Cuentas de otra sucursal cobradas aquí', items: s.egresosTrasladosCuentasPendientes.map((t: any): Item => ({ key: `ce-${t.id}`, id: t.id, tipo: 'egresoTrasladoCuenta', titulo: `Cuenta de ${t.clienteDestinoNombre}`, sub: `Es de ${t.sucursalOrigenNombre} · ${f(t.fechaTraslado)}`, monto: Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoEgresoDestino || 0)), marcado: s.selectedEgresosTrasladosCuentas.has(t.id), raw: t })) },
      { titulo: 'Compras', items: s.comprasPendientes.map((c): Item => ({ key: `co-${c.docId}`, id: c.docId, tipo: 'compra', titulo: `#${c.idCompra} · ${c.proveedorNombre || 'Sin proveedor'}`, sub: f(c.fecha), monto: c.montoTotal || 0, marcado: s.selectedCompras.has(c.docId), raw: c })) },
      { titulo: 'Gastos', items: s.gastosPendientes.map((g): Item => ({ key: `ga-${g.docId}`, id: g.docId, tipo: 'gasto', titulo: g.descripcion, sub: `Gasto #${g.idGasto} · ${f(g.fecha)}`, monto: g.monto || 0, marcado: s.selectedGastos.has(g.docId), raw: g })) },
    ];
    return [en.filter((g) => g.items.length), sa.filter((g) => g.items.length)] as [Grupo[], Grupo[]];
  }, [s]);

}
