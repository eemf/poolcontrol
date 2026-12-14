'use client';

import { EsqueletoResumen } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarCheck, Check, ChevronRight, History } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { FilaPlana } from '@/components/movil/monto-grande';
import { Opciones } from '@/app/dashboard/control-pagos/_components/movil/comun-pagos';
import { HojaHistorialSemanal } from '../historial/_components/historial-semanal-movil';
import type { useCuadreSemanal } from '../_hooks/use-cuadre-semanal';

type S = ReturnType<typeof useCuadreSemanal>;
type Tipo = Parameters<S['handleSelect']>[2];
type Item = { key: string; id: string; tipo: Tipo; titulo: string; sub: string; monto: number; marcado: boolean };
const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
const f = (x: any) => (x?.toDate ? format(x.toDate(), 'd MMM · h:mm a', { locale: es }) : '');

/** Cuadre semanal en el teléfono: marca lo que entra y lo que sale; el balance se calcula arriba y se procesa abajo. */
export function CuadreSemanalMovil({ s }: { s: S }) {
  const [cuenta, setCuenta] = useState<'origen' | 'destino' | null>(null);
  // Se abre también al llegar con ?historial=1 (enlace viejo a la página de historial).
  const [historial, setHistorial] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).has('historial')) setHistorial(true); }, []);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const [entradas, salidas] = useMemo(() => {
    const en: Item[] = [
      ...s.ingresosFisicosPendientes.map((i: any): Item => i.tipoItem === 'tragamonedas'
        ? { key: `tg-${i.id}`, id: i.id, tipo: 'ingresoTragamonedas', titulo: `Tragamonedas · cuadre #${i.idCuadre}`, sub: f(i.fecha), monto: i.gananciaATrasladar || 0, marcado: s.selectedIngresosTragamonedas.has(i.id) }
        : { key: `ef-${i.id}`, id: i.id, tipo: 'ingresoEfectivo', titulo: `Efectivo · cierre #${i.idCuadre}`, sub: f(i.fecha), monto: i.totalLiquidado || 0, marcado: s.selectedIngresosEfectivo.has(i.id) }),
      ...s.ingresosTarjetaPendientes.map((i: any): Item => ({ key: `tj-${i.id}`, id: i.id, tipo: 'ingresoTarjeta', titulo: `Tarjeta · cierre #${i.idCuadre}`, sub: f(i.fecha), monto: i.pagosTarjeta || 0, marcado: s.selectedIngresosTarjeta.has(i.id) })),
      ...s.trasladosCobroPendientes.map((t): Item => ({ key: `tr-${t.id}`, id: t.id, tipo: 'ingresoTraslado', titulo: `Traslado #TR-${t.idTraslado} a ${t.sucursalDestinoNombre}`, sub: f(t.fechaEnvio), monto: t.costoTotalTraslado || 0, marcado: s.selectedIngresosTraslados.has(t.id) })),
      ...s.ingresosTrasladosCuentasPendientes.map((t: any): Item => ({ key: `ci-${t.id}`, id: t.id, tipo: 'ingresoTrasladoCuenta', titulo: `Cuenta de ${t.clienteDestinoNombre}`, sub: `Cobrada en ${t.sucursalDestinoNombre} · ${f(t.fechaTraslado)}`, monto: Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoIngresoOrigen || 0)), marcado: s.selectedIngresosTrasladosCuentas.has(t.id) })),
    ];
    const sa: Item[] = [
      ...s.comprasPendientes.map((c): Item => ({ key: `co-${c.docId}`, id: c.docId, tipo: 'compra', titulo: `Compra #${c.idCompra} · ${c.proveedorNombre || 'Sin proveedor'}`, sub: f(c.fecha), monto: c.montoTotal || 0, marcado: s.selectedCompras.has(c.docId) })),
      ...s.gastosPendientes.map((g): Item => ({ key: `ga-${g.docId}`, id: g.docId, tipo: 'gasto', titulo: g.descripcion, sub: `Gasto #${g.idGasto} · ${f(g.fecha)}`, monto: g.monto || 0, marcado: s.selectedGastos.has(g.docId) })),
      ...s.egresosTrasladosCuentasPendientes.map((t: any): Item => ({ key: `ce-${t.id}`, id: t.id, tipo: 'egresoTrasladoCuenta', titulo: `Cuenta de ${t.clienteDestinoNombre}`, sub: `Es de ${t.sucursalOrigenNombre} · ${f(t.fechaTraslado)}`, monto: Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoEgresoDestino || 0)), marcado: s.selectedEgresosTrasladosCuentas.has(t.id) })),
    ];
    return [en, sa];
  }, [s]);

  const marcados = [...entradas, ...salidas].filter((i) => i.marcado).length;
  const tot = s.totalesCalculados;
  const nombreCuenta = (id: string) => s.cuentas.find((c: any) => c.id === id)?.nombre || 'Elegir';

  const Seccion = ({ titulo, items, entra }: { titulo: string; items: Item[]; entra: boolean }) => {
    if (!items.length) return null;
    const todos = items.every((i) => i.marcado);
    return (
      <section className="mt-5">
        <div className="flex items-center justify-between px-1 mb-0.5">
          <h2 className="text-[13px] font-semibold text-[#5A6B85]">{titulo} ({items.length})</h2>
          <button type="button" onClick={() => items.forEach((i) => (todos ? i.marcado : !i.marcado) && s.handleSelect(i.id, !todos, i.tipo))}
            className="text-[13.5px] font-semibold text-[#0B7C77]">{todos ? 'Quitar todo' : 'Marcar todo'}</button>
        </div>
        <div className="divide-y divide-[#EEF1F6]">
          {items.map((i) => (
            <button key={i.key} type="button" onClick={() => s.handleSelect(i.id, !i.marcado, i.tipo)} aria-pressed={i.marcado}
              className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
              <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center border-2', i.marcado ? 'bg-[#0B7C77] border-[#0B7C77] text-white' : 'border-[#C9D3E1]')}>
                {i.marcado && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold truncate">{i.titulo}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{i.sub}</span>
              </span>
              <span className={cn('text-[15px] font-bold tabular-nums shrink-0', !i.marcado ? 'text-[#8A97AB]' : entra ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{entra ? '+' : '−'}{q(i.monto)}</span>
            </button>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <div className="flex items-center gap-2">
        <h1 className={cn(TITULO, 'flex-1')}>Cuadre semanal</h1>
        <button type="button" onClick={() => setHistorial(true)} aria-label="Historial de cuadres semanales" className="h-9 w-9 shrink-0 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]"><History className="h-[18px] w-[18px]" /></button>
      </div>

      {s.isLoading ? <EsqueletoResumen className="mt-4" />
        : !s.hayDatosPendientes ? <Vacio icono={CalendarCheck} titulo="Todo está al día" texto="No hay entradas ni salidas pendientes de cuadrar." />
        : (
        <>
          <div className="mt-4">
            <p className="text-[13.5px] text-[#5A6B85]">Balance de lo marcado</p>
            <p className={cn(CIFRA, 'text-[32px] leading-tight', tot.balanceNeto < 0 && 'text-[#C0392B]')}>{qN(tot.balanceNeto)}</p>
            <p className="text-[13px] text-[#5A6B85] tabular-nums">Entra <b className="text-[#1F8A4C]">{q(tot.ingresos)}</b> · sale <b className="text-[#C0392B]">{q(tot.egresos)}</b></p>
          </div>

          <Seccion titulo="Entradas" items={entradas} entra />
          <Seccion titulo="Salidas" items={salidas} entra={false} />

          <section className="mt-6">
            <h2 className="text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5">Liquidar</h2>
            <div className="rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
              <FilaMonto etiqueta="Monto a liquidar" valor={typeof s.balanceALiquidar === 'number' ? Math.round(s.balanceALiquidar * 100) / 100 : s.balanceALiquidar} onCambio={s.setBalanceALiquidar} />
              {s.cuentas.length > 1 && (['origen', 'destino'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setCuenta(k)} className="w-full flex items-center gap-3 px-4 min-h-[50px] text-[15px] text-left active:bg-[#E9EEF5]">
                  <span className="flex-1 font-semibold">{k === 'origen' ? 'Sale de' : 'Va a'}</span>
                  <span className="text-[#5A6B85] truncate">{nombreCuenta(k === 'origen' ? s.cuentaOrigenId : s.cuentaDestinoId)}</span>
                  <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
                </button>
              ))}
            </div>
            <textarea value={s.observaciones} onChange={(e) => s.setObservaciones(e.target.value)} rows={2} placeholder="Nota (opcional)"
              className="mt-2 w-full rounded-2xl bg-[#F4F7FB] px-4 py-3 text-[16px] outline-none resize-none placeholder:text-[#8A97AB]" />
          </section>

          <button type="button" disabled={!marcados || s.isProcessing} onClick={() => s.setIsConfirmOpen(true)}
            className="mt-4 w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold disabled:opacity-40">
            {marcados ? `Procesar ${marcados} ${marcados === 1 ? 'registro' : 'registros'}` : 'Marca lo que entra en el cuadre'}
          </button>
        </>
      )}

      <HojaHistorialSemanal open={historial} onOpenChange={setHistorial} />

      <HojaMovil open={!!cuenta} onOpenChange={(o) => !o && setCuenta(null)} titulo={cuenta === 'origen' ? 'Sale de' : 'Va a'}>
        <Opciones titulo="Cuenta" valor={cuenta === 'origen' ? s.cuentaOrigenId : s.cuentaDestinoId} opciones={s.cuentas.map((c: any) => [c.id, c.nombre] as [string, string])}
          onCambio={(v) => { (cuenta === 'origen' ? s.setCuentaOrigenId : s.setCuentaDestinoId)(v); setCuenta(null); }} />
      </HojaMovil>

      <HojaMovil open={s.isConfirmOpen} onOpenChange={(o) => !s.isProcessing && s.setIsConfirmOpen(o)} titulo="¿Procesar el cuadre semanal?"
        accion={{ texto: 'Sí, procesar', onClick: s.handleProcess, cargando: s.isProcessing }}>
        <p className="text-[15px] text-[#5A6B85]">Los {marcados} registros marcados quedan liquidados y se guarda el movimiento en las cuentas.</p>
        <div>
          <FilaPlana t="Entra" v={q(tot.ingresos)} clase="text-[#1F8A4C]" />
          <FilaPlana t="Sale" v={q(tot.egresos)} clase="text-[#C0392B]" />
          <FilaPlana t="A liquidar" v={qN(Number(s.balanceALiquidar) || 0)} fuerte />
        </div>
      </HojaMovil>
    </div>
  );
}
