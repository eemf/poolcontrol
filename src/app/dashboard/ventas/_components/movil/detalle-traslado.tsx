'use client';

import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { q } from '@/components/movil/filas';
import { FilaPlana } from '@/components/movil/monto-grande';
import type { DetalleVenta, TrasladoCuentaInterSucursal } from '@/lib/tipos';

/**
 * Traslado de una venta a otra sucursal: de qué venta y cliente salió, a qué venta y cliente llegó, y los productos
 * que se llevaron con lo que debían (la copia que el traslado guardó de la venta al momento de trasladarla).
 */
export function DetalleTraslado({ id }: { id: string }) {
  const firestore = useFirestore();
  const [t, setT] = useState<TrasladoCuentaInterSucursal | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    getDoc(doc(firestore, 'traslados_cuentas', id))
      .then((d) => { if (vivo) setT(d.exists() ? (d.data() as TrasladoCuentaInterSucursal) : null); })
      .catch(() => { if (vivo) setT(null); });
    return () => { vivo = false; };
  }, [firestore, id]);

  if (t === undefined) return <p className="py-4 text-center text-[14px] text-[#8A97AB]">Cargando traslado…</p>;
  if (!t) return <p className="py-4 text-center text-[14px] text-[#8A97AB]">No se encontró el detalle de este traslado.</p>;
  const productos = ((t.detallesSnapshot || []) as DetalleVenta[]).filter((d) => (Number(d.saldo) || 0) > 0.009);
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {[['Sale de', t.sucursalOrigenNombre, `Venta #${t.idVentaOrigen}`, t.clienteOrigenNombre],
          ['Llega a', t.sucursalDestinoNombre, `Venta #${t.idVentaDestino}`, t.clienteDestinoNombre]].map(([titulo, suc, venta, cli]) => (
          <div key={titulo} className="rounded-2xl bg-[#F4F7FB] border border-[#E6EBF2] px-3 py-2.5 min-w-0 leading-tight">
            <p className="text-[11.5px] text-[#8A97AB]">{titulo}</p>
            <p className="mt-0.5 text-[14px] font-bold break-words">{suc}</p>
            <p className="mt-1 text-[12.5px] text-[#5A6B85]">{venta}</p>
            <p className="text-[12.5px] text-[#5A6B85] break-words">{cli}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[13px] font-semibold text-[#5A6B85]">Productos trasladados</p>
      <div className="divide-y divide-[#EEF1F6]">
        {productos.map((d) => {
          const pagado = (Number(d.subtotal) || 0) - (Number(d.saldo) || 0);
          return (
            <div key={d.idDetalle} className="flex items-center gap-3 py-2.5">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold break-words">{d.nombreProducto}</span>
                {pagado > 0.009 && <span className="block mt-0.5 text-[12.5px] text-[#B26A00]">Ya tenía pagado {q(pagado)}</span>}
              </span>
              <span className="shrink-0 text-right leading-tight">
                <span className="block text-[15px] font-bold tabular-nums">{q(Number(d.saldo) || 0)}</span>
                <span className="block mt-0.5 text-[12.5px] text-[#8A97AB] tabular-nums">{d.cantidad} × {q(d.precioUnitario)}</span>
              </span>
            </div>
          );
        })}
      </div>
      <FilaPlana t="Total trasladado" v={q(t.montoTrasladado)} fuerte />
      {(t.montoPagadoEnDestino || 0) > 0.009 && (
        <FilaPlana t={`Pagado en ${t.sucursalDestinoNombre}`} v={q(t.montoPagadoEnDestino)} clase="text-[#1F8A4C]" />
      )}
    </div>
  );
}
