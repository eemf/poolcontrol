'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { PiggyBank } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { toDate, useHistorialCuadreTragamonedas, type CuadreConId } from '../_hooks/use-historial-cuadre-tragamonedas';
import { Cabecera } from '@/app/dashboard/compras/_components/movil/paginas-compra';

const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
const fecha = (c: CuadreConId) => format(toDate(c.fecha), 'd MMM yyyy · h:mm a', { locale: es });
const procesado = (c: CuadreConId) => c.estado === 'procesado';

/** Historial de cuadres en una hoja emergente; el hook solo se monta la primera vez que se abre. */
export function HojaHistorialCuadres({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [usada, setUsada] = useState(open);
  useEffect(() => { if (open) setUsada(true); }, [open]);
  return usada ? <Historial open={open} onOpenChange={onOpenChange} /> : null;
}

function Historial({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const h = useHistorialCuadreTragamonedas();
  const [abierto, setAbierto] = useState<CuadreConId | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  const lista = h.cuadresFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);

  const pagina = abierto ? (
    <>
      <Cabecera titulo={`Cuadre #${abierto.idCuadre}`} sub={fecha(abierto)} onAtras={() => setAbierto(null)}
        derecha={<span className={cn('shrink-0 h-6 px-2.5 rounded-full text-[12.5px] font-semibold inline-flex items-center', procesado(abierto) ? 'bg-[#E4F4EA] text-[#1F8A4C]' : 'bg-[#FDF0D8] text-[#B26A00]')}>{procesado(abierto) ? 'Procesado' : 'Pendiente'}</span>} />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-8 space-y-4"><Detalle c={abierto} /></div>
    </>
  ) : null;

  return (
    <HojaMovil open={open} onOpenChange={(o) => { if (!o) setAbierto(null); onOpenChange(o); }} titulo="Historial de cuadres" altoFijo="90dvh"
      pagina={pagina ? { contenido: pagina, onAtras: () => setAbierto(null) } : undefined}>
      <div className="flex-1 flex flex-col">
        {buscando ? (
          <CampoLupa valor={h.filtro} onCambio={h.setFiltro} placeholder="Número de cuadre…" onCerrar={() => setBuscando(false)} />
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex-1 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
              {([[false, 'Pendientes', h.totalPendientes], [true, 'Todos', null]] as const).map(([v, t, n]) => (
                <button key={t} type="button" onClick={() => h.setMostrarTodos(v)}
                  className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold', h.mostrarTodos === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
                  {t}
                  {!!n && <span className="min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black bg-[#B26A00] text-white">{n}</span>}
                </button>
              ))}
            </div>
            <BotonLupa onClick={() => setBuscando(true)} />
          </div>
        )}

        {!h.cargando && lista.length > 0 && (
          <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'cuadre' : 'cuadres'} · {q(lista.reduce((s, c) => s + (c.gananciaATrasladar || 0), 0))} a Caja Chica</p>
        )}

        <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
          {h.error ? <Vacio icono={PiggyBank} titulo="No se pudo cargar" texto={h.error.message} />
            : h.cargando ? <EsqueletoLista className="mt-1" />
            : lista.length === 0 ? <Vacio icono={PiggyBank} titulo={h.filtro ? 'Sin resultados' : h.mostrarTodos ? 'No hay cuadres' : 'Sin cuadres pendientes'}
                texto={h.filtro ? `Ningún cuadre con «${h.filtro}».` : 'Los cuadres de tragamonedas aparecerán aquí.'} />
            : lista.slice(0, cuantos).map((c) => (
              <FilaMov key={c.id} icono={PiggyBank} tono={procesado(c) ? 'verde' : 'ambar'} titulo={`Cuadre #${c.idCuadre}`} sub={fecha(c)}
                cifra={q(c.gananciaATrasladar || 0)} pie={<span className={procesado(c) ? 'text-[#1F8A4C]' : 'text-[#B26A00]'}>{procesado(c) ? 'Procesado' : 'Pendiente'}</span>}
                onClick={() => setAbierto(c)} />
            ))}
        </div>
        {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}
      </div>
    </HojaMovil>
  );
}

