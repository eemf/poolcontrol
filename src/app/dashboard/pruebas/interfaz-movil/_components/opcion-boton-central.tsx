'use client';

import React, { useState } from 'react';
import { Home, LayoutGrid, Menu, Plus, Scale, Search, ShoppingCart, Timer, Wallet, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ChipsCaja, ListaMesas, MarcoTelefono } from './maqueta-comun';

const ACCIONES = [
  { label: 'Venta Rápida', icon: ShoppingCart, color: 'text-cyan-400' },
  { label: 'Abrir Mesa', icon: Timer, color: 'text-emerald-400' },
  { label: 'Registrar Gasto', icon: Wallet, color: 'text-rose-400' },
];

/** Opción 2: título grande tipo iOS + botón central flotante para la acción principal (vender). */
export function OpcionBotonCentral() {
  const [tab, setTab] = useState('sala');
  const [accionesAbiertas, setAccionesAbiertas] = useState(false);

  const item = (id: string, label: string, Icono: typeof Home) => (
    <button onClick={() => setTab(id)} className={cn('flex flex-col items-center gap-1 text-[0.625rem] font-semibold', tab === id ? 'text-sky-400' : 'text-slate-400')}>
      <Icono className="h-5 w-5" />
      {label}
    </button>
  );

  return (
    <MarcoTelefono>
      <header className="shrink-0 px-4 pt-2 pb-3 space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-sky-400 font-medium">Sucursal Central</p>
            <h3 className="text-2xl font-black text-slate-100 leading-tight">Sala de Juegos</h3>
          </div>
          <span className="h-9 w-9 rounded-full bg-[#252526] border border-[#2e2e2e] flex items-center justify-center text-xs font-bold text-slate-200">AD</span>
        </div>
        <div className="h-10 rounded-full bg-[#252526] border border-[#2e2e2e] flex items-center gap-2 px-3.5 text-xs text-slate-400">
          <Search className="h-4 w-4" /> Buscar mesa, producto o cliente
        </div>
        <ChipsCaja />
      </header>

      <main className="flex-1 overflow-y-auto hide-scrollbar px-4 pb-4">
        <ListaMesas columnas={1} />
      </main>

      {accionesAbiertas && (
        <div className="absolute inset-0 z-10 bg-black/50 flex flex-col justify-end" onClick={() => setAccionesAbiertas(false)}>
          <div className="rounded-t-3xl bg-[#1e1e1e] border-t border-[#2e2e2e] p-4 pb-24 space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-1 w-10 rounded-full bg-[#313131] mb-3" />
            {ACCIONES.map((a) => (
              <button key={a.label} className="w-full h-12 rounded-2xl bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] flex items-center gap-3 px-4 text-sm font-semibold text-slate-100">
                <a.icon className={cn('h-5 w-5', a.color)} /> {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <nav className="shrink-0 relative z-20 grid grid-cols-5 items-end bg-[#1e1e1e] border-t border-[#2e2e2e] pt-2 pb-3">
        {item('inicio', 'Inicio', Home)}
        {item('sala', 'Sala', LayoutGrid)}
        <div className="flex justify-center">
          <button
            onClick={() => setAccionesAbiertas((v) => !v)}
            aria-label="Acciones rápidas"
            className="-mt-8 h-14 w-14 rounded-full bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/50 border-4 border-[#121212] flex items-center justify-center"
          >
            {accionesAbiertas ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
          </button>
        </div>
        {item('caja', 'Caja', Scale)}
        {item('mas', 'Más', Menu)}
      </nav>
    </MarcoTelefono>
  );
}
