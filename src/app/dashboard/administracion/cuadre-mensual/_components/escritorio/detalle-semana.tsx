'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { filasCalculo } from '@/app/dashboard/administracion/cuadre-mensual/_components/totales-mes';
import type { CuadreSemanal } from '@/lib/tipos';
import { qN } from './liquidar-mensual';

const Fila = ({ t, v, clase, fuerte }: { t: string; v: string; clase?: string; fuerte?: boolean }) => (
  <div className="flex items-baseline justify-between gap-3 py-[7px]">
    <span className={cn('text-[14px]', fuerte ? 'font-semibold text-slate-100' : 'text-slate-400')}>{t}</span>
    <span className={cn('text-right tabular-nums', fuerte ? 'text-[16px] font-bold text-slate-100' : 'text-[14.5px] font-semibold text-slate-100', clase)}>{v}</span>
  </div>
);

/** Detalle de un cuadre semanal en un modal dividido: cuánto se liquidó, de qué está hecho y entre qué cuentas. */
export function DetalleSemana({ c, marcado, onCerrar, onMarcar }: { c: CuadreSemanal | null; marcado: boolean; onCerrar: () => void; onMarcar: () => void }) {
  const r = c?.resumen;
  const registros = c ? Object.values(c.idsProcesados || {}).reduce((a, x) => a + (x?.length || 0), 0) : 0;
  return (
    <Dialog open={!!c} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0 [&>button]:hidden">
        {c && r && (
          <div className="grid h-[min(540px,86dvh)] grid-cols-[280px_minmax(0,1fr)]">
            <aside className="flex flex-col gap-5 bg-[#252526] p-6">
              <div>
                <p className="text-[13px] font-semibold text-sky-400">Semana</p>
                <DialogTitle className="mt-0.5 text-[21px] font-bold leading-tight text-slate-50">Cuadre semanal #{c.idCuadreSemanal}</DialogTitle>
                <DialogDescription className="mt-1 text-[13px] text-slate-400">{format(c.fecha.toDate(), "EEEE d 'de' MMMM, h:mm a", { locale: es }).replace(/^./, (x) => x.toUpperCase())}</DialogDescription>
              </div>
              <div className="flex flex-1 flex-col justify-center text-center">
                <p className="text-[13px] text-slate-400">Liquidado</p>
                <p className={cn('text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', r.balanceLiquidado < 0 ? 'text-rose-400' : 'text-sky-400')}>{qN(r.balanceLiquidado)}</p>
                <p className="text-[13px] text-slate-400">{registros} {registros === 1 ? 'registro' : 'registros'}</p>
                <p className={cn('mt-3 inline-flex items-center justify-center gap-1.5 self-center text-[13px] font-semibold', marcado ? 'text-sky-400' : 'text-slate-400')}>
                  {marcado ? <><Check className="h-4 w-4" />Marcada para el mes</> : 'Sin marcar'}
                </p>
              </div>
              <button type="button" onClick={onMarcar} style={marcado ? undefined : BLANCO}
                className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-bold', marcado ? 'bg-[#1e1e1e] text-rose-300 hover:bg-[#313131]' : 'bg-sky-600 hover:bg-sky-500')}>
                {marcado ? <><X className="h-4 w-4" />Quitar del mes</> : <><Check className="h-4 w-4" />Marcar para el mes</>}
              </button>
            </aside>

            <div className="flex min-h-0 flex-col">
              <div className="flex justify-end p-3 pb-0">
                <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-[#252526]"><X className="h-4 w-4" /></button>
              </div>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-7 pb-7">
                <div>
                  <p className="mb-1 text-[13px] font-semibold text-slate-400">Cálculo de la semana</p>
                  {filasCalculo(r as unknown as Record<string, number>).map((f) => <Fila key={f.t} t={f.t} v={`${f.sale ? '−' : ''}${q(f.v)}`} clase={f.sale ? 'text-rose-300' : undefined} />)}
                  <Fila t="Balance calculado" v={qN(r.balanceNetoCalculado)} />
                  <Fila t="Liquidado" v={qN(r.balanceLiquidado)} fuerte />
                </div>
                {c.cuentas && (
                  <div>
                    <p className="mb-1 text-[13px] font-semibold text-slate-400">Cuentas</p>
                    <Fila t="Salió de" v={c.cuentas.origenNombre || '—'} />
                    <Fila t="Fue a" v={c.cuentas.destinoNombre || '—'} />
                  </div>
                )}
                {(c as any).observaciones && <div><p className="mb-1 text-[13px] font-semibold text-slate-400">Nota</p><p className="text-[14.5px] text-slate-200">{(c as any).observaciones}</p></div>}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
