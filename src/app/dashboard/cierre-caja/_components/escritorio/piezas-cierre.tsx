'use client';

import { SignoQ } from '@/components/ui/signo-q';
import { useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AlertTriangle, Archive, Banknote, CheckCircle2, Scale, Wallet } from 'lucide-react';
import { cn, limpiarMonto } from '@/lib/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { useCierreCaja } from '@/app/dashboard/cierre-caja/_hooks/use-cierre-caja';
import { Cifra, Fila, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';

export type C = ReturnType<typeof useCierreCaja>;

/** Lo que el cierre necesita saber en cada diseño. */
export function datosCierre(c: C) {
  const contado = typeof c.efectivoFinalContado === 'number';
  const fondo = typeof c.cajaSiguienteTurno === 'number';
  // Se redondea a centavos: 377.83 − 377.83 puede dar −0.0000001 y marcaría un faltante falso.
  const d = Math.round(c.diferencia * 100) / 100;
  return {
    contado, fondo,
    listo: contado && fondo && !c.hayOperacionesPendientes,
    periodo: c.fechaInicioPeriodo ? format(c.fechaInicioPeriodo, "EEEE d 'de' MMMM, h:mm a", { locale: es }).replace(/^./, (x) => x.toUpperCase()) : '',
    periodoCorto: c.fechaInicioPeriodo ? format(c.fechaInicioPeriodo, "d MMM, h:mm a", { locale: es }) : '',
    dif: `${d > 0 ? '+' : d < 0 ? '−' : ''}${qq(Math.abs(d))}`,
    estadoDif: d === 0 ? 'Cuadre exacto' : d > 0 ? 'Sobrante' : 'Faltante',
    colorDif: d === 0 ? 'text-emerald-400' : d > 0 ? 'text-sky-400' : 'text-rose-400',
    desglose: [
      ['Efectivo inicial', c.estadoCaja?.efectivoInicial || 0],
      ['Alquiler de mesas', c.estadoCaja?.totalMesas || 0],
      ['Ventas en efectivo', c.estadoCaja?.totalEfectivo || 0],
    ] as const,
    cuenta: c.cuentasData?.find((x) => x.id === c.cuentaDestinoId)?.nombre,
  };
}

/** Campo de dinero en píldora con la Q a la izquierda. */
export function CampoQ({ id, valor, onCambio, autoFocus, inputRef, className }: {
  id: string; valor: number | ''; onCambio: (v: number | '') => void; autoFocus?: boolean; inputRef?: React.Ref<HTMLInputElement>; className?: string;
}) {
  // Mientras se escribe se respeta el texto: si se convirtiera a número en cada tecla, «125.» perdería el punto y 125.50 quedaría en 12550.
  const [borrador, setBorrador] = useState<string | null>(null);
  return (
    <span className={cn('relative block', className)}>
      <SignoQ />
      <input id={id} ref={inputRef} inputMode="decimal" placeholder="0.00" autoFocus={autoFocus} value={borrador ?? (valor === '' ? '' : valor.toFixed(2))} onBlur={() => setBorrador(null)}
        onChange={(e) => { const t = limpiarMonto(e.target.value).replace(/(\.\d\d).*/, '$1'); setBorrador(t); onCambio(t === '' || t === '.' ? '' : Number(t)); }}
        className="text-center h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-14 pr-4 text-[16px] font-bold tabular-nums text-slate-50 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none" />
    </span>
  );
}

export function Notas({ c, filas = 3 }: { c: C; filas?: number }) {
  return (
    <textarea id="notas-cierre" rows={filas} value={c.observaciones} onChange={(e) => c.setObservaciones(e.target.value)} placeholder="Ej: cierre sin novedades"
      className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#252526] px-4 py-3 text-[14px] text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none" />
  );
}

/** Aviso de cuentas o mesas abiertas que impiden cerrar. */
export function Pendientes({ c }: { c: C }) {
  if (!c.hayOperacionesPendientes) return null;
  return (
    <div className="flex items-start gap-3 rounded-[22px] bg-amber-500/10 px-5 py-4 ring-1 ring-inset ring-amber-500/30">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
      <div className="text-[13.5px] leading-snug text-amber-100">
        <p className="font-bold text-amber-300">Antes de cerrar hay que resolver</p>
        {c.hayVentasPendientes && <p>{c.cuentasPendientes.length} cuenta(s) del punto de venta sin pagar ni pasar a crédito.</p>}
        {c.hayMesasActivas && <p>{c.mesasActivas.length} mesa(s) o consola(s) todavía en juego.</p>}
      </div>
    </div>
  );
}

/** Etiqueta pequeña encima de un campo. */
export const Etiqueta = ({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) => (
  <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] text-slate-400">{children}</label>
);

/** Aviso dividido para confirmar el cierre; el mismo para los tres diseños. */
export function ConfirmarCierre({ c }: { c: C }) {
  const k = datosCierre(c);
  return (
    <Molde open={c.alertaAbierta} onCerrar={() => c.setAlertaAbierta(false)} ocupado={c.procesandoCierre} onConfirmar={c.manejarCierre} listo={!c.hayOperacionesPendientes} tono="sky"
      titulo="Cerrar caja" descripcion={k.periodoCorto && `Desde ${k.periodoCorto}`} icono={<Archive className="h-[22px] w-[22px] text-sky-400" />}
      confirmar="Confirmar cierre" iconoConfirmar={<CheckCircle2 className="h-4 w-4 shrink-0" />}
      izquierda={<Cifra etiqueta="Total a liquidar" valor={qq(c.retiro)} color="text-sky-400" pie={k.cuenta ? `A ${k.cuenta}` : 'Sin cuenta destino'} />}
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">Revisa antes de cerrar</p>
          <ul className="-mt-2 divide-y divide-[#2e2e2e]">
            <Fila I={Banknote} color="text-emerald-400" t="Efectivo contado" v={qq(Number(c.efectivoFinalContado) || 0)} />
            <Fila I={Wallet} color="text-amber-400" t="Fondo del siguiente turno" v={qq(Number(c.cajaSiguienteTurno) || 0)} />
            <Fila I={Scale} color={k.colorDif} t={k.estadoDif} v={k.dif} clase={k.colorDif} />
          </ul>
          {c.hayOperacionesPendientes ? (
            <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-4 py-3 text-[12.5px] leading-snug text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />Hay cuentas o mesas pendientes. Resuélvelas para poder confirmar el cierre.
            </p>
          ) : <p className="text-[12.5px] leading-snug text-slate-500">Al confirmar se guarda el cierre y empieza un período nuevo. No se puede deshacer.</p>}
        </>
      } />
  );
}
