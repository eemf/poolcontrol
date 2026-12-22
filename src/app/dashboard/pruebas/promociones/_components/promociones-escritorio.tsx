'use client';

import { useEffect, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  Filter,
  Loader2,
  PauseCircle,
  Percent,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { TipoPromocion } from '@/lib/tipos';
import type { usePromociones } from '@/app/dashboard/mantenimiento/promociones/_hooks/use-promociones';
import { beneficioCorto, DetallePromocion, TIPO_LABEL } from './detalle-promocion';
import { ModalPromocionEscritorio } from './modal-promocion-escritorio';

type H = ReturnType<typeof usePromociones>;
const PASO = 30;

const FILTROS_TIPO: { id: 'todos' | TipoPromocion; label: string }[] = [
  { id: 'todos', label: 'Todos los tipos' },
  { id: 'nxm', label: 'NxM (2×1)' },
  { id: 'precio_especial', label: 'Precio especial' },
  { id: 'combo', label: 'Combo' },
  { id: 'porcentaje', label: 'Descuento %' },
];

/** Promociones de escritorio, divididas a dos tonos: a la izquierda las ofertas, a la derecha el detalle. */
export function PromocionesEscritorio({ h }: { h: H }) {
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const [buscando, setBuscando] = useState(false);

  const lista = h.promocionesFiltradas;
  useEffect(() => setVer(PASO), [lista]);

  const elegida = lista.find((x) => x.docId === elegidaId) ?? lista[0] ?? null;
  const borrar = h.promoToDelete;

  const tipoIdx = Math.max(0, FILTROS_TIPO.findIndex((f) => f.id === h.filtroTipo));
  const tipoActual = FILTROS_TIPO[tipoIdx];
  const rotarTipo = () => h.setFiltroTipo(FILTROS_TIPO[(tipoIdx + 1) % FILTROS_TIPO.length].id);

  const pestanas: ['todas' | 'activas' | 'inactivas', string, typeof Boxes, number, string][] = [
    ['todas', 'Todas', Boxes, h.conteos.todas, 'text-slate-400'],
    ['activas', 'Activas', CheckCircle2, h.conteos.activas, 'text-emerald-400'],
    ['inactivas', 'Pausadas', PauseCircle, h.conteos.inactivas, 'text-amber-400'],
  ];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento
        titulo="Promociones"
        icono={Percent}
        descripcion="Combos, ofertas 2×1 y descuentos por volumen para el punto de venta."
        accesos={
          <button
            type="button"
            onClick={h.abrirNuevaPromocion}
            style={BLANCO}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />Nueva promoción
          </button>
        }
      />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Panel izquierdo: pestañas, filtro por tipo, lupa colapsable, resumen y lista */}
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            {pestanas.map(([id, label, Icono, count, color]) => {
              const on = h.filtroEstado === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    h.setFiltroEstado(id);
                    setElegidaId(null);
                  }}
                  style={on ? BLANCO : undefined}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold',
                    on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]',
                  )}
                >
                  <Icono className={cn('h-4 w-4', !on && color)} />
                  {label}
                  {!h.cargando && (
                    <span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{count}</span>
                  )}
                </button>
              );
            })}

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={rotarTipo}
                title={`Tipo: ${tipoActual.label} (clic para filtrar)`}
                aria-label={`Filtrar por tipo, actual: ${tipoActual.label}`}
                style={h.filtroTipo !== 'todos' ? BLANCO : undefined}
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-full',
                  h.filtroTipo !== 'todos' ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]',
                )}
              >
                <Filter className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (buscando) h.setSearchTerm('');
                  setBuscando(!buscando);
                }}
                aria-pressed={buscando}
                aria-label="Buscar promoción"
                title="Buscar promoción"
                style={buscando ? BLANCO : undefined}
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-full',
                  buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]',
                )}
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>

          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                autoFocus
                value={h.searchTerm}
                onChange={(e) => h.setSearchTerm(e.target.value)}
                placeholder="Nombre, descripción o producto"
                aria-label="Buscar promoción"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    h.setSearchTerm('');
                    setBuscando(false);
                  }
                }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>
          )}

          <div className="px-1">
            <p className="text-[13px] text-slate-400">
              {h.filtroTipo !== 'todos' ? `Filtrado: ${tipoActual.label}` : 'Ofertas en catálogo'}
            </p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">
              {lista.length}
            </p>
            <p className="text-[12.5px] text-slate-400">
              {h.conteos.activas} activas · {h.conteos.inactivas} pausadas
            </p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
              </div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <Percent className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">
                  {h.searchTerm || h.filtroTipo !== 'todos'
                    ? 'Ninguna promoción coincide'
                    : 'Aún no hay promociones'}
                </p>
                <p className="max-w-[260px] text-[13px] text-slate-400">
                  {h.searchTerm || h.filtroTipo !== 'todos'
                    ? 'Prueba con otro término o quita el filtro de tipo.'
                    : 'Crea tu primera oferta 2×1, combo o descuento con el botón de arriba.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]/70">
                {lista.slice(0, ver).map((p) => {
                  const on = elegida?.docId === p.docId;
                  const cantProd = p.productosIds?.length || 0;
                  return (
                    <li key={p.docId}>
                      <button
                        type="button"
                        onClick={() => setElegidaId(p.docId)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                          on ? 'bg-[#1e1e1e]' : 'hover:bg-[#1e1e1e]/60',
                        )}
                      >
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{p.nombre}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">
                            {TIPO_LABEL[p.tipo]} · {cantProd} {cantProd === 1 ? 'producto' : 'productos'}
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className="block text-[15px] font-extrabold tabular-nums text-slate-50">
                            {beneficioCorto(p)}
                          </span>
                          <span
                            className={cn(
                              'block text-[12px] font-semibold',
                              p.activa ? 'text-emerald-400' : 'text-slate-500',
                            )}
                          >
                            {p.activa ? 'Activa' : 'Pausada'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {lista.length > ver && !h.cargando && (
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

        {/* Panel derecho: detalle de la promoción elegida */}
        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegida ? (
            <DetallePromocion
              key={elegida.docId}
              promo={elegida}
              mapaProductos={h.mapaProductos}
              onEditar={() => h.abrirEditarPromocion(elegida)}
              onToggleActiva={() => h.handleToggleActiva(elegida)}
              onEliminar={() => h.setPromoToDelete(elegida)}
            />
          ) : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion
                icono={<Percent className="h-9 w-9" />}
                tono="sky"
                titulo="Elige una promoción"
                texto="Selecciona una oferta de la lista o crea una nueva con el botón de arriba."
              />
            </div>
          )}
        </section>
      </div>

      {/* Modal dividido para crear / editar */}
      <ModalPromocionEscritorio h={h} />

      {/* Alerta dividida para eliminar */}
      <Molde
        open={!!borrar}
        onCerrar={() => h.setPromoToDelete(null)}
        ocupado={h.loading}
        onConfirmar={h.handleDelete}
        tono="rose"
        titulo="Eliminar promoción"
        descripcion={borrar ? `#${borrar.idPromocion} · ${TIPO_LABEL[borrar.tipo]}` : ''}
        icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar"
        iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={
          borrar && (
            <div className="flex flex-col items-center gap-4 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-rose-500/10 text-rose-400 ring-8 ring-rose-500/[0.04]">
                <Trash2 className="h-8 w-8" strokeWidth={1.6} />
              </span>
              <Cifra
                etiqueta="Se eliminará"
                valor={beneficioCorto(borrar)}
                color="text-rose-400"
                pie={borrar.nombre}
              />
            </div>
          )
        }
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al eliminarla</p>
            <p className="text-[14px] leading-snug text-slate-200">
              Se borra permanentemente <strong className="font-semibold text-slate-50">{borrar?.nombre}</strong>. Los
              precios del catálogo y el stock de los productos no se ven afectados.
            </p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        }
      />
    </div>
  );
}
