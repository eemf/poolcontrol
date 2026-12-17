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

// Colores de los gráficos: la paleta del modo oscuro si está activo, si no la clara.
const C = {
  acento: 'var(--mo-acento, #0B7C77)', verde: 'var(--mo-verde, #1F8A4C)', ambar: 'var(--mo-ambar, #B26A00)',
  rojo: 'var(--mo-rojo, #C0392B)', violeta: 'var(--mo-violeta, #6B4FBB)', gris: 'var(--mo-texto-3, #8A97AB)',
  pista: 'var(--mo-elevado, #E3E8F0)',
};
const TARJETA = 'rounded-2xl bg-[#F4F7FB] p-4';
const ETIQUETA = 'text-[13px] font-semibold text-[#5A6B85]';
const pct = (a: number, b: number) => (b > 0 ? Math.min(100, Math.max(0, (a / b) * 100)) : 0);

/** Barra horizontal fina con su pista. */
function Barra({ valor, color, alto = 'h-2' }: { valor: number; color: string; alto?: string }) {
  return (
    <div className={cn('w-full rounded-full overflow-hidden', alto)} style={{ background: C.pista }}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${valor}%`, background: color }} />
    </div>
  );
}

/** Anillo de progreso con el texto al centro. */
function Anillo({ valor, color, children }: { valor: number; color: string; children: React.ReactNode }) {
  return (
    <div className="relative h-[88px] w-[88px] shrink-0 rounded-full grid place-items-center"
      style={{ background: `conic-gradient(${color} ${valor * 3.6}deg, ${C.pista} 0)` }}>
      <div className="absolute inset-[9px] rounded-full bg-[#F4F7FB]" />
      <div className="relative text-center leading-none">{children}</div>
    </div>
  );
}

/** Inicio del panel maestro en el teléfono: ingreso, sucursales, usuarios, planes y vencimientos en gráficos. */
export function InicioMaestroMovil({ m }: { m: M }) {
  const router = useRouter();
  const tema = useTemaMovil();
  const salir = async () => {
    try { sessionStorage.removeItem(SESION_ACTIVA_KEY); await signOut(getAuth()); } finally { router.push('/login'); }
  };
  const ir = () => router.push('/admin-success/suscripciones');
  const atencion = m.detalle.filter((d) => !d.activa || (d.diasRestantes !== null && d.diasRestantes <= 5));
  const cobrado = pct(m.mrrActivo, m.mrrPotencial);
  const activas = pct(m.sucursalesActivas, m.totalSucursales);
  const planes: [string, number, string][] = [
    ['Pro', m.planesCount.Pro, C.acento], ['Premium', m.planesCount.Premium, C.violeta], ['Básico', m.planesCount['Básico'], C.gris],
  ];
  const totalPlanes = planes.reduce((t, [, n]) => t + n, 0);
  const maxUsuarios = Math.max(1, ...m.detalle.map((d) => d.userCount ?? 0));
  // Vencimientos: primero lo vencido o por vencer; la barra mide los días que quedan sobre un mes.
  const porVencer = [...m.detalle].sort((a, b) => (a.diasRestantes ?? 999) - (b.diasRestantes ?? 999));

  const fila = (d: SucursalMetricaItem) => {
    const [texto, color] = estadoSucursal({ ...d, tecnica: d.sucursal.suscripcion?.motivoSuspension === 'tecnico' });
    const dias = d.diasRestantes ?? 0;
    const tinta = !d.activa || d.suspendida ? C.rojo : dias <= 5 ? C.ambar : C.verde;
    return (
      <button key={d.sucursal.id} type="button" onClick={ir} className="w-full py-3 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
        <span className="flex-1 min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{d.sucursal.nombre}</span>
            <span className={cn('text-[12.5px] font-semibold shrink-0', color)}>{texto}</span>
          </span>
          <span className="mt-1.5 flex items-center gap-2">
            <Barra valor={d.activa ? pct(dias, 30) : 100} color={tinta} alto="h-1.5" />
            <span className="w-[4.5rem] shrink-0 text-right text-[11.5px] text-[#8A97AB] tabular-nums">
              {d.diasRestantes === null ? 'Sin fecha' : dias >= 0 ? `${dias} ${dias === 1 ? 'día' : 'días'}` : 'Vencida'}
            </span>
          </span>
        </span>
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
          {/* Ingreso mensual: lo que pagan las activas frente a lo que pagarían todas. */}
          <section className={cn(TARJETA, 'mt-4')}>
            <p className={ETIQUETA}>Ingreso mensual</p>
            <p className="mt-1 text-[34px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{q(m.mrrActivo)}</p>
            <div className="mt-3"><Barra valor={cobrado} color={C.acento} /></div>
            <p className="mt-2 text-[12.5px] text-[#5A6B85] tabular-nums">
              {m.mrrPotencial > m.mrrActivo ? `${Math.round(cobrado)}% de ${q(m.mrrPotencial)} si todas estuvieran activas` : 'Todas las suscripciones están cobrando'}
            </p>
          </section>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <section className={cn(TARJETA, 'flex flex-col items-center gap-2')}>
              <p className={cn(ETIQUETA, 'self-start')}>Sucursales</p>
              <Anillo valor={activas} color={atencion.length ? C.ambar : C.verde}>
                <span className="block text-[22px] font-extrabold tabular-nums">{m.sucursalesActivas}</span>
                <span className="block mt-1 text-[11px] text-[#8A97AB]">de {m.totalSucursales}</span>
              </Anillo>
              <p className="text-[12.5px] text-[#5A6B85]">{m.sucursalesActivas === 1 ? 'activa' : 'activas'}</p>
            </section>

            {/* Usuarios: el total y una columna por sucursal. */}
            <section className={cn(TARJETA, 'flex flex-col')}>
              <p className={ETIQUETA}>Usuarios</p>
              <p className="mt-1 text-[28px] font-extrabold leading-none tabular-nums">{m.loadingUsuarios ? '…' : m.totalUsuarios}</p>
              <div className="mt-auto pt-3 flex items-end gap-1.5 h-[64px]">
                {m.detalle.map((d) => (
                  <div key={d.sucursal.id} title={`${d.sucursal.nombre}: ${d.userCount ?? 0}`} className="flex-1 rounded-t-md transition-[height] duration-700"
                    style={{ height: `${Math.max(6, pct(d.userCount ?? 0, maxUsuarios))}%`, background: (d.userCount ?? 0) ? C.acento : C.pista }} />
                ))}
              </div>
              <p className="mt-1.5 text-[11.5px] text-[#8A97AB]">Por sucursal</p>
            </section>
          </div>

          {/* Planes: una barra repartida por plan con su leyenda. */}
          <section className={cn(TARJETA, 'mt-3')}>
            <p className={ETIQUETA}>Planes</p>
            <div className="mt-3 flex h-3 rounded-full overflow-hidden gap-[3px]" style={{ background: totalPlanes ? undefined : C.pista }}>
              {planes.filter(([, n]) => n).map(([t, n, c]) => <div key={t} style={{ width: `${pct(n, totalPlanes)}%`, background: c }} />)}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {planes.map(([t, n, c]) => (
                <div key={t} className="flex items-center gap-1.5 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: c }} />
                  <span className="text-[13px] text-[#5A6B85] truncate">{t}</span>
                  <span className="ml-auto text-[14px] font-bold tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-6 flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold">Vencimientos</h2>
            <span className={cn('text-[13px] font-semibold', atencion.length ? 'text-[#B26A00]' : 'text-[#1F8A4C]')}>
              {atencion.length ? `${atencion.length} ${atencion.length === 1 ? 'requiere' : 'requieren'} atención` : 'Todas al día'}
            </span>
          </div>
          <div className="divide-y divide-[#EEF1F6]">{porVencer.map(fila)}</div>
        </>
      )}
    </RaizMaestro>
  );
}
