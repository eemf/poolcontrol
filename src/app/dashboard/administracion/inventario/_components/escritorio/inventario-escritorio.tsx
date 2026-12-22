'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Boxes, ClipboardCheck, History, Loader2, PackageX, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PermissionGuard } from '@/components/permission-guard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { useInventario } from '@/app/dashboard/administracion/inventario/_hooks/use-inventario';
import { esBajo, FilaConteo, FilaProducto } from './filas-producto';
import { ConfirmarRevision } from './confirmar-revision';

const PASO = 40;
const ORDENES = [['nombre-asc', 'Nombre (A–Z)'], ['nombre-desc', 'Nombre (Z–A)'], ['stock-asc', 'Menos existencia'], ['stock-desc', 'Más existencia']] as const;
const boton = 'inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold';
const Linea = ({ t, v, color }: { t: string; v: number | string; color?: string }) => (
  <li className="flex items-center justify-between py-2.5 text-[14px]"><span className="text-slate-400">{t}</span><span className={cn('font-bold tabular-nums text-slate-100', color)}>{v}</span></li>
);

/** Inventario de escritorio, dividido: a la izquierda el resumen (o el avance de la revisión), a la derecha los productos. */
export function InventarioEscritorio({ inv, historial }: { inv: ReturnType<typeof useInventario>; historial: string }) {
  const [soloBajo, setSoloBajo] = useState(false);
  const [ver, setVer] = useState(PASO);
  const rev = inv.isRevisionMode;
  useEffect(() => setVer(PASO), [inv.filtro, inv.ubicacionFiltro, inv.orden, soloBajo, rev]);

  const todos = inv.productosAjuste;
  const lista = useMemo(() => (soloBajo && !rev ? inv.productosFiltrados.filter(esBajo) : inv.productosFiltrados), [inv.productosFiltrados, soloBajo, rev]);
  const porUbicacion = (u: string) => todos.filter((p) => (u === 'sin_ubicacion' ? !p.ubicacion?.trim() : (p.ubicacion || '').toLowerCase() === u.toLowerCase())).length;
  const ubicaciones: [string, string, number][] = [['todas', 'Todas', todos.length], ...inv.ubicacionesDisponibles.map((u) => [u, u, porUbicacion(u)] as [string, string, number]), ['sin_ubicacion', 'Sin ubicación', porUbicacion('sin_ubicacion')]];
  const bajos = todos.filter(esBajo).length, agotados = todos.filter((p) => (p.existencia || 0) <= 0).length;
  const contados = todos.filter((p) => p.existenciaFisica !== '').length;

  return (
    <div className="flex flex-col gap-5 pb-10 font-body">
      <EncabezadoAcento titulo={rev ? 'Revisión de inventario' : 'Inventario'} icono={rev ? ClipboardCheck : Boxes}
        descripcion={rev ? 'Escribe lo que cuentas en cada producto; lo que no cuentes se queda igual.' : 'Existencias, mínimos y ubicaciones de cada producto.'}
        accesos={
          <>
            <Link href={historial} className={cn(boton, 'bg-[#1e1e1e] text-slate-200 hover:bg-[#313131]')}><History className="h-4 w-4 text-sky-400" />Historial</Link>
            {rev ? (
              <button type="button" onClick={inv.salirModoRevision} className={cn(boton, 'bg-[#1e1e1e] text-slate-200 hover:bg-[#313131]')}><X className="h-4 w-4 text-rose-400" />Salir de la revisión</button>
            ) : (
              <PermissionGuard permission="inventario.revisar">
                <button type="button" onClick={inv.iniciarModoRevision} style={BLANCO} className={cn(boton, 'bg-sky-600 hover:bg-sky-500')}><ClipboardCheck className="h-4 w-4" />Hacer revisión</button>
              </PermissionGuard>
            )}
          </>
        } />

      {inv.error ? (
        <p className="rounded-[22px] bg-[#1e1e1e] p-6 text-center text-[14px] text-rose-400">No se pudo cargar el inventario: {inv.error.message}</p>
      ) : (
        <section className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:grid-cols-[320px_1fr]">
          <aside className="bg-[#252526] p-6">
            <div className="flex flex-col gap-5">
              {rev ? (
                <>
                  <div>
                    <p className="text-[13px] text-slate-400">Contados</p>
                    <p className="text-[44px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-sky-400">{contados}<span className="text-[22px] text-slate-300"> de {todos.length}</span></p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#1e1e1e]"><div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${todos.length ? (contados / todos.length) * 100 : 0}%` }} /></div>
                  </div>
                  <ul className="divide-y divide-[#2e2e2e] border-y border-[#2e2e2e]">
                    <Linea t="Con diferencia" v={inv.totalModificados} color={inv.totalModificados ? 'text-amber-400' : 'text-emerald-400'} />
                    <Linea t="Sin contar" v={todos.length - contados} />
                  </ul>
                  <label className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium text-slate-400">Observaciones</span>
                    <textarea value={inv.observaciones} onChange={(e) => inv.setObservaciones(e.target.value)} rows={3} placeholder="Ej: conteo de fin de mes"
                      className="resize-none rounded-2xl border border-[#2e2e2e] bg-[#1e1e1e] px-4 py-3 text-[14px] text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none" />
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-slate-300">
                    <input type="checkbox" checked={inv.confirmadoCheck} onChange={(e) => inv.setConfirmadoCheck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-sky-500" />
                    Revisé el conteo y quiero ajustar el stock.
                  </label>
                  <button type="button" onClick={() => inv.setAlertaGuardado(true)} disabled={!inv.confirmadoCheck || inv.procesando} style={BLANCO}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sky-600 text-[14px] font-semibold hover:bg-sky-500 disabled:opacity-60">
                    {inv.procesando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}Guardar revisión
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-[13px] text-slate-400">Productos en inventario</p>
                    <p className="text-[44px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-sky-400">{todos.length}</p>
                    <p className="mt-1.5 text-[13px] text-slate-500">{todos.reduce((s, p) => s + (p.existencia || 0), 0)} unidades en existencia</p>
                  </div>
                  <ul className="divide-y divide-[#2e2e2e] border-y border-[#2e2e2e]">
                    <Linea t="Con stock bajo" v={bajos} color={bajos ? 'text-amber-400' : undefined} />
                    <Linea t="Agotados" v={agotados} color={agotados ? 'text-rose-400' : undefined} />
                    <Linea t="Ubicaciones" v={inv.ubicacionesDisponibles.length} />
                  </ul>
                  {bajos > 0 && (
                    <button type="button" onClick={() => setSoloBajo(!soloBajo)}
                      className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold', soloBajo ? 'bg-amber-400 text-slate-950' : 'bg-[#1e1e1e] text-amber-300 hover:bg-[#313131]')}>
                      <AlertTriangle className="h-4 w-4" />{soloBajo ? 'Ver todos los productos' : 'Ver solo stock bajo'}
                    </button>
                  )}
                </>
              )}
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-4 p-6">
            <div className="flex items-center gap-2">
              <label className="relative block flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={inv.filtro} onChange={(e) => inv.setFiltro(e.target.value)} placeholder="Buscar producto" onKeyDown={(e) => e.key === 'Escape' && inv.setFiltro('')}
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
              </label>
              <Select value={inv.orden} onValueChange={inv.setOrden}>
                <SelectTrigger aria-label="Ordenar" className="h-11 w-[190px] rounded-full border-[#2e2e2e] bg-[#252526] px-4 text-[14px] text-slate-100"><SelectValue /></SelectTrigger>
                <SelectContent className="font-body">{ORDENES.map(([v, t]) => <SelectItem key={v} value={v} className="text-[14px]">{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ubicaciones.filter(([v, , n]) => v === 'todas' || n > 0).map(([v, t, n]) => {
                const on = inv.ubicacionFiltro === v;
                return (
                  <button key={v} type="button" onClick={() => inv.setUbicacionFiltro(v)} style={on ? BLANCO : undefined}
                    className={cn('inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>
                    {t}<span className={cn('tabular-nums', on ? 'text-sky-100' : 'text-slate-500')}>{n}</span>
                  </button>
                );
              })}
            </div>

            {inv.isLoading ? (
              <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-sky-400" /></div>
            ) : lista.length === 0 ? (
              <div className="flex h-72"><Ilustracion icono={<PackageX className="h-9 w-9" />} tono="sky" titulo="No hay productos aquí" texto="Prueba con otra búsqueda o ubicación." /></div>
            ) : (
              <ul className="-mx-3 divide-y divide-[#2e2e2e]">
                {lista.slice(0, ver).map((p, i) => rev
                  ? <FilaConteo key={p.id} p={p} i={i} onCambio={inv.handleExistenciaFisicaChange} onTecla={inv.handleKeyDown} />
                  : <FilaProducto key={p.id} p={p} />)}
              </ul>
            )}
            {lista.length > ver && (
              <button type="button" onClick={() => setVer(ver + PASO)} className="mx-auto flex h-10 items-center rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
                Ver más <span className="ml-1.5 text-slate-500">({lista.length - ver})</span>
              </button>
            )}
          </div>
        </section>
      )}
      <ConfirmarRevision inv={inv} />
    </div>
  );
}
