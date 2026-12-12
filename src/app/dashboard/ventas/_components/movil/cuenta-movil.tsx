'use client';

import React, { useState } from 'react';
import { ArrowRightLeft, Building2, Check, Coins, CreditCard, Gift, HandCoins, Loader2, PackagePlus, UserPlus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { HojaMovil, PaginaConfirmar } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { BotonPie, cuando, fecha, PaginaHoja, type V } from './comun';
import { format } from 'date-fns';

/**
 * Hoja de una cuenta: saldo, de qué se compone, sus artículos y las acciones (agregar, abono, crédito, cortesía,
 * trasladar, sucursal, restaurar). Cobrar, tarjeta, abono, crédito y cortesía se abren como páginas de la misma hoja
 * y usan el estado y las funciones del hook del escritorio.
 */
export function CuentaMovil({ v, venta, onCerrar, onAgregar, onTrasladar, onSucursal }: {
  v: V; venta: Venta | null; onCerrar: () => void; onAgregar: (x: Venta) => void; onTrasladar: (x: Venta) => void; onSucursal: (x: Venta) => void;
}) {
  const { hasPermission } = usePermissions();
  const [ultima, setUltima] = useState(venta);
  const [desdeCobro, setDesdeCobro] = useState(false);
  if (venta && venta !== ultima) setUltima(venta);
  const x = venta ?? ultima;
  const d = v.dialogsProps.state, da = v.dialogsProps.actions;
  const ac = v.accountsProps.actions, as = v.accountsProps.state;
  if (!x) return null;

  const credito = x.estado === 'credito';
  const delCliente = as.ventasACredito.filter((c) => c.clienteId === x.clienteId && c.id !== x.id);
  const deudaCredito = credito ? 0 : delCliente.reduce((s, c) => s + (c.saldo || 0), 0);
  const suma = (virtual: boolean, k: 'subtotal' | 'saldo') => x.detalles.filter((i) => !!i.esVirtual === virtual).reduce((s, i) => s + (i[k] || 0), 0);
  const monedas = [suma(true, 'subtotal'), suma(true, 'saldo')], consumo = [suma(false, 'subtotal'), suma(false, 'saldo')];
  const eliminado = !!(as.clientesExistentesIds && as.clientesExistentesIds.size > 0 && x.clienteId && x.clienteId !== '0' && !as.clientesExistentesIds.has(x.clienteId));
  const traslado = x.esTrasladoCuenta || x.detalles?.some((i) => i.esTrasladoCuenta);
  const enEsta = d.ventaParaPagar?.id === x.id;
  const procesandoCredito = as.procesandoCredito === x.id;

  const acciones: [string, LucideIcon, () => void, string][] = [];
  if (!credito || hasPermission('ventas.editar_credito')) acciones.push(['Agregar', PackagePlus, () => onAgregar(x), 'text-[#0B7C77]']);
  acciones.push(['Abono', HandCoins, () => { setDesdeCobro(false); ac.abrirDialogoPago(x); da.setMontoAbono(''); da.setDialogoAbonoAbierto(true); }, 'text-[#B26A00]']);
  if (!credito) acciones.push(['Crédito', CreditCard, () => ac.manejarClickPasarACredito(x), 'text-[#B26A00]']);
  if (as.clientesConConsumoInternoIds.has(x.clienteId)) acciones.push(['Cortesía', Gift, () => ac.abrirDialogoConsumoInterno(x), 'text-[#6B4FBB]']);
  if (!credito) acciones.push(['Trasladar', ArrowRightLeft, () => onTrasladar(x), 'text-[#1E3762]']);
  if (credito && (x.saldo || 0) > 0 && hasPermission('ventas.trasladar_sucursal')) acciones.push(['Sucursal', Building2, () => onSucursal(x), 'text-[#1E3762]']);
  if (eliminado) acciones.push(['Restaurar', UserPlus, () => ac.manejarRestaurarCliente(x), 'text-[#0B7C77]']);

  const salirPago = () => { da.setDialogoAbonoAbierto(false); da.setVistaDialogo('pago'); da.setDialogoPagoAbierto(false); };
  const pagina =
    enEsta && d.dialogoAbonoAbierto ? (() => {
      const atras = desdeCobro ? () => da.setDialogoAbonoAbierto(false) : salirPago;
      return { alto: 'contenido' as const, onAtras: atras, contenido: <Abono v={v} venta={x} atras={desdeCobro ? 'Cobro' : 'Cuenta'} onAtras={atras} /> };
    })()
    : enEsta && d.dialogoPagoAbierto && d.vistaDialogo === 'confirmarTarjeta' ? {
      alto: 'contenido' as const, onAtras: () => da.setVistaDialogo('pago'),
      contenido: <PaginaConfirmar atras="Cobro" titulo="Pago con tarjeta" icono={CreditCard} monto={q(d.montoAPagarDialogo)}
        texto={`Cobro a ${x.nombreCliente} con tarjeta. No suma al efectivo de la caja.`} confirmar={`Cobrar ${q(d.montoAPagarDialogo)} con tarjeta`}
        ocupado={d.procesandoGuardado} onAtras={() => da.setVistaDialogo('pago')} onConfirmar={() => da.procederConPago('Tarjeta')} />,
    }
    : enEsta && d.dialogoPagoAbierto ? { alto: x.detalles.length > 6 ? ('completo' as const) : ('contenido' as const), onAtras: salirPago, contenido: <Cobro v={v} venta={x} onAtras={salirPago} onAbono={() => { setDesdeCobro(true); da.setMontoAbono(''); da.setDialogoAbonoAbierto(true); }} /> }
    : enEsta && d.alertaCreditoMonedasAbierta ? {
      alto: 'contenido' as const, onAtras: () => da.setAlertaCreditoMonedasAbierta(false),
      contenido: <PaginaConfirmar atras="Cuenta" titulo="Pasar a crédito" icono={CreditCard} monto={q(x.saldo ?? x.total ?? 0)} textoOcupado="Moviendo…"
        texto={`La cuenta de ${x.nombreCliente} pasa a crédito, para cobrarla después.`} confirmar="Pasar a crédito"
        ocupado={procesandoCredito} onAtras={() => da.setAlertaCreditoMonedasAbierta(false)} onConfirmar={() => da.confirmarPasarACredito(x)} />,
    }
    : d.dialogoConsumoInternoAbierto && d.ventaParaConsumo?.id === x.id ? {
      alto: 'contenido' as const, onAtras: () => da.setDialogoConsumoInternoAbierto(false), contenido: <Cortesia v={v} venta={x} />,
    } : undefined;

  return (
    <HojaMovil
      open={!!venta}
      onOpenChange={(o) => !o && onCerrar()}
      bloqueada={d.procesandoGuardado || procesandoCredito}
      titulo={x.nombreCliente}
      sub={`Venta #${x.idVenta} · ${format(fecha(x.fecha), 'd/MM/yy h:mm a')}`}
      pagina={pagina}
      pie={(x.saldo || 0) > 0 ? <BotonPie texto={credito ? `Liquidar · ${q(x.saldo)}` : `Cobrar · ${q(x.saldo)}`} onClick={() => ac.abrirDialogoPago(x)} /> : undefined}
    >
      {/* Sin tarjetas: la cifra, una línea de estado, las acciones como iconos sueltos y los artículos en lista plana. */}
      {/* El saldo a la izquierda; a su lado, de qué se compone (monedas y consumo), en el espacio que quedaba libre. */}
      <div className="flex items-start gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-[44px] leading-none font-extrabold tabular-nums tracking-[-0.035em]">{q(x.saldo)}</p>
        <p className="mt-2 text-[14px] text-[#5A6B85] leading-snug">
          {[
            credito ? <span key="c" className="text-[#B26A00] font-semibold">En crédito</span> : 'Saldo de la cuenta',
            traslado && <span key="t" className="text-[#6B4FBB]">Traslado{x.sucursalOrigenNombre ? ` de ${x.sucursalOrigenNombre}` : ''}</span>,
            eliminado && <span key="e" className="text-[#C0392B]">Cliente eliminado</span>,
            deudaCredito > 0 && <span key="d" className="text-[#B26A00]">Además debe {q(deudaCredito)} en crédito</span>,
          ].filter(Boolean).map((n, k) => <React.Fragment key={k}>{k > 0 && ' · '}{n}</React.Fragment>)}
        </p>
      </div>
      <div className="shrink-0 text-right space-y-1.5 pt-0.5">
        {monedas[0] > 0 && <Parte nombre="Monedas" total={monedas[0]} falta={monedas[1]} />}
        {consumo[0] > 0 && <Parte nombre="Consumo" total={consumo[0]} falta={consumo[1]} />}
      </div>
      </div>

      <div className="flex justify-between gap-1 py-1 border-y border-[#EEF1F6]">
        {acciones.map(([t, I, fn, color]) => (
          <button key={t} type="button" onClick={fn} disabled={t === 'Crédito' && procesandoCredito} className="flex-1 flex flex-col items-center gap-1 py-2.5 rounded-[12px] active:bg-[#F4F7FB] disabled:opacity-40">
            {t === 'Crédito' && procesandoCredito ? <Loader2 className={cn('h-6 w-6 animate-spin', color)} /> : <I className={cn('h-6 w-6', color)} strokeWidth={1.8} />}
            <span className="text-[12px] font-semibold">{t}</span>
          </button>
        ))}
      </div>

      <section>
        <h3 className="text-[13px] font-semibold text-[#8A97AB]">{x.detalles.length} {x.detalles.length === 1 ? 'artículo' : 'artículos'}</h3>
        <div className="divide-y divide-[#EEF1F6]">
          {x.detalles.map((i) => {
            const pagado = i.estado === 'Pagada', parcial = !pagado && i.saldo < i.subtotal - 0.001;
            return (
              <div key={i.idDetalle} className="flex items-baseline gap-3 py-3">
                <span className="w-7 shrink-0 text-[15px] font-bold tabular-nums text-[#8A97AB]">{i.cantidad}×</span>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className={cn('block text-[15.5px] font-semibold truncate', pagado && 'line-through text-[#8A97AB]')}>{i.nombreProducto}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">
                    {cuando(i.fechaAgregado)}{pagado && <span className="text-[#1F8A4C] font-semibold"> · Pagado</span>}{parcial && <span className="text-[#B26A00] font-semibold"> · Debe {q(i.saldo)}</span>}
                  </span>
                </span>
                <span className={cn('text-[15.5px] font-bold tabular-nums', pagado && 'line-through text-[#8A97AB]')}>{q(i.subtotal)}</span>
              </div>
            );
          })}
        </div>
      </section>
    </HojaMovil>
  );
}

/** Una parte de la cuenta: un anillo con lo ya pagado (lleno en verde = todo pagado) y cuánto queda pendiente. */
function Parte({ nombre, total, falta }: { nombre: string; total: number; falta: number }) {
  const listo = falta <= 0.001;
  const pagado = Math.min(1, Math.max(0, (total - falta) / total));
  const r = 11, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center justify-end gap-2.5">
      <div className="leading-tight text-right">
        <p className="text-[12px] text-[#8A97AB]">{nombre}</p>
        <p className="text-[14px] tabular-nums">
          {listo ? <span className="font-semibold text-[#1F8A4C]">Pagado</span> : <span className="font-bold text-[#B26A00]">Pendiente {q(falta)}</span>}
        </p>
      </div>
      <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0 -rotate-90" aria-label={listo ? `${nombre} pagado` : `${nombre}: pagado ${Math.round(pagado * 100)}%`}>
        <circle cx="14" cy="14" r={r} fill="none" stroke={listo ? '#1F8A4C' : '#FDF0D8'} strokeWidth="4" />
        {!listo && <circle cx="14" cy="14" r={r} fill="none" stroke="#1F8A4C" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${pagado * c} ${c}`} />}
      </svg>
    </div>
  );
}

/** Cobro: qué artículos se pagan, incluir créditos anteriores, y Efectivo o Tarjeta. */
function Cobro({ v, venta, onAtras, onAbono }: { v: V; venta: Venta; onAtras: () => void; onAbono: () => void }) {
  const d = v.dialogsProps.state, da = v.dialogsProps.actions;
  const credito = venta.estado === 'credito';
  const pendientes = venta.detalles.filter((i) => i.estado !== 'Pagada');
  const sel = d.itemsSeleccionadosParaPagar;
  const todos = pendientes.length > 0 && sel.size === pendientes.length;
  const alternar = (id: number) => da.setItemsSeleccionadosParaPagar((p: Set<number>) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const nada = d.montoAPagarDialogo <= 0 || d.procesandoGuardado;

  return (
    <PaginaHoja atras="Cuenta" titulo={credito ? 'Liquidar crédito' : 'Cobrar'} onAtras={onAtras} ocupado={d.procesandoGuardado}
      pie={
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <button type="button" disabled={nada} onClick={() => da.setVistaDialogo('confirmarTarjeta')} className="h-[52px] px-5 rounded-full bg-[#EDF1F7] text-[15px] font-bold inline-flex items-center gap-2 disabled:opacity-45">
            <CreditCard className="h-5 w-5 text-[#0B7C77]" /> Tarjeta
          </button>
          <BotonPie texto={d.procesandoGuardado ? 'Cobrando…' : `Efectivo · ${q(d.montoAPagarDialogo)}`} cargando={d.procesandoGuardado} deshabilitado={nada} onClick={() => da.procederConPago('Efectivo')} />
        </div>
      }>
      {/* Sin tarjetas: el total, el enlace de abono y la lista de artículos con su marca a la izquierda. */}
      <div>
        <p className="text-[13px] text-[#8A97AB]">{credito ? 'Total a liquidar' : 'Total a cobrar'}</p>
        <p className="text-[44px] leading-none font-extrabold tabular-nums tracking-[-0.035em]">{q(d.montoAPagarDialogo)}</p>
        <button type="button" onClick={onAbono} disabled={d.procesandoGuardado} className="mt-2 text-[14px] font-semibold text-[#0B7C77] active:opacity-60">
          Recibir otro monto (abono)
        </button>
      </div>

      <section>
        <div className="flex items-center justify-between pb-1 border-b border-[#EEF1F6]">
          <h3 className="text-[13px] font-semibold text-[#8A97AB]">{credito ? 'Artículos en deuda' : 'Qué se paga'}</h3>
          {!credito && pendientes.length > 1 && (
            <button type="button" onClick={() => da.setItemsSeleccionadosParaPagar(new Set(todos ? [] : pendientes.map((i) => i.idDetalle)))} className="py-1 text-[13px] font-semibold text-[#0B7C77]">
              {todos ? 'Quitar todos' : 'Elegir todos'}
            </button>
          )}
        </div>
        <div className="divide-y divide-[#EEF1F6]">
          {pendientes.map((i) => {
            const activo = credito || sel.has(i.idDetalle);
            const Fila = credito ? 'div' : 'button';
            return (
              <Fila key={i.idDetalle} {...(credito ? {} : { type: 'button' as const, 'aria-pressed': activo, onClick: () => alternar(i.idDetalle) })}
                className="w-full flex items-center gap-3 py-3 text-left">
                {!credito && (
                  <span className={cn('h-6 w-6 shrink-0 rounded-full flex items-center justify-center transition-colors', activo ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C5CFDD]')}>
                    {activo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                )}
                <span className={cn('flex-1 min-w-0 leading-tight', !activo && 'opacity-50')}>
                  <span className="block text-[15.5px] font-semibold truncate"><span className="text-[#8A97AB] tabular-nums">{i.cantidad}×</span> {i.nombreProducto}</span>
                  {i.saldo < i.subtotal - 0.001 && <span className="block text-[12.5px] text-[#B26A00] mt-0.5">Debe {q(i.saldo)} de {q(i.subtotal)}</span>}
                </span>
                <span className={cn('text-[15.5px] font-bold tabular-nums', !activo && 'opacity-50')}>{q(i.saldo)}</span>
              </Fila>
            );
          })}
        </div>
      </section>

      {d.saldoCreditoCliente > 0 && !credito && (
        <button type="button" role="switch" aria-checked={d.incluirCreditoEnPago} onClick={() => da.setIncluirCreditoEnPago(!d.incluirCreditoEnPago)}
          className="w-full flex items-center gap-3 py-3 border-y border-[#EEF1F6] text-left">
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[15px] font-semibold">Incluir créditos anteriores <span className="text-[#B26A00] tabular-nums">{q(d.saldoCreditoCliente)}</span></span>
            <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">Se salda también lo que debe de cierres anteriores.</span>
          </span>
          <span className={cn('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200', d.incluirCreditoEnPago ? 'bg-[#0B7C77]' : 'bg-[#C9D3E1]')}>
            <span className={cn('absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(20,40,75,0.25)] transition-transform duration-200', d.incluirCreditoEnPago && 'translate-x-5')} />
          </span>
        </button>
      )}
    </PaginaHoja>
  );
}

/** Abono: cuánto debe (cuenta y crédito), el monto que se recibe y lo que queda. */
function Abono({ v, venta, atras, onAtras }: { v: V; venta: Venta; atras: string; onAtras: () => void }) {
  const d = v.dialogsProps.state, da = v.dialogsProps.actions;
  const credito = venta.estado === 'credito';
  const cuenta = credito ? 0 : venta.saldo || 0;
  const deCredito = credito ? venta.saldo || 0 : d.saldoCreditoCliente;
  const total = cuenta + deCredito;
  const monto = Number(d.montoAbono) || 0;
  // Texto propio para poder escribir "5." sin que el número lo borre; el hook guarda número o ''.
  const [texto, setTexto] = useState(d.montoAbono === '' ? '' : String(d.montoAbono));
  return (
    <PaginaHoja atras={atras} titulo="Abono" onAtras={onAtras} ocupado={d.procesandoGuardado}
      pie={<BotonPie texto={monto > 0 ? `Recibir abono · ${q(monto)}` : 'Escriba el monto'} cargando={d.procesandoGuardado} deshabilitado={monto <= 0} onClick={da.manejarConfirmarAbono} />}>
      {/* Sin cuadros: el monto que se recibe es la cifra grande y se escribe ahí mismo; debajo, cuánto debe y cuánto queda. */}
      <label className="block">
        <span className="block text-[13px] text-[#8A97AB]">Recibe en efectivo</span>
        <span className="flex items-baseline gap-1">
          <span className={cn('text-[44px] leading-none font-extrabold tracking-[-0.035em]', monto > 0 ? 'text-[#14284B]' : 'text-[#C5CFDD]')}>Q</span>
          <input inputMode="decimal" autoFocus value={texto} placeholder="0.00" aria-label="Monto del abono"
            onChange={(e) => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (/^\d*\.?\d{0,2}$/.test(t)) { setTexto(t); da.setMontoAbono(t === '' || t === '.' ? '' : Number(t)); } }}
            onKeyDown={(e) => { if (e.key === 'Enter' && monto > 0) da.manejarConfirmarAbono(); }}
            className="min-w-0 flex-1 bg-transparent outline-none text-[44px] leading-none font-extrabold tabular-nums tracking-[-0.035em] text-[#14284B] placeholder:text-[#C5CFDD] caret-[#0B7C77]" />
        </span>
      </label>

      <div className="divide-y divide-[#EEF1F6] border-y border-[#EEF1F6]">
        {!credito && deCredito > 0 && <Linea t="Cuenta actual" v={q(cuenta)} />}
        {deCredito > 0 && <Linea t={credito ? 'Saldo en crédito' : 'Crédito anterior'} v={q(deCredito)} c="text-[#B26A00]" />}
        <Linea t="Debe en total" v={q(total)} fuerte />
        {monto > 0 && <Linea t="Queda debiendo" v={q(Math.max(0, total - monto))} c="text-[#1F8A4C]" fuerte />}
      </div>
      {deCredito > 0 && <p className="text-[12.5px] text-[#8A97AB] leading-snug">El abono se reparte entre la cuenta y los créditos.</p>}
    </PaginaHoja>
  );
}

function Linea({ t, v, c, fuerte }: { t: string; v: string; c?: string; fuerte?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="text-[15px] text-[#5A6B85]">{t}</span>
      <span className={cn('text-[15.5px] tabular-nums', fuerte ? 'font-bold' : 'font-semibold', c)}>{v}</span>
    </div>
  );
}

/** Cortesía o consumo interno: el cliente o empleado autoriza con su PIN de 4 dígitos. */
function Cortesia({ v, venta }: { v: V; venta: Venta }) {
  const d = v.dialogsProps.state, da = v.dialogsProps.actions;
  const [enviando, setEnviando] = useState(false);
  const confirmar = async () => { if (d.pinConsumo.length < 4 || enviando) return; setEnviando(true); try { await da.confirmarConsumoInterno(); } finally { setEnviando(false); } };
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className="px-6 pt-2 pb-4 text-center">
        <span className="mx-auto h-14 w-14 rounded-full bg-[#EEE8FB] text-[#6B4FBB] flex items-center justify-center"><Gift className="h-7 w-7" strokeWidth={1.9} /></span>
        <DialogTitle className="mt-3 text-[20px] font-bold">Cortesía de {q(venta.saldo)}</DialogTitle>
        <DialogDescription className="mt-1 text-[14px] text-[#5A6B85]">{venta.nombreCliente} autoriza con su PIN. La cuenta queda liquidada como consumo interno.</DialogDescription>
        <input type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={4} autoFocus value={d.pinConsumo}
          onChange={(e) => da.setPinConsumo(e.target.value.replace(/\D/g, '').slice(0, 4))} onKeyDown={(e) => { if (e.key === 'Enter') confirmar(); }}
          aria-label="PIN de autorización" placeholder="••••"
          className="mt-5 mx-auto block w-44 h-14 rounded-full bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] focus:ring-[#6B4FBB] text-center text-[26px] font-bold tracking-[0.5em] outline-none placeholder:text-[#C5CFDD]" />
      </div>
      <div className="shrink-0 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#EDF1F7] grid grid-cols-[auto_1fr] gap-2">
        <button type="button" disabled={enviando} onClick={() => da.setDialogoConsumoInternoAbierto(false)} className="h-[52px] px-5 rounded-full bg-[#EDF1F7] text-[15px] font-bold disabled:opacity-45">Cancelar</button>
        <BotonPie texto="Liquidar como cortesía" cargando={enviando} deshabilitado={d.pinConsumo.length < 4} onClick={confirmar} />
      </div>
    </div>
  );
}
