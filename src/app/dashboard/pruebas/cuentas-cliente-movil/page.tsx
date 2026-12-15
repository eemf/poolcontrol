'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useVentas } from '@/app/dashboard/ventas/_hooks/use-ventas';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Interruptor } from '@/components/movil/hoja';
import { fecha } from '@/app/dashboard/ventas/_components/movil/comun';
import { cn } from '@/lib/utils';
import {
  DisenoBarra, DisenoDesplegable, DisenoEtiquetas, DisenoFicha, type CuentaClientePrueba,
} from './_components/disenos-cliente';
import { VarianteCompacta, VarianteContorno, VarianteTotal, VarianteUnica } from './_components/variantes-etiquetas';

const hace = (min: number) => new Date(Date.now() - min * 60_000);
const EJEMPLO: CuentaClientePrueba[] = [
  { id: 'e1', idVenta: 34047, nombre: 'Mendez', fecha: hace(20), saldo: 20, creditos: [] },
  { id: 'e2', idVenta: 34043, nombre: 'Cocapresta', fecha: hace(29), saldo: 60, creditos: [{ idVenta: 33911, saldo: 35, fecha: hace(60 * 30), traslado: true, origen: 'Sucursal 2' }] },
  { id: 'e3', idVenta: 34037, nombre: 'Coca', fecha: hace(74), saldo: 14, creditos: [] },
  { id: 'e4', idVenta: 33970, nombre: 'Carlos', fecha: hace(500), saldo: 24, creditos: [
    { idVenta: 33802, saldo: 18, fecha: hace(60 * 26), traslado: false },
    { idVenta: 33650, saldo: 12.5, fecha: hace(60 * 50), traslado: true, origen: 'Sucursal 3' },
  ] },
];

const DISENOS = [
  { id: '1', titulo: 'Etiquetas de deuda', sub: 'Debajo del nombre aparece una etiqueta por crédito y por traslado; a la derecha el saldo de la cuenta y el total del cliente. Las cuentas sin deuda quedan igual que ahora.', C: DisenoEtiquetas },
  { id: '1A', titulo: 'Etiquetas con contorno', sub: 'Igual que el 1, pero las etiquetas llevan solo un borde de color y no tienen ícono: se notan sin competir con el nombre.', C: VarianteContorno },
  { id: '1B', titulo: 'Una sola etiqueta', sub: 'En vez de una etiqueta por deuda, una sola: «Debe Q30.50 más», con puntos ámbar (crédito) y violeta (traslado).', C: VarianteUnica },
  { id: '1C', titulo: 'Total al frente', sub: 'A la derecha va lo que debe el cliente en total. La cuenta abierta pasa a ser una etiqueta verde junto al crédito y al traslado.', C: VarianteTotal },
  { id: '1D', titulo: 'Compacta en dos líneas', sub: 'Sin tercera línea: los montos de crédito y traslado van con su ícono al lado del número de cuenta. La fila mide lo mismo que hoy.', C: VarianteCompacta },
  { id: '2', titulo: 'Desplegable en la fila', sub: 'La lista se ve como hoy. La flecha abre, ahí mismo, el desglose: esta cuenta, crédito anterior, traslados y total.', C: DisenoDesplegable },
  { id: '3', titulo: 'Total con barra', sub: 'Manda el total del cliente. Una barra fina muestra qué parte es cuenta (verde), crédito (ámbar) y traslado (violeta).', C: DisenoBarra },
  { id: '4', titulo: 'Ficha del cliente', sub: 'La lista queda limpia, con puntos de color si debe crédito o traslado. Al tocar se abre una hoja con el total y cada cuenta de donde viene.', C: DisenoFicha },
];

export default function PaginaPruebasCuentasCliente() {
  const v = useVentas();
  const s = v.accountsProps.state;
  const [usarEjemplo, setUsarEjemplo] = useState(true);

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  // Cuentas abiertas reales con los créditos del mismo cliente (los trasladados se marcan como traslado).
  const reales = useMemo<CuentaClientePrueba[]>(() => s.ventasPendientes.slice(0, 6).map((x) => ({
    id: x.id, idVenta: x.idVenta, nombre: x.nombreCliente, fecha: fecha(x.fecha), saldo: x.saldo || 0,
    creditos: s.ventasACredito.filter((c) => c.clienteId === x.clienteId && (c.saldo || 0) > 0).map((c) => ({
      idVenta: c.idVenta, saldo: c.saldo || 0, fecha: fecha(c.fecha), origen: c.sucursalOrigenNombre,
      traslado: !!(c.esTrasladoCuenta || c.detalles?.some((d) => d.esTrasladoCuenta)),
    })),
  })), [s.ventasPendientes, s.ventasACredito]);

  const lista = usarEjemplo || reales.length === 0 ? EJEMPLO : reales;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-white px-5 pt-5 pb-32 text-[#14284B] antialiased space-y-6')}>
      <div>
        <h1 className={TITULO}>Cuentas con datos del cliente</h1>
        <p className="text-[13.5px] text-[#5A6B85] mt-1">Cuatro formas de ver, desde la lista de cuentas, cuánto debe cada cliente en crédito y en traslados. Toque las filas para probarlas.</p>
      </div>

      {reales.length > 0 && (
        <Interruptor titulo="Usar cuentas de ejemplo" sub="Apáguelo para ver sus cuentas abiertas reales." activo={usarEjemplo} onChange={setUsarEjemplo} />
      )}

      {DISENOS.map(({ id, titulo, sub, C }) => (
        <section key={id}>
          <h2 className="text-[17px] font-bold">Diseño {id} · {titulo}</h2>
          <p className="text-[13px] text-[#5A6B85] leading-snug mt-0.5">{sub}</p>
          <h3 className="mt-3 pb-0.5 text-[13px] font-medium text-[#5A6B85]">Cuentas</h3>
          <div className="-mx-5 border-y border-[#EEF1F6] divide-y divide-[#EEF1F6]">
            {lista.map((c) => <C key={c.id} c={c} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
