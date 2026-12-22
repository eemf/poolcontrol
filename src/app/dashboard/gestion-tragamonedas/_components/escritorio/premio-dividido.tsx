'use client';

import { useState } from 'react';
import { Award, CheckCircle2, Trophy, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { registrarPagoPremioTragamonedas } from '@/lib/firebase/servicios';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { TragamonedasConDocId } from '@/app/dashboard/gestion-tragamonedas/_hooks/use-gestion-tragamonedas';
import { CampoMonto, Fila, Molde, MontoGrande } from './piezas-traga';

/**
 * Registrar premio: a la izquierda el premio en grande y cómo queda; a la derecha la máquina,
 * Total o Parcial y los campos. Mismo servicio que la página real.
 */
export function PremioDividido({ abierto, maquinaInicial, maquinas, gen, sucursalId, usuarioId, onCerrar }: {
  abierto: boolean; maquinaInicial?: string; maquinas: TragamonedasConDocId[]; gen: Record<string, GeneralesTragamonedas | undefined>;
  sucursalId: string; usuarioId: string; onCerrar: () => void;
}) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [maquinaId, setMaquinaId] = useState('');
  const [parcial, setParcial] = useState(false);
  const [total, setTotal] = useState('');
  const [pagado, setPagado] = useState('');
  const [cargando, setCargando] = useState(false);

  const elegida = maquinaId || maquinaInicial || (maquinas.length === 1 ? maquinas[0].docId : '');
  const totalN = Number(total) || 0, pagadoN = Number(pagado) || 0;
  const error = parcial && pagado !== '' && pagadoN > totalN;
  const listo = !!elegida && totalN > 0 && (!parcial || (pagado !== '' && !error));
  const deudaActual = gen[elegida]?.totalDeuda || 0;
  const queda = parcial ? Math.max(totalN - pagadoN, 0) : 0;

  const cerrar = () => { setMaquinaId(''); setParcial(false); setTotal(''); setPagado(''); onCerrar(); };
  const registrar = async () => {
    if (!firestore || !listo || cargando) return;
    setCargando(true);
    try {
      await registrarPagoPremioTragamonedas(firestore, sucursalId,
        parcial ? { maquinaId: elegida, tipoPago: 'parcial', montoTotal: totalN, montoPagado: pagadoN } : { maquinaId: elegida, tipoPago: 'total', monto: totalN },
        usuarioId);
      toast({ title: parcial ? 'Premio parcial registrado' : 'Premio registrado', description: parcial ? `Quedan ${qq(totalN - pagadoN)} como deuda de la máquina.` : `Premio de ${qq(totalN)} registrado.` });
      setCargando(false);
      cerrar();
    } catch (e: unknown) {
      setCargando(false);
      toast({ title: 'No se pudo registrar el premio', description: e instanceof Error ? e.message : 'Intenta de nuevo.', variant: 'destructive' });
    }
  };

  return (
    <Molde open={abierto} onCerrar={cerrar} ocupado={cargando} onConfirmar={registrar} listo={listo} tono="amber"
      titulo="Registrar premio" descripcion={maquinas.find((m) => m.docId === elegida)?.nombre ?? 'Elige la máquina'}
      icono={<Trophy className="h-[22px] w-[22px] text-amber-400" />}
      confirmar={totalN > 0 ? `Registrar ${qq(parcial ? pagadoN : totalN)}` : 'Escribe el premio'} iconoConfirmar={<Award className="h-4 w-4 shrink-0" />}
      izquierda={
        <div className="space-y-4">
          <MontoGrande key={String(abierto)} etiqueta="Monto del premio" valor={total} onCambio={setTotal} onListo={registrar} color="text-amber-400" />
          <div role="tablist" className="grid h-10 grid-cols-2 gap-1 rounded-full border border-[#2e2e2e] bg-[#1e1e1e] p-1">
            {([[false, 'Total'], [true, 'Parcial']] as const).map(([p, t]) => (
              <button key={t} role="tab" type="button" aria-selected={parcial === p} onClick={() => setParcial(p)}
                className={cn('rounded-full text-[13.5px] font-semibold', parcial === p ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200')}>{t}</button>
            ))}
          </div>
        </div>
      }
      derecha={
        <>
          {maquinas.length > 1 && (
            <div>
              <p className="mb-1.5 text-[13px] text-slate-400">Máquina</p>
              <div className="flex max-h-[96px] flex-wrap gap-2 overflow-y-auto pr-8 hide-scrollbar">
                {maquinas.map((m) => (
                  <button key={m.docId} type="button" onClick={() => setMaquinaId(m.docId)}
                    className={cn('h-9 rounded-full px-4 text-[13.5px] font-semibold transition-colors', m.docId === elegida ? 'bg-amber-500 text-slate-950' : 'bg-[#252526] text-slate-200 hover:bg-[#313131]')}>
                    {m.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}
          {parcial && (
            <div className={cn(maquinas.length <= 1 && 'pr-8')}>
              <CampoMonto etiqueta="Se paga ahora" valor={pagado} onCambio={setPagado} onListo={registrar} color="text-emerald-400" error={error} />
              {error && <p className="mt-1.5 px-1 text-[12.5px] text-rose-400">Lo pagado no puede pasar del premio.</p>}
            </div>
          )}
          <div>
            <p className={cn('text-[13px] font-medium text-slate-400', maquinas.length <= 1 && !parcial && 'pr-8')}>Cómo queda</p>
            <ul className="divide-y divide-[#2e2e2e]">
              <Fila I={CheckCircle2} color="text-emerald-400" t="Se paga ahora" v={qq(parcial ? pagadoN : totalN)} />
              <Fila I={Wallet} color="text-rose-400" t="Queda como deuda" v={qq(queda)} clase={queda > 0 ? 'text-rose-400' : undefined} />
              <Fila I={Trophy} color="text-amber-400" t="Deuda de la máquina" v={deudaActual + queda > 0 ? qq(deudaActual + queda) : 'Al día'}
                clase={deudaActual + queda > 0 ? 'text-rose-400' : 'text-emerald-400'} />
            </ul>
          </div>
        </>
      } />
  );
}
