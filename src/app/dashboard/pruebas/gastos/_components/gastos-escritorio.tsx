'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Boxes, Clock, Loader2, Plus, ReceiptText, Search, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useGastos } from '@/app/dashboard/gastos/_hooks/use-gastos';
import { DetalleGasto } from './detalle-gasto';
import { ModalGastoEscritorio } from './modal-gasto-escritorio';

type G = ReturnType<typeof useGastos>;
const PASO = 30;

/** Gastos de escritorio, divididos a dos tonos: a la izquierda los gastos, a la derecha el elegido. */
export function GastosEscritorio({ g }: { g: G }) {
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const [buscando, setBuscando] = useState(false);

  const lista = g.gastosFiltrados;
  useEffect(() => setVer(PASO), [lista]);

  const elegido = lista.find((x) => x.docId === elegidoId) ?? lista[0] ?? null;
  const total = lista.reduce((s, x) => s + (x.monto || 0), 0);
  const borrar = g.gastoToDelete;

  const pestanas = [
    [false, 'Pendientes', Clock, g.totalPendientes],
    [true, 'Todos', Boxes, g.totalTodos],
  ] as const;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento
        titulo="Gastos"
        icono={ReceiptText}
        descripcion="Egresos operativos que se descuentan al cerrar caja."
        accesos={
          <button
            type="button"
            onClick={g.handleNuevoGasto}
            style={BLANCO}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />Nuevo gasto
          </button>
        }
      />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Panel izquierdo: pestañas, lupa colapsable, resumen y lista */}
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {pestanas.map(([v, label, Icono, count]) => {
              const on = g.mostrarTodos === v;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    g.setMostrarTodos(v);
                    setElegidoId(null);
                  }}
                  style={on ? BLANCO : undefined}
                  className={cn(
                    'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold',
                    on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]',
                  )}
                >
                  <Icono className={cn('h-4 w-4', !on && (v ? 'text-sky-400' : 'text-amber-400'))} />
                  {label}
                  {!g.cargando && (on || !v) && (
                    <span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{count}</span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                if (buscando) g.setSearchTerm('');
                setBuscando(!buscando);
              }}
              aria-pressed={buscando}
              aria-label="Buscar gasto"
              title="Buscar gasto"
              style={buscando ? BLANCO : undefined}
              className={cn(
                'ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full',
                buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]',
              )}
            >
              <Search className="h-4 w-4" />
            </button>
          </div>

          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                autoFocus
                value={g.searchTerm}
                onChange={(e) => g.setSearchTerm(e.target.value)}
                placeholder="Descripción o # de gasto"
                aria-label="Buscar gasto"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    g.setSearchTerm('');
                    setBuscando(false);
                  }
                }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>
          )}

          <div className="px-1">
            <p className="text-[13px] text-slate-400">
              {g.mostrarTodos
                ? `${lista.length} ${lista.length === 1 ? 'gasto' : 'gastos'} recientes`
                : 'Por descontar en cierre'}
            </p>
            <p
              className={cn(
                'text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em]',
                g.mostrarTodos ? 'text-slate-50' : 'text-amber-400',
              )}
            >
              {qq(total)}
            </p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {g.cargando ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
              </div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <ReceiptText className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">
                  {g.searchTerm
                    ? 'Ningún gasto coincide'
                    : g.mostrarTodos
                      ? 'Aún no hay gastos'
                      : 'No hay gastos pendientes'}
                </p>
                <p className="max-w-[260px] text-[13px] text-slate-400">
                  {g.searchTerm
                    ? 'Prueba con otra descripción o número.'
                    : 'Los gastos que registres aparecerán aquí.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]/70">
                {lista.slice(0, ver).map((x) => {
                  const on = elegido?.docId === x.docId;
                  const pendiente = x.estado === 'pendiente';
                  return (
                    <li key={x.docId}>
                      <button
                        type="button"
                        onClick={() => setElegidoId(x.docId)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                          on ? 'bg-[#1e1e1e]' : 'hover:bg-[#1e1e1e]/60',
                        )}
                      >
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{x.descripcion}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">
                            #{x.idGasto}
                            {x.fecha?.toDate ? ` · ${format(x.fecha.toDate(), 'd MMM, h:mm a', { locale: es })}` : ''}
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className="block text-[15px] font-extrabold tabular-nums text-slate-50">
                            {qq(x.monto)}
                          </span>
                          <span className={cn('block text-[12px] font-semibold', pendiente ? 'text-amber-400' : 'text-emerald-400')}>
                            {pendiente ? 'Pendiente' : 'Procesado'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {lista.length > ver && !g.cargando && (
              <button
                type="button"
                onClick={() => setVer(ver + PASO)}
                className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"
              >
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}

            {g.mostrarTodos && !g.cargando && lista.length > 0 && lista.length <= ver && g.totalTodos >= 50 && (
              <button
                type="button"
                onClick={g.cargarMas}
                className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"
              >
                Cargar más antiguos
              </button>
            )}
          </div>
        </section>

        {/* Panel derecho: detalle del gasto elegido */}
        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? (
            <DetalleGasto
              key={elegido.docId}
              gasto={elegido}
              onEditar={() => g.handleOpenEdit(elegido)}
              onEliminar={() => g.setGastoToDelete(elegido)}
            />
          ) : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion
                icono={<ReceiptText className="h-9 w-9" />}
                tono="sky"
                titulo="Elige un gasto"
                texto="Selecciona un registro de la lista o crea uno nuevo con el botón de arriba."
              />
            </div>
          )}
        </section>
      </div>

      <ModalGastoEscritorio g={g} />

      <Molde
        open={!!borrar}
        onCerrar={() => g.setGastoToDelete(null)}
        ocupado={g.loading}
        onConfirmar={g.handleDelete}
        tono="rose"
        titulo="Eliminar gasto"
        descripcion={borrar ? `#${borrar.idGasto} · ${borrar.descripcion}` : ''}
        icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar gasto"
        iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={
          borrar && (
            <Cifra
              etiqueta="Monto del gasto"
              valor={qq(borrar.monto)}
              color="text-rose-400"
              pie={borrar.estado === 'pendiente' ? 'Pendiente de cierre' : 'Procesado'}
            />
          )
        }
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al eliminarlo</p>
            <p className="text-[14px] leading-snug text-slate-200">
              Se borra el registro de este gasto y deja de descontarse del efectivo de la sucursal.
            </p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        }
      />
    </div>
  );
}