/** Detalle de un cuadre: el neto y a dónde fue, de dónde salió (por máquina) y lo que se quedó. Sin filas en cero. */
function Detalle({ c }: { c: CuadreConId }) {
  const r = c.resumen;
  const neto = (r?.totalManual || 0) + (r?.totalExtraccionNeta || 0) - (r?.totalBase || 0);
  const caja = c.gananciaATrasladar || 0;
  const resto = neto - caja;
  const pct = neto > 0 ? Math.min(100, Math.max(0, (caja / neto) * 100)) : 0;
  const maquinas: any[] = c.maquinas || [];
  const tarjeta = 'rounded-2xl bg-white px-4';
  const titulo = 'text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5';

  return (
    <>
      <div className={cn(tarjeta, 'py-3.5')}>
        <p className="text-[13.5px] text-[#5A6B85]">Neto del período</p>
        <p className={cn(CIFRA, 'text-[30px] leading-tight', neto < 0 && 'text-[#C0392B]')}>{qN(neto)}</p>
        {neto > 0 && (
          <>
            <div className="mt-3 h-2.5 rounded-full bg-[#E3E8F0] overflow-hidden"><div className="h-full rounded-full bg-[#0B7C77]" style={{ width: `${pct}%` }} /></div>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              <div><p className="text-[12.5px] text-[#5A6B85] flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#0B7C77]" />A Caja Chica</p><p className="text-[16px] font-bold tabular-nums">{q(caja)}</p></div>
              {Math.abs(resto) >= 0.005 && <div><p className="text-[12.5px] text-[#5A6B85] flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#C9D3E1]" />Sin trasladar</p><p className="text-[16px] font-bold tabular-nums">{qN(resto)}</p></div>}
            </div>
          </>
        )}
      </div>

      {maquinas.length > 0 && (
        <div>
          <p className={titulo}>De dónde salió</p>
          <div className={cn(tarjeta, 'divide-y divide-[#EEF1F6]')}>
            {maquinas.map((m) => {
              const partes = [
                m.extraccion && `extracción ${q(m.extraccion)}`, m.montoManual && `a mano ${q(m.montoManual)}`,
                m.base && `− base ${q(m.base)}`, m.deuda && `deuda ${q(m.deuda)}`,
              ].filter(Boolean) as string[];
              const total = (m.extraccion || 0) + (m.montoManual || 0) - (m.base || 0);
              return (
                <div key={m.id} className="py-3 flex items-center gap-3">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{m.nombre}</span>
                    {partes.length > 1 && <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums truncate">{partes.join(' · ').replace(/^./, (x) => x.toUpperCase())}</span>}
                    {partes.length === 1 && <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{partes[0].split(' ')[0].replace(/^./, (x) => x.toUpperCase())}</span>}
                  </span>
                  <span className="text-[15.5px] font-bold tabular-nums">{qN(total)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(!!c.existenciaSiguiente || !!c.efectivoAcumuladoSiguiente) && (
        <div>
          <p className={titulo}>Se quedó para el siguiente período</p>
          <div className="grid grid-cols-2 gap-2">
            <div className={cn(tarjeta, 'py-3')}><p className="text-[12.5px] text-[#5A6B85]">Monedas</p><p className="text-[20px] font-bold tabular-nums">{(c.existenciaSiguiente || 0).toLocaleString('es-GT')}</p></div>
            <div className={cn(tarjeta, 'py-3')}><p className="text-[12.5px] text-[#5A6B85]">Efectivo</p><p className="text-[20px] font-bold tabular-nums">{q(c.efectivoAcumuladoSiguiente || 0)}</p></div>
          </div>
        </div>
      )}

      {c.observaciones && (
        <div>
          <p className={titulo}>Nota</p>
          <p className={cn(tarjeta, 'py-3 text-[15px]')}>{c.observaciones}</p>
        </div>
      )}
    </>
  );
}
