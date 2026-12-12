'use client';

import React, { useState } from 'react';
import { Trophy } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { registrarPagoPremioTragamonedas } from '@/lib/firebase/servicios';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { Segmentado } from '@/components/movil/kit-movil';
import type { TragamonedasConDocId } from '../_hooks/use-gestion-tragamonedas';
import { FilaDato, FilaEleccion, FilaMonto, GRUPO, q } from '@/components/movil/filas';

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
  const [pagado, setPagado] = useState<number | ''>('');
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

  return (
    <HojaMovil
      open={abierto}
      onOpenChange={(o) => !o && cerrar()}
      bloqueada={cargando}
      icono={Trophy}
      titulo="Registrar premio"
      sub="Pago de premios a jugadores"
      accion={{ texto: listo ? `Registrar premio ${q(parcial ? pagadoN : totalN)}` : 'Complete los datos', onClick: registrar, cargando, deshabilitada: !listo }}
    >
      <Seccion titulo="Máquina">
        <div className={GRUPO}>
          {maquinas.map((m) => {
            const deuda = generales[m.docId]?.totalDeuda || 0;
            return (
              <FilaEleccion key={m.docId} titulo={m.nombre} activo={m.docId === elegida} onClick={() => setMaquinaId(m.docId)}
                sub={deuda > 0 ? `Debe ${q(deuda)}` : 'Sin deuda'} subClase={deuda > 0 ? 'text-[#C0392B]' : undefined} />
            );
          })}
        </div>
      </Seccion>

      <Seccion titulo="Pago" ayuda={error || (parcial ? 'Lo que no se paga ahora queda como deuda de la máquina.' : 'El premio se paga completo ahora.')}>
        <div className="space-y-3" key={clave}>
          <Segmentado opciones={['Total', 'Parcial']} valor={tipo} onChange={(v) => setTipo(v as 'Total' | 'Parcial')} />
          <div className={GRUPO}>
            <FilaMonto etiqueta={parcial ? 'Premio' : 'Monto del premio'} valor={total} onCambio={setTotal} onListo={parcial ? undefined : registrar} />
            {parcial && <FilaMonto etiqueta="Se paga ahora" valor={pagado} onCambio={setPagado} onListo={registrar} />}
            {parcial && <FilaDato etiqueta="Queda debiendo" valor={error ? '—' : q(Math.max(0, totalN - pagadoN))} clase={error ? 'text-[#C0392B]' : 'text-[#B26A00]'} />}
          </div>
        </div>
      </Seccion>
    </HojaMovil>
  );
}
