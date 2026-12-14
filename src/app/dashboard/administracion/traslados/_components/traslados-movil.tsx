'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Plus } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { PermissionGuard } from '@/components/permission-guard';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import type { TrasladoInterSucursal } from '@/lib/tipos';
import type { TabTraslado, useTraslados } from '../_hooks/use-traslados';

type T = ReturnType<typeof useTraslados>;
const ESTADO = {
  en_transito: ['En camino', 'text-[#B26A00]', 'bg-[#FDF0D8]'],
  recibido: ['Recibido', 'text-[#1F8A4C]', 'bg-[#E4F4EA]'],
  cancelado: ['Cancelado', 'text-[#C0392B]', 'bg-[#FBE3E0]'],
} as const;
const fecha = (f?: { toDate?: () => Date }) => (f?.toDate ? format(f.toDate(), "d MMM yyyy · h:mm a", { locale: es }) : '');
// Si solo hay correo, se muestra la parte antes de @ con mayúscula (como en Auditoría).
const nombre = (n?: string) => (n?.includes('@') ? n.split('@')[0].replace(/^./, (c) => c.toUpperCase()) : n);
const uds = (n: number) => `${n} ${n === 1 ? 'unidad' : 'unidades'}`;

/** Traslados en el teléfono: por recibir, enviados o todos; cada traslado abre su detalle con Recibir o Cancelar. */
export function TrasladosMovil({ t }: { t: T }) {
  const [abierto, setAbierto] = useState<TrasladoInterSucursal | null>(null);
  const [buscando, setBuscando] = useState(!!t.busqueda);
  const [cuantos, setCuantos] = useState(PASO);
  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const lista = t.listaFiltrada;
  useEffect(() => setCuantos(PASO), [lista]);
  const unidades = lista.reduce((s, x) => s + (x.cantidadTotalItems || 0), 0);
  const PESTANAS: [TabTraslado, string, number | null][] = [
    ['pendientes', 'Por recibir', t.pendientesRecibir.length], ['en_transito', 'Enviados', t.enviadosEnTransito.length], ['todos', 'Todos', null],
  ];

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden -mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      {buscando ? (
        <CampoLupa valor={t.busqueda} onCambio={t.setBusqueda} placeholder="Sucursal, # traslado o producto…" onCerrar={() => setBuscando(false)} />
      ) : (
        <div className="flex items-center gap-2">
          <h1 className={cn(TITULO, 'flex-1')}>Traslados</h1>
          <BotonLupa onClick={() => setBuscando(true)} />
          <PermissionGuard permission="inventario.ver">
            <button type="button" onClick={() => t.setIsNuevoOpen(true)} className="h-9 pl-3 pr-4 rounded-full bg-[#0B7C77] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 active:opacity-80">
              <Plus className="h-4 w-4" strokeWidth={2.5} />Nuevo
            </button>
          </PermissionGuard>
        </div>
      )}

      <div className="mt-3 grid grid-cols-3 p-1 rounded-full bg-[#F1F4F8]">
        {PESTANAS.map(([id, txt, n]) => {
          const activo = t.activeTab === id;
          return (
            <button key={id} type="button" onClick={() => t.setActiveTab(id)}
              className={cn('h-9 rounded-full inline-flex items-center justify-center gap-1.5 text-[13.5px] font-semibold', activo ? 'bg-white shadow-sm' : 'text-[#5A6B85]')}>
              {txt}
              {!!n && <span className={cn('min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-black', id === 'pendientes' ? 'bg-[#B26A00] text-white' : 'bg-[#DCE3EE] text-[#5A6B85]')}>{n}</span>}
            </button>
          );
        })}
      </div>

      {!t.isLoading && lista.length > 0 && (
        <p className="mt-3 text-[12.5px] text-[#8A97AB]">{lista.length} {lista.length === 1 ? 'traslado' : 'traslados'} · {uds(unidades)}</p>
      )}

      <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
        {t.isLoading ? <EsqueletoLista className="mt-1" />
          : lista.length === 0 ? <Vacio icono={ArrowLeftRight} titulo={t.busqueda ? 'Sin resultados' : t.activeTab === 'pendientes' ? 'Nada por recibir' : t.activeTab === 'en_transito' ? 'Nada en camino' : 'No hay traslados'}
              texto={t.busqueda ? `Ninguno coincide con «${t.busqueda}».` : t.activeTab === 'pendientes' ? 'Cuando otra sucursal te envíe productos, aparecerán aquí.' : 'Toca Nuevo para enviar productos a otra sucursal.'} />
          : lista.slice(0, cuantos).map((x) => {
            const entra = x.sucursalDestinoId === t.sucursalId;
            const [et, ec] = ESTADO[x.estado] || ESTADO.en_transito;
            return <FilaMov key={x.id} icono={entra ? ArrowDownLeft : ArrowUpRight} tono={entra ? 'teal' : 'marino'}
              titulo={entra ? `De ${x.sucursalOrigenNombre}` : `A ${x.sucursalDestinoNombre}`}
              sub={`#TR-${x.idTraslado} · ${fecha(x.fechaEnvio)} · ${uds(x.cantidadTotalItems)}`}
              cifra={q(x.costoTotalTraslado || 0)} pie={<span className={ec}>{et}</span>} onClick={() => setAbierto(x)} />;
          })}
      </div>
      {!t.isLoading && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}

      <DetalleTraslado tr={abierto} sucursalId={t.sucursalId} onCerrar={() => setAbierto(null)}
        onRecibir={(x) => { setAbierto(null); t.setTrasladoParaRecibir(x); }} onCancelar={(x) => { setAbierto(null); t.setTrasladoParaCancelar(x); }} />

      <HojaMovil open={!!t.trasladoParaCancelar} onOpenChange={(o) => !o && !t.isCancelling && t.setTrasladoParaCancelar(null)}
        titulo={`¿Cancelar el traslado #TR-${t.trasladoParaCancelar?.idTraslado ?? ''}?`}
        accion={{ texto: 'Sí, cancelar y devolver', tono: 'peligro', cargando: t.isCancelling, onClick: t.handleConfirmarCancelacion }}>
        <p className="text-[15px] text-[#5A6B85]">
          Las {uds(t.trasladoParaCancelar?.cantidadTotalItems || 0)} vuelven al inventario de {t.trasladoParaCancelar?.sucursalOrigenNombre}, y {t.trasladoParaCancelar?.sucursalDestinoNombre} ya no podrá recibirlas.
        </p>
      </HojaMovil>
    </div>
  );
}

