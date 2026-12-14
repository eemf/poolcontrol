'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { registrarPagoPremioTragamonedas } from '@/lib/firebase/servicios';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaPlana, MontoGrande } from '@/components/movil/monto-grande';
import { Segmentado } from '@/components/movil/kit-movil';
import type { TragamonedasConDocId } from '../_hooks/use-gestion-tragamonedas';
import { q } from '@/components/movil/filas';

/**
 * Registrar premio en el teléfono: máquina, Total o Parcial y montos. Mismo servicio que el escritorio; en parcial
 * muestra cuánto queda como deuda de la máquina antes de registrar.
 */
export function PremioMovil({ abierto, onCerrar, maquinas, generales, sucursalId, usuarioId, maquinaInicial }: {
  abierto: boolean;
  onCerrar: () => void;
  maquinas: TragamonedasConDocId[];
  generales: Record<string, GeneralesTragamonedas | undefined>;
  sucursalId: string;
  usuarioId: string;
  maquinaInicial?: string;
}) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [maquinaId, setMaquinaId] = useState('');
  const [tipo, setTipo] = useState<'Total' | 'Parcial'>('Total');
  const [total, setTotal] = useState<number | ''>('');
  const [pagado, setPagado] = useState('');
  const [cargando, setCargando] = useState(false);
  const [clave, setClave] = useState(0);

  const elegida = maquinaId || maquinaInicial || (maquinas.length === 1 ? maquinas[0].docId : '');
  const totalN = Number(total) || 0, pagadoN = Number(pagado) || 0;
  const parcial = tipo === 'Parcial';
  const error = parcial && pagado !== '' && pagadoN > totalN ? 'Lo pagado no puede pasar del premio.' : '';
  const listo = !!elegida && totalN > 0 && (!parcial || (pagado !== '' && !error));
  const maquina = maquinas.find((m) => m.docId === elegida);

  const cerrar = () => {
    setMaquinaId(''); setTipo('Total'); setTotal(''); setPagado(''); setClave((k) => k + 1);
    onCerrar();
  };

  const registrar = async () => {
    if (!firestore || !listo || cargando) return;
    setCargando(true);
    try {
      await registrarPagoPremioTragamonedas(
        firestore, sucursalId,
        parcial ? { maquinaId: elegida, tipoPago: 'parcial', montoTotal: totalN, montoPagado: pagadoN } : { maquinaId: elegida, tipoPago: 'total', monto: totalN },
        usuarioId,
      );
      toast({
        title: parcial ? 'Premio parcial registrado' : 'Premio registrado',
        description: parcial ? `Se pagaron ${q(pagadoN)} de ${q(totalN)} en ${maquina?.nombre}; la deuda se actualizó.` : `${q(totalN)} en ${maquina?.nombre}.`,
      });
      cerrar();
    } catch (e: any) {
      toast({ title: 'No se pudo registrar el premio', description: e?.message || 'Intente de nuevo.', variant: 'destructive' });
    } finally {
      setCargando(false);
    }
  };

  const deuda = generales[elegida]?.totalDeuda || 0;
  const pct = totalN > 0 ? Math.min(100, (pagadoN / totalN) * 100) : 0;

  return (
    <HojaMovil
      open={abierto}
      onOpenChange={(o) => !o && cerrar()}
      bloqueada={cargando}
      titulo="Premio"
      sub={maquina?.nombre ?? 'Elija la máquina'}
      accion={{ texto: listo ? `Pagar ${q(parcial ? pagadoN : totalN)}` : 'Escriba el monto', onClick: registrar, cargando, deshabilitada: !listo }}
    >
      <div className="space-y-5" key={clave}>
        {/* Solo se elige máquina si la hoja no se abrió desde una. */}
        {!maquinaInicial && maquinas.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {maquinas.map((m) => (
              <button key={m.docId} type="button" aria-pressed={m.docId === elegida} onClick={() => setMaquinaId(m.docId)}
                className={cn('h-9 px-4 rounded-full text-[14px] font-semibold transition', m.docId === elegida ? 'bg-[#14284B] text-white' : 'bg-[#F1F4F8] active:bg-[#E3E8F0]')}>
                {m.nombre}
              </button>
            ))}
          </div>
        )}

        <Segmentado opciones={['Total', 'Parcial']} valor={tipo} onChange={(v) => setTipo(v as 'Total' | 'Parcial')} />

        <MontoGrande etiqueta={parcial ? 'Premio ganado' : 'Premio a pagar'} valor={total} onCambio={setTotal} onListo={parcial ? undefined : registrar} tono="#B26A00" />

        {parcial && (
          <section className="space-y-3">
            <label className="flex items-center justify-between gap-3 h-12 rounded-full bg-[#F1F4F8] pl-5 pr-2">
              <span className="text-[15px] text-[#5A6B85]">Se paga ahora</span>
              <span className="flex items-baseline gap-0.5 text-[17px] font-extrabold">
                <span className="text-[#8A97AB]">Q</span>
                <input inputMode="decimal" value={pagado} placeholder="0.00" aria-label="Se paga ahora"
                  onChange={(e) => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (/^\d*\.?\d{0,2}$/.test(t)) setPagado(t); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') registrar(); }}
                  className="w-24 bg-transparent outline-none text-right tabular-nums placeholder:text-[#C5CFDD] pr-3" />
              </span>
            </label>
            <div>
              <div className="h-2.5 rounded-full bg-[#EEF1F6] overflow-hidden">
                <div className={cn('h-full rounded-full transition-[width] duration-300', error ? 'bg-[#C0392B]' : 'bg-[#B26A00]')} style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between text-[13px] tabular-nums">
                <span className="text-[#5A6B85]">Paga {Math.round(pct)} %</span>
                <span className={error ? 'text-[#C0392B] font-semibold' : 'text-[#C0392B]'}>{error || `Queda de deuda ${q(Math.max(0, totalN - pagadoN))}`}</span>
              </div>
            </div>
          </section>
        )}

        {maquina && (
          <section>
            <FilaPlana t="Deuda actual de la máquina" v={deuda > 0 ? q(deuda) : 'Al día'} clase={deuda > 0 ? 'text-[#C0392B]' : 'text-[#1F8A4C]'} />
            <p className="text-[12.5px] text-[#8A97AB] leading-snug">{parcial ? 'Lo que no se paga ahora queda como deuda de la máquina.' : 'El premio se paga completo ahora.'}</p>
          </section>
        )}
      </div>
    </HojaMovil>
  );
}
