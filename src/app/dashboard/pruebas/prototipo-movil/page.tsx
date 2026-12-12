'use client';

import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { PageHeader, SurfaceCard } from '@/components/comunes';
import { cn } from '@/lib/utils';
import { PrototipoApp } from './_components/prototipo-app';
import { PANTALLAS } from './_components/pantallas-datos';

export default function PrototipoMovilPage() {
  const [pantalla, setPantalla] = useState('sala');

  return (
    <div className="space-y-4 pb-6">
      <PageHeader
        title="Prototipo Móvil"
        description="Diseño 2 con el estilo de Dist. La Fe 2.0, en un Galaxy Z Fold8 Ultra. Navega dentro del teléfono o elige una pantalla."
        icon={Smartphone}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-4 items-start">
        <div className="lg:sticky lg:top-0">
          <PrototipoApp pantallaId={pantalla} onNavegar={setPantalla} />
        </div>

        <SurfaceCard variant="panel" className="p-3.5 space-y-3">
          <p className="text-xs text-slate-400">Datos de ejemplo, sin conexión a la base de datos. El botón central abre la venta rápida y Más reúne el resto de opciones.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PANTALLAS.map((x) => (
              <button
                key={x.id}
                onClick={() => setPantalla(x.id)}
                className={cn(
                  'rounded-xl border p-2.5 flex items-center gap-2.5 text-left transition-colors',
                  pantalla === x.id ? 'bg-sky-600/10 border-sky-600' : 'bg-[#252526] border-[#2e2e2e] hover:bg-[#313131]',
                )}
              >
                <x.icon className={cn('h-4 w-4 shrink-0', x.color)} />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-100 truncate">{x.titulo}</span>
                  <span className="block text-[0.625rem] font-mono text-slate-500 truncate">{x.ruta}</span>
                </span>
              </button>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
