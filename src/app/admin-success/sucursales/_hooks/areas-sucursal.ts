import type { Suscripcion } from '@/lib/tipos';
import { FEATURE_GROUPS, type SucursalConDocId } from './use-sucursales-admin';

/** Lo que cada estilo de prueba recibe: las sucursales reales y qué hacer al ingresar. */
export type PropsEstilo = { sucursales: SucursalConDocId[]; onIngresar: (s: SucursalConDocId) => void };

const CORTO: Record<string, string> = {
  'Módulos Base': 'Base',
  'Reportes': 'Reportes',
  'Administración': 'Administración',
  'Configuraciones y Mantenimiento': 'Configuración',
};

/** Módulos de una sucursal agrupados por área, cada uno con si está encendido. */
export function areas(s: SucursalConDocId) {
  return FEATURE_GROUPS.map((g) => {
    const modulos = g.features.map((f) => ({ id: f.id, nombre: f.label, icono: f.icon, on: s.features?.[f.id] !== false }));
    return { nombre: CORTO[g.name] ?? g.name, modulos, on: modulos.filter((m) => m.on).length, total: modulos.length };
  });
}

export function suscripcionDe(s: SucursalConDocId) {
  return (s as SucursalConDocId & { suscripcion?: Suscripcion }).suscripcion;
}

export const ESTADO: Record<Suscripcion['estado'], { texto: string; clase: string; punto: string }> = {
  activo: { texto: 'Activa', clase: 'text-emerald-400', punto: 'bg-emerald-400' },
  vencido: { texto: 'Vencida', clase: 'text-rose-400', punto: 'bg-rose-400' },
  suspendido: { texto: 'Suspendida', clase: 'text-rose-400', punto: 'bg-rose-400' },
};
