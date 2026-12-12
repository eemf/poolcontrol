'use client';

import React, { useState } from 'react';
import {
  Boxes, Dices, Grid3x3, Home, LayoutGrid, Scale, Search, ShoppingCart, Truck, DollarSign,
  BarChart3, Wrench, Settings, ChevronRight, Contact, Package,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MarcoTelefono, MESAS_OCUPADAS } from './maqueta-comun';

const MODULOS = [
  { label: 'Sala de Juegos', icon: LayoutGrid, color: 'text-emerald-400' },
  { label: 'Punto de Venta', icon: ShoppingCart, color: 'text-cyan-400' },
  { label: 'Tragamonedas', icon: Dices, color: 'text-amber-400' },
  { label: 'Cierre de Caja', icon: Scale, color: 'text-teal-400' },
  { label: 'Inventario', icon: Boxes, color: 'text-indigo-400' },
  { label: 'Compras', icon: Truck, color: 'text-sky-400' },
  { label: 'Gastos', icon: DollarSign, color: 'text-rose-400' },
  { label: 'Clientes', icon: Contact, color: 'text-sky-400' },
  { label: 'Productos', icon: Package, color: 'text-emerald-400' },
];

const GRUPOS = [
  { label: 'Reportes', icon: BarChart3, color: 'text-sky-400', n: 4 },
  { label: 'Administración', icon: Scale, color: 'text-teal-400', n: 6 },
  { label: 'Mantenimiento', icon: Wrench, color: 'text-amber-400', n: 6 },
  { label: 'Configuraciones', icon: Settings, color: 'text-slate-300', n: 6 },
];

/** Opción 3: pantalla de inicio con mosaicos de módulos + dock flotante y menú en hoja inferior. */
export function OpcionMosaicos() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const boton = 'h-11 w-11 rounded-full flex items-center justify-center';

  return (
    <MarcoTelefono>
      <main className="flex-1 overflow-y-auto hide-scrollbar px-4 pt-2 pb-24 space-y-4">
        <div>
          <p className="text-xs text-slate-400">Buenas noches</p>
          <h3 className="text-xl font-black text-slate-100">Sucursal Central</h3>
        </div>

        <div className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] p-4">
          <p className="text-xs text-slate-400">Efectivo en caja</p>
          <p className="text-3xl font-black text-slate-100 tabular-nums">Q1,250.00</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[['Tarjeta', 'Q340'], ['Monedas', '820'], ['Mesas', `${MESAS_OCUPADAS} activas`]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-[#252526] border border-[#2e2e2e] py-2">
                <p className="text-[0.625rem] text-slate-400">{k}</p>
                <p className="text-xs font-bold text-slate-100">{v}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {MODULOS.map((m) => (
            <button key={m.label} className="aspect-square rounded-2xl bg-[#1e1e1e] border border-[#2e2e2e] active:bg-[#313131] flex flex-col items-center justify-center gap-2 p-2">
              <span className="h-11 w-11 rounded-full bg-[#252526] border border-[#2e2e2e] flex items-center justify-center">
                <m.icon className={cn('h-5 w-5', m.color)} />
              </span>
              <span className="text-[0.6875rem] font-semibold text-slate-200 text-center leading-tight">{m.label}</span>
            </button>
          ))}
        </div>
      </main>

      {menuAbierto && (
        <div className="absolute inset-0 z-10 bg-black/50 flex flex-col justify-end" onClick={() => setMenuAbierto(false)}>
          <div className="rounded-t-3xl bg-[#1e1e1e] border-t border-[#2e2e2e] p-4 pb-24 space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-1 w-10 rounded-full bg-[#313131] mb-3" />
            {GRUPOS.map((g) => (
              <button key={g.label} className="w-full h-12 rounded-2xl bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] flex items-center gap-3 px-4 text-sm font-semibold text-slate-100">
                <g.icon className={cn('h-5 w-5', g.color)} />
                <span className="flex-1 text-left">{g.label}</span>
                <span className="text-xs text-slate-400">{g.n}</span>
                <ChevronRight className="h-4 w-4 text-slate-500" />
              </button>
            ))}
          </div>
        </div>
      )}

      <nav className="absolute z-20 bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 p-1.5 rounded-full bg-[#252526]/95 border border-[#2e2e2e] shadow-2xl backdrop-blur">
        <button className={cn(boton, 'bg-sky-600 text-white')} aria-label="Inicio"><Home className="h-5 w-5" /></button>
        <button className={cn(boton, 'text-slate-300 hover:bg-[#313131]')} aria-label="Buscar"><Search className="h-5 w-5" /></button>
        <button className={cn(boton, 'text-slate-300 hover:bg-[#313131]')} aria-label="Punto de Venta"><ShoppingCart className="h-5 w-5" /></button>
        <button
          onClick={() => setMenuAbierto((v) => !v)}
          className={cn(boton, menuAbierto ? 'bg-[#313131] text-sky-400' : 'text-slate-300 hover:bg-[#313131]')}
          aria-label="Todos los módulos"
        >
          <Grid3x3 className="h-5 w-5" />
        </button>
      </nav>
    </MarcoTelefono>
  );
}
