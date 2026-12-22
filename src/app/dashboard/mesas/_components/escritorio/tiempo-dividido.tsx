'use client';

import { useEffect, useState } from 'react';
import { addSeconds, format } from 'date-fns';
import { Dices, Gamepad2, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { Mesa, Tarifa } from '@/lib/tipos';
import { calcularCosto } from '@/lib/firebase/servicios/mesas';
import { toDate } from '@/lib/firebase/servicios/utils';
import { BLANCO, Principal, qq, Secundario } from './cobro-piezas';
import { precioTarifa } from './cuenta-panel';
import { etiqueta, Titulo } from './iniciar-piezas';

const EXTRA = [30, 60, 90, 120, 150, 180, 210, 240, 270];

/** Añadir tiempo en el estilo «Dividido»: a la izquierda el antes y el después; a la derecha cuánto se añade y si se cobra ya. */
export function TiempoDividido({ isOpen, onOpenChange, mesaParaAjuste: mesa, tiempoParaAnadir: min, setTiempoParaAnadir, pagarTiempoAnadido: ahora, setPagarTiempoAnadido, onConfirm, processingAjuste: procesando, tarifas }: {
  isOpen: boolean; onOpenChange: (o: boolean) => void; mesaParaAjuste: Mesa | null; tiempoParaAnadir: number; setTiempoParaAnadir: (n: number) => void;
  pagarTiempoAnadido: boolean; setPagarTiempoAnadido: (v: boolean) => void; onConfirm: () => void; processingAjuste: boolean; tarifas?: Tarifa[];
}) {
  const [ahoraMs, setAhoraMs] = useState(Date.now());
  useEffect(() => { if (isOpen) setAhoraMs(Date.now()); }, [isOpen]);
  if (!mesa) return null;
  const consola = mesa.tipoDeMesa === 'Consola';
  const I = consola ? Gamepad2 : Dices;
  const tarifa = tarifas?.find((t) => t.id === mesa.tarifaId);
  const costoDe = (n: number) => (tarifa ? calcularCosto(n * 60, tarifa, mesa.numControles || 0) : 0);
  const inicio = mesa.horaInicio ? toDate(mesa.horaInicio) : null;
  const total = mesa.tiempoDefinido || 0;
  const finAntes = inicio ? addSeconds(inicio, total) : null;
  const finDespues = inicio ? addSeconds(inicio, total + min * 60) : null;
  const restante = finAntes ? Math.max(0, Math.round((finAntes.getTime() - ahoraMs) / 60000)) : 0;
  const costo = costoDe(min);
  const hora = (d: Date | null) => (d ? format(d, 'h:mm a') : '—');

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !procesando && onOpenChange(o)}>
      <DialogContent className="max-w-[760px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col items-center justify-center gap-4 bg-[#252526] p-6 text-center">
            <div>
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><I className="h-[22px] w-[22px] text-sky-400" />{consola ? 'Consola' : 'Mesa'} {mesa.numeroMesa}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{tarifa?.nombre ?? 'Sin tarifa'} · {precioTarifa(tarifa)}</DialogDescription>
            </div>
            <div className="grid h-36 w-36 place-items-center rounded-full border-[6px] border-sky-500/70">
              <div className="leading-tight">
                <p className="text-[26px] font-extrabold tracking-[-0.03em] text-slate-50">+{etiqueta(min)}</p>
                <p className="text-[12px] text-slate-400">hasta {hora(finDespues)}</p>
              </div>
            </div>
            <div className="w-full text-[13px]">
              <div className="flex justify-between py-1"><span className="text-slate-500">Terminaba</span><span className="tabular-nums text-slate-300 line-through decoration-slate-600">{hora(finAntes)}</span></div>
              <div className="flex justify-between py-1"><span className="text-slate-500">Le quedan</span><span className="tabular-nums text-slate-300">{etiqueta(restante)}</span></div>
            </div>
            <div>
              <p className="text-[12.5px] text-slate-400">{ahora ? 'Se cobra ahora' : 'Se suma a la cuenta'}</p>
              <p className="text-[28px] font-extrabold tabular-nums tracking-[-0.03em] text-slate-50">{qq(costo)}</p>
            </div>
          </aside>

          <div className="flex flex-col gap-5 p-6">
            <div className="pr-8">
              <Titulo>Tiempo extra</Titulo>
              <div className="grid grid-cols-3 gap-2">
                {EXTRA.map((n) => (
                  <button key={n} type="button" onClick={() => setTiempoParaAnadir(n)} aria-pressed={min === n} style={min === n ? BLANCO : undefined}
                    className={cn('flex h-14 flex-col items-center justify-center rounded-2xl transition-colors', min === n ? 'bg-sky-600' : 'bg-[#252526] hover:bg-[#313131]')}>
                    <span className={cn('text-[14px] font-bold', min !== n && 'text-slate-100')}>+{etiqueta(n)}</span>
                    <span className={cn('text-[11.5px] tabular-nums', min !== n && 'text-slate-500')}>{qq(costoDe(n))}</span>
                  </button>
                ))}
              </div>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="leading-tight">
                <span className="block text-[14px] font-medium text-slate-200">Cobrar ahora</span>
                <span className="block text-[12.5px] text-slate-500">El cliente paga el tiempo extra en este momento.</span>
              </span>
              <Switch checked={ahora} onCheckedChange={setPagarTiempoAnadido} />
            </label>
            <div className="mt-auto flex gap-2 pt-2">
              <Secundario onClick={() => onOpenChange(false)} disabled={procesando}>Cancelar</Secundario>
              <Principal onClick={onConfirm} disabled={!min || procesando} cargando={procesando} className="flex-1">
                {!procesando && <Plus className="h-4 w-4" />}Añadir {etiqueta(min)} · {qq(costo)}
              </Principal>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

