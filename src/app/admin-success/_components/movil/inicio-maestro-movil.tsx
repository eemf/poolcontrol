'use client';

import { EsqueletoResumen } from '@/components/movil/esqueleto';
import React from 'react';
import { useRouter } from 'next/navigation';
import { getAuth, signOut } from 'firebase/auth';
import { ChevronRight, LogOut, Moon, Sun } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { BotonIcono } from '@/components/movil/lupa';
import { useTemaMovil } from '@/hooks/use-tema-movil';
import { SESION_ACTIVA_KEY } from '@/firebase/provider';
import { RaizMaestro, BarraTitulo } from './comun-maestro';
import type { useDashboardMaestro, SucursalMetricaItem } from '../../_hooks/use-dashboard-maestro';
import { LISTA } from '@/components/movil/campos';

type M = ReturnType<typeof useDashboardMaestro>;

/** Cómo está la suscripción de una sucursal, en palabras y con su color. */
export function estadoSucursal(d: Pick<SucursalMetricaItem, 'activa' | 'suspendida' | 'diasRestantes'> & { tecnica?: boolean }): [string, string] {
  if (d.suspendida) return [d.tecnica ? 'Falla técnica' : 'Suspendida', 'text-[#C0392B]'];
  if (!d.activa) {
    const dias = d.diasRestantes !== null && d.diasRestantes < 0 ? -d.diasRestantes : null;
    return [dias ? `Vencida hace ${dias} ${dias === 1 ? 'día' : 'días'}` : 'Vencida', 'text-[#C0392B]'];
  }
  if (d.diasRestantes !== null && d.diasRestantes <= 5) return [d.diasRestantes === 0 ? 'Vence hoy' : `Vence en ${d.diasRestantes} ${d.diasRestantes === 1 ? 'día' : 'días'}`, 'text-[#B26A00]'];
  return ['Al día', 'text-[#1F8A4C]'];
}

/** Inicio del panel maestro en el teléfono: resumen corto, sucursales que requieren atención y la lista completa. */
export function InicioMaestroMovil({ m }: { m: M }) {
  const router = useRouter();
  const tema = useTemaMovil();
  const salir = async () => {
    try { sessionStorage.removeItem(SESION_ACTIVA_KEY); await signOut(getAuth()); } finally { router.push('/login'); }
  };
  const atencion = m.detalle.filter((d) => !d.activa || (d.diasRestantes !== null && d.diasRestantes <= 5));
  const ir = () => router.push('/admin-success/suscripciones');

  const resumen: [string, string][] = [
    ['Sucursales', `${m.sucursalesActivas} de ${m.totalSucursales} activas`],
    ['Usuarios', m.loadingUsuarios ? '…' : String(m.totalUsuarios)],
    ['Ingreso mensual', q(m.mrrActivo)],
    ['Planes', `Pro ${m.planesCount.Pro} · Premium ${m.planesCount.Premium} · Básico ${m.planesCount['Básico']}`],
  ];

  const fila = (d: SucursalMetricaItem) => {
    const [texto, color] = estadoSucursal({ ...d, tecnica: d.sucursal.suscripcion?.motivoSuspension === 'tecnico' });
    const usuarios = d.userCount === null ? '' : ` · ${d.userCount} ${d.userCount === 1 ? 'usuario' : 'usuarios'}`;
    return (
      <button key={d.sucursal.id} type="button" onClick={ir} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
        <span className="flex-1 min-w-0 leading-tight">
          <span className="block text-[15.5px] font-semibold truncate">{d.sucursal.nombre}</span>
          <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{d.sucursal.suscripcion?.plan || 'Sin plan'}{usuarios}</span>
        </span>
        <span className={cn('text-[13px] font-semibold shrink-0', color)}>{texto}</span>
        <ChevronRight className="h-4 w-4 text-[#B7C1D1] shrink-0" />
      </button>
    );
  };

  return (
    <RaizMaestro>
      <BarraTitulo titulo="Panel maestro">
        <BotonIcono icono={tema.oscuro ? Sun : Moon} etiqueta={tema.oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} onClick={() => tema.cambiar(!tema.oscuro)} />
        <BotonIcono icono={LogOut} etiqueta="Cerrar sesión" onClick={salir} />
      </BarraTitulo>

      {m.isLoading ? <EsqueletoResumen className="mt-4" /> : (
        <>
          <div className={cn('mt-4', LISTA)}>
            {resumen.map(([k, v]) => (
              <div key={k} className="px-4 py-3 flex items-center gap-3">
                <span className="text-[14.5px] text-[#5A6B85] shrink-0">{k}</span>
                <span className="flex-1 text-right text-[14.5px] font-semibold tabular-nums truncate">{v}</span>
              </div>
            ))}
          </div>

          <h2 className="mt-6 text-[13px] font-semibold text-[#5A6B85]">Requieren atención</h2>
          {atencion.length === 0
            ? <p className="mt-1 text-[14px] text-[#8A97AB]">Todas las sucursales están al día.</p>
            : <div className="divide-y divide-[#EEF1F6]">{atencion.map(fila)}</div>}

          <h2 className="mt-6 text-[13px] font-semibold text-[#5A6B85]">Todas las sucursales</h2>
          <div className="divide-y divide-[#EEF1F6]">{m.detalle.map(fila)}</div>
        </>
      )}
    </RaizMaestro>
  );
}