function DetalleTraslado({ tr, sucursalId, onCerrar, onRecibir, onCancelar }: {
  tr: TrasladoInterSucursal | null; sucursalId: string | null; onCerrar: () => void;
  onRecibir: (t: TrasladoInterSucursal) => void; onCancelar: (t: TrasladoInterSucursal) => void;
}) {
  const enCamino = tr?.estado === 'en_transito';
  const recibir = enCamino && tr?.sucursalDestinoId === sucursalId;
  const cancelar = enCamino && tr?.sucursalOrigenId === sucursalId;
  const [et, ec, eb] = tr ? ESTADO[tr.estado] || ESTADO.en_transito : ESTADO.en_transito;
  const dato = (titulo: string, quien?: string, cuando?: string, nota?: string) => (
    <div className="py-2.5">
      <p className="text-[12.5px] text-[#8A97AB]">{titulo}</p>
      <p className="text-[15px] font-semibold">{quien || '—'}</p>
      {cuando && <p className="text-[13px] text-[#5A6B85]">{cuando}</p>}
      {nota && <p className="mt-1 text-[14px] text-[#5A6B85] italic">«{nota}»</p>}
    </div>
  );

  return (
    <HojaMovil open={!!tr} onOpenChange={(o) => !o && onCerrar()} titulo={tr ? `Traslado #TR-${tr.idTraslado}` : ''} sub={tr ? fecha(tr.fechaEnvio) : ''} altoFijo="85dvh"
      pie={tr && (recibir || cancelar) ? (
        recibir
          ? <button type="button" onClick={() => onRecibir(tr)} className="w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold">Revisar y recibir</button>
          : <button type="button" onClick={() => onCancelar(tr)} className="w-full h-12 rounded-full bg-[#FBE3E0] text-[#C0392B] text-[16px] font-semibold">Cancelar envío</button>
      ) : undefined}>
      {tr && (
        <>
          <div>
            <p className={cn(CIFRA, 'text-[30px] leading-tight')}>{q(tr.costoTotalTraslado || 0)}</p>
            <div className="mt-1 flex items-center gap-2 text-[14.5px] font-semibold min-w-0">
              <span className="truncate">{tr.sucursalOrigenNombre}</span><ArrowRight className="h-4 w-4 shrink-0 text-[#8A97AB]" /><span className="truncate">{tr.sucursalDestinoNombre}</span>
              <span className={cn('ml-auto shrink-0 h-6 px-2.5 rounded-full text-[12.5px] inline-flex items-center', eb, ec)}>{et}</span>
            </div>
          </div>

          <div>
            <p className="text-[13px] font-semibold text-[#5A6B85] mb-1">Productos ({uds(tr.cantidadTotalItems)})</p>
            <div className="divide-y divide-[#EEF1F6]">
              {(tr.items || []).map((it, i) => (
                <div key={i} className="py-2.5 flex items-center gap-3">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15px] font-semibold truncate">{it.nombreProducto}</span>
                    {(() => {
                      const sub = [it.cantidad > 1 && `${it.cantidad} × ${q(it.costoUnitario)}`, it.nombreProductoDestino && it.nombreProductoDestino !== it.nombreProducto && `llega como ${it.nombreProductoDestino}`].filter(Boolean).join(' · ');
                      return sub && <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums truncate">{sub}</span>;
                    })()}
                  </span>
                  <span className="text-[15px] font-bold tabular-nums">{q(it.costoTotal ?? it.cantidad * it.costoUnitario)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#EEF1F6]">
            {dato('Envió', nombre(tr.usuarioEnvioNombre), undefined, tr.observacionesEnvio)}
            {tr.estado === 'recibido' && dato('Recibió', nombre(tr.usuarioRecepcionNombre), fecha(tr.fechaRecepcion), tr.observacionesRecepcion)}
            {tr.estado === 'cancelado' && tr.observacionesRecepcion && dato('Cancelado', undefined, undefined, tr.observacionesRecepcion)}
          </div>
        </>
      )}
    </HojaMovil>
  );
}
