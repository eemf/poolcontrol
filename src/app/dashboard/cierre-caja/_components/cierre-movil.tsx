'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { collection, limit, orderBy, query } from 'firebase/firestore';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { CierreCaja } from '@/lib/tipos';
import { es } from 'date-fns/locale';
import { Archive, Check, ChevronRight, History, TriangleAlert } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaPlana, MontoGrande } from '@/components/movil/monto-grande';
import type { useCierreCaja } from '../_hooks/use-cierre-caja';
import { HojaHistorialCierres } from '../historial/_components/historial-cierres-movil';

type C = ReturnType<typeof useCierreCaja>;
const PASOS = ['Revisar pendientes', 'Contar el efectivo', 'Fondo y liquidación'];

/**
 * Cierre de caja en el teléfono (opción B, paso a paso): 1) pendientes, 2) contar el efectivo contra lo que debe haber,
 * 3) fondo del siguiente turno, cuenta destino y nota. Cerrar pide confirmar en una hoja. Usa el hook del escritorio.
 */
export function CierreMovil({ c }: { c: C }) {
  const [paso, setPaso] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const [historial, setHistorial] = useState(false);
  const est = c.estadoCaja;

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  // Tras un cierre correcto el hook limpia el contado: se vuelve al primer paso.
  const procesaba = useRef(false);
  useEffect(() => {
    if (c.procesandoCierre) procesaba.current = true;
    else if (procesaba.current) { procesaba.current = false; if (c.efectivoFinalContado === '') { setConfirmando(false); setPaso(0); } }
  }, [c.procesandoCierre, c.efectivoFinalContado]);

  const contado = typeof c.efectivoFinalContado === 'number';
  const fondo = typeof c.cajaSiguienteTurno === 'number';
  const cuenta = c.cuentasData?.find((x) => x.id === c.cuentaDestinoId);
  const fondoMayor = contado && fondo && c.retiro < 0;
  // Como en el escritorio: se puede contar con pendientes; solo cerrar queda bloqueado hasta resolverlos.
  const puede = [true, contado, fondo && !fondoMayor && !!c.cuentaDestinoId && !c.hayOperacionesPendientes][paso];
  const dif = c.diferencia;

  const chipDiferencia = contado && (
    <span className={cn('inline-flex h-8 px-3.5 rounded-full items-center text-[14px] font-bold tabular-nums',
      dif === 0 ? 'bg-[#E4F4EA] text-[#1F8A4C]' : dif < 0 ? 'bg-[#FBE3E0] text-[#C0392B]' : 'bg-[#FDF0D8] text-[#B26A00]')}>
      {dif === 0 ? 'Cuadre exacto' : dif < 0 ? `Faltan ${q(-dif)}` : `Sobran ${q(dif)}`}
    </span>
  );

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <div className="flex items-center gap-2">
        <h1 className={cn(TITULO, 'flex-1')}>Cierre de caja</h1>
        <button type="button" onClick={() => setHistorial(true)} aria-label="Historial de cierres" className="h-10 w-10 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]">
          <History className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </button>
      </div>
      <UltimoCierre onAbrir={() => setHistorial(true)} />
      <HojaHistorialCierres open={historial} onOpenChange={setHistorial} />

      <div className="mt-5 flex items-center justify-between text-[13.5px]">
        <span className="text-[#5A6B85]">Paso {paso + 1} de 3</span>
        {paso > 0 && <button type="button" onClick={() => setPaso(paso - 1)} className="font-semibold text-[#0B7C77] active:opacity-60">‹ Atrás</button>}
      </div>
      <div className="mt-2 flex gap-1.5">
        {PASOS.map((p, i) => <span key={p} className={cn('h-1 flex-1 rounded-full transition-colors', i <= paso ? 'bg-[#0B7C77]' : 'bg-[#DCE3EE]')} />)}
      </div>

      {paso === 0 && (
        <>
          <h2 className="mt-5 text-[22px] font-extrabold tracking-[-0.02em]">Antes de cerrar</h2>
          <p className="mt-1 text-[14px] text-[#5A6B85]">
            Período desde el {c.fechaInicioPeriodo ? format(c.fechaInicioPeriodo, "d 'de' MMMM, h:mm a", { locale: es }) : '—'}.
          </p>
          {c.hayOperacionesPendientes ? (
            <section className="mt-6">
              <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">Hay que resolver esto antes de cerrar</h3>
              <div className="divide-y divide-[#EEF1F6]">
                {c.hayVentasPendientes && <Pendiente href="/dashboard/ventas" texto={`${c.cuentasPendientes.length} ${c.cuentasPendientes.length === 1 ? 'cuenta abierta' : 'cuentas abiertas'}`} sub={c.cuentasPendientes.length === 1 ? 'Cóbrela o pásela a crédito' : 'Cóbrelas o páselas a crédito'} />}
                {c.hayMesasActivas && <Pendiente href="/dashboard/mesas" texto={`${c.mesasActivas.length} ${c.mesasActivas.length === 1 ? 'estación en juego' : 'estaciones en juego'}`} sub={c.mesasActivas.length === 1 ? 'Finalícela y cóbrela' : 'Finalícelas y cóbrelas'} />}
              </div>
            </section>
          ) : (
            <div className="mt-10 text-center">
              <span className="mx-auto h-14 w-14 rounded-full bg-[#E4F4EA] text-[#1F8A4C] grid place-items-center"><Check className="h-7 w-7" strokeWidth={2.4} /></span>
              <p className="mt-3 text-[17px] font-bold">Todo está resuelto</p>
              <p className="text-[14px] text-[#5A6B85]">No hay cuentas abiertas ni estaciones en juego.</p>
            </div>
          )}
        </>
      )}

      {paso === 1 && (
        <>
          <h2 className="mt-5 text-[22px] font-extrabold tracking-[-0.02em]">Cuente el efectivo</h2>
          <p className="mt-1 text-[14px] text-[#5A6B85]">Todo el dinero que hay en la caja ahora.</p>
          <div className="mt-8">
            <MontoGrande etiqueta="Contado" valor={c.efectivoFinalContado} onCambio={c.setEfectivoFinalContado} onListo={() => setPaso(2)} />
            <p className="mt-1 text-center text-[14px] text-[#5A6B85]">Debe haber <b className="text-[#14284B] tabular-nums">{q(c.efectivoEnCaja)}</b></p>
            <div className="mt-3 h-8 text-center">{chipDiferencia}</div>
          </div>
          <section className="mt-6">
            <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">De dónde sale lo que debe haber</h3>
            <div className="divide-y divide-[#EEF1F6]">
              <FilaPlana t="Fondo inicial" v={q(est?.efectivoInicial || 0)} />
              <FilaPlana t="Mesas" v={q(est?.totalMesas || 0)} />
              <FilaPlana t="Ventas en efectivo" v={q(est?.totalEfectivo || 0)} />
            </div>
          </section>
          <section className="mt-5">
            <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">Fuera de la caja</h3>
            <div className="divide-y divide-[#EEF1F6]">
              <FilaPlana t="Total venta de monedas" v={q(c.netoMonedasPeriodo)} clase={c.netoMonedasPeriodo < 0 ? 'text-[#C0392B]' : 'text-[#B26A00]'} />
              <div>
                <FilaPlana t="Total pagado con tarjeta" v={q(c.totalPagosTarjeta)} />
                <p className="-mt-2 pb-3 text-[13px] text-[#8A97AB] tabular-nums">Ventas {q(c.totalVentasTarjeta)} · monedas {q(c.totalMonedasTarjeta)}</p>
              </div>
            </div>
          </section>
        </>
      )}

      {paso === 2 && (
        <>
          <h2 className="mt-5 text-[22px] font-extrabold tracking-[-0.02em]">Fondo y liquidación</h2>
          <p className="mt-1 text-[14px] text-[#5A6B85]">Lo que se queda en caja para el siguiente turno.</p>
          <div className="mt-8">
            <MontoGrande etiqueta="Para el siguiente turno" valor={c.cajaSiguienteTurno} onCambio={c.setCajaSiguienteTurno} />
            <p className={cn('mt-1 text-center text-[14px]', fondoMayor ? 'text-[#C0392B] font-semibold' : 'text-[#5A6B85]')}>
              {fondoMayor ? `No puede pasar de lo contado (${q(Number(c.efectivoFinalContado))})` : <>Se liquida <b className="text-[#14284B] tabular-nums">{q(Math.max(0, c.retiro))}</b></>}
            </p>
          </div>
          <section className="mt-6">
            <h3 className="pb-1 text-[13px] font-medium text-[#5A6B85]">Se liquida a</h3>
            <div className="flex flex-wrap gap-2">
              {(c.cuentasData || []).map((x) => (
                <button key={x.id} type="button" aria-pressed={x.id === c.cuentaDestinoId} onClick={() => c.setCuentaDestinoId(x.id)}
                  className={cn('h-9 px-4 rounded-full text-[14px] font-semibold transition', x.id === c.cuentaDestinoId ? 'bg-[#14284B] text-white' : 'bg-[#F1F4F8] active:bg-[#E3E8F0]')}>
                  {x.nombre}
                </button>
              ))}
            </div>
          </section>
          <section className="mt-5">
            <h3 className="pb-1 text-[13px] font-medium text-[#5A6B85]">Nota (opcional)</h3>
            <textarea value={c.observaciones} onChange={(e) => c.setObservaciones(e.target.value)} rows={2} placeholder="Ej.: cierre sin novedades"
              className="w-full rounded-2xl bg-[#F1F4F8] px-4 py-3 text-[16px] outline-none placeholder:text-[#8A97AB] resize-none" />
          </section>
        </>
      )}

      <div className="mt-auto pt-6">
        <button type="button" disabled={!puede} onClick={() => (paso < 2 ? setPaso(paso + 1) : setConfirmando(true))}
          className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold active:scale-[0.98] transition disabled:opacity-45 disabled:active:scale-100">
          {paso === 1 && !contado ? 'Escriba lo contado' : paso < 2 ? 'Siguiente' : c.hayOperacionesPendientes ? 'Resuelva los pendientes para cerrar' : 'Cerrar caja'}
        </button>
      </div>

      <HojaMovil open={confirmando} onOpenChange={(o) => !o && !c.procesandoCierre && setConfirmando(false)} bloqueada={c.procesandoCierre}
        titulo="Cerrar caja" sub="Revise antes de cerrar el período"
        accion={{ texto: c.procesandoCierre ? 'Cerrando…' : 'Confirmar cierre', onClick: c.manejarCierre, cargando: c.procesandoCierre }}>
        <div className="text-center">
          <p className="text-[14px] text-[#5A6B85]">Se liquida a {cuenta?.nombre ?? '—'}</p>
          <p className="text-[40px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]">{q(Math.max(0, c.retiro))}</p>
          <div className="mt-2">{chipDiferencia}</div>
        </div>
        <div className="mt-4 divide-y divide-[#EEF1F6]">
          <FilaPlana t="Debe haber" v={q(c.efectivoEnCaja)} />
          <FilaPlana t="Contado" v={q(Number(c.efectivoFinalContado) || 0)} />
          <FilaPlana t="Siguiente turno" v={q(Number(c.cajaSiguienteTurno) || 0)} />
        </div>
        <p className="mt-2 text-[12.5px] text-[#8A97AB]">Al confirmar se cierra el período y empieza uno nuevo. No se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Pendiente({ href, texto, sub }: { href: string; texto: string; sub: string }) {
  return (
    <Link href={href} className="flex items-center gap-4 py-3 active:opacity-60">
      <TriangleAlert className="h-5 w-5 shrink-0 text-[#B26A00]" strokeWidth={1.75} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[16px] font-semibold">{texto}</span>
        <span className="block text-[13px] text-[#8A97AB] mt-0.5">{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 text-[#B7C1D1]" />
    </Link>
  );
}

/** El último cierre de la sucursal: número, cuándo, quién, lo liquidado y la diferencia; abre el historial. */
function UltimoCierre({ onAbrir }: { onAbrir: () => void }) {
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const { data } = useCollection<CierreCaja>(useMemoFirebase(
    () => (firestore && sucursalId ? query(collection(firestore, `sucursales/${sucursalId}/cierre_caja`), orderBy('fecha', 'desc'), limit(1)) : null),
    [firestore, sucursalId]));
  const u = data?.[0];
  if (!data) return <div className="h-[52px]" />;
  if (!u) return <p className="mt-1 text-[14px] text-[#5A6B85]">Aún no hay cierres en esta sucursal.</p>;
  const d = u.diferencia || 0;
  const liquidado = (u.efectivoFinalContado || 0) - (u.cajaSiguienteTurno || 0);
  return (
    <button type="button" onClick={onAbrir} className="mt-2 w-full flex items-center gap-4 py-2 text-left active:opacity-60">
      <Archive className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold">Último cierre #{u.idCuadre}</span>
        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">
          {[formatDistanceToNowStrict(toDate(u.fecha), { locale: es, addSuffix: true }), u.usuarioNombre].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="text-right leading-tight shrink-0">
        <span className="block text-[15px] font-bold tabular-nums">{q(liquidado)}</span>
        <span className={cn('block text-[12.5px] mt-0.5', Math.abs(d) < 0.005 ? 'text-[#1F8A4C]' : d < 0 ? 'text-[#C0392B]' : 'text-[#B26A00]')}>
          {Math.abs(d) < 0.005 ? 'cuadre exacto' : d < 0 ? `faltaron ${q(-d)}` : `sobraron ${q(d)}`}
        </span>
      </span>
    </button>
  );
}
