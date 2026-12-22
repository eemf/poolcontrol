'use client';

import Link from 'next/link';
import { Archive, History } from 'lucide-react';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { ConfirmarCierre, Pendientes, type C } from './piezas-cierre';
import { CierreDividido } from './cierre-dividido';

/** Cierre de caja de escritorio: aviso de pendientes, el cierre dividido y el aviso de confirmación. */
export function CierreEscritorio({ c, historial }: { c: C; historial: string }) {
  return (
    <div className="flex flex-col gap-5 pb-10 font-body">
      <EncabezadoAcento titulo="Cierre de caja" descripcion="Arqueo del efectivo y liquidación del turno." icono={Archive}
        accesos={
          <Link href={historial} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]">
            <History className="h-4 w-4 text-sky-400" />Historial
          </Link>
        } />
      <Pendientes c={c} />
      <CierreDividido c={c} />
      <ConfirmarCierre c={c} />
    </div>
  );
}
