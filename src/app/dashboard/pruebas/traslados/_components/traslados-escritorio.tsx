'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Boxes,
  Clock,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Send,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PermissionGuard } from '@/components/permission-guard';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { TabTraslado, useTraslados } from '@/app/dashboard/administracion/traslados/_hooks/use-traslados';
import { DetalleTraslado } from './detalle-traslado';
import { ModalNuevoTraslado } from './modal-nuevo-traslado';
import { ModalRecibirTraslado } from './modal-recibir-traslado';

type T = ReturnType<typeof useTraslados>;
const PASO = 30;

const ESTADO_LISTA = {
  en_transito: { texto: 'En tránsito', color: 'text-amber-400' },
  recibido: { texto: 'Recibido', color: 'text-emerald-400' },
  cancelado: { texto: 'Cancelado', color: 'text-rose-400' },
} as const;

/** Traslados de escritorio, divididos a dos tonos: a la izquierda los traslados, a la derecha el detalle del elegido. */
export function TrasladosEscritorio({ t }: { t: T }) {
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const [buscando, setBuscando] = useState(false);
  const lista = t.listaFiltrada;
  useEffect(() => setVer(PASO), [lista]);

  const elegido = lista.find((x) => x.id === elegidoId) ?? lista[0] ?? null;
  const totalValor = lista.reduce((s, x) => s + (x.costoTotalTraslado || 0), 0);
  const totalUnidades = lista.reduce((s, x) => s + (x.cantidadTotalItems || 0), 0);
  const cancelar = t.trasladoParaCancelar;

  const pestanas: [TabTraslado, string, typeof Clock, number, string][] = [
    ['pendientes', 'Por recibir', Clock, t.pendientesRecibir.length, 'text-amber-400'],
    ['en_transito', 'Enviados', Send, t.enviadosEnTransito.length, 'text-sky-400'],
    ['todos', 'Todos', Boxes, t.todosTraslados.length, 'text-slate-400'],
  ];

  const tituloResumen =
    t.activeTab === 'pendientes'
      ? 'Pendiente por recibir'
      : t.activeTab === 'en_transito'
        ? 'Enviado en tránsito'
        : `${lista.length} ${lista.length === 1 ? 'traslado' : 'traslados'} recientes`;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento
        titulo="Traslados"
        icono={ArrowLeftRight}
        descripcion="Envío y recepción de inventario entre sucursales."
        accesos={
          <PermissionGuard permission="inventario.ver">
            <button
              type="button"
              onClick={() => t.setIsNuevoOpen(true)}
              style={BLANCO}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
            >
              <Plus className="h-4 w-4" />Nuevo traslado
            </button>
          </PermissionGuard>
        }
      />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Panel izquierdo: pestañas, buscador, resumen y lista */}
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {pestanas.map(([id, label, Icono, count, color]) => {
              const on = t.activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    t.setActiveTab(id);
                    setElegidoId(null);
                  }}
                  style={on ? BLANCO : undefined}
                  className={cn(
                    'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold',
                    on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]',
                  )}
                >
                  <Icono className={cn('h-4 w-4', !on && color)} />
                  {label}
                  {!t.isLoading && (
                    <span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{count}</span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                if (buscando) t.setBusqueda('');
                setBuscando(!buscando);
              }}
              aria-pressed={buscando}
              aria-label="Buscar traslado"
              title="Buscar traslado"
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
                value={t.busqueda}
                onChange={(e) => t.setBusqueda(e.target.value)}
                placeholder="Folio, sucursal o producto"
                aria-label="Buscar traslado"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    t.setBusqueda('');
                    setBuscando(false);
                  }
                }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>
          )}

          <div className="px-1">
            <p className="text-[13px] text-slate-400">{tituloResumen}</p>
            <p
              className={cn(
                'text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em]',
                t.activeTab === 'pendientes' ? 'text-amber-400' : t.activeTab === 'en_transito' ? 'text-sky-400' : 'text-slate-50',
              )}
            >
              {qq(totalValor)}
            </p>
            <p className="text-[12.5px] text-slate-400">
              {lista.length} {lista.length === 1 ? 'traslado' : 'traslados'} · {totalUnidades}{' '}
              {totalUnidades === 1 ? 'unidad' : 'unidades'}
            </p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {t.isLoading ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
              </div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <ArrowLeftRight className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">
                  {t.busqueda
                    ? 'Ningún traslado coincide'
                    : t.activeTab === 'pendientes'
                      ? 'Nada pendiente por recibir'
                      : t.activeTab === 'en_transito'
                        ? 'No hay envíos en tránsito'
                        : 'Aún no hay traslados'}
                </p>
                <p className="max-w-[260px] text-[13px] text-slate-400">
                  {t.busqueda ? 'Prueba con otro folio, sucursal o producto.' : 'Los traslados entre sucursales aparecerán aquí.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]/70">
                {lista.slice(0, ver).map((x) => {
                  const on = elegido?.id === x.id;
                  const entrante = x.sucursalDestinoId === t.sucursalId;
                  const est = ESTADO_LISTA[x.estado] ?? ESTADO_LISTA.en_transito;
                  const contraparte = entrante ? `De ${x.sucursalOrigenNombre}` : `Para ${x.sucursalDestinoNombre}`;
                  return (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => setElegidoId(x.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                          on ? 'bg-[#1e1e1e]' : 'hover:bg-[#1e1e1e]/60',
                        )}
                      >
                        {entrante ? (
                          <ArrowDownLeft className="h-[18px] w-[18px] shrink-0 text-emerald-400" />
                        ) : (
                          <ArrowUpRight className="h-[18px] w-[18px] shrink-0 text-sky-400" />
                        )}
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{contraparte}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">
                            #TR-{x.idTraslado} · {x.cantidadTotalItems} uds
                            {x.fechaEnvio?.toDate ? ` · ${format(x.fechaEnvio.toDate(), 'd MMM, h:mm a', { locale: es })}` : ''}
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className="block text-[15px] font-extrabold tabular-nums text-slate-50">{qq(x.costoTotalTraslado)}</span>
                          <span className={cn('block text-[12px] font-semibold', est.color)}>{est.texto}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {lista.length > ver && !t.isLoading && (
              <button
                type="button"
                onClick={() => setVer(ver + PASO)}
                className="mx-auto mt-3 flex h-10 items-center rounded-full bg-[#1e1e1e] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"
              >
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}
          </div>
        </section>

        {/* Panel derecho: detalle del traslado elegido */}
        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? (
            <DetalleTraslado
              key={elegido.id}
              t={elegido}
              sucursalId={t.sucursalId}
              onRecibir={() => t.setTrasladoParaRecibir(elegido)}
              onCancelar={() => t.setTrasladoParaCancelar(elegido)}
            />
          ) : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion
                icono={<ArrowLeftRight className="h-9 w-9" />}
                tono="sky"
                titulo="Elige un traslado"
                texto="Selecciona un envío de la lista o crea uno nuevo con el botón de arriba."
              />
            </div>
          )}
        </section>
      </div>

      {/* Modales divididos */}
      <ModalNuevoTraslado
        open={t.isNuevoOpen}
        onOpenChange={t.setIsNuevoOpen}
        origenId={t.sucursalId || ''}
        origenNombre={t.sucursalActiva?.nombre || ''}
        sucursales={t.sucursales}
        productos={t.productosOrigen}
        compras={t.comprasOrigen}
      />

      <ModalRecibirTraslado
        traslado={t.trasladoParaRecibir}
        productosLocales={t.productosOrigen}
        onCerrar={() => t.setTrasladoParaRecibir(null)}
      />

      <Molde
        open={!!cancelar}
        onCerrar={() => t.setTrasladoParaCancelar(null)}
        ocupado={t.isCancelling}
        onConfirmar={t.handleConfirmarCancelacion}
        tono="rose"
        titulo="Cancelar traslado"
        descripcion={cancelar ? `#TR-${cancelar.idTraslado} · Para ${cancelar.sucursalDestinoNombre}` : ''}
        icono={<RotateCcw className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, cancelar envío"
        iconoConfirmar={<RotateCcw className="h-4 w-4 shrink-0" />}
        izquierda={
          cancelar && (
            <Cifra
              etiqueta="Valor del envío"
              valor={qq(cancelar.costoTotalTraslado)}
              color="text-rose-400"
              pie={`${cancelar.cantidadTotalItems} ${cancelar.cantidadTotalItems === 1 ? 'unidad' : 'unidades'}`}
            />
          )
        }
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al cancelarlo</p>
            <p className="text-[14px] leading-snug text-slate-200">
              Se revierte el envío en tránsito y las {cancelar?.cantidadTotalItems ?? 0} unidades regresan automáticamente al
              inventario de {cancelar?.sucursalOrigenNombre || 'esta sucursal'}.
            </p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        }
      />
    </div>
  );
}
