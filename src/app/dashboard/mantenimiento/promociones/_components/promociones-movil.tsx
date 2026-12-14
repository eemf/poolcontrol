'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { BadgePercent, Plus, SlidersHorizontal } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonIcono, BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { TipoPromocion } from '@/lib/tipos';
import type { usePromociones, PromocionConDocId } from '../_hooks/use-promociones';

type H = ReturnType<typeof usePromociones>;
const TIPOS: { valor: 'todos' | TipoPromocion; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' }, { valor: 'nxm', texto: 'Lleva y paga' }, { valor: 'precio_especial', texto: 'Precio especial' },
  { valor: 'combo', texto: 'Combo' }, { valor: 'porcentaje', texto: 'Porcentaje' },
];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** La regla en palabras: «Lleva 2, paga 1», «Q10.00 c/u», «3 por Q20.00», «15 % menos». */
export function regla(p: PromocionConDocId) {
  switch (p.tipo) {
    case 'nxm': return `Lleva ${p.cantidadLleva || 2}, paga ${p.cantidadPaga || 1}`;
    case 'precio_especial': return `${q(p.precioPromocion || 0)} c/u`;
    case 'combo': return `${p.cantidadRequerida || 2} por ${q(p.precioPaquete || 0)}`;
    case 'porcentaje': return `${Number(p.porcentajeDescuento || 0)} % menos`;
    default: return 'Promoción';
  }
}

/** Promociones en el teléfono: Todas/Activas/Pausadas, lupa y filtro por tipo; se activa o pausa desde la lista. */
export function PromocionesMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [filtros, setFiltros] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  const lista = h.promocionesFiltradas;
  useEffect(() => setCuantos(PASO), [lista]);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Promoción o producto…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Promociones</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <BotonIcono icono={SlidersHorizontal} etiqueta="Filtros" onClick={() => setFiltros(true)} punto={h.filtroTipo !== 'todos'} />
          <button type="button" onClick={h.abrirNuevaPromocion}
            className="h-9 pl-3 pr-3.5 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nueva</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 p-1 rounded-full bg-[#F1F4F8]">
        {([['todas', 'Todas', h.conteos.todas], ['activas', 'Activas', h.conteos.activas], ['inactivas', 'Pausadas', h.conteos.inactivas]] as const).map(([v, t, n]) => (
          <button key={v} type="button" onClick={() => h.setFiltroEstado(v)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1 text-[14px] font-semibold', h.filtroEstado === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {t}<span className="text-[12.5px] font-semibold text-[#8A97AB] tabular-nums">{n}</span>
          </button>
        ))}
      </div>

      {!h.cargando && lista.length > 0 && (
        <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'promoción' : 'promociones'}{h.filtroTipo !== 'todos' && ` · ${TIPOS.find((t) => t.valor === h.filtroTipo)?.texto}`}</p>
      )}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={BadgePercent} titulo={h.searchTerm ? 'Sin resultados' : 'Sin promociones'} texto={h.searchTerm ? `Ninguna con «${h.searchTerm}».` : 'Toca Nueva para crear una.'} />
          : lista.slice(0, cuantos).map((p) => <Fila key={p.docId} p={p} h={h} />)}
      </div>
      {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <HojaMovil open={filtros} onOpenChange={setFiltros} titulo="Tipo de promoción"
        accion={h.filtroTipo !== 'todos' ? { texto: 'Quitar filtro', onClick: () => { h.setFiltroTipo('todos'); setFiltros(false); } } : undefined}>
        <Seccion titulo="Mostrar">
          <Opciones columnas={2} opciones={TIPOS} valor={h.filtroTipo} onChange={(v) => { h.setFiltroTipo(v); setFiltros(false); }} />
        </Seccion>
      </HojaMovil>
    </div>
  );
}

function Fila({ p, h }: { p: PromocionConDocId; h: H }) {
  const nombres = (p.productosIds || []).map((id) => h.mapaProductos.get(id)?.nombre).filter(Boolean) as string[];
  const v = p.vigencia;
  const horario = v && (v.diasSemana?.length || v.horaInicio)
    ? [v.diasSemana?.length && v.diasSemana.length < 7 ? v.diasSemana.map((d) => DIAS[d]).join(', ') : '', v.horaInicio && v.horaFin ? `${v.horaInicio} a ${v.horaFin}` : ''].filter(Boolean).join(' · ')
    : '';
  return (
    <div className="py-2.5 flex items-center gap-3">
      <button type="button" onClick={() => h.abrirEditarPromocion(p)} className="flex-1 min-w-0 text-left leading-tight active:opacity-70">
        <span className={cn('block text-[15.5px] font-semibold truncate', !p.activa && 'text-[#8A97AB]')}>{p.nombre}</span>
        <span className="block text-[13px] font-semibold text-[#0B7C77] mt-0.5">{regla(p)}</span>
        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">
          {nombres.length ? nombres.join(', ') : 'Sin productos'}{horario && ` · ${horario}`}
        </span>
      </button>
      <button type="button" role="switch" aria-checked={p.activa} aria-label={p.activa ? `Pausar ${p.nombre}` : `Activar ${p.nombre}`} onClick={() => h.handleToggleActiva(p)}
        className={cn('relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200', p.activa ? 'bg-[#0B7C77]' : 'bg-[#C9D3E1]')}>
        <span className={cn('absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(20,40,75,0.25)] transition-transform duration-200', p.activa && 'translate-x-5')} />
      </button>
    </div>
  );
}
