'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Dices, History, Landmark, Loader2, MinusCircle, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/use-permissions';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { Etiqueta, Kpis } from '@/components/movil/kit-movil';
import { fuenteTexto, TITULO } from '@/components/movil/fuentes';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import type { OperacionMaquinaActiva, TragamonedasConDocId, useGestionTragamonedas } from '../_hooks/use-gestion-tragamonedas';
import { Cifras, FilaMonto, GRUPO, q } from '@/components/movil/filas';
import { PremioMovil } from './premio-movil';
import { HistorialMovil } from './historial-movil';

type G = ReturnType<typeof useGestionTragamonedas>;
const ESTADO = { activo: ['Activa', 'emerald'], mantenimiento: ['Mantenimiento', 'amber'], inactivo: ['Inactiva', 'rose'] } as const;

/**
 * Tragamonedas en el teléfono (modo claro, estilo iOS): totales arriba, Registrar premio, y una tarjeta por máquina
 * con deuda, base y extracción, y sus acciones. Base, extracción, premio e historial se abren como hojas; usa el mismo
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
    <div style={{ fontFamily: 'var(--font-texto)' }} className={cn(fuenteTexto.variable, '-mx-4 -mt-4 -mb-28 sm:-mx-6 sm:-mt-6 sm:-mb-28 min-h-[100dvh] bg-[#F4F7FB] px-4 pt-4 pb-32 space-y-3.5 text-[#14284B] antialiased')}>
      <div>
        <h1 className={TITULO}>Tragamonedas</h1>
        <p className="text-[13px] text-[#5A6B85] mt-0.5">Premios, bases y extracciones</p>
      </div>

      {g.isLoading ? (
        <div className="py-20 flex justify-center"><Loader2 className="h-7 w-7 animate-spin text-[#0B7C77]" /></div>
      ) : g.error ? (
        <div className="rounded-[16px] bg-white border border-[#DCE3EE] px-5 py-8 text-center space-y-1">
          <Dices className="h-9 w-9 mx-auto text-[#C0392B]" />
          <p className="text-[15px] font-bold">Sin acceso</p>
          <p className="text-[13px] text-[#5A6B85]">Su usuario no tiene permiso para operar las máquinas.</p>
        </div>
      ) : (
        <>
          <Kpis kpis={[['Deuda', q(suma('totalDeuda'))], ['Base', q(suma('totalBase'))], ['Extraído', q(suma('totalExtraccion'))]]} />

          {g.maquinasConDocId.length > 0 && (
            <button type="button" onClick={() => setPremio({})} className="w-full flex items-center gap-3 rounded-[16px] bg-white border border-[#DCE3EE] px-4 py-3 text-left active:bg-[#EDF1F7]">
              <span className="h-10 w-10 shrink-0 rounded-full bg-[#FDF0D8] text-[#B26A00] flex items-center justify-center"><Trophy className="h-5 w-5" /></span>
              <span className="flex-1 leading-tight">
                <span className="block text-[15px] font-bold">Registrar premio</span>
                <span className="block text-[12.5px] text-[#5A6B85]">Total o parcial, en cualquier máquina</span>
              </span>
              <ChevronRight className="h-5 w-5 text-[#A9B8D0]" />
            </button>
          )}

          {g.maquinasConDocId.length === 0 ? (
            <div className="rounded-[16px] bg-white border border-[#DCE3EE] px-5 py-8 text-center space-y-1">
              <Dices className="h-9 w-9 mx-auto text-[#B7C1D1]" />
              <p className="text-[15px] font-bold">No hay máquinas registradas</p>
              <p className="text-[13px] text-[#5A6B85]">Agréguelas en <Link href="/dashboard/configuraciones/tragamonedas" className="font-semibold text-[#0B7C77]">Configuraciones</Link>.</p>
            </div>
          ) : (
            <>
              <h2 className="px-1 pt-1 text-[13px] font-semibold text-[#5A6B85]">Máquinas</h2>
              {g.maquinasConDocId.map((m) => (
                <Maquina key={m.docId} m={m} gen={gen[m.docId]} cargando={g.isLoadingGeneralesMaquinas} verHistorial={verHistorial}
                  onOperar={(t) => g.handleAbrirOperacion(t, m)} onHistorial={() => g.setMaquinaSeleccionada(m)} onPremio={() => setPremio({ maquina: m.docId })} />
              ))}
            </>
          )}
        </>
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

function Maquina({ m, gen, cargando, verHistorial, onOperar, onHistorial, onPremio }: {
  m: TragamonedasConDocId; gen?: GeneralesTragamonedas; cargando: boolean; verHistorial: boolean;
  onOperar: (t: 'base' | 'extraccion') => void; onHistorial: () => void; onPremio: () => void;
}) {
  const [texto, tono] = ESTADO[m.estado] ?? [m.estado, 'slate'];
  const deuda = gen?.totalDeuda || 0;
  const accion = 'h-9 rounded-full bg-[#EDF1F7] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 active:bg-[#DCE3EE]';
  return (
    <section className="rounded-[16px] bg-white border border-[#DCE3EE] p-3.5 space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-10 w-10 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] flex items-center justify-center"><Dices className="h-5 w-5" strokeWidth={1.9} /></span>
        <div className="flex-1 min-w-0 leading-tight">
          <p className="text-[15px] font-bold truncate">{m.nombre}</p>
          {m.modelo && <p className="text-[12.5px] text-[#5A6B85] truncate mt-0.5">{m.modelo}</p>}
        </div>
        <Etiqueta texto={texto} tono={tono as any} />
      </div>

      {cargando ? (
        <div className="h-[58px] flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-[#0B7C77]" /></div>
      ) : (
        <Cifras cifras={[['Deuda', deuda, deuda > 0 ? 'text-[#C0392B]' : ''], ['Base', gen?.totalBase || 0], ['Extraído', gen?.totalExtraccion || 0, 'text-[#1F8A4C]']]} />
      )}

      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => onOperar('base')} className={accion}><Landmark className="h-4 w-4 text-[#0B7C77]" /> Base</button>
        <button type="button" onClick={() => onOperar('extraccion')} className={accion}><MinusCircle className="h-4 w-4 text-[#0B7C77]" /> Extraer</button>
        <button type="button" onClick={onPremio} className={accion}><Trophy className="h-4 w-4 text-[#B26A00]" /> Premio</button>
      </div>
      {verHistorial && (
        <button type="button" onClick={onHistorial} className="w-full h-9 rounded-full text-[13px] font-semibold text-[#0B7C77] inline-flex items-center justify-center gap-1.5 active:bg-[#F4F7FB]">
          <History className="h-4 w-4" /> Ver historial
        </button>
      )}
    </section>
  );
}

function OperacionMovil({ operacion, gen, procesando, onCerrar, onConfirmar }: {
  operacion: OperacionMaquinaActiva | null; gen?: GeneralesTragamonedas; procesando: boolean; onCerrar: () => void; onConfirmar: (monto: number) => Promise<void>;
}) {
  const [monto, setMonto] = useState<number | ''>('');
  const [ultima, setUltima] = useState(operacion);
  if (operacion && operacion !== ultima) { setUltima(operacion); setMonto(''); }
  const op = operacion ?? ultima;
  const base = op?.tipo === 'base';
  const n = Number(monto) || 0;
  const confirmar = () => { if (n > 0 && !procesando) onConfirmar(n); };

  return (
    <HojaMovil
      open={!!operacion}
      onOpenChange={(o) => !o && onCerrar()}
      bloqueada={procesando}
      icono={base ? Landmark : MinusCircle}
      titulo={base ? 'Cargar base' : 'Registrar extracción'}
      sub={op?.maquina.nombre}
      accion={{ texto: n > 0 ? `${base ? 'Cargar base' : 'Registrar extracción'} ${q(n)}` : 'Escriba el monto', onClick: confirmar, cargando: procesando, deshabilitada: n <= 0 }}
    >
      <Seccion titulo="Saldo de la máquina">
        <Cifras cifras={[['Deuda', gen?.totalDeuda || 0, (gen?.totalDeuda || 0) > 0 ? 'text-[#C0392B]' : ''], ['Base', gen?.totalBase || 0]]} />
      </Seccion>
      <Seccion titulo="Monto" ayuda={base ? 'La base se descuenta del inventario de monedas.' : 'Las monedas retiradas se usan para saldar la deuda y la base de la máquina.'}>
        <div className={GRUPO}>
          {op && <FilaMonto key={String(!!operacion) + op.tipo + op.maquina.docId} autoFocus etiqueta={base ? 'Monto de la base' : 'Monto extraído'} valor={monto} onCambio={setMonto} onListo={confirmar} />}
        </div>
      </Seccion>
    </HojaMovil>
  );
}
