'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, Dices, Gamepad2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/firebase/servicios/utils';
import { Grupo, Kpis, Segmentado } from '@/components/movil/kit-movil';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import type { UseMesasReturn } from '../_hooks/use-mesas';
import { useResumenSala } from './income-summary';
import { EstacionMovil, q } from './estacion-movil';

const FILTROS = ['Todas', 'Ocupadas', 'Libres'];

/**
 * Sala de juegos en el teléfono: siempre en modo claro (estilo Dist. La Fe 2.0).
 * Usa el mismo hook y los mismos diálogos que el escritorio; mientras está visible,
 * la clase `dialogos-claros` en <body> pinta esos diálogos en claro (ver globals.css).
 */
export function SalaMovil({ mesas }: { mesas: UseMesasReturn }) {
  const { mesasData, isLoading, serverOffset, generalesRef, sucursalId } = mesas;
  const { resumen, cargandoResumen, totalGeneral } = useResumenSala(generalesRef, sucursalId);
  const [filtro, setFiltro] = useState(FILTROS[0]);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    const id = setInterval(() => setAhora(Date.now()), 15000);
    return () => {
      document.body.classList.remove(...clases);
      clearInterval(id);
    };
  }, []);

  const lista = mesasData ?? [];
  const ocupadas = lista.filter((m) => m.estado === 'ocupado');
  const porCobrar = ocupadas.reduce(
    (s, m) => s + mesas.calcularCostoAlquilerReal(m) + (m.consumos ?? []).reduce((a: number, c: any) => a + c.total, 0),
    0,
  );
  const visibles = lista.filter((m) => filtro === 'Todas' || (filtro === 'Ocupadas') === (m.estado === 'ocupado'));
  const agotado = (m: (typeof lista)[number]) =>
    m.estado === 'ocupado' && m.modoJuego === 'definido' && !!m.horaInicio && !!m.tiempoDefinido &&
    ahora + (serverOffset || 0) > toDate(m.horaInicio).getTime() + m.tiempoDefinido * 1000;

  return (
    <div
      style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-full bg-[#F4F7FB] px-4 pt-4 pb-32 space-y-3.5 text-[#14284B] antialiased')}
    >
      <div>
        <h1 className={TITULO}>Sala de juegos</h1>
        <p className="text-[13px] text-[#5A6B85] mt-0.5">Mesas y consolas en vivo</p>
      </div>

      <Kpis kpis={[['Ocupadas', `${ocupadas.length} de ${lista.length}`], ['Por cobrar', q(porCobrar)], ['Cobrado', q(totalGeneral)]]} />
      <Segmentado opciones={FILTROS} valor={filtro} onChange={setFiltro} />

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#0B7C77]" /></div>
      ) : visibles.length === 0 ? (
        <p className="text-center text-[14px] text-[#5A6B85] py-10">
          {filtro === 'Ocupadas' ? 'No hay estaciones ocupadas.' : filtro === 'Libres' ? 'Todas las estaciones están ocupadas.' : 'Esta sucursal no tiene estaciones.'}
        </p>
      ) : (
        <div className="space-y-3">
          {visibles.map((m) => (
            <EstacionMovil
              key={m.id}
              mesa={m}
              tarifa={mesas.obtenerTarifaMesa(m.tarifaId)}
              alquiler={mesas.calcularCostoAlquilerReal(m)}
              agotado={agotado(m)}
              onIniciar={() => mesas.handleOpenModal(m, 'iniciar')}
              onCobrar={() => mesas.handleOpenModal(m, 'cobrar')}
              onConsumo={() => mesas.handleOpenConsumo(m)}
              onTraslado={() => mesas.handleOpenTraslado(m)}
              onAjuste={() => mesas.handleOpenAjusteTiempo(m)}
              onEliminarConsumo={(id) => mesas.handleOpenEliminarConsumo(m.id, id)}
              serverOffset={serverOffset || 0}
            />
          ))}
        </div>
      )}

      <Grupo titulo="Cobros de tiempo del turno">
        {cargandoResumen ? (
          <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-[#0B7C77]" /></div>
        ) : resumen.length === 0 ? (
          <p className="px-4 py-5 text-[13px] text-[#5A6B85]">Sin cobros registrados en este turno.</p>
        ) : (
          resumen.map((r) => {
            const Icono = r.tipoDeMesa === 'Consola' ? Gamepad2 : Dices;
            const open = abierta === r.numeroMesa;
            return (
              <div key={r.numeroMesa}>
                <button onClick={() => setAbierta(open ? null : r.numeroMesa)} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-[#EDF1F7]">
                  <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] flex items-center justify-center text-[#0B7C77]"><Icono className="h-5 w-5" strokeWidth={1.9} /></span>
                  <div className="flex-1 min-w-0 leading-tight">
                    <p className="text-[14px] font-bold truncate">{r.tipoDeMesa} {r.numeroMesa}</p>
                    <p className="text-[12.5px] text-[#5A6B85]">{r.sesiones.length} {r.sesiones.length === 1 ? 'cobro' : 'cobros'}</p>
                  </div>
                  <span className="text-[14px] font-bold tabular-nums">{q(r.total)}</span>
                  <ChevronDown className={cn('h-4 w-4 text-[#A9B8D0] transition-transform', open && 'rotate-180')} />
                </button>
                {open && (
                  <ul className="bg-[#F4F7FB] divide-y divide-[#DCE3EE]">
                    {r.sesiones.map((s) => (
                      <li key={s.id} className="flex items-center gap-3 pl-[68px] pr-4 py-2 text-[12.5px]">
                        <span className="flex-1 min-w-0 truncate">{s.tiempo} · {format(s.fecha, 'h:mm a')}</span>
                        <span className="text-[#5A6B85]">{s.metodoPago}</span>
                        <span className="font-bold tabular-nums">{q(s.costo)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </Grupo>
    </div>
  );
}
