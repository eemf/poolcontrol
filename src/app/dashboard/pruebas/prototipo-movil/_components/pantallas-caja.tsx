'use client';

import React, { useState } from 'react';
import { Coffee, Coins, Dices, Minus, Package, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Etiqueta, Kpis, PlantillaLista, Segmentado } from '@/components/movil/kit-movil';
import { CIFRA } from '@/components/movil/fuentes';

type Nav = { ir: (id: string) => void };

export const PRODUCTOS = [
  { n: 'Coca-Cola 600ml', p: 10, s: 48, c: 'Bebidas' },
  { n: 'Cerveza Gallo', p: 15, s: 6, c: 'Bebidas' },
  { n: 'Agua Pura', p: 5, s: 30, c: 'Bebidas' },
  { n: 'Michelada', p: 25, s: 12, c: 'Bebidas' },
  { n: 'Papalinas', p: 6, s: 0, c: 'Snacks' },
  { n: 'Maní', p: 4, s: 22, c: 'Snacks' },
  { n: 'Monedas', p: 1, s: 820, c: 'Virtuales' },
];
const ICONO_CAT = { Bebidas: Coffee, Snacks: Package, Virtuales: Coins } as const;

/** Ventas: lista de productos con cantidades y botón ancho de cobro. */
export function PantallaPos(_: Nav) {
  const [vista, setVista] = useState('Nueva venta');
  const [carrito, setCarrito] = useState<Record<string, number>>({ 'Cerveza Gallo': 2 });
  const total = Object.entries(carrito).reduce((a, [n, q]) => a + q * PRODUCTOS.find((x) => x.n === n)!.p, 0);
  const unidades = Object.values(carrito).reduce((a, q) => a + q, 0);
  const cambiar = (n: string, d: number) => setCarrito((c) => ({ ...c, [n]: Math.max(0, (c[n] ?? 0) + d) }));

  return (
    <div className="space-y-3.5">
      <Segmentado opciones={['Nueva venta', 'Cuentas', 'Crédito']} valor={vista} onChange={setVista} />
      {vista === 'Cuentas' && (
        <PlantillaLista config={{
          items: [
            { t: 'Mesa 1, Carlos López', s: '4 artículos, abierta 20:10', v: 'Q38.00' },
            { t: 'Barra, Juan Pérez', s: '2 artículos, abierta 21:00', v: 'Q20.00' },
          ],
        }} />
      )}
      {vista === 'Crédito' && (
        <PlantillaLista config={{
          kpis: [['Total a crédito', 'Q160'], ['Clientes', '2']], items: [
            { t: 'Carlos López', s: 'Desde el 2 de diciembre', v: 'Q120.00', badge: 'Vencido', tono: 'rose' },
            { t: 'Juan Pérez', s: 'Desde el 5 de diciembre', v: 'Q40.00', badge: 'Al día', tono: 'emerald' },
          ],
        }} />
      )}
      {vista === 'Nueva venta' && (
        <>
          <div className="text-center pt-1">
            <p className={cn('text-[44px] leading-none', CIFRA)}>Q {total.toFixed(2)}</p>
            <p className="text-[12.5px] text-[#5A6B85] mt-1.5">{unidades} artículos, Consumidor final</p>
          </div>
          <div className="space-y-2">
            {PRODUCTOS.map((x) => {
              const q = carrito[x.n] ?? 0;
              const Icono = ICONO_CAT[x.c as keyof typeof ICONO_CAT];
              return (
                <div key={x.n} className={cn('flex items-center gap-2.5 p-2.5 rounded-[14px] border bg-white transition-colors', q ? 'border-[#0B7C77]/50' : 'border-[#DCE3EE]', x.s === 0 && 'opacity-50')}>
                  <span className="h-10 w-10 shrink-0 rounded-[10px] bg-[#EDF1F7] flex items-center justify-center text-[#0B7C77]"><Icono className="h-5 w-5" strokeWidth={1.9} /></span>
                  <div className="flex-1 min-w-0 leading-tight">
                    <p className="text-[13.5px] font-bold truncate">{x.n}</p>
                    <p className={cn('text-[11.5px]', x.s === 0 ? 'text-[#C0392B]' : x.s < 10 ? 'text-[#B26A00]' : 'text-[#5A6B85]')}>
                      Q{x.p}.00, {x.s === 0 ? 'agotado' : `${x.s} disponibles`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[13px] font-bold">
                    <button disabled={!q} onClick={() => cambiar(x.n, -1)} aria-label={`Quitar ${x.n}`} className="h-[30px] w-[30px] rounded-full bg-[#EDF1F7] flex items-center justify-center disabled:opacity-40"><Minus className="h-4 w-4" /></button>
                    <span className="w-5 text-center tabular-nums">{q}</span>
                    <button disabled={x.s === 0} onClick={() => cambiar(x.n, 1)} aria-label={`Agregar ${x.n}`} className="h-[30px] w-[30px] rounded-full bg-[#EDF1F7] text-[#0B7C77] flex items-center justify-center disabled:opacity-40"><Plus className="h-4 w-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
          <button disabled={!unidades} className="w-full h-[50px] rounded-full bg-[#14284B] text-white text-[15px] font-bold disabled:opacity-40 active:brightness-90 transition">
            Cobrar venta · Q {total.toFixed(2)}
          </button>
        </>
      )}
    </div>
  );
}

/** Tragamonedas: estado de máquinas con acciones de premio, base y extracción. */
export function PantallaTraga(_: Nav) {
  const [filtro, setFiltro] = useState('Turno actual');
  const maquinas = [
    { n: 'Máquina 1', tema: 'Frutas', e: 'Activa', premios: 'Q50', base: 'Q200' },
    { n: 'Máquina 2', tema: 'Póker', e: 'Activa', premios: 'Q0', base: 'Q200' },
    { n: 'Máquina 3', tema: 'Frutas', e: 'Con deuda', premios: 'Q90', base: 'Q200' },
    { n: 'Máquina 4', tema: 'Póker', e: 'Mantenimiento', premios: '', base: '' },
  ];
  const tono = { Activa: 'emerald', 'Con deuda': 'rose', Mantenimiento: 'amber' } as const;
  return (
    <div className="space-y-3.5">
      <Segmentado opciones={['Turno actual', 'Todos los registros']} valor={filtro} onChange={setFiltro} />
      <Kpis kpis={[['Monedas', '820/1000'], ['Deuda', 'Q90'], ['Base', 'Q600']]} />
      {maquinas.map((m) => (
        <div key={m.n} className="rounded-[16px] bg-white border border-[#DCE3EE] p-3.5 space-y-3 shadow-[0_1px_2px_rgba(20,40,75,0.06)]">
          <div className="flex items-center gap-2.5">
            <span className="h-10 w-10 shrink-0 rounded-[10px] bg-[#EDF1F7] flex items-center justify-center text-[#0B7C77]"><Dices className="h-5 w-5" strokeWidth={1.9} /></span>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-[15px] font-bold">{m.n}</p>
              <p className="text-[12.5px] text-[#5A6B85] truncate">{m.premios ? `Premios ${m.premios}, base ${m.base}` : 'Fuera de servicio'}</p>
            </div>
            <Etiqueta texto={m.e} tono={tono[m.e as keyof typeof tono]} />
          </div>
          <div className="flex gap-2">
            {['Premio', 'Base', 'Extracción'].map((a, i) => (
              <button
                key={a}
                disabled={!m.premios}
                className={cn('h-10 flex-1 rounded-full text-[13px] font-semibold disabled:opacity-40 transition-colors', i === 0 ? 'bg-[#0B7C77] text-white' : 'bg-[#EDF1F7] text-[#14284B] active:bg-[#DCE3EE]')}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
