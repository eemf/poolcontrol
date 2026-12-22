'use client';

import { useState } from 'react';
import { CheckCircle2, Coins, Landmark, MinusCircle, Wallet } from 'lucide-react';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { GeneralesTragamonedas } from '@/lib/tipos';
import type { OperacionMaquinaActiva } from '@/app/dashboard/gestion-tragamonedas/_hooks/use-gestion-tragamonedas';
import { Efecto, Fila, Molde, MontoGrande } from './piezas-traga';

/** Cargar base o registrar extracción: a la izquierda el monto y lo que tiene la máquina; a la derecha el campo y qué pasa. */
export function OperacionDividido({ op, gen, procesando, onCerrar, onConfirmar }: {
  op: OperacionMaquinaActiva | null; gen?: GeneralesTragamonedas; procesando: boolean; onCerrar: () => void; onConfirmar: (monto: number) => Promise<void>;
}) {
  const [monto, setMonto] = useState('');
  // Se recuerda la última operación para que el modal no se vacíe mientras se cierra.
  const [ultima, setUltima] = useState(op);
  if (op && op !== ultima) { setUltima(op); setMonto(''); }
  const o = op ?? ultima;
  const base = o?.tipo === 'base';
  const color = base ? 'text-sky-400' : 'text-emerald-400';
  const n = Number(monto) || 0;
  const deuda = gen?.totalDeuda || 0;
  const confirmar = () => { if (n > 0 && !procesando) onConfirmar(n); };

  return (
    <Molde open={!!op} onCerrar={onCerrar} ocupado={procesando} onConfirmar={confirmar} listo={n > 0}
      tono={base ? 'sky' : 'emerald'} titulo={base ? 'Cargar base' : 'Extracción'} descripcion={o?.maquina.nombre}
      icono={base ? <Landmark className="h-[22px] w-[22px] text-sky-400" /> : <MinusCircle className="h-[22px] w-[22px] text-emerald-400" />}
      confirmar={n > 0 ? `${base ? 'Cargar' : 'Registrar'} ${qq(n)}` : 'Escribe el monto'} iconoConfirmar={<CheckCircle2 className="h-4 w-4 shrink-0" />}
      izquierda={
        <MontoGrande key={String(!!op) + o?.tipo + o?.maquina.docId} etiqueta={base ? 'Monto de la base' : 'Monedas que se sacan'}
          valor={monto} onCambio={setMonto} onListo={confirmar} color={color} />
      }
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">Lo que tiene la máquina</p>
          <ul className="-mt-2 divide-y divide-[#2e2e2e]">
            <Fila I={Wallet} color="text-rose-400" t="Deuda" v={deuda > 0 ? qq(deuda) : 'Al día'} clase={deuda > 0 ? 'text-rose-400' : 'text-emerald-400'} />
            <Fila I={Landmark} color="text-sky-400" t="Base" v={qq(gen?.totalBase || 0)} />
            <Fila I={MinusCircle} color="text-emerald-400" t="Extraído" v={qq(gen?.totalExtraccion || 0)} />
          </ul>
          <ul className="rounded-2xl bg-[#252526] px-4 py-1">
            {base
              ? <Efecto I={Coins} color="text-amber-400" t="Sale del inventario de monedas" d="La base se descuenta de las monedas del turno y queda cargada en la máquina." />
              : <Efecto I={Coins} color="text-emerald-400" t="Salda la deuda y la base" d="Las monedas que se sacan se usan para saldar la deuda y la base de la máquina." />}
          </ul>
        </>
      } />
  );
}
