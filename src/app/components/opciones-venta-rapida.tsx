'use client';

import { Coins, CornerDownLeft, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

type Atajo = { cmd: string; etiqueta: string };

/** Panel de escritorio bajo la venta rápida: monedas y productos más usados, como en el teléfono, en oscuro. */
export function OpcionesVentaRapida({ monedas, productos, valor, onElegir }: { monedas: Atajo[]; productos: Atajo[]; valor: string; onElegir: (cmd: string) => void }) {
  const activo = (cmd: string) => valor.trim().toLowerCase() === cmd.toLowerCase();
  // onMouseDown evita que el campo pierda el foco y el panel se cierre al elegir.
  const boton = (a: Atajo, cls: string) => (
    <button key={a.cmd} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onElegir(a.cmd)} title={a.cmd}
      className={cn('rounded-full font-semibold transition-colors', cls, activo(a.cmd) ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/60' : 'bg-[#252526] text-slate-200 hover:bg-[#313131]')}>
      <span className="truncate">{a.etiqueta}</span>
    </button>
  );
  return (
    <div className="absolute -left-[30px] top-full z-50 mt-2 w-[380px] space-y-4 rounded-[20px] border border-[#2e2e2e] bg-[#1e1e1e] p-4 text-slate-100 shadow-[0_16px_48px_rgba(0,0,0,0.6)] animate-in fade-in slide-in-from-top-1 duration-150">
      {monedas.length > 0 && (
        <section className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-400"><Coins className="h-3.5 w-3.5 text-amber-400" />Monedas rápidas</h3>
          <div className="grid grid-cols-4 gap-2">{monedas.map((m) => boton(m, 'h-9 text-[13.5px] tabular-nums'))}</div>
        </section>
      )}
      {productos.length > 0 && (
        <section className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-400"><Sparkles className="h-3.5 w-3.5 text-teal-400" />Más usados</h3>
          <div className="flex flex-wrap gap-2">{productos.map((p) => boton(p, 'inline-flex h-9 max-w-full items-center px-3.5 text-[13px]'))}</div>
        </section>
      )}
      <p className="border-t border-[#2e2e2e] pt-3 text-[12px] leading-relaxed text-slate-500">
        Tocar otra vez suma. También puedes escribir <b className="font-semibold text-slate-300">2*coca</b>, <b className="font-semibold text-slate-300">3*coca*p1</b> o <b className="font-semibold text-slate-300">-20</b> y pulsar Enter
        <CornerDownLeft className="ml-1 inline h-3.5 w-3.5 align-[-2px] text-slate-400" aria-hidden />
      </p>
    </div>
  );
}
