'use client';

import { PackageOpen, Save, Search, Trash2, Truck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { BLANCO, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Loader2 } from 'lucide-react';
import type { useCompras } from '@/app/dashboard/compras/_hooks/use-compras';
import { EntradaCompra } from './entrada-compra';

/** Modal dividido de compra: a la izquierda el proveedor y el total; a la derecha lo que se compra y los botones. */
export function ModalCompra({ c }: { c: ReturnType<typeof useCompras> }) {
  const items = c.itemsEnCompra;
  const total = items.reduce((s, i) => s + i.cantidad * i.costoUnitario, 0);
  const unidades = items.filter((i) => i.tipo === 'producto').reduce((s, i) => s + i.cantidad, 0);
  const editando = c.editingCompra;
  const proveedor = c.proveedores.find((p) => p.docId === c.proveedorSeleccionadoId);
  const falta = !c.proveedorSeleccionadoId ? 'Elige el proveedor para empezar.' : !items.length ? 'Agrega al menos un artículo.' : '';
  const cerrar = () => !c.loading && c.setIsModalOpen(false);

  return (
    <Dialog open={c.isModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}
        className="max-w-[1000px] gap-0 overflow-visible rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid h-[min(640px,88dvh)] grid-cols-[300px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-6 rounded-l-[26px] bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50"><Truck className="h-[22px] w-[22px] text-sky-400" />{editando ? `Compra #${editando.idCompra}` : 'Nueva compra'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Al guardar, el inventario se corrige con los cambios.' : 'Lo que agregues se suma al inventario al registrarla.'}</DialogDescription>
            </div>
            <label className="block">
              <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Proveedor</span>
              <AutocompleteInput placeholder="Buscar o crear proveedor…" icon={Search} value={c.proveedorSeleccionadoId}
                options={c.proveedores.map((p) => ({ value: p.docId, label: p.nombre }))} onValueChange={c.setProveedorSeleccionadoId}
                onCreateNew={c.handleCrearProveedor} onOptionAction={c.handleRequestDeleteProveedor} onClick={(e) => e.currentTarget.select()}
                className="h-11 rounded-full border-[#2e2e2e] bg-[#1e1e1e] text-[15px]" />
            </label>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
              <span className="grid h-24 w-24 place-items-center rounded-full bg-sky-500/10 ring-8 ring-sky-500/[0.04]">
                <Truck className="h-11 w-11 text-sky-400" strokeWidth={1.5} />
              </span>
              <p className="mt-3 max-w-[220px] truncate text-[15px] font-semibold text-slate-200">{proveedor?.nombre ?? 'Sin proveedor'}</p>
              <p className="max-w-[220px] text-[12.5px] text-slate-500">{proveedor ? 'Entrega la mercadería de esta compra.' : 'Elige quién te vende para empezar.'}</p>
            </div>
            <div className="text-center">
              <p className="text-[13px] text-slate-400">Total de la compra</p>
              <p className="text-[40px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">{qq(total)}</p>
              <p className="text-[12.5px] text-slate-400">{items.length ? `${items.length} ${items.length === 1 ? 'artículo' : 'artículos'}${unidades ? ` · ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'} al inventario` : ''}` : 'Sin artículos todavía'}</p>
            </div>
          </aside>

          <div className="flex min-h-0 min-w-0 flex-col gap-4 p-6">
            <EntradaCompra key={editando?.docId ?? 'nueva'} abierto={c.isModalOpen} proveedorId={c.proveedorSeleccionadoId} productos={c.productosConDocId}
              compras={c.comprasHistorialProveedor} editandoId={editando?.docId} items={items} onItems={c.setItemsEnCompra} />

            <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 custom-scrollbar">
              {items.length ? (
                <ul>
                  {items.map((it, i) => (
                    <li key={i} className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#252526]">
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[15px] font-semibold text-slate-100">{it.nombreProducto}</span>
                        <span className="block text-[12.5px] text-slate-400">{it.tipo === 'producto' ? `${it.cantidad} × ${qq(it.costoUnitario)}` : 'Gasto directo'}</span>
                      </span>
                      <span className="text-[15px] font-bold tabular-nums text-slate-100">{qq(it.cantidad * it.costoUnitario)}</span>
                      <button type="button" aria-label={`Quitar ${it.nombreProducto}`} onClick={() => c.setItemsEnCompra(items.filter((_, j) => j !== i))}
                        className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-[#313131] hover:text-rose-400">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                  <PackageOpen className="h-10 w-10 text-slate-600" strokeWidth={1.5} />
                  <p className="text-[15px] font-semibold text-slate-200">Aún no hay artículos</p>
                  <p className="max-w-[300px] text-[13px] text-slate-400">Escribe la cantidad, busca el producto y su precio. Enter pasa al siguiente campo y al final lo agrega.</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              {falta && <p className="min-w-0 flex-1 truncate text-[13px] text-amber-400">{falta}</p>}
              <div className="ml-auto flex gap-2">
                <Secundario onClick={cerrar} disabled={c.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
                <button type="button" onClick={(e) => c.handleSubmit(e as unknown as React.FormEvent)} disabled={c.loading || !!falta} style={BLANCO}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                  {c.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Registrar compra'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
