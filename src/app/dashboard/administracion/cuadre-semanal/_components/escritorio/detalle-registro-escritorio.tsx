'use client';

import { Check, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { q as qq } from '@/components/movil/filas';
import { bloquesRegistro, cuandoRegistro, SUB_VISIBLE, usePagosTarjeta, type Articulo, type Bloque, type RegistroDetalle } from '@/app/dashboard/administracion/cuadre-semanal/_components/detalle-registro-movil';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const Titulo = ({ t, n }: { t: string; n?: number }) => <p className="mb-1 text-[13px] font-semibold text-slate-400">{t}{n !== undefined && ` (${n})`}</p>;
const FilaArticulo = ({ a }: { a: Articulo }) => (
  <div className="flex items-baseline gap-3 py-[7px]">
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block text-[14.5px] text-slate-100">{a.cantidad !== undefined && <span className="tabular-nums text-slate-400">{a.cantidad}× </span>}{a.nombre}</span>
      {(a.unitario !== undefined || a.nota) && <span className="block text-[12.5px] text-slate-400">{a.nota ?? `${qq(a.unitario!)} c/u`}</span>}
    </span>
    <span className="text-[14.5px] font-semibold tabular-nums text-slate-100">{qq(a.total)}</span>
  </div>
);

function Tarjeta({ b, firestore, sucursalId }: { b: Bloque; firestore: any; sucursalId: string }) {
  const { data: pagos, isLoading } = usePagosTarjeta(firestore, sucursalId, b.tarjeta!.inicio, b.tarjeta!.fin);
  if (isLoading) return <Loader2 className="mx-auto h-5 w-5 animate-spin text-sky-400" />;
  if (!pagos?.length) return <p className="py-2 text-center text-[14px] text-slate-400">No hay pagos con tarjeta en este turno.</p>;
  return (
    <div>
      <Titulo t={b.titulo} n={pagos.length} />
      {pagos.map((p) => <FilaArticulo key={p.id} a={{ nombre: p.clienteNombre || 'Sin cliente', nota: `Venta #${p.idVenta} · ${p.fecha?.toDate ? format(p.fecha.toDate(), 'd MMM · h:mm a', { locale: es }) : ''}`, total: p.montoTotalPagado || 0 }} />)}
    </div>
  );
}

/** Detalle de un registro del cuadre semanal en un modal: monto, datos y el botón para marcarlo o quitarlo. */
export function DetalleRegistroEscritorio({ r, onCerrar, onMarcar, firestore, sucursalId }: {
  r: RegistroDetalle | null; onCerrar: () => void; onMarcar: () => void; firestore: any; sucursalId: string;
}) {
  const d = r?.raw || {};
  const tono = r?.entra ? 'text-emerald-400' : 'text-rose-400';
  return (
    <Dialog open={!!r} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0 [&>button]:hidden">
        {r && (
          <div className="grid h-[min(560px,86dvh)] grid-cols-[280px_minmax(0,1fr)]">
            {/* Izquierda: qué es, cuándo, cuánto y si entra en el cuadre. */}
            <aside className="flex flex-col gap-5 bg-[#252526] p-6">
              <div>
                <p className={cn('text-[13px] font-semibold', tono)}>{r.entra ? 'Entrada' : 'Salida'}</p>
                <DialogTitle className="mt-0.5 text-[21px] font-bold leading-tight text-slate-50">{r.titulo}</DialogTitle>
                <DialogDescription className="mt-1 text-[13px] text-slate-400">{cuandoRegistro(r)}</DialogDescription>
              </div>
              <div className="flex flex-1 flex-col justify-center text-center">
                <p className={cn('text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em]', tono)}>{r.entra ? '+' : '−'}{qq(r.monto)}</p>
                {SUB_VISIBLE(r.tipo) && <p className="mt-1 text-[13px] text-slate-400">{r.sub}</p>}
                <p className={cn('mt-3 inline-flex items-center justify-center gap-1.5 self-center text-[13px] font-semibold', r.marcado ? 'text-sky-400' : 'text-slate-400')}>
                  {r.marcado ? <><Check className="h-4 w-4" />Marcado para el cuadre</> : 'Sin marcar'}
                </p>
              </div>
              <button type="button" onClick={onMarcar} style={r.marcado ? undefined : BLANCO}
                className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-bold', r.marcado ? 'bg-[#1e1e1e] text-rose-300 hover:bg-[#313131]' : 'bg-sky-600 hover:bg-sky-500')}>
                {r.marcado ? <><X className="h-4 w-4" />Quitar del cuadre</> : <><Check className="h-4 w-4" />Marcar para el cuadre</>}
              </button>
            </aside>

            {/* Derecha: el desglose del registro. */}
            <div className="flex min-h-0 flex-col">
              <div className="flex justify-end p-3 pb-0">
                <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-[#252526]"><X className="h-4 w-4" /></button>
              </div>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-7 pb-7">
                {bloquesRegistro(r).map((b) => b.tarjeta ? <Tarjeta key={b.titulo} b={b} firestore={firestore} sucursalId={sucursalId} />
                  : b.articulos ? (b.articulos.length > 0 && <div key={b.titulo}><Titulo t={b.titulo} n={b.articulos.length} />{b.articulos.map((a, k) => <FilaArticulo key={k} a={a} />)}</div>)
                  : (
                    <div key={b.titulo}>
                      <Titulo t={b.titulo} />
                      {b.filas!.filter((f) => f.v !== undefined && f.v !== null && f.v !== '').map((f) => (
                        <div key={f.t} className={cn('flex items-baseline justify-between gap-3 py-[7px]', f.fuerte && 'mt-1')}>
                          <span className={cn('text-[14px]', f.fuerte ? 'font-semibold text-slate-100' : 'text-slate-400')}>{f.t}</span>
                          <span className={cn('text-right tabular-nums', f.fuerte ? 'text-[16px] font-bold' : 'text-[14.5px] font-semibold', f.tono === 'malo' ? 'text-rose-400' : f.tono === 'bueno' ? 'text-emerald-400' : 'text-slate-100')}>{f.v}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                {(d.observaciones || d.observacionesEnvio) && <div><Titulo t="Observaciones" /><p className="text-[14.5px] text-slate-200">{d.observaciones || d.observacionesEnvio}</p></div>}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
