'use client';

import React from 'react';
import { Home, Loader2, ShieldAlert } from 'lucide-react';
import { useDashboard } from './_hooks/use-dashboard';
import { EncabezadoAcento } from './_components/inicio/encabezado-acento';
import { EstiloTablero } from './_components/inicio/tablero';
import { InicioMovil } from './_components/inicio-movil';

export default function DashboardPage() {
  const dashboard = useDashboard();
  const { isLoading, tienePermiso, metrics, topTurno, topSemana, topMes } = dashboard;

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-sky-400" />
      </div>
    );
  }

  if (!tienePermiso) {
    return (
      <div className="flex flex-col h-[60vh] items-center justify-center p-6 text-center animate-in fade-in duration-300">
        <div className="h-16 w-16 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400 mb-4 border border-rose-500/20">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-bold mb-1 text-slate-100">Acceso Restringido</h1>
        <p className="text-muted-foreground max-w-sm text-xs">
          No tienes los privilegios necesarios para visualizar el tablero de control de esta sucursal.
          Por favor, selecciona un módulo diferente en el menú lateral.
        </p>
      </div>
    );
  }

  return (
    <>
    <InicioMovil metrics={metrics} topTurno={topTurno} topSemana={topSemana} topMes={topMes} />
    <div className="hidden md:block space-y-6 animate-in fade-in duration-300">
      <EncabezadoAcento
        titulo="Resumen de sucursal"
        descripcion="Control operativo, financiero y métricas de rendimiento del turno actual."
        icono={Home}
      />
      <EstiloTablero d={dashboard} tipo="apiladas" />
    </div>
    </>
  );
}
