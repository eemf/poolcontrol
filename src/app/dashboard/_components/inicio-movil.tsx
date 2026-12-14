'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarDays, Clock, Dices, LayoutGrid, Package, Scale, ShoppingCart, TrendingUp, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import type { Producto } from '@/lib/tipos';
import { Etiqueta, Fila, Grupo, Kpis } from '@/components/movil/kit-movil';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';

interface Props {
  metrics: {
    ocupadasBillar: number; totalBillar: number; ocupadasConsola: number; totalConsola: number;
    totalVendidoHoy: number; efInicial: number; vtasEfe: number; alqMesas: number;
    bajoStock: number; productosBajoStock: Producto[];
  };
  topTurno: { name: string; total: number };
  topSemana: { name: string; total: number };
  topMes: { name: string; total: number };
}

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Inicio en el teléfono: siempre en modo claro, con el estilo de Dist. La Fe 2.0 (fondo #F4F7FB,
 * azul marino #14284B y acento #0B7C77). El escritorio sigue usando la vista oscura de siempre.
 */
export function InicioMovil({ metrics: m, topTurno, topSemana, topMes }: Props) {
  const acceso = 'flex flex-col items-center gap-1.5 py-2.5 rounded-[14px] bg-white/15 text-[12px] font-semibold active:bg-white/25 transition-colors';
  const mosaico = 'flex flex-col items-center justify-center gap-1.5 min-h-[74px] p-2 rounded-[16px] bg-[#EDF1F7] text-[11.5px] font-semibold text-center active:bg-[#DCE3EE] transition-colors';
  const accesos: [string, string, LucideIcon][] = [
    ['/dashboard/mesas', 'Sala de Juegos', LayoutGrid],
    ['/dashboard/ventas', 'Ventas', ShoppingCart],
    ['/dashboard/gestion-tragamonedas', 'Tragamonedas', Dices],
  ];

  return (
    <div
      style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-full bg-[#F4F7FB] px-4 pt-4 pb-32 space-y-3.5 text-[#14284B] antialiased')}
    >
      <div>
        <h1 className={TITULO}>Resumen del turno</h1>
        <p className="text-[13px] text-[#5A6B85] mt-0.5">Caja, sala e inventario de esta sucursal</p>
      </div>

      {/* Tarjeta principal: azul marino con degradado al acento */}
      <div className="relative overflow-hidden p-4 rounded-[22px] text-white" style={{ background: 'linear-gradient(135deg, #14284B 0%, #1E3762 55%, #0B7C77 100%)' }}>
        <span className="absolute -right-16 -bottom-20 h-40 w-56 rounded-full bg-[#2DD4BF]/25" />
        <p className="relative text-[12px] text-[#C9D6EA]">Ventas del turno</p>
        <p className={cn('relative mt-1 text-[30px] leading-tight', CIFRA)}>{q(m.totalVendidoHoy)}</p>
        <div className="relative mt-1 mb-3.5 grid grid-cols-3 gap-2 text-[11.5px] leading-tight">
          {([['Efectivo inicial', m.efInicial], ['En efectivo', m.vtasEfe], ['Estaciones', m.alqMesas]] as const).map(([k, v]) => (
            <div key={k} className="min-w-0">
              <p className="text-[#C9D6EA] truncate">{k}</p>
              <p className="font-bold tabular-nums truncate">{q(v)}</p>
            </div>
          ))}
        </div>
        <div className="relative grid grid-cols-3 gap-2">
          <Link href="/dashboard/ventas" className={acceso}><ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.8} />Vender</Link>
          <Link href="/dashboard/mesas" className={acceso}><LayoutGrid className="h-[22px] w-[22px]" strokeWidth={1.8} />Abrir mesa</Link>
          <Link href="/dashboard/cierre-caja" className={acceso}><Scale className="h-[22px] w-[22px]" strokeWidth={1.8} />Cerrar caja</Link>
        </div>
      </div>

      <Kpis kpis={[
        ['Billar', `${m.ocupadasBillar} de ${m.totalBillar}`],
        ['Consolas', `${m.ocupadasConsola} de ${m.totalConsola}`],
        ['Poco stock', String(m.bajoStock)],
      ]} />

      <div className="grid grid-cols-3 gap-2">
        {accesos.map(([href, t, Icono]) => (
          <Link key={href} href={href} className={mosaico}><Icono className="h-[22px] w-[22px] text-[#0B7C77]" strokeWidth={1.8} />{t}</Link>
        ))}
      </div>

      {m.bajoStock > 0 && (
        <Grupo titulo="Productos con poco stock">
          {m.productosBajoStock.map((p) => (
            <Fila key={p.id} icono={Package} titulo={p.nombre} sub={`Mínimo ${p.existenciaMinima || 0}`}>
              <Etiqueta texto={p.existencia <= 0 ? 'Agotado' : `Quedan ${p.existencia}`} tono={p.existencia <= 0 ? 'rose' : 'amber'} />
            </Fila>
          ))}
        </Grupo>
      )}

      <Grupo titulo="Mejores estaciones">
        <Fila icono={TrendingUp} titulo={topTurno.name} sub="En este turno" valor={q(topTurno.total)} />
        <Fila icono={CalendarDays} titulo={topSemana.name} sub="Esta semana" valor={q(topSemana.total)} />
        <Fila icono={Clock} titulo={topMes.name} sub="Este mes" valor={q(topMes.total)} />
      </Grupo>
    </div>
  );
}
