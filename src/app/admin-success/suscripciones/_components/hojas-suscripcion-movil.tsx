'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React from 'react';
import { addMonths } from 'date-fns';
import { Loader2 } from '@/components/movil/iconos';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { fechaCorta } from './suscripciones-movil';
import { METODOS, PLANES, ESTADOS, type useSuscripcionesAdmin } from '../_hooks/use-suscripciones-admin';

type H = ReturnType<typeof useSuscripcionesAdmin>;
const ENVIAR = { preventDefault() {} } as React.FormEvent;
const ESTADO_TEXTO = { activo: 'Activo', vencido: 'Vencido', suspendido: 'Suspendido' } as const;

/** Registrar un pago: meses, monto, método y la nueva fecha de vencimiento. */
export function HojaPagoMovil({ h }: { h: H }) {
  const s = h.sucursalParaPago;
  const mensual = s?.suscripcion?.montoAcordado || 0;
  const venc = s?.suscripcion?.fechaVencimiento?.toDate();
  const nueva = addMonths(venc && venc > new Date() ? venc : new Date(), h.pagoMeses);
  return (
    <HojaMovil open={!!s} onOpenChange={(o) => !o && !h.loading && h.setSucursalParaPago(null)} titulo="Registrar pago" sub={s?.nombre}
      accion={{ texto: `Registrar ${q(Number(h.pagoMonto) || 0)}`, onClick: () => h.handleRegistrarPago(ENVIAR), cargando: h.loading, deshabilitada: h.pagoMonto === '' }}>
      <Seccion titulo="Meses">
        <Opciones columnas={5} opciones={[1, 2, 3, 6, 12].map((m) => ({ valor: m, texto: String(m) }))} valor={h.pagoMeses}
          onChange={(m) => { h.setPagoMeses(m); h.setPagoMonto(mensual * m); }} />
      </Seccion>
      <div className="shrink-0 rounded-2xl bg-[#F4F7FB] overflow-hidden">
        <FilaMonto etiqueta="Monto" valor={h.pagoMonto} onCambio={h.setPagoMonto} />
      </div>
      <Seccion titulo="Método">
        <Opciones columnas={2} opciones={METODOS.map((m) => ({ valor: m as string, texto: m }))} valor={h.pagoMetodo} onChange={h.setPagoMetodo} />
      </Seccion>
      <p className="text-[14px] text-[#5A6B85]">Nuevo vencimiento: <span className="font-semibold text-[#14284B]">{fechaCorta(nueva)}</span></p>
    </HojaMovil>
  );
}

/** Pagos registrados de una sucursal, del más reciente al más antiguo. */
export function HojaHistorialMovil({ h }: { h: H }) {
  const s = h.sucursalParaHistorial;
  const pagos = h.historialPagos || [];
  return (
    <HojaMovil open={!!s} onOpenChange={(o) => !o && h.setSucursalParaHistorial(null)} titulo="Historial de pagos" sub={s?.nombre}>
      {h.isLoadingHistorial ? <EsqueletoLista filas={4} />
        : pagos.length === 0 ? <p className="py-8 text-center text-[14px] text-[#8A97AB]">Todavía no hay pagos registrados.</p>
        : (
          <div className="divide-y divide-[#EEF1F6]">
            {pagos.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center gap-3">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold">{fechaCorta(p.fecha?.toDate())}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{p.metodo} · {p.meses} {p.meses === 1 ? 'mes' : 'meses'}</span>
                </span>
                <span className="text-[15.5px] font-bold tabular-nums">{q(p.monto)}</span>
              </div>
            ))}
          </div>
        )}
    </HojaMovil>
  );
}

/** Editar la suscripción: plan, estado, monto mensual y fecha de vencimiento (con atajo de un mes más). */
export function HojaEditarSuscripcionMovil({ h }: { h: H }) {
  const s = h.editingSucursal;
  return (
    <HojaMovil open={!!s} onOpenChange={(o) => !o && !h.loading && h.setEditingSucursal(null)} titulo="Editar suscripción" sub={s?.nombre}
      accion={{ texto: 'Guardar cambios', onClick: () => h.handleUpdate(ENVIAR), cargando: h.loading, deshabilitada: !h.vencimientoStr }}>
      <Seccion titulo="Plan">
        <Opciones opciones={PLANES.map((p) => ({ valor: p as string, texto: p }))} valor={h.plan} onChange={(v) => h.setPlan(v as typeof h.plan)} />
      </Seccion>
      <Seccion titulo="Estado">
        <Opciones opciones={ESTADOS.map((e) => ({ valor: e as string, texto: ESTADO_TEXTO[e] }))} valor={h.estado} onChange={(v) => h.setEstado(v as typeof h.estado)} />
      </Seccion>
      <div className="shrink-0 rounded-2xl bg-[#F4F7FB] overflow-hidden">
        <FilaMonto etiqueta="Monto mensual" valor={h.monto} onCambio={h.setMonto} />
      </div>
      <Seccion titulo="Vence">
        <div className="flex gap-2">
          <input type="date" value={h.vencimientoStr} onChange={(e) => h.setVencimientoStr(e.target.value)}
            className="flex-1 min-w-0 h-11 rounded-full bg-[#F4F7FB] px-4 text-[16px] outline-none ring-1 ring-inset ring-[#E6EBF2] focus:ring-[#0B7C77]" />
          <button type="button" onClick={h.extendOneMonth} disabled={!h.vencimientoStr}
            className="h-11 px-4 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] text-[14px] font-semibold active:opacity-80 disabled:opacity-40">+1 mes</button>
        </div>
      </Seccion>
    </HojaMovil>
  );
}
