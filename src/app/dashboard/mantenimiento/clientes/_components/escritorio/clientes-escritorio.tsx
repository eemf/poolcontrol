'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown01,
  ArrowDownAZ,
  ArrowUp01,
  ArrowUpZA,
  Boxes,
  Contact,
  Loader2,
  Plus,
  Search,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useClientes } from '../../_hooks/use-clientes';
import { DetalleCliente } from './detalle-cliente';
import { ModalClienteEscritorio } from './modal-cliente-escritorio';

type H = ReturnType<typeof useClientes>;
type FiltroTipo = 'todos' | 'clientes' | 'proveedores';
const PASO = 30;

const ORDENES = [
  { id: 'id-desc', label: 'Recientes', icon: ArrowDown01 },
  { id: 'id-asc', label: 'Antiguos', icon: ArrowUp01 },
  { id: 'name-asc', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'name-desc', label: 'Z-A', icon: ArrowUpZA },
] as const;

const COLOR_TIPO = {
  Cliente: 'text-sky-400',
  Proveedor: 'text-amber-400',
  Ambos: 'text-teal-400',
} as const;

/** Clientes de escritorio, divididos a dos tonos: a la izquierda el catálogo, a la derecha el perfil elegido. */
export function ClientesEscritorio({ h }: { h: H }) {
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('todos');
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [ver, setVer] = useState(PASO);
  const [buscando, setBuscando] = useState(false);

  const todos = h.clientesFiltrados;
  const totalClientes = useMemo(
    () => todos.filter((c) => c.tipoCliente === 'Cliente' || c.tipoCliente === 'Ambos').length,
    [todos],
  );
  const totalProveedores = useMemo(
    () => todos.filter((c) => c.tipoCliente === 'Proveedor' || c.tipoCliente === 'Ambos').length,
    [todos],
  );

  const lista = useMemo(() => {
    if (filtroTipo === 'clientes') return todos.filter((c) => c.tipoCliente === 'Cliente' || c.tipoCliente === 'Ambos');
    if (filtroTipo === 'proveedores') return todos.filter((c) => c.tipoCliente === 'Proveedor' || c.tipoCliente === 'Ambos');
    return todos;
  }, [todos, filtroTipo]);

  useEffect(() => setVer(PASO), [lista]);

  const elegido = lista.find((x) => x.docId === elegidoId) ?? lista[0] ?? null;
  const conCredito = lista.filter((c) => c.permiteCredito !== false).length;
  const conInterno = lista.filter((c) => c.consumoInterno).length;
  const borrar = h.customerToDelete;

  const ordenIdx = Math.max(0, ORDENES.findIndex((o) => o.id === h.sortOrder));
  const ordenActual = ORDENES[ordenIdx];
  const OrdenIcon = ordenActual.icon;
  const rotarOrden = () => h.setSortOrder(ORDENES[(ordenIdx + 1) % ORDENES.length].id);

  const pestanas: [FiltroTipo, string, typeof Users, number, string][] = [
    ['todos', 'Todos', Boxes, todos.length, 'text-slate-400'],
    ['clientes', 'Clientes', Users, totalClientes, 'text-sky-400'],
    ['proveedores', 'Proveedores', Truck, totalProveedores, 'text-amber-400'],
  ];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento
        titulo="Clientes"
        icono={Contact}
        descripcion="Catálogo de clientes, proveedores y permisos de crédito o consumo interno."
        accesos={
          <button
            type="button"
            onClick={() => {
              h.setEditingCustomer(null);
              h.setIsModalOpen(true);
            }}
            style={BLANCO}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />Nuevo cliente
          </button>
        }
      />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Panel izquierdo: pestañas, orden, lupa colapsable, resumen y lista */}
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          {/* Una sola fila: pestañas a la izquierda; orden y lupa a la derecha. */}
          <div className="flex items-center gap-1.5">
            {pestanas.map(([id, label, Icono, count, color]) => {
              const on = filtroTipo === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setFiltroTipo(id);
                    setElegidoId(null);
                  }}
                  style={on ? BLANCO : undefined}
                  className={cn(
                    'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold',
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

            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={rotarOrden}
                title={`Orden: ${ordenActual.label} (clic para cambiar)`}
                aria-label={`Cambiar orden, actual: ${ordenActual.label}`}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]"
              >
                <OrdenIcon className="h-4 w-4 text-sky-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (buscando) h.setSearchTerm('');
                  setBuscando(!buscando);
                }}
                aria-pressed={buscando}
                aria-label="Buscar cliente"
                title="Buscar cliente"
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
                placeholder="Nombre, tipo o # de registro"
                aria-label="Buscar cliente"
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
              {filtroTipo === 'clientes'
                ? 'Clientes registrados'
                : filtroTipo === 'proveedores'
                  ? 'Proveedores registrados'
                  : 'Total en catálogo'}
            </p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">
              {lista.length}
            </p>
            <p className="text-[12.5px] text-slate-400">
              {conCredito} con crédito activo{conInterno > 0 ? ` · ${conInterno} consumo interno` : ''}
            </p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
              </div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <Contact className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">
                  {h.searchTerm ? 'Ningún registro coincide' : 'Aún no hay registros'}
                </p>
                <p className="max-w-[260px] text-[13px] text-slate-400">
                  {h.searchTerm
                    ? 'Prueba con otro nombre, tipo o número.'
                    : 'Los clientes y proveedores aparecerán aquí.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]/70">
                {lista.slice(0, ver).map((c) => {
                  const on = elegido?.docId === c.docId;
                  const credito = c.permiteCredito !== false;
                  return (
                    <li key={c.docId}>
                      <button
                        type="button"
                        onClick={() => setElegidoId(c.docId)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                          on ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]',
                        )}
                      >
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{c.nombre}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">
                            #{c.idcliente} · {c.telefono || 'Sin teléfono'}
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <span className={cn('block text-[13px] font-bold', COLOR_TIPO[c.tipoCliente] ?? 'text-slate-300')}>
                            {c.tipoCliente}
                          </span>
                          <span className={cn('block text-[12px] font-semibold', credito ? 'text-emerald-400' : 'text-rose-400')}>
                            {credito ? 'Crédito' : 'Sin crédito'}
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

        {/* Panel derecho: detalle del cliente elegido */}
        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? (
            <DetalleCliente
              key={elegido.docId}
              cliente={elegido}
              onEditar={() => h.setEditingCustomer(elegido)}
              onEliminar={() => h.setCustomerToDelete(elegido)}
            />
          ) : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion
                icono={<Contact className="h-9 w-9" />}
                tono="sky"
                titulo="Elige un cliente"
                texto="Selecciona un registro de la lista o crea uno nuevo con el botón de arriba."
              />
            </div>
          )}
        </section>
      </div>

      {/* Modal dividido para crear / editar */}
      <ModalClienteEscritorio h={h} />

      {/* Alerta dividida para eliminar */}
      <Molde
        open={!!borrar}
        onCerrar={() => h.setCustomerToDelete(null)}
        ocupado={h.loading}
        onConfirmar={h.handleDelete}
        tono="rose"
        titulo="Eliminar registro"
        descripcion={borrar ? `#${borrar.idcliente} · ${borrar.tipoCliente}` : ''}
        icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar"
        iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={
          borrar && (
            <Cifra
              etiqueta="Se eliminará"
              valor={`#${borrar.idcliente}`}
              color="text-rose-400"
              pie={borrar.nombre}
            />
          )
        }
        derecha={
          <>
            <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa al eliminarlo</p>
            <p className="text-[14px] leading-snug text-slate-200">
              Se borra permanentemente a <strong className="font-semibold text-slate-50">{borrar?.nombre}</strong> del
              catálogo de esta sucursal. Las ventas o compras anteriores conservan su historial.
            </p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        }
      />
    </div>
  );
}
