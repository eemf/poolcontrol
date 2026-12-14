import React from 'react';
import { cn } from '@/lib/utils';

/*
 * Esqueletos de carga del teléfono: la forma de lo que va a aparecer, latiendo suave, en lugar de un círculo girando.
 * La clase `esqueleto` toma su color de la paleta oscura estándar en modo oscuro (movil-oscuro.css).
 */

/** Bloque base. */
export function Esqueleto({ className }: { className?: string }) {
  return <span aria-hidden className={cn('esqueleto block rounded-full bg-[#EEF2F7] animate-pulse', className)} />;
}

const ANCHOS = ['w-[62%]', 'w-[48%]', 'w-[70%]', 'w-[55%]', 'w-[40%]', 'w-[66%]'];

/** Lista de filas (título, línea secundaria y valor a la derecha), como las listas de las páginas. */
export function EsqueletoLista({ filas = 7, avatar, className }: { filas?: number; avatar?: boolean; className?: string }) {
  return (
    <div role="status" aria-label="Cargando" className={cn('divide-y divide-[#EEF1F6]', className)}>
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="py-3 flex items-center gap-3">
          {avatar && <Esqueleto className="h-10 w-10 shrink-0" />}
          <span className="flex-1 min-w-0 space-y-2">
            <Esqueleto className={cn('h-3.5', ANCHOS[i % ANCHOS.length])} />
            <Esqueleto className="h-2.5 w-[30%]" />
          </span>
          <Esqueleto className="h-3.5 w-14 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/** Cuadrícula de tarjetas (mesas, máquinas). */
export function EsqueletoTarjetas({ n = 6, className }: { n?: number; className?: string }) {
  return (
    <div role="status" aria-label="Cargando" className={cn('grid grid-cols-2 gap-3', className)}>
      {Array.from({ length: n }, (_, i) => <Esqueleto key={i} className="h-28 rounded-[18px]" />)}
    </div>
  );
}

/** Pantallas de resumen (cuadres, monitoreo): cifras arriba y bloques debajo. */
export function EsqueletoResumen({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Cargando" className={cn('space-y-4', className)}>
      <Esqueleto className="h-[72px] rounded-[16px]" />
      <div className="grid grid-cols-2 gap-3">
        <Esqueleto className="h-16 rounded-[16px]" />
        <Esqueleto className="h-16 rounded-[16px]" />
      </div>
      <EsqueletoLista filas={5} />
    </div>
  );
}

/**
 * Pantalla de carga general (al abrir la app, entrar o cambiar de sucursal). En el teléfono: el esqueleto de una
 * página (título, control segmentado y lista) sobre el fondo del modo elegido. En la computadora: el círculo de siempre.
 */
export function PantallaCarga() {
  return (
    <>
      <div role="status" aria-label="Cargando" className="md:hidden fixed inset-0 z-[60] bg-white px-5 pt-5 overflow-hidden">
        <div className="flex items-center gap-2">
          <Esqueleto className="h-8 w-40 rounded-[10px]" />
          <span className="flex-1" />
          <Esqueleto className="h-9 w-9" />
          <Esqueleto className="h-9 w-20" />
        </div>
        <Esqueleto className="mt-5 h-11 w-full" />
        <EsqueletoLista filas={9} className="mt-3" />
      </div>
      <div className="hidden md:flex h-screen items-center justify-center bg-background">
        <span className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    </>
  );
}
