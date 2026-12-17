'use client';

import React from 'react';
import { Banknote, Coins, CreditCard, Dices } from '@/components/movil/iconos';
import type { useDatosCaja } from '@/app/components/cash-display';

/** Datos principales de la barra de caja del teléfono (Isla con iconos). */
type Datos = ReturnType<typeof useDatosCaja>;
type Metrica = { id: string; etiqueta: string; valor: string; icono: React.ElementType };
const q = (n: number) => `Q${(n || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Los datos de la barra: efectivo siempre; tarjeta si hubo; monedas si la sucursal usa tragamonedas. */
export function metricasCaja(d: Datos, tragamonedas = true): Metrica[] {
  const m: Metrica[] = [{ id: 'efectivo', etiqueta: 'Efectivo', valor: q(d.totalEfectivo), icono: Banknote }];
  if (d.totalVentasTarjeta > 0) m.push({ id: 'tarjeta', etiqueta: 'Tarjeta', valor: q(d.totalVentasTarjeta), icono: CreditCard });
  if (tragamonedas) {
    m.push({ id: 'monedas', etiqueta: 'Monedas', valor: Math.round(d.monedas || 0).toLocaleString('es-GT'), icono: Dices });
    m.push({ id: 'vmonedas', etiqueta: 'V. Monedas', valor: q(d.totalVentasMonedas), icono: Coins });
  }
  return m;
}
