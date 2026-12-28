'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Firestore } from 'firebase/firestore';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { DetalleCuadre, qN, SeccionCuadre } from '@/app/dashboard/administracion/_components/piezas-detalle-cuadre';
import type { CuadreMensualConId } from '../_hooks/use-historial-cuadre-mensual';
import { mes, useSemanas } from '../_hooks/use-semanas-mensual';

/** Detalle de un cuadre mensual en escritorio: cifras, de dónde salió el balance y las semanas incluidas. */
export function DetalleMensualEscritorio({ c, firestore, sucursalId }: { c: CuadreMensualConId; firestore: Firestore | null; sucursalId: string | null }) {
  const semanas = useSemanas(c, firestore, sucursalId);
  const r = c.resumen;
  const calculo = ([['Efectivo', r.totalIngresosEfectivo, true], ['Tarjeta', r.totalIngresosTarjeta, true], ['Tragamonedas', r.totalIngresosTragamonedas ?? 0, true], ['Compras', r.totalCompras, false], ['Gastos', r.totalGastos, false]] as const)
    .filter(([, v]) => v).map(([t, v, entra]) => ({ key: t, titulo: t, valor: `${entra ? '+' : '−'}${qq(v)}`, color: entra ? 'text-emerald-400' : 'text-rose-400' }));
  return (
    <DetalleCuadre titulo={mes(c)} sub={`Cuadre mensual #${c.idCuadreMensual} · ${format(c.fecha.toDate(), "d 'de' MMMM yyyy, h:mm a", { locale: es })}`} cuentas={c.cuentas} nota={c.observaciones}
      cifras={[['Calculado', qN(r.balanceNetoCalculado), 'text-slate-50'], ['Liquidado', qN(r.balanceLiquidado), 'text-sky-400']]}>
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 xl:grid-cols-2">
        <SeccionCuadre titulo="De dónde sale el balance" filas={calculo} vacio="Sin movimientos." />
        <SeccionCuadre titulo="Semanas incluidas" vacio="No hay semanas registradas."
          filas={semanas && semanas.map((s) => ({ key: s.id, titulo: `Cuadre semanal #${s.idCuadreSemanal}`, sub: s.fecha?.toDate ? format(s.fecha.toDate(), 'd MMM yyyy, h:mm a', { locale: es }) : '', valor: qN(s.resumen?.balanceLiquidado || 0) }))} />
      </div>
    </DetalleCuadre>
  );
}
