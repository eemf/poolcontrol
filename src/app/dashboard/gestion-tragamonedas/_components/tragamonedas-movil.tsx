'use client';

import { EsqueletoTarjetas } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import Link from 'next/link';
import { Dices, Loader2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/use-permissions';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaPlana, MontoGrande } from '@/components/movil/monto-grande';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import type { OperacionMaquinaActiva, TragamonedasConDocId, useGestionTragamonedas } from '../_hooks/use-gestion-tragamonedas';
import { q } from '@/components/movil/filas';
import { PremioMovil } from './premio-movil';
import { HistorialMovil } from './historial-movil';

type G = ReturnType<typeof useGestionTragamonedas>;
const ESTADO = { activo: ['Activa'], mantenimiento: ['Mantenimiento'], inactivo: ['Inactiva'] } as const;

/**
 * Tragamonedas en el teléfono (opción B, minimalista): la deuda total arriba y una tarjeta por máquina con «Al día» o
 * su deuda en grande y las acciones Base, Extraer y Premio; tocar la tarjeta abre su historial. Base, extracción, premio e historial se abren como hojas; usa el mismo
 * hook que el escritorio, así que registra exactamente lo mismo.
 */
export function TragamonedasMovil({ g }: { g: G }) {
  const { hasPermission } = usePermissions();
  const [premio, setPremio] = useState<{ maquina?: string } | null>(null);
  const verHistorial = hasPermission('tragamonedas.historial');

  useEffect(() => {
    const clases = ['dialogos-claros', fuenteTexto.variable];
    document.body.classList.add(...clases);
    return () => document.body.classList.remove(...clases);
  }, []);

  const gen = g.mapaGeneralesMaquinas as Record<string, GeneralesTragamonedas | undefined>;
  const suma = (k: 'totalDeuda' | 'totalBase' | 'totalExtraccion') => g.maquinasConDocId.reduce((s, m) => s + (gen[m.docId]?.[k] || 0), 0);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] flex flex-col bg-white px-5 pt-4 pb-[9.5rem] text-[#14284B] antialiased')}>
      <h1 className={TITULO}>Tragamonedas</h1>
      {!g.isLoading && !g.error && g.maquinasConDocId.length > 0 && (
        <p className="mt-0.5 text-[14px] text-[#5A6B85]">
          Deuda total <b className={cn('tabular-nums', suma('totalDeuda') > 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]')}>{q(suma('totalDeuda'))}</b>
        </p>
      )}

      {g.isLoading ? (
        <EsqueletoTarjetas className="mt-3" />
      ) : g.error ? (
        <Vacio icono={Dices} titulo="Sin acceso" texto="Su usuario no tiene permiso para operar las máquinas." />
      ) : g.maquinasConDocId.length === 0 ? (
        <Vacio icono={Dices} titulo="No hay máquinas registradas"
          texto={<>Agréguelas en <Link href="/dashboard/configuraciones/tragamonedas" className="font-semibold text-[#0B7C77]">Configuraciones</Link>.</>} />
      ) : (
        <div className="mt-4 space-y-2.5">
          {g.maquinasConDocId.map((m) => (
            <Maquina key={m.docId} m={m} gen={gen[m.docId]} cargando={g.isLoadingGeneralesMaquinas} verHistorial={verHistorial}
              onOperar={(t) => g.handleAbrirOperacion(t, m)} onHistorial={() => g.setMaquinaSeleccionada(m)} onPremio={() => setPremio({ maquina: m.docId })} />
          ))}
          {verHistorial && <p className="pt-1 text-[12.5px] text-[#8A97AB]">Toque una máquina para ver su historial.</p>}
        </div>
      )}

      {g.sucursalId && g.user && (
        <PremioMovil abierto={!!premio} onCerrar={() => setPremio(null)} maquinas={g.maquinasConDocId} generales={gen} sucursalId={g.sucursalId} usuarioId={g.user.uid} maquinaInicial={premio?.maquina} />
      )}
      <OperacionMovil operacion={g.operacionActiva} gen={g.operacionActiva ? gen[g.operacionActiva.maquina.docId] : undefined} procesando={g.procesandoOperacion} onCerrar={g.handleCerrarOperacion} onConfirmar={g.handleConfirmarOperacion} />
      <HistorialMovil
        maquinaId={g.maquinaSeleccionada?.docId || ''}
        maquinaNombre={g.maquinaSeleccionada?.nombre || ''}
        abierto={!!(g.maquinaSeleccionada && g.sucursalId)}
        onCerrar={() => g.setMaquinaSeleccionada(null)}
        sucursalId={g.sucursalId || ''}
        fechaInicioPeriodo={g.fechaInicioPeriodo}
        onAnular={(i) => g.maquinaSeleccionada && g.handleSolicitarAnulacion(i, g.maquinaSeleccionada.docId)}
        itemParaAnular={g.itemParaAnular}
        onCancelarAnular={() => g.setItemParaAnular(null)}
        onConfirmarAnular={g.handleConfirmarAnulacion}
        anulando={g.procesandoAnulacion}
      />
    </div>
  );
}

/** Tarjeta de una máquina (opción B): estado, «Al día» o la deuda en grande, base y extraído, y sus tres acciones. */
function Maquina({ m, gen, cargando, verHistorial, onOperar, onHistorial, onPremio }: {
  m: TragamonedasConDocId; gen?: GeneralesTragamonedas; cargando: boolean; verHistorial: boolean;
  onOperar: (t: 'base' | 'extraccion') => void; onHistorial: () => void; onPremio: () => void;
}) {
  const deuda = gen?.totalDeuda || 0;
  const debe = deuda > 0;
  const estado = ESTADO[m.estado]?.[0] ?? m.estado;
  const accion = 'flex-1 h-9 rounded-full bg-white text-[13.5px] font-bold active:bg-[#E3E8F0] transition';
  const parar = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn(); };
  return (
    <div role={verHistorial ? 'button' : undefined} tabIndex={verHistorial ? 0 : undefined} onClick={verHistorial ? onHistorial : undefined}
      onKeyDown={(e) => verHistorial && e.key === 'Enter' && onHistorial()}
      className={cn('rounded-[22px] p-4 transition', debe ? 'bg-[#FDF1EF]' : 'bg-[#F1F4F8]', verHistorial && 'active:scale-[0.99]')}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-bold truncate">{m.nombre}</span>
        <span className={cn('text-[13px] shrink-0', debe ? 'text-[#C0392B] font-semibold' : m.estado === 'activo' ? 'text-[#8A97AB]' : 'text-[#B26A00] font-semibold')}>
          {debe ? 'debe' : estado.toLowerCase()}
        </span>
      </div>
      {cargando ? (
        <div className="h-[62px] flex items-center"><Loader2 className="h-5 w-5 animate-spin text-[#0B7C77]" /></div>
      ) : (
        <>
          <p className={cn('mt-1 text-[34px] leading-[1.05] font-extrabold tabular-nums tracking-[-0.03em]', debe ? 'text-[#C0392B]' : 'text-[#1F8A4C]')}>
            {debe ? q(deuda) : 'Al día'}
          </p>
          <p className="mt-1 text-[13px] text-[#5A6B85] tabular-nums">Base {q(gen?.totalBase || 0)} · extraído {q(gen?.totalExtraccion || 0)}</p>
        </>
      )}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={parar(() => onOperar('base'))} className={accion}>Base</button>
        <button type="button" onClick={parar(() => onOperar('extraccion'))} className={accion}>Extraer</button>
        <button type="button" onClick={parar(onPremio)} className={cn(accion, 'text-[#B26A00]')}>Premio</button>
      </div>
    </div>
  );
}

