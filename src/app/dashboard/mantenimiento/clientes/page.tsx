'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useClientes } from './_hooks/use-clientes';
import { ClientesMovil } from './_components/clientes-movil';
import { ClientesEscritorio } from './_components/escritorio/clientes-escritorio';

/** Página de mantenimiento de clientes y proveedores de la sucursal. */
export default function PaginaClientes() {
  const h = useClientes();
  const movil = useIsMobile();

  if (!h.isMounted) return null;
  if (movil) return <ClientesMovil h={h} />;

  return (
    <>
      <ClientesEscritorio h={h} />
      <BotonVolverArriba />
    </>
  );
}
