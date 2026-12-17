'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { Award, History, Landmark, MinusCircle, Search, Trophy, Undo2, X } from '@/components/movil/iconos';
import { collection, limit, orderBy, query, where } from 'firebase/firestore';
import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import type { HistorialTragamonedas } from '@/lib/tipos';
import { toDate } from '@/lib/firebase/servicios/utils';
import { cn } from '@/lib/utils';
import { HojaMovil, PaginaConfirmar } from '@/components/movil/hoja';
import { Segmentado } from '@/components/movil/kit-movil';
import { q } from '@/components/movil/filas';
import { BUSCADOR } from '@/components/movil/campos';

const TIPOS = {
  premio_total: { texto: 'Premio total', icono: Trophy, color: 'text-[#B26A00]', signo: '−' },
  premio_parcial: { texto: 'Premio parcial', icono: Award, color: 'text-[#B26A00]', signo: '−' },
  base: { texto: 'Carga de base', icono: Landmark, color: '', signo: '' },
  extraccion: { texto: 'Extracción', icono: MinusCircle, color: 'text-[#1F8A4C]', signo: '+' },
} as const;
const PASO = 50;
const dia = (d: Date) => (isToday(d) ? 'Hoy' : isYesterday(d) ? 'Ayer' : format(d, "EEEE d 'de' MMMM", { locale: es }).replace(/^./, (c) => c.toUpperCase()));

/**
 * Historial de una máquina en el teléfono: este período (por defecto) o todo, búsqueda, movimientos agrupados por día
 * y anulación con confirmación dentro de la misma hoja. Anular usa el mismo flujo del hook que el escritorio.
 */
export function HistorialMovil({ maquinaId, maquinaNombre, abierto, onCerrar, sucursalId, fechaInicioPeriodo, onAnular, itemParaAnular, onCancelarAnular, onConfirmarAnular, anulando }: {
  maquinaId: string; maquinaNombre: string; abierto: boolean; onCerrar: () => void; sucursalId: string; fechaInicioPeriodo: Date | null;
  onAnular: (item: HistorialTragamonedas) => void; itemParaAnular: HistorialTragamonedas | null; onCancelarAnular: () => void;
  onConfirmarAnular: () => void; anulando: boolean;
}) {
  const { firestore } = useFirebase();
  const [rango, setRango] = useState('Este período');
  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(PASO);
  const todo = rango === 'Todo';

  useEffect(() => { if (abierto) { setRango('Este período'); setBusqueda(''); setLimite(PASO); } }, [abierto, maquinaId]);
  useEffect(() => setLimite(PASO), [rango]);

  const consulta = useMemoFirebase(() => {
    if (!firestore || !abierto || !sucursalId || !maquinaId) return null;
    const ref = collection(firestore, `sucursales/${sucursalId}/tragamonedas/${maquinaId}/historial`);
    // «Todo» se pide de 50 en 50 (uno extra para saber si hay más); «Ver más» trae la siguiente tanda.
    return todo ? query(ref, orderBy('fecha', 'desc'), limit(limite + 1)) : query(ref, where('fecha', '>=', fechaInicioPeriodo || new Date(0)), orderBy('fecha', 'desc'));
  }, [firestore, abierto, sucursalId, maquinaId, todo, fechaInicioPeriodo, limite]);
  const { data, isLoading } = useCollection<HistorialTragamonedas>(consulta);

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    // En «Todo» el registro extra solo indica que hay más: no entra en la lista ni en los totales.
    return (todo ? (data ?? []).slice(0, limite) : data ?? [])
      .filter((i) => !t || i.descripcion?.toLowerCase().includes(t) || TIPOS[i.tipo]?.texto.toLowerCase().includes(t) || String(i.monto).includes(t))
      .sort((a, b) => toDate(b.fecha).getTime() - toDate(a.fecha).getTime());
  }, [data, busqueda, todo, limite]);
  const hayMas = todo ? (data?.length ?? 0) > limite : filtrados.length > limite;

  const resumen = useMemo(() => {
    const r = { premios: 0, base: 0, extraccion: 0 };
    for (const i of filtrados) if (!i.anulado) { if (i.tipo === 'base') r.base += i.monto; else if (i.tipo === 'extraccion') r.extraccion += i.monto; else r.premios += i.monto; }
    return r;
  }, [filtrados]);

  const grupos = useMemo(() => {
    const m = new Map<string, HistorialTragamonedas[]>();
    for (const i of filtrados.slice(0, limite)) {
      const k = dia(toDate(i.fecha));
      m.set(k, [...(m.get(k) ?? []), i]);
    }
    return [...m.entries()];
  }, [filtrados, limite]);

  const it = itemParaAnular;
  return (
    <HojaMovil
      open={abierto}
      onOpenChange={(o) => !o && onCerrar()}
      bloqueada={anulando}
      titulo="Historial"
      sub={maquinaNombre}
      pagina={it ? {
        alto: 'contenido',
        onAtras: () => { if (!anulando) onCancelarAnular(); },
        contenido: (
          <PaginaConfirmar
            peligro
            atras="Historial"
            titulo="Anular movimiento"
            icono={Undo2}
            monto={q(it.monto)}
            texto={`${TIPOS[it.tipo]?.texto ?? it.tipo} del ${format(toDate(it.fecha), "d/MM/yyyy 'a las' h:mm a")}. Se revierten los montos de la máquina y el inventario de monedas. No se puede deshacer.`}
            confirmar="Anular movimiento"
            ocupado={anulando}
            onAtras={onCancelarAnular}
            onConfirmar={onConfirmarAnular}
          />
        ),
      } : undefined}
    >
      <div className="space-y-4">
        <Segmentado opciones={['Este período', 'Todo']} valor={rango} onChange={setRango} />
        <label className={BUSCADOR}>
          <Search className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} enterKeyHint="search" placeholder="Buscar movimiento o monto" className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
          {busqueda && <button type="button" aria-label="Borrar búsqueda" onClick={() => setBusqueda('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white flex items-center justify-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
        </label>

        {!isLoading && filtrados.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {([['Premios', resumen.premios, 'text-[#B26A00]'], ['Bases', resumen.base, ''], ['Extraído', resumen.extraccion, 'text-[#1F8A4C]']] as const).map(([t, n, c]) => (
              <div key={t}>
                <p className="text-[12.5px] text-[#8A97AB]">{t}</p>
                <p className={cn('text-[18px] font-extrabold tabular-nums tracking-[-0.02em]', c)}>{q(n)}</p>
              </div>
            ))}
          </div>
        )}

        {isLoading ? (
          <EsqueletoLista filas={4} />
        ) : filtrados.length === 0 ? (
          <Vacio icono={History} titulo={busqueda ? 'Sin resultados' : todo ? 'Esta máquina aún no tiene movimientos' : 'Sin movimientos en este período'}
            texto={!todo && !busqueda ? 'Toque Todo para ver los anteriores.' : undefined} />
        ) : (
          <>
            {grupos.map(([k, items]) => (
              <section key={k}>
                <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">{k}</h3>
                <div className="divide-y divide-[#EEF1F6]">
                  {items.map((i) => <Movimiento key={i.id} i={i} onAnular={() => onAnular(i)} />)}
                </div>
              </section>
            ))}
            <p className="text-[12.5px] text-[#8A97AB]">Toque un movimiento para anularlo.</p>
          </>
        )}

        {hayMas && (
          <button type="button" onClick={() => setLimite((l) => l + PASO)} className="w-full h-11 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
            {todo ? 'Ver más' : `Ver ${Math.min(PASO, filtrados.length - limite)} más`}
          </button>
        )}
      </div>
    </HojaMovil>
  );
}

