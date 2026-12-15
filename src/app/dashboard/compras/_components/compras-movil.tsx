'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Pencil, Plus, Trash2, Truck } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { useCompras } from '../_hooks/use-compras';

type C = ReturnType<typeof useCompras>;
type Compra = C['filteredCompras'][number];

/** Compras en el teléfono: pendientes o todas, el total, buscador y la lista; el detalle en una hoja. */
export function ComprasMovil({ c }: { c: C }) {
  const [abierta, setAbierta] = useState<Compra | null>(null);
  const [cuantos, setCuantos] = useState(PASO);
  // El buscador solo aparece al tocar la lupa (o si ya hay una búsqueda escrita).
  const [buscando, setBuscando] = useState(!!c.searchTerm);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const lista = c.filteredCompras;
  useEffect(() => setCuantos(PASO), [lista]);
  const total = lista.reduce((s, x) => s + (x.montoTotal || 0), 0);
  const fecha = (x: Compra) => format(x.fecha.toDate(), 'd MMM yyyy · h:mm a', { locale: es });

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? (
        <CampoLupa valor={c.searchTerm} onCambio={c.setSearchTerm} placeholder="Proveedor o # compra…" onCerrar={() => setBuscando(false)} />
      ) : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Compras</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={c.handleNew} className="h-9 pl-3 pr-4 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 active:opacity-80">
            <Plus className="h-4 w-4" strokeWidth={2.5} />Nueva
          </button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
        {([[false, `Pendientes (${c.totalPendientes})`], [true, 'Todas']] as const).map(([v, t]) => (
          <button key={t} type="button" onClick={() => c.setMostrarTodas(v)}
            className={cn('h-9 rounded-full text-[14px] font-semibold', c.mostrarTodas === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>{t}</button>
        ))}
      </div>

      <div className="mt-4">
        <p className={cn(CIFRA, 'text-[32px] leading-tight', !c.mostrarTodas && total > 0 && 'text-[#B26A00]')}>{q(total)}</p>
        <p className="text-[13.5px] text-[#5A6B85]">
          {lista.length} {lista.length === 1 ? 'compra' : 'compras'}{c.mostrarTodas ? '' : ' por pagar'}
        </p>
      </div>


      <div className="mt-3 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {c.isLoading ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={Truck} titulo={c.searchTerm ? 'Sin resultados' : c.mostrarTodas ? 'No hay compras' : 'Nada por pagar'}
              texto={c.searchTerm ? `Ninguna coincide con «${c.searchTerm}».` : c.mostrarTodas ? 'Toca Nueva para registrar la primera.' : 'Todas las compras están pagadas.'} />
          : lista.slice(0, cuantos).map((x) => (
            <FilaMov key={x.docId} icono={Truck} tono={x.estado === 'Pagado' ? 'verde' : 'ambar'} titulo={x.proveedorNombre || 'Sin proveedor'}
              sub={`#${x.idCompra} · ${fecha(x)}`} cifra={q(x.montoTotal)}
              pie={<span className={x.estado === 'Pagado' ? 'text-[#1F8A4C]' : 'text-[#B26A00]'}>{x.estado === 'Pagado' ? 'Pagada' : 'Pendiente'}</span>}
              onClick={() => setAbierta(x)} />
          ))}
      </div>
      {!c.isLoading && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <HojaMovil open={!!abierta} onOpenChange={(o) => !o && setAbierta(null)} titulo={abierta ? `Compra #${abierta.idCompra}` : ''}
        sub={abierta ? fecha(abierta) : ''}
        pie={abierta && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { const x = abierta; setAbierta(null); c.setCompraToDelete(x); }}
              className="h-12 rounded-full bg-[#FBE3E0] text-[#C0392B] text-[15px] font-semibold inline-flex items-center justify-center gap-2"><Trash2 className="h-4 w-4" />Eliminar</button>
            <button type="button" onClick={() => { const x = abierta; setAbierta(null); c.handleEdit(x); }}
              className="h-12 rounded-full bg-[#0B7C77] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2"><Pencil className="h-4 w-4" />Editar</button>
          </div>
        )}>
        {abierta && (
          <div className="space-y-5">
            <div>
              <p className={cn(CIFRA, 'text-[30px] leading-tight')}>{q(abierta.montoTotal)}</p>
              <p className="text-[14px] text-[#5A6B85] flex items-center gap-2 mt-0.5">
                {abierta.proveedorNombre || 'Sin proveedor'}
                <span className={cn('h-6 px-2.5 rounded-full text-[12.5px] font-semibold inline-flex items-center', abierta.estado === 'Pagado' ? 'bg-[#E4F4EA] text-[#1F8A4C]' : 'bg-[#FDF0D8] text-[#B26A00]')}>
                  {abierta.estado === 'Pagado' ? 'Pagada' : 'Pendiente de pago'}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[13px] font-semibold text-[#5A6B85] mb-1">Productos ({abierta.items.length})</p>
              <div className="divide-y divide-[#EEF1F6]">
                {abierta.items.map((it, i) => (
                  <div key={i} className="py-2.5 flex items-center gap-3">
                    <span className="flex-1 min-w-0 leading-tight">
                      <span className="block text-[15px] font-semibold truncate">{it.nombreProducto}</span>
                      <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums">
                        {it.tipo === 'producto' ? `${it.cantidad} × ${q(it.costoUnitario)}` : 'Gasto directo'}
                      </span>
                    </span>
                    <span className="text-[15px] font-bold tabular-nums">{q(it.cantidad * it.costoUnitario)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </HojaMovil>
    </div>
  );
}
