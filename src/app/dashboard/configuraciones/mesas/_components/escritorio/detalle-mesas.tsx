'use client';

import { Gamepad2, Pencil, Tag, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { Nota } from '@/components/ui/nota';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { MesaConDocId, TarifaConDocId } from '@/app/dashboard/configuraciones/mesas/_types/mesas-config-types';
import { ESTADOS, IconoTipo, nombreEstacion, resumenPrecio } from './mesas-config-escritorio';

const Celda = ({ t, v, color }: { t: string; v: string; color?: string }) => (
  <div className="min-w-0 rounded-2xl bg-[#252526] px-4 py-3.5">
    <p className="text-[12px] text-slate-400">{t}</p>
    <p className={cn('mt-0.5 truncate text-[15px] font-bold text-slate-100', color)}>{v}</p>
  </div>
);
const Botones = ({ onEditar, onEliminar, t }: { onEditar: () => void; onEliminar: () => void; t: string }) => (
  <div className="mt-8 flex flex-wrap gap-2">
    <button type="button" onClick={onEditar} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Pencil className="h-4 w-4" />Editar {t}</button>
    <button type="button" onClick={onEliminar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"><Trash2 className="h-4 w-4" />Eliminar</button>
  </div>
);

/** Estación elegida: tipo, estado y lo que cobra. */
export function DetalleEstacion({ m, tarifa, onEditar, onEliminar }: { m: MesaConDocId; tarifa?: TarifaConDocId; onEditar: () => void; onEliminar: () => void }) {
  const [est, color] = ESTADOS[m.estado] ?? ESTADOS.disponible;
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <IconoTipo tipo={m.tipoDeMesa} className="h-12 w-12 shrink-0" />
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">{m.tipoDeMesa}</p>
          <h2 className="truncate text-[28px] font-bold leading-tight text-slate-50">{nombreEstacion(m)}</h2>
        </div>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Celda t="Ahora" v={est} color={color} />
        <Celda t="Tarifa" v={tarifa?.nombre || 'Sin tarifa'} color={tarifa ? undefined : 'text-amber-400'} />
        <Celda t="Cobra" v={tarifa ? resumenPrecio(tarifa) : '—'} color="text-sky-400" />
      </div>
      {!tarifa && <Nota tono="aviso" className="mt-3 text-[13.5px]">Sin tarifa no se puede cobrar su tiempo: asígnale una con Editar.</Nota>}
      {m.estado === 'ocupado' && <Nota tono="info" className="mt-3 text-[13.5px]">Tiene tiempo corriendo; los cambios de tarifa aplican al cobrarlo.</Nota>}
      <Botones t="estación" onEditar={onEditar} onEliminar={onEliminar} />
    </div>
  );
}

/** Tarifa elegida: su precio, consolas y qué estaciones la usan. */
export function DetalleTarifa({ t, usan, onEditar, onEliminar }: { t: TarifaConDocId; usan: MesaConDocId[]; onEditar: () => void; onEliminar: () => void }) {
  const porMin = t.tipoDeCalculo === 'Por minuto';
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <Tag className="h-11 w-11 shrink-0 text-amber-400" strokeWidth={1.6} />
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">{t.tipoDeMesa} · {porMin ? 'cobra por minuto' : 'cobra por tiempo fijo'}</p>
          <h2 className="truncate text-[28px] font-bold leading-tight text-slate-50">{t.nombre}</h2>
        </div>
      </div>

      {porMin ? (
        <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <Celda t="Por minuto" v={q(t.costoPorMinuto || 0)} />
          <Celda t="Media hora" v={q((t.costoPorMinuto || 0) * 30)} />
          <Celda t="Una hora" v={q((t.costoPorMinuto || 0) * 60)} color="text-sky-400" />
        </div>
      ) : (
        <div className="mt-7 overflow-hidden rounded-2xl bg-[#252526]">
          {(t.intervalos || []).map((i, n) => (
            <div key={n} className="flex items-center justify-between px-4 py-3"><span className="text-[14px] text-slate-300">{i.duracionMinutos} minutos</span><span className="text-[15px] font-bold tabular-nums text-sky-400">{q(i.precio)}</span></div>
          ))}
          {!t.intervalos?.length && <p className="px-4 py-3 text-[13.5px] text-amber-300">Esta tarifa no tiene precios todavía.</p>}
        </div>
      )}

      {t.tipoDeMesa === 'Consola' && (
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <Celda t="Controles incluidos" v={`${t.controlesBase ?? 0}`} />
          <Celda t="Control extra, por hora" v={q(t.costoControlExtra || 0)} color="text-violet-400" />
        </div>
      )}

      <p className="mb-2 mt-7 px-1 text-[14px] font-bold text-slate-200">La usan {usan.length} {usan.length === 1 ? 'estación' : 'estaciones'}</p>
      {usan.length ? (
        <div className="flex flex-wrap gap-1.5">
          {usan.map((m) => <span key={m.docId} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#252526] px-3 text-[13px] font-semibold text-slate-200">{m.tipoDeMesa === 'Consola' ? <Gamepad2 className="h-4 w-4 text-violet-400" /> : <IconoTipo tipo={m.tipoDeMesa} className="h-4 w-4" />}{nombreEstacion(m)}</span>)}
        </div>
      ) : <Nota tono="info">Ninguna estación la usa todavía. Asígnala desde Editar estación.</Nota>}
      <Botones t="tarifa" onEditar={onEditar} onEliminar={onEliminar} />
    </div>
  );
}
