import { Timestamp } from 'firebase/firestore';
import type { useVentas } from '../../_hooks/use-ventas';

export type V = ReturnType<typeof useVentas>;

export const aFecha = (f: any): Date => {
  if (f instanceof Timestamp) return f.toDate();
  if (f && typeof f.toDate === 'function') return f.toDate();
  if (f instanceof Date) return f;
  if (typeof f === 'string') { const d = new Date(f); if (!isNaN(d.getTime())) return d; }
  if (f && typeof f.seconds === 'number') return new Date(f.seconds * 1000);
  return new Date(0);
};
