'use client';

import React, { useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { ChevronRight, Search, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
export type Tono = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate' | 'violet';
export type Item = { t: string; s?: string; v?: string; badge?: string; tono?: Tono };
export type ConfigLista = {
  buscar?: string;
  filtros?: string[];
  kpis?: [string, string][];
  items: Item[];
  accion?: string;
};

/*
 * Kit visual tomado del sistema de diseño de Dist. La Fe 2.0 (paleta 60-30-10):
 * 60 % neutros fríos  · fondo #F4F7FB, tarjeta #FFFFFF, panel #EDF1F7, borde #DCE3EE, texto #14284B, secundario #5A6B85
 * 30 % azul marino    · #14284B / #1E3762 / #2B4573 (chasis: franja de indicadores, botón central, segmento activo)
 * 10 % acento         · #0B7C77 y #2DD4BF sobre azul marino; solo para lo que se toca o está seleccionado
 */

const PILL: Record<Tono, string> = {
  emerald: 'text-[#1F8A4C] bg-[#DCF2E4]',
  amber: 'text-[#B26A00] bg-[#FDF0D8]',
  rose: 'text-[#C0392B] bg-[#FBE3E0]',
  sky: 'text-[#0B7C77] bg-[#E1F3F2]',
  violet: 'text-[#1E3762] bg-[#E3E9F4]',
  slate: 'text-[#5A6B85] bg-[#EDF1F7]',
};
export const TONO_TEXTO: Record<Tono, string> = {
  emerald: 'text-[#1F8A4C]', amber: 'text-[#B26A00]', rose: 'text-[#C0392B]', sky: 'text-[#0B7C77]', violet: 'text-[#1E3762]', slate: 'text-[#14284B]',
};

/** Estado en píldora con punto. */
export function Etiqueta({ texto, tono = 'slate' }: { texto: string; tono?: Tono }) {
  return (
    <span className={cn('shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-semibold whitespace-nowrap', PILL[tono])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {texto}
    </span>
  );
}

/** Selector segmentado tipo iOS: riel gris y segmento activo en blanco. */
export function Segmentado({ opciones, valor, onChange }: { opciones: string[]; valor: string; onChange: (v: string) => void }) {
  return (
    <div className="grid p-1 rounded-full bg-[#F1F4F8]" style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}>
      {opciones.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={cn('h-9 rounded-full px-1 text-[14px] font-semibold truncate transition-all duration-200', valor === o ? 'bg-white text-[#14284B] shadow-[0_1px_3px_rgba(20,40,75,0.14)]' : 'text-[#5A6B85]')}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Buscador({ placeholder, valor, onChange, icono: Icono = Search }: {
  placeholder: string; valor?: string; onChange?: (v: string) => void; icono?: LucideIcon;
}) {
  return (
    <label className="h-11 rounded-full border border-[#DCE3EE] bg-[#EDF1F7] focus-within:bg-white focus-within:border-[#0B7C77] focus-within:shadow-[0_0_0_3px_rgba(11,124,119,0.15)] flex items-center gap-2 px-4 transition-colors">
      <Icono className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />
      <input
        value={valor}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="flex-1 min-w-0 bg-transparent text-[14px] text-[#14284B] placeholder:text-[#5A6B85] outline-none"
      />
    </label>
  );
}

/** Tarjeta con título y enlace opcional; las filas se separan con línea. */
export function Grupo({ titulo, enlace, onEnlace, children }: { titulo?: string; enlace?: string; onEnlace?: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-[16px] bg-white border border-[#DCE3EE] shadow-[0_1px_2px_rgba(20,40,75,0.06),0_4px_14px_rgba(20,40,75,0.05)] overflow-hidden">
      {titulo && (
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1">
          <h2 className="text-[15px] font-bold text-[#14284B]">{titulo}</h2>
          {enlace && <button onClick={onEnlace} className="text-[13px] font-semibold text-[#0B7C77]">{enlace}</button>}
        </div>
      )}
      <div className="divide-y divide-[#DCE3EE]">{children}</div>
    </section>
  );
}

/** Fila con miniatura (ícono verde azulado en cuadro suave), dos líneas de texto y valor a la derecha. */
export function Fila({ icono: Icono, titulo, sub, valor, valorClase, badge, tono, chevron, onClick, children }: {
  icono?: LucideIcon; titulo: React.ReactNode; sub?: string; valor?: string; valorClase?: string;
  badge?: string; tono?: Tono; chevron?: boolean; onClick?: () => void; children?: React.ReactNode;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={cn('w-full flex items-center gap-3 px-4 py-3 text-left', onClick && 'active:bg-[#EDF1F7] transition-colors')}>
      {Icono && (
        <span className="h-10 w-10 shrink-0 rounded-full bg-[#EDF1F7] flex items-center justify-center text-[#0B7C77]">
          <Icono className="h-5 w-5" strokeWidth={1.9} />
        </span>
      )}
      <div className="flex-1 min-w-0 leading-tight">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[14px] font-bold text-[#14284B] truncate">{titulo}</span>
          {badge && <Etiqueta texto={badge} tono={tono} />}
        </div>
        {sub && <p className="text-[12.5px] text-[#5A6B85] truncate mt-0.5">{sub}</p>}
      </div>
      {valor && <span className={cn('text-[14px] font-bold tabular-nums shrink-0', valorClase ?? 'text-[#14284B]')}>{valor}</span>}
      {children}
      {chevron && <ChevronRight className="h-4 w-4 text-[#A9B8D0] shrink-0" strokeWidth={2.5} />}
    </Tag>
  );
}

/** Franja de indicadores en tarjeta blanca. */
export function Kpis({ kpis }: { kpis: [string, string][] }) {
  return (
    <div className="grid rounded-[16px] bg-white border border-[#DCE3EE] divide-x divide-[#E6EBF2] py-3" style={{ gridTemplateColumns: `repeat(${kpis.length}, minmax(0, 1fr))` }}>
      {kpis.map(([k, v]) => (
        <div key={k} className="px-3.5 min-w-0">
          <p className="text-[12px] text-[#5A6B85] truncate">{k}</p>
          <p className="text-[18px] font-extrabold tracking-[-0.02em] text-[#14284B] tabular-nums truncate">{v}</p>
        </div>
      ))}
    </div>
  );
}

/** Botón ancho principal (azul marino). */
export function BotonPrincipal({ texto, onClick }: { texto: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="w-full h-[50px] rounded-full bg-[#14284B] text-[15px] font-bold text-white active:brightness-90 transition">
      {texto}
    </button>
  );
}

/** Plantilla genérica: buscador + segmentado + indicadores + lista. */
export function PlantillaLista({ config }: { config: ConfigLista }) {
  const [filtro, setFiltro] = useState(config.filtros?.[0] ?? '');
  const [texto, setTexto] = useState('');
  const items = config.items.filter((i) => `${i.t} ${i.s ?? ''}`.toLowerCase().includes(texto.toLowerCase()));

  return (
    <div className="space-y-3.5">
      {config.buscar && <Buscador placeholder={config.buscar} valor={texto} onChange={setTexto} />}
      {config.filtros && <Segmentado opciones={config.filtros} valor={filtro} onChange={setFiltro} />}
      {config.kpis && <Kpis kpis={config.kpis} />}
      {items.length > 0 ? (
        <Grupo>
          {items.map((i) => (
            <Fila key={i.t} titulo={i.t} sub={i.s} valor={i.v} badge={i.badge} tono={i.tono} chevron onClick={() => {}} valorClase={i.tono && !i.badge ? TONO_TEXTO[i.tono] : undefined} />
          ))}
        </Grupo>
      ) : (
        <Vacio titulo={`Sin resultados para «${texto}»`} className="min-h-[24dvh]" />
      )}
      {config.accion && <BotonPrincipal texto={config.accion} />}
    </div>
  );
}
