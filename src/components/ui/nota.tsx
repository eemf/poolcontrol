import type { ReactNode } from 'react';
import { AlertTriangle, CircleSlash, Info, ShieldAlert, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const TONOS: Record<string, [LucideIcon, string]> = {
  aviso: [AlertTriangle, 'text-amber-300'],
  info: [Info, 'text-slate-400'],
  error: [ShieldAlert, 'text-rose-300'],
  final: [CircleSlash, 'text-slate-500'],
};

/** Mensaje corto dentro de una página o modal, siempre con su icono: aviso, info, error o «no se puede deshacer». */
export function Nota({ tono = 'info', children, className }: { tono?: keyof typeof TONOS; children: ReactNode; className?: string }) {
  const [I, color] = TONOS[tono];
  return (
    <p className={cn('flex items-start gap-2 text-[13px] leading-snug', color, className)}>
      <I className="mt-[1px] h-4 w-4 shrink-0" strokeWidth={1.9} /><span>{children}</span>
    </p>
  );
}
