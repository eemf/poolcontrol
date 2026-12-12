'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, History, Landmark, Loader2, MinusCircle, Search, Trophy, Undo2, X } from 'lucide-react';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import type { HistorialTragamonedas } from '@/lib/tipos';
import { toDate } from '@/lib/firebase/servicios/utils';
import { cn } from '@/lib/utils';
import { HojaMovil, PaginaConfirmar } from '@/components/movil/hoja';
import { Segmentado } from '@/components/movil/kit-movil';
import { Cifras, GRUPO, q } from '@/components/movil/filas';

const TIPOS = {
  premio_total: { texto: 'Premio total', icono: Trophy, color: 'bg-[#FDF0D8] text-[#B26A00]', signo: '−' },
  premio_parcial: { texto: 'Premio parcial', icono: Award, color: 'bg-[#FDF0D8] text-[#B26A00]', signo: '−' },
  base: { texto: 'Carga de base', icono: Landmark, color: 'bg-[#E6EEFA] text-[#1E3762]', signo: '' },
  extraccion: { texto: 'Extracción', icono: MinusCircle, color: 'bg-[#DCF2E4] text-[#1F8A4C]', signo: '' },
} as const;
const PASO = 30;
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
  useEffect(() => setLimite(PASO), [rango, busqueda]);

  const consulta = useMemoFirebase(() => {
    if (!firestore || !abierto || !sucursalId || !maquinaId) return null;
    const ref = collection(firestore, `sucursales/${sucursalId}/tragamonedas/${maquinaId}/historial`);
    return todo ? query(ref, orderBy('fecha', 'desc')) : query(ref, where('fecha', '>=', fechaInicioPeriodo || new Date(0)), orderBy('fecha', 'desc'));
  }, [firestore, abierto, sucursalId, maquinaId, todo, fechaInicioPeriodo]);
  const { data, isLoading } = useCollection<HistorialTragamonedas>(consulta);

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    return (data ?? [])
      .filter((i) => !t || i.descripcion?.toLowerCase().includes(t) || TIPOS[i.tipo]?.texto.toLowerCase().includes(t) || String(i.monto).includes(t))
      .sort((a, b) => toDate(b.fecha).getTime() - toDate(a.fecha).getTime());
  }, [data, busqueda]);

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
      icono={History}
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
      <div className="space-y-3">
        <Segmentado opciones={['Este período', 'Todo']} valor={rango} onChange={setRango} />
        <label className="h-11 rounded-full border border-[#DCE3EE] bg-[#EDF1F7] focus-within:bg-white focus-within:border-[#0B7C77] flex items-center gap-2 px-4">
          <Search className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} enterKeyHint="search" placeholder="Buscar movimiento o monto" className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
          {busqueda && <button type="button" aria-label="Borrar búsqueda" onClick={() => setBusqueda('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white flex items-center justify-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
        </label>

        {!isLoading && filtrados.length > 0 && (
          <Cifras cifras={[['Premios', resumen.premios, 'text-[#B26A00]'], ['Bases', resumen.base, 'text-[#1E3762]'], ['Extraído', resumen.extraccion, 'text-[#1F8A4C]']]} />
        )}

        {isLoading ? (
          <div className="py-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#0B7C77]" /></div>
        ) : filtrados.length === 0 ? (
          <div className="py-8 text-center space-y-1">
            <History className="h-8 w-8 mx-auto text-[#B7C1D1]" />
            <p className="text-[14px] font-semibold">{busqueda ? 'Sin resultados' : todo ? 'Esta máquina aún no tiene movimientos' : 'Sin movimientos en este período'}</p>
            {!todo && !busqueda && <p className="text-[13px] text-[#5A6B85]">Toque Todo para ver los anteriores.</p>}
          </div>
        ) : (
          grupos.map(([k, items]) => (
            <section key={k} className="space-y-1.5">
              <h3 className="px-1 text-[13px] font-semibold text-[#5A6B85]">{k}</h3>
              <div className={GRUPO}>
                {items.map((i) => <Movimiento key={i.id} i={i} onAnular={() => onAnular(i)} />)}
              </div>
            </section>
          ))
        )}

        {filtrados.length > limite && (
          <button type="button" onClick={() => setLimite((l) => l + PASO)} className="w-full h-11 rounded-full bg-white ring-1 ring-inset ring-[#DCE3EE] text-[14px] font-semibold text-[#0B7C77] active:bg-[#F4F7FB]">
            Ver {Math.min(PASO, filtrados.length - limite)} más
          </button>
        )}
      </div>
    </HojaMovil>
  );
}

function Movimiento({ i, onAnular }: { i: HistorialTragamonedas; onAnular: () => void }) {
  const t = TIPOS[i.tipo] ?? { texto: i.tipo, icono: History, color: 'bg-[#EDF1F7] text-[#5A6B85]', signo: '' };
  const I = t.icono;
  const m = i.descripcion?.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const texto = m ? m[1].trim() : i.descripcion;
  const detalles = m ? m[2].split(',').map((s) => s.trim()).filter(Boolean) : [];
  const anulado = !!i.anulado;
  return (
    <div className={cn('flex items-start gap-3 px-3.5 py-3', anulado && 'opacity-60')}>
      <span className={cn('h-9 w-9 shrink-0 rounded-full flex items-center justify-center', anulado ? 'bg-[#EDF1F7] text-[#8A97AB]' : t.color)}><I className="h-[18px] w-[18px]" /></span>
      <div className="flex-1 min-w-0 leading-tight space-y-1">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[14.5px] font-semibold">{t.texto}</span>
          <span className={cn('text-[14.5px] font-bold tabular-nums shrink-0', anulado && 'line-through text-[#8A97AB]')}>{t.signo}{q(i.monto)}</span>
        </div>
        {texto && texto.toLowerCase() !== t.texto.toLowerCase() && texto.toLowerCase() !== 'extracción' && <p className="text-[13px] text-[#5A6B85]">{texto}</p>}
        {detalles.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {detalles.map((d) => <span key={d} className="rounded-full bg-[#F4F7FB] px-2 py-0.5 text-[11.5px] text-[#5A6B85] tabular-nums">{d}</span>)}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[12px] text-[#5A6B85]">{format(toDate(i.fecha), 'h:mm a')}{anulado && <b className="text-[#C0392B] font-semibold"> · Anulado</b>}</span>
          {!anulado && (
            <button type="button" onClick={onAnular} className="h-7 px-3 rounded-full bg-[#FBE3E0] text-[#C0392B] text-[12px] font-semibold inline-flex items-center gap-1 active:brightness-95">
              <Undo2 className="h-3.5 w-3.5" /> Anular
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
