'use client';

import { useState } from 'react';
import { Calendar, CheckCircle2, GitBranch, History, Info, Server } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { appVersion, releaseHistory, type ReleaseItem } from '@/lib/version';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';

const ESTADO: Record<ReleaseItem['estado'], [string, string, typeof Server]> = {
  publicada_actual: ['En uso ahora', 'text-emerald-400', Server],
  publicada_anterior: ['Versión anterior', 'text-sky-400', History],
  archivada: ['Archivada', 'text-slate-500', GitBranch],
};
const clave = (r: ReleaseItem) => `${r.version}-${r.build}`;

/** Acerca del sistema a dos tonos; a la izquierda las versiones, a la derecha sus cambios. */
export function AcercaEscritorio() {
  const actual = appVersion.publicadaActual;
  const [elegida, setElegida] = useState(clave(actual));
  const [cuantas, setCuantas] = useState(30);
  const r = releaseHistory.find((x) => clave(x) === elegida) ?? actual;
  const [est, color, I] = ESTADO[r.estado];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Acerca del sistema" icono={Info} descripcion="Qué versión de Pool Control usas y qué cambió en cada una."
        accesos={<span className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-4 text-[13.5px] font-semibold text-emerald-300"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />En uso: v{actual.version} · b{actual.build}</span>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="px-1">
            <p className="text-[13px] text-slate-400">Versiones registradas</p>
            <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{releaseHistory.length}</p>
          </div>
          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {releaseHistory.slice(0, cuantas).map((x) => {
              const [t, c, Ic] = ESTADO[x.estado];
              return (
                <button key={clave(x)} type="button" onClick={() => setElegida(clave(x))} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', clave(x) === clave(r) ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                  <Ic className={cn('h-5 w-5 shrink-0', c)} />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[14.5px] font-bold text-slate-50">v{x.version} <span className="font-semibold text-slate-500">· b{x.build}</span></span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{x.descripcion}</span>
                  </span>
                  <span className={cn('shrink-0 text-[12.5px] font-semibold', x.estado === 'archivada' ? 'text-slate-500' : c)}>{x.estado === 'archivada' ? x.fecha : t}</span>
                </button>
              );
            })}
            {cuantas < releaseHistory.length && <button type="button" onClick={() => setCuantas(cuantas + 30)} className="mt-2 h-10 w-full rounded-full bg-[#1e1e1e] text-[13.5px] font-semibold text-sky-300 hover:bg-[#313131]">Ver más ({releaseHistory.length - cuantas} restantes)</button>}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          <div className="mx-auto flex max-w-[680px] flex-col">
            <p className={cn('inline-flex items-center gap-1.5 text-[13.5px] font-semibold', color)}><I className="h-4 w-4" />{est}</p>
            <h2 className="mt-1 text-[30px] font-bold leading-tight text-slate-50">v{r.version} <span className="text-slate-500">· build {r.build}</span></h2>
            <p className="mt-1 text-[14.5px] text-slate-300">{r.descripcion}</p>
            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[['Publicada', r.fecha, Calendar], ['Tipo', r.tipo, Info], ['Etiqueta', r.tagGit || 'Sin etiqueta', GitBranch]].map(([t, v, Ic]: any) => (
                <div key={t} className="min-w-0 rounded-2xl bg-[#252526] px-4 py-3.5"><p className="flex items-center gap-1.5 text-[12px] text-slate-400"><Ic className="h-3.5 w-3.5" />{t}</p><p className="mt-0.5 truncate text-[15px] font-bold text-slate-100">{v}</p></div>
              ))}
            </div>
            <p className="mb-2 mt-7 px-1 text-[14px] font-bold text-slate-200">{r.cambios?.length ? `Qué cambió (${r.cambios.length})` : 'Qué cambió'}</p>
            {r.cambios?.length ? (
              <ul className="space-y-2.5">
                {r.cambios.map((c, i) => <li key={i} className="flex items-start gap-2.5 text-[14px] leading-snug text-slate-300"><CheckCircle2 className={cn('mt-0.5 h-4 w-4 shrink-0', r.estado === 'publicada_actual' ? 'text-emerald-400' : 'text-sky-400')} />{c}</li>)}
              </ul>
            ) : <Nota tono="info">Esta versión no tiene la lista de cambios registrada.</Nota>}
          </div>
        </section>
      </div>
    </div>
  );
}
