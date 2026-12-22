'use client';

import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronDown, ExternalLink, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { RegistroAuditoria } from '@/lib/tipos';
import type { ItemAuditoriaVisual } from '@/app/dashboard/administracion/auditoria/_utils/auditoria-helpers';
import { analizarRegistro, catDe, datoExtra } from '@/app/dashboard/administracion/auditoria/_components/movil/detalle-auditoria-movil';
import { useVentaDoc, ventaDe } from '@/app/dashboard/administracion/auditoria/_components/movil/venta-relacionada';

/** Color de cada tipo de registro en la paleta oscura. */
export const TINTA = { marino: 'text-sky-400', verde: 'text-emerald-400', ambar: 'text-amber-400', morado: 'text-violet-400', teal: 'text-teal-400', rojo: 'text-orange-400' } as const;
const MARCA = { eliminado: ['eliminado', 'text-rose-400'], devuelto: ['devuelto', 'text-amber-400'], ajustado: ['ajuste', 'text-teal-400'] } as Record<string, [string, string]>;
const ESTADO: Record<string, [string, string]> = { Pagada: ['Pagada', 'text-emerald-400'], 'Pendiente de pago': ['Pendiente de pago', 'text-amber-400'], credito: ['A crédito', 'text-violet-400'] };

const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Un renglón: qué es a la izquierda, el dato a la derecha. */
const Renglon = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-6 py-[7px]"><span className="shrink-0 text-[14px] text-slate-400">{k}</span><span className="min-w-0 text-right text-[15px] font-semibold text-slate-100">{children}</span></div>
);
/** Bloque que se abre al tocarlo, para no llenar la vista. */
const Plegable = ({ titulo, extra, children }: { titulo: string; extra?: string; children: React.ReactNode }) => (
  <details className="group">
    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full bg-[#252526] px-4 py-2.5 text-[14.5px] font-semibold text-slate-100 hover:text-white [&::-webkit-details-marker]:hidden">
      <ChevronDown className="h-4 w-4 -rotate-90 text-slate-400 transition-transform group-open:rotate-0" />
      <span className="flex-1">{titulo}</span>{extra && <span className="tabular-nums text-slate-300">{extra}</span>}
    </summary>
    <div className="px-4 pb-1 pt-2">{children}</div>
  </details>
);

/** Detalle de un registro, en lenguaje sencillo: qué pasó, cuánto, quién, cuándo y desde dónde; lo demás, plegado. */
export function DetalleRegistro({ reg, usuario, recuperados, cargando, registros, nombreDe, onAbrir }: {
  reg: RegistroAuditoria; usuario: { nombre: string; rol: string; email: string }; recuperados: ItemAuditoriaVisual[] | null; cargando: boolean;
  registros: RegistroAuditoria[]; nombreDe: (r: RegistroAuditoria) => string; onAbrir: (r: RegistroAuditoria) => void;
}) {
  const { items, metodo, total, equipo, venta, verMonto, verDescripcion, extras } = analizarRegistro(reg, recuperados);
  const [cat, Icono, tono] = catDe(reg.categoria);
  const fecha = toDate(reg.fecha);
  const suma = items.reduce((s, it) => s + (it.tipo === 'eliminado' ? -1 : 1) * (it.subtotal || 0), 0);

  return (
    <div className="mx-auto max-w-[620px]">
      <p className={cn('flex items-center gap-2 text-[13.5px] font-semibold', TINTA[tono])}><Icono className="h-4 w-4" />{cat}</p>
      <h2 className="mt-1 text-[26px] font-bold leading-tight text-slate-50">{reg.titulo}</h2>
      <p className="mt-1 text-[14px] text-slate-400">{mayus(formatDistanceToNow(fecha, { addSuffix: true, locale: es }))}</p>

      {verMonto && <p className="mt-5 text-[40px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-emerald-400">{qq(total!)}</p>}
      {verDescripcion && <p className="mt-4 text-[15.5px] leading-relaxed text-slate-200">{reg.descripcion}</p>}

      <div className="mt-6">
        {metodo && <Renglon k="Forma de pago">{metodo}</Renglon>}
        <Renglon k="Quién">{usuario.nombre}{usuario.rol?.trim() && <span className="font-normal text-slate-400"> · {usuario.rol.trim()}</span>}</Renglon>
        <Renglon k="Cuándo">{format(fecha, "d 'de' MMMM, h:mm a", { locale: es })}</Renglon>
        <Renglon k="Desde">{reg.nombreEquipo || equipo.label}</Renglon>
        {venta && <VentaRenglon id={venta} />}
        {extras.map(([k, v]) => { const [t, x] = datoExtra(k, v); return <Renglon key={k} k={t}>{x}</Renglon>; })}
      </div>

      <div className="mt-6 flex flex-col gap-2">
        {cargando ? (
          <p className="flex items-center gap-2 px-4 py-2.5 text-[14px] text-slate-400"><Loader2 className="h-4 w-4 animate-spin text-sky-400" />Buscando los productos…</p>
        ) : items.length > 0 && (
          <Plegable titulo={`${items.length} ${items.length === 1 ? 'producto' : 'productos'}`} extra={suma ? qq(suma) : undefined}>
            {items.map((it, i) => (
              <div key={i} className="flex items-baseline justify-between gap-4 py-1.5 text-[14px]">
                <span className="min-w-0 truncate text-slate-200">{it.cantidad} × {it.nombre}{it.tipo && MARCA[it.tipo] && <span className={MARCA[it.tipo][1]}> · {MARCA[it.tipo][0]}</span>}</span>
                {!!it.subtotal && <span className={cn('shrink-0 tabular-nums', it.tipo === 'eliminado' ? 'text-rose-400' : 'text-slate-300')}>{it.tipo === 'eliminado' ? '−' : ''}{qq(it.subtotal)}</span>}
              </div>
            ))}
          </Plegable>
        )}
        {venta && <Historia id={venta} actual={reg} registros={registros} nombreDe={nombreDe} onAbrir={onAbrir} />}
      </div>
    </div>
  );
}

/** La venta como está ahora, en un renglón, con su enlace. */
function VentaRenglon({ id }: { id: string }) {
  const venta = useVentaDoc(id);
  const est = venta ? ESTADO[venta.estado] || [venta.estado, 'text-slate-300'] : null;
  return (
    <Renglon k="Venta">
      {venta ? (
        <Link href={`/dashboard/historial-ventas?ventaId=${venta.id}`} className="inline-flex items-center gap-1.5 hover:underline">
          #{id} · {venta.nombreCliente || 'Consumidor final'} · {qq(venta.total || 0)}
          {est && <span className={cn('font-semibold', est[1])}>{est[0]}{(venta.saldo || 0) > 0 && ` (debe ${qq(venta.saldo)})`}</span>}
          <ExternalLink className="h-3.5 w-3.5 text-sky-400" />
        </Link>
      ) : <span className="font-normal text-slate-400">#{id} · {venta === null ? 'ya no existe' : 'buscando…'}</span>}
    </Renglon>
  );
}

/** Todo lo que se le hizo a la venta en el período, plegado. */
function Historia({ id, actual, registros, nombreDe, onAbrir }: { id: string; actual: RegistroAuditoria; registros: RegistroAuditoria[]; nombreDe: (r: RegistroAuditoria) => string; onAbrir: (r: RegistroAuditoria) => void }) {
  const pasos = registros.filter((r) => ventaDe(r) === id).sort((a, b) => toDate(a.fecha).getTime() - toDate(b.fecha).getTime());
  if (pasos.length < 2) return null;
  return (
    <Plegable titulo={`Lo que pasó con la venta (${pasos.length})`}>
      {pasos.map((r) => {
        const aqui = r.id === actual.id;
        return (
          <button key={r.id} type="button" disabled={aqui} onClick={() => onAbrir(r)} className="flex w-full items-baseline gap-3 rounded-md py-1.5 text-left text-[14px] enabled:hover:text-white">
            <span className="w-[64px] shrink-0 tabular-nums text-slate-400">{format(toDate(r.fecha), 'h:mm a', { locale: es })}</span>
            <span className={cn('min-w-0 flex-1 truncate', aqui ? 'font-bold text-sky-300' : 'text-slate-200')}>{r.titulo}{aqui && ' (este)'}</span>
            <span className="shrink-0 text-[12.5px] text-slate-500">{nombreDe(r)}</span>
          </button>
        );
      })}
    </Plegable>
  );
}
