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
import { CAMPO } from '@/components/movil/campos';
import { FilaPlana } from '@/components/movil/monto-grande';
import { Opciones } from '@/app/dashboard/control-pagos/_components/movil/comun-pagos';
import { HojaHistorialSemanal } from '../historial/_components/historial-semanal-movil';
import { HojaDetalleRegistro } from './detalle-registro-movil';
import type { useCuadreSemanal } from '../_hooks/use-cuadre-semanal';

type S = ReturnType<typeof useCuadreSemanal>;
type Tipo = Parameters<S['handleSelect']>[2];
type Item = { key: string; id: string; tipo: Tipo; titulo: string; sub: string; monto: number; marcado: boolean; raw?: any };
type Grupo = { titulo: string; items: Item[] };
const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
const f = (x: any) => (x?.toDate ? format(x.toDate(), 'd MMM · h:mm a', { locale: es }) : '');

/** Cuadre semanal en el teléfono: marca lo que entra y lo que sale; el balance se calcula arriba y se procesa abajo. */
export function CuadreSemanalMovil({ s }: { s: S }) {
  const [cuenta, setCuenta] = useState<'origen' | 'destino' | null>(null);
  // Se abre también al llegar con ?historial=1 (enlace viejo a la página de historial).
  const [historial, setHistorial] = useState(false);
  const [detalle, setDetalle] = useState<string | null>(null);
  useEffect(() => { if (new URLSearchParams(window.location.search).has('historial')) setHistorial(true); }, []);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  // Mismas secciones y orden que en escritorio, para no mezclar efectivo, tarjeta, traslados, compras y gastos.
  const [entradas, salidas] = useMemo(() => {
    const en: Grupo[] = [
      { titulo: 'Efectivo y monedas', items: s.ingresosFisicosPendientes.map((i: any): Item => i.tipoItem === 'tragamonedas'
        ? { key: `tg-${i.id}`, id: i.id, tipo: 'ingresoTragamonedas', titulo: `Tragamonedas · cuadre #${i.idCuadre}`, sub: f(i.fecha), monto: i.gananciaATrasladar || 0, marcado: s.selectedIngresosTragamonedas.has(i.id), raw: i }
        : { key: `ef-${i.id}`, id: i.id, tipo: 'ingresoEfectivo', titulo: `Caja · cierre #${i.idCuadre}`, sub: f(i.fecha), monto: i.totalLiquidado || 0, marcado: s.selectedIngresosEfectivo.has(i.id), raw: i }) },
      { titulo: 'Tarjeta', items: s.ingresosTarjetaPendientes.map((i: any): Item => ({ key: `tj-${i.id}`, id: i.id, tipo: 'ingresoTarjeta', titulo: `Cierre #${i.idCuadre}`, sub: f(i.fecha), monto: i.pagosTarjeta || 0, marcado: s.selectedIngresosTarjeta.has(i.id), raw: i })) },
      { titulo: 'Traslados por cobrar', items: s.trasladosCobroPendientes.map((t): Item => ({ key: `tr-${t.id}`, id: t.id, tipo: 'ingresoTraslado', titulo: `#TR-${t.idTraslado} a ${t.sucursalDestinoNombre}`, sub: f(t.fechaEnvio), monto: t.costoTotalTraslado || 0, marcado: s.selectedIngresosTraslados.has(t.id), raw: t })) },
      { titulo: 'Cuentas cobradas en otra sucursal', items: s.ingresosTrasladosCuentasPendientes.map((t: any): Item => ({ key: `ci-${t.id}`, id: t.id, tipo: 'ingresoTrasladoCuenta', titulo: `Cuenta de ${t.clienteDestinoNombre}`, sub: `Cobrada en ${t.sucursalDestinoNombre} · ${f(t.fechaTraslado)}`, monto: Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoIngresoOrigen || 0)), marcado: s.selectedIngresosTrasladosCuentas.has(t.id), raw: t })) },
    ];
    const sa: Grupo[] = [
      { titulo: 'Cuentas de otra sucursal cobradas aquí', items: s.egresosTrasladosCuentasPendientes.map((t: any): Item => ({ key: `ce-${t.id}`, id: t.id, tipo: 'egresoTrasladoCuenta', titulo: `Cuenta de ${t.clienteDestinoNombre}`, sub: `Es de ${t.sucursalOrigenNombre} · ${f(t.fechaTraslado)}`, monto: Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoEgresoDestino || 0)), marcado: s.selectedEgresosTrasladosCuentas.has(t.id), raw: t })) },
      { titulo: 'Compras', items: s.comprasPendientes.map((c): Item => ({ key: `co-${c.docId}`, id: c.docId, tipo: 'compra', titulo: `#${c.idCompra} · ${c.proveedorNombre || 'Sin proveedor'}`, sub: f(c.fecha), monto: c.montoTotal || 0, marcado: s.selectedCompras.has(c.docId), raw: c })) },
      { titulo: 'Gastos', items: s.gastosPendientes.map((g): Item => ({ key: `ga-${g.docId}`, id: g.docId, tipo: 'gasto', titulo: g.descripcion, sub: `Gasto #${g.idGasto} · ${f(g.fecha)}`, monto: g.monto || 0, marcado: s.selectedGastos.has(g.docId), raw: g })) },
    ];
    return [en.filter((g) => g.items.length), sa.filter((g) => g.items.length)];
  }, [s]);

  const marcados = [...entradas, ...salidas].flatMap((g) => g.items).filter((i) => i.marcado).length;
  const tot = s.totalesCalculados;
  const nombreCuenta = (id: string) => s.cuentas.find((c: any) => c.id === id)?.nombre || 'Elegir';

  const Seccion = ({ titulo, items, entra }: { titulo: string; items: Item[]; entra: boolean }) => {
    if (!items.length) return null;
    const todos = items.every((i) => i.marcado);
    // Total del grupo: sin nada marcado muestra el de todos sus registros; al marcar, solo lo marcado.
    const sel = items.filter((i) => i.marcado);
    const total = (sel.length ? sel : items).reduce((t, i) => t + i.monto, 0);
    return (
      <section className="mt-4">
        <div className="flex items-end justify-between gap-2 border-b border-[#EEF1F6] pb-1.5">
          <div className="min-w-0 leading-tight">
            <h3 className="text-[13px] font-semibold text-[#5A6B85]">{titulo} · {sel.length ? `${sel.length} de ${items.length}` : items.length}</h3>
            <p className={cn('mt-0.5 text-[16px] font-bold tabular-nums', !sel.length ? 'text-[#8A97AB]' : entra ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{entra ? '+' : '−'}{q(total)}</p>
          </div>
          <button type="button" onClick={() => items.forEach((i) => (todos ? i.marcado : !i.marcado) && s.handleSelect(i.id, !todos, i.tipo))}
            className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold text-[#0B7C77]">{todos ? 'Quitar todo' : 'Marcar todo'}</button>
        </div>
        <div className="divide-y divide-[#EEF1F6]">
          {items.map((i) => (
            <div key={i.key} className="flex items-center gap-3">
              <button type="button" onClick={() => s.handleSelect(i.id, !i.marcado, i.tipo)} aria-pressed={i.marcado} aria-label={i.marcado ? 'Quitar del cuadre' : 'Marcar para el cuadre'}
                className="-ml-1 p-1 shrink-0 active:opacity-60">
                <span className={cn('h-6 w-6 rounded-full grid place-items-center border-2', i.marcado ? 'bg-[#0B7C77] border-[#0B7C77] text-white' : 'border-[#C9D3E1]')}>
                  {i.marcado && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              </button>
              {/* Tocar el resto de la fila abre el detalle del registro. */}
              <button type="button" onClick={() => setDetalle(i.key)} className="flex-1 min-w-0 py-2.5 flex items-center gap-2 text-left active:bg-[#F6F8FB]">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold break-words">{i.titulo}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 break-words">{i.sub}</span>
                </span>
                <span className={cn('text-[15px] font-bold tabular-nums shrink-0', !i.marcado ? 'text-[#8A97AB]' : entra ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{entra ? '+' : '−'}{q(i.monto)}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#B7C1D1]" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  };

  // Entradas o salidas: título con el total marcado y, debajo, una lista por cada sección.
  const Lado = ({ titulo, grupos, entra }: { titulo: string; grupos: Grupo[]; entra: boolean }) => {
    if (!grupos.length) return null;
    const total = grupos.flatMap((g) => g.items).filter((i) => i.marcado).reduce((t, i) => t + i.monto, 0);
    return (
      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold">{titulo}</h2>
          <span className={cn('text-[15px] font-bold tabular-nums', entra ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{entra ? '+' : '−'}{q(total)}</span>
        </div>
        {grupos.map((g) => <Seccion key={g.titulo} titulo={g.titulo} items={g.items} entra={entra} />)}
      </div>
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
            <p className={cn(CIFRA, 'text-[32px] leading-tight', tot.balanceNeto < 0 && 'text-[#C0392B]')}>{qN(tot.balanceNeto)}</p>
            <p className="text-[13.5px] text-[#5A6B85] tabular-nums">Balance de lo marcado · entra <b className="text-[#1F8A4C]">{q(tot.ingresos)}</b> · sale <b className="text-[#C0392B]">{q(tot.egresos)}</b></p>
          </div>

          <Lado titulo="Entradas" grupos={entradas} entra />
          <Lado titulo="Salidas" grupos={salidas} entra={false} />

          <section className="mt-6">
            <h2 className="text-[17px] font-bold mb-2">Liquidar</h2>
            {/* Campos de formulario en píldora: etiqueta arriba de cada uno. */}
            <div className="space-y-3">
              <FilaMonto pildora etiqueta="Monto a liquidar" valor={typeof s.balanceALiquidar === 'number' ? Math.round(s.balanceALiquidar * 100) / 100 : s.balanceALiquidar} onCambio={s.setBalanceALiquidar} />
              <label className="block">
                <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">Nota</span>
                <input value={s.observaciones} onChange={(e) => s.setObservaciones(e.target.value)} placeholder="Opcional" className={CAMPO} />
              </label>
            </div>
            {s.cuentas.length > 1 && (
              <div className="mt-3 rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
                {(['origen', 'destino'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setCuenta(k)} className="w-full flex items-center gap-3 px-4 min-h-[50px] text-[15px] text-left active:bg-[#E9EEF5]">
                  <span className="flex-1 font-semibold">{k === 'origen' ? 'Sale de' : 'Va a'}</span>
                  <span className="text-[#5A6B85] truncate">{nombreCuenta(k === 'origen' ? s.cuentaOrigenId : s.cuentaDestinoId)}</span>
                  <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
                </button>
                ))}
              </div>
            )}
          </section>

          <button type="button" disabled={!marcados || s.isProcessing} onClick={() => s.setIsConfirmOpen(true)}
            className="mt-4 w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold disabled:opacity-40">
            {marcados ? `Procesar ${marcados} ${marcados === 1 ? 'registro' : 'registros'}` : 'Marca lo que entra en el cuadre'}
          </button>
        </>
      )}

      <HojaHistorialSemanal open={historial} onOpenChange={setHistorial} />
      {(() => {
        const ent = entradas.flatMap((g) => g.items).find((i) => i.key === detalle);
        const it = ent || salidas.flatMap((g) => g.items).find((i) => i.key === detalle);
        return <HojaDetalleRegistro r={it ? { ...it, entra: !!ent } : null} onCerrar={() => setDetalle(null)} firestore={s.firestore} sucursalId={s.sucursalId || ''}
          onMarcar={() => it && s.handleSelect(it.id, !it.marcado, it.tipo)} />;
      })()}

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
