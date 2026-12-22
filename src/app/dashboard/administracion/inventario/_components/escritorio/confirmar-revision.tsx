'use client';

import { ClipboardCheck, Save } from 'lucide-react';
import type { useInventario } from '@/app/dashboard/administracion/inventario/_hooks/use-inventario';
import { Cifra, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import { cn } from '@/lib/utils';

/** Aviso antes de guardar la revisión: cuántos productos cambian y cuáles. */
export function ConfirmarRevision({ inv }: { inv: ReturnType<typeof useInventario> }) {
  const total = inv.productosAjuste.length;
  const contados = inv.productosAjuste.filter((p) => p.existenciaFisica !== '').length;
  const cambian = inv.productosAjuste.filter((p) => p.existenciaFisica !== '' && p.diferencia !== 0);
  return (
    <Molde open={inv.alertaGuardado} onCerrar={() => inv.setAlertaGuardado(false)} ocupado={inv.procesando} onConfirmar={() => inv.manejarGuardarAjuste()} tono="sky"
      titulo="Guardar revisión" descripcion={`${contados} de ${total} productos contados`} icono={<ClipboardCheck className="h-[22px] w-[22px] text-sky-400" />}
      confirmar="Guardar revisión" iconoConfirmar={<Save className="h-4 w-4 shrink-0" />}
      izquierda={<Cifra etiqueta="Se ajustan" valor={String(cambian.length)} color={cambian.length ? 'text-amber-400' : 'text-emerald-400'} pie={cambian.length === 1 ? 'producto' : 'productos'} />}
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">{cambian.length ? 'Cambia la existencia de' : 'Todo coincide con el sistema'}</p>
          {cambian.length > 0 && (
            <ul className="-mt-2 max-h-[220px] divide-y divide-[#2e2e2e] overflow-y-auto custom-scrollbar">
              {cambian.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                  <span className="truncate text-slate-200">{p.nombre}</span>
                  <span className="shrink-0 tabular-nums text-slate-400">{p.existencia || 0} → <b className="text-slate-50">{p.existenciaFisica}</b>
                    <b className={cn('ml-2', p.diferencia > 0 ? 'text-sky-400' : 'text-rose-400')}>{p.diferencia > 0 ? `+${p.diferencia}` : `−${Math.abs(p.diferencia)}`}</b></span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[12.5px] leading-snug text-slate-500">Los productos sin contar se guardan con su existencia actual. Al confirmar se ajusta el stock y no se puede deshacer.</p>
        </>
      } />
  );
}
