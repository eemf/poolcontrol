'use client';

import { useMemo, useState } from 'react';
import { Banknote, BookUser, Landmark, Layers, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useMantenimientoCuentas } from '@/app/dashboard/mantenimiento/cuentas/_hooks/use-mantenimiento-cuentas';
import { DetalleCuenta } from './detalle-cuenta';
import { ModalCuentaEscritorio } from './modal-cuenta-escritorio';

type H = ReturnType<typeof useMantenimientoCuentas>;
type FiltroTipo = 'todas' | 'Efectivo' | 'Bancaria';

/** Cuentas financieras de escritorio, divididas a dos tonos: izquierda listado y saldo total; derecha detalle. */
export function CuentasEscritorio({ h }: { h: H }) {
  const [tipoFiltro, setTipoFiltro] = useState<FiltroTipo>('todas');
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);

  const todas = h.filteredCuentas;
  const conteos = useMemo(
    () => ({
      todas: todas.length,
      efectivo: todas.filter((c) => c.tipo === 'Efectivo').length,
      bancaria: todas.filter((c) => c.tipo === 'Bancaria').length,
    }),
    [todas],
  );

  const lista = useMemo(
    () => (tipoFiltro === 'todas' ? todas : todas.filter((c) => c.tipo === tipoFiltro)),
    [todas, tipoFiltro],
  );

  const saldoTotalGlobal = useMemo(
    () => todas.reduce((s, c) => s + (Number(c.saldo) || 0), 0),
    [todas],
  );
  const saldoVisible = useMemo(
    () => lista.reduce((s, c) => s + (Number(c.saldo) || 0), 0),
    [lista],
  );

  const elegida = lista.find((x) => x.id === elegidaId) ?? lista[0] ?? null;
  const borrar = h.cuentaToDelete;

  const pestanas: [FiltroTipo, string, typeof Layers, number, string][] = [
    ['todas', 'Todas', Layers, conteos.todas, 'text-slate-400'],
    ['Efectivo', 'Efectivo', Banknote, conteos.efectivo, 'text-emerald-400'],
    ['Bancaria', 'Bancaria', Landmark, conteos.bancaria, 'text-sky-400'],
  ];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento
        titulo="Cuentas"
        icono={BookUser}
        descripcion="Administra las cuentas de efectivo y bancarias de la sucursal."
        accesos={
          <button
            type="button"
            onClick={() => h.handleOpenModal(null)}
            style={BLANCO}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" />Nueva cuenta
          </button>
        }
      />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Panel izquierdo: pestañas, lupa colapsable, saldo total y lista */}
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            {pestanas.map(([id, label, Icono, count, color]) => {
              const on = tipoFiltro === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTipoFiltro(id);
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

            <button
              type="button"
              onClick={() => {
                if (buscando) h.setSearchTerm('');
                setBuscando(!buscando);
              }}
              aria-pressed={buscando}
              aria-label="Buscar cuenta"
              title="Buscar cuenta"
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
                value={h.searchTerm}
                onChange={(e) => h.setSearchTerm(e.target.value)}
                placeholder="Nombre o tipo de cuenta"
                aria-label="Buscar cuenta"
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
              {tipoFiltro === 'Efectivo'
                ? 'Saldo en efectivo'
                : tipoFiltro === 'Bancaria'
                  ? 'Saldo en bancos'
                  : 'Saldo total disponible'}
            </p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">
              {qq(saldoVisible)}
            </p>
            <p className="text-[12.5px] text-slate-400">
              {lista.length} {lista.length === 1 ? 'cuenta' : 'cuentas'}
            </p>
          </div>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
              </div>
            ) : lista.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <BookUser className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                <p className="text-[15px] font-semibold text-slate-200">
                  {h.searchTerm || tipoFiltro !== 'todas' ? 'Ninguna cuenta coincide' : 'Aún no hay cuentas'}
                </p>
                <p className="max-w-[260px] text-[13px] text-slate-400">
                  {h.searchTerm || tipoFiltro !== 'todas'
                    ? 'Prueba con otro nombre o cambia de pestaña.'
                    : 'Crea tu primera cuenta de efectivo o bancaria con el botón de arriba.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#2e2e2e]/70">
                {lista.map((c) => {
                  const on = elegida?.id === c.id;
                  const esEfectivo = c.tipo === 'Efectivo';
                  const Icono = esEfectivo ? Banknote : Landmark;
                  const saldo = Number(c.saldo) || 0;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setElegidaId(c.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                          on ? 'bg-[#1e1e1e]' : 'hover:bg-[#1e1e1e]/60',
                        )}
                      >
                        <Icono
                          className={cn(
                            'h-[18px] w-[18px] shrink-0',
                            esEfectivo ? 'text-emerald-400' : 'text-sky-400',
                          )}
                        />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14.5px] font-bold text-slate-50">{c.nombre}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{c.tipo}</span>
                        </span>
                        <span
                          className={cn(
                            'shrink-0 text-[15px] font-extrabold tabular-nums',
                            saldo < 0 ? 'text-rose-400' : 'text-slate-50',
                          )}
                        >
                          {qq(saldo)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Panel derecho: detalle de la cuenta elegida */}
        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegida ? (
            <DetalleCuenta
              key={elegida.id}
              cuenta={elegida}
              saldoTotalGlobal={saldoTotalGlobal}
              onEditar={() => h.handleOpenModal(elegida)}
              onEliminar={() => h.setCuentaToDelete(elegida)}
            />
          ) : (
            <div className="flex h-full min-h-[360px]">
              <Ilustracion
                icono={<BookUser className="h-9 w-9" />}
                tono="sky"
                titulo="Elige una cuenta"
                texto="Selecciona una cuenta de la lista o crea una nueva con el botón de arriba."
              />
            </div>
          )}
        </section>
      </div>

      {/* Modal dividido para crear / editar */}
      <ModalCuentaEscritorio h={h} />

      {/* Alerta dividida para eliminar con icono */}
      <Molde
        open={!!borrar}
        onCerrar={() => h.setCuentaToDelete(null)}
        ocupado={h.loading}
        onConfirmar={h.handleDelete}
        tono="rose"
        titulo="Eliminar cuenta"
        descripcion={borrar ? `${borrar.tipo} · ${borrar.nombre}` : ''}
        icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar"
        iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={
          borrar && (
            <div className="flex flex-col items-center gap-3 text-center">
              <Trash2 className="h-10 w-10 text-rose-400" strokeWidth={1.5} />
              <Cifra
                etiqueta="Saldo actual"
                valor={qq(borrar.saldo)}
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
              Se borra permanentemente la cuenta <strong className="font-semibold text-slate-50">{borrar?.nombre}</strong>{' '}
              de esta sucursal. Los cuadres históricos conservan su registro.
            </p>
            <p className="text-[12.5px] leading-snug text-slate-500">No se puede deshacer.</p>
          </>
        }
      />
    </div>
  );
}
