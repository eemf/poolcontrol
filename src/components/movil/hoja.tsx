'use client';

import { useAtrasCierra } from '@/hooks/use-atras-cierra';
import React from 'react';
import { Check, ChevronLeft, Loader2, type LucideIcon } from '@/components/movil/iconos';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { fuenteTexto } from './fuentes';

/*
 * Piezas para las hojas inferiores del teléfono (estilo iOS, paleta Dist. La Fe 2.0):
 * fondo blanco, texto #14284B, secundario #5A6B85, controles en #EDF1F7, selección en verde azulado suave
 * (#E1F3F2 con contorno #0B7C77) y botón principal en #0B7C77.
 */

/** Hoja inferior con encabezado, cuerpo desplazable y botón principal fijo abajo. */
export function HojaMovil({ open, onOpenChange, icono: Icono, titulo, sub, children, accion, pie, capa, bloqueada, pagina, encabezado, altoFijo }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icono?: LucideIcon;
  titulo: string;
  sub?: string;
  children: React.ReactNode;
  accion?: { texto: string; onClick: () => void; cargando?: boolean; deshabilitada?: boolean; tono?: 'marino' | 'peligro' };
  /** Pie propio (en lugar de `accion`), p. ej. dos botones. */
  pie?: React.ReactNode;
  /** Capa que se muestra encima del contenido de la hoja (confirmaciones). */
  capa?: React.ReactNode;
  bloqueada?: boolean;
  /** Encabezado propio en lugar del título (el título queda para lectores de pantalla), p. ej. el menú «Más». */
  encabezado?: React.ReactNode;
  /** Alto máximo de la hoja en el teléfono (p. ej. '78dvh'): mide lo que ocupe su contenido hasta ese tope, sin espacio en
   *  blanco; al llegar al tope el encabezado queda fijo y el contenido se desplaza. */
  altoFijo?: string;
  /**
   * Segunda página dentro de la MISMA hoja (navegación tipo iOS): entra deslizándose desde la derecha, la hoja crece
   * y se vuelve con `onAtras` (también con Escape o tocando fuera). Debe incluir su propio DialogTitle.
   */
  pagina?: { contenido: React.ReactNode; onAtras: () => void; /** 'completo' (hasta casi toda la pantalla, por defecto) o 'contenido'. En ambos mide lo que ocupe, sin espacio en blanco. */ alto?: 'completo' | 'contenido' };
}) {
  // La página interna también se cierra con el botón atrás del teléfono (vuelve al contenido principal).
  useAtrasCierra(open && !!pagina, () => pagina?.onAtras());
  // Al volver de la página, el contenido principal entra desde la izquierda (como el "atrás" de iOS).
  const habiaPagina = React.useRef(false);
  const volviendo = !pagina && habiaPagina.current;
  React.useEffect(() => { habiaPagina.current = !!pagina; });

  const tope = pagina ? (pagina.alto !== 'contenido' ? '92dvh' : undefined) : altoFijo;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (bloqueada) return; if (!o && pagina) { pagina.onAtras(); return; } onOpenChange(o); }}>
      <DialogContent
        disableClose={bloqueada}
        onOpenAutoFocus={(e) => e.preventDefault()}
        style={{ fontFamily: 'var(--font-texto)', ...(tope ? { '--hoja-tope': tope } as React.CSSProperties : {}) }}
        className={cn(
          fuenteTexto.variable,
          '!bg-white !text-[#14284B] !border-[#DCE3EE] !gap-0 !px-0 !shadow-[0_-8px_30px_rgba(20,40,75,0.18)] antialiased',
          pagina && '!bg-[#F4F7FB] max-md:!pb-0 !flex !flex-col overflow-hidden [&>button:last-child]:hidden',
          // Tope de alto sin altura fija: la hoja mide su contenido. Doble clase para ganarle al tope general del diálogo.
          tope && 'max-md:[&&]:!max-h-[min(var(--hoja-tope),calc(var(--app-vv-height,100dvh)-1.5rem))]',
          altoFijo && !pagina && '!flex !flex-col max-md:!overflow-hidden',
        )}
      >
        {pagina ? (
          <div className="flex-1 min-h-0 flex flex-col animate-in slide-in-from-right-1/3 fade-in-0 duration-300 ease-out">{pagina.contenido}</div>
        ) : (
        <div className={cn('contents', volviendo && '[&>*]:animate-in [&>*]:slide-in-from-left-1/4 [&>*]:fade-in-0 [&>*]:duration-300')}>
        {encabezado && <div className="shrink-0 px-5 pb-3">{encabezado}</div>}
        <div className={cn('flex items-center gap-3 px-5 pr-14 max-md:pr-5 pb-4', encabezado && 'sr-only')}>
          {Icono && (
            <span className="h-11 w-11 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] flex items-center justify-center">
              <Icono className="h-[22px] w-[22px]" strokeWidth={1.9} />
            </span>
          )}
          <div className="min-w-0">
            <DialogTitle className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#14284B] truncate">{titulo}</DialogTitle>
            <DialogDescription className={cn('text-[13px] text-[#5A6B85] mt-0.5', !sub && 'sr-only')}>{sub || titulo}</DialogDescription>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 space-y-5 flex flex-col">{children}</div>
        {pie && <div className="px-5 pt-3 border-t border-[#EDF1F7]">{pie}</div>}
        {capa}
        {accion && (
          <div className="px-5 pt-3 border-t border-[#EDF1F7]">
            <button
              type="button"
              onClick={accion.onClick}
              disabled={accion.cargando || accion.deshabilitada}
              className={cn(
                'w-full h-[52px] rounded-full text-[16px] font-bold text-white inline-flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100',
                accion.tono === 'peligro' ? 'bg-[#C0392B]' : 'bg-[#0B7C77]',
              )}
            >
              {accion.cargando && <Loader2 className="h-5 w-5 animate-spin" />}
              {accion.texto}
            </button>
          </div>
        )}
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Título pequeño de una sección dentro de la hoja. */
export function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[13px] font-semibold text-[#5A6B85]">{titulo}</h3>
      {children}
      {ayuda && <p className="text-[12.5px] text-[#5A6B85] leading-snug">{ayuda}</p>}
    </section>
  );
}

/** Cuadrícula de opciones: la elegida en verde azulado suave con contorno, las demás en gris claro. */
export function Opciones<T extends string | number>({ opciones, valor, onChange, columnas = 3 }: {
  opciones: { valor: T; texto: string }[]; valor: T; onChange: (v: T) => void; columnas?: number;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
      {opciones.map((o) => (
        <button
          key={String(o.valor)}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => onChange(o.valor)}
          className={cn(
            'h-11 rounded-full text-[14px] font-semibold tabular-nums transition-colors duration-150',
            valor === o.valor ? 'bg-[#E1F3F2] text-[#0B7C77] ring-[1.5px] ring-inset ring-[#0B7C77]' : 'bg-[#F4F7FB] text-[#14284B] ring-1 ring-inset ring-[#E6EBF2] active:bg-[#EDF1F7]',
          )}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

/** Fila con interruptor tipo iOS (verde azulado cuando está activo). */
export function Interruptor({ titulo, sub, activo, onChange }: { titulo: string; sub?: string; activo: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={activo} onClick={() => onChange(!activo)} className="w-full flex items-center gap-3 rounded-[16px] bg-[#EDF1F7] px-4 py-3 text-left">
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15px] font-semibold">{titulo}</span>
        {sub && <span className="block text-[12.5px] text-[#5A6B85] mt-0.5">{sub}</span>}
      </span>
      <span className={cn('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200', activo ? 'bg-[#0B7C77]' : 'bg-[#C9D3E1]')}>
        <span className={cn('absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(20,40,75,0.25)] transition-transform duration-200', activo && 'translate-x-5')} />
      </span>
    </button>
  );
}

/** Lista de una sola elección con marca a la derecha (como los ajustes de iOS). */
export function ListaEleccion({ opciones, valor, onChange, vacio }: {
  opciones: { valor: string; texto: string; sub?: string; icono?: LucideIcon }[]; valor: string; onChange: (v: string) => void; vacio: string;
}) {
  if (opciones.length === 0) return <p className="rounded-[16px] bg-[#EDF1F7] px-4 py-5 text-center text-[14px] text-[#5A6B85]">{vacio}</p>;
  return (
    <div className="rounded-[16px] bg-[#EDF1F7] divide-y divide-[#DCE3EE] overflow-hidden">
      {opciones.map(({ valor: v, texto, sub, icono: Icono }) => (
        <button key={v} type="button" aria-pressed={valor === v} onClick={() => onChange(v)} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-[#DCE3EE]">
          {Icono && <Icono className="h-5 w-5 text-[#0B7C77] shrink-0" strokeWidth={1.9} />}
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[15px] font-semibold truncate">{texto}</span>
            {sub && <span className="block text-[12.5px] text-[#5A6B85] truncate">{sub}</span>}
          </span>
          {valor === v && <Check className="h-5 w-5 text-[#0B7C77] shrink-0" strokeWidth={2.5} />}
        </button>
      ))}
    </div>
  );
}

/**
 * Página de confirmación para la prop `pagina` de HojaMovil (alto 'contenido'): "‹ Atrás" arriba, el monto
 * grande con su explicación y el botón de confirmar fijo abajo. Reemplaza las tarjetas que se abrían encima.
 */
export function PaginaConfirmar({ atras, titulo, icono: Icono, monto, texto, confirmar, onConfirmar, onAtras, ocupado, peligro, textoOcupado }: {
  atras: string;
  titulo: string;
  icono: LucideIcon;
  monto: string;
  texto: string;
  confirmar: string;
  onConfirmar: () => void;
  onAtras: () => void;
  ocupado?: boolean;
  /** Acción destructiva (quitar, eliminar): ícono y botón en rojo. */
  peligro?: boolean;
  /** Texto del botón mientras trabaja (por defecto "Cobrando…" o "Procesando…"). */
  textoOcupado?: string;
}) {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F7FB]">
      <div className="shrink-0 px-4 pt-1 pb-2">
        <div className="relative flex items-center justify-center h-8">
          <button type="button" disabled={ocupado} onClick={onAtras} className="absolute left-0 -ml-1 flex items-center text-[16px] text-[#0B7C77] disabled:opacity-40">
            <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />{atras}
          </button>
          <DialogTitle className="text-[16px] font-semibold">{titulo}</DialogTitle>
        </div>
      </div>
      <div className="px-6 pt-3 pb-6 text-center">
        <span className={cn('mx-auto h-14 w-14 rounded-full flex items-center justify-center', peligro ? 'bg-[#FBE3E0] text-[#C0392B]' : 'bg-[#E1F3F2] text-[#0B7C77]')}>
          <Icono className="h-7 w-7" strokeWidth={1.9} />
        </span>
        <p className="mt-3 text-[34px] leading-tight font-bold tabular-nums tracking-[-0.02em] text-[#14284B]">{monto}</p>
        <DialogDescription className="mt-1.5 text-[14px] leading-snug text-[#5A6B85]">{texto}</DialogDescription>
      </div>
      <div className="shrink-0 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#E6EBF2] bg-white">
        <button type="button" disabled={ocupado} onClick={onConfirmar} className={cn('w-full h-[52px] rounded-full text-white text-[16px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60', peligro ? 'bg-[#C0392B]' : 'bg-[#0B7C77]')}>
          {ocupado && <Loader2 className="h-5 w-5 animate-spin" />} {ocupado ? (textoOcupado ?? (peligro ? 'Procesando…' : 'Cobrando…')) : confirmar}
        </button>
      </div>
    </div>
  );
}
