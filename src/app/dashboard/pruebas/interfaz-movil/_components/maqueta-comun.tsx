'use client';

import React from 'react';
import { Banknote, Coins, CreditCard, Dices, Signal, Wifi, BatteryFull, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';

// Datos de demostración: las maquetas no leen Firestore.
export const MESAS_DEMO = [
  { nombre: 'Mesa 1', estado: 'Ocupada', tiempo: '00:42', total: 18 },
  { nombre: 'Mesa 2', estado: 'Libre', tiempo: '', total: 0 },
  { nombre: 'Mesa 3', estado: 'Ocupada', tiempo: '01:15', total: 30 },
  { nombre: 'Mesa 4', estado: 'Pausada', tiempo: '00:20', total: 8 },
  { nombre: 'Mesa 5', estado: 'Libre', tiempo: '', total: 0 },
  { nombre: 'Mesa 6', estado: 'Ocupada', tiempo: '00:05', total: 2 },
];
export const MESAS_OCUPADAS = MESAS_DEMO.filter((m) => m.estado !== 'Libre').length;

const ESTADO_COLOR: Record<string, string> = {
  Ocupada: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  Pausada: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  Libre: 'text-slate-400 bg-[#252526] border-[#2e2e2e]',
};

/** Marco de teléfono (proporción del Galaxy Z Fold8 Ultra cerrado) con barra de estado. */
export function MarcoTelefono({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[380px] h-[760px] rounded-[40px] border-[10px] border-[#252526] bg-[#121212] shadow-2xl overflow-hidden flex flex-col relative">
      <div className="h-7 shrink-0 flex items-center justify-between px-5 text-[0.625rem] font-semibold text-slate-300">
        <span>9:41</span>
        <span className="h-2.5 w-2.5 rounded-full bg-[#2e2e2e]" />
        <span className="flex items-center gap-1">
          <Signal className="h-3 w-3" /> <Wifi className="h-3 w-3" /> <BatteryFull className="h-3.5 w-3.5" />
        </span>
      </div>
      {children}
    </div>
  );
}

/** Chips de caja tal como los muestra hoy la cabecera. */
export function ChipsCaja({ className }: { className?: string }) {
  const chip = 'shrink-0 flex items-center gap-1.5 rounded-full bg-[#252526] border border-[#2e2e2e] px-2.5 py-1 text-[0.6875rem] font-semibold text-slate-100 tabular-nums';
  return (
    <div className={cn('flex gap-2 overflow-x-auto hide-scrollbar', className)}>
      <span className={chip}><Banknote className="h-3.5 w-3.5 text-emerald-400" /> Q1,250.00</span>
      <span className={chip}><CreditCard className="h-3.5 w-3.5 text-indigo-400" /> Q340.00</span>
      <span className={chip}><Dices className="h-3.5 w-3.5 text-amber-400" /> 820 / 1000</span>
      <span className={chip}><Coins className="h-3.5 w-3.5 text-emerald-400" /> Q180 / Q160</span>
    </div>
  );
}

/** Lista de mesas en tarjetas táctiles (contenido de ejemplo para las 3 opciones). */
export function ListaMesas({ columnas = 2 }: { columnas?: 1 | 2 }) {
  return (
    <div className={cn('grid gap-2', columnas === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
      {MESAS_DEMO.map((m) => (
        <div key={m.nombre} className="rounded-2xl bg-[#1e1e1e] border border-[#2e2e2e] p-3 active:bg-[#313131]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-100">{m.nombre}</span>
            <span className={cn('text-[0.625rem] font-semibold px-2 py-0.5 rounded-full border', ESTADO_COLOR[m.estado])}>{m.estado}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1"><Timer className="h-3.5 w-3.5" /> {m.tiempo || '—'}</span>
            <span className="font-bold text-slate-100 tabular-nums">{m.total ? `Q${m.total}` : ''}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
