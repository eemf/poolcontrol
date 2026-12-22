'use client';

import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

/** Un módulo en fila: icono, nombre y su interruptor. Toda la fila se puede tocar. */
export function FilaModulo({ id, nombre, Icono, on, onCambiar, compacta }: {
  id: string; nombre: string; Icono: React.ComponentType<{ className?: string }>; on: boolean; onCambiar: (v: boolean) => void; compacta?: boolean;
}) {
  return (
    <label htmlFor={`m-${id}`} className={cn('flex items-center gap-3 cursor-pointer rounded-xl hover:bg-[#252526] transition-colors', compacta ? 'px-2 py-1.5' : 'px-3 py-2.5')}>
      <Icono className={cn('h-4 w-4 shrink-0', on ? 'text-sky-400' : 'text-slate-500')} />
      <span className={cn('flex-1 min-w-0 truncate text-[13.5px]', on ? 'text-slate-100' : 'text-slate-400')}>{nombre}</span>
      <Switch id={`m-${id}`} checked={on} onCheckedChange={onCambiar} className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#3c3c3c]" />
    </label>
  );
}

/** Campo de texto con su etiqueta arriba, en la paleta oficial. */
export function Campo({ etiqueta, valor, onCambiar, ejemplo, autoFocus, tipo = 'text', deshabilitado, requerido, autoComplete, ayuda }: {
  etiqueta: string; valor: string; onCambiar: (v: string) => void; ejemplo: string; autoFocus?: boolean;
  tipo?: 'text' | 'email' | 'password'; deshabilitado?: boolean; requerido?: boolean; autoComplete?: string; ayuda?: string;
}) {
  return (
    <label className="block">
      <span className="pl-1 text-[12.5px] font-medium text-slate-300">{etiqueta}</span>
      <input autoFocus={autoFocus} type={tipo} disabled={deshabilitado} required={requerido} autoComplete={autoComplete} value={valor} onChange={(e) => onCambiar(e.target.value)} placeholder={ejemplo}
        className="mt-1.5 w-full h-10 rounded-full bg-[#1e1e1e] border border-[#2e2e2e] px-4 text-[14px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/30 disabled:opacity-60" />
      {ayuda && <span className="mt-1 pl-1 block text-[12px] text-slate-400">{ayuda}</span>}
    </label>
  );
}
