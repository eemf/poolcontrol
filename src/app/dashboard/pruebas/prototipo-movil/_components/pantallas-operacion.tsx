'use client';

import React, { useState } from 'react';
import { AlertTriangle, Dices, Eye, Gamepad2, LayoutGrid, Pause, Play, Receipt, Scale, ShoppingBag, ShoppingCart } from 'lucide-react';
import { BolaBillarIcon } from '@/components/comunes';
import { cn } from '@/lib/utils';
import { Etiqueta, Fila, Grupo, Kpis, Segmentado } from '@/components/movil/kit-movil';
import { CIFRA } from '@/components/movil/fuentes';

type Nav = { ir: (id: string) => void };

const MESAS_EN_JUEGO = [
  { n: 'Mesa 3', s: 'Sin cliente, 01:15', v: 'Q42' },
  { n: 'Mesa 1', s: 'Carlos López, 00:42', v: 'Q38' },
  { n: 'Consola 1', s: 'Sin cliente, 00:05', v: 'Q12' },
];

/** Inicio: aviso, tarjeta de caja con accesos, indicadores, accesos y mesas en juego. */
export function PantallaInicio({ ir }: Nav) {
  const acceso = 'flex flex-col items-center gap-1.5 py-2.5 rounded-[14px] bg-white/15 backdrop-blur-sm text-[12px] font-semibold active:bg-white/25 transition-colors';
  const mosaico = 'relative flex flex-col items-center justify-center gap-1.5 min-h-[74px] p-2 rounded-[16px] bg-[#EDF1F7] text-[11.5px] font-semibold text-center active:bg-[#DCE3EE] transition-colors';

  return (
    <div className="space-y-3.5">
      <div className="flex gap-2.5 items-start p-3.5 rounded-[16px] bg-[#14284B] text-white text-[12.5px] leading-snug">
        <AlertTriangle className="h-[18px] w-[18px] shrink-0 text-[#F5B94A]" strokeWidth={1.9} />
        <span><b className="text-[#2DD4BF]">5 productos con poco stock</b> y la Mesa 4 lleva 20 minutos en pausa.</span>
      </div>

      {/* Tarjeta principal: azul marino con degradado al acento */}
      <div className="relative overflow-hidden p-4 rounded-[22px] text-white" style={{ background: 'linear-gradient(135deg, #14284B 0%, #1E3762 55%, #0B7C77 100%)' }}>
        <span className="absolute -right-16 -bottom-20 h-40 w-56 rounded-full bg-[#2DD4BF]/25" />
        <div className="relative flex justify-between text-[12px] text-[#C9D6EA]">
          <span>Efectivo en caja</span>
          <span className="font-semibold text-white">Tarjeta Q340 ›</span>
        </div>
        <div className={cn('relative flex items-center gap-2.5 mt-1.5 mb-3.5 text-[30px]', CIFRA)}>
          Q 1,250.00 <Eye className="h-5 w-5 opacity-80" strokeWidth={1.9} />
        </div>
        <div className="relative grid grid-cols-3 gap-2">
          <button onClick={() => ir('pos')} className={acceso}><ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.8} />Vender</button>
          <button onClick={() => ir('sala')} className={acceso}><Play className="h-[22px] w-[22px]" strokeWidth={1.8} />Abrir mesa</button>
          <button className={acceso}><Scale className="h-[22px] w-[22px]" strokeWidth={1.8} />Cerrar caja</button>
        </div>
      </div>

      <Kpis kpis={[['Ventas', 'Q1,590'], ['Mesas', '4 de 6'], ['Monedas', '820']]} />

      <div>
        <p className="mt-1 mb-2 text-[13px] font-bold text-[#5A6B85]">Accesos</p>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => ir('sala')} className={mosaico}><LayoutGrid className="h-[22px] w-[22px] text-[#0B7C77]" strokeWidth={1.8} />Sala de Juegos<i className="absolute top-2 right-2 h-[7px] w-[7px] rounded-full bg-[#2DD4BF]" /></button>
          <button onClick={() => ir('pos')} className={mosaico}><ShoppingCart className="h-[22px] w-[22px] text-[#0B7C77]" strokeWidth={1.8} />Ventas</button>
          <button onClick={() => ir('traga')} className={mosaico}><Dices className="h-[22px] w-[22px] text-[#0B7C77]" strokeWidth={1.8} />Tragamonedas</button>
        </div>
      </div>

      <Grupo titulo="Mesas en juego" enlace="Ver sala" onEnlace={() => ir('sala')}>
        {MESAS_EN_JUEGO.map((m) => <Fila key={m.n} icono={Receipt} titulo={m.n} sub={m.s} valor={m.v} chevron onClick={() => ir('sala')} />)}
      </Grupo>
    </div>
  );
}

type Mesa = { n: string; tipo: 'Billar' | 'Consola'; estado: 'Libre' | 'Ocupada' | 'Pausada'; tiempo: string; alquiler: number; consumo: number; cliente?: string };

