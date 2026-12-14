'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, MapPin, Minus, Plus } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { useIsMobile } from '@/hooks/use-mobile';
import type { useInventario } from '../_hooks/use-inventario';

type I = ReturnType<typeof useInventario>;
type P = I['productosAjuste'][number];
const TODAS = '*';
const nombreUbic = (u: string) => (u === TODAS ? 'Todas' : u ? u.charAt(0).toUpperCase() + u.slice(1) : 'Sin ubicación');

/**
 * Revisión física en el teléfono (opción A), dentro de una hoja: se elige una ubicación, se cuenta un producto a la vez
 * con − / + (o escribiendo) y al terminar se vuelve a las ubicaciones para seguir con otra. Al final, un resumen con la
 * nota y se guarda todo junto: solo los productos de las ubicaciones abiertas. Abierta mientras `inv.isRevisionMode`.
 */
export function HojaRevision({ inv }: { inv: I }) {
  const telefono = useIsMobile(); // en el escritorio la revisión sigue siendo la de siempre
  const [ubic, setUbic] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [fin, setFin] = useState(false);
  const [salir, setSalir] = useState(false);
  const [visitadas, setVisitadas] = useState<Set<string>>(new Set());
  // Cada vez que se abre, empieza por elegir la ubicación.
  useEffect(() => { if (inv.isRevisionMode) { setUbic(null); setIdx(0); setFin(false); setSalir(false); setVisitadas(new Set()); } }, [inv.isRevisionMode]);

  const grupos = useMemo(() => {
    const m = new Map<string, number>();
    inv.productosAjuste.forEach((p) => { const u = p.ubicacion?.trim() || ''; m.set(u, (m.get(u) || 0) + 1); });
    const orden = [...m].sort(([a], [b]) => (!a ? 1 : !b ? -1 : a.localeCompare(b)));
    return [[TODAS, inv.productosAjuste.length] as [string, number], ...orden];
  }, [inv.productosAjuste]);
  const deUbic = (u: string) => inv.productosAjuste
    .filter((p) => u === TODAS || (p.ubicacion?.trim() || '') === u)
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
  const lista = useMemo(() => (ubic === null ? [] : deUbic(ubic)), [inv.productosAjuste, ubic]); // eslint-disable-line react-hooks/exhaustive-deps

  const ubicDe = (x: P) => x.ubicacion?.trim() || '';
  const contado = (x: P) => x.existenciaFisica !== '';
  const revisados = useMemo(() => inv.productosAjuste.filter((x) => visitadas.has(TODAS) || visitadas.has(ubicDe(x))), [inv.productosAjuste, visitadas]);
  const contados = revisados.filter(contado);
  const cambios = contados.filter((x) => x.diferencia !== 0);
  const cerrar = () => { setSalir(false); inv.salirModoRevision(); };
  const pedirCerrar = () => (contados.length ? setSalir(true) : cerrar());
  const abrir = (u: string) => { setUbic(u); setIdx(Math.max(0, deUbic(u).findIndex((x) => !contado(x)))); setVisitadas((v) => new Set(v).add(u)); };

  const p = lista[idx];
  const sistema = p?.existencia ?? 0;
  const valor = p ? (p.existenciaFisica === '' ? sistema : p.existenciaFisica) : 0;
  const poner = (n: number) => p && inv.handleExistenciaFisicaChange(p.id, String(Math.max(0, n)));
  const avanzar = (contar: boolean) => {
    if (contar && p && p.existenciaFisica === '') poner(sistema);
    if (idx + 1 < lista.length) setIdx(idx + 1); else setUbic(null);
  };
  const d = valor - sistema;
  const n = cambios.length;

  const pie = fin ? (
    <BotonAncho texto={inv.procesando ? 'Guardando…' : n ? `Guardar y ajustar ${n} ${n === 1 ? 'producto' : 'productos'}` : 'Guardar revisión'}
      onClick={() => inv.manejarGuardarAjuste(revisados.map((x) => x.id))} deshabilitado={inv.procesando} />
  ) : ubic === null ? (contados.length > 0 ? <BotonAncho texto="Terminar y ver resumen" onClick={() => setFin(true)} /> : undefined) : (
    <>
      <div className="flex justify-between pb-3 text-[15px] font-medium text-[#5A6B85]">
        <button type="button" onClick={() => (idx ? setIdx(idx - 1) : setUbic(null))} className="flex items-center active:opacity-60"><ChevronLeft className="h-5 w-5" />{idx ? 'Anterior' : 'Ubicaciones'}</button>
        <button type="button" onClick={() => avanzar(false)} className="active:opacity-60">Saltar</button>
      </div>
      <BotonAncho texto={idx + 1 < lista.length ? 'Siguiente' : 'Terminar ubicación'} onClick={() => avanzar(true)} />
    </>
  );

  return (
    <HojaMovil open={inv.isRevisionMode && !!telefono} onOpenChange={(o) => !o && pedirCerrar()} pie={pie} bloqueada={inv.procesando}
      titulo={fin ? 'Resumen' : ubic === null ? 'Revisión' : `Revisión · ${nombreUbic(ubic)}`}
      sub={fin ? `${contados.length} de ${revisados.length} contados` : ubic === null ? (contados.length ? 'Siga con otra ubicación o termine la revisión' : '¿Qué ubicación va a revisar?') : undefined}
      capa={salir && (
        <div className="absolute inset-0 z-10 rounded-t-[inherit] bg-white/95 flex flex-col items-center justify-center text-center px-8 gap-3">
          <p className="text-[18px] font-bold">¿Salir sin guardar?</p>
          <p className="text-[14.5px] text-[#5A6B85]">Se pierde el conteo de {contados.length} {contados.length === 1 ? 'producto' : 'productos'}.</p>
          <BotonAncho texto="Seguir contando" onClick={() => setSalir(false)} />
          <button type="button" onClick={cerrar} className="h-11 text-[15px] font-semibold text-[#C0392B]">Salir sin guardar</button>
        </div>
      )}>
      {fin ? (
        <Resumen inv={inv} lista={revisados} cambios={cambios} sinContar={revisados.length - contados.length} onVolver={() => setFin(false)} />
      ) : ubic === null ? (
        <div className="divide-y divide-[#EEF1F6] -mt-2">
          {grupos.map(([u, c]) => {
            const hechos = inv.productosAjuste.filter((x) => (u === TODAS || ubicDe(x) === u) && contado(x)).length;
            const listo = hechos === c;
            return (
              <button key={u} type="button" onClick={() => abrir(u)} className="w-full flex items-center gap-3 py-3.5 text-left active:bg-[#F6F8FB]">
                <span className={cn('h-10 w-10 shrink-0 rounded-full grid place-items-center', listo ? 'bg-[#E4F4EA] text-[#1F8A4C]' : 'bg-[#E1F3F2] text-[#0B7C77]')}>
                  {listo ? <Check className="h-[18px] w-[18px]" strokeWidth={2.6} /> : <MapPin className="h-[18px] w-[18px]" />}
                </span>
                <span className="flex-1 text-[16px] font-semibold">{nombreUbic(u)}</span>
                <span className={cn('text-[14px]', listo ? 'text-[#1F8A4C] font-semibold' : hechos ? 'text-[#B26A00]' : 'text-[#8A97AB]')}>
                  {listo ? 'Contada' : hechos ? `${hechos} de ${c} contados` : `${c} ${c === 1 ? 'producto' : 'productos'}`}
                </span>
                <ChevronRight className="h-5 w-5 text-[#B7C1D1]" />
              </button>
            );
          })}
        </div>
      ) : p && (
        <div className="flex-1 flex flex-col">
          <div className="flex items-center gap-3 text-[13px] text-[#5A6B85]">
            <div className="flex-1 h-1.5 rounded-full bg-[#EDF0F4] overflow-hidden"><div className="h-full rounded-full bg-[#0B7C77] transition-all" style={{ width: `${((idx + 1) / lista.length) * 100}%` }} /></div>
            {idx + 1} de {lista.length}
          </div>
          <div className="flex flex-col items-center text-center py-4">
            <p className="text-[13.5px] text-[#8A97AB]">{nombreUbic(p.ubicacion?.trim() || '')}</p>
            <p className="mt-0.5 text-[24px] font-extrabold leading-tight">{p.nombre}</p>
            <p className="mt-1 text-[14px] text-[#5A6B85]">El sistema dice {sistema}</p>
            <div className="mt-6 flex items-center gap-4">
              <button type="button" aria-label="Uno menos" onClick={() => poner(valor - 1)} className="h-14 w-14 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]"><Minus className="h-6 w-6" /></button>
              <input key={p.id} type="number" inputMode="numeric" min={0} enterKeyHint="next" aria-label={`Contado de ${p.nombre}`}
                value={p.existenciaFisica} placeholder={String(sistema)}
                onChange={(e) => inv.handleExistenciaFisicaChange(p.id, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); avanzar(true); } }}
                onFocus={(e) => e.currentTarget.select()}
                className="w-28 bg-transparent text-center text-[56px] font-extrabold tabular-nums outline-none placeholder:text-[#14284B] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
              <button type="button" aria-label="Uno más" onClick={() => poner(valor + 1)} className="h-14 w-14 rounded-full bg-[#F1F4F8] grid place-items-center active:bg-[#E3E8F0]"><Plus className="h-6 w-6" /></button>
            </div>
            <span className={cn('mt-4 px-3 py-1 rounded-full text-[13.5px] font-semibold', d === 0 ? 'bg-[#E4F4EA] text-[#1F8A4C]' : d < 0 ? 'bg-[#FBE3E0] text-[#C0392B]' : 'bg-[#FDF0D8] text-[#B26A00]')}>
              {d === 0 ? 'Cuadra' : d < 0 ? `Faltan ${-d}` : `Sobran ${d}`}
            </span>
          </div>
        </div>
      )}
    </HojaMovil>
  );
}

