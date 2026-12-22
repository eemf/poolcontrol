'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useState } from 'react';
import { differenceInDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarClock, ChevronRight, History, Pencil, Power, ServerCrash } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { Vacio } from '@/components/movil/vacio';
import type { Sucursal } from '@/lib/tipos';
import { RaizMaestro, BarraTitulo, Segmento, FilaAccion } from '../../_components/movil/comun-maestro';
import { estadoSucursal } from '../../_components/movil/inicio-maestro-movil';
import { HojaPagoMovil, HojaHistorialMovil, HojaEditarSuscripcionMovil } from './hojas-suscripcion-movil';
import { isSuscripcionActiva, type useSuscripcionesAdmin } from '../_hooks/use-suscripciones-admin';
import { LISTA } from '@/components/movil/campos';

type H = ReturnType<typeof useSuscripcionesAdmin>;

export const fechaCorta = (d?: Date) => (d ? format(d, "d MMM yyyy", { locale: es }) : '');

/** Estado de la suscripción de una sucursal en palabras, con su color. */
function estado(s: Sucursal) {
  const sub = s.suscripcion;
  const venc = sub?.fechaVencimiento?.toDate();
  return estadoSucursal({
    activa: isSuscripcionActiva(sub),
    suspendida: sub?.estado === 'suspendido',
    tecnica: sub?.motivoSuspension === 'tecnico',
    diasRestantes: venc ? differenceInDays(venc, new Date()) : null,
  });
}

/** Suscripciones del panel maestro en el teléfono: lista con el estado y hoja de acciones (pago, historial, editar, suspender). */
export function SuscripcionesMovil({ h }: { h: H }) {
  // Se guarda el id (no la sucursal) para que la hoja muestre los datos al día después de pagar o editar.
  const [selId, setSelId] = useState<string | null>(null);
  const lista = h.filteredSucursales;
  const sel = lista.find((x) => x.id === selId) ?? null;
  const setSel = (s: Sucursal | null) => setSelId(s?.id ?? null);
  // Mientras una hoja hija (pago, historial, editar, suspender) está abierta, la de acciones se oculta sin perder la
  // sucursal elegida; al cerrar la hija vuelve a aparecer.
  const hija = !!(h.sucursalParaPago || h.sucursalParaHistorial || h.editingSucursal || h.sucursalToSuspend);
  const filtrando = !!h.searchTerm || h.filtroEstado !== 'todas';
  const sub = sel?.suscripcion;
  const suspAdmin = sub?.estado === 'suspendido' && sub.motivoSuspension === 'administrativo';
  const suspTec = sub?.estado === 'suspendido' && sub.motivoSuspension === 'tecnico';
  const hacer = (fn: () => void) => fn();

  const susp = h.sucursalToSuspend;
  const desconectar = susp?.s.suscripcion?.estado === 'activo';

  return (
    <RaizMaestro>
      <BarraTitulo titulo="Suscripciones" lupa={{ valor: h.searchTerm, onCambio: h.setSearchTerm, placeholder: 'Sucursal o número…' }} />

      <Segmento valor={h.filtroEstado} onChange={h.setFiltroEstado} opciones={[
        { id: 'todas', texto: 'Todas', n: h.counts.todas },
        { id: 'activas', texto: 'Activas', n: h.counts.activas },
        { id: 'atencion', texto: 'Atención', n: h.counts.atencion },
      ]} />

      {!h.isLoading && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'sucursal' : 'sucursales'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.isLoading ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={CalendarClock} titulo={filtrando ? 'Sin resultados' : 'Sin sucursales'} texto={filtrando ? 'Prueba con otro filtro o búsqueda.' : 'Registra sucursales para ver sus suscripciones.'} />
          : lista.map((s) => {
            const [texto, color] = estado(s);
            return (
              <button key={s.id} type="button" onClick={() => setSel(s)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15.5px] font-semibold truncate">{s.nombre}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">
                    {s.suscripcion ? `${s.suscripcion.plan} · ${q(s.suscripcion.montoAcordado)} al mes` : 'Sin suscripción'}
                  </span>
                </span>
                <span className={cn('text-[13px] font-semibold shrink-0 text-right', color)}>{texto}</span>
                <ChevronRight className="h-4 w-4 text-[#B7C1D1] shrink-0" />
              </button>
            );
          })}
      </div>

      <HojaMovil open={!!sel && !hija} onOpenChange={(o) => !o && !hija && setSel(null)} titulo={sel?.nombre || ''}
        sub={sub ? `${sub.plan} · vence ${fechaCorta(sub.fechaVencimiento?.toDate())}` : 'Sin suscripción'}
        accion={{ texto: 'Registrar pago', onClick: () => sel && hacer(() => h.handleOpenPago(sel)) }}>
        <div className={cn('shrink-0', LISTA)}>
          <FilaAccion icono={History} texto="Historial de pagos" onClick={() => sel && hacer(() => h.setSucursalParaHistorial(sel))} />
          <FilaAccion icono={Pencil} texto="Editar suscripción" sub="Plan, estado, monto y vencimiento" onClick={() => sel && hacer(() => h.handleOpenEdit(sel))} />
          <FilaAccion icono={Power} texto={suspAdmin ? 'Reactivar acceso' : 'Suspensión administrativa'} sub={suspAdmin ? undefined : 'Verán que la suscripción venció'} peligro={!suspAdmin}
            onClick={() => sel && hacer(() => h.setSucursalToSuspend({ s: sel, m: 'administrativo' }))} />
          <FilaAccion icono={ServerCrash} texto={suspTec ? 'Reactivar acceso' : 'Simular falla técnica'} sub={suspTec ? undefined : 'Verán un error de conexión'}
            onClick={() => sel && hacer(() => h.setSucursalToSuspend({ s: sel, m: 'tecnico' }))} />
        </div>
      </HojaMovil>

      <HojaPagoMovil h={h} />
      <HojaHistorialMovil h={h} />
      <HojaEditarSuscripcionMovil h={h} />

      <HojaMovil open={!!susp} onOpenChange={(o) => !o && !h.loading && h.setSucursalToSuspend(null)}
        titulo={desconectar ? (susp?.m === 'administrativo' ? '¿Suspensión administrativa?' : '¿Simular falla técnica?') : '¿Reactivar acceso?'}
        accion={{ texto: desconectar ? 'Sí, desconectar' : 'Sí, reactivar', onClick: h.handleToggleSuspension, cargando: h.loading, tono: desconectar ? 'peligro' : undefined }}>
        <p className="text-[15px] text-[#5A6B85]">
          {desconectar
            ? susp?.m === 'administrativo'
              ? `${susp?.s.nombre} quedará desconectada y verá un aviso de suscripción vencida.`
              : `${susp?.s.nombre} verá una falla de conexión; el personal creerá que es un error técnico.`
            : `${susp?.s.nombre || ''} recupera el acceso de inmediato.`}
        </p>
      </HojaMovil>
    </RaizMaestro>
  );
}
