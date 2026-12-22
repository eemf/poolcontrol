'use client';

import type { ReactNode } from 'react';
import { addMonths, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowRight, CalendarClock, HandCoins, History, Loader2, type LucideIcon } from 'lucide-react';
import type { PagoSuscripcion, Sucursal, Suscripcion } from '@/lib/tipos';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { InputNumero } from '@/components/ui/input-numero';
import { ModalConfirmacion } from '@/components/comunes';
import { cn } from '@/lib/utils';
import { ESTADOS, METODOS, PLANES } from '../_hooks/use-suscripciones-admin';

interface ModalesSuscripcionProps {
    loading: boolean;
    sucursalParaPago: Sucursal | null;
    onClosePago: () => void;
    pagoMeses: number;
    setPagoMeses: (v: number) => void;
    pagoMonto: number | '';
    setPagoMonto: (v: number | '') => void;
    pagoMetodo: string;
    setPagoMetodo: (v: string) => void;
    onRegistrarPago: (e: React.FormEvent) => void;
    sucursalParaHistorial: Sucursal | null;
    onCloseHistorial: () => void;
    historialPagos: PagoSuscripcion[] | null;
    isLoadingHistorial: boolean;
    editingSucursal: Sucursal | null;
    onCloseEdit: () => void;
    plan: Suscripcion['plan'];
    setPlan: (v: Suscripcion['plan']) => void;
    estado: Suscripcion['estado'];
    setEstado: (v: Suscripcion['estado']) => void;
    monto: number | '';
    setMonto: (v: number | '') => void;
    vencimientoStr: string;
    setVencimientoStr: (v: string) => void;
    onExtendOneMonth: () => void;
    onUpdate: (e: React.FormEvent) => void;
    sucursalToSuspend: { s: Sucursal; m: 'administrativo' | 'tecnico' } | null;
    onCloseSuspend: () => void;
    onToggleSuspension: () => void;
}

const ESTADO_TEXTO = { activo: 'Activa', vencido: 'Vencida', suspendido: 'Suspendida' } as const;
const fecha = (d: Date) => format(d, "d 'de' MMMM yyyy", { locale: es });
const ETIQUETA = 'pl-1 text-[12.5px] font-medium text-slate-300';
const CAMPO = 'mt-1.5 w-full h-10 rounded-full bg-[#252526] border border-[#2e2e2e] px-4 text-[14px] text-slate-100 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/30';

/** Ventana con el mismo estilo de los modales de sucursal y usuario: icono junto al título, contenido y pie con línea. */
function Ventana({ abierta, onCerrar, bloqueada, ancho = 'sm:max-w-[540px]', icono: I, titulo, sub, pie, children, onSubmit }: {
    abierta: boolean; onCerrar: () => void; bloqueada?: boolean; ancho?: string; icono: LucideIcon; titulo: string; sub?: string;
    pie: ReactNode; children: ReactNode; onSubmit?: (e: React.FormEvent) => void;
}) {
    const Cuerpo = onSubmit ? 'form' : 'div';
    return (
        <Dialog open={abierta} onOpenChange={(o) => !o && !bloqueada && onCerrar()}>
            <DialogContent className={cn(ancho, 'p-0 sm:p-0 gap-0 outline-none focus:outline-none focus-visible:outline-none overflow-hidden bg-[#1e1e1e] border-[#2e2e2e] rounded-3xl text-slate-100 font-body')}>
                <Cuerpo onSubmit={onSubmit} className="flex flex-col max-h-[85vh]">
                    <header className="flex items-center gap-3 px-6 pt-6 pr-14">
                        <span className="h-11 w-11 shrink-0 rounded-full bg-sky-500/10 border border-sky-500/20 grid place-items-center text-sky-400"><I className="h-5 w-5" /></span>
                        <div className="min-w-0">
                            <DialogTitle className="text-[18px] leading-tight font-bold text-slate-50 truncate">{titulo}</DialogTitle>
                            <DialogDescription className="mt-0.5 text-[12.5px] text-slate-400 truncate">{sub}</DialogDescription>
                        </div>
                    </header>
                    <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">{children}</div>
                    <footer className="flex items-center gap-3 border-t border-[#2e2e2e] px-6 py-4">{pie}</footer>
                </Cuerpo>
            </DialogContent>
        </Dialog>
    );
}

