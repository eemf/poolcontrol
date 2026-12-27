'use client';

import { cn } from '@/lib/utils';
import { useResumenSala } from '../income-summary';
import { datos, useAhora, type M } from './comun';
import { AccionesPanel, CuentaPanel } from './cuenta-panel';
import { CobrosPanel } from './cobros-panel';
import { Acciones, Anillo, BarraSala, Cabecera } from './anillo-piezas';

/** Sala de juegos en escritorio (diseño Anillos con panel): todas las estaciones como tarjetas; al lado lo cobrado en el turno, solo cuando ya hay cobros. */
export function SalaEscritorio({ m }: { m: M }) {
  const ahora = useAhora();
  const lista = m.mesasData ?? []; // siempre por número de mesa: una tarjeta no cambia de lugar al iniciar o cobrar
  const { resumen, totalGeneral } = useResumenSala(m.generalesRef, m.sucursalId);
  const conCobros = resumen.length > 0;
  return (
    <div className="space-y-5">
      <BarraSala m={m} ahora={ahora} />
      <div className={cn('grid gap-5 items-start', conCobros && 'grid-cols-[minmax(0,1fr)_340px]')}>
        <div className={cn('grid grid-cols-2 gap-4 items-start', conCobros ? '2xl:grid-cols-3' : 'xl:grid-cols-3 2xl:grid-cols-4')}>
          {lista.map((mesa) => {
            const d = datos(mesa, m, ahora);
            return (
              <article key={mesa.id} className={cn('rounded-[22px] bg-[#1e1e1e] p-5 ring-1', d.agotado ? 'ring-rose-500/60' : 'ring-transparent')}>
                <Cabecera mesa={mesa} m={m} ahora={ahora} />
                <div className="my-4 flex justify-center"><Anillo mesa={mesa} m={m} ahora={ahora} tam={150} /></div>
                {d.ocupada ? (
                  <><CuentaPanel mesa={mesa} m={m} ahora={ahora} /><div className="mt-4"><AccionesPanel mesa={mesa} m={m} ahora={ahora} /></div></>
                ) : <Acciones mesa={mesa} m={m} ocupada={false} />}
              </article>
            );
          })}
        </div>
        {conCobros && <aside><CobrosPanel resumen={resumen} totalGeneral={totalGeneral} /></aside>}
      </div>
    </div>
  );
}
