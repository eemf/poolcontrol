'use client';

import Link from 'next/link';
import {
    BarChart3,
    ChevronRight,
    Building2,
    CalendarClock,
    Settings,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { BotonVolverArriba, PageHeader } from '@/components/comunes';
import { cn } from '@/lib/utils';
import { useDashboardMaestro } from './_hooks/use-dashboard-maestro';
import { MetricasMaestro } from './_components/MetricasMaestro';
import { useIsMobile } from '@/hooks/use-mobile';
import { InicioMaestroMovil } from './_components/movil/inicio-maestro-movil';

interface DashboardModuleCard {
    id: string;
    title: string;
    description: string;
    href?: string;
    ctaLabel: string;
    icon: LucideIcon;
    accentClass: string;
    disabled?: boolean;
}

const DASHBOARD_MODULES: DashboardModuleCard[] = [
    {
        id: 'sucursales',
        title: 'Sucursales',
        description:
            'Crear, editar y configurar sucursales',
        href: '/admin-success/sucursales',
        ctaLabel: 'Ir a Sucursales',
        icon: Building2,
        accentClass: 'bg-sky-500/15 border-sky-500/30 text-sky-400',
    },
    {
        id: 'usuarios',
        title: 'Usuarios',
        description:
            'Accesos y roles por sucursal',
        href: '/admin-success/usuarios',
        ctaLabel: 'Ir a Usuarios',
        icon: Users,
        accentClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    },
    {
        id: 'suscripciones',
        title: 'Suscripciones',
        description:
            'Planes, cobros y vencimientos',
        href: '/admin-success/suscripciones',
        ctaLabel: 'Ir a Suscripciones',
        icon: CalendarClock,
        accentClass: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    },
    {
        id: 'reportes',
        title: 'Reportes',
        description:
            'Ventas y ocupación consolidadas',
        ctaLabel: 'Próximamente',
        icon: BarChart3,
        accentClass: 'bg-[#1e1e1e] border-[#2e2e2e] text-slate-400',
        disabled: true,
    },
];

export default function AdminDashboardPage() {
    const metricas = useDashboardMaestro();
    const movil = useIsMobile();
    if (movil) return <InicioMaestroMovil m={metricas} />;

    return (
        <div className="space-y-6 font-body">
            <PageHeader
                title="Panel Maestro"
                description="Ingresos, vigencia y usuarios de todas las sucursales."
                icon={Settings}
            />

            <MetricasMaestro {...metricas} />

            {/* Módulos: una fila de accesos directos, el de reportes aún sin abrir. */}
            <nav aria-label="Módulos" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {DASHBOARD_MODULES.map((mod) => {
                    const Icon = mod.icon;
                    const cuerpo = (
                        <>
                            <span className={cn('h-10 w-10 rounded-full border flex items-center justify-center shrink-0', mod.accentClass)}><Icon className="h-[18px] w-[18px]" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[14px] font-semibold text-slate-100 truncate">{mod.title}</span>
                                <span className="block text-[12.5px] text-slate-400 truncate">{mod.disabled ? 'En desarrollo' : mod.description}</span>
                            </span>
                            {!mod.disabled && <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-200 transition-colors" />}
                        </>
                    );
                    const clase = 'group flex items-center gap-3 rounded-2xl bg-[#1e1e1e] border border-[#2e2e2e] px-4 py-3.5 transition-colors';
                    return mod.disabled || !mod.href
                        ? <div key={mod.id} aria-disabled className={cn(clase, 'opacity-60')}>{cuerpo}</div>
                        : <Link key={mod.id} href={mod.href} className={cn(clase, 'hover:bg-[#252526] hover:border-[#3c3c3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078D4]')}>{cuerpo}</Link>;
                })}
            </nav>

            <BotonVolverArriba threshold={150} />
        </div>
    );
}
