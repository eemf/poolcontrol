import type { ReactNode } from 'react';
import { ArrowRight, Loader2, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';

/** Monto con el signo delante de la Q. */
export const qN = (n: number) => (n < 0 ? `−${qq(-n)}` : qq(n));

type Cifra = [titulo: string, valor: string, color: string];
type Cuentas = { origenNombre?: string; destinoNombre?: string };

/** Detalle de un cuadre, igual al de los cierres: título y estado, cifras en fila, cuentas, secciones y nota. */
export function DetalleCuadre({ titulo, sub, estado, cifras, cuentas, nota, children }: {
  titulo: string; sub: string; estado?: ReactNode; cifras: Cifra[]; cuentas?: Cuentas; nota?: string; children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[22px] font-bold text-slate-50">{titulo}</p>
          <p className="text-[13px] text-slate-400">{sub}</p>
          {cuentas?.origenNombre && (
            <p className="mt-1 flex items-center gap-2 text-[13px] text-slate-400">Cuenta <span className="font-semibold text-slate-200">{cuentas.origenNombre}</span>
              {cuentas.destinoNombre !== cuentas.origenNombre && <><ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" /><span className="font-semibold text-slate-200">{cuentas.destinoNombre}</span></>}
            </p>
          )}
        </div>
        {estado}
      </header>
      <div className="grid grid-cols-2 gap-y-4 border-y border-[#2e2e2e] py-4 2xl:grid-cols-4 2xl:divide-x 2xl:divide-[#2e2e2e]">
        {cifras.map(([t, v, color]) => (
          <div key={t} className="min-w-0 2xl:px-5 2xl:first:pl-0">
            <p className="text-[12.5px] text-slate-400">{t}</p>
            <p className={cn('text-[22px] font-extrabold tabular-nums tracking-[-0.02em]', color)}>{v}</p>
          </div>
        ))}
      </div>
      {children}
      {nota && (
        <p className="flex items-start gap-3 border-t border-[#2e2e2e] pt-4 text-[14px] leading-snug text-slate-300"><MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />{nota}</p>
      )}
    </div>
  );
}

/** Pendiente o procesado, en texto de color. */
export const EstadoCuadre = ({ listo }: { listo: boolean }) => (
  <span className={cn('shrink-0 pt-1.5 text-[13px] font-semibold', listo ? 'text-emerald-400' : 'text-amber-400')}>{listo ? 'Procesado' : 'Pendiente'}</span>
);

export type FilaDetalle = { key: string; titulo: string; sub?: string; valor: string; color?: string };

/** Sección del detalle: título y filas planas; filas en null = cargando. */
export function SeccionCuadre({ titulo, filas, vacio }: { titulo: string; filas: FilaDetalle[] | null; vacio?: string }) {
  return (
    <section className="min-w-0">
      <h3 className="text-[13px] font-semibold text-slate-400">{titulo}</h3>
      {!filas ? <div className="grid place-items-center py-5"><Loader2 className="h-5 w-5 animate-spin text-sky-400" /></div>
        : filas.length === 0 ? <p className="py-2.5 text-[13.5px] text-slate-500">{vacio}</p> : (
          <ul className="divide-y divide-[#2e2e2e]">
            {filas.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[14px] font-medium text-slate-200">{f.titulo}</span>
                  {f.sub && <span className="mt-0.5 block text-[12.5px] tabular-nums text-slate-500">{f.sub}</span>}
                </span>
                <span className={cn('shrink-0 text-[14px] font-bold tabular-nums', f.color ?? 'text-slate-100')}>{f.valor}</span>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