/** Un movimiento: icono gris, tipo y detalle, hora; el monto con su signo. Tocarlo pide anularlo (si no lo está). */
function Movimiento({ i, onAnular }: { i: HistorialTragamonedas; onAnular: () => void }) {
  const t = TIPOS[i.tipo] ?? { texto: i.tipo, icono: History, color: '', signo: '' };
  const I = t.icono;
  const m = i.descripcion?.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const texto = m ? m[1].trim() : i.descripcion;
  const detalles = m ? m[2].split(',').map((s) => s.trim()).filter(Boolean) : [];
  const extra = [texto && texto.toLowerCase() !== t.texto.toLowerCase() && texto.toLowerCase() !== 'extracción' ? texto : null, ...detalles].filter(Boolean);
  const anulado = !!i.anulado;
  return (
    <button type="button" disabled={anulado} onClick={onAnular} className="w-full flex items-center gap-4 py-3 text-left active:opacity-60 disabled:active:opacity-100">
      <I className={cn('h-5 w-5 shrink-0', anulado ? 'text-[#C5CFDD]' : 'text-[#5A6B85]')} strokeWidth={1.75} />
      <span className={cn('flex-1 min-w-0 leading-tight', anulado && 'opacity-60')}>
        <span className="block text-[15.5px] font-semibold truncate">{t.texto}</span>
        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">
          {[...extra, format(toDate(i.fecha), 'h:mm a')].join(' · ')}
          {anulado && <b className="text-[#C0392B] font-semibold"> · Anulado</b>}
        </span>
      </span>
      <span className={cn('text-[15.5px] font-bold tabular-nums shrink-0', anulado ? 'line-through text-[#8A97AB]' : t.color)}>{t.signo}{q(i.monto)}</span>
    </button>
  );
}
