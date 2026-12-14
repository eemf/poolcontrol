'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Users } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { FormularioClienteMovil } from './formulario-cliente-movil';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { useClientes, ClienteConDocId } from '../_hooks/use-clientes';

type H = ReturnType<typeof useClientes>;
type Filtro = 'Todos' | 'Cliente' | 'Proveedor';

/** Clientes y proveedores en el teléfono: lista con lupa; tocar uno lo abre para editar. */
export function ClientesMovil({ h }: { h: H }) {
  const [buscando, setBuscando] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>('Todos');
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  // En el teléfono, orden alfabético sin importar mayúsculas.
  const lista = useMemo(() => h.clientesFiltrados.filter((c) => filtro === 'Todos' || c.tipoCliente === filtro || c.tipoCliente === 'Ambos')
    .sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' })), [h.clientesFiltrados, filtro]);
  useEffect(() => setCuantos(PASO), [lista]);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? <CampoLupa valor={h.searchTerm} onCambio={h.setSearchTerm} placeholder="Nombre o número…" onCerrar={() => { setBuscando(false); h.setSearchTerm(''); }} />
        : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Clientes</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <button type="button" onClick={() => { h.setEditingCustomer(null); h.setIsModalOpen(true); }}
            className="h-9 pl-3 pr-3.5 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1 active:opacity-90"><Plus className="h-4 w-4" />Nuevo</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 p-1 rounded-full bg-[#F1F4F8]">
        {(['Todos', 'Cliente', 'Proveedor'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setFiltro(t)}
            className={cn('h-9 rounded-full text-[14px] font-semibold', filtro === t ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>{t === 'Todos' ? 'Todos' : t === 'Cliente' ? 'Clientes' : 'Proveedores'}</button>
        ))}
      </div>

      {!h.cargando && lista.length > 0 && <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'registro' : 'registros'}</p>}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {h.cargando ? <EsqueletoLista avatar className="mt-1" />
          : lista.length === 0 ? <Vacio icono={Users} titulo={h.searchTerm ? 'Sin resultados' : 'Sin registros'} texto={h.searchTerm ? `Nadie con «${h.searchTerm}».` : 'Toca Nuevo para agregar uno.'} />
          : lista.slice(0, cuantos).map((c) => <Fila key={c.docId} c={c} onClick={() => h.setEditingCustomer(c)} />)}
      </div>
      {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <FormularioClienteMovil h={h} />

      <HojaMovil open={!!h.customerToDelete} onOpenChange={(o) => !o && !h.loading && h.setCustomerToDelete(null)} titulo={`¿Eliminar a ${h.customerToDelete?.nombre || ''}?`}
        accion={{ texto: 'Sí, eliminar', onClick: h.handleDelete, cargando: h.loading, tono: 'peligro' }}>
        <p className="text-[15px] text-[#5A6B85]">Ya no aparecerá para elegir en ventas ni compras. Esto no se puede deshacer.</p>
      </HojaMovil>
    </div>
  );
}

function Fila({ c, onClick }: { c: ClienteConDocId; onClick: () => void }) {
  const notas = [c.telefono, c.tipoCliente !== 'Cliente' && c.tipoCliente, c.permiteCredito === false && 'Sin crédito', c.consumoInterno && 'Consumo interno'].filter(Boolean);
  return (
    <button type="button" onClick={onClick} className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
      <span className="h-10 w-10 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] grid place-items-center text-[15px] font-bold">{(c.nombre || '?').trim().charAt(0).toUpperCase()}</span>
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block text-[15.5px] font-semibold truncate">{c.nombre}</span>
        <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">#{c.idcliente}{notas.length ? ` · ${notas.join(' · ')}` : ''}</span>
      </span>
    </button>
  );
}
