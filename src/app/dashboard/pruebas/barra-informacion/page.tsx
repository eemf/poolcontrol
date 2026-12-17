'use client';

import React, { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { toast } from '@/hooks/use-toast';
import { useDatosCaja } from '@/app/components/cash-display';
import { metricasCaja } from '@/components/movil/barra-informacion';
import { IslaCompleta } from '@/components/movil/isla-completa';
import { usePreferenciaBarra } from '@/hooks/use-preferencia-barra';

/** Pruebas · Barra de información: la Isla con iconos funcionando, con su detalle y el alfiler para fijarla. */
export default function PaginaBarraInformacion() {
  const d = useDatosCaja();
  const p = usePreferenciaBarra();
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const fijar = async () => {
    try { await p.guardar(!p.fijada); }
    catch (e) { toast({ variant: 'destructive', title: 'No se pudo guardar', description: e instanceof Error ? e.message : 'Intente de nuevo.' }); }
  };

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Barra de información</h1>
      <p className="mt-1 text-[13px] text-[#5A6B85]">
        {p.fijada ? 'Fijada: siempre visible arriba en todas las pantallas.' : 'Oculta: se baja desde la manija de arriba cuando la necesites.'}
      </p>
      <ul className="mt-4 space-y-1.5 text-[13.5px] text-[#5A6B85] list-disc pl-5">
        <li>La flecha despliega los demás datos de caja.</li>
        <li>El alfiler la fija arriba; tocarlo de nuevo la suelta y vuelve a la manija.</li>
        <li>Lo que elijas se guarda en tu usuario y te sigue en cualquier teléfono.</li>
      </ul>
      <div className="mt-5">
        <IslaCompleta datos={d} metricas={metricasCaja(d)} fijada={p.fijada} onFijar={fijar} />
      </div>
    </div>
  );
}
