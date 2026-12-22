'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTraslados } from './_hooks/use-traslados';
import { TrasladosMovil } from './_components/traslados-movil';
import { NuevoTrasladoMovil } from './_components/movil/nuevo-traslado-movil';
import { RecibirTrasladoMovil } from './_components/movil/recibir-traslado-movil';
import { TrasladosEscritorio } from './_components/escritorio/traslados-escritorio';

export default function PaginaTraslados() {
  const t = useTraslados();
  if (!useIsMobile()) {
    return (
      <>
        <TrasladosEscritorio t={t} />
        <BotonVolverArriba />
      </>
    );
  }
  return (
    <div className="font-body">
      <TrasladosMovil t={t} />
      <NuevoTrasladoMovil
        open={t.isNuevoOpen}
        onOpenChange={t.setIsNuevoOpen}
        origenId={t.sucursalId || ''}
        origenNombre={t.sucursalActiva?.nombre || ''}
        sucursales={t.sucursales}
        productos={t.productosOrigen}
        compras={t.comprasOrigen}
      />
      <RecibirTrasladoMovil
        traslado={t.trasladoParaRecibir}
        productos={t.productosOrigen}
        onCerrar={() => t.setTrasladoParaRecibir(null)}
      />
    </div>
  );
}
