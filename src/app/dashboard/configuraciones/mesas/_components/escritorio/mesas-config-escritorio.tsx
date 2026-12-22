'use client';

import { useState } from 'react';
import { AlertTriangle, Gamepad2, LayoutGrid, Loader2, Plus, Search, Tag, Trash2, Unplug, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { q } from '@/components/movil/filas';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useConfigMesas } from '@/app/dashboard/configuraciones/mesas/_hooks/use-config-mesas';
import type { MesaConDocId, TarifaConDocId } from '@/app/dashboard/configuraciones/mesas/_types/mesas-config-types';
import { DetalleEstacion, DetalleTarifa } from './detalle-mesas';
import { ModalEstacion } from './modal-estacion';
import { ModalTarifa } from './modal-tarifa';

export type HM = ReturnType<typeof useConfigMesas>;
export const nombreEstacion = (m: { tipoDeMesa: string; numeroMesa: number }) => `${m.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} ${m.numeroMesa}`;
export const IconoTipo = ({ tipo, className }: { tipo: string; className?: string }) => tipo === 'Consola' ? <Gamepad2 className={cn('text-violet-400', className)} /> : <LayoutGrid className={cn('text-emerald-400', className)} />;
export const ESTADOS: Record<string, [string, string]> = { disponible: ['Disponible', 'text-emerald-400'], ocupado: ['Ocupada', 'text-sky-400'], mantenimiento: ['En mantenimiento', 'text-amber-400'] };
/** Precio en una frase: «Q30.00 la hora» o «Q25.00 por 60 min». */
export const resumenPrecio = (t: TarifaConDocId) => t.tipoDeCalculo === 'Por minuto' ? `${q((t.costoPorMinuto || 0) * 60)} la hora`
  : t.intervalos?.length ? `${q(t.intervalos[0].precio)} por ${t.intervalos[0].duracionMinutos} min` : 'Sin precios';

