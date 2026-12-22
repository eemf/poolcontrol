'use client';

import { useState } from 'react';
import { differenceInDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CloudOff, HandCoins, History, Loader2, Pencil, Power, RefreshCw, Search } from 'lucide-react';
import type { Sucursal } from '@/lib/tipos';
import { cn } from '@/lib/utils';
import { type FiltroEstadoSuscripcion, isSuscripcionActiva } from '../_hooks/use-suscripciones-admin';

interface ListaSuscripcionesProps {
    sucursales: Sucursal[];
    isLoading: boolean;
    searchTerm: string;
    onSearchChange: (val: string) => void;
    filtroEstado: FiltroEstadoSuscripcion;
    onFiltroEstadoChange: (val: FiltroEstadoSuscripcion) => void;
    counts: { todas: number; activas: number; atencion: number };
    onOpenPago: (s: Sucursal) => void;
    onOpenHistorial: (s: Sucursal) => void;
    onToggleSuspension: (s: Sucursal, m: 'administrativo' | 'tecnico') => void;
    onOpenEdit: (s: Sucursal) => void;
}

const q = (n?: number) => `Q${(n || 0).toFixed(2)}`;

/** Estado de la suscripción en palabras, con su color y su punto. */
function estado(s: Sucursal): { texto: string; clase: string; punto: string } {
    const sub = s.suscripcion;
    if (sub?.estado === 'suspendido') return { texto: sub.motivoSuspension === 'tecnico' ? 'Falla técnica' : 'Suspendida', clase: 'text-rose-400', punto: 'bg-rose-400' };
    const venc = sub?.fechaVencimiento?.toDate();
    const dias = venc ? differenceInDays(venc, new Date()) : null;
    if (!isSuscripcionActiva(sub)) return { texto: dias !== null && dias < 0 ? `Vencida hace ${-dias} ${dias === -1 ? 'día' : 'días'}` : 'Vencida', clase: 'text-rose-400', punto: 'bg-rose-400' };
    if (dias !== null && dias <= 5) return { texto: dias === 0 ? 'Vence hoy' : `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}`, clase: 'text-amber-400', punto: 'bg-amber-400' };
    return { texto: 'Al día', clase: 'text-emerald-400', punto: 'bg-emerald-400' };
}

/**
 * Suscripciones en escritorio, con la misma ficha de Sucursales y Usuarios: filtro y búsqueda arriba, la lista de
 * sucursales con su estado a la izquierda y la ficha de la elegida a la derecha con plan, monto, vencimiento y acciones.
 */
export function ListaSuscripciones(p: ListaSuscripcionesProps) {
    const { sucursales, isLoading, searchTerm, onSearchChange, filtroEstado, onFiltroEstadoChange, counts } = p;
    const [id, setId] = useState<string | null>(null);
    const s = sucursales.find((x) => x.id === id) ?? sucursales[0];
    const filtros: [FiltroEstadoSuscripcion, string, number][] = [['todas', 'Todas', counts.todas], ['activas', 'Activas', counts.activas], ['atencion', 'Por atender', counts.atencion]];

    return (
        <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] overflow-hidden font-body">
            <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div role="tablist" className="flex items-center gap-5">
                    {filtros.map(([f, texto, n]) => (
                        <button key={f} role="tab" type="button" aria-selected={filtroEstado === f} onClick={() => onFiltroEstadoChange(f)}
                            className={cn('relative h-9 text-[14px] transition-colors', filtroEstado === f ? 'font-semibold text-slate-100' : 'text-slate-400 hover:text-slate-200')}>
                            {texto} <span className={cn('tabular-nums', f === 'atencion' && n > 0 ? 'text-amber-400' : 'text-slate-400')}>{n}</span>
                            {filtroEstado === f && <span className="absolute -bottom-[1px] inset-x-0 h-[2px] rounded-full bg-[#0078D4]" />}
                        </button>
                    ))}
                </div>
                <label className="relative w-full sm:w-80">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input value={searchTerm} onChange={(e) => onSearchChange(e.target.value)} placeholder="Buscar por nombre o número" aria-label="Buscar sucursal"
                        className="w-full h-9 rounded-full bg-[#252526] border border-[#2e2e2e] pl-10 pr-4 text-[13.5px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/30" />
                </label>
            </header>

            {isLoading ? (
                <div className="flex items-center justify-center gap-3 h-48 border-t border-[#2e2e2e] text-[13px] text-slate-400"><Loader2 className="h-5 w-5 animate-spin text-sky-400" />Cargando suscripciones…</div>
            ) : !s ? (
                <div className="border-t border-[#2e2e2e] px-6 py-14 text-center">
                    <p className="text-[15px] font-semibold text-slate-100">Ninguna sucursal coincide</p>
                    <p className="mt-1 text-[13px] text-slate-400">Cambia el filtro o la búsqueda.</p>
                </div>
            ) : (
                <div className="grid grid-cols-[300px_minmax(0,1fr)] min-h-[440px] border-t border-[#2e2e2e]">
                    <nav aria-label="Sucursales" className="border-r border-[#2e2e2e] py-3">
                        {sucursales.map((x) => {
                            const activa = x.id === s.id;
                            const e = estado(x);
                            return (
                                <button key={x.id} type="button" onClick={() => setId(x.id)} aria-current={activa}
                                    className={cn('relative w-full flex items-center gap-3 px-5 py-3 text-left transition-colors', activa ? 'bg-[#252526]' : 'hover:bg-[#252526]')}>
                                    {activa && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0078D4]" />}
                                    <span className={cn('h-2 w-2 rounded-full shrink-0', e.punto)} />
                                    <span className="min-w-0 flex-1">
                                        <span className={cn('block text-[14px] truncate', activa ? 'font-semibold text-slate-100' : 'text-slate-300')}>{x.nombre}</span>
                                        <span className={cn('block text-[12px] truncate', e.clase)}>{e.texto}</span>
                                    </span>
                                    <span className="text-[12px] tabular-nums text-slate-400">{q(x.suscripcion?.montoAcordado)}</span>
                                </button>
                            );
                        })}
                    </nav>
                    <Ficha s={s} {...p} />
                </div>
            )}
        </section>
    );
}

