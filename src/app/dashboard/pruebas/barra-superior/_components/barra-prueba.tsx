'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import { Banknote, Coins, CreditCard, Dices, LogOut } from 'lucide-react';
import { useDoc, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Sucursal } from '@/lib/tipos';
import { useSucursal } from '@/hooks/use-sucursal';
import { appVersion } from '@/lib/version';
import { BolaBillarIcon } from '@/components/comunes';
import { useDatosCaja } from '@/app/components/cash-display';
import QuickDispatchInput from '@/app/components/quick-dispatch-input';
import { UserNav } from '@/app/components/user-nav';

/** Un dato de caja: icono plano; su título arriba, la cifra y, si tiene, su detalle. */
function Dato({ I, color, valor, nombre, detalle, q }: { I: LucideIcon; color: string; valor: string; nombre: string; detalle?: [string, number][]; q?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <I className={`h-5 w-5 shrink-0 ${color}`} strokeWidth={1.8} />
      <div className="leading-tight">
        <p className="text-[11.5px] text-slate-500">{nombre}</p>
        <p className="text-[14px] font-bold tabular-nums text-slate-100">{valor}</p>
        {detalle?.some(([, v]) => v !== 0) && (
          <p className="whitespace-nowrap text-[11px] tabular-nums">
            {detalle.filter(([, v]) => v !== 0).map(([n, v], i) => (
              <span key={n} className="text-slate-300">{i > 0 && <span className="text-slate-600"> · </span>}{n} <b className="font-semibold">{q ? `Q${v.toFixed(0)}` : v.toFixed(0)}</b></span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}
const Divisor = () => <span aria-hidden className="h-9 w-px shrink-0 bg-[#3c3c3c]" />;

/** Copia de trabajo de la barra superior real; `simulado` reemplaza datos de caja para probar casos. */
export function BarraPrueba({ simulado }: { simulado?: Partial<ReturnType<typeof useDatosCaja>> }) {
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const { isAdmin } = useUser();
  const router = useRouter();
  const ref = useMemoFirebase(() => (firestore && sucursalId ? doc(firestore, 'sucursales', sucursalId) : null), [firestore, sucursalId]);
  const { data: sucursal } = useDoc<Sucursal>(ref);
  const c = { ...useDatosCaja(), ...simulado };
  const traga = sucursal?.features?.tragamonedas !== false;

  return (
    <header className="flex h-16 shrink-0 items-center gap-6 border-b border-[#2e2e2e] bg-[#1e1e1e] px-5">
      <Link href="/dashboard/configuraciones/acerca-de" title={`v${appVersion.version} (Build ${appVersion.build})`} className="flex shrink-0 items-center gap-3">
        <BolaBillarIcon className="h-9 w-9" />
        <span className="leading-tight">
          <span className="block text-[15px] font-bold text-slate-50">Pool Control</span>
          <span className="block max-w-[170px] truncate text-[12px] font-medium text-sky-400">{sucursal?.nombre || 'Cargando sucursal…'}</span>
        </span>
      </Link>
      <span aria-hidden className="h-9 w-px shrink-0 bg-[#3c3c3c]" />

      <div className="flex min-w-0 flex-1 items-center gap-5 overflow-x-auto hide-scrollbar">
        {c.cargando ? (
          <div className="h-9 w-80 animate-pulse rounded-full bg-[#252526]" />
        ) : (
          <>
            {traga && <>
              <Dato I={Dices} color="text-amber-400" valor={`${c.monedas} / ${c.monedasIniciales}`} nombre="Monedas"
                detalle={[['Debe', c.totalDeuda], ['Base', c.totalBase], ['Ext.', c.totalExtraccion]]} />
              <Divisor />
              <Dato I={Coins} color="text-amber-400" valor={`Q${c.totalVentasMonedas.toFixed(0)} / Q${c.efectivoAcumuladoMonedas.toFixed(0)}`} nombre="Venta de monedas" q
                detalle={[['Crédito', c.totalMonedasCredito], ['Tarjeta', c.acumuladoMonedasTarjeta], ['Traslado', c.acumuladoMonedasTraslado]]} />
              <Divisor />
            </>}
            <Dato I={Banknote} color="text-emerald-400" valor={`Q${c.totalEfectivo.toFixed(2)}`} nombre="Efectivo" />
            {c.totalVentasTarjeta > 0 && <>
              <Divisor />
              <Dato I={CreditCard} color="text-sky-400" valor={`Q${c.totalVentasTarjeta.toFixed(2)}`} nombre="Tarjeta" />
            </>}
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {sucursal?.features?.ventasRapidas !== false && <QuickDispatchInput opciones tragamonedas={traga} />}
        <UserNav />
        {isAdmin && sucursalId && (
          <button type="button" title="Salir al Panel Maestro" aria-label="Salir al Panel Maestro"
            onClick={() => { localStorage.removeItem('selectedSucursalId'); router.push('/admin-success'); }}
            className="grid h-9 w-9 place-items-center rounded-full text-rose-400 hover:bg-[#313131]">
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
    </header>
  );
}
