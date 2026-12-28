import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { DetalleCuadre, EstadoCuadre, qN, SeccionCuadre } from '@/app/dashboard/administracion/_components/piezas-detalle-cuadre';
import { toDate, type CuadreConId } from '../_hooks/use-historial-cuadre-tragamonedas';

/** Detalle de un cuadre de tragamonedas en escritorio: cifras, cada máquina y lo que quedó para el siguiente período. */
export function DetalleTragamonedasEscritorio({ c }: { c: CuadreConId }) {
  const r = c.resumen;
  return (
    <DetalleCuadre titulo={`Cuadre #${c.idCuadre}`} sub={format(toDate(c.fecha), "d 'de' MMMM yyyy, h:mm a", { locale: es })} estado={<EstadoCuadre listo={c.estado === 'procesado'} />} nota={c.observaciones}
      cifras={[['Manual', qq(r?.totalManual || 0), 'text-slate-50'], ['Base', qq(r?.totalBase || 0), 'text-slate-50'], ['Deuda', qq(r?.totalDeuda || 0), 'text-rose-400'], ['Extracción neta', qN(r?.totalExtraccionNeta || 0), 'text-emerald-400']]}>
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 xl:grid-cols-2">
        <SeccionCuadre titulo="Máquinas" vacio="Sin máquinas registradas."
          filas={(c.maquinas || []).map((m: any) => ({ key: m.id, titulo: m.nombre, sub: `Manual ${qq(m.montoManual)} · Deuda ${qq(m.deuda)}`, valor: qN(m.extraccion || 0), color: 'text-emerald-400' }))} />
        <SeccionCuadre titulo="Traslado y siguiente período" filas={[
          { key: 'traslado', titulo: 'Trasladado', valor: qN(c.gananciaATrasladar || 0), color: 'text-sky-400' },
          { key: 'monedas', titulo: 'Existencia de monedas', valor: String(c.existenciaSiguiente ?? 0) },
          { key: 'efectivo', titulo: 'Efectivo acumulado', valor: qq(c.efectivoAcumuladoSiguiente || 0) },
        ]} />
      </div>
    </DetalleCuadre>
  );
}
