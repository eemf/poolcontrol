'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { DollarSign, LayoutGrid, Plus } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FormularioEstacion, FormularioTarifa } from './formularios-mesas-movil';
import type { useConfigMesas } from '../_hooks/use-config-mesas';
import type { Mesa, Tarifa } from '../_types/mesas-config-types';

type H = ReturnType<typeof useConfigMesas>;
export const TIPO_TEXTO: Record<Mesa['tipoDeMesa'], string> = { 'Billar Pool': 'Pool', Carambola: 'Carambola', Consola: 'Videojuegos' };
const ESTADO: Record<string, [string, string]> = { disponible: ['Libre', 'text-[#0B7C77]'], ocupado: ['Ocupada', 'text-[#B26A00]'], mantenimiento: ['Mantenimiento', 'text-[#C0392B]'] };
export const nombreEstacion = (m: Pick<Mesa, 'tipoDeMesa' | 'numeroMesa'>) => `${m.tipoDeMesa === 'Consola' ? 'Consola' : 'Mesa'} ${m.numeroMesa}`;
export const precioTarifa = (t: Tarifa) => t.tipoDeCalculo === 'Por minuto'
  ? `${q(t.costoPorMinuto || 0)}/min`
  : (t.intervalos?.length ? t.intervalos.map((i) => `${i.duracionMinutos} min ${q(i.precio)}`).join(' · ') : 'Sin intervalos');

/** Mesas en el teléfono: Estaciones/Tarifas, lupa y hojas para crear, editar y eliminar. */
export function MesasConfigMovil({ h }: { h: H }) {
  const [tab, setTab] = useState<'mesas' | 'tarifas'>('mesas');
  const [buscando, setBuscando] = useState(false);
  const [busca, setBusca] = useState('');
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const t = busca.trim().toLowerCase();
  const tarifaDe = useMemo(() => new Map(h.tarifasConDocId.map((x) => [x.docId, x.nombre])), [h.tarifasConDocId]);
  const mesas = h.mesasConDocId.filter((m) => !t || `${nombreEstacion(m)} ${TIPO_TEXTO[m.tipoDeMesa]} ${tarifaDe.get(m.tarifaId) || ''}`.toLowerCase().includes(t));
  const tarifas = h.tarifasConDocId.filter((x) => !t || `${x.nombre} ${TIPO_TEXTO[x.tipoDeMesa]}`.toLowerCase().includes(t));
  const enMesas = tab === 'mesas';
  const n = enMesas ? mesas.length : tarifas.length;

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={busca} onCambio={setBusca} placeholder={enMesas ? 'Número, tipo o tarifa…' : 'Nombre o tipo…'} onCerrar={() => { setBuscando(false); setBusca(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Mesas</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={enMesas ? h.abrirNuevaMesa : h.abrirNuevaTarifa}
            className="h-9 pl-3 pr-3.5 shrink-0 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nueva</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
        {([['mesas', 'Estaciones', h.mesasConDocId.length], ['tarifas', 'Tarifas', h.tarifasConDocId.length]] as const).map(([v, txt, c]) => (
          <button key={v} type="button" onClick={() => setTab(v)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1 text-[14px] font-semibold', tab === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {txt}<span className="text-[12.5px] font-semibold text-[#8A97AB] tabular-nums">{c}</span>
          </button>
        ))}
      </div>

      {!h.isGlobalLoading && n > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{n} {enMesas ? (n === 1 ? 'estación' : 'estaciones') : (n === 1 ? 'tarifa' : 'tarifas')}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.isGlobalLoading ? <EsqueletoLista className="mt-1" />
          : n === 0 ? <Vacio icono={enMesas ? LayoutGrid : DollarSign} titulo={t ? 'Sin resultados' : enMesas ? 'Sin estaciones' : 'Sin tarifas'} texto={t ? `Nada con «${busca}».` : 'Toca Nueva para agregar.'} />
          : enMesas ? mesas.map((m) => {
            const [est, color] = ESTADO[m.estado] || [m.estado, 'text-[#8A97AB]'];
            return (
              <button key={m.docId} type="button" onClick={() => h.abrirEditarMesa(m)} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15.5px] font-semibold truncate">{nombreEstacion(m)}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{TIPO_TEXTO[m.tipoDeMesa]} · {tarifaDe.get(m.tarifaId) || <span className="text-[#B26A00]">Sin tarifa</span>}</span>
                </span>
                <span className={cn('text-[13px] font-semibold shrink-0', color)}>{est}</span>
              </button>
            );
          })
          : tarifas.map((x) => (
            <button key={x.docId} type="button" onClick={() => h.abrirEditarTarifa(x)} className="w-full py-2.5 text-left leading-tight active:bg-[#F6F8FB]">
              <span className="flex items-baseline gap-3">
                <span className="flex-1 min-w-0 text-[15.5px] font-semibold truncate">{x.nombre}</span>
                <span className="text-[12.5px] text-[#8A97AB] shrink-0">{TIPO_TEXTO[x.tipoDeMesa]}</span>
              </span>
              <span className="block text-[13px] font-semibold text-[#0B7C77] mt-0.5 truncate">{precioTarifa(x)}</span>
            </button>
          ))}
      </div>

      <FormularioEstacion h={h} />
      <FormularioTarifa h={h} />

      <HojaMovil open={!!h.mesaToDelete} onOpenChange={(o) => !o && h.setMesaToDelete(null)} titulo={`¿Eliminar ${h.mesaToDelete ? nombreEstacion(h.mesaToDelete) : ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDeleteMesa, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Ya no aparecerá en Mesas. Esto no se puede deshacer.</p>
      </HojaMovil>
      <HojaMovil open={!!h.tarifaToDelete} onOpenChange={(o) => !o && h.setTarifaToDelete(null)} titulo={`¿Eliminar ${h.tarifaToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDeleteTarifa, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Las estaciones que la usan quedarán sin tarifa. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}
