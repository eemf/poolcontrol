'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { doc } from 'firebase/firestore';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import type { Sucursal } from '@/lib/tipos';
import { primeraMayuscula } from './rendimiento';

export type PropsEncabezado = { titulo: string; descripcion: string; icono: LucideIcon; seccion?: string; accesos?: ReactNode };

export function useNombreSucursal() {
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const ref = useMemoFirebase(() => (firestore && sucursalId ? doc(firestore, 'sucursales', sucursalId) : null), [firestore, sucursalId]);
  return useDoc<Sucursal>(ref).data?.nombre ?? '';
}
export const hoy = () => primeraMayuscula(format(new Date(), "EEEE d 'de' MMMM", { locale: es }));

/**
 * «Acento»: el icono va en línea con el título, del mismo tamaño,
 * sin contenedor, y a la derecha el nombre de la sucursal con la fecha en dos líneas.
 */
export function EncabezadoAcento({ titulo, descripcion, icono: I, accesos }: PropsEncabezado) {
  const sucursal = useNombreSucursal();
  return (
    <header className={`flex justify-between gap-6 ${accesos ? "items-center" : "items-end"}`}>
      <div className="min-w-0">
        <h1 className="flex items-center gap-2.5 text-[28px] leading-tight font-bold tracking-[-0.02em] text-slate-50">
          <I className="h-7 w-7 text-sky-400 shrink-0" strokeWidth={2} />{titulo}
        </h1>
        <p className="mt-1 text-[14px] text-slate-400">{descripcion}</p>
      </div>
      {accesos ? <div className="shrink-0">{accesos}</div> : (
        <div className="shrink-0 text-right leading-tight">
          <p className="text-[14px] font-semibold text-slate-200">{sucursal}</p>
          <p className="text-[12.5px] text-slate-400">{hoy()}</p>
        </div>
      )}
    </header>
  );
}
