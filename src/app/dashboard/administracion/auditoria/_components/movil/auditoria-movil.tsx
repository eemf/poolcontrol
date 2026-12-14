'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronDown, ShieldCheck, SlidersHorizontal } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { BotonIcono, BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Opciones } from '@/app/dashboard/control-pagos/_components/movil/comun-pagos';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { useAuditoria } from '../../_hooks/use-auditoria';
import { CATS, HojaRegistro, catDe } from './detalle-auditoria-movil';

type A = ReturnType<typeof useAuditoria>;
const COLOR = { marino: '#14284B', verde: '#1F8A4C', ambar: '#B26A00', morado: '#6B3FA0', teal: '#0B7C77', rojo: '#C0392B' } as const;

/** Auditoría en el teléfono: período arriba, cuántos movimientos, buscador con filtros y la lista; el detalle en una hoja. */
export function AuditoriaMovil({ a }: { a: A }) {
  const [hojaPeriodo, setHojaPeriodo] = useState(false);
  const [hojaFiltros, setHojaFiltros] = useState(false);
  const [buscando, setBuscando] = useState(!!a.busqueda);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const lista = a.registrosFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);
  const personas = new Set(lista.map((r) => r.usuarioId)).size;
  const cierre = a.cierres?.find((c) => c.id === a.periodoSeleccionado);
  const etiqueta = a.periodoSeleccionado === 'todos' ? 'Todo el historial' : cierre ? `Turno #${cierre.idCuadre}` : 'Turno actual';
  const filtrado = a.usuarioSeleccionado !== 'TODOS' || a.categoriaSeleccionada !== 'TODAS';
  const cargando = a.isLoadingSucursal || a.isLoadingRegistros || (a.periodoSeleccionado === 'abierto' && a.isLoadingTurnoActual);
  const reg = a.registroDetalle;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? (
        <CampoLupa valor={a.busqueda} onCambio={a.setBusqueda} placeholder="Cliente, venta, persona, producto…" onCerrar={() => setBuscando(false)} />
      ) : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Auditoría</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <BotonIcono icono={SlidersHorizontal} etiqueta="Filtros" punto={filtrado} onClick={() => setHojaFiltros(true)} />
        </div>
      )}
      <button type="button" onClick={() => setHojaPeriodo(true)} className="mt-2 self-start h-9 pl-3.5 pr-2.5 rounded-full bg-[#F1F4F8] text-[13px] font-semibold inline-flex items-center gap-1.5 active:bg-[#E3E8F0] max-w-full">
        <span className="truncate">{etiqueta}</span><ChevronDown className="h-4 w-4 shrink-0 text-[#5A6B85]" />
      </button>

      {!cargando && lista.length > 0 && (
        <p className="mt-2 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'movimiento' : 'movimientos'} · {personas === 1 ? '1 persona' : `${personas} personas`}</p>
      )}

      {/* Línea de tiempo: hora a la izquierda, punto del tipo unido por una línea, qué pasó y quién. Agrupada por día. */}
      <div className="flex-1 flex flex-col">
        {cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={ShieldCheck} titulo="No hay movimientos" texto={a.busqueda ? `Ninguno coincide con «${a.busqueda}».` : 'No se registraron movimientos en este período.'} />
          : lista.slice(0, cuantos).map((r, i, vis) => {
            const f = toDate(r.fecha);
            const nuevoDia = i === 0 || f.toDateString() !== toDate(vis[i - 1].fecha).toDateString();
            const ultimoDelDia = i === vis.length - 1 || f.toDateString() !== toDate(vis[i + 1].fecha).toDateString();
            const dia = format(f, "EEEE d 'de' MMMM", { locale: es });
            return (
              <React.Fragment key={r.id}>
                {nuevoDia && <h2 className="pt-3 pb-1.5 text-[13px] font-bold text-[#5A6B85]">{dia.charAt(0).toUpperCase() + dia.slice(1)}</h2>}
                <button type="button" onClick={() => a.setRegistroDetalle(r)} className="flex gap-2.5 text-left active:bg-[#F6F8FB] -mx-2 px-2 rounded-lg">
                  <span className="w-[54px] shrink-0 text-right text-[12px] text-[#5A6B85] tabular-nums pt-[3px]">{format(f, 'h:mm a', { locale: es })}</span>
                  <span className="flex flex-col items-center shrink-0">
                    <i className="mt-[7px] h-2.5 w-2.5 rounded-full" style={{ background: COLOR[catDe(r.categoria)[2]] }} />
                    {!ultimoDelDia && <i className="flex-1 w-0.5 bg-[#E3E8F0] mt-0.5" />}
                  </span>
                  <span className="flex-1 min-w-0 pb-3 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{r.titulo}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{a.resolverUsuario(r).nombre}</span>
                  </span>
                </button>
              </React.Fragment>
            );
          })}
      </div>
      {!cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <HojaRegistro reg={reg} usuario={reg ? a.resolverUsuario(reg) : { nombre: '', rol: '', email: '' }}
        recuperados={a.articulosRecuperados} cargando={a.cargandoArticulos} registros={a.registrosRaw || []}
        nombreDe={(r) => a.resolverUsuario(r).nombre} onAbrir={a.setRegistroDetalle} onCerrar={() => a.setRegistroDetalle(null)} />

      <HojaMovil open={hojaPeriodo} onOpenChange={setHojaPeriodo} titulo="Período" altoFijo="85dvh">
        <Opciones titulo="Mostrar movimientos de" valor={a.periodoSeleccionado} onCambio={(v) => { a.setPeriodoSeleccionado(v); setHojaPeriodo(false); }}
          opciones={[['abierto', 'Turno actual'], ['todos', 'Todo el historial (últimos 300)']]} />
        {!!a.cierres?.length && (
          <Opciones titulo="Turnos cerrados" valor={a.periodoSeleccionado} onCambio={(v) => { a.setPeriodoSeleccionado(v); setHojaPeriodo(false); }}
            opciones={a.cierres.map((c) => [c.id, `Turno #${c.idCuadre} · cerró ${format(toDate(c.fecha), 'd MMM yyyy, h:mm a', { locale: es })}`])} />
        )}
      </HojaMovil>

      <HojaMovil open={hojaFiltros} onOpenChange={setHojaFiltros} titulo="Filtros" altoFijo="85dvh"
        pie={
          <div className="flex gap-2">
            {filtrado && <button type="button" onClick={() => { a.setUsuarioSeleccionado('TODOS'); a.setCategoriaSeleccionada('TODAS'); }} className="flex-1 h-12 rounded-full bg-[#F1F4F8] text-[15px] font-semibold">Quitar filtros</button>}
            <button type="button" onClick={() => setHojaFiltros(false)} className="flex-1 h-12 rounded-full bg-[#14284B] text-white text-[15px] font-semibold">Ver {lista.length} {lista.length === 1 ? 'movimiento' : 'movimientos'}</button>
          </div>
        }>
        <Opciones titulo="Tipo" valor={a.categoriaSeleccionada} onCambio={a.setCategoriaSeleccionada}
          opciones={[['TODAS', 'Todos'], ...Object.entries(CATS).map(([k, [t]]) => [k, t] as [string, string])]} />
        <Opciones titulo="Quién" valor={a.usuarioSeleccionado} onCambio={a.setUsuarioSeleccionado}
          opciones={[['TODOS', 'Todos'], ...a.listaUsuarios.filter((u) => !a.listaUsuarios.some((o) => o.nombre === `${u.nombre} (Tú)`)).map((u) => [u.id, u.nombre] as [string, string])]} />
      </HojaMovil>
    </div>
  );
}
