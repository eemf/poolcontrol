'use client';

import { useEffect, useState } from 'react';
import { format, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { doc, getDoc, type Firestore } from 'firebase/firestore';
import type { CuadreMensualConId as C } from './use-historial-cuadre-mensual';

const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Mes al que corresponde el cuadre. */
export const mes = (c: C) => {
  if (c.fechaPeriodo) return mayus(format(c.fechaPeriodo.toDate(), 'MMMM yyyy', { locale: es }));
  const [y, m] = (c.mesCorrespondiente || '').split('-').map(Number);
  if (y && m) return mayus(format(new Date(y, m - 1, 1), 'MMMM yyyy', { locale: es }));
  const f = new Date(c.fecha.toDate().getTime() - 5 * 3600 * 1000);
  return mayus(format(f.getDate() <= 20 ? subMonths(f, 1) : f, 'MMMM yyyy', { locale: es }));
};

/** Cuadres semanales que entraron en un cuadre mensual, del más reciente al más antiguo (null mientras cargan). */
export function useSemanas(c: C, firestore: Firestore | null, sucursalId: string | null) {
  const [semanas, setSemanas] = useState<any[] | null>(null);
  useEffect(() => {
    if (!firestore || !sucursalId) return;
    let vivo = true;
    Promise.all((c.idsCuadresProcesados || []).map((id) => getDoc(doc(firestore, `sucursales/${sucursalId}/cuadre_semanal`, id))))
      .then((ds) => vivo && setSemanas(ds.filter((d) => d.exists()).map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.fecha?.toMillis?.() || 0) - (a.fecha?.toMillis?.() || 0))))
      .catch(() => vivo && setSemanas([]));
    return () => { vivo = false; };
  }, [c, firestore, sucursalId]);
  return semanas;
}