function Ficha({ s, onOpenPago, onOpenHistorial, onOpenEdit, onToggleSuspension }: { s: Sucursal } & ListaSuscripcionesProps) {
    const sub = s.suscripcion;
    const e = estado(s);
    const venc = sub?.fechaVencimiento?.toDate();
    const suspAdmin = sub?.estado === 'suspendido' && sub.motivoSuspension === 'administrativo';
    const suspTec = sub?.estado === 'suspendido' && sub.motivoSuspension === 'tecnico';

    return (
        <section className="p-8">
            <header className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                    <p className="text-[13px] text-slate-400">Sucursal #{s.idSucursal}</p>
                    <h2 className="mt-1 text-[30px] leading-tight font-bold tracking-[-0.02em] text-slate-50 truncate">{s.nombre}</h2>
                    <p className={cn('mt-1.5 text-[15px] font-semibold', e.clase)}>{e.texto}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => onOpenHistorial(s)} className="h-9 px-3.5 rounded-full inline-flex items-center gap-2 bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-slate-200"><History className="h-4 w-4" />Historial</button>
                    <button type="button" onClick={() => onOpenEdit(s)} className="h-9 px-3.5 rounded-full inline-flex items-center gap-2 bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-slate-200"><Pencil className="h-4 w-4" />Editar</button>
                    <button type="button" onClick={() => onOpenPago(s)} className="h-9 px-4 rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] text-white text-[13px] font-semibold"><HandCoins className="h-4 w-4" />Registrar pago</button>
                </div>
            </header>

            <dl className="mt-7 grid grid-cols-3 gap-6 border-y border-[#2e2e2e] py-5">
                <div><dt className="text-[12.5px] text-slate-400">Plan</dt><dd className="mt-1 text-[17px] font-semibold text-slate-100">{sub?.plan ?? 'Sin plan'}</dd></div>
                <div><dt className="text-[12.5px] text-slate-400">Monto mensual</dt><dd className="mt-1 text-[17px] font-semibold tabular-nums text-slate-100">{q(sub?.montoAcordado)}</dd></div>
                <div><dt className="text-[12.5px] text-slate-400">Vence</dt><dd className="mt-1 text-[17px] font-semibold text-slate-100">{venc ? format(venc, "d 'de' MMMM yyyy", { locale: es }) : 'Sin fecha'}</dd></div>
            </dl>

            <h3 className="mt-6 text-[14px] font-semibold text-slate-200">Acceso de la sucursal</h3>
            <ul className="mt-1 max-w-xl divide-y divide-[#2e2e2e]">
                <FilaAcceso icono={suspAdmin ? RefreshCw : Power} texto={suspAdmin ? 'Reactivar acceso' : 'Suspensión administrativa'}
                    sub={suspAdmin ? 'Está suspendida; el personal ve la suscripción vencida.' : 'El personal verá que la suscripción venció.'} peligro={!suspAdmin}
                    onClick={() => onToggleSuspension(s, 'administrativo')} />
                <FilaAcceso icono={suspTec ? RefreshCw : CloudOff} texto={suspTec ? 'Reactivar acceso' : 'Simular falla técnica'}
                    sub={suspTec ? 'Está mostrando una falla de conexión.' : 'El personal verá un error de conexión.'}
                    onClick={() => onToggleSuspension(s, 'tecnico')} />
            </ul>
        </section>
    );
}

function FilaAcceso({ icono: I, texto, sub, peligro, onClick }: { icono: typeof Power; texto: string; sub: string; peligro?: boolean; onClick: () => void }) {
    return (
        <li>
            <button type="button" onClick={onClick} className="w-full flex items-center gap-3 py-3 text-left group">
                <I className={cn('h-[18px] w-[18px] shrink-0', peligro ? 'text-rose-400' : 'text-slate-400')} />
                <span className="flex-1 min-w-0">
                    <span className={cn('block text-[14px] font-semibold group-hover:underline', peligro ? 'text-rose-400' : 'text-slate-200')}>{texto}</span>
                    <span className="block text-[12.5px] text-slate-400">{sub}</span>
                </span>
            </button>
        </li>
    );
}
