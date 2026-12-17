'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { ChevronRight, Search, FileClock, History, Plus } from '@/components/movil/iconos';
import { Users, Coins, CreditCard, ShoppingBag } from '@/components/movil/iconos';
import { formatDistanceToNowStrict } from 'date-fns';
import { es } from 'date-fns/locale';
import { q } from '@/components/movil/filas';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { TrasladoClienteMovil } from './traslado-cliente-movil';
import { TrasladoSucursalMovil } from './traslado-sucursal-movil';
import { fecha, type V } from './comun';
import { VentaMovil } from './venta-movil';
import { CuentaMovil } from './cuenta-movil';
import { FilaCuenta } from './fila-cuenta-movil';
import { accion, Movimientos, tipo } from './movimientos-movil';
import { HojaHistorialVentas } from './historial-ventas-movil';
import { BUSCADOR } from '@/components/movil/campos';

/**
 * Ventas en el teléfono (modo claro, estilo iOS). El centro son las cuentas abiertas de los clientes: se ven con su
 * saldo, se abren en una hoja para cobrar o agregar, y "Nueva venta" queda siempre a mano sobre la barra inferior.
 */
export function VentasMovil({ v }: { v: V }) {
  const s = v.accountsProps.state, a = v.accountsProps.actions;
  const [ventaAbierta, setVentaAbierta] = useState(false);
  const [cuentaId, setCuentaId] = useState<string | null>(null);
  const [movimientos, setMovimientos] = useState(false);
  const [historial, setHistorial] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [agrupar, setAgrupar] = useState(false);
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const todas = useMemo(() => [...s.ventasPendientes, ...s.ventasACredito], [s.ventasPendientes, s.ventasACredito]);
  const cuenta = cuentaId ? todas.find((x) => x.id === cuentaId) ?? null : null;
  // Si la cuenta se liquidó (ya no está en ninguna lista), su hoja se cierra sola.
  useEffect(() => { if (cuentaId && !cuenta && !v.cargando) setCuentaId(null); }, [cuentaId, cuenta, v.cargando]);

  const f = s.filtroCuentas.trim().toLowerCase();
  // Al buscar se busca en abiertas y en crédito a la vez; sin búsqueda manda la pestaña.
  const credito = !buscando && s.vistaCuentas === 'credito';
  const lista = buscando ? todas : credito ? s.ventasACredito : s.ventasPendientes;
  const filtradas = f ? lista.filter((x) => x.nombreCliente.toLowerCase().includes(f) || String(x.idVenta).includes(f)) : lista;
  const total = (l: Venta[]) => l.reduce((t, x) => t + (x.saldo || 0), 0);
  const saldoMonedas = (l: Venta[]) => l.reduce((t, x) => t + (x.detalles || []).filter((i) => i.esVirtual).reduce((a, i) => a + (i.saldo || 0), 0), 0);
  // Lo que el cliente debe fuera de esta cuenta, separado en crédito propio y saldo trasladado (por artículo o la cuenta entera).
  const deudaDe = (id: string) => s.ventasACredito.filter((x) => x.clienteId === id).reduce((t, x) => {
    const saldo = x.saldo || 0;
    const porArticulo = (x.detalles || []).filter((d) => d.esTrasladoCuenta).reduce((a, d) => a + (d.saldo || 0), 0);
    const tras = Math.min(saldo, porArticulo > 0 ? porArticulo : x.esTrasladoCuenta ? saldo : 0);
    return { credito: t.credito + saldo - tras, traslado: t.traslado + tras };
  }, { credito: 0, traslado: 0 });
  // Sucursal de donde vino un traslado: la de la cuenta o, si se trasladaron artículos, la del primero.
  const origenDe = (x: Venta) => x.sucursalOrigenNombre || x.detalles?.find((d) => d.esTrasladoCuenta && d.sucursalOrigenNombre)?.sucursalOrigenNombre;
  const ua = v.ultimaAccion;

  const filaProps = { ultimaId: s.ultimaCuentaModificadaId, buscando, deudaDe, origenDe, onAbrir: setCuentaId };
  // Al buscar con "Agrupar": una fila por cliente con su total; al tocarla se despliegan sus cuentas.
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
    }).sort((p, q2) => (q2.nCredito ? 1 : 0) - (p.nCredito ? 1 : 0) || q2.total - p.total);
  }, [filtradas]);
  const alternar = (k: string) => setAbiertos((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const editar = (x: Venta) => { setCuentaId(null); a.manejarClickEditar(x); setVentaAbierta(true); };

  return (
    <div
      style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(
        fuenteTexto.variable,
        '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 text-[#14284B] antialiased',
        ua && !buscando ? 'pb-[12.5rem]' : 'pb-[9.5rem]',
      )}
    >
      {/* Diseño B: título con lupa, historial y Nueva; selector en píldora; la cifra grande de la pestaña; las cuentas
          con icono gris (como el menú) y, al final, el último movimiento. */}
      <div className="flex items-center gap-2">
        <h1 className={cn(TITULO, 'flex-1')}>Ventas</h1>
        <button type="button" onClick={() => setBuscando(true)} aria-label="Buscar cuenta" className="h-10 w-10 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]">
          <Search className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </button>
        <button type="button" onClick={() => setHistorial(true)} aria-label="Historial de ventas" className="h-10 w-10 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]">
          <History className="h-[19px] w-[19px]" strokeWidth={1.9} />
        </button>
        <button type="button" onClick={() => setVentaAbierta(true)} aria-label="Nueva venta"
          className="h-10 pl-3 pr-4 rounded-full bg-[#0B7C77] text-white text-[15px] font-bold inline-flex items-center gap-1 active:scale-[0.97] transition">
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} /> Nueva
        </button>
      </div>

      {buscando ? (
        <>
          <div className="mt-4 flex items-center gap-3">
            <label className={cn(BUSCADOR, 'flex-1')}>
              <Search className="h-[18px] w-[18px] shrink-0 text-[#8A97AB]" />
              <input autoFocus value={s.filtroCuentas} onChange={(e) => a.setFiltroCuentas(e.target.value)} placeholder="Cliente o número de cuenta" aria-label="Buscar cuenta"
                enterKeyHint="search" className="flex-1 min-w-0 bg-transparent outline-none text-[16px] placeholder:text-[#8A97AB]" />
            </label>
            <button type="button" onClick={() => { a.setFiltroCuentas(''); setBuscando(false); }} className="text-[15px] font-semibold text-[#0B7C77] active:opacity-60">Cancelar</button>
          </div>
          {!v.cargando && filtradas.length > 0 && (() => {
            const abiertasF = filtradas.filter((x) => x.estado !== 'credito');
            const creditoF = filtradas.filter((x) => x.estado === 'credito');
            const soloCredito = abiertasF.length === 0 && creditoF.length > 0;
            const mixto = abiertasF.length > 0 && creditoF.length > 0;
            const monedasF = saldoMonedas(filtradas);
            return (
              <div className="mt-3">
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] text-[#5A6B85]">
                      Total en {filtradas.length} {filtradas.length === 1 ? 'cuenta' : 'cuentas'}
                    </p>
                    <p className={cn('text-[32px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]', soloCredito && 'text-[#B26A00]')}>
                      {q(total(filtradas))}
                    </p>
                  </div>
                  <button type="button" onClick={() => setAgrupar(!agrupar)} aria-pressed={agrupar}
                    className={cn('shrink-0 mb-1 h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[14px] font-semibold transition', agrupar ? 'bg-[#0B7C77] text-white' : 'bg-[#F1F4F8] text-[#14284B] active:bg-[#E3E8F0]')}>
                    <Users className="h-4 w-4" />Por cliente
                  </button>
                </div>
                {/* De ese total, cuánto es de monedas (enteras) y cuánto de consumo. */}
                <p className="mt-1 flex items-center gap-3 text-[14px] font-semibold tabular-nums">
                  <span className="flex items-center gap-1.5" aria-label="Monedas"><Coins className="h-4 w-4 text-[#B26A00]" />Q{Math.round(monedasF)}<span className="font-normal text-[#5A6B85]">monedas</span></span>
                  <span className="flex items-center gap-1.5" aria-label="Consumo"><ShoppingBag className="h-4 w-4 text-[#0B7C77]" />{q(Math.max(0, total(filtradas) - monedasF))}<span className="font-normal text-[#5A6B85]">consumo</span></span>
                </p>
                {mixto && (
                  <p className="mt-0.5 text-[12.5px] text-[#5A6B85] tabular-nums">
                    Abiertas <b className="text-[#14284B]">{q(total(abiertasF))}</b> · Crédito <b className="text-[#B26A00]">{q(total(creditoF))}</b>
                  </p>
                )}
              </div>
            );
          })()}
        </>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
            {([['pendientes', 'Abiertas', s.ventasPendientes], ['credito', 'Crédito', s.ventasACredito]] as const).map(([id, t, l]) => {
              const activo = s.vistaCuentas === id;
              return (
                <button key={id} type="button" onClick={() => a.setVistaCuentas(id)}
                  className={cn('h-9 rounded-full inline-flex items-center justify-center gap-2 text-[14.5px] font-semibold transition', activo ? 'bg-white text-[#14284B] shadow-[0_1px_3px_rgba(20,40,75,0.12)]' : 'text-[#5A6B85]')}>
                  {t}
                  <span className={cn('min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black', activo ? 'bg-[#14284B] text-white' : 'bg-[#DCE3EE] text-[#5A6B85]')}>{l.length}</span>
                </button>
              );
            })}
          </div>
          {/* El total y, a su lado, cuánto de ese saldo es de monedas (enteras) y cuánto de consumo. */}
          {(() => {
            const monedas = saldoMonedas(lista);
            const consumo = Math.max(0, total(lista) - monedas);
            return (
              <div className="mt-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13.5px] text-[#5A6B85]">{credito ? 'Deuda en cuentas a crédito' : 'Por cobrar en cuentas abiertas'}</p>
                  <p className={cn('text-[40px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]', credito && 'text-[#B26A00]')}>{q(total(lista))}</p>
                </div>
                <div className="shrink-0 pb-1 space-y-1 text-[14px] font-semibold tabular-nums text-right">
                  <p className="flex items-center justify-end gap-1.5" aria-label="Monedas"><Coins className="h-4 w-4 text-[#B26A00]" />Q{Math.round(monedas)}</p>
                  <p className="flex items-center justify-end gap-1.5" aria-label="Consumo"><ShoppingBag className="h-4 w-4 text-[#0B7C77]" />{q(consumo)}</p>
                </div>
              </div>
            );
          })()}
        </>
      )}

      <h3 className="mt-4 pb-0.5 text-[13px] font-medium text-[#5A6B85]">{buscando ? (f ? 'Resultados' : 'Todas las cuentas') : 'Cuentas'}</h3>
      {v.cargando ? (
        <EsqueletoLista className="mt-1" />
      ) : filtradas.length === 0 ? (
        <Vacio icono={FileClock} titulo={f ? 'Ninguna cuenta coincide' : credito ? 'Nadie debe en crédito' : 'No hay cuentas abiertas'}
          texto={!f && !credito ? 'Toque Nueva para abrir la primera.' : undefined} />
      ) : (
        <div className="-mx-5">
          {buscando && agrupar ? grupos.map((g) => {
            const abierto = abiertos.has(g.k);
            return (
              <div key={g.k} className={cn(abierto && 'bg-[#F7F9FC]')}>
                <button type="button" onClick={() => alternar(g.k)} aria-expanded={abierto} className="w-full flex items-center gap-4 px-5 py-3 text-left active:bg-[#F4F7FB]">
                  <ChevronRight className={cn('h-5 w-5 shrink-0 text-[#5A6B85] transition-transform', abierto && 'rotate-90')} />
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[16px] font-semibold truncate">{g.nombre}</span>
                    <span className="block text-[13px] text-[#8A97AB] mt-0.5">
                      {[g.nCredito && `${g.nCredito} a crédito`, g.nAbiertas && `${g.nAbiertas} ${g.nAbiertas === 1 ? 'abierta' : 'abiertas'}`].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {/* Total del cliente y, debajo, cuánto es de monedas (enteras) y cuánto de consumo. */}
                  <span className="shrink-0 text-right leading-tight">
                    <span className={cn('block text-[16px] font-bold tabular-nums', g.nCredito > 0 && 'text-[#B26A00]')}>{q(g.total)}</span>
                    <span className="mt-1 flex items-center justify-end gap-2 text-[12.5px] font-semibold tabular-nums text-[#5A6B85]">
                      <span className="flex items-center gap-1" aria-label="Monedas"><Coins className="h-3.5 w-3.5 text-[#B26A00]" />Q{Math.round(g.monedas)}</span>
                      <span className="flex items-center gap-1" aria-label="Consumo"><ShoppingBag className="h-3.5 w-3.5 text-[#0B7C77]" />{q(Math.max(0, g.total - g.monedas))}</span>
                    </span>
                  </span>
                </button>
                {abierto && <div className="pl-6">{g.cuentas.map((x) => <FilaCuenta key={x.id} {...filaProps} x={x} />)}</div>}
              </div>
            );
          }) : filtradas.map((x) => <FilaCuenta key={x.id} {...filaProps} x={x} />)}
        </div>
      )}

      {/* Fijado al final de la pantalla, justo encima de la barra inferior, sin verse afectado por el scroll. */}
      {ua && !buscando && (() => {
        const entra = ua.tipo === 'pago' || ua.tipo === 'abono';
        const I = /crédito/i.test(ua.titulo) ? CreditCard : tipo(ua.tipo)[0];
        return (
          <section className="fixed inset-x-0 z-30 bottom-[calc(4rem+env(safe-area-inset-bottom))] bg-white px-5 pb-3">
            <div className="flex items-baseline justify-between pb-0.5 border-t border-[#EEF1F6] pt-3">
              <h3 className="text-[13px] font-medium text-[#5A6B85]">Último movimiento</h3>
              <button type="button" onClick={() => setMovimientos(true)} className="text-[13.5px] font-semibold text-[#0B7C77] active:opacity-60">Ver todos</button>
            </div>
            <button type="button" onClick={() => setMovimientos(true)} className="w-full flex items-center gap-4 py-3 text-left active:opacity-60">
              <I className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{accion(ua)}</span>
                <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">
                  {[ua.clienteNombre, ua.idVenta ? `#${ua.idVenta}` : null, formatDistanceToNowStrict(fecha(ua.fecha), { locale: es, addSuffix: true })].filter(Boolean).join(' · ')}
                </span>
              </span>
              {ua.montoTotal ? <span className={cn('text-[15.5px] font-bold tabular-nums', entra && 'text-[#1F8A4C]')}>{entra ? '+' : ''}{q(ua.montoTotal)}</span> : null}
            </button>
          </section>
        );
      })()}

      <VentaMovil v={v} abierta={ventaAbierta} onCerrar={() => setVentaAbierta(false)} />
      <CuentaMovil v={v} venta={cuenta} onCerrar={() => setCuentaId(null)} onAgregar={editar}
        onTrasladar={(x) => { setCuentaId(null); a.abrirDialogoTraslado(x); }} onSucursal={(x) => { setCuentaId(null); a.abrirDialogoTrasladoSucursal(x); }} />
      <HojaHistorialVentas open={historial} onOpenChange={setHistorial} />
      <Movimientos abierta={movimientos} onCerrar={() => setMovimientos(false)} lista={v.ultimosMovimientos} />

      <TrasladoClienteMovil {...v.trasladoProps} />
      {v.dialogsProps.state.sucursalId && (
        <TrasladoSucursalMovil open={!!v.dialogsProps.state.dialogoTrasladoSucursalAbierto} onOpenChange={v.dialogsProps.actions.setDialogoTrasladoSucursalAbierto}
          venta={v.dialogsProps.state.ventaParaTrasladoSucursal ?? null} sucursalActualId={v.dialogsProps.state.sucursalId}
          procesando={!!v.dialogsProps.state.procesandoTrasladoSucursal} onConfirmar={v.dialogsProps.actions.manejarConfirmarTrasladoSucursal} />
      )}
    </div>
  );
}
