'use client';

import { format } from 'date-fns';
import { Check, Timer } from 'lucide-react';
import { duracion } from '@/app/dashboard/mesas/_components/escritorio/comun';
import { Principal } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';

/** Mensaje al terminar el tiempo definido: la mesa en grande, para leerla de lejos. */
export function TiempoCulminado({ nombre, segundos, inicio, onAceptar }: { nombre: string; segundos: number; inicio: Date; onAceptar: () => void }) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label={`Tiempo culminado en ${nombre}`}
      className="w-full max-w-[360px] rounded-[22px] border border-[#2e2e2e] bg-[#1e1e1e] p-6 text-center shadow-[0_24px_60px_-16px_rgba(0,0,0,0.6)] animate-in zoom-in-95 duration-150">
      <Timer className="mx-auto h-12 w-12 text-amber-400" strokeWidth={1.6} />
      <p className="mt-3 text-[14px] font-semibold text-amber-400">Tiempo culminado</p>
      <p className="mt-1 text-[38px] font-bold leading-none text-slate-50">{nombre}</p>
      <p className="mt-3 text-[13px] tabular-nums text-slate-400">Jugó {duracion(segundos)}, desde las {format(inicio, 'h:mm a')}</p>
      <Principal onClick={onAceptar} className="mt-6 w-full"><Check className="h-4 w-4" />Entendido</Principal>
    </div>
  );
}