/** Fila de píldoras para elegir una opción (meses, método, plan, estado). */
function Pildoras<T extends string | number>({ etiqueta, opciones, valor, onChange }: { etiqueta: string; opciones: { valor: T; texto: string }[]; valor: T; onChange: (v: T) => void }) {
    return (
        <div>
            <p className={ETIQUETA}>{etiqueta}</p>
            <div role="radiogroup" aria-label={etiqueta} className="mt-1.5 flex flex-wrap gap-2">
                {opciones.map((o) => (
                    <button key={String(o.valor)} type="button" role="radio" aria-checked={o.valor === valor} onClick={() => onChange(o.valor)}
                        className={cn('h-9 px-4 rounded-full border text-[13.5px] font-semibold transition-colors', o.valor === valor ? 'bg-sky-600 border-sky-600 text-white' : 'bg-[#252526] border-[#2e2e2e] text-slate-300 hover:bg-[#313131]')}>
                        {o.texto}
                    </button>
                ))}
            </div>
        </div>
    );
}

function Botones({ onCancelar, loading, texto, disabled, cancelar = 'Cancelar' }: { onCancelar: () => void; loading?: boolean; texto?: string; disabled?: boolean; cancelar?: string }) {
    return (
        <>
            <button type="button" onClick={onCancelar} disabled={loading} className="ml-auto h-9 px-4 rounded-full text-[13px] font-semibold text-slate-300 hover:bg-[#252526] disabled:opacity-50">{cancelar}</button>
            {texto && (
                <button type="submit" disabled={disabled || loading} className="h-9 px-5 whitespace-nowrap rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] disabled:opacity-50 text-white text-[13px] font-semibold">
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}{texto}
                </button>
            )}
        </>
    );
}

