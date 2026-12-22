'use client';

import { SignoQ } from '@/components/ui/signo-q';
import * as React from 'react';
import { Play, Loader2 } from 'lucide-react';
import { PageHeader, SurfaceCard, BotonVolverArriba } from '@/components/comunes';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { InputNumero } from '@/components/ui/input-numero';
import { Loader } from '@/components/ui/loader';
import { useCierreCaja } from './_hooks/use-cierre-caja';
import { CierreEscritorio } from './_components/escritorio/cierre-escritorio';
import { CierreMovil } from './_components/cierre-movil';

export default function PaginaCierreCaja() {
  const cierre = useCierreCaja();
  const {
    estadoCaja, cargando, fechaInicioPeriodo, montoApertura, setMontoApertura,
    existenciaMonedasInit, setExistenciaMonedasInit, procesandoApertura, manejarAperturaCaja,
  } = cierre;

  if (cargando) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="h-10 w-10 animate-spin text-sky-400" />
      </div>
    );
  }

  // Vista de Inicialización de Caja si la sucursal es nueva y no tiene período activo registrado
  if (!estadoCaja || !fechaInicioPeriodo) {
    return (
      <div className="space-y-6 max-w-lg mx-auto py-8 font-body">
        <PageHeader
          title="Inicialización de Caja"
          description="Inicializa los fondos para comenzar a operar en esta sucursal."
          icon={Play}
        />
        <SurfaceCard variant="panel" className="p-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="monto-apertura" className="text-xs font-semibold text-slate-200 block">
              Fondo de Caja (Efectivo Inicial)
            </Label>
            <div className="relative">
              <SignoQ className="inset-y-3 w-12 text-[17px]" />
              <InputNumero
                id="monto-apertura"
                placeholder="0.00"
                value={montoApertura}
                onChange={e => setMontoApertura(e.target.value === '' ? '' : Number(e.target.value))}
                className="h-12 pl-14 pr-4 text-xl text-center font-black tabular-nums bg-[#252526] border-[#2e2e2e] text-white rounded-full focus-visible:ring-sky-500"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="monedas-apertura" className="text-xs font-semibold text-slate-200 block">
              Existencia Inicial de Monedas
            </Label>
            <InputNumero
              id="monedas-apertura"
              placeholder="0"
              value={existenciaMonedasInit}
              onChange={e => setExistenciaMonedasInit(e.target.value === '' ? '' : Number(e.target.value))}
              className="h-12 text-xl text-center font-black tabular-nums bg-[#252526] border-[#2e2e2e] text-white rounded-full focus-visible:ring-sky-500"
            />
          </div>
          <Button
            className="w-full h-11 rounded-full font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-600/20"
            size="lg"
            onClick={manejarAperturaCaja}
            disabled={procesandoApertura}
          >
            {procesandoApertura && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Inicializar Caja de Sucursal
          </Button>
        </SurfaceCard>
      </div>
    );
  }

  return (
    <>
      <CierreMovil c={cierre} />
      <div className="hidden md:block">
        <CierreEscritorio c={cierre} historial="/dashboard/cierre-caja/historial" />
        <BotonVolverArriba />
      </div>
    </>
  );
}
