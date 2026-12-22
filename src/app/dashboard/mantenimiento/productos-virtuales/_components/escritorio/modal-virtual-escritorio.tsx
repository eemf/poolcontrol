'use client';

import { useEffect, useRef } from 'react';
import { Loader2, Save, ShoppingCart, Sparkles, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { q } from '@/components/movil/filas';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import { donde, type HV } from './virtuales-escritorio';

/** Modal dividido para crear o editar un producto virtual: vista previa a la izquierda; formulario a la derecha. */
export function ModalVirtualEscritorio({ h }: { h: HV }) {
  const f = h.form;
  const editando = h.editingProduct;
  const abierto = h.isModalOpen || !!editando;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (abierto) setTimeout(() => ref.current?.focus(), 20); }, [abierto]);
  const cerrar = () => { if (h.loading) return; h.setIsModalOpen(false); h.setEditingProduct(null); };
  const listo = !!f.nombre.trim() && f.precioVenta !== '';
  const d = donde(f);
  const interruptores = [
    { t: 'Ventas', s: 'Se busca y se cobra en el punto de venta', I: ShoppingCart, c: 'text-sky-400', v: f.incluirEnPOS, set: f.setIncluirEnPOS },
    { t: 'Compras', s: 'Se agrega al registrar una compra', I: Truck, c: 'text-amber-400', v: f.incluirEnCompras, set: f.setIncluirEnCompras },
  ];

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[270px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50"><Sparkles className="h-[22px] w-[22px] text-sky-400" />{editando ? `Virtual #${editando.idProductoVirtual}` : 'Nuevo virtual'}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{editando ? 'Cambia el precio, la existencia o dónde aparece.' : 'Un servicio o recarga que se cobra sin ser mercadería.'}</DialogDescription>
            </div>
            <div className="my-auto text-center">
              <p className="mx-auto max-w-[220px] truncate text-[16px] font-bold text-slate-100">{f.nombre.trim() || 'Sin nombre todavía'}</p>
              <p className="text-[38px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-sky-400">{q(Number(f.precioVenta) || 0)}</p>
              <p className={cn('text-[13px] font-semibold', d ? 'text-emerald-400' : 'text-amber-400')}>{d ? `Aparece en ${d}` : 'No aparece en ventas ni compras'}</p>
            </div>
          </aside>

          <form onSubmit={h.handleSubmit} className="flex flex-col gap-4 p-6">
            <label className="block"><span className={ETIQUETA}>Nombre</span>
              <input ref={ref} required value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Ej.: Hora de mesa" className={CAMPO} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <MontoCentrado compacto etiqueta="Precio de venta" valor={String(f.precioVenta)} onCambio={(v) => f.setPrecioVenta(v === '' ? '' : Number(v))} />
              <label className="block"><span className={cn(ETIQUETA, 'pl-0 text-center')}>Existencia</span>
                <input inputMode="numeric" value={f.existencia} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); f.setExistencia(v === '' ? '' : Number(v)); }} onFocus={(e) => e.currentTarget.select()} placeholder="0"
                  className={cn(CAMPO, 'text-center font-semibold tabular-nums')} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {interruptores.map(({ t, s, I, c, v, set }) => (
                <div key={t} className="flex items-center justify-between gap-3 rounded-2xl bg-[#252526] px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-100"><I className={cn('h-4 w-4 shrink-0', c)} />{t}</p>
                    <p className="text-[12px] leading-snug text-slate-400">{s}</p>
                  </div>
                  <Switch checked={v} onCheckedChange={set} aria-label={`Aparece en ${t.toLowerCase()}`} className="border border-[#2e2e2e] data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#1e1e1e] [&>span]:bg-white" />
                </div>
              ))}
            </div>
            <label className="block"><span className={ETIQUETA}>Palabra para buscarlo (opcional; si queda vacía se busca por el nombre)</span>
              <input value={f.codigoBusqueda} onChange={(e) => f.setCodigoBusqueda(e.target.value)} placeholder="Ej.: hora" className={CAMPO} />
            </label>
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              {!listo && <Nota tono="info" className="mr-auto text-[12.5px]">Falta nombre o precio de venta.</Nota>}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={h.loading || !listo} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editando ? 'Guardar cambios' : 'Guardar producto'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
