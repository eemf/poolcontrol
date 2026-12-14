'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowUpDown, Check, ClipboardList, Search, X } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { PaginaHoja } from '@/app/dashboard/ventas/_components/movil/comun';
import { useHistorialAjustes, type AjusteConId } from '../_hooks/use-historial-ajustes';

const PASO = 10;
const fechaDe = (a: AjusteConId) => (a.fecha?.toDate ? a.fecha.toDate() : new Date());
const ajustados = (a: AjusteConId) => (a.detalles || []).filter((d) => d.diferencia !== 0).length;
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Historial de revisiones del inventario en el teléfono (opción A), en una hoja: lista agrupada por mes y el detalle
 * como segunda página de la MISMA hoja. Se monta (y lee Firestore) la primera vez que se abre.
 */
export function HojaHistorialInventario({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [usada, setUsada] = useState(open);
  useEffect(() => { if (open) setUsada(true); }, [open]);
  return usada ? <Historial open={open} onOpenChange={onOpenChange} /> : null;
}

function Historial({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const h = useHistorialAjustes();
  const [abierto, setAbierto] = useState<AjusteConId | null>(null);
  useEffect(() => { // hojas claras también al entrar directo a /historial
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);
  useEffect(() => { h.setItemsPerPage(PASO); }, [h.filtro]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = h.paginatedAjustes;
  const conAjustes = h.ajustesFiltrados.filter((a) => ajustados(a) > 0).length;
  const meses = useMemo(() => {
    const g: [string, AjusteConId[]][] = [];
    lista.forEach((a) => {
      const m = mayus(format(fechaDe(a), 'LLLL yyyy', { locale: es }));
      if (g.at(-1)?.[0] === m) g.at(-1)![1].push(a); else g.push([m, [a]]);
    });
    return g;
  }, [lista]);
  const faltan = h.totalItems - lista.length;
  const sub = h.isLoading || !h.totalItems ? undefined
    : `${h.totalItems} ${h.totalItems === 1 ? 'revisión' : 'revisiones'}${conAjustes ? ` · ${conAjustes} con ajustes` : ''}`;

  return (
    <HojaMovil open={open} onOpenChange={(o) => { if (!o) setAbierto(null); onOpenChange(o); }} titulo="Revisiones" sub={sub}
      pagina={abierto ? {
        alto: 'contenido',
        onAtras: () => setAbierto(null),
        contenido: (
          <PaginaHoja atras="Revisiones" titulo={`Revisión #${abierto.idAjuste}`} onAtras={() => setAbierto(null)}>
            <p className="text-[14px] text-[#5A6B85]">{mayus(format(fechaDe(abierto), "EEEE d 'de' LLLL · h:mm a", { locale: es }))}</p>
            <Detalle a={abierto} />
          </PaginaHoja>
        ),
      } : undefined}>
      <div className="flex-1 flex flex-col">
        <label className="h-11 shrink-0 rounded-full bg-[#F1F4F8] flex items-center gap-2 px-4">
          <Search className="h-[18px] w-[18px] text-[#8A97AB] shrink-0" />
          <input value={h.filtro} onChange={(e) => h.setFiltro(e.target.value)} enterKeyHint="search" placeholder="Buscar número o producto"
            className="flex-1 min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[#8A97AB]" />
          {h.filtro && <button type="button" aria-label="Borrar búsqueda" onClick={() => h.setFiltro('')} className="h-5 w-5 rounded-full bg-[#B7C1D1] text-white grid place-items-center"><X className="h-3 w-3" strokeWidth={3} /></button>}
        </label>

        {h.isLoading ? (
          <EsqueletoLista className="mt-1" />
        ) : lista.length === 0 ? (
          h.filtro
            ? <Vacio icono={Search} titulo="Ninguna revisión coincide" texto="Pruebe con otro número o producto." />
            : <Vacio icono={ClipboardList} titulo="Aún no hay revisiones" texto="Las revisiones físicas que guarde aparecerán aquí." />
        ) : meses.map(([mes, filas]) => (
          <section key={mes} className="mt-4">
            <h2 className="text-[13px] font-semibold text-[#5A6B85]">{mes}</h2>
            <div className="divide-y divide-[#EEF1F6]">
              {filas.map((a) => <Fila key={a.id} a={a} onAbrir={() => setAbierto(a)} />)}
            </div>
          </section>
        ))}
        {(faltan > 0 || (h.hayMasRegistros && !h.filtro)) && !h.isLoading && (
          <button type="button" onClick={() => (faltan > 0 ? h.setItemsPerPage(h.itemsPerPage + PASO) : h.cargarMas())}
            className="mt-3 w-full h-11 shrink-0 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">
            {faltan > 0 ? `Ver ${Math.min(PASO, faltan)} más` : 'Cargar revisiones anteriores'}
          </button>
        )}
      </div>
    </HojaMovil>
  );
}

function Fila({ a, onAbrir }: { a: AjusteConId; onAbrir: () => void }) {
  const n = ajustados(a);
  return (
    <button type="button" onClick={onAbrir} className="w-full flex items-center gap-3 py-3 text-left active:bg-[#F6F8FB]">
      <span className={cn('h-10 w-10 shrink-0 rounded-full grid place-items-center', n ? 'bg-[#FDF0D8] text-[#B26A00]' : 'bg-[#E4F4EA] text-[#1F8A4C]')}>
        {n ? <ArrowUpDown className="h-[18px] w-[18px]" /> : <Check className="h-[18px] w-[18px]" strokeWidth={2.5} />}
      </span>
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[16px] font-semibold">Revisión #{a.idAjuste}</span>
        <span className="block text-[13px] text-[#8A97AB] mt-0.5 truncate">
          {format(fechaDe(a), 'd MMM · h:mm a', { locale: es })} · {(a.detalles || []).length} productos
        </span>
      </span>
      <span className={cn('shrink-0 text-[14px] font-bold', n ? 'text-[#B26A00]' : 'text-[#1F8A4C]')}>
        {n ? `${n} ${n === 1 ? 'ajustado' : 'ajustados'}` : 'Todo cuadró'}
      </span>
    </button>
  );
}

function Detalle({ a }: { a: AjusteConId }) {
  const [verCuadrados, setVerCuadrados] = useState(false);
  const d = a.detalles || [];
  const cambios = d.filter((x) => x.diferencia !== 0);
  const cuadraron = d.filter((x) => x.diferencia === 0);
  const falto = cambios.reduce((s, x) => s + Math.min(0, x.diferencia), 0);
  const sobro = cambios.reduce((s, x) => s + Math.max(0, x.diferencia), 0);
  const sistema = (x: (typeof d)[number]) => x.existenciaSistema ?? x.existenciaFisica - x.diferencia;
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {[[falto ? `−${-falto}` : 0, 'faltaron', 'text-[#C0392B]'], [sobro ? `+${sobro}` : 0, 'sobraron', 'text-[#1F8A4C]'], [cuadraron.length, 'cuadraron', '']].map(([v, t, c]) => (
          <div key={t as string} className="rounded-2xl bg-[#F4F7FB] px-3 py-2.5">
            <b className={cn('block text-[22px] font-extrabold tabular-nums', v !== 0 && c)}>{v}</b>
            <span className="text-[12.5px] text-[#5A6B85]">{t}</span>
          </div>
        ))}
      </div>
      {cambios.length > 0 ? (
        <div className="divide-y divide-[#EEF1F6]">
          {cambios.map((x) => (
            <div key={x.productoId} className="flex items-center gap-2 py-2.5 text-[15px]">
              <span className="flex-1 min-w-0 truncate font-medium">{x.nombreProducto}</span>
              <span className="text-[13px] text-[#8A97AB] tabular-nums">{sistema(x)} → {x.existenciaFisica}</span>
              <b className={cn('w-10 text-right tabular-nums', x.diferencia < 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]')}>{x.diferencia > 0 ? '+' : '−'}{Math.abs(x.diferencia)}</b>
            </div>
          ))}
        </div>
      ) : <p className="text-[15px] text-[#1F8A4C] font-semibold">Todos los productos cuadraron con el sistema.</p>}
      {a.observaciones && <p className="rounded-2xl bg-[#F4F7FB] px-4 py-3 text-[14px] text-[#5A6B85]">“{a.observaciones}”</p>}
      {cambios.length > 0 && cuadraron.length > 0 && (
        verCuadrados ? (
          <div className="divide-y divide-[#EEF1F6]">
            {cuadraron.map((x) => (
              <div key={x.productoId} className="flex items-center py-2 text-[14.5px]">
                <span className="flex-1 min-w-0 truncate">{x.nombreProducto}</span>
                <span className="text-[#8A97AB] tabular-nums">{x.existenciaFisica}</span>
              </div>
            ))}
          </div>
        ) : (
          <button type="button" onClick={() => setVerCuadrados(true)} className="self-start text-[14px] font-semibold text-[#0B7C77]">
            Ver los {cuadraron.length} que cuadraron
          </button>
        )
      )}
    </>
  );
}