const MESAS_INICIALES: Mesa[] = [
  { n: 'Mesa 1', tipo: 'Billar', estado: 'Ocupada', tiempo: '00:42', alquiler: 18, consumo: 20, cliente: 'Carlos López' },
  { n: 'Mesa 2', tipo: 'Billar', estado: 'Libre', tiempo: '', alquiler: 0, consumo: 0 },
  { n: 'Mesa 3', tipo: 'Billar', estado: 'Ocupada', tiempo: '01:15', alquiler: 30, consumo: 12 },
  { n: 'Mesa 4', tipo: 'Billar', estado: 'Pausada', tiempo: '00:20', alquiler: 8, consumo: 0 },
  { n: 'Consola 1', tipo: 'Consola', estado: 'Ocupada', tiempo: '00:05', alquiler: 2, consumo: 10 },
  { n: 'Consola 2', tipo: 'Consola', estado: 'Libre', tiempo: '', alquiler: 0, consumo: 0 },
];
const TONO_ESTADO = { Libre: 'slate', Ocupada: 'emerald', Pausada: 'amber' } as const;

/** Sala de Juegos: tarjetas de estación con tiempo, total y acciones. */
export function PantallaSala(_: Nav) {
  const [mesas, setMesas] = useState(MESAS_INICIALES);
  const [filtro, setFiltro] = useState('Todas');
  const cambiar = (n: string, cambio: Partial<Mesa>) => setMesas((ms) => ms.map((m) => (m.n === n ? { ...m, ...cambio } : m)));
  const visibles = mesas.filter((m) =>
    filtro === 'Todas' ? true : filtro === 'Ocupadas' ? m.estado !== 'Libre' : filtro === 'Billar' ? m.tipo === 'Billar' : m.tipo === 'Consola');
  const suma = (k: 'alquiler' | 'consumo') => mesas.reduce((a, m) => a + m[k], 0);

  const suave = 'h-10 flex-1 rounded-full bg-[#EDF1F7] text-[13px] font-semibold text-[#14284B] flex items-center justify-center gap-1.5 active:bg-[#DCE3EE] transition-colors';
  return (
    <div className="space-y-3.5">
      <Segmentado opciones={['Todas', 'Ocupadas', 'Billar', 'Consolas']} valor={filtro} onChange={setFiltro} />
      <Kpis kpis={[['Tiempo', `Q${suma('alquiler')}`], ['Consumo', `Q${suma('consumo')}`], ['Total', `Q${suma('alquiler') + suma('consumo')}`]]} />
      {visibles.map((m) => (
        <div key={m.n} className="rounded-[16px] bg-white border border-[#DCE3EE] p-3.5 space-y-3 shadow-[0_1px_2px_rgba(20,40,75,0.06)]">
          <div className="flex items-center gap-2.5">
            <span className="h-10 w-10 shrink-0 rounded-[10px] bg-[#EDF1F7] flex items-center justify-center">
              {m.tipo === 'Billar' ? <BolaBillarIcon className="h-6 w-6" /> : <Gamepad2 className="h-5 w-5 text-[#0B7C77]" strokeWidth={1.9} />}
            </span>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-[15px] font-bold">{m.n}</p>
              <p className="text-[12.5px] text-[#5A6B85] truncate">{m.estado === 'Libre' ? m.tipo : m.cliente ?? 'Sin cliente'}</p>
            </div>
            <Etiqueta texto={m.estado} tono={TONO_ESTADO[m.estado]} />
          </div>
          {m.estado === 'Libre' ? (
            <button onClick={() => cambiar(m.n, { estado: 'Ocupada', tiempo: '00:00' })} className="w-full h-10 rounded-full bg-[#0B7C77] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 active:brightness-90">
              <Play className="h-4 w-4" fill="currentColor" /> Iniciar tiempo
            </button>
          ) : (
            <>
              <div className="flex items-end justify-between px-0.5">
                <p className={cn('text-[30px] leading-none', CIFRA, m.estado === 'Pausada' && 'text-[#B26A00]')}>{m.tiempo}</p>
                <div className="text-right leading-tight">
                  <p className={cn('text-[20px]', CIFRA)}>Q{m.alquiler + m.consumo}</p>
                  <p className="text-[12px] text-[#5A6B85]">Q{m.alquiler} tiempo + Q{m.consumo} consumo</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button className={suave}><ShoppingBag className="h-4 w-4 text-[#0B7C77]" strokeWidth={2} /> Consumo</button>
                <button onClick={() => cambiar(m.n, { estado: m.estado === 'Pausada' ? 'Ocupada' : 'Pausada' })} className={suave}>
                  {m.estado === 'Pausada' ? <Play className="h-4 w-4" fill="currentColor" /> : <Pause className="h-4 w-4" fill="currentColor" />}
                  {m.estado === 'Pausada' ? 'Reanudar' : 'Pausar'}
                </button>
                <button
                  onClick={() => cambiar(m.n, { estado: 'Libre', tiempo: '', alquiler: 0, consumo: 0, cliente: undefined })}
                  className="h-10 flex-1 rounded-full bg-[#14284B] text-white text-[13px] font-bold active:brightness-90"
                >
                  Cobrar
                </button>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
