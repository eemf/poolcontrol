'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useVentas } from '@/app/dashboard/ventas/_hooks/use-ventas';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Interruptor } from '@/components/movil/hoja';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import {
  OpcionCompactaAcento,
  OpcionCompactaDobleColumna,
  OpcionTarjetaDelgada,
  OpcionUltraDensa,
  type CuentaDetallePrueba,
} from './_components/opciones-cuentas';

/** Dos cuentas de ejemplo (una completa con crédito/traslado y una normal) para ver densidad real en lista. */
function crearCuentasEjemplo(): CuentaDetallePrueba[] {
  const ahora = new Date();
  const hace10 = new Date(ahora.getTime() - 10 * 60 * 1000);
  const hace25 = new Date(ahora.getTime() - 25 * 60 * 1000);

  const completa: Venta = {
    id: 'demo-1',
    idVenta: 9,
    sucursalId: 'demo',
    fecha: hace10,
    clienteId: 'demo-cli-1',
    nombreCliente: 'Edil',
    total: 32,
    saldo: 27,
    tipoVenta: 'POS',
    metodoPago: null,
    estado: 'Pendiente de pago',
    esTrasladoCuenta: true,
    sucursalOrigenNombre: 'Sucursal 2',
    detalles: [
      { idDetalle: 1, idProducto: 'monedas', nombreProducto: 'Monedas', cantidad: 20, precioUnitario: 1, subtotal: 20, saldo: 15, pagadoEfectivo: 5, pagadoTarjeta: 0, estado: 'Pendiente de pago', esVirtual: true, fechaAgregado: hace10 },
      { idDetalle: 2, idProducto: 'coca', nombreProducto: 'Coca-Cola', cantidad: 2, precioUnitario: 6, subtotal: 12, saldo: 12, pagadoEfectivo: 0, pagadoTarjeta: 0, estado: 'Pendiente de pago', esVirtual: false, fechaAgregado: ahora },
    ],
  };

  const normal: Venta = {
    id: 'demo-2',
    idVenta: 10,
    sucursalId: 'demo',
    fecha: hace25,
    clienteId: 'demo-cli-2',
    nombreCliente: 'Carlos',
    total: 24,
    saldo: 24,
    tipoVenta: 'POS',
    metodoPago: null,
    estado: 'Pendiente de pago',
    detalles: [
      { idDetalle: 3, idProducto: 'gallo', nombreProducto: 'Cerveza Gallo', cantidad: 2, precioUnitario: 12, subtotal: 24, saldo: 24, pagadoEfectivo: 0, pagadoTarjeta: 0, estado: 'Pendiente de pago', esVirtual: false, fechaAgregado: hace25 },
    ],
  };

  return [
    { venta: completa, saldoCreditoLocal: 20, saldoCreditoTrasladado: 15, esRecienActualizada: true },
    { venta: normal, saldoCreditoLocal: 0, saldoCreditoTrasladado: 0, esRecienActualizada: false },
  ];
}

export default function PaginaPruebasCuentasVentasMovil() {
  const v = useVentas();
  const s = v.accountsProps.state;
  const [usarEjemplo, setUsarEjemplo] = useState(true);

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const cuentasReales = useMemo<CuentaDetallePrueba[]>(() => {
    const base = [...s.ventasPendientes, ...s.ventasACredito].slice(0, 2);
    return base.map((venta) => {
      const creditos = venta.estado === 'credito' ? [] : s.ventasACredito.filter((x) => x.clienteId === venta.clienteId);
      const totalCred = creditos.reduce((acc, x) => acc + (x.saldo || 0), 0);
      const trasladado = creditos.reduce((acc, x) => {
        const items = (x.detalles || []).filter((d) => d.esTrasladoCuenta && (d.saldo || 0) > 0).reduce((a, d) => a + (d.saldo || 0), 0);
        if (items > 0) return acc + items;
        return x.esTrasladoCuenta ? acc + (x.saldo || 0) : acc;
      }, 0);
      return {
        venta,
        saldoCreditoLocal: Math.max(0, totalCred - trasladado),
        saldoCreditoTrasladado: trasladado,
        esRecienActualizada: s.ultimaCuentaModificadaId === venta.id,
      };
    });
  }, [s.ventasPendientes, s.ventasACredito, s.ultimaCuentaModificadaId]);

  const cuentasEjemplo = useMemo(() => crearCuentasEjemplo(), []);
  const lista = usarEjemplo || cuentasReales.length === 0 ? cuentasEjemplo : cuentasReales;

  const opciones = [
    {
      id: '1',
      titulo: 'Opción 1 · Compacta 2 líneas + acento (~58 px)',
      sub: 'Línea 1: cliente, #id, hora y saldo. Línea 2: monedas, consumo y crédito/traslado → total.',
      bordeCero: true,
      render: () => (
        <div className="border-t border-[#EEF1F6]">
          {lista.map((c) => <OpcionCompactaAcento key={c.venta.id} c={c} />)}
        </div>
      ),
    },
    {
      id: '2',
      titulo: 'Opción 2 · Doble columna simétrica (~60 px)',
      sub: 'Izquierda: cliente, hora y monedas/consumo. Derecha: saldo arriba y +crédito = total abajo.',
      bordeCero: true,
      render: () => (
        <div className="border-t border-[#EEF1F6]">
          {lista.map((c) => <OpcionCompactaDobleColumna key={c.venta.id} c={c} />)}
        </div>
      ),
    },
    {
      id: '3',
      titulo: 'Opción 3 · Tarjeta delgada (~66 px)',
      sub: 'Tarjetas finas con saldo + (total) arriba y micro-etiquetas de colores abajo.',
      render: () => (
        <div className="space-y-2">
          {lista.map((c) => <OpcionTarjetaDelgada key={c.venta.id} c={c} />)}
        </div>
      ),
    },
    {
      id: '4',
      titulo: 'Opción 4 · Ultra-densa (~54 px)',
      sub: 'Máxima densidad para listas largas: M (monedas), C (consumo) y Total en 2 líneas con chevron.',
      bordeCero: true,
      render: () => (
        <div className="border-t border-[#EEF1F6]">
          {lista.map((c) => <OpcionUltraDensa key={c.venta.id} c={c} />)}
        </div>
      ),
    },
  ];

  return (
    <div
      style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(
        fuenteTexto.variable,
        '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-[#F4F7FB] px-4 pt-5 pb-32 text-[#14284B] antialiased space-y-5',
      )}
    >
      <div>
        <h1 className={TITULO}>Cuentas compactas · 4 opciones</h1>
        <p className="text-[13.5px] text-[#5A6B85] mt-1">
          Cada opción muestra 2 cuentas seguidas para ver el espacio real en lista. Toca cualquier fila para ver sus artículos.
        </p>
      </div>

      {cuentasReales.length > 0 && (
        <Interruptor
          titulo="Usar cuentas de ejemplo"
          sub="Muestra una cuenta completa (monedas, consumo, crédito y traslado) junto a una normal."
          activo={usarEjemplo}
          onChange={setUsarEjemplo}
        />
      )}

      <div className="space-y-6">
        {opciones.map((o) => (
          <section key={o.id} className="space-y-2">
            <div>
              <h2 className="text-[14.5px] font-bold text-[#14284B]">{o.titulo}</h2>
              <p className="text-[12px] text-[#5A6B85] leading-snug">{o.sub}</p>
            </div>
            <div className={cn(o.bordeCero && '-mx-4')}>{o.render()}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
