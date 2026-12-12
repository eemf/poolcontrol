'use client';

import React, { useState } from 'react';
import { ChevronDown, Home, LayoutGrid, Menu, Mic, Scale, ShoppingCart } from 'lucide-react';
import { BolaBillarIcon, CountBadge } from '@/components/comunes';
import { cn } from '@/lib/utils';
import { ChipsCaja, ListaMesas, MarcoTelefono, MESAS_OCUPADAS } from './maqueta-comun';

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'sala', label: 'Sala', icon: LayoutGrid, count: MESAS_OCUPADAS },
  { id: 'venta', label: 'Venta', icon: ShoppingCart },
  { id: 'caja', label: 'Caja', icon: Scale },
  { id: 'mas', label: 'Más', icon: Menu },
];

/** Opción 1: cabecera compacta de una línea + barra de 5 pestañas inferiores (estilo Android). */
export function OpcionPestanas() {
  const [tab, setTab] = useState('sala');
  const [cajaAbierta, setCajaAbierta] = useState(false);
  const actual = TABS.find((t) => t.id === tab)!;

  return (
    <MarcoTelefono>
      <header className="h-12 shrink-0 flex items-center gap-2.5 px-3 bg-[#1e1e1e] border-b border-[#2e2e2e]">
        <BolaBillarIcon className="h-8 w-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-none text-slate-100">{actual.label === 'Sala' ? 'Sala de Juegos' : actual.label}</p>
          <p className="text-[0.625rem] text-sky-400 mt-0.5 truncate">Sucursal Central</p>
        </div>
        <button className="h-8 w-8 rounded-full flex items-center justify-center bg-sky-600/10 border border-sky-600/30 text-sky-400"><Mic className="h-4 w-4" /></button>
        <span className="h-8 w-8 rounded-full bg-[#252526] border border-[#2e2e2e] flex items-center justify-center text-xs font-bold text-slate-200">AD</span>
      </header>

      <button
        onClick={() => setCajaAbierta((v) => !v)}
        className="shrink-0 flex items-center justify-between px-3 h-9 bg-[#1e1e1e] border-b border-[#2e2e2e] text-xs text-slate-300"
      >
        <span>Caja de hoy · <b className="text-emerald-400 tabular-nums">Q1,250.00</b></span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', cajaAbierta && 'rotate-180')} />
      </button>
      {cajaAbierta && <ChipsCaja className="shrink-0 px-3 py-2 bg-[#1e1e1e] border-b border-[#2e2e2e]" />}

      <main className="flex-1 overflow-y-auto hide-scrollbar p-3">
        <ListaMesas />
      </main>

      <nav className="shrink-0 grid grid-cols-5 bg-[#1e1e1e] border-t border-[#2e2e2e] pt-1.5 pb-3">
        {TABS.map((t) => {
          const Icono = t.icon;
          const activo = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className="flex flex-col items-center gap-1 text-[0.625rem] font-semibold">
              <span className={cn('relative h-7 w-14 rounded-full flex items-center justify-center transition-colors', activo ? 'bg-sky-600 text-white' : 'text-slate-400')}>
                <Icono className="h-4 w-4" />
                {t.count ? <CountBadge count={t.count} variant="amber" className="absolute -top-1.5 -right-0.5" /> : null}
              </span>
              <span className={activo ? 'text-sky-400' : 'text-slate-400'}>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </MarcoTelefono>
  );
}
