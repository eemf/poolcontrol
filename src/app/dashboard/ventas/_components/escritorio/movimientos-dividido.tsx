'use client';

import { useMemo, useState } from 'react';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, History, Search, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Ilustracion, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { MovimientoRecientePOS } from '../../_types/movimiento-pos';
import { TIPOS } from './ultima-operacion';

type Filtro = 'todos' | 'ventas' | 'cobros';
const VENTAS = ['venta_rapida', 'venta_creada', 'productos_agregados', 'consumo_interno'];
const COBROS = ['pago', 'abono', 'venta_rapida'];
const idValido = (id: unknown) => { const s = String(id ?? '').trim(); return s && !['undefined', 'null', '0'].includes(s.toLowerCase()) ? s : ''; };

/** Un movimiento: icono por tipo, qué y a quién, productos o detalle, hora · método · usuario, y monto con hace cuánto. */
function Fila({ m }: { m: MovimientoRecientePOS }) {
  const t = TIPOS[m.tipo] || { I: Clock, c: 'text-slate-400', t: 'Operación' };
  const f = new Date(m.fecha);
  const num = idValido(m.idVenta);
  const meta = [format(f, 'h:mm a'), m.metodoPago, m.usuarioNombre].filter(Boolean).join(' · ');
  return (
    <li className="flex items-start gap-3 rounded-2xl px-3 py-2.5 hover:bg-[#252526]">
      <t.I className={cn('mt-0.5 h-5 w-5 shrink-0', t.c)} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-slate-100">
          <span className="truncate">{t.t}{m.clienteNombre ? ` · ${m.clienteNombre}` : ''}</span>
          {num && <span className="shrink-0 text-[12px] font-medium tabular-nums text-slate-500">#{num}</span>}
          {m.promocionNombre && <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-400">{m.promocionNombre}</span>}
        </p>
        <p className="line-clamp-2 text-[12.5px] leading-snug text-slate-400">
          {m.items?.length
            ? m.items.map((it, i) => <span key={i} className="mr-2.5 inline-block">{it.cantidad > 0 && <b className="font-semibold tabular-nums text-slate-200">{it.cantidad}× </b>}{it.nombre}{it.subtotal !== undefined && m.items!.length > 1 && <span className="tabular-nums text-slate-500"> {qq(it.subtotal)}</span>}</span>)
            : m.descripcion}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] text-slate-500">{meta}</p>
      </div>
      <div className="shrink-0 text-right leading-tight">
        {m.montoTotal !== undefined && <p className="text-[14.5px] font-bold tabular-nums text-slate-50">{qq(m.montoTotal)}</p>}
        <p className="text-[11.5px] text-sky-400">Hace {formatDistanceToNowStrict(f, { locale: es })}</p>
      </div>
    </li>
  );
}

/** Movimientos del turno: filtros y totales a la izquierda; buscador y lista a la derecha. */
export function MovimientosDividido({ open, onOpenChange, movimientos }: { open: boolean; onOpenChange: (o: boolean) => void; movimientos: MovimientoRecientePOS[] }) {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [q, setQ] = useState('');
  const de = (f: Filtro) => (f === 'todos' ? movimientos : movimientos.filter((m) => (f === 'ventas' ? VENTAS : COBROS).includes(m.tipo)));
  const lista = useMemo(() => {
    const b = q.trim().toLowerCase();
    return de(filtro).filter((m) => !b || [m.titulo, m.descripcion, m.clienteNombre, String(m.idVenta ?? ''), ...(m.items || []).map((i) => i.nombre)].some((x) => x?.toLowerCase().includes(b)));
  }, [movimientos, filtro, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const cobros = de('cobros');
  const cobrado = cobros.reduce((a, m) => a + (m.montoTotal || 0), 0);
  const filtros: { id: Filtro; t: string }[] = [{ id: 'todos', t: 'Todos' }, { id: 'ventas', t: 'Ventas' }, { id: 'cobros', t: 'Cobros' }];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[860px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[250px_minmax(0,1fr)]">
          <aside className="flex h-[540px] flex-col gap-4 bg-[#252526] p-6">
            <div className="flex items-center gap-3">
              <History className="h-6 w-6 shrink-0 text-sky-400" />
              <div className="min-w-0">
                <DialogTitle className="text-[17px] font-bold text-slate-50">Movimientos</DialogTitle>
                <DialogDescription className="text-[12.5px] text-slate-400">Últimas operaciones</DialogDescription>
              </div>
            </div>
            <div className="mt-2">
              <p className="text-[13px] text-slate-400">Cobros en esta lista</p>
              <p className="text-[32px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">{qq(cobrado)}</p>
              <p className="text-[12.5px] text-slate-500">{cobros.length} {cobros.length === 1 ? 'cobro' : 'cobros'} y ventas rápidas</p>
            </div>
            <nav aria-label="Filtrar movimientos" className="space-y-1">
              {filtros.map((x) => {
                const on = filtro === x.id;
                return (
                  <button key={x.id} type="button" onClick={() => setFiltro(x.id)} aria-pressed={on}
                    className={cn('flex h-10 w-full items-center justify-between rounded-full px-4 text-[13.5px] font-semibold transition-colors', on ? 'bg-sky-600' : 'text-slate-300 hover:bg-[#313131]')} style={on ? { color: '#ffffff' } : undefined}>
                    {x.t}<span className={cn('min-w-[22px] h-5 rounded-full px-1.5 text-[11px] font-black inline-flex items-center justify-center', on ? 'bg-white text-slate-950' : 'bg-[#1e1e1e] text-slate-300')}>{de(x.id).length}</span>
                  </button>
                );
              })}
            </nav>
            <p className="mt-auto text-[12px] leading-snug text-slate-500">Se actualiza solo con cada venta, cobro o producto agregado.</p>
          </aside>

          <div className="flex h-[540px] min-w-0 flex-col p-6 pt-5">
            <label className="relative mr-8 block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, venta o producto…"
                className="h-10 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-10 text-[13.5px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
              {q && <button type="button" onClick={() => setQ('')} aria-label="Limpiar búsqueda" className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-[#313131]"><X className="h-4 w-4" /></button>}
            </label>
            {lista.length === 0 ? (
              <Ilustracion icono={<Clock className="h-8 w-8" />} titulo={q ? 'Sin resultados' : 'Sin movimientos todavía'}
                texto={q ? `Nada coincide con «${q}». Prueba con otro nombre o número de venta.` : 'Las ventas, cobros y productos agregados del turno aparecerán aquí.'} />
            ) : (
              <ul className="-mx-2 mt-3 min-h-0 flex-1 overflow-y-auto">{lista.map((m) => <Fila key={m.id} m={m} />)}</ul>
            )}
            <div className="mt-3 flex items-center justify-between">
              <p className="text-[12.5px] text-slate-500">{lista.length} de {movimientos.length} operaciones</p>
              <Secundario onClick={() => onOpenChange(false)}>Cerrar</Secundario>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
