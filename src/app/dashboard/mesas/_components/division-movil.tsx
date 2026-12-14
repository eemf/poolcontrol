'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, Coins, CreditCard, Loader2, Minus, Plus, User, X } from '@/components/movil/iconos';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { AutocompleteOption } from '@/components/ui/autocomplete-input';
import type { ParteCobro } from '@/lib/firebase/servicios/mesas';
import { Segmentado } from '@/components/movil/kit-movil';
import { cn } from '@/lib/utils';
import { CampoCliente } from './buscador-cliente-movil';

/*
 * Cobro dividido en el teléfono: se configuran todas las partes (monto, forma de pago y cliente) y se cobra
 * todo junto en una sola transacción (procesarCobroDividido). Los montos se manejan en centavos para que
 * la suma cuadre exacto con el total.
 */

type Metodo = ParteCobro['metodo'];
export interface ParteEdicion { id: number; centavos: number; fijo: boolean; metodo: Metodo; clienteId: string }

const MIN = 2, MAX = 10;
const q = (c: number) => `Q${(c / 100).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ETIQUETA: Record<Metodo, string> = { Efectivo: 'Efectivo', Tarjeta: 'Tarjeta', 'A Cuenta': 'A cuenta' };

/** Reparte lo que no está fijado a mano, en partes iguales; los centavos sobrantes van a las primeras. */
function repartir(partes: ParteEdicion[], totalC: number): ParteEdicion[] {
  const fijos = partes.filter((p) => p.fijo).reduce((s, p) => s + p.centavos, 0);
  const libres = partes.filter((p) => !p.fijo);
  if (!libres.length) return partes;
  const resto = Math.max(0, totalC - fijos);
  const base = Math.floor(resto / libres.length);
  let sobra = resto - base * libres.length;
  return partes.map((p) => (p.fijo ? p : { ...p, centavos: base + (sobra-- > 0 ? 1 : 0) }));
}

let siguienteId = 1;
const nueva = (): ParteEdicion => ({ id: siguienteId++, centavos: 0, fijo: false, metodo: 'Efectivo', clienteId: '' });

export function useDivision(total: number) {
  const totalC = Math.round(total * 100);
  const [partes, setPartes] = useState<ParteEdicion[]>(() => repartir([nueva(), nueva()], totalC));

  // Si cambia el total (p. ej. se edita el alquiler), se vuelve a repartir lo automático.
  useEffect(() => { setPartes((ps) => repartir(ps, totalC)); }, [totalC]);

  const actualizar = useCallback((fn: (ps: ParteEdicion[]) => ParteEdicion[]) => setPartes((ps) => repartir(fn(ps), totalC)), [totalC]);

  const asignado = partes.reduce((s, p) => s + p.centavos, 0);
  const diferencia = totalC - asignado;
  const faltaCliente = partes.some((p) => p.metodo === 'A Cuenta' && !p.clienteId);
  const listo = diferencia === 0 && partes.every((p) => p.centavos > 0) && !faltaCliente;

  return {
    partes, totalC, asignado, diferencia, faltaCliente, listo,
    hayFijos: partes.some((p) => p.fijo),
    cantidad: (n: number) => actualizar((ps) => {
      const m = Math.min(MAX, Math.max(MIN, n));
      return m > ps.length ? [...ps, ...Array.from({ length: m - ps.length }, nueva)] : ps.slice(0, m);
    }),
    quitar: (id: number) => actualizar((ps) => (ps.length > MIN ? ps.filter((p) => p.id !== id) : ps)),
    monto: (id: number, centavos: number) => actualizar((ps) => ps.map((p) => (p.id === id ? { ...p, centavos, fijo: true } : p))),
    igualar: () => actualizar((ps) => ps.map((p) => ({ ...p, fijo: false }))),
    metodo: (id: number, metodo: Metodo) => setPartes((ps) => ps.map((p) => (p.id === id ? { ...p, metodo } : p))),
    cliente: (id: number, clienteId: string) => setPartes((ps) => ps.map((p) => (p.id === id ? { ...p, clienteId } : p))),
    reiniciar: () => setPartes(repartir([nueva(), nueva()], totalC)),
    /** Partes listas para procesarCobroDividido. */
    paraCobrar: (opciones: AutocompleteOption[]): ParteCobro[] => partes.map((p) => ({
      monto: p.centavos / 100,
      metodo: p.metodo,
      cliente: p.metodo === 'A Cuenta' ? { clienteId: p.clienteId, nombreCliente: opciones.find((o) => o.value === p.clienteId)?.label || '' } : null,
    })),
  };
}
export type Division = ReturnType<typeof useDivision>;

/** Formulario: cuántas personas y, por cada una, monto, forma de pago y cliente. */
export function DivisionMovil({ d, opciones, onElegirCliente, deshabilitado }: {
  d: Division;
  opciones: AutocompleteOption[];
  onElegirCliente: (parteId: number) => void;
  deshabilitado?: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">Personas</p>
          <p className="text-[12.5px] text-[#5A6B85]">{d.hayFijos ? 'El resto se reparte solo' : 'Partes iguales'}</p>
        </div>
        <div className="flex items-center gap-2">
          {d.hayFijos && (
            <button type="button" onClick={d.igualar} disabled={deshabilitado} className="h-9 px-3.5 rounded-full text-[13px] font-semibold text-[#0B7C77] bg-[#E1F3F2]">Igualar</button>
          )}
          <div className="h-9 flex items-center rounded-full bg-[#EDF1F7] p-[3px]">
            <button type="button" aria-label="Una persona menos" disabled={deshabilitado || d.partes.length <= MIN} onClick={() => d.cantidad(d.partes.length - 1)} className="h-[30px] w-[30px] rounded-full flex items-center justify-center text-[#14284B] active:bg-white disabled:opacity-35">
              <Minus className="h-4 w-4" strokeWidth={2.5} />
            </button>
            <span className="w-7 text-center text-[15px] font-bold tabular-nums">{d.partes.length}</span>
            <button type="button" aria-label="Una persona más" disabled={deshabilitado || d.partes.length >= MAX} onClick={() => d.cantidad(d.partes.length + 1)} className="h-[30px] w-[30px] rounded-full flex items-center justify-center text-[#14284B] active:bg-white disabled:opacity-35">
              <Plus className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {d.partes.map((p, i) => (
        <div key={p.id} className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] p-3.5 space-y-3">
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 shrink-0 rounded-full bg-[#EDF1F7] text-[#14284B] flex items-center justify-center text-[14px] font-bold">{i + 1}</span>
            <span className="flex-1 min-w-0 leading-tight">
              <span className="block text-[15px] font-semibold">Persona {i + 1}</span>
              <span className={cn('block text-[12px]', p.fijo ? 'text-[#0B7C77]' : 'text-[#5A6B85]')}>{p.fijo ? 'Monto a mano' : 'Reparto automático'}</span>
            </span>
            <MontoParte centavos={p.centavos} disabled={deshabilitado} onCambio={(c) => d.monto(p.id, c)} />
            {d.partes.length > MIN && (
              <button type="button" aria-label={`Quitar persona ${i + 1}`} disabled={deshabilitado} onClick={() => d.quitar(p.id)} className="h-7 w-7 -mr-1 shrink-0 rounded-full bg-[#EDF1F7] text-[#5A6B85] flex items-center justify-center">
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            )}
          </div>
          <Segmentado opciones={['Efectivo', 'Tarjeta', 'A cuenta']} valor={ETIQUETA[p.metodo]} onChange={(v) => d.metodo(p.id, v === 'A cuenta' ? 'A Cuenta' : (v as Metodo))} />
          {p.metodo === 'A Cuenta' && (
            <CampoCliente opciones={opciones} valor={p.clienteId} onAbrir={() => onElegirCliente(p.id)} deshabilitado={deshabilitado} />
          )}
        </div>
      ))}
    </div>
  );
}

/** Monto de una parte: píldora con teclado numérico; al tocarla se selecciona y lo escrito reemplaza. */
function MontoParte({ centavos, onCambio, disabled }: { centavos: number; onCambio: (c: number) => void; disabled?: boolean }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <label className="h-10 w-[108px] shrink-0 flex items-center gap-0.5 rounded-full bg-[#EDF1F7] px-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0B7C77]">
      <span className="text-[14px] font-semibold text-[#5A6B85]">Q</span>
      <input
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        disabled={disabled}
        aria-label="Monto de la parte"
        value={texto ?? (centavos / 100).toFixed(2)}
        onFocus={(e) => { setTexto((centavos / 100).toFixed(2)); const el = e.target; setTimeout(() => el.setSelectionRange(0, el.value.length)); }}
        onChange={(e) => {
          const limpio = e.target.value.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
          setTexto(limpio);
          onCambio(Math.round((Number(limpio) || 0) * 100));
        }}
        onBlur={() => setTexto(null)}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className="w-full min-w-0 bg-transparent text-right text-[16px] font-bold tabular-nums text-[#14284B] outline-none"
      />
    </label>
  );
}

/** Pie: cuánto va asignado y botón para revisar antes de cobrar. */
export function PieDivision({ d, onRevisar, ocupado }: { d: Division; onRevisar: () => void; ocupado?: boolean }) {
  const estado = d.diferencia > 0
    ? { texto: `Faltan ${q(d.diferencia)}`, clase: 'text-[#B26A00]' }
    : d.diferencia < 0
      ? { texto: `Sobran ${q(-d.diferencia)}`, clase: 'text-[#C0392B]' }
      : d.faltaCliente
        ? { texto: 'Falta elegir cliente', clase: 'text-[#B26A00]' }
        : { texto: 'Cuadra', clase: 'text-[#1F8A4C]' };
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[13px] tabular-nums">
        <span className="text-[#5A6B85]">Asignado {q(d.asignado)} de {q(d.totalC)}</span>
        <span className={cn('inline-flex items-center gap-1 font-semibold', estado.clase)}>
          {d.listo ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />} {estado.texto}
        </span>
      </div>
      <button type="button" disabled={!d.listo || ocupado} onClick={onRevisar} className="w-full h-[52px] rounded-full bg-[#0B7C77] text-[15px] font-bold text-white disabled:opacity-45">
        Revisar y cobrar {q(d.totalC)}
      </button>
    </div>
  );
}

/**
 * Revisión antes de cobrar, como segunda página de la MISMA hoja (no una tarjeta encima):
 * "‹ Dividir" para volver a editar y el botón fijo abajo cobra todo en una sola transacción.
 */
export function PaginaRevision({ d, opciones, onVolver, onCobrar, ocupado }: {
  d: Division; opciones: AutocompleteOption[]; onVolver: () => void; onCobrar: () => void; ocupado?: boolean;
}) {
  const porMetodo = useMemo(() => {
    const m = new Map<Metodo, number>();
    for (const p of d.partes) m.set(p.metodo, (m.get(p.metodo) ?? 0) + p.centavos);
    return m;
  }, [d.partes]);
  const tarjeta = porMetodo.get('Tarjeta') ?? 0;
  const Icono = { Efectivo: Coins, Tarjeta: CreditCard, 'A Cuenta': User } as const;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F7FB]">
      <div className="shrink-0 px-4 pt-1 pb-2">
        <div className="relative flex items-center justify-center h-8">
          <button type="button" disabled={ocupado} onClick={onVolver} className="absolute left-0 -ml-1 flex items-center text-[16px] text-[#0B7C77] disabled:opacity-40">
            <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />Dividir
          </button>
          <DialogTitle className="text-[16px] font-semibold">Revisar cobro</DialogTitle>
          <DialogDescription className="sr-only">Revise cada parte antes de cobrar todo junto.</DialogDescription>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-3 space-y-4">
        <div className="text-center pt-1">
          <p className="text-[13px] text-[#5A6B85]">Total en {d.partes.length} partes</p>
          <p className="text-[34px] leading-tight font-bold tabular-nums tracking-[-0.02em]">{q(d.totalC)}</p>
        </div>

        <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6]">
          {d.partes.map((p, i) => {
            const I = Icono[p.metodo];
            const cliente = p.metodo === 'A Cuenta' ? opciones.find((o) => o.value === p.clienteId)?.label : null;
            return (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="h-9 w-9 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] flex items-center justify-center"><I className="h-[18px] w-[18px]" /></span>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold">Persona {i + 1}</span>
                  <span className="block text-[12.5px] text-[#5A6B85] truncate">{cliente ? `A cuenta de ${cliente}` : ETIQUETA[p.metodo]}</span>
                </span>
                <span className="text-[15.5px] font-bold tabular-nums">{q(p.centavos)}</span>
              </div>
            );
          })}
        </div>

        <div className="rounded-[16px] bg-white ring-1 ring-inset ring-[#E6EBF2] divide-y divide-[#EEF1F6]">
          {[...porMetodo.entries()].map(([m, c]) => (
            <div key={m} className="flex items-center justify-between px-4 py-2.5 text-[14px]">
              <span className="text-[#5A6B85]">{m === 'A Cuenta' ? 'Queda a cuenta' : `Cobrar en ${ETIQUETA[m].toLowerCase()}`}</span>
              <span className="font-semibold tabular-nums">{q(c)}</span>
            </div>
          ))}
        </div>

        {tarjeta > 0 && (
          <p className="flex items-start gap-2 rounded-[16px] bg-[#FDF0D8] px-4 py-3 text-[13px] text-[#8A5300]">
            <CreditCard className="h-4 w-4 mt-0.5 shrink-0" /> Pase la tarjeta por {q(tarjeta)} en el lector antes de cobrar.
          </p>
        )}
        <p className="text-center text-[12.5px] text-[#5A6B85]">Se registra todo junto y se libera la estación.</p>
      </div>

      <div className="shrink-0 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#E6EBF2] bg-white">
        <button type="button" disabled={ocupado} onClick={onCobrar} className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60">
          {ocupado && <Loader2 className="h-5 w-5 animate-spin" />} {ocupado ? 'Cobrando…' : `Cobrar todo ${q(d.totalC)}`}
        </button>
      </div>
    </div>
  );
}
