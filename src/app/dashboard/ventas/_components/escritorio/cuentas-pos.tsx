'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, Coins, CreditCard, FileClock, Search, ShoppingBag, Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { BLANCO, Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { FilaCuenta, type Deuda } from './fila-cuenta';
import { UltimoMovimiento } from './ultima-operacion';
import type { MovimientoRecientePOS } from '../../_types/movimiento-pos';
import type { V } from './comun';

type P = V['accountsProps'];
const total = (l: Venta[]) => l.reduce((t, x) => t + (x.saldo || 0), 0);
const saldoMonedas = (l: Venta[]) => l.reduce((t, x) => t + (x.detalles || []).filter((i) => i.esVirtual).reduce((a, i) => a + (i.saldo || 0), 0), 0);

/** Cuentas con el diseño móvil: pestañas Abiertas/Crédito, la cifra grande con monedas y consumo, y la lista plana. */
export function CuentasPOS({ p, ultima, onMovimientos }: { p: P; ultima: MovimientoRecientePOS | null; onMovimientos: () => void }) {
  const { state: s, actions: a, refs } = p;
  const [abierta, setAbierta] = useState<string | null>(null);
  const [agrupar, setAgrupar] = useState(false);
  const [grupoAbierto, setGrupoAbierto] = useState<Set<string>>(new Set());
  const [buscar, setBuscar] = useState(false);
  const f = s.filtroCuentas.trim().toLowerCase();
  const buscando = buscar || !!f;
  const cerrarBuscar = () => { a.setFiltroCuentas(''); setBuscar(false); };
  // Al buscar se busca en abiertas y en crédito a la vez; sin búsqueda manda la pestaña.
  const credito = !buscando && s.vistaCuentas === 'credito';
  const lista = buscando ? [...s.ventasPendientes, ...s.ventasACredito] : credito ? s.ventasACredito : s.ventasPendientes;
  const filtradas = f ? lista.filter((x) => x.nombreCliente.toLowerCase().includes(f) || String(x.idVenta).includes(f)) : lista;
  // Lo que el cliente debe fuera de esta cuenta, separado en crédito propio y saldo trasladado.
  const deudaDe = (id: string): Deuda => s.ventasACredito.filter((x) => x.clienteId === id).reduce((t, x) => {
    const saldo = x.saldo || 0;
    const porArticulo = (x.detalles || []).filter((d) => d.esTrasladoCuenta).reduce((acc, d) => acc + (d.saldo || 0), 0);
    const tras = Math.min(saldo, porArticulo > 0 ? porArticulo : x.esTrasladoCuenta ? saldo : 0);
    return { credito: t.credito + saldo - tras, traslado: t.traslado + tras };
  }, { credito: 0, traslado: 0 });
  const origenDe = (x: Venta) => x.sucursalOrigenNombre || x.detalles?.find((d) => d.esTrasladoCuenta && d.sucursalOrigenNombre)?.sucursalOrigenNombre;
  const monedas = saldoMonedas(filtradas);
  const soloCredito = buscando && filtradas.length > 0 && filtradas.every((x) => x.estado === 'credito');
  // Al buscar con «Por cliente»: una fila por cliente con su total; al tocarla se despliegan sus cuentas.
  const grupos = useMemo(() => {
    const m = new Map<string, { nombre: string; cuentas: Venta[] }>();
    for (const x of filtradas) {
      const k = x.clienteId && x.clienteId !== '0' ? x.clienteId : x.nombreCliente;
      const g = m.get(k) ?? { nombre: x.nombreCliente, cuentas: [] };
      g.cuentas.push(x); m.set(k, g);
    }
    return [...m.entries()].map(([k, g]) => {
      const cred = g.cuentas.filter((x) => x.estado === 'credito');
      // El total del cliente es solo lo de crédito; si no tiene crédito, se muestra lo abierto.
      const base = cred.length ? cred : g.cuentas;
      return { k, ...g, nCredito: cred.length, nAbiertas: g.cuentas.length - cred.length, total: total(base), monedas: saldoMonedas(base) };
    }).sort((x, y) => (y.nCredito ? 1 : 0) - (x.nCredito ? 1 : 0) || y.total - x.total);
  }, [filtradas]);
  const alternarGrupo = (k: string) => setGrupoAbierto((g) => { const n = new Set(g); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const fila = (x: Venta) => <FilaCuenta key={x.id} x={x} p={p} buscando={buscando} abierta={abierta === x.id} onAbrir={() => setAbierta((k) => (k === x.id ? null : x.id))} deudaDe={deudaDe} origenDe={origenDe} />;
  const tabs = [['pendientes', 'Abiertas', s.ventasPendientes.length], ['credito', 'Crédito', s.ventasACredito.length]] as const;

  return (
    <section className="flex flex-col gap-3 rounded-[22px] bg-[#1e1e1e] p-4 lg:h-[calc(100dvh-12.5rem)]">
      <div className="flex items-center gap-2">
        {buscando ? (
          <label className="relative block flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input ref={refs.filtroCuentasInputRef as React.RefObject<HTMLInputElement>} value={s.filtroCuentas} onChange={(e) => a.setFiltroCuentas(e.target.value)} placeholder="Cliente o número de cuenta" autoFocus
              onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cerrarBuscar(); } }}
              className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
          </label>
        ) : (
          <div role="tablist" className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
            {tabs.map(([id, t, n]) => {
              const on = s.vistaCuentas === id;
              return (
                <button key={id} role="tab" type="button" aria-selected={on} onClick={() => a.setVistaCuentas(id)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold', on ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>
                  {t}<span style={on ? undefined : BLANCO} className={cn('inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-black', on ? 'bg-white text-slate-950' : 'bg-slate-500')}>{n}</span>
                </button>
              );
            })}
          </div>
        )}
        <button type="button" onClick={() => (buscando ? cerrarBuscar() : setBuscar(true))} aria-label={buscando ? 'Cerrar búsqueda' : 'Buscar cuenta'} title={buscando ? 'Cerrar búsqueda' : 'Buscar cuenta'}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#252526] text-slate-300 hover:bg-[#313131]">
          {buscando ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </button>
      </div>

      {/* La cifra de la pestaña (o del resultado) y, a su lado, cuánto es de monedas (enteras) y cuánto de consumo. */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-[13px] text-slate-400">{buscando ? `Total en ${filtradas.length} ${filtradas.length === 1 ? 'cuenta' : 'cuentas'}` : credito ? 'Deuda en cuentas a crédito' : 'Por cobrar en cuentas abiertas'}</p>
          <p className={cn('text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em]', credito || soloCredito ? 'text-amber-400' : 'text-slate-50')}>{qq(total(filtradas))}</p>
        </div>
        {buscando && filtradas.length > 0 && (
          <button type="button" onClick={() => setAgrupar(!agrupar)} aria-pressed={agrupar} style={agrupar ? BLANCO : undefined}
            className={cn('mb-1 ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors', agrupar ? 'bg-sky-600' : 'bg-[#252526] text-slate-200 hover:bg-[#313131]')}>
            <Users className="h-4 w-4" />Por cliente
          </button>
        )}
        <div className="shrink-0 space-y-0.5 pb-1 text-right text-[13px] font-semibold tabular-nums text-slate-200">
          <p className="flex items-center justify-end gap-1.5" aria-label="Monedas"><Coins className="h-4 w-4 text-amber-400" />Q{Math.round(monedas)}</p>
          <p className="flex items-center justify-end gap-1.5" aria-label="Consumo"><ShoppingBag className="h-4 w-4 text-teal-400" />{qq(Math.max(0, total(filtradas) - monedas))}</p>
        </div>
      </div>

      <h3 className="px-1 text-[12.5px] font-medium text-slate-500">{buscando ? (f ? 'Resultados' : 'Todas las cuentas') : 'Cuentas'}</h3>
      {filtradas.length === 0 ? (
        <div className="flex min-h-[220px] flex-1 flex-col">
          <Ilustracion compacto icono={credito ? <CreditCard className="h-7 w-7" /> : <FileClock className="h-7 w-7" />} tono={credito ? 'amber' : 'sky'}
            titulo={f ? 'Ninguna cuenta coincide' : credito ? 'Nadie debe en crédito' : 'No hay cuentas abiertas'}
            texto={f ? `Nada coincide con «${s.filtroCuentas}».` : credito ? 'Las cuentas que pases a crédito aparecerán aquí.' : 'Guarda una venta para abrir la primera.'} />
        </div>
      ) : (
        <ul className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          {buscando && agrupar ? grupos.map((g) => {
            const on = grupoAbierto.has(g.k);
            return (
              <li key={g.k} className={cn('rounded-[18px]', on && 'bg-[#252526]/60')}>
                <button type="button" onClick={() => alternarGrupo(g.k)} aria-expanded={on} className="flex w-full items-center gap-4 rounded-[18px] px-4 py-3 text-left hover:bg-[#252526]">
                  <ChevronRight className={cn('h-5 w-5 shrink-0 text-slate-400 transition-transform', on && 'rotate-90')} />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[15px] font-semibold text-slate-100">{g.nombre}</span>
                    <span className="mt-0.5 block text-[12.5px] text-slate-500">{[g.nCredito && `${g.nCredito} a crédito`, g.nAbiertas && `${g.nAbiertas} ${g.nAbiertas === 1 ? 'abierta' : 'abiertas'}`].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="shrink-0 text-right leading-tight">
                    <span className={cn('block text-[15px] font-bold tabular-nums', g.nCredito > 0 ? 'text-amber-400' : 'text-slate-50')}>{qq(g.total)}</span>
                    <span className="mt-1 flex items-center justify-end gap-2 text-[12px] font-semibold tabular-nums text-slate-400">
                      <span className="flex items-center gap-1" aria-label="Monedas"><Coins className="h-3.5 w-3.5 text-amber-400" />Q{Math.round(g.monedas)}</span>
                      <span className="flex items-center gap-1" aria-label="Consumo"><ShoppingBag className="h-3.5 w-3.5 text-teal-400" />{qq(Math.max(0, g.total - g.monedas))}</span>
                    </span>
                  </span>
                </button>
                {on && <ul className="pl-6">{g.cuentas.map(fila)}</ul>}
              </li>
            );
          }) : filtradas.map(fila)}
        </ul>
      )}
      {ultima && !buscando && <UltimoMovimiento u={ultima} onAbrir={onMovimientos} />}
    </section>
  );
}
