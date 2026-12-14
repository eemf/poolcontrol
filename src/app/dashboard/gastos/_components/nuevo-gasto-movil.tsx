'use client';

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { MontoGrande } from '@/components/movil/monto-grande';
import { q } from '@/components/movil/filas';
import type { useGastos } from '../_hooks/use-gastos';

type G = ReturnType<typeof useGastos>;

/** Nuevo o editar gasto en el teléfono: primero el monto grande (teclado numérico), luego en qué, con los conceptos de siempre a un toque. */
export function NuevoGastoMovil({ g }: { g: G }) {
  // Conceptos ya usados, los más frecuentes primero.
  const frecuentes = useMemo(() => {
    const cuenta = new Map<string, number>();
    g.gastosFiltrados.forEach((x) => { const d = x.descripcion?.trim(); if (d) cuenta.set(d, (cuenta.get(d) || 0) + 1); });
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([d]) => d);
  }, [g.gastosFiltrados]);

  const listo = !!g.descripcion.trim() && Number(g.monto) > 0;
  const guardar = () => listo && g.handleSubmit({ preventDefault() {} } as React.FormEvent);

  return (
    <HojaMovil open={g.isModalOpen} onOpenChange={(o) => !g.loading && g.setIsModalOpen(o)}
      titulo={g.editingGasto ? `Editar gasto #${g.editingGasto.idGasto}` : 'Nuevo gasto'}
      accion={{ texto: g.editingGasto ? 'Guardar cambios' : listo ? `Guardar gasto · ${q(Number(g.monto))}` : 'Guardar gasto', onClick: guardar, cargando: g.loading, deshabilitada: !listo }}>
      <div className="pt-2 pb-1">
        <MontoGrande etiqueta="¿Cuánto se gastó?" valor={g.monto} onCambio={g.setMonto} tono="#C0392B" autoFocus={!g.editingGasto} />
      </div>

      <div>
        <input value={g.descripcion} onChange={(e) => g.setDescripcion(e.target.value)} placeholder="¿En qué? Ej. pago de la luz" enterKeyHint="done"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); guardar(); } }}
          className="w-full h-12 rounded-full bg-[#F4F7FB] px-5 text-[16px] font-semibold outline-none placeholder:font-normal placeholder:text-[#8A97AB]" />
        {frecuentes.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {frecuentes.map((d) => (
              <button key={d} type="button" onClick={() => g.setDescripcion(d)}
                className={cn('h-9 max-w-full px-3.5 rounded-full text-[13.5px] font-semibold truncate', g.descripcion === d ? 'bg-[#0B7C77] text-white' : 'bg-[#F1F4F8] text-[#14284B] active:bg-[#E3E8F0]')}>{d}</button>
            ))}
          </div>
        )}
      </div>
    </HojaMovil>
  );
}
