'use client';

import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, Loader2, Search, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { toDate } from '@/lib/firebase/servicios/utils';
import { CATS, catDe } from '@/app/dashboard/administracion/auditoria/_components/movil/detalle-auditoria-movil';
import type { useAuditoria } from '@/app/dashboard/administracion/auditoria/_hooks/use-auditoria';
import { DetalleRegistro, TINTA } from './detalle-registro';

type A = ReturnType<typeof useAuditoria>;
const PASO = 40;
const selector = 'h-10 rounded-full border-[#2e2e2e] bg-[#1e1e1e] px-4 text-[13px] font-semibold text-slate-100';

/** Auditoría de escritorio, dividida a dos tonos: a la izquierda la línea de tiempo, a la derecha el registro elegido. */
export function AuditoriaEscritorio({ a }: { a: A }) {
  const [ver, setVer] = useState(PASO);
  const lista = a.registrosFiltrados;
  useEffect(() => setVer(PASO), [lista]);
  // Al cargar o cambiar de período, se abre el primero; elegirlo con setRegistroDetalle también busca sus productos.
  const elegido = a.registroDetalle;
  useEffect(() => { if (!elegido && lista[0]) a.setRegistroDetalle(lista[0]); }, [elegido, lista]); // eslint-disable-line react-hooks/exhaustive-deps
  const cargando = a.isLoadingSucursal || a.isLoadingRegistros || (a.periodoSeleccionado === 'abierto' && a.isLoadingTurnoActual);
  const personas = new Set(lista.map((r) => r.usuarioId)).size;
  const usuarios = a.listaUsuarios.filter((u) => !a.listaUsuarios.some((o) => o.nombre === `${u.nombre} (Tú)`));
  const vis = lista.slice(0, ver);

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Auditoría" icono={ShieldCheck} descripcion="Todo lo que se hizo en el sistema: qué, quién, desde qué equipo y cuándo."
        accesos={
          <Select value={a.periodoSeleccionado} onValueChange={(v) => { a.setPeriodoSeleccionado(v); a.setRegistroDetalle(null); }}>
            <SelectTrigger aria-label="Período" className="h-10 w-[280px] rounded-full border-none bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-100">
              <div className="flex min-w-0 items-center gap-2 truncate"><Clock className="h-4 w-4 shrink-0 text-sky-400" /><SelectValue /></div>
            </SelectTrigger>
            <SelectContent className="max-h-[340px] font-body">
              <SelectItem value="abierto" className="text-[13.5px]">Turno actual</SelectItem>
              <SelectItem value="todos" className="text-[13.5px]">Todo el historial (últimos 300)</SelectItem>
              {(a.cierres || []).map((c) => (
                <SelectItem key={c.id} value={c.id} className="text-[13.5px]">Turno #{c.idCuadre} · {format(toDate(c.fecha), 'd MMM, h:mm a', { locale: es })}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        } />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={a.busqueda} onChange={(e) => a.setBusqueda(e.target.value)} placeholder="Cliente, venta, persona, producto…" onKeyDown={(e) => e.key === 'Escape' && a.setBusqueda('')}
              className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Select value={a.categoriaSeleccionada} onValueChange={a.setCategoriaSeleccionada}>
              <SelectTrigger aria-label="Tipo" className={selector}><SelectValue /></SelectTrigger>
              <SelectContent className="font-body">
                <SelectItem value="TODAS" className="text-[13px]">Todos los tipos</SelectItem>
                {Object.entries(CATS).map(([k, [t]]) => <SelectItem key={k} value={k} className="text-[13px]">{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={a.usuarioSeleccionado} onValueChange={a.setUsuarioSeleccionado}>
              <SelectTrigger aria-label="Quién" className={selector}><SelectValue /></SelectTrigger>
              <SelectContent className="font-body">
                <SelectItem value="TODOS" className="text-[13px]">Todas las personas</SelectItem>
                {usuarios.map((u) => <SelectItem key={u.id} value={u.id} className="text-[13px]">{u.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="px-1">
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{cargando ? '—' : lista.length}</p>
            <p className="text-[13px] text-slate-400">{lista.length === 1 ? 'movimiento' : 'movimientos'} · {personas === 1 ? '1 persona' : `${personas} personas`}</p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {cargando ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <ShieldCheck className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">{a.busqueda ? 'Ningún movimiento coincide' : 'No hay movimientos en este período'}</p>
                <p className="max-w-[260px] text-[13px] text-slate-400">Prueba con otro período o quita los filtros.</p>
              </div>
            ) : vis.map((r, i) => {
              const f = toDate(r.fecha), [, I, tono] = catDe(r.categoria), on = elegido?.id === r.id;
              const nuevoDia = i === 0 || f.toDateString() !== toDate(vis[i - 1].fecha).toDateString();
              const dia = format(f, "EEEE d 'de' MMMM", { locale: es });
              return (
                <React.Fragment key={r.id}>
                  {nuevoDia && <h4 className="px-3 pb-1 pt-3 text-[12.5px] font-bold text-slate-400 first:pt-0">{dia.charAt(0).toUpperCase() + dia.slice(1)}</h4>}
                  <button type="button" onClick={() => a.setRegistroDetalle(r)}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors', on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <span className="w-[58px] shrink-0 text-right text-[12px] tabular-nums text-slate-400">{format(f, 'h:mm a', { locale: es })}</span>
                    <I className={cn('h-[18px] w-[18px] shrink-0', TINTA[tono])} />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14px] font-semibold text-slate-50">{r.titulo}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{a.resolverUsuario(r).nombre}</span>
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
            {lista.length > ver && !cargando && (
              <button type="button" onClick={() => setVer(ver + PASO)} className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? (
            <DetalleRegistro key={elegido.id} reg={elegido} usuario={a.resolverUsuario(elegido)} recuperados={a.articulosRecuperados} cargando={a.cargandoArticulos}
              registros={a.registrosRaw || []} nombreDe={(r) => a.resolverUsuario(r).nombre} onAbrir={a.setRegistroDetalle} />
          ) : (
            <div className="flex h-full min-h-[360px]"><Ilustracion icono={<ShieldCheck className="h-9 w-9" />} tono="sky" titulo="Elige un movimiento" texto="Toca un movimiento de la lista para ver qué pasó." /></div>
          )}
        </section>
      </div>
    </div>
  );
}
