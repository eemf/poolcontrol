'use client';

import React, { useState } from 'react';
import { CircleDot, LayoutGrid, PanelBottom, Smartphone } from 'lucide-react';
import { PageHeader, PillTabs, SurfaceCard } from '@/components/comunes';
import { cn } from '@/lib/utils';
import { OpcionPestanas } from './_components/opcion-pestanas';
import { OpcionBotonCentral } from './_components/opcion-boton-central';
import { OpcionMosaicos } from './_components/opcion-mosaicos';

const OPCIONES = [
  {
    id: '1',
    label: 'Pestañas',
    icon: PanelBottom,
    titulo: '1. Pestañas Inferiores',
    Vista: OpcionPestanas,
    resumen: 'Cabecera de una línea y 5 pestañas fijas abajo (Inicio, Sala, Venta, Caja, Más). La caja del día se despliega al tocarla.',
    ventajas: ['La más familiar en Android', 'Cambio de módulo con un toque', 'Más alto libre para el contenido'],
  },
  {
    id: '2',
    label: 'Botón Central',
    icon: CircleDot,
    titulo: '2. Botón Central Flotante',
    Vista: OpcionBotonCentral,
    resumen: 'Título grande, buscador global y un botón central (+) que abre acciones rápidas: vender, abrir mesa, registrar gasto.',
    ventajas: ['La acción principal siempre a mano', 'Buscador único para todo', 'Sensación de app moderna'],
  },
  {
    id: '3',
    label: 'Mosaicos',
    icon: LayoutGrid,
    titulo: '3. Mosaicos y Dock Flotante',
    Vista: OpcionMosaicos,
    resumen: 'Inicio tipo lanzador con el resumen de caja y los módulos en mosaicos; un dock flotante abre el resto del menú en una hoja inferior.',
    ventajas: ['Todos los módulos visibles de un vistazo', 'Ideal para administradores', 'Menú largo sin barra lateral'],
  },
];

export default function InterfazMovilPage() {
  const [opcion, setOpcion] = useState('1');

  return (
    <div className="space-y-4 pb-6">
      <PageHeader
        title="Interfaz Móvil"
        description="3 propuestas de navegación para teléfono. Toca los controles de cada maqueta."
        icon={Smartphone}
      />

      {/* En pantallas pequeñas se elige una; en escritorio se comparan las 3 lado a lado. */}
      <PillTabs
        className="xl:hidden"
        value={opcion}
        onValueChange={setOpcion}
        tabs={OPCIONES.map(({ id, label, icon }) => ({ id, label, icon }))}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {OPCIONES.map(({ id, titulo, Vista, resumen, ventajas }) => (
          <div key={id} className={cn('space-y-3', opcion !== id && 'hidden xl:block')}>
            <SurfaceCard variant="panel" className="p-3.5 space-y-2">
              <h3 className="text-sm font-bold text-slate-100">{titulo}</h3>
              <p className="text-xs text-slate-400">{resumen}</p>
              <ul className="flex flex-wrap gap-1.5">
                {ventajas.map((v) => (
                  <li key={v} className="text-[0.6875rem] text-sky-300 bg-sky-600/10 border border-sky-600/30 rounded-full px-2.5 py-0.5">{v}</li>
                ))}
              </ul>
            </SurfaceCard>
            <Vista />
          </div>
        ))}
      </div>
    </div>
  );
}
