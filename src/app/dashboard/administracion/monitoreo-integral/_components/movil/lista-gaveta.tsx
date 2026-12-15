'use client';

import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Banknote, LayoutGrid, ReceiptText } from '@/components/movil/iconos';
import { Vacio } from '@/components/movil/vacio';
import { Buscador, Chips, FilaApertura, FilaMov, PASO, VerMas, esAlquiler, fechaLarga, hace, q, toDate, type Detalle, type M } from './comun';

type Tipo = 'todos' | 'consumo' | 'alquiler';
type Cobro = M['flujoGavetaList'][number];

/** Cobros en gaveta: búsqueda (cliente, # pago, # venta), Todos / Productos / Mesas, orden, agrupados por hora y apertura. */
export function ListaGaveta({ m, onDetalle }: { m: M; onDetalle: (d: Detalle) => void }) {
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<Tipo>('todos');
  const [asc, setAsc] = useState(false);
  const [limite, setLimite] = useState(PASO);
  const flujo = m.flujoGavetaList;
  const mesas = useMemo(() => flujo.filter(esAlquiler).length, [flujo]);

  const lista = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return flujo
      .filter((p) => !t || (p.clienteNombre || '').toLowerCase().includes(t) || String(p.idPago || '').includes(t) || String(p.idVenta || '').includes(t))
      .filter((p) => tipo === 'todos' || (tipo === 'alquiler') === esAlquiler(p))
      .sort((a, b) => (toDate(a.fecha).getTime() - toDate(b.fecha).getTime()) * (asc ? 1 : -1));
  }, [flujo, texto, tipo, asc]);
  const visibles = lista.slice(0, limite);
  const inicio = m.configPeriodo!.inicio;
  // Turnos de más de un día: la hora lleva también la fecha.
  const largo = (m.configPeriodo!.fin ?? new Date()).getTime() - inicio.getTime() > 86400000;

  const apertura = (
    <FilaApertura icono={Banknote} tono="teal" titulo="Fondo inicial de caja" sub={`Apertura · ${format(inicio, 'dd/MM/yyyy h:mm a', { locale: es })}`}
      cifra={q(m.resumenGaveta.inicial)} pie="saldo inicial" />
  );

  return (
    <>
      <Buscador valor={texto} onCambio={setTexto} placeholder="Cliente, # pago o # venta" asc={asc} onOrden={setAsc} filtrado={tipo !== 'todos'}
        filtros={<Chips<Tipo> valor={tipo} onCambio={setTipo} opciones={[['todos', 'Todos', flujo.length], ['consumo', 'Productos', flujo.length - mesas], ['alquiler', 'Mesas', mesas]]} />} />
      <div className="flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {(asc || lista.length === 0) && apertura}
        {m.isLoadingPagos ? <Vacio titulo="Cargando cobros…" /> : lista.length === 0 ? (
          <Vacio icono={ReceiptText} titulo={texto ? 'Ningún cobro coincide' : 'Sin cobros en este turno'} texto="Los cobros registrados en el punto de venta aparecerán aquí." />
        ) : (
          visibles.map((p) => <Cobro key={p.id || p.idPago} p={p} largo={largo} onDetalle={onDetalle} />)
        )}
        <VerMas resto={lista.length - visibles.length} onClick={() => setLimite(limite + PASO)} />
        {!asc && lista.length > 0 && apertura}
      </div>
    </>
  );
}

function Cobro({ p, largo, onDetalle }: { p: Cobro; largo: boolean; onDetalle: (d: Detalle) => void }) {
  const mesa = esAlquiler(p);
  const cliente = p.clienteNombre || 'Consumidor final';
  const abrir = () => onDetalle({
    titulo: `Pago #${p.idPago}`,
    sub: cliente,
    filas: [
      ['Fecha', fechaLarga(p.fecha)], ['Hace', hace(p.fecha)],
      ...(p.idVenta ? [['Venta', `#${p.idVenta}`] as [string, string]] : []),
      ['Forma de pago', p.metodoPago || '—'], ['Tipo', mesa ? 'Alquiler de mesa' : 'Consumo'],
      ['Cobrado', `+${q(p.montoConsumo)}`, 'text-[#1F8A4C]'], ['Fondo después', q(p.saldoAcumulado)],
    ],
    seccion: {
      titulo: 'Qué se pagó',
      filas: (p.itemsSaldados || []).map((it) => [
        `${it.nombreProducto || 'Producto'}${it.cantidad && it.cantidad > 1 ? ` × ${it.cantidad}` : ''}${it.esVirtual ? ' (no entra a gaveta)' : ''}`,
        q(it.montoAplicado || 0),
        it.esVirtual ? 'text-[#8A97AB]' : undefined,
      ]),
    },
  });
  return (
    <FilaMov icono={mesa ? LayoutGrid : Banknote} tono={mesa ? 'marino' : 'teal'} titulo={cliente}
      sub={`${format(toDate(p.fecha), largo ? 'd MMM · h:mm a' : 'h:mm a', { locale: es })} · ${mesa ? 'Mesa' : 'Productos'}`}
      cifra={`+${q(p.montoConsumo)}`} cifraClase="text-[#1F8A4C]" onClick={abrir} />
  );
}
