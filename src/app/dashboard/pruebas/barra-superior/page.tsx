'use client';

import { useState } from 'react';
import { FlaskConical, PanelTop } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { BarraPrueba } from './_components/barra-prueba';

/** Escenarios para ver cómo se comporta la barra; «Datos reales» usa la caja de la sucursal. */
const ESCENARIOS = [
  { id: 'real', t: 'Datos reales', d: {} },
  { id: 'cero', t: 'Todo en cero', d: { totalDeuda: 0, totalBase: 0, totalExtraccion: 0, totalMonedasCredito: 0, acumuladoMonedasTarjeta: 0, acumuladoMonedasTraslado: 0 } },
  { id: 'deuda', t: 'Solo deuda', d: { totalDeuda: 25, totalBase: 0, totalExtraccion: 0, totalMonedasCredito: 0, acumuladoMonedasTarjeta: 0, acumuladoMonedasTraslado: 0 } },
  { id: 'varios', t: 'Varios datos', d: { totalDeuda: 25, totalBase: 0, totalExtraccion: 50, totalMonedasCredito: 10, acumuladoMonedasTarjeta: 20, acumuladoMonedasTraslado: 0 } },
  { id: 'todos', t: 'Todos con valor', d: { totalDeuda: 25, totalBase: 10, totalExtraccion: 50, totalMonedasCredito: 10, acumuladoMonedasTarjeta: 20, acumuladoMonedasTraslado: 15 } },
  { id: 'neg', t: 'Con negativos', d: { totalDeuda: -15, totalBase: 0, totalExtraccion: 30, totalMonedasCredito: 0, acumuladoMonedasTarjeta: -5, acumuladoMonedasTraslado: 0 } },
];

/** Pruebas: copia de la barra superior real para modificarla, con escenarios de datos simulados. */
export default function PruebaBarraSuperior() {
  const [esc, setEsc] = useState('real');
  return (
    <div className="flex flex-col gap-6 font-body">
      <EncabezadoAcento titulo="Barra superior" icono={PanelTop} descripcion="Copia de la barra que usa la aplicación hoy, para trabajar sobre ella sin tocar la real." />
      <div>
        <p className="mb-2 flex items-center gap-1.5 px-1 text-[13px] text-slate-400"><FlaskConical className="h-4 w-4 text-violet-400" />Simular deuda, base, extracción, crédito, tarjeta y traslado</p>
        <div className="flex flex-wrap gap-1.5">
          {ESCENARIOS.map((e) => (
            <button key={e.id} type="button" onClick={() => setEsc(e.id)} style={esc === e.id ? BLANCO : undefined}
              className={cn('h-9 rounded-full px-4 text-[13px] font-semibold', esc === e.id ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>{e.t}</button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl ring-1 ring-[#2e2e2e]"><BarraPrueba simulado={ESCENARIOS.find((e) => e.id === esc)!.d} /></div>
    </div>
  );
}