/** Estaciones y tarifas a dos tonos: a la izquierda la lista; a la derecha el elegido. */
export function MesasConfigEscritorio({ h }: { h: HM }) {
  const [tab, setTab] = useState<'mesas' | 'tarifas'>('mesas');
  const [busca, setBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [mesaId, setMesaId] = useState<string | null>(null);
  const [tarifaId, setTarifaId] = useState<string | null>(null);
  const t = busca.trim().toLowerCase();
  const mesas = h.mesasConDocId.filter((m) => !t || `${nombreEstacion(m)} ${m.tipoDeMesa}`.toLowerCase().includes(t));
  const tarifas = h.tarifasConDocId.filter((x) => !t || `${x.nombre} ${x.tipoDeMesa}`.toLowerCase().includes(t));
  const mesa = mesas.find((m) => m.docId === mesaId) ?? mesas[0] ?? null;
  const tarifa = tarifas.find((x) => x.docId === tarifaId) ?? tarifas[0] ?? null;
  const usan = (x: TarifaConDocId) => h.mesasConDocId.filter((m) => m.tarifaId === x.docId);
  const tarifaDe = (m: MesaConDocId) => h.tarifasConDocId.find((x) => x.docId === m.tarifaId);
  const enMesas = tab === 'mesas';
  const bm = h.mesaToDelete, bt = h.tarifaToDelete;
  const huerfanas = bt ? usan(bt).length : 0;

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Estaciones" icono={LayoutGrid} descripcion="Mesas de billar, consolas y lo que cobra cada una."
        accesos={<button type="button" onClick={enMesas ? h.abrirNuevaMesa : h.abrirNuevaTarifa} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Plus className="h-4 w-4" />{enMesas ? 'Nueva estación' : 'Nueva tarifa'}</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            {([['mesas', 'Estaciones', LayoutGrid, h.mesasConDocId.length], ['tarifas', 'Tarifas', Tag, h.tarifasConDocId.length]] as const).map(([id, l, I, n]) => {
              const on = tab === id;
              return (
                <button key={id} type="button" onClick={() => setTab(id)} style={on ? BLANCO : undefined}
                  className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold', on ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}>
                  <I className={cn('h-4 w-4', !on && (id === 'mesas' ? 'text-emerald-400' : 'text-amber-400'))} />{l}<span className={cn('tabular-nums', on ? 'text-white/80' : 'text-slate-500')}>{n}</span>
                </button>
              );
            })}
            <button type="button" onClick={() => { if (buscando) setBusca(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar" title="Buscar" style={buscando ? BLANCO : undefined}
              className={cn('ml-auto grid h-9 w-9 place-items-center rounded-full', buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}><Search className="h-4 w-4" /></button>
          </div>
          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={enMesas ? 'Número o tipo de estación' : 'Nombre o tipo de tarifa'} aria-label="Buscar"
                onKeyDown={(e) => { if (e.key === 'Escape') { setBusca(''); setBuscando(false); } }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
          )}

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.isGlobalLoading ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : enMesas ? (!mesas.length ? <Vacio t={busca ? 'Ninguna estación coincide' : 'Aún no hay estaciones'} d={busca ? `No hay estaciones con «${busca}».` : 'Agrega la primera mesa o consola con Nueva estación.'} /> : mesas.map((m) => {
                const [est, color] = ESTADOS[m.estado] ?? ESTADOS.disponible;
                const tr = tarifaDe(m);
                return (
                  <button key={m.docId} type="button" onClick={() => setMesaId(m.docId)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', mesa?.docId === m.docId ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <IconoTipo tipo={m.tipoDeMesa} className="h-5 w-5 shrink-0" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{nombreEstacion(m)}</span>
                      <span className={cn('mt-0.5 block truncate text-[12.5px]', tr ? 'text-slate-400' : 'text-amber-400')}>{tr ? tr.nombre : 'Sin tarifa'}</span>
                    </span>
                    <span className={cn('shrink-0 text-[12.5px] font-semibold', color)}>{est}</span>
                  </button>
                );
              }))
              : (!tarifas.length ? <Vacio t={busca ? 'Ninguna tarifa coincide' : 'Aún no hay tarifas'} d={busca ? `No hay tarifas con «${busca}».` : 'Crea la primera con Nueva tarifa para poder asignarla.'} /> : tarifas.map((x) => (
                <button key={x.docId} type="button" onClick={() => setTarifaId(x.docId)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', tarifa?.docId === x.docId ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                  <Tag className="h-5 w-5 shrink-0 text-amber-400" />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[14.5px] font-bold text-slate-50">{x.nombre}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">{x.tipoDeMesa} · {usan(x).length} {usan(x).length === 1 ? 'estación' : 'estaciones'}</span>
                  </span>
                  <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-slate-300">{resumenPrecio(x)}</span>
                </button>
              )))}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {enMesas ? (mesa ? <DetalleEstacion m={mesa} tarifa={tarifaDe(mesa)} onEditar={() => h.abrirEditarMesa(mesa)} onEliminar={() => h.setMesaToDelete(mesa)} />
              : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<LayoutGrid className="h-9 w-9" />} tono="emerald" titulo="Elige una estación" texto="Selecciona una de la lista o agrega una nueva." /></div>)
            : (tarifa ? <DetalleTarifa t={tarifa} usan={usan(tarifa)} onEditar={() => h.abrirEditarTarifa(tarifa)} onEliminar={() => h.setTarifaToDelete(tarifa)} />
              : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<Tag className="h-9 w-9" />} tono="amber" titulo="Elige una tarifa" texto="Selecciona una de la lista o crea una nueva." /></div>)}
        </section>
      </div>

      <ModalEstacion h={h} />
      <ModalTarifa h={h} />

      <Molde open={!!bm} onCerrar={() => h.setMesaToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDeleteMesa} tono="rose"
        titulo="Eliminar" descripcion={bm?.tipoDeMesa ?? ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar estación" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={bm && <Cifra etiqueta="Estación" valor={`#${bm.numeroMesa}`} color="text-rose-400" pie={<span className="font-semibold text-slate-300">{nombreEstacion(bm)}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{bm && nombreEstacion(bm)}</strong>:</span></p>
          <ul>
            <Efecto I={LayoutGrid} color="text-rose-400" t="Desaparece de la sala" d="Ya no se podrá abrir tiempo en ella." />
            <Efecto I={Wallet} color="text-sky-400" t="Sus cobros se conservan" d="Las sesiones que ya cobró siguen en el historial." />
          </ul>
          {bm?.estado === 'ocupado' && <p className="flex items-start gap-2 text-[13px] text-amber-300"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0" />Está ocupada ahora: cobra su tiempo antes de eliminarla.</p>}
        </>} />

      <Molde open={!!bt} onCerrar={() => h.setTarifaToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDeleteTarifa} tono="rose"
        titulo="Eliminar" descripcion={bt?.tipoDeMesa ?? ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar tarifa" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={bt && <Cifra etiqueta="Estaciones que la usan" valor={`${huerfanas}`} color={huerfanas ? 'text-rose-400' : 'text-slate-300'} pie={<span className="block truncate font-semibold text-slate-300">{bt.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{bt?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={Tag} color="text-rose-400" t="Ya no podrás asignarla" d="Desaparece de la lista de tarifas." />
            <Efecto I={Unplug} color="text-amber-400" t={huerfanas ? `${huerfanas} ${huerfanas === 1 ? 'estación queda' : 'estaciones quedan'} sin tarifa` : 'Ninguna estación la usa'} d={huerfanas ? 'Asígnales otra tarifa para que sigan cobrando bien.' : 'No afecta a la sala.'} />
          </ul>
        </>} />
    </div>
  );
}

const Vacio = ({ t, d }: { t: string; d: string }) => (
  <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
    <LayoutGrid className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
    <p className="text-[15px] font-semibold text-slate-200">{t}</p>
    <p className="max-w-[260px] text-[13px] text-slate-400">{d}</p>
  </div>
);