/** Base o extracción: el monto en grande (se escribe ahí mismo) y debajo lo que tiene la máquina. */
function OperacionMovil({ operacion, gen, procesando, onCerrar, onConfirmar }: {
  operacion: OperacionMaquinaActiva | null; gen?: GeneralesTragamonedas; procesando: boolean; onCerrar: () => void; onConfirmar: (monto: number) => Promise<void>;
}) {
  const [monto, setMonto] = useState<number | ''>('');
  const [ultima, setUltima] = useState(operacion);
  if (operacion && operacion !== ultima) { setUltima(operacion); setMonto(''); }
  const op = operacion ?? ultima;
  const base = op?.tipo === 'base';
  const n = Number(monto) || 0;
  const deuda = gen?.totalDeuda || 0;
  const confirmar = () => { if (n > 0 && !procesando) onConfirmar(n); };

  return (
    <HojaMovil
      open={!!operacion}
      onOpenChange={(o) => !o && onCerrar()}
      bloqueada={procesando}
      titulo={base ? 'Cargar base' : 'Extracción'}
      sub={op?.maquina.nombre}
      accion={{ texto: n > 0 ? `${base ? 'Cargar' : 'Registrar'} ${q(n)}` : 'Escriba el monto', onClick: confirmar, cargando: procesando, deshabilitada: n <= 0 }}
    >
      <div className="space-y-5">
        {op && <MontoGrande key={String(!!operacion) + op.tipo + op.maquina.docId} etiqueta={base ? 'Monto de la base' : 'Monedas que se sacan'}
          valor={monto} onCambio={setMonto} onListo={confirmar} tono={base ? '#14284B' : '#1F8A4C'} />}
        <section>
          <h3 className="pb-0.5 text-[13px] font-medium text-[#5A6B85]">Lo que tiene la máquina</h3>
          <div className="divide-y divide-[#EEF1F6]">
            <FilaPlana t="Deuda" v={deuda > 0 ? q(deuda) : 'Al día'} clase={deuda > 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]'} />
            <FilaPlana t="Base" v={q(gen?.totalBase || 0)} />
          </div>
          <p className="mt-1 text-[12.5px] text-[#8A97AB] leading-snug">
            {base ? 'La base se descuenta del inventario de monedas.' : 'Las monedas que se sacan se usan para saldar la deuda y la base de la máquina.'}
          </p>
        </section>
      </div>
    </HojaMovil>
  );
}
