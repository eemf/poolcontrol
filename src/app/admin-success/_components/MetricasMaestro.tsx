'use client';

import Link from 'next/link';
import { ChevronRight, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { Suscripcion } from '@/lib/tipos';
import type { SucursalMetricaItem } from '../_hooks/use-dashboard-maestro';

interface MetricasMaestroProps {
    isLoading: boolean;
    loadingUsuarios: boolean;
    totalSucursales: number;
    sucursalesActivas: number;
    sucursalesAtencion: number;
    proximasAVencer: number;
    mrrActivo: number;
    mrrPotencial: number;
    totalUsuarios: number;
    planesCount: Record<Suscripcion['plan'], number>;
    detalle: SucursalMetricaItem[];
}

// Un color por sucursal para la franja de ingresos (se repite si hay más de seis).
const TONOS = ['#0078D4', '#35C2B8', '#F5B94A', '#B39DFA', '#4ADE80', '#FF6B5E'];
const PLANES: { key: Suscripcion['plan']; color: string }[] = [
    { key: 'Básico', color: '#F5B94A' },
    { key: 'Pro', color: '#0078D4' },
    { key: 'Premium', color: '#35C2B8' },
];
const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Estado de vigencia de una sucursal: texto, color y cuánto del mes le queda (0–1) para su barra. */
function vigencia({ activa, suspendida, diasRestantes }: SucursalMetricaItem) {
    if (!activa) return { texto: suspendida ? 'Suspendida' : 'Vencida', color: 'var(--ec-rojo, #FF6B5E)', resto: 0 };
    if (diasRestantes === null) return { texto: 'Sin vencimiento', color: 'var(--ec-verde, #4ADE80)', resto: 1 };
    const resto = Math.max(0, Math.min(1, diasRestantes / 30));
    if (diasRestantes <= 5) return { texto: diasRestantes === 0 ? 'Vence hoy' : `Vence en ${diasRestantes} ${diasRestantes === 1 ? 'día' : 'días'}`, color: 'var(--ec-ambar, #F5B94A)', resto };
    return { texto: `${diasRestantes} días`, color: 'var(--ec-verde, #4ADE80)', resto };
}

/**
 * Panel Maestro de escritorio. Lo primero es el ingreso mensual y de qué sucursales sale; debajo, cada sucursal
 * en una fila con su vigencia como barra, y a la derecha planes y vigencia. Sin tarjetas dentro de tarjetas.
 */
export function MetricasMaestro({
    isLoading, loadingUsuarios, totalSucursales, sucursalesActivas, sucursalesAtencion, proximasAVencer,
    mrrActivo, mrrPotencial, totalUsuarios, planesCount, detalle,
}: MetricasMaestroProps) {
    const aportan = detalle.filter((d) => d.activa && (d.sucursal.suscripcion?.montoAcordado || 0) > 0);
    const sinCobro = totalSucursales - aportan.length;

    return (
        <div className="space-y-5">
            {/* Ingreso mensual y de dónde sale */}
            <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] p-7">
                <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                    <div>
                        <p className="text-[13px] text-slate-400">Ingreso mensual de suscripciones activas</p>
                        <p className="mt-1 text-[46px] leading-none font-bold tabular-nums tracking-[-0.03em] text-slate-50">
                            {isLoading ? '—' : q(mrrActivo)}
                        </p>
                        {!isLoading && mrrPotencial !== mrrActivo && (
                            <p className="mt-2 text-[13px] text-slate-400">Si todas estuvieran activas: <span className="text-slate-200 font-semibold tabular-nums">{q(mrrPotencial)}</span></p>
                        )}
                    </div>
                    <dl className="flex gap-10">
                        {[
                            ['Sucursales', isLoading ? '—' : String(totalSucursales)],
                            ['Activas', isLoading ? '—' : `${sucursalesActivas} de ${totalSucursales}`],
                            ['Usuarios', isLoading || loadingUsuarios ? '—' : String(totalUsuarios)],
                        ].map(([t, v]) => (
                            <div key={t}>
                                <dt className="text-[13px] text-slate-400">{t}</dt>
                                <dd className="mt-1 text-[24px] font-bold tabular-nums text-slate-100">{v}</dd>
                            </div>
                        ))}
                    </dl>
                </div>

                {!isLoading && mrrActivo > 0 && (
                    <div className="mt-7">
                        <div className="flex h-2.5 gap-1 overflow-hidden rounded-full">
                            {aportan.map((d, i) => (
                                <span key={d.sucursal.id} title={`${d.sucursal.nombre}: ${q(d.sucursal.suscripcion?.montoAcordado || 0)}`}
                                    className="h-full"
                                    style={{ flexGrow: d.sucursal.suscripcion?.montoAcordado || 0, backgroundColor: TONOS[i % TONOS.length] }} />
                            ))}
                        </div>
                        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px]">
                            {aportan.map((d, i) => (
                                <li key={d.sucursal.id} className="flex items-center gap-2 text-slate-300">
                                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TONOS[i % TONOS.length] }} />
                                    {d.sucursal.nombre}
                                    <span className="font-semibold tabular-nums text-slate-100">{q(d.sucursal.suscripcion?.montoAcordado || 0)}</span>
                                </li>
                            ))}
                            {sinCobro > 0 && <li className="text-slate-500">{sinCobro} {sinCobro === 1 ? 'sucursal sin cobro' : 'sucursales sin cobro'}</li>}
                        </ul>
                    </div>
                )}
            </section>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
                {/* Sucursales */}
                <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] overflow-hidden">
                    <header className="flex items-center justify-between gap-3 px-6 pt-5 pb-3">
                        <div>
                            <h2 className="text-[16px] font-bold text-slate-100">Sucursales</h2>
                            <p className="text-[13px] text-slate-400">Plan, usuarios, cuota y días de vigencia que les quedan.</p>
                        </div>
                        <Link href="/admin-success/suscripciones"
                            className="h-8 px-3.5 rounded-full inline-flex items-center gap-1 bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-slate-200 transition-colors">
                            Suscripciones<ChevronRight className="h-4 w-4 -mr-1" />
                        </Link>
                    </header>

                    {isLoading ? (
                        <div className="py-14 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-sky-400" /></div>
                    ) : detalle.length === 0 ? (
                        <p className="px-6 pb-8 pt-4 text-[14px] text-slate-400">Aún no hay sucursales. Créalas desde Gestión de Sucursales.</p>
                    ) : (
                        <ul className="divide-y divide-[#2e2e2e] border-t border-[#2e2e2e]">
                            {detalle.map((item) => {
                                const { sucursal, fechaVencimiento, userCount } = item;
                                const v = vigencia(item);
                                return (
                                    <li key={sucursal.id} className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-6 px-6 py-3.5 hover:bg-[#252526] transition-colors">
                                        <div className="min-w-0">
                                            <p className="text-[14.5px] font-semibold text-slate-100 truncate">{sucursal.nombre}</p>
                                            <p className="text-[12.5px] text-slate-400">
                                                {sucursal.suscripcion?.plan ? `Plan ${sucursal.suscripcion.plan}` : 'Sin plan'}
                                                <span className="mx-2 text-slate-600">/</span>
                                                {userCount === null ? 'Contando usuarios…' : `${userCount} ${userCount === 1 ? 'usuario' : 'usuarios'}`}
                                            </p>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                                                <span className="font-semibold" style={{ color: v.color }}>{v.texto}</span>
                                                <span className="text-slate-500 truncate">{fechaVencimiento ? format(fechaVencimiento, "d 'de' MMM yyyy", { locale: es }) : ''}</span>
                                            </div>
                                            <div className="mt-1.5 h-1.5 rounded-full bg-[#2e2e2e] overflow-hidden">
                                                <div className="h-full rounded-full" style={{ width: `${Math.max(v.resto * 100, v.resto > 0 ? 4 : 0)}%`, backgroundColor: v.color }} />
                                            </div>
                                        </div>
                                        <p className="w-24 text-right text-[14.5px] font-bold tabular-nums text-slate-100">{q(sucursal.suscripcion?.montoAcordado || 0)}</p>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                {/* Planes y vigencia */}
                <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] p-6 space-y-7">
                    <div>
                        <h2 className="text-[16px] font-bold text-slate-100">Planes</h2>
                        <div className="mt-4 flex h-2.5 gap-1 overflow-hidden rounded-full bg-[#2e2e2e]">
                            {PLANES.map((p) => (planesCount[p.key] || 0) > 0 && (
                                <span key={p.key} className="h-full" style={{ flexGrow: planesCount[p.key], backgroundColor: p.color }} />
                            ))}
                        </div>
                        <ul className="mt-4 space-y-2.5">
                            {PLANES.map((p) => {
                                const n = planesCount[p.key] || 0;
                                return (
                                    <li key={p.key} className={cn('flex items-center justify-between text-[14px]', n === 0 && 'opacity-50')}>
                                        <span className="flex items-center gap-2.5 text-slate-300">
                                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: n ? p.color : '#48484a' }} />
                                            {p.key}
                                        </span>
                                        <span className="font-semibold tabular-nums text-slate-100">{n}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    <div className="border-t border-[#2e2e2e] pt-6">
                        <h2 className="text-[16px] font-bold text-slate-100">Vigencia</h2>
                        <dl className="mt-4 space-y-2.5 text-[14px]">
                            {([['Al día', sucursalesActivas - proximasAVencer, 'var(--ec-verde, #4ADE80)'], ['Por vencer en 5 días', proximasAVencer, 'var(--ec-ambar, #F5B94A)'], ['Vencidas o suspendidas', sucursalesAtencion, 'var(--ec-rojo, #FF6B5E)']] as const).map(([t, n, c]) => (
                                <div key={t} className="flex items-center justify-between">
                                    <dt className="text-slate-300">{t}</dt>
                                    <dd className="font-bold tabular-nums" style={{ color: n > 0 ? c : 'var(--ec-gris, #7F8A9C)' }}>{isLoading ? '—' : n}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>
            </div>
        </div>
    );
}
