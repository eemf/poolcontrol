'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { ArrowRightLeft, ChevronRight, Search, FileClock, History, Plus } from '@/components/movil/iconos';
import { Coins, CreditCard, Gift, HandCoins, ReceiptText, ShoppingBag, Trash2, Wallet, XCircle, Zap, type LucideIcon as Icon } from '@/components/movil/iconos';
import { format, formatDistanceToNowStrict, isThisYear, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import type { MovimientoRecientePOS, TipoMovimientoPOS } from '../../_types/movimiento-pos';
import { TrasladoClienteMovil } from './traslado-cliente-movil';
import { TrasladoSucursalMovil } from './traslado-sucursal-movil';
import { cuando, fecha, PaginaHoja, type V } from './comun';
import { VentaMovil } from './venta-movil';
import { CuentaMovil } from './cuenta-movil';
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
            return (
              <div className="mt-3">
                <p className="text-[13px] text-[#5A6B85]">
                  Total en {filtradas.length} {filtradas.length === 1 ? 'cuenta' : 'cuentas'}
                </p>
                <p className={cn('text-[32px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]', soloCredito && 'text-[#B26A00]')}>
                  {q(total(filtradas))}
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
            const monedas = lista.reduce((t, x) => t + (x.detalles || []).filter((i) => i.esVirtual).reduce((a, i) => a + (i.saldo || 0), 0), 0);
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
          {filtradas.map((x) => {
            const nueva = !!s.ultimaCuentaModificadaId && (s.ultimaCuentaModificadaId === x.id || String(s.ultimaCuentaModificadaId) === String(x.idVenta));
            const esCredito = x.estado === 'credito';
            const deuda = !esCredito && !buscando ? deudaDe(x.clienteId) : { credito: 0, traslado: 0 };
            const extra = deuda.credito + deuda.traslado > 0.001;
            const traslado = x.esTrasladoCuenta || x.detalles?.some((i) => i.esTrasladoCuenta);
            const IconoCuenta = esCredito ? CreditCard : ReceiptText;
            // Monedas y consumo: lo que falta y lo ya abonado de cada parte; se muestra si hay monedas o algún abono.
            const partes = ([[true, 'Monedas', Coins, 'text-[#B26A00]'], [false, 'Consumo', ShoppingBag, 'text-[#0B7C77]']] as const).map(([virtual, nombre, I, color]) => {
              const items = (x.detalles || []).filter((i) => !!i.esVirtual === virtual);
              const total = items.reduce((t, i) => t + (i.subtotal || 0), 0), falta = items.reduce((t, i) => t + (i.saldo || 0), 0);
              return { nombre, I, color, total, abonado: Math.max(0, total - falta) };
            }).filter((p) => p.total > 0.001);
            const verPartes = partes.some((p) => p.nombre === 'Monedas') || partes.some((p) => p.abonado > 0.001);
            return (
              <button key={x.id} type="button" onClick={() => setCuentaId(x.id)} className={cn('w-full flex items-center gap-4 px-5 py-3 text-left active:bg-[#F4F7FB] transition-colors duration-700', nueva && 'bg-[#F2FAF9]')}>
                <IconoCuenta className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[16px] font-semibold truncate">{x.nombreCliente}</span>
                    {traslado && <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-[#6B4FBB]" aria-label="Traslado" />}
                    {nueva && <span className="shrink-0 h-2 w-2 rounded-full bg-[#0B7C77]" aria-label="Actualizada" />}
                  </span>
                  {/* Con deuda aparte, la hora cede su lugar al crédito y al traslado, cada uno con su ícono y color. */}
                  <span className="flex items-center gap-2 text-[13px] text-[#8A97AB] mt-0.5 min-w-0 tabular-nums">
                    <span className="truncate">
                      #{x.idVenta}{!extra && ` · desde ${cuando(x.fecha)}`}
                      {buscando && esCredito && <span className="text-[#B26A00]"> · crédito</span>}
                    </span>
                    {deuda.credito > 0.001 && <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#B26A00]" aria-label="Crédito"><CreditCard className="h-3.5 w-3.5" />{q(deuda.credito)}</span>}
                    {deuda.traslado > 0.001 && <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#6B4FBB]" aria-label="Traslado"><ArrowRightLeft className="h-3.5 w-3.5" />{q(deuda.traslado)}</span>}
                  </span>
                  {/* Abonado/total de cada parte en una sola línea; lo abonado en verde. */}
                  {verPartes && (
                    <span className="flex items-center gap-3 text-[12.5px] text-[#5A6B85] mt-0.5 tabular-nums">
                      {partes.map(({ nombre, I, color, total, abonado }) => (
                        <span key={nombre} className="inline-flex items-center gap-1 shrink-0" aria-label={`${nombre}: abonado ${q(abonado)} de ${q(total)}`}>
                          <I className={cn('h-3.5 w-3.5', color)} />
                          {/* Las monedas son enteras: sin decimales. */}
                          {(() => { const f = nombre === 'Monedas' ? (n: number) => `Q${Math.round(n)}` : q; return <span><span className="font-semibold text-[#1F8A4C]">{f(abonado)}</span>/{f(total)}</span>; })()}
                        </span>
                      ))}
                    </span>
                  )}
                  {/* De dónde viene un traslado, en su propia línea para que el nombre de la sucursal se lea completo. */}
                  {esCredito && traslado && (
                    <span className="block text-[13px] text-[#6B4FBB] mt-0.5 break-words">Traslado{origenDe(x) ? ` de ${origenDe(x)}` : ''}</span>
                  )}
                </span>
                <span className="text-right leading-tight shrink-0">
                  <span className={cn('block text-[16px] font-bold tabular-nums', esCredito && 'text-[#B26A00]')}>{q(x.saldo)}</span>
                  {extra && <span className="block text-[12px] text-[#5A6B85] tabular-nums mt-0.5">Total {q(x.saldo + deuda.credito + deuda.traslado)}</span>}
                </span>
              </button>
            );
          })}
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

// Cada tipo: icono Lucide y color (verde azulado venta, verde pago, ámbar abono, rojo baja, violeta consumo).
const TIPO: Record<TipoMovimientoPOS, [Icon, string]> = {
  venta_rapida: [Zap, '#0B7C77'],
  venta_creada: [ReceiptText, '#0B7C77'],
  productos_agregados: [ShoppingBag, '#0B7C77'],
  pago: [Wallet, '#1F8A4C'],
  abono: [HandCoins, '#B26A00'],
  item_eliminado: [Trash2, '#C0392B'],
  consumo_interno: [Gift, '#6B4FBB'],
  venta_anulada: [XCircle, '#C0392B'],
};
export const tipo = (t: TipoMovimientoPOS): [Icon, string] => TIPO[t] ?? [ReceiptText, '#8A97AB'];
// Las mismas tintas como clases fijas, para que el modo oscuro del teléfono las cambie por su versión clara.
const TINTA: Record<string, string> = {
  '#0B7C77': 'text-[#0B7C77]', '#1F8A4C': 'text-[#1F8A4C]', '#B26A00': 'text-[#B26A00]',
  '#C0392B': 'text-[#C0392B]', '#6B4FBB': 'text-[#6B4FBB]', '#8A97AB': 'text-[#8A97AB]',
};

/** Qué pasó, en pocas palabras (el título completo repite el número de venta, que ya va aparte). */
export const accion = (m: MovimientoRecientePOS) => {
  const t = m.titulo;
  if (/^Pago/i.test(t)) return 'Pago';
  if (/^Abono/i.test(t)) return 'Abono';
  if (/^Edición/i.test(t)) return 'Productos agregados';
  if (/^Nueva venta/i.test(t)) return 'Venta nueva';
  if (/trasladada a crédito/i.test(t)) return 'Pasó a crédito';
  const suc = t.match(/^Cuenta trasladada a (.+)/i);
  if (suc) return `Trasladada a ${suc[1]}`;
  return t.replace(/\s*(en |a |de )?(la )?(venta|cuenta)?\s*#\d+/i, '').trim() || t;
};

/** Día de un movimiento para agruparlos: Hoy, Ayer o la fecha con palabras. */
export const dia = (f: Date) => isToday(f) ? 'Hoy' : isYesterday(f) ? 'Ayer' : format(f, isThisYear(f) ? "EEEE d 'de' MMMM" : "d 'de' MMMM yyyy", { locale: es });

/**
 * Lo último que se hizo en ventas, agrupado por día: cada fila dice qué pasó, con quién y cuánto.
 * Tocar una abre su detalle (artículos, método, usuario y hora exacta) como página de la misma hoja.
 */
function Movimientos({ abierta, onCerrar, lista }: { abierta: boolean; onCerrar: () => void; lista: MovimientoRecientePOS[] }) {
  const [elegido, setElegido] = useState<MovimientoRecientePOS | null>(null);
  useEffect(() => { if (!abierta) setElegido(null); }, [abierta]);
  const grupos: [string, MovimientoRecientePOS[]][] = [];
  for (const m of lista) {
    const d = dia(fecha(m.fecha));
    const g = grupos[grupos.length - 1];
    if (g && g[0] === d) g[1].push(m); else grupos.push([d, [m]]);
  }
  return (
    <HojaMovil open={abierta} onOpenChange={(o) => { if (elegido) setElegido(null); else if (!o) onCerrar(); }} titulo="Movimientos" altoFijo="78dvh"
      pagina={elegido ? { alto: 'contenido', onAtras: () => setElegido(null), contenido: <DetalleMovimiento m={elegido} onAtras={() => setElegido(null)} /> } : undefined}>
      {lista.length === 0 ? (
        <Vacio icono={History} titulo="Aún no hay movimientos" texto="Aquí aparecen las ventas, pagos y abonos del turno." />
      ) : grupos.map(([d, ms]) => (
        <section key={d}>
          <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB] first-letter:uppercase">{d}</h3>
          {/* Línea de tiempo: la hora en dos pisos a la izquierda, el ícono del tipo en su color sobre el riel, qué pasó
              y con quién (sin cortar el texto), y el monto a la derecha (verde con «+» si entra a caja). */}
          <ol className="pt-1">
            {ms.map((m, i) => {
              const entra = m.tipo === 'pago' || m.tipo === 'abono';
              const [I0, color] = tipo(m.tipo);
              const I = /crédito/i.test(m.titulo) ? CreditCard : I0;
              const f = fecha(m.fecha);
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => setElegido(m)} className="w-full flex gap-3 text-left rounded-xl active:bg-[#F4F7FB]">
                    <span className="w-[44px] shrink-0 text-right leading-none pt-[3px]">
                      <span className="block text-[14px] font-bold tabular-nums">{format(f, 'h:mm')}</span>
                      <span className="block text-[11px] text-[#8A97AB] mt-0.5">{format(f, 'a')}</span>
                    </span>
                    <span className="relative flex w-5 shrink-0 justify-center">
                      {i > 0 && <span className="absolute top-0 h-1 w-0.5 bg-[#DCE3EE]" />}
                      {i < ms.length - 1 && <span className="absolute top-6 bottom-0 w-0.5 bg-[#DCE3EE]" />}
                      <span className={cn('relative mt-1 grid h-5 w-5 place-items-center', TINTA[color])}><I className="h-4 w-4" strokeWidth={2} /></span>
                    </span>
                    <span className="flex flex-1 min-w-0 items-start justify-between gap-2 pb-4 leading-tight">
                      <span className="min-w-0 break-words">
                        <span className="block text-[15px] font-semibold">{accion(m)}</span>
                        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{[m.clienteNombre, m.idVenta ? `#${m.idVenta}` : null].filter(Boolean).join(' · ')}</span>
                      </span>
                      {m.montoTotal ? <span className={cn('shrink-0 text-[15px] font-bold tabular-nums', entra && 'text-[#1F8A4C]')}>{entra ? '+' : ''}{q(m.montoTotal)}</span> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </HojaMovil>
  );
}

/**
 * Detalle de un movimiento: encabezado centrado con lo que pasó y el monto; debajo, como parte principal, la descripción
 * o los artículos; y al final fecha, método y usuario en una fila de tres casillas pequeñas.
 */
function DetalleMovimiento({ m, onAtras }: { m: MovimientoRecientePOS; onAtras: () => void }) {
  const entra = m.tipo === 'pago' || m.tipo === 'abono';
  const f = fecha(m.fecha);
  const datos = ([
    ['Hora', format(f, 'h:mm a'), format(f, 'EEE d MMM', { locale: es }).replace('.', '')],
    ['Método', m.metodoPago],
    ['Promoción', m.promocionNombre],
    ['Hecho por', m.usuarioNombre],
  ] as [string, string | undefined, string?][]).filter(([, v]) => !!v) as [string, string, string?][];
  const totalItems = (m.items || []).reduce((t, i) => t + (i.subtotal ?? 0), 0);
  const items = m.items && m.items.length > 0;
  const texto = m.descripcion || m.titulo;
  return (
    <PaginaHoja atras="Movimientos" titulo="Detalle" onAtras={onAtras}>
      <div className="pt-1 pb-3 text-center">
        <p className="text-[15px] font-semibold text-[#5A6B85]">{accion(m)}</p>
        {m.montoTotal ? (
          <p className={cn('mt-0.5 text-[40px] leading-none font-extrabold tabular-nums tracking-[-0.03em]', entra && 'text-[#1F8A4C]')}>{entra ? '+' : ''}{q(m.montoTotal)}</p>
        ) : null}
        <p className="mt-2 text-[14px] text-[#8A97AB]">
          {[m.clienteNombre, m.idVenta ? `Cuenta #${m.idVenta}` : null, m.montoTotal && !entra ? 'total de la cuenta' : null].filter(Boolean).join(' · ')}
        </p>
      </div>

      {/* Lo principal: los artículos del movimiento o, si no tiene, su descripción completa. */}
      {items ? (
        <section>
          {m.items!.map((i, k) => (
            <div key={k} className="flex items-baseline gap-3 py-2.5 border-b border-[#E3E9F4] last:border-0">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold break-words"><span className="text-[#8A97AB] tabular-nums font-medium">{i.cantidad}× </span>{i.nombre}</span>
                {i.precioUnitario !== undefined && <span className="block text-[12.5px] text-[#8A97AB]">{q(i.precioUnitario)} c/u</span>}
              </span>
              {i.subtotal !== undefined && <span className="text-[15.5px] font-semibold tabular-nums">{q(i.subtotal)}</span>}
            </div>
          ))}
          {totalItems > 0 && (
            <div className="flex items-baseline justify-between py-2.5 border-t border-dashed border-[#C5CFDD]">
              <span className="text-[14px] font-semibold text-[#5A6B85]">{m.tipo === 'productos_agregados' ? 'Agregado en este movimiento' : 'Total'}</span>
              <span className="text-[16px] font-bold tabular-nums">{q(totalItems)}</span>
            </div>
          )}
        </section>
      ) : texto ? (
        <p className="py-2 text-center text-[16px] font-medium leading-snug break-words">{texto}</p>
      ) : null}

      {datos.length > 0 && (
        <dl className={cn('mt-3 grid gap-2', datos.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
          {datos.map(([t, v, sub]) => (
            <div key={t} className="py-1 min-w-0">
              <dt className="text-[11.5px] text-[#8A97AB]">{t}</dt>
              <dd className="text-[13.5px] font-semibold leading-tight break-words">{v}</dd>
              {sub && <dd className="text-[11.5px] text-[#8A97AB] first-letter:uppercase">{sub}</dd>}
            </div>
          ))}
        </dl>
      )}
    </PaginaHoja>
  );
}
