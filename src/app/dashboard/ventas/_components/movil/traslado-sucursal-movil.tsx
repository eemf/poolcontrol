'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useMemo, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { Building2, ChevronRight, Loader2, Search } from '@/components/movil/iconos';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { FilaEleccion, q } from '@/components/movil/filas';
import { CAMPO, LISTA } from '@/components/movil/campos';
import { cn } from '@/lib/utils';
import type { Cliente, Sucursal, Venta } from '@/lib/tipos';
import { Avatar, CampoBuscar, PaginaHoja } from './comun';
import { Ruta } from './traslado-cliente-movil';

/**
 * Trasladar el saldo de una cuenta a crédito hacia otra sucursal: sucursal, cliente de esa sucursal y si se abre una
 * cuenta nueva a crédito o se suma a una que ya tiene. Mismas consultas y mismo traslado que el escritorio.
 */
export function TrasladoSucursalMovil({ open, onOpenChange, venta, sucursalActualId, procesando, onConfirmar }: {
  open: boolean; onOpenChange: (o: boolean) => void; venta: Venta | null; sucursalActualId: string; procesando: boolean;
  onConfirmar: (p: { sucursalOrigenNombre: string; sucursalDestinoId: string; sucursalDestinoNombre: string; clienteDestinoId: string; clienteDestinoNombre: string; ventaDestinoExistenteId?: string | null }) => Promise<void> | void;
}) {
  const { firestore } = useFirebase();
  const [ultima, setUltima] = useState(venta);
  if (venta && venta !== ultima) setUltima(venta);
  const x = venta ?? ultima;
  const [sucId, setSucId] = useState('');
  const [cliId, setCliId] = useState('');
  const [cuentaId, setCuentaId] = useState('nueva');
  const [eligiendo, setEligiendo] = useState(false);

  useEffect(() => { if (open) { setSucId(''); setCliId(''); setCuentaId('nueva'); setEligiendo(false); } }, [open]);

  const { data: sucursales } = useCollection<Sucursal>(useMemoFirebase(() => (firestore && open ? query(collection(firestore, 'sucursales'), orderBy('idSucursal')) : null), [firestore, open]));
  const { data: clientes, isLoading: cargandoClientes } = useCollection<Cliente>(useMemoFirebase(
    () => (firestore && open && sucId ? query(collection(firestore, `sucursales/${sucId}/clientes`), orderBy('nombre')) : null), [firestore, open, sucId]));
  const { data: ventasCliente } = useCollection<Venta>(useMemoFirebase(
    () => (firestore && open && sucId && cliId ? query(collection(firestore, `sucursales/${sucId}/ventas`), where('clienteId', '==', cliId)) : null), [firestore, open, sucId, cliId]));

  const actual = (sucursales || []).find((s) => s.id === sucursalActualId);
  const destinos = useMemo(() => (sucursales || []).filter((s) => s.id !== sucursalActualId), [sucursales, sucursalActualId]);
  const suc = destinos.find((s) => s.id === sucId);
  const cli = (clientes || []).find((c) => c.id === cliId);
  const abiertas = (ventasCliente || []).filter((v) => (v.estado === 'Pendiente de pago' || v.estado === 'credito') && (v.saldo || 0) > 0);
  const cuenta = abiertas.find((v) => v.id === cuentaId);

  if (!x) return null;
  const saldo = x.saldo || 0;
  const listo = !!suc && !!cli;
  const confirmar = () => {
    if (!listo || procesando) return;
    onConfirmar({ sucursalOrigenNombre: actual?.nombre || sucursalActualId, sucursalDestinoId: suc!.id, sucursalDestinoNombre: suc!.nombre,
      clienteDestinoId: cli!.id, clienteDestinoNombre: cli!.nombre, ventaDestinoExistenteId: cuenta ? cuenta.id : null });
  };

  return (
    <HojaMovil
      open={open}
      onOpenChange={(o) => !procesando && (eligiendo ? setEligiendo(false) : onOpenChange(o))}
      bloqueada={procesando}
      icono={Building2}
      titulo="Trasladar a otra sucursal"
      sub={`Venta #${x.idVenta} de ${x.nombreCliente}`}
      pagina={eligiendo && suc ? {
        onAtras: () => setEligiendo(false),
        contenido: <ElegirCliente sucursal={suc.nombre} clientes={clientes || []} cargando={cargandoClientes} onAtras={() => setEligiendo(false)}
          onElegir={(id) => { setCliId(id); setCuentaId('nueva'); setEligiendo(false); }} />,
      } : undefined}
      accion={{ texto: !suc ? 'Elija la sucursal' : !cli ? 'Elija el cliente' : `Trasladar ${q(saldo)} a ${suc.nombre}`, onClick: confirmar, cargando: procesando, deshabilitada: !listo }}
    >
      <Ruta
        de={{ nombre: x.nombreCliente, linea: `${actual?.nombre ?? 'Esta sucursal'} · cuenta #${x.idVenta}`, antes: saldo, despues: 0 }}
        a={cli && suc ? { nombre: cli.nombre, linea: `${suc.nombre} · ${cuenta ? `se suma a #${cuenta.idVenta}` : 'cuenta nueva a crédito'}`, antes: cuenta ? cuenta.saldo || 0 : undefined, despues: (cuenta ? cuenta.saldo || 0 : 0) + saldo } : null}
        onA={suc ? () => setEligiendo(true) : undefined}
      />

      <Seccion titulo="Sucursal destino">
        {!sucursales ? (
          <div className="py-4 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-[#0B7C77]" /></div>
        ) : destinos.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-[#5A6B85]">No hay otras sucursales.</p>
        ) : (
          <div className={LISTA}>
            {destinos.map((s) => <FilaEleccion key={s.id} titulo={s.nombre} activo={s.id === sucId} onClick={() => { if (s.id !== sucId) { setSucId(s.id); setCliId(''); setCuentaId('nueva'); } }} />)}
          </div>
        )}
      </Seccion>

      {suc && (
        <Seccion titulo={`Cliente en ${suc.nombre}`} ayuda="Puede ser otro registro del mismo cliente en esa sucursal.">
          <button type="button" onClick={() => setEligiendo(true)} className={cn(CAMPO, 'flex items-center gap-3 text-left', cli && 'h-14 pl-2')}>
            {cli ? <Avatar nombre={cli.nombre} /> : <Search className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />}
            <span className={cli ? 'flex-1 min-w-0 text-[15px] font-semibold truncate' : 'flex-1 text-[15px] text-[#5A6B85]'}>{cli ? cli.nombre : 'Buscar cliente'}</span>
            <ChevronRight className="h-4 w-4 text-[#A9B8D0]" />
          </button>
        </Seccion>
      )}

      {cli && suc && (
        <Seccion titulo="Cuenta destino">
          <div className={LISTA}>
            <FilaEleccion titulo="Cuenta nueva a crédito" sub={`Se abre en ${suc.nombre}`} activo={!cuenta} onClick={() => setCuentaId('nueva')} />
            {abiertas.map((v) => (
              <FilaEleccion key={v.id} titulo={`Sumar a la venta #${v.idVenta}`} sub={`${v.estado === 'credito' ? 'Crédito' : 'Pendiente'} · ${q(v.saldo || 0)}`} activo={cuenta?.id === v.id} onClick={() => setCuentaId(v.id)} />
            ))}
          </div>
        </Seccion>
      )}
    </HojaMovil>
  );
}

function ElegirCliente({ sucursal, clientes, cargando, onElegir, onAtras }: { sucursal: string; clientes: Cliente[]; cargando: boolean; onElegir: (id: string) => void; onAtras: () => void }) {
  const [texto, setTexto] = useState('');
  const t = texto.trim().toLowerCase();
  const lista = clientes.filter((c) => c.id !== '0' && (!t || c.nombre.toLowerCase().includes(t) || String(c.idcliente).includes(t))).slice(0, 50);
  return (
    <PaginaHoja atras="Traslado" titulo="Elegir cliente" onAtras={onAtras}>
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder={`Buscar en ${sucursal}`} autoFocus />
      {cargando ? (
        <EsqueletoLista filas={4} />
      ) : lista.length === 0 ? (
        <Vacio titulo="Ningún cliente coincide" className="min-h-[24dvh]" />
      ) : (
        <div className={LISTA}>
          {lista.map((c) => (
            <button key={c.id} type="button" onClick={() => onElegir(c.id)} className="w-full flex items-center gap-3 px-4 py-2.5 text-left active:bg-[#F4F7FB]">
              <Avatar nombre={c.nombre} />
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold truncate">{c.nombre}</span>
                {c.idcliente ? <span className="block text-[12.5px] text-[#5A6B85]">Cliente #{c.idcliente}</span> : null}
              </span>
            </button>
          ))}
        </div>
      )}
    </PaginaHoja>
  );
}