function Resumen({ inv, lista, cambios, sinContar, onVolver }: { inv: I; lista: P[]; cambios: P[]; sinContar: number; onVolver: () => void }) {
  const falto = cambios.reduce((s, x) => s + Math.min(0, x.diferencia), 0);
  const sobro = cambios.reduce((s, x) => s + Math.max(0, x.diferencia), 0);
  const cajas: [number | string, string, string][] = [[falto ? `−${-falto}` : 0, 'faltaron', 'text-[#C0392B]'], [sobro ? `+${sobro}` : 0, 'sobraron', 'text-[#1F8A4C]'], [lista.length - cambios.length - sinContar, 'cuadraron', '']];
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {cajas.map(([v, t, c]) => (
          <div key={t} className="rounded-2xl bg-[#F4F7FB] px-3 py-2.5">
            <b className={cn('block text-[22px] font-extrabold tabular-nums', v !== 0 && c)}>{v}</b>
            <span className="text-[12.5px] text-[#5A6B85]">{t}</span>
          </div>
        ))}
      </div>
      {cambios.length > 0 && (
        <div className="divide-y divide-[#EEF1F6]">
          {cambios.map((x) => (
            <div key={x.id} className="flex items-center gap-2 py-2.5 text-[15px]">
              <span className="flex-1 min-w-0 truncate font-medium">{x.nombre}</span>
              <span className="text-[13px] text-[#8A97AB] tabular-nums">{x.existencia ?? 0} → {x.existenciaFisica}</span>
              <b className={cn('w-10 text-right tabular-nums', x.diferencia < 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]')}>{x.diferencia > 0 ? '+' : '−'}{Math.abs(x.diferencia)}</b>
            </div>
          ))}
        </div>
      )}
      {sinContar > 0 && <p className="text-[14px] text-[#5A6B85]">{sinContar} {sinContar === 1 ? 'producto saltado conserva' : 'productos saltados conservan'} su existencia.</p>}
      <textarea value={inv.observaciones} onChange={(e) => inv.setObservaciones(e.target.value)} rows={3} placeholder="Nota de la revisión (opcional)"
        className="w-full shrink-0 rounded-2xl bg-[#F1F4F8] px-4 py-3 text-[16px] outline-none resize-none placeholder:text-[#8A97AB] focus:ring-2 focus:ring-[#0B7C77]" />
      <button type="button" onClick={onVolver} className="self-start text-[14px] font-semibold text-[#0B7C77]">‹ Volver a las ubicaciones</button>
    </>
  );
}

function BotonAncho({ texto, onClick, deshabilitado }: { texto: string; onClick: () => void; deshabilitado?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={deshabilitado}
      className="w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[16px] font-bold active:scale-[0.98] transition disabled:opacity-45">
      {texto}
    </button>
  );
}
