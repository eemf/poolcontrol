'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Dices, Landmark, LayoutGrid, Loader2, MinusCircle, ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/use-permissions';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { Ilustracion, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { useGestionTragamonedas } from '../../_hooks/use-gestion-tragamonedas';
import { MaquinaTarjeta } from './maquina-tarjeta';
import { OperacionDividido } from './operacion-dividido';
import { PremioDividido } from './premio-dividido';
import { HistorialDividido } from './historial-dividido';
import { AnularMovimientoDividido } from './anular-dividido';

const PILDORA = 'inline-flex h-10 items-center gap-2 rounded-full bg-[#1e1e1e] px-4 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]';

/** Tragamonedas de escritorio: resumen de deuda, una tarjeta por máquina y modales divididos. */
export function TragamonedasEscritorio({ g }: { g: ReturnType<typeof useGestionTragamonedas> }) {
  const { hasPermission } = usePermissions();
  const [premio, setPremio] = useState<{ maquina?: string } | null>(null);
  const gen = g.mapaGeneralesMaquinas as Record<string, GeneralesTragamonedas | undefined>;
  const suma = (k: 'totalDeuda' | 'totalBase' | 'totalExtraccion') => g.maquinasConDocId.reduce((s, m) => s + (gen[m.docId]?.[k] || 0), 0);
  const deuda = suma('totalDeuda');

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Tragamonedas" descripcion="Deuda, base y extracciones de cada máquina." icono={Dices}
        accesos={
          <div className="flex items-center gap-2">
            <Link href="/dashboard/mesas" className={PILDORA}><LayoutGrid className="h-4 w-4 text-sky-400" />Mesas</Link>
            <Link href="/dashboard/ventas" className={PILDORA}><ShoppingCart className="h-4 w-4 text-emerald-400" />Punto de venta</Link>
          </div>
        } />

      {g.isLoading ? (
        <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-sky-400" /></div>
      ) : g.error ? (
        <section className="flex h-[360px] rounded-[22px] bg-[#1e1e1e] p-6">
          <Ilustracion icono={<Dices className="h-9 w-9" />} tono="rose" titulo="Sin acceso" texto="Tu usuario no tiene permiso para operar las máquinas." />
        </section>
      ) : g.maquinasConDocId.length === 0 ? (
        <section className="flex h-[360px] rounded-[22px] bg-[#1e1e1e] p-6">
          <Ilustracion icono={<Dices className="h-9 w-9" />} tono="amber" titulo="No hay máquinas registradas"
            texto={<>Agrégalas en <Link href="/dashboard/configuraciones/tragamonedas" className="font-semibold text-sky-400 hover:underline">Configuraciones</Link>.</>} />
        </section>
      ) : (
        <>
          {/* Resumen: la deuda de todas las máquinas en grande y, a su lado, base y extraído. */}
          <section className="flex items-end justify-between gap-6 rounded-[22px] bg-[#1e1e1e] px-6 py-5">
            <div>
              <p className="text-[13px] text-slate-400">Deuda total con jugadores</p>
              <p className={cn('text-[36px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em]', deuda > 0 ? 'text-rose-400' : 'text-emerald-400')}>
                {deuda > 0 ? qq(deuda) : 'Al día'}
              </p>
            </div>
            <div className="flex gap-8 pb-1">
              {([[Dices, 'text-amber-400', 'Máquinas', String(g.maquinasConDocId.length)], [Landmark, 'text-sky-400', 'Base', qq(suma('totalBase'))], [MinusCircle, 'text-emerald-400', 'Extraído', qq(suma('totalExtraccion'))]] as const).map(([I, c, t, v]) => (
                <div key={t} className="flex items-center gap-2.5">
                  <I className={cn('h-5 w-5', c)} strokeWidth={1.8} />
                  <span className="leading-tight">
                    <span className="block text-[15px] font-bold tabular-nums text-slate-100">{v}</span>
                    <span className="block text-[12px] text-slate-500">{t}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {g.maquinasConDocId.map((m) => (
              <MaquinaTarjeta key={m.docId} m={m} gen={gen[m.docId]} cargando={g.isLoadingGeneralesMaquinas} verHistorial={hasPermission('tragamonedas.historial')}
                onOperar={(t) => g.handleAbrirOperacion(t, m)} onPremio={() => setPremio({ maquina: m.docId })} onHistorial={() => g.setMaquinaSeleccionada(m)} />
            ))}
          </div>
        </>
      )}

      <OperacionDividido op={g.operacionActiva} gen={g.operacionActiva ? gen[g.operacionActiva.maquina.docId] : undefined}
        procesando={g.procesandoOperacion} onCerrar={g.handleCerrarOperacion} onConfirmar={g.handleConfirmarOperacion} />
      {g.sucursalId && g.user && (
        <PremioDividido abierto={!!premio} maquinaInicial={premio?.maquina} maquinas={g.maquinasConDocId} gen={gen}
          sucursalId={g.sucursalId} usuarioId={g.user.uid} onCerrar={() => setPremio(null)} />
      )}
      <HistorialDividido maquina={g.sucursalId ? g.maquinaSeleccionada : null} gen={g.maquinaSeleccionada ? gen[g.maquinaSeleccionada.docId] : undefined}
        sucursalId={g.sucursalId || ''} fechaInicioPeriodo={g.fechaInicioPeriodo} onCerrar={() => g.setMaquinaSeleccionada(null)}
        onAnular={(i) => g.maquinaSeleccionada && g.handleSolicitarAnulacion(i, g.maquinaSeleccionada.docId)} />
      <AnularMovimientoDividido item={g.itemParaAnular} maquina={g.maquinaSeleccionada?.nombre ?? ''} ocupado={g.procesandoAnulacion}
        onCerrar={() => g.setItemParaAnular(null)} onConfirmar={g.handleConfirmarAnulacion} />
    </div>
  );
}
