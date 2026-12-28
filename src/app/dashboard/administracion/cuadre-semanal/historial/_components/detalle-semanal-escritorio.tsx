'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Firestore } from 'firebase/firestore';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { DetalleCuadre, EstadoCuadre, qN, SeccionCuadre } from '@/app/dashboard/administracion/_components/piezas-detalle-cuadre';
import type { CuadreSemanalConId } from '../_hooks/use-historial-cuadre-semanal';
import { useRegistrosSemanal } from '../_hooks/use-registros-semanal';

/** Detalle de un cuadre semanal en escritorio: cifras, cuentas y cada registro que entró o salió. */
export function DetalleSemanalEscritorio({ c, firestore, sucursalId }: { c: CuadreSemanalConId; firestore: Firestore | null; sucursalId: string | null }) {
  const { entra, sale, entradas, salidas } = useRegistrosSemanal(c, firestore, sucursalId);
  const filas = (l: typeof entradas, signo: string, color: string) => l && l.map((f) => ({ ...f, valor: `${signo}${qq(f.monto)}`, color }));
  return (
    <DetalleCuadre titulo={`Cuadre semanal #${c.idCuadreSemanal}`} sub={format(c.fecha.toDate(), "d 'de' MMMM yyyy, h:mm a", { locale: es })}
      estado={<EstadoCuadre listo={c.estadoMensual === 'procesado'} />} cuentas={c.cuentas} nota={c.observaciones}
      cifras={[['Entró', qq(entra), 'text-emerald-400'], ['Salió', qq(sale), 'text-rose-400'], ['Calculado', qN(c.resumen.balanceNetoCalculado), 'text-slate-50'], ['Liquidado', qN(c.resumen.balanceLiquidado), 'text-sky-400']]}>
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 xl:grid-cols-2">
        <SeccionCuadre titulo="Entradas" filas={filas(entradas, '+', 'text-emerald-400')} vacio="No hubo entradas." />
        <SeccionCuadre titulo="Salidas" filas={filas(salidas, '−', 'text-rose-400')} vacio="No hubo salidas." />
      </div>
    </DetalleCuadre>
  );
}