export function ModalesSuscripcion(p: ModalesSuscripcionProps) {
    const pago = p.sucursalParaPago;
    const mensual = pago?.suscripcion?.montoAcordado || 0;
    const vencPago = pago?.suscripcion?.fechaVencimiento?.toDate();
    const nuevoVenc = addMonths(vencPago && vencPago > new Date() ? vencPago : new Date(), p.pagoMeses);
    const susp = p.sucursalToSuspend;
    const desconectar = susp?.s.suscripcion?.estado === 'activo';

    return (
        <>
            <Ventana abierta={!!pago} onCerrar={p.onClosePago} bloqueada={p.loading} icono={HandCoins} titulo="Registrar pago" sub={pago?.nombre} onSubmit={p.onRegistrarPago}
                pie={<><p className="text-[13px] text-slate-400 whitespace-nowrap">Vence el <span className="font-semibold text-slate-200">{fecha(nuevoVenc)}</span></p>
                    <Botones onCancelar={p.onClosePago} loading={p.loading} texto="Registrar pago" disabled={p.pagoMonto === ''} /></>}>
                <Pildoras etiqueta="Meses" opciones={[1, 2, 3, 6, 12].map((m) => ({ valor: m, texto: m === 1 ? '1 mes' : `${m} meses` }))} valor={p.pagoMeses}
                    onChange={(m) => { p.setPagoMeses(m); p.setPagoMonto(mensual * m); }} />
                <label className="block">
                    <span className={ETIQUETA}>Monto recibido</span>
                    <InputNumero value={p.pagoMonto} onChange={(e) => p.setPagoMonto(e.target.value === '' ? '' : Number(e.target.value))}
                        className="mt-1.5 rounded-full h-12 bg-[#252526] border-[#2e2e2e] text-[20px] font-bold text-slate-50 text-center" />
                    <span className="mt-1 pl-1 block text-[12px] text-slate-400">Mensualidad acordada: Q{mensual.toFixed(2)}</span>
                </label>
                <Pildoras etiqueta="Método" opciones={METODOS.map((m) => ({ valor: m as string, texto: m }))} valor={p.pagoMetodo} onChange={p.setPagoMetodo} />
            </Ventana>

            <Ventana abierta={!!p.sucursalParaHistorial} onCerrar={p.onCloseHistorial} ancho="sm:max-w-[560px]" icono={History} titulo="Historial de pagos" sub={p.sucursalParaHistorial?.nombre}
                pie={<Botones onCancelar={p.onCloseHistorial} cancelar="Cerrar" />}>
                {p.isLoadingHistorial ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-sky-400" /></div>
                ) : !p.historialPagos?.length ? (
                    <p className="py-10 text-center text-[14px] text-slate-400">Todavía no hay pagos registrados.</p>
                ) : (
                    <ul className="-my-2 divide-y divide-[#2e2e2e]">
                        {p.historialPagos.map((h) => (
                            <li key={h.id} className="flex items-center gap-4 py-3">
                                <span className="flex-1 min-w-0">
                                    <span className="block text-[14.5px] font-semibold text-slate-100">{format(h.fecha.toDate(), "d MMM yyyy, h:mm a", { locale: es })}</span>
                                    <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-slate-400">
                                        {h.metodo}, {h.meses} {h.meses === 1 ? 'mes' : 'meses'}, vencimiento {format(h.vencimientoPrevio.toDate(), 'dd/MM/yy')}
                                        <ArrowRight className="h-3 w-3" />{format(h.vencimientoNuevo.toDate(), 'dd/MM/yy')}
                                    </span>
                                </span>
                                <span className="text-[16px] font-bold tabular-nums text-slate-50">Q{h.monto.toFixed(2)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </Ventana>

            <Ventana abierta={!!p.editingSucursal} onCerrar={p.onCloseEdit} bloqueada={p.loading} icono={CalendarClock} titulo="Editar suscripción" sub={p.editingSucursal?.nombre} onSubmit={p.onUpdate}
                pie={<Botones onCancelar={p.onCloseEdit} loading={p.loading} texto="Guardar cambios" disabled={!p.vencimientoStr} />}>
                <Pildoras etiqueta="Plan" opciones={PLANES.map((x) => ({ valor: x as string, texto: x }))} valor={p.plan} onChange={(v) => p.setPlan(v as Suscripcion['plan'])} />
                <Pildoras etiqueta="Estado" opciones={ESTADOS.map((x) => ({ valor: x as string, texto: ESTADO_TEXTO[x] }))} valor={p.estado} onChange={(v) => p.setEstado(v as Suscripcion['estado'])} />
                <label className="block">
                    <span className={ETIQUETA}>Monto mensual</span>
                    <InputNumero value={p.monto} onChange={(e) => p.setMonto(e.target.value === '' ? '' : Number(e.target.value))}
                        className="mt-1.5 rounded-full h-10 bg-[#252526] border-[#2e2e2e] text-[15px] font-semibold text-slate-100" />
                </label>
                <div>
                    <span className={ETIQUETA}>Vence</span>
                    <div className="flex gap-2">
                        <input type="date" value={p.vencimientoStr} onChange={(e) => p.setVencimientoStr(e.target.value)} aria-label="Fecha de vencimiento" className={cn(CAMPO, 'flex-1')} />
                        <button type="button" onClick={p.onExtendOneMonth} disabled={!p.vencimientoStr} className="mt-1.5 h-10 px-4 shrink-0 rounded-full bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-sky-400 disabled:opacity-50">+1 mes</button>
                    </div>
                </div>
            </Ventana>

            <ModalConfirmacion
                open={!!susp}
                onOpenChange={(o) => !o && p.onCloseSuspend()}
                tipo={desconectar ? 'destructivo' : 'exito'}
                titulo={desconectar ? (susp?.m === 'administrativo' ? '¿Suspensión administrativa?' : '¿Simular falla técnica?') : '¿Reactivar acceso?'}
                subtitulo={desconectar
                    ? susp?.m === 'administrativo'
                        ? `${susp?.s.nombre} quedará desconectada y verá un aviso de suscripción vencida.`
                        : `${susp?.s.nombre} verá una falla de conexión; el personal creerá que es un error técnico.`
                    : `${susp?.s.nombre || ''} recupera el acceso de inmediato.`}
                textoCancelar="Cancelar"
                textoConfirmar={desconectar ? 'Sí, desconectar' : 'Sí, reactivar'}
                procesando={p.loading}
                onConfirmar={p.onToggleSuspension}
            />
        </>
    );
}
