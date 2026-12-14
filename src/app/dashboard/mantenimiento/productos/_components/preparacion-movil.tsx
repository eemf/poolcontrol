'use client';

import React, { useState } from 'react';
import { Minus, Plus, Trash2, X } from '@/components/movil/iconos';
import { FilaMonto } from '@/components/movil/filas';
import { Cabecera, CampoBuscar, norm } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import type { Preparacion } from '@/lib/tipos';
import type { ProductoConDocId } from '../_hooks/use-catalogo-productos';

type Ing = Preparacion['ingredientes'][number] & { nombreProducto?: string };

/**
 * Página para crear o editar una preparación (variante con su precio) y los productos que descuenta del inventario.
 * Elegir un producto se hace en la misma página (cambia a la lista).
 */
export function EditarPreparacion({ inicial, productos, onListo, onQuitar, onAtras }: {
  inicial: Preparacion | null; productos: ProductoConDocId[];
  onListo: (p: Preparacion) => void; onQuitar?: () => void; onAtras: () => void;
}) {
  const [nombre, setNombre] = useState(inicial?.nombre || '');
  const [precio, setPrecio] = useState<number | ''>(inicial?.precioVenta ?? '');
  const [ings, setIngs] = useState<Ing[]>((inicial?.ingredientes as Ing[]) || []);
  const [eligiendo, setEligiendo] = useState(false);
  const [texto, setTexto] = useState('');
  const nombreDe = (i: Ing) => productos.find((p) => p.docId === i.productoId)?.nombre || i.nombreProducto || 'Producto';
  const cambiar = (k: number, d: number) => setIngs((l) => l.map((x, j) => (j === k ? { ...x, cantidad: Math.max(1, (x.cantidad || 1) + d) } : x)));

  if (eligiendo) {
    const lista = productos.filter((p) => norm(p.nombre).includes(norm(texto)));
    return (
      <>
        <Cabecera titulo="¿Qué producto descuenta?" onAtras={() => setEligiendo(false)} />
        <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar producto…" />
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
          <div className="rounded-2xl bg-white divide-y divide-[#EEF1F6]">
            {lista.map((p) => (
              <button key={p.docId} type="button" className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-[#F4F7FB]"
                onClick={() => {
                  const k = ings.findIndex((i) => i.productoId === p.docId);
                  if (k >= 0) cambiar(k, 1); else setIngs([...ings, { productoId: p.docId, nombreProducto: p.nombre, cantidad: 1 }]);
                  setEligiendo(false); setTexto('');
                }}>
                <span className="flex-1 min-w-0 text-[15.5px] font-semibold truncate">{p.nombre}</span>
                <span className="text-[13px] text-[#8A97AB] tabular-nums">{p.existencia} en existencia</span>
              </button>
            ))}
            {!lista.length && <p className="px-4 py-6 text-center text-[14px] text-[#8A97AB]">Ningún producto con «{texto}».</p>}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Cabecera titulo={inicial ? 'Editar preparación' : 'Nueva preparación'} onAtras={onAtras} />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 space-y-5">
        <div className="rounded-2xl bg-white divide-y divide-[#EEF1F6] overflow-hidden">
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre (ej. Con clamato)" autoFocus={!inicial}
            className="w-full h-[52px] px-4 bg-transparent text-[16px] font-semibold outline-none placeholder:text-[#8A97AB] placeholder:font-normal" />
          <FilaMonto etiqueta="Precio de venta" valor={precio} onCambio={setPrecio} />
        </div>

        <div>
          <p className="text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5">Descuenta del inventario</p>
          <div className="rounded-2xl bg-white divide-y divide-[#EEF1F6]">
            {ings.map((i, k) => (
              <div key={`${i.productoId}-${k}`} className="flex items-center gap-2 pl-4 pr-2 py-2">
                <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{nombreDe(i)}</span>
                <button type="button" aria-label="Menos" onClick={() => cambiar(k, -1)} className="h-8 w-8 rounded-full bg-[#F1F4F8] grid place-items-center"><Minus className="h-4 w-4" /></button>
                <span className="w-7 text-center text-[16px] font-bold tabular-nums">{i.cantidad}</span>
                <button type="button" aria-label="Más" onClick={() => cambiar(k, 1)} className="h-8 w-8 rounded-full bg-[#F1F4F8] grid place-items-center"><Plus className="h-4 w-4" /></button>
                <button type="button" aria-label={`Quitar ${nombreDe(i)}`} onClick={() => setIngs(ings.filter((_, j) => j !== k))} className="h-8 w-8 rounded-full grid place-items-center text-[#B7C1D1] active:text-[#C0392B]"><X className="h-4 w-4" /></button>
              </div>
            ))}
            <button type="button" onClick={() => setEligiendo(true)} className="w-full px-4 py-3.5 flex items-center gap-2 text-[15px] font-semibold text-[#0B7C77] active:bg-[#F4F7FB]">
              <Plus className="h-5 w-5" />Agregar producto
            </button>
          </div>
          <p className="mt-1.5 px-1 text-[12.5px] text-[#8A97AB]">Al vender esta preparación se restan estas cantidades.</p>
        </div>

        {onQuitar && (
          <button type="button" onClick={onQuitar} className="w-full h-11 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]">
            <Trash2 className="h-4 w-4" />Quitar preparación
          </button>
        )}
      </div>
      <div className="shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#E3E8F0] bg-[#F4F7FB]">
        <button type="button" disabled={!nombre.trim() || precio === ''} onClick={() => onListo({ nombre: nombre.trim(), precioVenta: Number(precio), ingredientes: ings })}
          className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold disabled:opacity-45">Listo</button>
      </div>
    </>
  );
}
