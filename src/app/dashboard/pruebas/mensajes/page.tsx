'use client';

import type { ReactNode } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { tipoAviso } from '@/components/ui/aviso-tipo';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { PruebaTiempoCulminado } from './_components/tiempo-culminado';

type Ej = { t: string; d: string; v?: 'destructive' };
/** Mensajes reales de la aplicación: el tipo y el icono salen de su título, igual que en el sistema. */
const EJEMPLOS: Ej[] = [
  { t: 'Productos agregados a la cuenta', d: 'Venta #244 de Victor Hugo.' },
  { t: 'Cliente cambiado', d: 'La cuenta #244 ahora está a nombre de Victor Hugo.' },
  { t: 'Stock insuficiente', d: 'Solo quedan 2 unidades de Coca Cola.' },
  { t: 'No se pudo guardar la venta', d: 'Sin conexión con el servidor. Intenta de nuevo.', v: 'destructive' },
  { t: 'Modo edición', d: 'Editando cuenta de EDIL.' },
];
const COLOR = { success: 'text-emerald-400', destructive: 'text-rose-400', warning: 'text-amber-400', default: 'text-sky-400', info: 'text-sky-400' } as const;
const BARRA = { success: 'bg-emerald-400', destructive: 'bg-rose-400', warning: 'bg-amber-400', default: 'bg-sky-400', info: 'bg-sky-400' } as const;
const datos = (e: Ej) => { const { variante, Icono } = tipoAviso(e.t, e.v); return { variante, Icono }; };
const Cerrar = () => <X className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />;

/** Actual: tarjeta teñida del color del aviso, icono grande. */
function Actual({ e }: { e: Ej }) {
  const { variante: v, Icono } = datos(e);
  const tinte = { success: 'border-emerald-500/50 bg-emerald-500/10', destructive: 'border-red-500/50 bg-red-500/10', warning: 'border-amber-500/50 bg-amber-500/10', default: 'border-sky-500/50 bg-sky-500/10', info: 'border-sky-500/50 bg-sky-500/10' }[v];
  return (
    <div className={cn('flex items-center gap-4 rounded-xl border p-6 pr-8 text-slate-50', tinte)}>
      <Icono className={cn('h-8 w-8 shrink-0', COLOR[v])} strokeWidth={1.8} />
      <div className="grid gap-1"><p className="text-sm font-bold leading-tight">{e.t}</p><p className="text-xs opacity-90">{e.d}</p></div>
    </div>
  );
}

/** A · Superficie: la tarjeta gris de la aplicación; solo el icono lleva el color. */
function Superficie({ e }: { e: Ej }) {
  const { variante: v, Icono } = datos(e);
  return (
    <div className="overflow-hidden rounded-[20px] bg-[#252526] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)] border border-[#2e2e2e]">
      <div className="flex items-center gap-3.5 p-4">
        <Icono className={cn('h-7 w-7 shrink-0', COLOR[v])} strokeWidth={1.8} />
        <div className="min-w-0 flex-1 leading-snug"><p className="text-[14px] font-bold text-slate-50">{e.t}</p><p className="mt-0.5 text-[13px] text-slate-400">{e.d}</p></div>
        <Cerrar />
      </div>
      <div className="h-[3px] bg-[#1e1e1e]"><div className={cn('h-full w-3/5 rounded-r-full', BARRA[v])} /></div>
    </div>
  );
}

/** B · Con tiempo: como A, con una línea de color abajo que se acorta mientras el mensaje sigue en pantalla. */
function ConTiempo({ e }: { e: Ej }) {
  const { variante: v, Icono } = datos(e);
  return (
    <div className="overflow-hidden rounded-[20px] bg-[#252526] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)] border border-[#2e2e2e]">
      <div className="flex items-start gap-3 p-4">
        <Icono className={cn('mt-0.5 h-5 w-5 shrink-0', COLOR[v])} strokeWidth={1.9} />
        <div className="min-w-0 flex-1 leading-snug"><p className="text-[14px] font-bold text-slate-50">{e.t}</p><p className="mt-0.5 text-[13px] text-slate-400">{e.d}</p></div>
        <Cerrar />
      </div>
      <div className="h-[3px] bg-[#1e1e1e]"><div className={cn('h-full w-3/5 rounded-r-full', BARRA[v])} /></div>
    </div>
  );
}

/** C · Píldora: una sola línea compacta; el título en blanco y el detalle en gris a su lado. */
function Pildora({ e }: { e: Ej }) {
  const { variante: v, Icono } = datos(e);
  return (
    <div className="flex h-12 w-fit max-w-full items-center gap-2.5 rounded-full bg-[#252526] pl-4 pr-4 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)] border border-[#2e2e2e]">
      <Icono className={cn('h-[18px] w-[18px] shrink-0', COLOR[v])} strokeWidth={2} />
      <p className="min-w-0 truncate text-[13.5px]"><b className="font-bold text-slate-50">{e.t}</b><span className="text-slate-400"> · {e.d}</span></p>
    </div>
  );
}

function Grupo({ titulo, nota, children }: { titulo: string; nota: string; children: (e: Ej) => ReactNode }) {
  return (
    <section className="rounded-[22px] bg-[#1e1e1e] p-5">
      <p className="text-[15px] font-bold text-slate-100">{titulo}</p>
      <p className="mb-4 text-[13px] text-slate-400">{nota}</p>
      <div className="grid max-w-[420px] gap-3">{EJEMPLOS.map((e) => <div key={e.t}>{children(e)}</div>)}</div>
    </section>
  );
}

/** Pruebas: el mensaje de sistema actual y tres variantes con el estilo nuevo, en el ancho real (420px). */
export default function PruebaMensajes() {
  return (
    <div className="flex flex-col gap-6 font-body">
      <EncabezadoAcento titulo="Mensajes de sistema" icono={MessageSquare} descripcion="Los avisos que aparecen abajo a la izquierda al guardar, cobrar o cuando algo falla." />
      <PruebaTiempoCulminado />
      <div className="grid gap-4 xl:grid-cols-2">
        <Grupo titulo="Actual" nota="Tarjeta teñida del color del aviso, con borde de color e icono grande.">{(e) => <Actual e={e} />}</Grupo>
        <Grupo titulo="Variante A · Superficie" nota="Tarjeta gris como el resto de la aplicación; solo el icono lleva color, más grande y centrado. Abajo, la línea de tiempo hasta que se cierra.">{(e) => <Superficie e={e} />}</Grupo>
        <Grupo titulo="Variante B · Con tiempo" nota="Igual que A, con una línea de color abajo que muestra cuánto falta para que se cierre.">{(e) => <ConTiempo e={e} />}</Grupo>
        <Grupo titulo="Variante C · Píldora" nota="Una sola línea compacta en forma de píldora, como los botones de la aplicación.">{(e) => <Pildora e={e} />}</Grupo>
      </div>
    </div>
  );
}
