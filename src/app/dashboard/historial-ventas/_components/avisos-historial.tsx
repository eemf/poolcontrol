'use client';

import type { ReactNode } from 'react';
import { ArrowRight, ArrowRightLeft, Loader2, PackageCheck, Trash2, Undo2, Wallet } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { BLANCO, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { iconoMetodo } from './detalle-venta-escritorio';
import type { PagoConDocId, VentaAgrupada } from '../_hooks/use-historial-ventas';

/** Molde dividido: a la izquierda título y monto centrado; a la derecha qué pasa y los botones. */
function Molde({ open, onCerrar, ocupado, icono, titulo, descripcion, etiqueta, monto, color, detalle, derecha, confirmar, iconoConfirmar, tono, onConfirmar }: {
  open: boolean; onCerrar: () => void; ocupado: boolean; icono: ReactNode; titulo: string; descripcion: [string, string]; etiqueta: string; monto: number; color: string;
  detalle: ReactNode; derecha: ReactNode; confirmar: string; iconoConfirmar: ReactNode; tono: 'rose' | 'sky'; onConfirmar: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !ocupado && onCerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => ocupado && e.preventDefault()}
        className="max-w-[680px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[250px_minmax(0,1fr)]">
          <aside className="flex h-[360px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50">{icono}{titulo}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] leading-snug text-slate-400">{descripcion[0]}<span className="block truncate text-slate-300">{descripcion[1]}</span></DialogDescription>
            </div>
            <div className="flex flex-1 flex-col justify-center text-center">
              <p className="text-[13px] text-slate-400">{etiqueta}</p>
              <p className={cn('text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', color)}>{qq(monto)}</p>
              <div className="text-[12.5px] text-slate-500">{detalle}</div>
            </div>
          </aside>
          <div className="flex h-[360px] min-w-0 flex-col gap-4 p-6">
            {derecha}
            <div className="flex gap-2">
              <Secundario onClick={onCerrar} disabled={ocupado} className="bg-[#252526]">Cancelar</Secundario>
              <button type="button" onClick={onConfirmar} disabled={ocupado} style={BLANCO}
                className={cn('inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold disabled:opacity-60', tono === 'rose' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-600 hover:bg-sky-500')}>
                {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : iconoConfirmar}<span className="truncate">{confirmar}</span>
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Un efecto de la acción: icono plano, qué pasa y su detalle. */
const Efecto = ({ I, color, t, d }: { I: typeof Wallet; color: string; t: ReactNode; d?: ReactNode }) => (
  <li className="flex gap-3 py-2.5">
    <I className={cn('mt-0.5 h-5 w-5 shrink-0', color)} strokeWidth={1.8} />
    <span className="min-w-0 leading-tight">
      <span className="block text-[14px] font-semibold text-slate-100">{t}</span>
      {d && <span className="mt-0.5 block text-[12.5px] leading-snug text-slate-400">{d}</span>}
    </span>
  </li>
);

/** ¿Anular la venta? Lo que sale de la caja, los productos que vuelven y que no se deshace. */
export function AnularVentaDividido({ v, ocupado, onCerrar, onConfirmar }: { v: VentaAgrupada | null; ocupado: boolean; onCerrar: () => void; onConfirmar: () => void }) {
  const productos = v?.ventaOriginal?.detalles || [];
  const n = v?.pagos.length || 0;
  return (
    <Molde open={!!v} onCerrar={onCerrar} ocupado={ocupado} onConfirmar={onConfirmar} tono="rose"
      icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />} titulo="Anular venta" descripcion={[`Venta #${v?.idVenta ?? ''}`, v?.clienteNombre ?? '']}
      etiqueta="Sale de la caja" monto={v?.totalPagadoPeriodo || 0} color="text-rose-400" detalle={`${n} ${n === 1 ? 'pago' : 'pagos'} se revierten`}
      confirmar="Anular venta" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa</p>
          <ul className="-my-2.5 min-h-0 flex-1 divide-y divide-[#2e2e2e] overflow-y-auto">
            <Efecto I={Wallet} color="text-rose-400" t={<>Se descuentan <span className="tabular-nums text-rose-400">{qq(v?.totalPagadoPeriodo || 0)}</span> de la caja</>} d="Los cobros de esta venta dejan de contar en el turno." />
            <Efecto I={PackageCheck} color="text-teal-400" t="Los productos vuelven al inventario"
              d={productos.length ? productos.map((d) => `${d.cantidad}× ${d.nombreProducto}`).join(' · ') : undefined} />
            <Efecto I={Undo2} color="text-amber-400" t="No se puede deshacer" d="Si fue un error, habrá que registrar la venta de nuevo." />
          </ul>
        </>
      } />
  );
}

/** ¿Cambiar la forma de pago? De dónde a dónde pasa el monto. */
export function CambiarMetodoDividido({ pago, ocupado, onCerrar, onConfirmar }: { pago: PagoConDocId | null; ocupado: boolean; onCerrar: () => void; onConfirmar: () => void }) {
  const actual = pago?.metodoPago || 'Efectivo';
  const nuevo = actual === 'Efectivo' ? 'Tarjeta' : 'Efectivo';
  const Metodo = ({ m, on }: { m: string; on?: boolean }) => {
    const I = iconoMetodo(m);
    return (
      <span className={cn('flex flex-1 flex-col items-center gap-2 rounded-2xl py-5', on ? 'bg-sky-500/10 ring-1 ring-inset ring-sky-500/60' : 'bg-[#252526]')}>
        <I className={cn('h-8 w-8', m === 'Tarjeta' ? 'text-sky-400' : 'text-emerald-400')} strokeWidth={1.6} />
        <span className={cn('text-[14px] font-semibold', on ? 'text-slate-50' : 'text-slate-400')}>{m}</span>
      </span>
    );
  };
  return (
    <Molde open={!!pago} onCerrar={onCerrar} ocupado={ocupado} onConfirmar={onConfirmar} tono="sky"
      icono={<ArrowRightLeft className="h-[22px] w-[22px] text-sky-400" />} titulo="Cambiar pago" descripcion={[`Pago #${pago?.idPago ?? ''}`, pago?.clienteNombre ?? '']}
      etiqueta="Monto del pago" monto={pago?.montoTotalPagado || 0} color="text-slate-50" detalle={`Hoy en ${actual.toLowerCase()}`}
      confirmar={`Cambiar a ${nuevo}`} iconoConfirmar={<ArrowRightLeft className="h-4 w-4 shrink-0" />}
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">El pago pasa de</p>
          <div className="flex items-center gap-3">
            <Metodo m={actual} /><ArrowRight className="h-5 w-5 shrink-0 text-slate-500" /><Metodo m={nuevo} on />
          </div>
          <p className="flex-1 text-[13px] leading-snug text-slate-400">
            El monto se mueve en la caja del turno: sale de {actual.toLowerCase()} y entra en {nuevo.toLowerCase()}. La venta y sus productos no cambian.
          </p>
        </>
      } />
  );
}
