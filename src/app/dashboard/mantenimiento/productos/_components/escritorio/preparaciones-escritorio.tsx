'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2, Utensils, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { q } from '@/components/movil/filas';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import type { Ingrediente } from '@/lib/tipos';
import type { H } from './productos-escritorio';
import { CAMPO, ETIQUETA } from './modal-producto-escritorio';

const VACIA = { nombre: '', precio: '', ingredientes: [] as Ingrediente[] };

/** Variantes del producto (p. ej. «Con clamato»): su precio y qué otros productos descuenta al venderse. */
export function PreparacionesEscritorio({ h }: { h: H }) {
  const f = h.form;
  const [prep, setPrep] = useState(VACIA);
  const [idx, setIdx] = useState<number | null>(null);
  const [abierta, setAbierta] = useState(false);
  const [ing, setIng] = useState('');
  const [cant, setCant] = useState('1');

  const limpiar = () => { setPrep(VACIA); setIdx(null); setIng(''); setCant('1'); setAbierta(false); };
  const agregarIng = () => {
    const p = h.productosConDocId.find((x) => x.docId === ing);
    if (!p || !(Number(cant) > 0)) return;
    setPrep((x) => ({ ...x, ingredientes: [...x.ingredientes, { productoId: p.docId, nombreProducto: p.nombre, cantidad: Number(cant) }] }));
    setIng(''); setCant('1');
  };
  const lista = prep.nombre.trim() && Number(prep.precio) > 0;
  const guardar = () => {
    if (!lista) return;
    const item = { nombre: prep.nombre.trim(), precioVenta: Number(prep.precio), ingredientes: prep.ingredientes };
    f.setPreparaciones(idx === null ? [...f.preparaciones, item] : f.preparaciones.map((x, i) => (i === idx ? item : x)));
    limpiar();
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className={cn(ETIQUETA, 'mb-0 flex items-center gap-1.5')}><Utensils className="h-3.5 w-3.5 text-amber-400" />Preparaciones</span>
        {!abierta && <button type="button" onClick={() => setAbierta(true)} className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-sky-400 hover:bg-[#252526]"><Plus className="h-4 w-4" />Agregar</button>}
      </div>

      {!f.preparaciones.length && !abierta && <Nota tono="info" className="pl-1 pt-1 text-[13px]">Sin variantes: se vende tal cual.</Nota>}
      {f.preparaciones.map((x, i) => (
        <div key={i} className={cn('flex items-center gap-2 rounded-xl py-1.5 pl-1', idx === i && 'opacity-50')}>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[14px] font-semibold text-slate-100">{x.nombre} <span className="font-bold tabular-nums text-sky-400">{q(x.precioVenta)}</span></span>
            <span className="block truncate text-[12px] text-slate-400">{x.ingredientes?.length ? `Descuenta ${x.ingredientes.map((n) => `${n.cantidad} × ${n.nombreProducto}`).join(', ')}` : 'No descuenta otros productos'}</span>
          </span>
          <button type="button" aria-label={`Editar ${x.nombre}`} onClick={() => { setIdx(i); setAbierta(true); setPrep({ nombre: x.nombre, precio: String(x.precioVenta), ingredientes: x.ingredientes || [] }); }}
            className="grid h-8 w-8 place-items-center rounded-full text-slate-300 hover:bg-[#252526]"><Pencil className="h-3.5 w-3.5" /></button>
          <button type="button" aria-label={`Quitar ${x.nombre}`} onClick={() => { f.setPreparaciones(f.preparaciones.filter((_, j) => j !== i)); if (idx === i) limpiar(); }}
            className="grid h-8 w-8 place-items-center rounded-full text-rose-300 hover:bg-[#252526]"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      ))}

      {abierta && (
        <div className="mt-2 space-y-3 rounded-2xl bg-[#252526] p-4">
          <p className="text-[13px] font-semibold text-slate-300">{idx === null ? 'Nueva preparación' : 'Editando preparación'}</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className={ETIQUETA}>Nombre</span>
              <input value={prep.nombre} onChange={(e) => setPrep((x) => ({ ...x, nombre: e.target.value }))} placeholder="Ej.: Con clamato" className={cn(CAMPO, 'bg-[#1e1e1e]')} />
            </label>
            <MontoCentrado compacto etiqueta="Precio de venta" valor={prep.precio} onCambio={(v) => setPrep((x) => ({ ...x, precio: v }))} />
          </div>
          <div>
            <span className={ETIQUETA}>Productos que descuenta (opcional)</span>
            <div className="flex gap-2">
              <Select value={ing} onValueChange={setIng}>
                <SelectTrigger className="h-10 flex-1 rounded-full border-[#2e2e2e] bg-[#1e1e1e] px-4 text-[14px] text-slate-100 hover:bg-[#313131]"><SelectValue placeholder="Elegir producto" /></SelectTrigger>
                <SelectContent className="max-h-72 border-[#2e2e2e] bg-[#1e1e1e] text-slate-100">{h.productosConDocId.map((p) => <SelectItem key={p.docId} value={p.docId}>{p.nombre}</SelectItem>)}</SelectContent>
              </Select>
              <input inputMode="decimal" value={cant} onChange={(e) => setCant(e.target.value.replace(/[^\d.]/g, ''))} aria-label="Cantidad" onFocus={(e) => e.currentTarget.select()}
                className="h-10 w-16 rounded-full border border-[#2e2e2e] bg-[#1e1e1e] text-center text-[14px] font-semibold tabular-nums text-slate-100 focus:border-sky-500 focus:outline-none" />
              <button type="button" onClick={agregarIng} disabled={!ing} aria-label="Agregar producto" style={BLANCO} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
            {prep.ingredientes.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {prep.ingredientes.map((n, i) => (
                  <span key={i} className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1e1e1e] pl-3 pr-1 text-[12.5px] text-slate-200">
                    {n.cantidad} × {n.nombreProducto}
                    <button type="button" aria-label={`Quitar ${n.nombreProducto}`} onClick={() => setPrep((x) => ({ ...x, ingredientes: x.ingredientes.filter((_, j) => j !== i) }))}
                      className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-[#313131] hover:text-rose-300"><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={limpiar} className="h-9 rounded-full px-4 text-[13px] font-semibold text-slate-300 hover:bg-[#313131]">Cancelar</button>
            <button type="button" onClick={guardar} disabled={!lista} style={BLANCO} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sky-600 px-4 text-[13px] font-semibold hover:bg-sky-500 disabled:opacity-40">
              {idx === null ? <><Plus className="h-4 w-4" />Agregar preparación</> : 'Guardar preparación'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
