'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMenu, type Item } from './use-menu';
import { CambioSucursal } from './cambio-sucursal';

export type EstiloLista = 'azul' | 'acento';

/**
 * Menú en lista con iconos sin color, en dos estilos:
 * «azul» — panel elevado y la página activa en una píldora azul llena;
 * «acento» — filas cuadradas y la activa marcada con una barra azul a la izquierda.
 */
export function MenuLateral({ estilo, auto }: { estilo: EstiloLista; auto?: boolean }) {
  const { activa, directos, grupos } = useMenu();
  const [contraido, setCorto] = useState(false);
  // auto: como el menú anterior, queda en iconos y se abre encima de la página al pasar el ratón.
  const [encima, setEncima] = useState(false);
  // Con la lista de sucursales abierta el menú no se cierra aunque el ratón salga.
  const [fijo, setFijo] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  // Tras elegir una página el menú se cierra y no se vuelve a abrir hasta que el ratón salga y entre otra vez.
  const bloqueo = useRef(false);
  // Se sigue la posición real del ratón: el aviso de «salió» del navegador se pierde si se abre un modal o la página cambia debajo.
  useEffect(() => {
    if (!auto) return;
    const mover = (e: PointerEvent) => {
      const dentro = !!navRef.current?.contains(e.target as Node);
      if (!dentro) bloqueo.current = false;
      setEncima(dentro && !bloqueo.current);
    };
    const salir = () => setEncima(false);
    document.addEventListener('pointermove', mover);
    document.documentElement.addEventListener('mouseleave', salir);
    window.addEventListener('blur', salir);
    return () => {
      document.removeEventListener('pointermove', mover);
      document.documentElement.removeEventListener('mouseleave', salir);
      window.removeEventListener('blur', salir);
    };
  }, [auto]);
  const alElegir = () => { if (auto) { bloqueo.current = true; setEncima(false); } };
  const angosto = auto ? !(encima || fijo) : contraido;
  // Al abrir, el contenido completo aparece ya y el ancho lo va descubriendo; al cerrar, el ancho se
  // encoge primero con el contenido completo recortado y solo al final pasa a la vista de iconos.
  const [corto, setCompacto] = useState(angosto);
  useEffect(() => {
    if (!angosto) { setCompacto(false); return; }
    const t = setTimeout(() => setCompacto(true), 200);
    return () => clearTimeout(t);
  }, [angosto]);
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set(grupos.filter((g) => g.items.some((s) => activa(s.href))).map((g) => g.label)));
  const alternar = (k: string) => setAbiertos((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const azul = estilo === 'azul';

  const fila = (on: boolean, sub?: boolean) => cn(
    // Minimizado: cada icono en un círculo exacto de 40 px, centrado.
    'group/fila relative flex items-center gap-3 transition-colors', corto ? 'mx-auto h-10 w-10 justify-center' : cn('w-full', sub ? 'h-9 px-3 text-[13px]' : 'h-10 px-3 text-[14px]'),
    azul ? 'rounded-full' : 'rounded-xl',
    on ? (azul ? 'bg-sky-600 font-semibold' : 'bg-[#1e1e1e] font-semibold text-slate-50') : azul ? 'text-slate-50 hover:bg-[#252526]' : 'text-slate-400 hover:bg-[#252526] hover:text-slate-100',
  );
  const icono = (on: boolean) => cn('shrink-0 transition-colors', on ? (azul ? '' : 'text-sky-400') : azul ? 'text-slate-50' : 'text-slate-500 group-hover/fila:text-slate-300');
  const barra = (on: boolean) => !azul && on && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-sky-400" />;

  const Enlace = ({ i, sub }: { i: Item; sub?: boolean }) => {
    const on = activa(i.href);
    return (
      <Link href={i.href!} onClick={alElegir} title={corto ? i.label : undefined} aria-current={on ? 'page' : undefined} className={fila(on, sub)} style={azul && on ? { color: '#ffffff' } : undefined}>
        {barra(on)}
        <i.icon className={cn(corto ? 'h-5 w-5' : sub ? 'h-4 w-4' : 'h-[18px] w-[18px]', icono(on))} strokeWidth={1.8} />
        {!corto && <span className="min-w-0 flex-1 truncate">{i.label}</span>}
      </Link>
    );
  };
  const Seccion = ({ t }: { t: string }) => corto
    ? <div className="mx-auto my-2 h-px w-6 bg-[#2e2e2e]" />
    : <p className="px-3 pb-1 pt-4 text-[11.5px] font-semibold text-slate-500 first:pt-1">{t}</p>;

  return (
    <nav ref={navRef} aria-label="Menú principal"
      className={cn('flex shrink-0 flex-col border-r border-[#2e2e2e] transition-[width] duration-200', azul ? 'bg-[#1e1e1e]' : 'bg-[#121212]', angosto ? 'w-[68px]' : 'w-[232px]', 'overflow-hidden',
        auto && 'absolute inset-y-0 left-0 z-40', auto && !angosto && 'shadow-[12px_0_40px_rgba(0,0,0,0.5)]')}>
      <div className={cn('min-h-0 flex-1 space-y-0.5 overflow-y-auto p-3 hide-scrollbar', !corto && 'w-[232px]')}>
        {directos.length > 0 && <Seccion t="Operación" />}
        {directos.map((g) => <Enlace key={g.label} i={g} />)}
        {grupos.length > 0 && <Seccion t="Gestión" />}
        {grupos.map((g) => {
          const abierto = abiertos.has(g.label) && !corto;
          const hijo = g.items.some((s) => activa(s.href));
          return (
            <div key={g.label}>
              <button type="button" onClick={() => (corto ? setCorto(false) : alternar(g.label))} title={corto ? g.label : undefined} aria-expanded={abierto}
                className={cn(fila(false), hijo && !abierto && 'font-semibold text-slate-50')}>
                {barra(hijo && !abierto)}
                <g.icon className={cn(corto ? 'h-5 w-5' : 'h-[18px] w-[18px]', hijo && !abierto ? 'text-sky-400' : icono(false))} strokeWidth={1.8} />
                {!corto && <><span className="min-w-0 flex-1 truncate text-left">{g.label}</span><ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-600 transition-transform', abierto && 'rotate-180')} /></>}
              </button>
              {abierto && (
                <div className={cn('mb-1 mt-0.5 space-y-0.5', 'pl-4')}>
                  {g.items.map((s) => <Enlace key={s.label} i={s} sub />)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className={cn('space-y-2 border-t border-[#2e2e2e] p-3', !corto && 'w-[232px]')}>
        <CambioSucursal corto={corto} onAbierto={setFijo} />
        {!auto && <button type="button" onClick={() => setCorto(!angosto)} aria-label={corto ? 'Expandir menú' : 'Contraer menú'} title={corto ? 'Expandir menú' : 'Contraer menú'}
          className="mx-auto grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-[#252526] hover:text-slate-200">
          {corto ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
        </button>}
      </div>
    </nav>
  );
}
