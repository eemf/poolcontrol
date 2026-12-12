'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, ChevronRight, CircleDollarSign, Search, FileClock, Gift, HandCoins, Loader2, PackagePlus, Plus, ReceiptText, Trash2, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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
import { Avatar, cuando, fecha, PaginaHoja, type V } from './comun';
import { VentaMovil } from './venta-movil';
import { CuentaMovil } from './cuenta-movil';

/**
 * Ventas en el teléfono (modo claro, estilo iOS). El centro son las cuentas abiertas de los clientes: se ven con su
 * saldo, se abren en una hoja para cobrar o agregar, y "Nueva venta" queda siempre a mano sobre la barra inferior.
 */
export function VentasMovil({ v }: { v: V }) {
  const s = v.accountsProps.state, a = v.accountsProps.actions;
  const [ventaAbierta, setVentaAbierta] = useState(false);
  const [cuentaId, setCuentaId] = useState<string | null>(null);
  const [movimientos, setMovimientos] = useState(false);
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
  const creditoDe = (id: string) => s.ventasACredito.filter((x) => x.clienteId === id).reduce((t, x) => t + (x.saldo || 0), 0);
  const ua = v.ultimaAccion;

  const editar = (x: Venta) => { setCuentaId(null); a.manejarClickEditar(x); setVentaAbierta(true); };

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-white px-5 pt-4 pb-32 text-[#14284B] antialiased')}>
      {/* Sin tarjetas: título con su botón, la cifra grande, dos pestañas de texto y la lista directa sobre el fondo. */}
      <div className="flex items-center justify-between gap-3">
        <h1 className={TITULO}>Ventas</h1>
        <button type="button" onClick={() => setVentaAbierta(true)} aria-label="Nueva venta"
          className="h-10 pl-3.5 pr-4 rounded-full bg-[#0B7C77] text-white text-[15px] font-bold inline-flex items-center gap-1.5 active:scale-[0.97] transition">
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} /> Nueva
        </button>
      </div>

      {ua && (() => {
        const [I, c] = TIPO[ua.tipo] ?? [ReceiptText, 'bg-[#EDF1F7] text-[#5A6B85]'];
        return (
          <button type="button" onClick={() => setMovimientos(true)} className="mt-4 -mx-5 px-5 w-[calc(100%+2.5rem)] flex items-center gap-3 py-2.5 text-left active:bg-[#F4F7FB]">
            <span className={cn('h-9 w-9 shrink-0 rounded-full flex items-center justify-center', c)}><I className="h-[18px] w-[18px]" /></span>
            <span className="flex-1 min-w-0 leading-tight">
              <span className="block text-[12px] text-[#8A97AB]">Último movimiento · {formatDistanceToNowStrict(fecha(ua.fecha), { locale: es, addSuffix: true })}</span>
              <span className="block text-[14.5px] font-semibold truncate">{ua.titulo}{ua.clienteNombre ? ` · ${ua.clienteNombre}` : ''}</span>
            </span>
            {ua.montoTotal ? <span className="text-[14.5px] font-bold tabular-nums">{q(ua.montoTotal)}</span> : null}
            <ChevronRight className="h-4 w-4 shrink-0 text-[#B7C1D1]" />
          </button>
        );
      })()}

      {/* La lupa abre el buscador en el lugar de las pestañas; Cancelar lo cierra y borra lo escrito. */}
      <div className="mt-4 flex items-end gap-7 border-b border-[#EEF1F6] min-h-[60px]">
        {buscando ? (
          <>
            <Search className="h-[18px] w-[18px] shrink-0 text-[#8A97AB] -mr-5 mb-3" />
            <input autoFocus value={s.filtroCuentas} onChange={(e) => a.setFiltroCuentas(e.target.value)} placeholder="Cliente o número de venta" aria-label="Buscar cuenta"
              enterKeyHint="search" className="flex-1 min-w-0 pb-2.5 bg-transparent outline-none text-[16px] placeholder:text-[#B7C1D1]" />
            <button type="button" onClick={() => { a.setFiltroCuentas(''); setBuscando(false); }} className="pb-2.5 text-[15px] font-semibold text-[#0B7C77] active:opacity-60">Cancelar</button>
          </>
        ) : (
          <>
            {([['pendientes', 'Abiertas', s.ventasPendientes], ['credito', 'Crédito', s.ventasACredito]] as const).map(([id, t, l]) => {
              const activo = s.vistaCuentas === id;
              return (
                <button key={id} type="button" onClick={() => a.setVistaCuentas(id)}
                  className={cn('-mb-px pb-2.5 pt-1 border-b-2 text-left leading-tight transition-colors', activo ? 'border-[#0B7C77]' : 'border-transparent')}>
                  <span className={cn('block text-[13px] font-semibold', activo ? 'text-[#5A6B85]' : 'text-[#8A97AB]')}>{t} · {l.length}</span>
                  <span className={cn('block text-[22px] font-extrabold tabular-nums tracking-[-0.02em]', !activo ? 'text-[#B7C1D1]' : id === 'credito' ? 'text-[#B26A00]' : 'text-[#14284B]')}>{q(total(l))}</span>
                </button>
              );
            })}
            <button type="button" onClick={() => setBuscando(true)} aria-label="Buscar cuenta" className="ml-auto -mr-2 mb-1.5 h-10 w-10 rounded-full flex items-center justify-center text-[#5A6B85] active:bg-[#F4F7FB]">
              <Search className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {v.cargando ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-7 w-7 animate-spin text-[#0B7C77]" /></div>
      ) : filtradas.length === 0 ? (
        <div className="py-14 text-center space-y-1">
          <FileClock className="h-9 w-9 mx-auto text-[#B7C1D1]" />
          <p className="text-[15px] font-bold">{f ? 'Ninguna cuenta coincide' : credito ? 'Nadie debe en crédito' : 'No hay cuentas abiertas'}</p>
          {!f && !credito && <p className="text-[13px] text-[#5A6B85]">Toque Nueva para abrir la primera.</p>}
        </div>
      ) : (
        <div className="-mx-5">
          {filtradas.map((x) => {
            const nueva = !!s.ultimaCuentaModificadaId && (s.ultimaCuentaModificadaId === x.id || String(s.ultimaCuentaModificadaId) === String(x.idVenta));
            const esCredito = x.estado === 'credito';
            const debe = !esCredito && !buscando ? creditoDe(x.clienteId) : 0;
            const traslado = x.esTrasladoCuenta || x.detalles?.some((i) => i.esTrasladoCuenta);
            return (
              <button key={x.id} type="button" onClick={() => setCuentaId(x.id)} className={cn('w-full flex items-center gap-3 pl-5 text-left active:bg-[#F4F7FB] transition-colors duration-700', nueva && 'bg-[#F2FAF9]')}>
                <Avatar nombre={x.nombreCliente} />
                <span className="flex-1 min-w-0 flex items-center gap-3 py-3.5 pr-5 border-b border-[#EEF1F6]">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[16px] font-semibold truncate">{x.nombreCliente}</span>
                      {traslado && <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-[#6B4FBB]" aria-label="Traslado" />}
                      {nueva && <span className="shrink-0 h-2 w-2 rounded-full bg-[#0B7C77]" aria-label="Actualizada" />}
                    </span>
                    <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">
                      #{x.idVenta} · {cuando(x.fecha)}
                      {buscando && esCredito && <span className="text-[#B26A00]"> · crédito</span>}
                      {debe > 0 && <span className="text-[#B26A00]"> · debe {q(debe)}</span>}
                    </span>
                  </span>
                  <span className={cn('text-[16px] font-bold tabular-nums', esCredito && 'text-[#B26A00]')}>{q(x.saldo)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <VentaMovil v={v} abierta={ventaAbierta} onCerrar={() => setVentaAbierta(false)} />
      <CuentaMovil v={v} venta={cuenta} onCerrar={() => setCuentaId(null)} onAgregar={editar}
        onTrasladar={(x) => { setCuentaId(null); a.abrirDialogoTraslado(x); }} onSucursal={(x) => { setCuentaId(null); a.abrirDialogoTrasladoSucursal(x); }} />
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

const TIPO: Record<TipoMovimientoPOS, [LucideIcon, string]> = {
  venta_rapida: [ReceiptText, 'bg-[#E1F3F2] text-[#0B7C77]'],
  venta_creada: [ReceiptText, 'bg-[#E1F3F2] text-[#0B7C77]'],
  productos_agregados: [PackagePlus, 'bg-[#E1F3F2] text-[#0B7C77]'],
  pago: [CircleDollarSign, 'bg-[#DCF2E4] text-[#1F8A4C]'],
  abono: [HandCoins, 'bg-[#FDF0D8] text-[#B26A00]'],
  item_eliminado: [Trash2, 'bg-[#FBE3E0] text-[#C0392B]'],
  consumo_interno: [Gift, 'bg-[#EEE8FB] text-[#6B4FBB]'],
  venta_anulada: [XCircle, 'bg-[#FBE3E0] text-[#C0392B]'],
};

/** Día de un movimiento para agruparlos: Hoy, Ayer o la fecha con palabras. */
const dia = (f: Date) => isToday(f) ? 'Hoy' : isYesterday(f) ? 'Ayer' : format(f, isThisYear(f) ? "EEEE d 'de' MMMM" : "d 'de' MMMM yyyy", { locale: es });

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
    <HojaMovil open={abierta} onOpenChange={(o) => { if (elegido) setElegido(null); else if (!o) onCerrar(); }} titulo="Movimientos"
      pagina={elegido ? { alto: 'contenido', onAtras: () => setElegido(null), contenido: <DetalleMovimiento m={elegido} onAtras={() => setElegido(null)} /> } : undefined}>
      {lista.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-[#5A6B85]">Aún no hay movimientos.</p>
      ) : grupos.map(([d, ms]) => (
        <section key={d}>
          <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB] first-letter:uppercase">{d}</h3>
          <div className="divide-y divide-[#EEF1F6]">
            {ms.map((m) => {
              const [I, c] = TIPO[m.tipo] ?? [ReceiptText, 'bg-[#EDF1F7] text-[#5A6B85]'];
              return (
                <button key={m.id} type="button" onClick={() => setElegido(m)} className="w-full flex items-center gap-3 py-3 text-left active:bg-[#F4F7FB]">
                  <span className={cn('h-9 w-9 shrink-0 rounded-full flex items-center justify-center', c)}><I className="h-[18px] w-[18px]" /></span>
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{m.titulo}</span>
                    <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">{[m.clienteNombre, format(fecha(m.fecha), 'h:mm a')].filter(Boolean).join(' · ')}</span>
                  </span>
                  {m.montoTotal ? <span className="text-[15px] font-bold tabular-nums">{q(m.montoTotal)}</span> : null}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </HojaMovil>
  );
}

function DetalleMovimiento({ m, onAtras }: { m: MovimientoRecientePOS; onAtras: () => void }) {
  const [I, c] = TIPO[m.tipo] ?? [ReceiptText, 'bg-[#EDF1F7] text-[#5A6B85]'];
  const datos: [string, React.ReactNode][] = [
    ['Cliente', m.clienteNombre], ['Venta', m.idVenta ? `#${m.idVenta}` : null], ['Método de pago', m.metodoPago], ['Promoción', m.promocionNombre],
    ['Fecha', format(fecha(m.fecha), "d 'de' MMMM yyyy, h:mm a", { locale: es })], ['Hecho por', m.usuarioNombre],
  ].filter(([, v]) => !!v) as [string, React.ReactNode][];
  return (
    <PaginaHoja atras="Movimientos" titulo="Detalle" onAtras={onAtras}>
      <div className="flex items-start gap-3">
        <span className={cn('h-11 w-11 shrink-0 rounded-full flex items-center justify-center', c)}><I className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-[18px] font-bold leading-tight">{m.titulo}</p>
          {m.montoTotal ? <p className="mt-1 text-[32px] leading-none font-extrabold tabular-nums tracking-[-0.03em]">{q(m.montoTotal)}</p> : null}
        </div>
      </div>
      {m.descripcion && m.descripcion !== m.titulo && <p className="text-[14px] text-[#5A6B85] leading-snug">{m.descripcion}</p>}
      {m.items && m.items.length > 0 && (
        <section>
          <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB] border-b border-[#EEF1F6]">Artículos</h3>
          <div className="divide-y divide-[#EEF1F6]">
            {m.items.map((i, k) => (
              <div key={k} className="flex items-baseline gap-3 py-2.5">
                <span className="w-8 shrink-0 text-[15px] font-bold tabular-nums text-[#8A97AB]">{i.cantidad}×</span>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold truncate">{i.nombre}</span>
                  {i.precioUnitario !== undefined && <span className="block text-[12.5px] text-[#8A97AB]">{q(i.precioUnitario)} c/u</span>}
                </span>
                {i.subtotal !== undefined && <span className="text-[15px] font-bold tabular-nums">{q(i.subtotal)}</span>}
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="divide-y divide-[#EEF1F6] border-y border-[#EEF1F6]">
        {datos.map(([t, v]) => (
          <div key={t} className="flex items-baseline justify-between gap-4 py-2.5">
            <span className="text-[14.5px] text-[#5A6B85] shrink-0">{t}</span>
            <span className="text-[14.5px] font-semibold text-right break-words min-w-0">{v}</span>
          </div>
        ))}
      </div>
    </PaginaHoja>
  );
}
