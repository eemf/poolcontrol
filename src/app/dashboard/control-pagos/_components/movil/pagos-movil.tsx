'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronDown, ReceiptText, SlidersHorizontal } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonIcono, BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { toDate } from '@/lib/firebase/servicios/utils';
import { eliminarPagos } from '@/lib/firebase/servicios/pagos-eliminar';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useSucursal } from '@/hooks/use-sucursal';
import type { PagoVisual, useControlPagos } from '../../_hooks/use-control-pagos';
import { HojaPago, Opciones, esAbono, metodoDe } from './comun-pagos';
import { CAMPO } from '@/components/movil/campos';

type CP = ReturnType<typeof useControlPagos>;
const PERIODOS: [string, string][] = [['actual', 'Turno actual'], ['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7dias', 'Últimos 7 días'], ['mes', 'Este mes'], ['todos', 'Últimos 150 pagos'], ['personalizado', 'Elegir fechas']];

/** Control de pagos en el teléfono: período arriba, total, buscador con filtros y la lista; el detalle en una hoja. */
export function PagosMovil({ c }: { c: CP }) {
  const [hojaPeriodo, setHojaPeriodo] = useState(false);
  const [hojaFiltros, setHojaFiltros] = useState(false);
  const [buscando, setBuscando] = useState(!!c.filtroTexto);
  const [abierto, setAbierto] = useState<PagoVisual | null>(null);
  const [cuantos, setCuantos] = useState(PASO);
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const { sucursalId } = useSucursal();
  // Solo se pueden eliminar pagos del turno abierto: la caja de un turno cerrado ya se cuadró.
  const inicioTurno = c.estadoCaja?.fechaInicioPeriodo ? toDate(c.estadoCaja.fechaInicioPeriodo) : null;
  const eliminar = async () => {
    if (!abierto || !firestore || !sucursalId || !user) return;
    try {
      await eliminarPagos(firestore, sucursalId, abierto.rawPagos.map((p) => p.id), user.uid);
      toast({ title: 'Pago eliminado', description: `Se revirtió el pago ${abierto.idsPagoTexto}; la venta quedó otra vez con saldo.` });
      setAbierto(null);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'No se pudo eliminar el pago', description: e?.message || 'Inténtalo de nuevo.' });
    }
  };
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const lista = c.pagosFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);
  const total = lista.reduce((s, p) => s + p.montoTotalPagado, 0);
  const porMetodo = useMemo(() => {
    const m = new Map<string, number>();
    lista.forEach((p) => m.set(p.metodoPago, (m.get(p.metodoPago) || 0) + p.montoTotalPagado));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [lista]);
  // Si los pagos caen en días distintos, cada fila lleva también la fecha.
  const conFecha = lista.length > 1 && lista[0].fecha.toDateString() !== lista[lista.length - 1].fecha.toDateString();

  const cierre = c.cierres?.find((x) => x.id === c.periodoFiltro);
  const etiquetaPeriodo = cierre ? `Turno #${cierre.idCuadre}`
    : c.periodoFiltro === 'personalizado' && c.fechaInicioPers ? `${c.fechaInicioPers.split('-').reverse().join('/')}${c.fechaFinPers ? ` al ${c.fechaFinPers.split('-').reverse().join('/')}` : ''}`
    : PERIODOS.find(([v]) => v === c.periodoFiltro)?.[1] || 'Turno actual';
  const filtrado = c.metodoFiltro !== 'todos' || c.operadorFiltro !== 'todos' || c.tipoCoberturaFiltro !== 'todos';
  const cargando = c.isLoadingSucursal || c.cargandoEstadoCaja || c.cargandoPagos;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? (
        <CampoLupa valor={c.filtroTexto} onCambio={c.setFiltroTexto} placeholder="Cliente, # pago, producto…" onCerrar={() => setBuscando(false)} />
      ) : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1 min-w-0 truncate')}>Control de pagos</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <BotonIcono icono={SlidersHorizontal} etiqueta="Filtros" punto={filtrado} onClick={() => setHojaFiltros(true)} />
        </div>
      )}
      <button type="button" onClick={() => setHojaPeriodo(true)} className="mt-2 self-start h-9 pl-3.5 pr-2.5 rounded-full bg-[#F1F4F8] text-[13px] font-semibold inline-flex items-center gap-2 active:bg-[#E3E8F0] max-w-full">
        <span className="truncate">{etiquetaPeriodo}</span><ChevronDown className="h-4 w-4 shrink-0 text-[#5A6B85]" />
      </button>

      <div className="mt-4">
        <p className={cn(CIFRA, 'text-[32px] leading-tight')}>{q(total)}</p>
        <p className="text-[13.5px] text-[#5A6B85]">
          {lista.length} {lista.length === 1 ? 'pago' : 'pagos'}{porMetodo.length > 1 && ` · ${porMetodo.map(([m, v]) => `${m.toLowerCase()} ${q(v)}`).join(' · ')}`}
        </p>
      </div>

      <div className="mt-3 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={ReceiptText} titulo="No hay pagos" texto={c.filtroTexto ? `Ninguno coincide con «${c.filtroTexto}».` : 'No se registraron pagos en este período.'} />
          : lista.slice(0, cuantos).map((p) => {
            const [I, tono] = metodoDe(p.metodoPago);
            const extra = p.esMultiventa ? ` · ${p.ventas.length} ventas` : esAbono(p) ? ' · abono' : '';
            return <FilaMov key={p.id} icono={I} tono={tono} titulo={p.clienteNombre}
              sub={`${format(p.fecha, conFecha ? 'd MMM · h:mm a' : 'h:mm a', { locale: es })} · ${p.metodoPago}${extra}`}
              cifra={q(p.montoTotalPagado)} cifraClase="text-[#1F8A4C]" onClick={() => setAbierto(p)} />;
          })}
      </div>
      {!cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <HojaPago pago={abierto} operador={abierto ? c.resolverNombreOperador(abierto.usuarioId) : ''} onCerrar={() => setAbierto(null)}
        onEliminar={abierto && inicioTurno && abierto.fecha >= inicioTurno ? eliminar : undefined} />

      <HojaMovil open={hojaPeriodo} onOpenChange={setHojaPeriodo} titulo="Período" altoFijo="85dvh"
        accion={c.periodoFiltro === 'personalizado' ? { texto: 'Listo', onClick: () => setHojaPeriodo(false), deshabilitada: !c.fechaInicioPers } : undefined}>
        <Opciones titulo="Mostrar pagos de" opciones={PERIODOS} valor={PERIODOS.some(([v]) => v === c.periodoFiltro) ? c.periodoFiltro : ''}
          onCambio={(v) => { c.setPeriodoFiltro(v); if (v !== 'personalizado') setHojaPeriodo(false); }} />
        {c.periodoFiltro === 'personalizado' && (
          <div className="grid grid-cols-2 gap-2">
            {([['Desde', c.fechaInicioPers, c.setFechaInicioPers], ['Hasta', c.fechaFinPers, c.setFechaFinPers]] as const).map(([t, v, set]) => (
              <label key={t} className="text-[13px] text-[#5A6B85]">{t}
                <input type="date" value={v} onChange={(e) => set(e.target.value)} className={cn(CAMPO, 'mt-1 text-[#14284B]')} />
              </label>
            ))}
          </div>
        )}
        {!!c.cierres?.length && (
          <Opciones titulo="Turnos cerrados" valor={c.periodoFiltro} onCambio={(v) => { c.setPeriodoFiltro(v); setHojaPeriodo(false); }}
            opciones={c.cierres.map((x) => [x.id, `Turno #${x.idCuadre} · cerró ${format(toDate(x.fecha), 'd MMM yyyy, h:mm a', { locale: es })}`])} />
        )}
      </HojaMovil>

      <HojaMovil open={hojaFiltros} onOpenChange={setHojaFiltros} titulo="Filtros" altoFijo="85dvh"
        pie={
          <div className="flex gap-2">
            {filtrado && <button type="button" onClick={() => { c.setMetodoFiltro('todos'); c.setOperadorFiltro('todos'); c.setTipoCoberturaFiltro('todos'); }} className="flex-1 h-12 rounded-full bg-[#F1F4F8] text-[15px] font-semibold">Quitar filtros</button>}
            <button type="button" onClick={() => setHojaFiltros(false)} className="flex-1 h-12 rounded-full bg-[#14284B] text-white text-[15px] font-semibold">Ver {lista.length} {lista.length === 1 ? "pago" : "pagos"}</button>
          </div>
        }>
        <Opciones titulo="Forma de pago" valor={c.metodoFiltro} onCambio={c.setMetodoFiltro}
          opciones={[['todos', 'Todas'], ['Efectivo', 'Efectivo'], ['Tarjeta', 'Tarjeta'], ['Consumo Interno', 'Consumo interno']]} />
        <Opciones titulo="Tipo de pago" valor={c.tipoCoberturaFiltro} onCambio={c.setTipoCoberturaFiltro}
          opciones={[['todos', 'Todos'], ['completo', 'Pagó la venta completa'], ['abono', 'Abono parcial']]} />
        <Opciones titulo="Cobró" valor={c.operadorFiltro} onCambio={c.setOperadorFiltro}
          opciones={[['todos', 'Todos'], ...c.operadoresDisponibles.map((o) => [o.uid, o.nombre] as [string, string])]} />
      </HojaMovil>
    </div>
  );
}
