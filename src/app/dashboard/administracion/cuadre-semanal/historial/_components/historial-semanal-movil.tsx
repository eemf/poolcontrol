'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Firestore } from 'firebase/firestore';
import { ArrowRight, CalendarCheck, Loader2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Cabecera } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { useHistorialCuadreSemanal, type CuadreSemanalConId as C } from '../_hooks/use-historial-cuadre-semanal';
import { useRegistrosSemanal } from '../_hooks/use-registros-semanal';
import { LISTA, NOTA } from '@/components/movil/campos';

const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
const fecha = (c: C) => format(c.fecha.toDate(), 'd MMM yyyy · h:mm a', { locale: es });
const procesado = (c: C) => c.estadoMensual === 'procesado';
const Estado = ({ c }: { c: C }) => (
  <span className={cn('shrink-0 h-6 px-2.5 rounded-full text-[12.5px] font-semibold inline-flex items-center', procesado(c) ? 'bg-[#E4F4EA] text-[#1F8A4C]' : 'bg-[#FDF0D8] text-[#B26A00]')}>{procesado(c) ? 'Procesado' : 'Pendiente'}</span>
);

/** Historial de cuadres semanales en una hoja emergente; el hook solo se monta la primera vez que se abre. */
export function HojaHistorialSemanal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [usada, setUsada] = useState(open);
  useEffect(() => { if (open) setUsada(true); }, [open]);
  return usada ? <Historial open={open} onOpenChange={onOpenChange} /> : null;
}

function Historial({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const h = useHistorialCuadreSemanal();
  const [abierto, setAbierto] = useState<C | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  const lista = h.cuadresFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);

  const pagina = abierto ? (
    <>
      <Cabecera titulo={`Cuadre semanal #${abierto.idCuadreSemanal}`} sub={fecha(abierto)} onAtras={() => setAbierto(null)} derecha={<Estado c={abierto} />} />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-8 space-y-4"><Detalle c={abierto} firestore={h.firestore} sucursalId={h.sucursalId} /></div>
    </>
  ) : null;

  return (
    <HojaMovil open={open} onOpenChange={(o) => { if (!o) setAbierto(null); onOpenChange(o); }} titulo="Historial de cuadres semanales" altoFijo="90dvh"
      pagina={pagina ? { contenido: pagina, onAtras: () => setAbierto(null) } : undefined}>
      <div className="flex-1 flex flex-col">
        {buscando ? (
          <CampoLupa valor={h.filtro} onCambio={h.setFiltro} placeholder="Número o nota…" onCerrar={() => setBuscando(false)} />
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

        {!h.cargando && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'cuadre' : 'cuadres'}</p>}

        <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
          {h.error ? <Vacio icono={CalendarCheck} titulo="No se pudo cargar" texto={h.error.message} />
            : h.cargando ? <EsqueletoLista className="mt-1" />
            : lista.length === 0 ? <Vacio icono={CalendarCheck} titulo={h.filtro ? 'Sin resultados' : h.mostrarTodos ? 'No hay cuadres' : 'Sin cuadres pendientes'}
                texto={h.filtro ? `Ningún cuadre con «${h.filtro}».` : 'Los cuadres semanales aparecerán aquí.'} />
            : lista.slice(0, cuantos).map((c) => (
              <FilaMov key={c.id} icono={CalendarCheck} tono={procesado(c) ? 'verde' : 'ambar'} titulo={`Cuadre semanal #${c.idCuadreSemanal}`} sub={fecha(c)}
                cifra={qN(c.resumen.balanceLiquidado)} pie={<span className={procesado(c) ? 'text-[#1F8A4C]' : 'text-[#B26A00]'}>{procesado(c) ? 'Procesado' : 'Pendiente'}</span>}
                onClick={() => setAbierto(c)} />
            ))}
        </div>
        {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}
      </div>
    </HojaMovil>
  );
}

/** Detalle de un cuadre semanal: lo liquidado y entre qué cuentas, y los registros que entraron y salieron. */
function Detalle({ c, firestore, sucursalId }: { c: C; firestore: Firestore | null; sucursalId: string | null }) {
  const r = c.resumen;
  const { entra, sale, entradas, salidas } = useRegistrosSemanal(c, firestore, sucursalId);

  const Lista = ({ titulo, filas, signo }: { titulo: string; filas: typeof entradas; signo: '+' | '−' }) =>
    filas && filas.length === 0 ? null : (
      <div>
        <p className="text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5">{titulo}{filas ? ` (${filas.length})` : ''}</p>
        <div className={LISTA}>
          {!filas ? <div className="py-4 grid place-items-center"><Loader2 className="h-5 w-5 animate-spin text-[#0B7C77]" /></div>
            : filas.map((f) => (
              <div key={f.key} className="py-3 flex items-center gap-3">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold truncate">{f.titulo}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{f.sub}</span>
                </span>
                <span className={cn('text-[15px] font-bold tabular-nums', signo === '+' ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{signo}{q(f.monto)}</span>
              </div>
            ))}
        </div>
      </div>
    );

  const distinto = Math.abs(r.balanceLiquidado - r.balanceNetoCalculado) >= 0.005;
  return (
    <>
      <div className="py-1">
        <p className="text-[13.5px] text-[#5A6B85]">Liquidado</p>
        <p className={cn(CIFRA, 'text-[30px] leading-tight', r.balanceLiquidado < 0 && 'text-[#C0392B]')}>{qN(r.balanceLiquidado)}</p>
        <p className="text-[13px] text-[#5A6B85] tabular-nums">Entró <b className="text-[#1F8A4C]">{q(entra)}</b> · salió <b className="text-[#C0392B]">{q(sale)}</b>{distinto && <> · calculado {qN(r.balanceNetoCalculado)}</>}</p>
        {c.cuentas?.origenNombre && (
          <p className="mt-3 pt-3 border-t border-[#EEF1F6] flex items-center gap-2 text-[14px] font-semibold">
            <span className="font-normal text-[#5A6B85]">Cuenta</span><span className="truncate">{c.cuentas.origenNombre}</span>
            {c.cuentas.destinoNombre !== c.cuentas.origenNombre && <><ArrowRight className="h-4 w-4 shrink-0 text-[#8A97AB]" /><span className="truncate">{c.cuentas.destinoNombre}</span></>}
          </p>
        )}
      </div>
      <Lista titulo="Entradas" filas={entradas} signo="+" />
      <Lista titulo="Salidas" filas={salidas} signo="−" />
      {c.observaciones && (
        <div>
          <p className="text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5">Nota</p>
          <p className={NOTA}>{c.observaciones}</p>
        </div>
      )}
    </>
  );
}
