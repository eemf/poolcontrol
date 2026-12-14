'use client';

import React, { useEffect, useState } from 'react';
import { Check } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { HojaMovil } from '@/components/movil/hoja';
import { BolaBillarIcon } from '@/components/comunes';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { appVersion, releaseHistory, type ReleaseItem } from '@/lib/version';

const fecha = (f: string) => {
  const d = new Date(`${f}T12:00:00`);
  return isNaN(d.getTime()) ? f : d.toLocaleDateString('es-GT', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Acerca de en el teléfono: versión actual con sus novedades e historial de compilaciones (detalle en una hoja). */
export function AcercaMovil() {
  const [cuantos, setCuantos] = useState(PASO);
  const [abierta, setAbierta] = useState<ReleaseItem | null>(null);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const actual = appVersion.publicadaActual;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Acerca de</h1>

      <div className="mt-5 flex flex-col items-center text-center">
        <BolaBillarIcon className="h-16 w-16" />
        <p className="mt-3 text-[20px] font-bold">Pool Control</p>
        <p className="text-[14px] text-[#5A6B85] tabular-nums">Versión {actual.version} · compilación {actual.build}</p>
        <p className="text-[12.5px] text-[#8A97AB]">{fecha(actual.fecha)}</p>
      </div>

      {actual.cambios?.length ? (
        <section className="mt-5 rounded-2xl bg-[#F4F7FB] p-4 space-y-2">
          <h3 className="text-[13px] font-semibold text-[#5A6B85]">Novedades</h3>
          <p className="text-[15px] font-semibold">{actual.descripcion}</p>
          <ul className="space-y-1.5">
            {actual.cambios.map((c, i) => (
              <li key={i} className="flex gap-2 text-[14px] text-[#3A4B66]"><Check className="h-4 w-4 mt-0.5 shrink-0 text-[#0B7C77]" strokeWidth={2.6} />{c}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <h3 className="mt-6 text-[13px] font-semibold text-[#5A6B85]">Historial · {releaseHistory.length}</h3>
      <div className="mt-1 divide-y divide-[#EEF1F6]">
        {releaseHistory.slice(0, cuantos).map((r) => (
          <button key={`${r.version}-${r.build}`} type="button" onClick={() => setAbierta(r)} className="w-full py-2.5 text-left leading-tight active:bg-[#F6F8FB]">
            <span className="flex items-baseline gap-3">
              <span className="flex-1 text-[15px] font-semibold tabular-nums">Compilación {r.build}</span>
              <span className="text-[12.5px] text-[#8A97AB] shrink-0">{fecha(r.fecha)}</span>
            </span>
            <span className="block text-[13px] text-[#5A6B85] mt-0.5 line-clamp-2">{r.descripcion}</span>
          </button>
        ))}
      </div>
      <VerMas resto={releaseHistory.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />

      <HojaMovil open={!!abierta} onOpenChange={(o) => !o && setAbierta(null)} titulo={abierta ? `Compilación ${abierta.build}` : ''}
        sub={abierta ? `Versión ${abierta.version} · ${abierta.tipo} · ${fecha(abierta.fecha)}` : undefined}>
        {abierta && <>
          <p className="text-[15px] font-semibold">{abierta.descripcion}</p>
          {abierta.cambios?.length ? (
            <ul className="space-y-1.5">
              {abierta.cambios.map((c, i) => (
                <li key={i} className="flex gap-2 text-[14px] text-[#3A4B66]"><Check className="h-4 w-4 mt-0.5 shrink-0 text-[#0B7C77]" strokeWidth={2.6} />{c}</li>
              ))}
            </ul>
          ) : null}
          {abierta.tagGit && <p className="text-[12.5px] text-[#8A97AB]">Etiqueta {abierta.tagGit}</p>}
        </>}
      </HojaMovil>
    </div>
  );
}
