import { Dices, Home, LayoutGrid, ShoppingCart, type LucideIcon } from 'lucide-react';

// Prototipo con datos ficticios: no lee Firestore.
export type { Tono, Item, ConfigLista } from '@/components/movil/kit-movil';

export type PantallaId = 'inicio' | 'sala' | 'pos' | 'traga';

export interface Pantalla {
  id: PantallaId;
  titulo: string;
  /** Texto corto de la pestaña inferior. */
  pestana: string;
  ruta: string;
  icon: LucideIcon;
  color: string;
}

export const PANTALLAS: Pantalla[] = [
  { id: 'inicio', titulo: 'Resumen del turno', pestana: 'Resumen', ruta: '/dashboard', icon: Home, color: 'text-sky-400' },
  { id: 'sala', titulo: 'Sala de Juegos', pestana: 'Sala', ruta: '/dashboard/mesas', icon: LayoutGrid, color: 'text-emerald-400' },
  { id: 'pos', titulo: 'Ventas', pestana: 'Ventas', ruta: '/dashboard/ventas', icon: ShoppingCart, color: 'text-cyan-400' },
  { id: 'traga', titulo: 'Tragamonedas', pestana: 'Tragamonedas', ruta: '/dashboard/gestion-tragamonedas', icon: Dices, color: 'text-amber-400' },
];

export const pantallaPorId = (id: string) => PANTALLAS.find((x) => x.id === id) ?? PANTALLAS[0];
