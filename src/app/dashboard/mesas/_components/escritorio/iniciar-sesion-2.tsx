'use client';

import { Check } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { q } from './comun';
import { precioTarifa } from './cuenta-panel';
import { Botones, CobrarAhora, DURACIONES, etiqueta, Extras, Fichas, IconoEstacion, Modo, Titulo, type Inicio } from './iniciar-piezas';

/** C · Panel lateral: se abre desde la derecha a toda la altura, sin tapar la sala; el resumen y el botón quedan fijos abajo. */
export function InicioLateral({ i }: { i: Inicio }) {
  return (
    <Sheet open={i.abierto} onOpenChange={i.cambiar}>
      <SheetContent side="right" className="flex w-[420px] flex-col gap-0 border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:max-w-[420px]">
        <div className="flex items-center gap-3 p-6 pr-12">
          <IconoEstacion i={i} />
          <div className="min-w-0">
            <SheetTitle className="text-[20px] font-bold leading-tight text-slate-50">{i.nombre}</SheetTitle>
            <SheetDescription className="truncate text-[13px] text-slate-400">{i.detalle}</SheetDescription>
          </div>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-6 pb-6">
          <div><Titulo>Modo de juego</Titulo><Modo i={i} /></div>
          {i.definido && <div><Titulo>Duración</Titulo><Fichas columnas={4} opciones={DURACIONES} valor={i.m.selectedInterval} onChange={i.m.setSelectedInterval} texto={etiqueta} /></div>}
          {i.definido && <CobrarAhora i={i} />}
          <Extras i={i} />
        </div>
        <div className="space-y-3 border-t border-[#2e2e2e] p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-[13.5px] text-slate-400">{i.definido ? `Termina cerca de las ${i.fin}` : 'Se cobra al finalizar'}</span>
            {i.definido && <span className="text-[22px] font-extrabold tabular-nums text-slate-50">{q(i.costo)}</span>}
          </div>
          <Botones i={i} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** D · Tarifario: cada opción es un renglón con su hora de fin y su precio; se elige como en un menú de precios. */
export function InicioTarifario({ i }: { i: Inicio }) {
  const opcion = (sel: boolean, onClick: () => void, titulo: string, sub: string, precio: string) => (
    <button key={titulo} type="button" onClick={onClick} aria-pressed={sel}
      className={cn('flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors', sel ? 'bg-sky-500/10' : 'hover:bg-[#252526]')}>
      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', sel ? 'border-sky-500 bg-sky-500' : 'border-[#3f3f46]')}>{sel && <Check className="h-3 w-3" style={{ color: '#ffffff' }} strokeWidth={3} />}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[14px] font-semibold text-slate-100">{titulo}</span>
        <span className="block text-[12.5px] text-slate-500">{sub}</span>
      </span>
      <span className="text-[14px] font-bold tabular-nums text-slate-100">{precio}</span>
    </button>
  );
  return (
    <Dialog open={i.abierto} onOpenChange={i.cambiar}>
      <DialogContent disableClose={i.enviando} className="max-w-[520px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="flex items-center gap-3 p-6 pb-3 pr-14">
          <IconoEstacion i={i} />
          <div className="min-w-0">
            <DialogTitle className="text-[20px] font-bold leading-tight text-slate-50">{i.nombre}</DialogTitle>
            <DialogDescription className="text-[13px] text-slate-400">Elige cuánto tiempo van a jugar.</DialogDescription>
          </div>
        </div>
        <div className="max-h-[46vh] overflow-y-auto px-3">
          {opcion(!i.definido, () => i.m.setModoJuego('libre'), 'Tiempo libre', 'Sin límite; se cobra lo jugado al finalizar', precioTarifa(i.tarifa))}
          <div className="mx-3 my-1 border-t border-dashed border-[#2e2e2e]" />
          {DURACIONES.map((min) => opcion(i.definido && i.m.selectedInterval === min, () => { i.m.setModoJuego('definido'); i.m.setSelectedInterval(min); },
            etiqueta(min), `Termina cerca de las ${i.finDe(min)}`, q(i.costoDe(min))))}
        </div>
        <div className="space-y-4 border-t border-[#2e2e2e] p-6">
          {i.definido && <CobrarAhora i={i} />}
          <Extras i={i} />
          <Botones i={i} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
