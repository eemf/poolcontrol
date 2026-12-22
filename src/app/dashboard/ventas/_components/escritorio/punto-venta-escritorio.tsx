'use client';

import { ShoppingCart } from 'lucide-react';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import type { V } from './comun';
import { POSDialogs } from '../pos-dialogs';
import { TrasladoCuentaDividido } from './traslado-cuenta-dividido';
import { TrasladoSucursalDividido } from './traslado-sucursal-dividido';
import { CortesiaDividida } from './cortesia-dividida';
import { CreditoDividido } from './credito-dividido';
import { DeudaActivaDividida } from './deuda-activa-dividida';
import { DescartarDividido, EliminarClienteDividido, EliminarItemDividido } from './avisos-divididos';
import { MovimientosDividido } from './movimientos-dividido';
import { AccesosPOS } from './encabezado-pos';
import { VentaPanel } from './venta-panel';
import { CuentasPOS } from './cuentas-pos';
import { PagoDividido } from './pago-dividido';

/** Punto de venta de escritorio: venta a la izquierda, cuentas a la derecha y todos sus modales divididos. */
export function PuntoVentaEscritorio({ v }: { v: V }) {
  const { dialogsProps: d } = v;
  const abrirMov = () => v.setDialogoMovimientosAbierto(true);
  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Punto de venta" descripcion="Ventas, cuentas abiertas y créditos." icono={ShoppingCart} accesos={<AccesosPOS />} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <VentaPanel f={v.formProps} c={v.cartProps} />
        <CuentasPOS p={v.accountsProps} ultima={v.ultimaAccion} onMovimientos={abrirMov} />
      </div>
      <PagoDividido {...d} />
      {/* POSDialogs queda solo por compatibilidad: todos sus diálogos se reemplazan aquí. */}
      <POSDialogs {...d} state={{ ...d.state, dialogoPagoAbierto: false, dialogoTrasladoSucursalAbierto: false, dialogoConsumoInternoAbierto: false, alertaCreditoMonedasAbierta: false, alertaClienteConCreditoAbierta: false, alertaCancelarVentaAbierta: false, alertaEliminarItemAbierta: false, alertaEliminarAbierta: false }} />
      <CortesiaDividida {...d} />
      <CreditoDividido {...d} />
      <DeudaActivaDividida v={v} />
      <DescartarDividido v={v} />
      <EliminarItemDividido v={v} />
      <EliminarClienteDividido v={v} />
      {d.actions.setDialogoTrasladoSucursalAbierto && d.actions.manejarConfirmarTrasladoSucursal && d.state.sucursalId && (
        <TrasladoSucursalDividido open={Boolean(d.state.dialogoTrasladoSucursalAbierto)} onOpenChange={d.actions.setDialogoTrasladoSucursalAbierto}
          venta={d.state.ventaParaTrasladoSucursal ?? null} sucursalActualId={d.state.sucursalId} procesando={Boolean(d.state.procesandoTrasladoSucursal)} onConfirmar={d.actions.manejarConfirmarTrasladoSucursal} />
      )}
      <TrasladoCuentaDividido {...v.trasladoProps} />
      <MovimientosDividido open={v.dialogoMovimientosAbierto} onOpenChange={v.setDialogoMovimientosAbierto} movimientos={v.ultimosMovimientos} />
    </div>
  );
}
