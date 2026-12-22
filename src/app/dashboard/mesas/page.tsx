'use client';

import * as React from 'react';
import { Gamepad2 } from 'lucide-react';
import { Loader } from '@/components/ui/loader';
import { useIsMobile } from '@/hooks/use-mobile';
import { EncabezadoAcento } from '../_components/inicio/encabezado-acento';
import { StartSessionDialog } from './_components/start-session-dialog';
import { MesasDialogs } from './_components/mesas-dialogs';
import { SalaMovil } from './_components/sala-movil';
import { SalaEscritorio } from './_components/escritorio/sala-escritorio';
import { AccesosSala } from './_components/escritorio/accesos-sala';
import { IniciarSesion } from './_components/escritorio/iniciar-sesion';
import { useMesas } from './_hooks/use-mesas';

/** Sala de juegos: en el teléfono la vista móvil; en escritorio el diseño de anillos con panel. */
export default function PaginaMesas() {
  const iMobile = useIsMobile();
  const mesas = useMesas();

  return (
    <>
      <SalaMovil mesas={mesas} />
      <div className="hidden md:block space-y-6 font-body pb-10">
        <EncabezadoAcento titulo="Sala de juegos" descripcion="Mesas de billar y consolas en vivo: tiempo, consumo y cobro de cada estación." icono={Gamepad2} accesos={<AccesosSala estilo="pildora" />} />
        {mesas.isLoading
          ? <div className="flex h-64 items-center justify-center"><Loader className="h-10 w-10 animate-spin text-sky-400" /></div>
          : <SalaEscritorio m={mesas} />}
      </div>

      {iMobile ? (
        <StartSessionDialog
          isOpen={mesas.isStartModalOpen} onOpenChange={mesas.setIsStartModalOpen} selectedTable={mesas.selectedTable}
          modoJuego={mesas.modoJuego} setModoJuego={mesas.setModoJuego} selectedInterval={mesas.selectedInterval} setSelectedInterval={mesas.setSelectedInterval}
          pagadoDeContado={mesas.pagadoDeContado} setPagadoDeContado={mesas.setPagadoDeContado} onStart={mesas.handleStartTime}
          numControles={mesas.numControles} setNumControles={mesas.setNumControles} />
      ) : <IniciarSesion m={mesas} estilo="dividido" />}

      <MesasDialogs mesas={mesas} iMobile={iMobile} cobroDividido consumoDividido trasladoDividido tiempoDividido />
    </>
  );
}
