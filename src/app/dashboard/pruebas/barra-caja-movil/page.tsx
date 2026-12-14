'use client';

import React, { useEffect, useState } from 'react';
import { doc } from 'firebase/firestore';
import { useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import type { Sucursal } from '@/lib/tipos';
import { useDatosCaja } from '@/app/components/cash-display';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Interruptor } from '@/components/movil/hoja';
import { cn } from '@/lib/utils';
import {
  IslaVarianteA,
  IslaVarianteB,
  IslaVarianteC,
  IslaVarianteD,
  type DatosBarraPrueba,
} from './_components/opciones-barra';

type VistaArriba = 'ninguna' | '1A' | '1B' | '1C' | '1D';

export default function PaginaPruebasBarraCajaMovil() {
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const { data: sucursal } = useDoc<Sucursal>(
    useMemoFirebase(() => (firestore && sucursalId ? doc(firestore, 'sucursales', sucursalId) : null), [firestore, sucursalId]),
  );
  const caja = useDatosCaja();
  const [simularTarjeta, setSimularTarjeta] = useState(false);
  const [fijaArriba, setFijaArriba] = useState<VistaArriba>('ninguna');

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const datos: DatosBarraPrueba = {
    totalEfectivo: caja.totalEfectivo,
    totalVentasTarjeta: simularTarjeta ? (caja.totalVentasTarjeta > 0 ? caja.totalVentasTarjeta : 45) : caja.totalVentasTarjeta,
    monedas: caja.monedas,
    totalVentasMonedas: caja.totalVentasMonedas,
    efectivoAcumuladoMonedas: caja.efectivoAcumuladoMonedas,
    monedasIniciales: caja.monedasIniciales,
    totalDeuda: caja.totalDeuda,
    totalBase: caja.totalBase,
    totalExtraccion: caja.totalExtraccion,
    totalMonedasCredito: caja.totalMonedasCredito,
    acumuladoMonedasTarjeta: caja.acumuladoMonedasTarjeta,
    acumuladoMonedasTraslado: caja.acumuladoMonedasTraslado,
    tragamonedas: sucursal?.features?.tragamonedas !== false,
  };

  const opciones: { id: Exclude<VistaArriba, 'ninguna'>; titulo: string; sub: string; render: () => React.ReactNode }[] = [
    {
      id: '1A',
      titulo: 'Variante 1A · Iconos semánticos',
      sub: 'Una línea compacta con iconos claros para cada cifra y morph fluido a cuadrícula oscura.',
      render: () => <IslaVarianteA d={datos} />,
    },
    {
      id: '1B',
      titulo: 'Variante 1B · Con micro-etiquetas',
      sub: 'Cada dato lleva su nombre encima (Efectivo, Tarjeta, Monedas, V. monedas) y chips al abrir.',
      render: () => <IslaVarianteB d={datos} />,
    },
    {
      id: '1C',
      titulo: 'Variante 1C · Isla dual (Oscura + Blanca)',
      sub: 'Cabecera compacta en azul marino que despliega el detalle en blanco limpio para máxima lectura.',
      render: () => <IslaVarianteC d={datos} />,
    },
    {
      id: '1D',
      titulo: 'Variante 1D · Cristalina con sub-cápsula',
      sub: 'Estilo Dynamic Island con sub-cápsula translúcida de monedas y contadores en columnas al abrir.',
      render: () => <IslaVarianteD d={datos} />,
    },
  ];

  const activaArriba = opciones.find((o) => o.id === fijaArriba);

  return (
    <div
      style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(
        fuenteTexto.variable,
        '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-[#F4F7FB] px-4 pt-5 pb-32 text-[#14284B] antialiased space-y-5',
      )}
    >
      {activaArriba && (
        <div className="fixed inset-x-0 top-0 z-50 px-2.5 pt-2 animate-in slide-in-from-top duration-200">
          {activaArriba.render()}
        </div>
      )}

      <div className={cn(activaArriba && 'pt-14')}>
        <h1 className={TITULO}>Isla Dinámica · 4 variantes</h1>
        <p className="text-[13.5px] text-[#5A6B85] mt-1">
          Despliegue fluido tipo iOS y datos sin duplicados. Toca cualquiera para probar la animación o fíjala arriba.
        </p>
      </div>

      <Interruptor
        titulo="Simular cobro con tarjeta (Q45.00)"
        sub="Actívalo para ver cómo entra Tarjeta en cada variante."
        activo={simularTarjeta}
        onChange={setSimularTarjeta}
      />

      <div className="space-y-6">
        {opciones.map((o) => {
          const fijada = fijaArriba === o.id;
          return (
            <section key={o.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold text-[#14284B]">{o.titulo}</h2>
                  <p className="text-[12.5px] text-[#5A6B85] leading-snug">{o.sub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFijaArriba(fijada ? 'ninguna' : o.id)}
                  className={cn(
                    'h-8 px-3 rounded-full text-[12.5px] font-semibold shrink-0 transition',
                    fijada ? 'bg-[#14284B] text-white' : 'bg-white border border-[#DCE3EE] text-[#0B7C77] active:bg-[#E1F3F2]',
                  )}
                >
                  {fijada ? 'Quitar' : 'Fijar arriba'}
                </button>
              </div>
              {o.render()}
            </section>
          );
        })}
      </div>
    </div>
  );
}
