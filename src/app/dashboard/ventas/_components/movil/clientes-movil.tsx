'use client';

import React, { useMemo, useState } from 'react';
import { Loader2, UserPlus } from '@/components/movil/iconos';
import { useToast } from '@/hooks/use-toast';
import { q } from '@/components/movil/filas';
import { cn } from '@/lib/utils';
import { Avatar, CampoBuscar, type V } from './comun';

const LIMITE = 40;

/**
 * ¿Para quién es la venta? Clientes con cuenta abierta primero, búsqueda y "Crear cliente" cuando no existe.
 * Elegir un cliente con cuenta abierta la carga para seguir agregándole.
 */
export function ElegirCliente({ v, onElegido }: { v: V; onElegido: () => void }) {
  const { toast } = useToast();
  const [texto, setTexto] = useState('');
  const [creando, setCreando] = useState(false);
  const { ventasPendientes, ventasACredito } = v.accountsProps.state;
  const actual = v.formProps.state.clienteSeleccionadoId;

  const abiertas = useMemo(() => new Map(ventasPendientes.map((x) => [x.clienteId, x.saldo])), [ventasPendientes]);
  const credito = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of ventasACredito) m.set(x.clienteId, (m.get(x.clienteId) || 0) + (x.saldo || 0));
    return m;
  }, [ventasACredito]);

  const t = texto.trim().toLowerCase();
  const todos = useMemo(() => [...v.catalogo.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)), [v.catalogo.clientes]);
  const encontrados = t ? todos.filter((c) => c.nombre.toLowerCase().includes(t)) : todos;
  const conCuenta = t ? [] : todos.filter((c) => abiertas.has(c.id));
  const resto = (t ? encontrados : encontrados.filter((c) => !abiertas.has(c.id))).slice(0, LIMITE);
  const exacto = todos.some((c) => c.nombre.toLowerCase() === t);

  const elegir = (id: string) => { v.formProps.actions.manejarSeleccionCliente(id); onElegido(); };
  const crear = async () => {
    setCreando(true);
    try {
      const id = await v.formProps.actions.manejarCrearCliente(texto);
      if (id) elegir(id);
    } catch (e: any) {
      toast({ title: 'No se pudo crear el cliente', description: e?.message || 'Intente de nuevo.', variant: 'destructive' });
    } finally {
      setCreando(false);
    }
  };

  const fila = (c: { id: string; nombre: string }) => {
    const abierta = abiertas.get(c.id);
    const debe = credito.get(c.id);
    return (
      <button key={c.id} type="button" onClick={() => elegir(c.id)} className={cn('w-full flex items-center gap-3 py-2.5 text-left active:bg-[#F4F7FB]', c.id === actual && 'bg-[#F2FAF9]')}>
        <Avatar nombre={c.nombre} />
        <span className="flex-1 min-w-0 leading-tight">
          <span className="block text-[15px] font-semibold truncate">{c.nombre}</span>
          {(abierta !== undefined || debe) && (
            <span className="block text-[12.5px] mt-0.5 truncate">
              {abierta !== undefined && <span className="text-[#0B7C77] font-semibold">Cuenta abierta {q(abierta)}</span>}
              {abierta !== undefined && debe ? <span className="text-[#5A6B85]"> · </span> : null}
              {debe ? <span className="text-[#B26A00] font-semibold">Crédito {q(debe)}</span> : null}
            </span>
          )}
        </span>
      </button>
    );
  };
  const grupo = 'divide-y divide-[#EEF1F6] border-t border-[#EEF1F6]';

  return (
    <div className="space-y-4">
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar o escribir un nombre nuevo" />

      {t && !exacto && (
        <button type="button" disabled={creando} onClick={crear} className="w-full flex items-center gap-3 py-1 text-left active:opacity-60 disabled:opacity-60">
          <span className="h-10 w-10 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] flex items-center justify-center">
            {creando ? <Loader2 className="h-5 w-5 animate-spin" /> : <UserPlus className="h-5 w-5" />}
          </span>
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[15px] font-bold text-[#0B7C77] truncate">Crear «{texto.trim()}»</span>
            <span className="block text-[12.5px] text-[#0B7C77]/80">Cliente nuevo, con crédito permitido</span>
          </span>
        </button>
      )}

      {conCuenta.length > 0 && (
        <section>
          <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB]">Con cuenta abierta</h3>
          <div className={grupo}>{conCuenta.map(fila)}</div>
        </section>
      )}

      {resto.length > 0 ? (
        <section>
          <h3 className="pb-1 text-[13px] font-semibold text-[#8A97AB]">{t ? 'Resultados' : 'Clientes'}</h3>
          <div className={grupo}>{resto.map(fila)}</div>
          {encontrados.length > LIMITE && <p className="text-center text-[12.5px] text-[#5A6B85]">Escriba para buscar entre {encontrados.length} clientes.</p>}
        </section>
      ) : t && exacto ? null : t && (
        <p className="text-center text-[13px] text-[#5A6B85] py-2">Ningún cliente se llama así todavía.</p>
      )}
    </div>
  );
}
