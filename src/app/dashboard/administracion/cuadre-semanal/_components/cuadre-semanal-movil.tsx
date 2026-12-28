'use client';

import { EsqueletoResumen } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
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
import { useGruposSemanal, type Grupo, type Item, type S } from './grupos-semanal';

const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));

type Acciones = { marcar: S['handleSelect']; abrir: (key: string) => void };

// Seccion y Lado van fuera de la pantalla: definidas dentro se volvían a crear con cada toque y la página saltaba al inicio.
function Seccion({ titulo, items, entra, marcar, abrir }: { titulo: string; items: Item[]; entra: boolean } & Acciones) {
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
        <button type="button" onClick={() => items.forEach((i) => (todos ? i.marcado : !i.marcado) && marcar(i.id, !todos, i.tipo))}
          className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold text-[#0B7C77]">{todos ? 'Quitar todo' : 'Marcar todo'}</button>
      </div>
      <div className="divide-y divide-[#EEF1F6]">
        {items.map((i) => (
          <div key={i.key} className="flex items-center gap-3">
            <button type="button" onClick={() => marcar(i.id, !i.marcado, i.tipo)} aria-pressed={i.marcado} aria-label={i.marcado ? 'Quitar del cuadre' : 'Marcar para el cuadre'}
              className="-ml-1 p-1 shrink-0 active:opacity-60">
              <span className={cn('h-6 w-6 rounded-full grid place-items-center border-2', i.marcado ? 'bg-[#0B7C77] border-[#0B7C77] text-white' : 'border-[#C9D3E1]')}>
                {i.marcado && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
            </button>
            {/* Tocar el resto de la fila abre el detalle del registro. */}
            <button type="button" onClick={() => abrir(i.key)} className="flex-1 min-w-0 py-2.5 flex items-center gap-2 text-left active:bg-[#F6F8FB]">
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
}

// Entradas o salidas: título con el total marcado y, debajo, una lista por cada sección.
function Lado({ titulo, grupos, entra, ...acciones }: { titulo: string; grupos: Grupo[]; entra: boolean } & Acciones) {
  if (!grupos.length) return null;
  const total = grupos.flatMap((g) => g.items).filter((i) => i.marcado).reduce((t, i) => t + i.monto, 0);
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold">{titulo}</h2>
        <span className={cn('text-[15px] font-bold tabular-nums', entra ? 'text-[#1F8A4C]' : 'text-[#C0392B]')}>{entra ? '+' : '−'}{q(total)}</span>
      </div>
      {grupos.map((g) => <Seccion key={g.titulo} titulo={g.titulo} items={g.items} entra={entra} {...acciones} />)}
    </div>
  );
}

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

  const [entradas, salidas] = useGruposSemanal(s);
  const marcados = [...entradas, ...salidas].flatMap((g) => g.items).filter((i) => i.marcado).length;
  const tot = s.totalesCalculados;
  const nombreCuenta = (id: string) => s.cuentas.find((c: any) => c.id === id)?.nombre || 'Elegir';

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

          <Lado titulo="Entradas" grupos={entradas} entra marcar={s.handleSelect} abrir={setDetalle} />
          <Lado titulo="Salidas" grupos={salidas} entra={false} marcar={s.handleSelect} abrir={setDetalle} />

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
