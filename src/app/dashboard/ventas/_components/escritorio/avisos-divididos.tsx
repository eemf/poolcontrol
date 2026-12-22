'use client';

import type { ReactNode } from 'react';
import { Loader2, PackageX, Trash2, Undo2, UserX } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Ilustracion, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { V } from './comun';

/** Molde de los avisos destructivos: a la izquierda qué se pierde; a la derecha qué pasa y los botones. */
function Aviso({ open, onOpenChange, icono, titulo, descripcion, etiqueta, monto, detalle, derecha, cancelar, confirmar, onCancelar, onConfirmar, ocupado }: {
  open: boolean; onOpenChange: (o: boolean) => void; icono: ReactNode; titulo: string; descripcion: string; etiqueta: string; monto: number; detalle: ReactNode;
  derecha: ReactNode; cancelar: string; confirmar: string; onCancelar: () => void; onConfirmar: () => void; ocupado?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !ocupado && onOpenChange(o)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[660px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[240px_minmax(0,1fr)]">
          <aside className="flex h-[340px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50">{icono}{titulo}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{descripcion}</DialogDescription>
            </div>
            <div className="flex flex-1 flex-col justify-center text-center">
              <p className="text-[13px] text-slate-400">{etiqueta}</p>
              <p className="text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-rose-400">{qq(monto)}</p>
              <div className="text-[12.5px] text-slate-500">{detalle}</div>
            </div>
          </aside>
          <div className="flex h-[340px] min-w-0 flex-col gap-4 p-6">
            {derecha}
            <div className="flex gap-2">
              <Secundario onClick={onCancelar} disabled={ocupado} className="bg-[#252526]">{cancelar}</Secundario>
              <button type="button" onClick={onConfirmar} disabled={ocupado} style={BLANCO}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-rose-600 px-5 text-[14px] font-bold hover:bg-rose-500 disabled:opacity-60">
                {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 shrink-0" />}<span className="truncate">{confirmar}</span>
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** ¿Descartar cambios? Lista lo nuevo sin guardar que se perdería. */
export function DescartarDividido({ v }: { v: V }) {
  const { state: s, actions: a } = v.dialogsProps;
  const nuevos = v.cartProps.carrito.filter((i) => i.idDetalle === 0);
  const total = nuevos.reduce((t, i) => t + (Number(i.subtotal) || 0), 0);
  const quedarse = () => { a.manejarPermanecerEnVenta?.(); a.setAlertaCancelarVentaAbierta(false); };
  return (
    <Aviso open={s.alertaCancelarVentaAbierta} onOpenChange={(o) => (o ? a.setAlertaCancelarVentaAbierta(true) : quedarse())}
      icono={<Undo2 className="h-[22px] w-[22px] text-rose-400" />} titulo="Descartar" descripcion="Hay cambios sin guardar"
      etiqueta="Sin guardar" monto={total} detalle={`${nuevos.length} ${nuevos.length === 1 ? 'producto nuevo' : 'productos nuevos'}`}
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">Se pierde</p>
          <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
            {nuevos.map((i, n) => (
              <li key={n} className="flex items-center gap-3 rounded-2xl px-2 py-2">
                <span className="w-7 shrink-0 text-[13px] font-bold tabular-nums text-slate-400">{i.cantidad}×</span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-slate-100">{i.nombreProducto}</span>
                <span className="text-[14px] font-bold tabular-nums text-slate-200">{qq(Number(i.subtotal) || 0)}</span>
              </li>
            ))}
          </ul>
          <p className="text-[13px] leading-snug text-slate-400">Se quitan del panel y los productos vuelven al stock. Lo que ya estaba guardado no cambia.</p>
        </>
      }
      cancelar="Seguir editando" confirmar="Descartar cambios" onCancelar={quedarse} onConfirmar={a.manejarConfirmarCancelacion} />
  );
}

/** ¿Quitar producto? Dice qué pasa según si ya estaba guardado y si es un cargo o un producto con stock. */
export function EliminarItemDividido({ v }: { v: V }) {
  const { state: s, actions: a } = v.dialogsProps;
  const it = s.itemParaEliminar?.item;
  const guardado = !!it && it.idDetalle !== 0;
  const cargo = !!it && (it.idProducto === 'item-manual' || it.idProducto?.startsWith('mesa-') || it.idProducto?.startsWith('division-mesa-'));
  const [t, x] = !guardado ? ['Solo se quita del panel', 'Aún no estaba guardado, así que no cambia nada más.']
    : cargo ? ['Se descuenta del saldo', 'El cargo sale de la cuenta en este momento.']
    : ['Vuelve al inventario', 'Se devuelve el stock y el movimiento queda en el Kardex.'];
  return (
    <Aviso open={s.alertaEliminarItemAbierta && !!it} onOpenChange={a.setAlertaEliminarItemAbierta} ocupado={s.procesandoEliminarItem}
      icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />} titulo="Quitar" descripcion={it?.nombreProducto ?? ''}
      etiqueta="Se quita" monto={Number(it?.subtotal) || 0} detalle={it ? `${it.cantidad} × ${qq(Number(it.precioUnitario) || 0)} c/u` : ''}
      derecha={<Ilustracion tono="rose" icono={<PackageX className="h-9 w-9" />} titulo={t} texto={x} />}
      cancelar="Cancelar" confirmar="Quitar producto" onCancelar={() => a.setAlertaEliminarItemAbierta(false)} onConfirmar={a.confirmarEliminarItem} />
  );
}

/** ¿Eliminar cliente? Avisa si todavía debe algo antes de borrar su registro. */
export function EliminarClienteDividido({ v }: { v: V }) {
  const { state: s, actions: a } = v.dialogsProps;
  const c = s.clienteParaEliminar as { id: string; nombre: string } | null;
  const cuentas = c ? a.cuentasDelClienteConSaldo(c.id) : [];
  const debe = cuentas.reduce((t, x) => t + (x.saldo || 0), 0);
  const [t, x] = debe > 0
    ? ['Todavía debe', `Tiene ${cuentas.length} ${cuentas.length === 1 ? 'cuenta' : 'cuentas'} con saldo. ${cuentas.length === 1 ? 'Cóbrala' : 'Cóbralas'} antes de eliminarlo para no perder el registro de quién debe.`]
    : ['Se borra para siempre', 'Su registro desaparece de la lista de clientes. Esta acción no se puede deshacer.'];
  return (
    <Aviso open={s.alertaEliminarAbierta && !!c} onOpenChange={a.setAlertaEliminarAbierta} ocupado={s.procesandoGuardado}
      icono={<UserX className="h-[22px] w-[22px] text-rose-400" />} titulo="Eliminar" descripcion={c?.nombre ?? ''}
      etiqueta="Debe en cuentas" monto={debe} detalle={debe > 0 ? `${cuentas.length} ${cuentas.length === 1 ? 'cuenta' : 'cuentas'}` : 'Sin deudas'}
      derecha={<Ilustracion tono={debe > 0 ? 'amber' : 'rose'} icono={<UserX className="h-9 w-9" />} titulo={t} texto={x} />}
      cancelar="Cancelar" confirmar="Eliminar cliente" onCancelar={() => a.setAlertaEliminarAbierta(false)} onConfirmar={a.manejarConfirmarEliminarCliente} />
  );
}
