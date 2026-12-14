'use client';

import React, { useState } from 'react';
import { HojaMovil } from '@/components/movil/hoja';
import { BotonIcono, BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, Search, SlidersHorizontal, X, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { toDate, type useMonitoreoIntegral } from '../../_hooks/use-monitoreo-integral';

export type M = ReturnType<typeof useMonitoreoIntegral>;
export { q, toDate };
export const PASO = 40;

/** Tonos del teléfono: [fondo del círculo, texto]. */
export const TONO = {
  teal: 'bg-[#E1F3F2] text-[#0B7C77]', marino: 'bg-[#E6EDF8] text-[#14284B]', verde: 'bg-[#E4F4EA] text-[#1F8A4C]',
  ambar: 'bg-[#FDF0D8] text-[#B26A00]', rojo: 'bg-[#FBE3E0] text-[#C0392B]', morado: 'bg-[#EFE8FA] text-[#6B3FA0]',
} as const;
export type Tono = keyof typeof TONO;

export const hora = (f: unknown) => format(toDate(f), 'h:mm a', { locale: es });
export const fechaLarga = (f: unknown) => {
  const s = format(toDate(f), "EEEE d 'de' LLLL · h:mm:ss a", { locale: es });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const hace = (f: unknown) => formatDistanceToNow(toDate(f), { addSuffix: true, locale: es });
export const signo = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
/** Monto que puede ser negativo, con el signo menos tipográfico. */
export const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
export const qSigno = (n: number) => (n > 0 ? `+${q(n)}` : n < 0 ? `−${q(-n)}` : q(0));

// ---- Clasificaciones (las mismas reglas de las pestañas del escritorio) ----
export const esAlquiler = (p: { itemsSaldados?: { nombreProducto?: string; idProducto?: string }[] }) =>
  !!p.itemsSaldados?.some((it) => {
    const n = (it.nombreProducto || '').toLowerCase();
    const id = (it.idProducto || '').toLowerCase();
    return n.includes('mesa #') || n.includes('consola #') || id.startsWith('mesa-') || id.startsWith('division-mesa-');
  });

export type CatMoneda = 'ventas_despachos' | 'premios' | 'maquinas' | 'otro';
export const catMoneda = (tipo: string): CatMoneda =>
  ['venta_rapida', 'venta', 'abono', 'cobro', 'despacho', 'eliminacion'].includes(tipo) ? 'ventas_despachos'
    : tipo === 'premio' ? 'premios' : ['base', 'extraccion', 'ajuste'].includes(tipo) ? 'maquinas' : 'otro';

export const esEliminado = (it: { tipoMovimiento?: string; referencia?: string }) => {
  const t = (it.tipoMovimiento || '').toLowerCase();
  const r = (it.referencia || '').toLowerCase();
  return t.includes('elimin') || t.includes('anula') || r.includes('elimin') || r.includes('anula');
};
export type CatKardex = 'ventas' | 'entradas' | 'eliminados' | 'ajustes' | 'otro';
/** Categoría del filtro del kardex (como el escritorio: un movimiento puede contar en una sola). */
export const catKardex = (it: { tipoMovimiento?: string; referencia?: string; cantidad?: number }): CatKardex => {
  if (esEliminado(it)) return 'eliminados';
  const t = (it.tipoMovimiento || '').toLowerCase();
  const c = Number(it.cantidad) || 0;
  if (t.includes('ajuste')) return 'ajustes';
  if (t.includes('venta') || c < 0) return 'ventas';
  if (c > 0 || t.includes('entrada') || t.includes('compra')) return 'entradas';
  return 'otro';
};

// ---- Piezas visuales ----
/** Lupa y botón de filtros junto a la cifra; la lupa abre el buscador. Filtros (punto si hay filtro u orden distinto al normal) que abre una hoja con «Mostrar» y «Orden». */
export function Buscador({ valor, onCambio, placeholder, asc, onOrden, filtros, filtrado }: {
  valor: string; onCambio: (v: string) => void; placeholder: string; asc: boolean; onOrden: (asc: boolean) => void; filtros: React.ReactNode; filtrado: boolean;
}) {
  const [abierta, setAbierta] = useState(false);
  const [buscando, setBuscando] = useState(!!valor);
  return (
    <>
    {buscando ? (
      <CampoLupa valor={valor} onCambio={onCambio} placeholder={placeholder} onCerrar={() => setBuscando(false)} />
    ) : (
      // Sin ocupar fila: la lupa y los filtros quedan a la derecha de la cifra grande.
      <div className="relative h-0 -mt-4 shrink-0">
        <div className="absolute right-0 bottom-3 flex gap-2">
          <BotonLupa onClick={() => setBuscando(true)} />
          <BotonIcono icono={SlidersHorizontal} etiqueta="Filtros y orden" punto={filtrado || asc} onClick={() => setAbierta(true)} />
        </div>
      </div>
    )}
    <HojaMovil open={abierta} onOpenChange={setAbierta} titulo="Filtros" accion={{ texto: 'Listo', onClick: () => setAbierta(false) }}>
      <section><h3 className="pb-2 text-[13px] font-medium text-[#5A6B85]">Mostrar</h3>{filtros}</section>
      <section>
        <h3 className="pb-1 text-[13px] font-medium text-[#5A6B85]">Orden</h3>
        {([[false, 'Recientes primero'], [true, 'Antiguos primero']] as const).map(([v, t]) => (
          <button key={t} type="button" onClick={() => onOrden(v)} className="w-full flex items-center justify-between py-3 text-[16px] border-b border-[#EEF1F6] last:border-0">
            {t}{asc === v && <Check className="h-5 w-5 text-[#0B7C77]" strokeWidth={2.6} />}
          </button>
        ))}
      </section>
    </HojaMovil>
    </>
  );
}

export function Chips<T extends string>({ opciones, valor, onCambio }: { opciones: [T, string, number][]; valor: T; onCambio: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map(([v, t, n]) => {
        const on = v === valor;
        return (
          <button key={v} type="button" onClick={() => onCambio(v)}
            className={cn('h-9 pl-3.5 pr-2 shrink-0 rounded-full text-[14px] font-semibold inline-flex items-center gap-1.5', on ? 'bg-[#14284B] text-white' : 'bg-[#F1F4F8] text-[#5A6B85]')}>
            {t}
            <span className={cn('min-w-[20px] h-5 px-1 rounded-full inline-flex items-center justify-center text-[11px] font-black tabular-nums', on ? 'bg-white text-[#14284B]' : 'bg-[#DCE3EE] text-[#14284B]')}>{n}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Circulo({ icono: I, tono, chico }: { icono: LucideIcon; tono: Tono; chico?: boolean }) {
  return <span className={cn('shrink-0 rounded-full grid place-items-center', chico ? 'h-8 w-8' : 'h-10 w-10', TONO[tono])}><I className={chico ? 'h-4 w-4' : 'h-[18px] w-[18px]'} /></span>;
}

/** Fila de un movimiento: icono, título y datos a la izquierda; cifra y saldo a la derecha. Toca para ver el detalle. */
export function FilaMov({ icono, tono, titulo, sub, cifra, cifraClase, pie, onClick, resaltada }: {
  icono: LucideIcon; tono: Tono; titulo: string; sub: string; cifra: string; cifraClase?: string; pie?: React.ReactNode; onClick: () => void; resaltada?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className={cn('w-full flex items-center gap-3 py-2.5 text-left active:bg-[#F6F8FB]', resaltada && 'bg-[#FFF5F4] -mx-5 px-5 w-[calc(100%+2.5rem)]')}>
      <Circulo icono={icono} tono={tono} />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold truncate">{titulo}</span>
        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{sub}</span>
      </span>
      <span className="text-right shrink-0 leading-tight">
        <span className={cn('block text-[15px] font-bold tabular-nums', cifraClase)}>{cifra}</span>
        {pie && <span className="block text-[12px] text-[#8A97AB] mt-0.5 tabular-nums">{pie}</span>}
      </span>
    </button>
  );
}

/** Fila de apertura del período (saldo o existencia con que empezó el turno). */
export function FilaApertura({ icono, tono, titulo, sub, cifra, pie }: { icono: LucideIcon; tono: Tono; titulo: string; sub: string; cifra: string; pie: string }) {
  return (
    <div className="my-1.5 rounded-2xl bg-[#F4F7FB] px-3 py-2.5 flex items-center gap-3">
      <Circulo icono={icono} tono={tono} chico />
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[14.5px] font-semibold truncate">{titulo}</span>
        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{sub}</span>
      </span>
      <span className="text-right shrink-0 leading-tight">
        <span className="block text-[15px] font-bold tabular-nums">{cifra}</span>
        <span className="block text-[12px] text-[#8A97AB] mt-0.5">{pie}</span>
      </span>
    </div>
  );
}

export function VerMas({ resto, onClick }: { resto: number; onClick: () => void }) {
  if (resto <= 0) return null;
  return (
    <button type="button" onClick={onClick} className="mt-3 w-full h-11 shrink-0 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
      Ver {Math.min(PASO, resto)} más
    </button>
  );
}

/** Detalle de un movimiento, mostrado como página dentro de la hoja de la lista. */
export type Detalle = { titulo: string; sub?: string; filas: [string, string, string?][]; seccion?: { titulo: string; filas: [string, string, string?][] }; nota?: string };

export function CuerpoDetalle({ d }: { d: Detalle }) {
  const Filas = ({ f }: { f: [string, string, string?][] }) => (
    <div className="divide-y divide-[#EEF1F6]">
      {f.map(([k, v, c], i) => (
        <div key={i} className="flex items-start justify-between gap-4 py-2.5 text-[15px]">
          <span className="text-[#5A6B85] shrink-0">{k}</span><b className={cn('text-right font-semibold tabular-nums', c)}>{v}</b>
        </div>
      ))}
    </div>
  );
  return (
    <>
      {d.sub && <p className="text-[14px] text-[#5A6B85]">{d.sub}</p>}
      <Filas f={d.filas} />
      {d.seccion && d.seccion.filas.length > 0 && (
        <section>
          <h3 className="text-[13px] font-semibold text-[#5A6B85]">{d.seccion.titulo}</h3>
          <Filas f={d.seccion.filas} />
        </section>
      )}
      {d.nota && <p className="rounded-2xl bg-[#F4F7FB] px-4 py-3 text-[14px] text-[#5A6B85]">{d.nota}</p>}
    </>
  );
}
