'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, ChevronsUpDown } from 'lucide-react';
import { collection, doc, orderBy, query } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { useCollection, useDoc, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import type { Sucursal } from '@/lib/tipos';
import { useSucursal } from '@/hooks/use-sucursal';
import { appVersion } from '@/lib/version';

/** Pie del menú: la sucursal activa y, para quien puede saltar entre sucursales, la lista para cambiarla. */
export function CambioSucursal({ corto, onAbierto }: { corto: boolean; onAbierto: (v: boolean) => void }) {
  const { firestore } = useFirebase();
  const { isAdmin, profile } = useUser();
  const { sucursalId } = useSucursal();
  const puedeSaltar = isAdmin || profile?.accesoGlobal === true;
  const actual = useDoc<Sucursal>(useMemoFirebase(() => (firestore && sucursalId ? doc(firestore, 'sucursales', sucursalId) : null), [firestore, sucursalId])).data;
  const todas = useCollection<Sucursal>(useMemoFirebase(() => (firestore && puedeSaltar ? query(collection(firestore, 'sucursales'), orderBy('idSucursal')) : null), [firestore, puedeSaltar])).data;
  // Las mismas reglas del menú anterior: el Super Admin ve todas; los demás, solo las permitidas.
  const permitidas = profile?.sucursalesPermitidas;
  const lista = useMemo(() => (todas || []).filter((s) => isAdmin || !permitidas?.length || permitidas.includes(s.id)), [todas, isAdmin, permitidas]);
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const abrir = (v: boolean) => { setAbierto(v); onAbierto(v); };

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) abrir(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') abrir(false); };
    document.addEventListener('mousedown', fuera); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc); };
  });

  if (!actual) return null;
  const cambia = puedeSaltar && lista.length > 1;
  const cambiar = (id: string) => {
    abrir(false);
    if (id === sucursalId) return;
    localStorage.setItem('selectedSucursalId', id);
    window.location.reload();
  };

  return (
    <div ref={ref} className="relative">
      {abierto && (
        <div className="absolute bottom-full left-0 right-0 mb-2 rounded-[18px] border border-[#2e2e2e] bg-[#252526] p-1.5 shadow-[0_-12px_40px_rgba(0,0,0,0.5)]">
          <p className="px-2.5 pb-1 pt-1.5 text-[11.5px] font-semibold text-slate-400">Cambiar de sucursal</p>
          <div className="max-h-64 space-y-0.5 overflow-y-auto hide-scrollbar">
            {lista.map((s) => {
              const on = s.id === sucursalId;
              return (
                <button key={s.id} type="button" onClick={() => cambiar(s.id)}
                  className={cn('flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors', on ? 'bg-sky-500/15' : 'hover:bg-[#313131]')}>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-[13px] font-semibold', on ? 'text-sky-300' : 'text-slate-100')}>{s.nombre}</span>
                    <span className="block text-[11px] text-slate-500">ID #{s.idSucursal}</span>
                  </span>
                  {on && <Check className="h-4 w-4 shrink-0 text-sky-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {corto ? (
        <button type="button" disabled={!cambia} onClick={() => abrir(!abierto)} title={actual.nombre} aria-expanded={cambia ? abierto : undefined}
          className={cn('mx-auto grid h-10 w-10 place-items-center rounded-full transition-colors', abierto ? 'bg-[#252526]' : cambia ? 'hover:bg-[#252526]' : 'cursor-default')}>
          <Building2 className="h-5 w-5 text-sky-400" strokeWidth={1.8} />
        </button>
      ) : (
        // Tarjeta: la sucursal arriba y, separada por una línea fina, la versión de la app.
        <div className="overflow-hidden rounded-2xl border border-[#2e2e2e] bg-[#252526]">
          <button type="button" disabled={!cambia} onClick={() => abrir(!abierto)} aria-expanded={cambia ? abierto : undefined}
            className={cn('flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors', abierto ? 'bg-[#2e2e2e]' : cambia ? 'hover:bg-[#2e2e2e]' : 'cursor-default')}>
            <Building2 className="h-[18px] w-[18px] shrink-0 text-sky-400" strokeWidth={1.8} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13.5px] font-semibold text-slate-50">{actual.nombre}</span>
              <span className="block text-[11.5px] text-slate-400">Sucursal #{actual.idSucursal}</span>
            </span>
            {cambia && <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />}
          </button>
          <div className="flex items-center justify-between border-t border-[#2e2e2e] px-3 py-1.5 text-[11px] text-slate-500">
            <span>Versión {appVersion.version}</span>
            <span>Build {appVersion.build}</span>
          </div>
        </div>
      )}
    </div>
  );
}
