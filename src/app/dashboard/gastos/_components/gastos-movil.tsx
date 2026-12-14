'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Pencil, Plus, ReceiptText, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { NuevoGastoMovil } from './nuevo-gasto-movil';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { GastoConDocId, useGastos } from '../_hooks/use-gastos';

type G = ReturnType<typeof useGastos>;
const fecha = (g: GastoConDocId) => (g.fecha?.toDate ? format(g.fecha.toDate(), 'd MMM yyyy · h:mm a', { locale: es }) : '');
const pendiente = (g: GastoConDocId) => g.estado === 'pendiente';

/** Gastos en el teléfono: pendientes o todos, lupa, lista; detalle, formulario y confirmación en hojas. */
export function GastosMovil({ g }: { g: G }) {
  const [abierto, setAbierto] = useState<GastoConDocId | null>(null);
  const [buscando, setBuscando] = useState(!!g.searchTerm);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const lista = g.gastosFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);
  const suma = lista.reduce((s, x) => s + (x.monto || 0), 0);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? (
        <CampoLupa valor={g.searchTerm} onCambio={g.setSearchTerm} placeholder="Descripción o # gasto…" onCerrar={() => setBuscando(false)} />
      ) : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Gastos</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={g.handleNuevoGasto} className="h-9 pl-3 pr-4 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 active:opacity-80">
            <Plus className="h-4 w-4" strokeWidth={2.5} />Nuevo
          </button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 p-1 rounded-full bg-[#F1F4F8]">
        {([[false, 'Pendientes', g.totalPendientes], [true, 'Todos', null]] as const).map(([v, t, n]) => (
          <button key={t} type="button" onClick={() => g.setMostrarTodos(v)}
            className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold', g.mostrarTodos === v ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
            {t}
            {!!n && <span className="min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black bg-[#B26A00] text-white">{n}</span>}
          </button>
        ))}
      </div>

      {!g.cargando && lista.length > 0 && (
        <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'gasto' : 'gastos'} · {q(suma)}</p>
      )}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {g.cargando ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={ReceiptText} titulo={g.searchTerm ? 'Sin resultados' : g.mostrarTodos ? 'No hay gastos' : 'Sin gastos pendientes'}
              texto={g.searchTerm ? `Ninguno coincide con «${g.searchTerm}».` : 'Toca Nuevo para registrar un gasto.'} />
          : lista.slice(0, cuantos).map((x) => (
            <FilaMov key={x.docId} icono={ReceiptText} tono={pendiente(x) ? 'ambar' : 'verde'} titulo={x.descripcion}
              sub={`#${x.idGasto} · ${fecha(x)}`} cifra={q(x.monto)}
              pie={<span className={pendiente(x) ? 'text-[#B26A00]' : 'text-[#1F8A4C]'}>{pendiente(x) ? 'Pendiente' : 'Procesado'}</span>}
              onClick={() => setAbierto(x)} />
          ))}
      </div>
      {!g.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <HojaMovil open={!!abierto} onOpenChange={(o) => !o && setAbierto(null)} titulo={abierto ? `Gasto #${abierto.idGasto}` : ''} sub={abierto ? fecha(abierto) : ''}
        pie={abierto && (
          <div className="flex gap-2">
            <button type="button" onClick={() => { const x = abierto; setAbierto(null); g.setGastoToDelete(x); }}
              className="h-12 px-5 rounded-full bg-[#FBE3E0] text-[#C0392B] text-[15px] font-semibold inline-flex items-center gap-2"><Trash2 className="h-4 w-4" />Eliminar</button>
            <button type="button" onClick={() => { const x = abierto; setAbierto(null); g.handleOpenEdit(x); }}
              className="flex-1 h-12 rounded-full bg-[#14284B] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2"><Pencil className="h-4 w-4" />Editar</button>
          </div>
        )}>
        {abierto && (
          <div>
            <p className={cn(CIFRA, 'text-[30px] leading-tight')}>{q(abierto.monto)}</p>
            <span className={cn('mt-1 inline-flex h-6 px-2.5 rounded-full text-[12.5px] font-semibold items-center', pendiente(abierto) ? 'bg-[#FDF0D8] text-[#B26A00]' : 'bg-[#E4F4EA] text-[#1F8A4C]')}>
              {pendiente(abierto) ? 'Pendiente' : 'Procesado'}
            </span>
            <p className="mt-4 text-[16px] leading-snug whitespace-pre-wrap">{abierto.descripcion}</p>
          </div>
        )}
      </HojaMovil>

      <NuevoGastoMovil g={g} />

      <HojaMovil open={!!g.gastoToDelete} onOpenChange={(o) => !o && !g.loading && g.setGastoToDelete(null)}
        titulo={`¿Eliminar el gasto #${g.gastoToDelete?.idGasto ?? ''}?`}
        accion={{ texto: 'Sí, eliminar', tono: 'peligro', cargando: g.loading, onClick: g.handleDelete }}>
        <p className="text-[15px] text-[#5A6B85]">«{g.gastoToDelete?.descripcion}» por {q(g.gastoToDelete?.monto || 0)} se borrará y no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}
