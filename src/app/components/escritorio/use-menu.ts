'use client';

import { usePathname } from 'next/navigation';
import { useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Sucursal } from '@/lib/tipos';
import { useSucursal } from '@/hooks/use-sucursal';
import { usePermissions } from '@/hooks/use-permissions';
import { navItems } from '@/app/components/client-dashboard-nav';

export type Item = (typeof navItems)[number];

/** Lo que comparten los estilos de menú: lo visible según permisos y funciones y la página activa. */
export function useMenu() {
  const pathname = usePathname();
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const ref = useMemoFirebase(() => (firestore && sucursalId ? doc(firestore, 'sucursales', sucursalId) : null), [firestore, sucursalId]);
  const features = useDoc<Sucursal>(ref).data?.features || {};
  // Las mismas reglas del menú actual: función de la sucursal y permisos.
  const ve = (i: Item) => !(i.feature && features[i.feature] === false)
    && (i.permission ? hasPermission(i.permission) : i.anyPermission ? hasAnyPermission(i.anyPermission) : true);
  const activa = (href?: string) => !!href && (href === '/dashboard' ? pathname === href : pathname.startsWith(href));
  const visibles = navItems.filter(ve).map((i) => ({ ...i, items: i.items?.filter(ve) })).filter((i) => !i.items || i.items.length > 0);
  return {
    activa,
    directos: visibles.filter((g) => !g.items),
    grupos: visibles.filter((g) => g.items) as (Item & { items: Item[] })[],
  };
}
