'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Coins, Dices, Undo2 } from 'lucide-react';
import type { HistorialTragamonedas } from '@/lib/tipos';
import { toDate } from '@/lib/firebase/servicios/utils';
import { qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde, TIPOS } from './piezas-traga';

/** ¿Anular el movimiento? El monto a la izquierda; a la derecha lo que se revierte y que no se deshace. */
export function AnularMovimientoDividido({ item, maquina, ocupado, onCerrar, onConfirmar }: {
  item: HistorialTragamonedas | null; maquina: string; ocupado: boolean; onCerrar: () => void; onConfirmar: () => void;
}) {
  // Se recuerda el último para que el modal no se vacíe mientras se cierra.
  const [ultimo, setUltimo] = useState(item);
  if (item && item !== ultimo) setUltimo(item);
  const i = item ?? ultimo;
  const t = i ? TIPOS[i.tipo] ?? TIPOS.base : TIPOS.base;

  return (
    <Molde open={!!item} onCerrar={onCerrar} ocupado={ocupado} onConfirmar={onConfirmar} tono="rose"
      titulo="Anular" descripcion={maquina} icono={<Undo2 className="h-[22px] w-[22px] text-rose-400" />}
      confirmar="Anular movimiento" iconoConfirmar={<Undo2 className="h-4 w-4 shrink-0" />}
      izquierda={
        <Cifra etiqueta={<span className="inline-flex items-center gap-1.5"><t.I className={`h-4 w-4 ${t.color}`} />{t.texto}</span>}
          valor={qq(i?.monto || 0)} color="text-rose-400" pie={i && format(toDate(i.fecha), "d 'de' MMMM, h:mm a", { locale: es })} />
      }
      derecha={
        <>
          <p className="pr-8 text-[13px] font-medium text-slate-400">Qué pasa</p>
          <ul className="-my-2.5 divide-y divide-[#2e2e2e]">
            <Efecto I={Dices} color="text-amber-400" t="Se revierten los montos de la máquina" d={`La deuda, la base o lo extraído de ${maquina || 'la máquina'} vuelven a como estaban.`} />
            <Efecto I={Coins} color="text-sky-400" t="Se ajusta el inventario de monedas" d="Las monedas del turno se corrigen con el mismo monto." />
            <Efecto I={Undo2} color="text-rose-400" t="No se puede deshacer" d="Si fue un error, habrá que registrar el movimiento de nuevo." />
          </ul>
        </>
      } />
  );
}
