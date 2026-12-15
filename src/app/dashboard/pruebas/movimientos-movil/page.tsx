'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useVentas } from '@/app/dashboard/ventas/_hooks/use-ventas';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Interruptor } from '@/components/movil/hoja';
import { cn } from '@/lib/utils';
import type { MovimientoRecientePOS } from '@/app/dashboard/ventas/_types/movimiento-pos';
import { LineaHora, LineaIconos, LineaPorHora, LineaTarjetas } from './_components/lineas-tiempo';
import { HoraDosPisos, HoraIcono, HoraPausas, HoraUnaLinea } from './_components/variantes-hora';

const hace = (min: number) => new Date(Date.now() - min * 60_000);
const mov = (id: number, tipo: MovimientoRecientePOS['tipo'], titulo: string, clienteNombre: string | undefined, idVenta: number | undefined, montoTotal: number, min: number, items?: [number, string][]): MovimientoRecientePOS => ({
  id: `e${id}`, tipo, titulo, descripcion: '', clienteNombre, idVenta, montoTotal, fecha: hace(min), usuarioNombre: 'Edil',
  items: items?.map(([cantidad, nombre]) => ({ cantidad, nombre })),
});
const EJEMPLO: MovimientoRecientePOS[] = [
  mov(1, 'productos_agregados', 'Edición de venta #5828', 'Chava', 5828, 4, 2, [[1, 'Agua pura']]),
  mov(2, 'pago', 'Pago de venta #5830', 'Chino Tigo', 5830, 92, 4),
  mov(3, 'productos_agregados', 'Edición de venta #5826', 'Chino Tigo', 5826, 428, 6, [[6, 'Cerveza Gallo'], [2, 'Coca-Cola'], [20, 'Monedas']]),
  mov(4, 'venta_rapida', 'Venta rápida', undefined, undefined, 15, 9, [[1, 'Papalinas'], [1, 'Agua pura']]),
  mov(5, 'abono', 'Abono a venta #5809', 'Guilder', 5809, 50, 14),
  mov(6, 'item_eliminado', 'Artículo eliminado de venta #5826', 'Chino Tigo', 5826, 12, 22, [[1, 'Cerveza Gallo']]),
  mov(7, 'productos_agregados', 'Edición de venta #5809', 'Guilder', 5809, 286, 33, [[4, 'Cerveza Gallo'], [30, 'Monedas']]),
  mov(8, 'venta_creada', 'Nueva venta #5801', 'Chinovesa', 5801, 44, 58, [[2, 'Cerveza Gallo'], [20, 'Monedas']]),
  mov(9, 'consumo_interno', 'Consumo interno', 'Personal', undefined, 8, 75, [[1, 'Café']]),
];

const DISENOS = [
  { id: 'A', titulo: 'Hora a la izquierda', sub: 'Columna de horas, un riel fino con un punto del color de cada tipo y el contenido a la derecha. Se lee como una agenda.', C: LineaHora },
  { id: 'A1', titulo: 'Hora en dos pisos', sub: 'La hora en negrita con «PM» debajo, y una marca hueca del color del tipo. La hora se lee primero.', C: HoraDosPisos },
  { id: 'A2', titulo: 'Ícono en el riel', sub: 'En lugar del punto, el ícono pequeño del tipo en su color. Entre la A y la B.', C: HoraIcono },
  { id: 'A3', titulo: 'Una sola línea', sub: 'Hora, punto, cliente en negrita y qué pasó en gris, con el monto a la derecha. Si no cabe, baja a una segunda línea en vez de cortarse.', C: HoraUnaLinea },
  { id: 'A4', titulo: 'Con pausas', sub: 'Igual que la A, pero cuando pasan 10 minutos o más sin movimientos, la línea se corta y dice cuánto tiempo pasó.', C: HoraPausas },
  { id: 'B', titulo: 'Íconos en el riel', sub: 'Cada movimiento es un círculo de color con su ícono, unidos por una línea. Se reconoce el tipo sin leer.', C: LineaIconos },
  { id: 'C', titulo: 'Marcas por hora', sub: 'El riel se parte en horas con cuántos movimientos hubo; dentro, filas de una línea con los minutos. La más compacta.', C: LineaPorHora },
  { id: 'D', titulo: 'Tarjetas en el riel', sub: 'Cada movimiento en una tarjeta clara con usuario y los artículos que movió. Para revisar con detalle.', C: LineaTarjetas },
];

export default function PaginaPruebasMovimientos() {
  const v = useVentas();
  const [usarEjemplo, setUsarEjemplo] = useState(true);

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const reales = useMemo(() => v.ultimosMovimientos.slice(0, 10), [v.ultimosMovimientos]);
  const lista = usarEjemplo || reales.length === 0 ? EJEMPLO : reales;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-white px-5 pt-5 pb-32 text-[#14284B] antialiased space-y-7')}>
      <div>
        <h1 className={TITULO}>Movimientos en línea de tiempo</h1>
        <p className="text-[13.5px] text-[#5A6B85] mt-1">Cuatro formas de ver lo último que pasó en Ventas como una línea de tiempo.</p>
      </div>

      {reales.length > 0 && (
        <Interruptor titulo="Usar movimientos de ejemplo" sub="Apáguelo para ver los últimos movimientos reales." activo={usarEjemplo} onChange={setUsarEjemplo} />
      )}

      {DISENOS.map(({ id, titulo, sub, C }) => (
        <section key={id} className="space-y-3">
          <div>
            <h2 className="text-[17px] font-bold">Diseño {id} · {titulo}</h2>
            <p className="text-[13px] text-[#5A6B85] leading-snug mt-0.5">{sub}</p>
          </div>
          <C lista={lista} />
        </section>
      ))}
    </div>
  );
}
