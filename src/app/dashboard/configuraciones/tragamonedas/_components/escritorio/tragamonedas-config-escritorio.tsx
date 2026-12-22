'use client';

import { useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, Dices, History, Loader2, Pencil, Plus, Search, Trash2, Wrench, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useConfigTragamonedas, TragamonedasConDocId } from '@/app/dashboard/configuraciones/tragamonedas/_hooks/use-config-tragamonedas';
import { ModalMaquina } from './modal-maquina';

export type HT = ReturnType<typeof useConfigTragamonedas>;
export const ESTADOS = {
  activo: { t: 'Activa', I: CheckCircle2, color: 'text-emerald-400', d: 'Aparece en Tragamonedas y se le registran movimientos.' },
  mantenimiento: { t: 'En mantenimiento', I: Wrench, color: 'text-amber-400', d: 'Se ve en la lista, pero avisa que está en reparación.' },
  inactivo: { t: 'Inactiva', I: Ban, color: 'text-slate-400', d: 'Guardada, pero fuera de uso.' },
} as const;
const FILTROS = [['todas', 'Todas', Dices], ['activo', 'Activas', CheckCircle2], ['mantenimiento', 'Mantenimiento', Wrench], ['inactivo', 'Inactivas', Ban]] as const;

/** Máquinas tragamonedas a dos tonos: a la izquierda la lista por estado; a la derecha la elegida. */
export function TragamonedasConfigEscritorio({ h }: { h: HT }) {
  const [filtro, setFiltro] = useState<string>('todas');
  const [busca, setBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const t = busca.trim().toLowerCase();
  const todas = h.maquinasConDocId;
  const lista = todas.filter((m) => (filtro === 'todas' || m.estado === filtro) && (!t || `${m.nombre} ${m.modelo || ''} #${m.idTragamonedas}`.toLowerCase().includes(t)));
  const m = lista.find((x) => x.docId === elegidaId) ?? lista[0] ?? null;
  const borrar = h.maquinaToDelete;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Tragamonedas" icono={Dices} descripcion="Las máquinas de la sucursal y en qué estado está cada una."
        accesos={<button type="button" onClick={() => h.handleOpenModal()} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Plus className="h-4 w-4" />Nueva máquina</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {FILTROS.map(([id, l, I]) => {
                const on = filtro === id;
                const n = id === 'todas' ? todas.length : todas.filter((x) => x.estado === id).length;
                if (!n && !on && id !== 'todas') return null;
                return (
                  <button key={id} type="button" onClick={() => setFiltro(id)} style={on ? BLANCO : undefined}
                    className={cn('inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                    <I className={cn('h-4 w-4', !on && (id === 'todas' ? 'text-amber-400' : ESTADOS[id].color))} />{l}<span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{n}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => { if (buscando) setBusca(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar máquina" title="Buscar máquina" style={buscando ? BLANCO : undefined}
              className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full', buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}><Search className="h-4 w-4" /></button>
          </div>
          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nombre, modelo o número" aria-label="Buscar máquina"
                onKeyDown={(e) => { if (e.key === 'Escape') { setBusca(''); setBuscando(false); } }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
          )}
          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.error ? <Ilustracion compacto icono={<XCircle className="h-8 w-8" />} tono="rose" titulo="No se pudieron cargar" texto="Revisa tu conexión o tus permisos e inténtalo de nuevo." />
              : h.isLoading ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : !lista.length ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <Dices className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                  <p className="text-[15px] font-semibold text-slate-200">{busca ? 'Ninguna máquina coincide' : todas.length ? 'No hay máquinas en este estado' : 'Aún no hay máquinas'}</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">{busca ? `No hay máquinas con «${busca}».` : todas.length ? 'Prueba con otro filtro.' : 'Agrega la primera con Nueva máquina.'}</p>
                </div>
              ) : lista.map((x) => {
                const e = ESTADOS[x.estado] ?? ESTADOS.activo;
                return (
                  <button key={x.docId} type="button" onClick={() => setElegidaId(x.docId)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', m?.docId === x.docId ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <span className="w-9 shrink-0 text-center text-[13px] font-bold tabular-nums text-slate-500">#{x.idTragamonedas}</span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{x.nombre}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{x.modelo || 'Sin modelo'}</span>
                    </span>
                    <span className={cn('inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold', e.color)}><e.I className="h-3.5 w-3.5" />{e.t}</span>
                  </button>
                );
              })}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {m ? <Detalle m={m} onEditar={() => h.handleOpenModal(m)} onEliminar={() => h.setMaquinaToDelete(m)} />
            : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Dices className="h-9 w-9" />} tono="amber" titulo="Elige una máquina" texto="Selecciona una de la lista o agrega una nueva." /></div>}
        </section>
      </div>

      <ModalMaquina h={h} />

      <Molde open={!!borrar} onCerrar={() => h.setMaquinaToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDeleteMaquina} tono="rose"
        titulo="Eliminar" descripcion={borrar?.modelo || 'Sin modelo'} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar máquina" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Máquina" valor={`#${borrar.idTragamonedas}`} color="text-rose-400" pie={<span className="block truncate font-semibold text-slate-300">{borrar.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{borrar?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={Dices} color="text-rose-400" t="Sale de Tragamonedas" d="Ya no podrás registrarle premios, extracciones ni cuadres." />
            <Efecto I={History} color="text-sky-400" t="Su historial se conserva" d="Los movimientos que ya tiene siguen en el historial." />
          </ul>
          <p className="flex items-start gap-2 text-[12.5px] text-slate-500"><Ban className="mt-[1px] h-4 w-4 shrink-0" />Si solo dejó de usarse, márcala como Inactiva en lugar de eliminarla.</p>
        </>} />
    </div>
  );
}

const Celda = ({ t, v, color }: { t: string; v: string; color?: string }) => (
  <div className="min-w-0 rounded-2xl bg-[#252526] px-4 py-3.5"><p className="text-[12px] text-slate-400">{t}</p><p className={cn('mt-0.5 truncate text-[15px] font-bold text-slate-100', color)}>{v}</p></div>
);

function Detalle({ m, onEditar, onEliminar }: { m: TragamonedasConDocId; onEditar: () => void; onEliminar: () => void }) {
  const e = ESTADOS[m.estado] ?? ESTADOS.activo;
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <Dices className="h-12 w-12 shrink-0 text-amber-400" strokeWidth={1.5} />
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">Máquina #{m.idTragamonedas}</p>
          <h2 className="truncate text-[28px] font-bold leading-tight text-slate-50">{m.nombre}</h2>
        </div>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Celda t="Modelo" v={m.modelo || 'Sin modelo'} color={m.modelo ? undefined : 'text-slate-500'} />
        <Celda t="Estado" v={e.t} color={e.color} />
      </div>
      <Nota tono={m.estado === 'activo' ? 'info' : 'aviso'} className="mt-3 text-[13.5px]">{e.d}</Nota>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={onEditar} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Pencil className="h-4 w-4" />Editar máquina</button>
        <button type="button" onClick={onEliminar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"><Trash2 className="h-4 w-4" />Eliminar</button>
      </div>
    </div>
  );
}
