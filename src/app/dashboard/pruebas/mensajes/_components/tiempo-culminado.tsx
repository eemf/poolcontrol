'use client';

import type { ReactNode } from 'react';
import { Check, Timer } from 'lucide-react';
import { Principal } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { TiempoCulminado } from '@/app/dashboard/_components/tiempo-culminado';

/** Datos de ejemplo: la mesa ya los guarda (número, hora de inicio y tiempo definido). */
const MESA = { nombre: 'Mesa #1', numero: 1, tiempo: '1 h 30 min', inicio: '8:10 p. m.', fin: '9:40 p. m.' };
const nada = () => {};
const MARCO = 'w-full rounded-[22px] border border-[#2e2e2e] bg-[#1e1e1e] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.6)]';
const Entendido = ({ className }: { className?: string }) => <Principal onClick={nada} className={className}><Check className="h-4 w-4" />Entendido</Principal>;

/** El mensaje como era antes. */
function Actual() {
  return (
    <div className="w-full max-w-sm space-y-4 rounded-lg border border-[#2e2e2e] bg-[#1e1e1e] p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-400"><Timer className="h-5 w-5" /></span>
        <div>
          <p className="text-base font-bold leading-tight text-slate-100">¡Tiempo Culminado!</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">El tiempo para la sesión de juego de la <strong className="font-semibold text-slate-100">{MESA.nombre}</strong> ha finalizado.</p>
        </div>
      </div>
      <div className="flex justify-end"><Principal onClick={nada} className="h-9 px-6 text-xs"><Check className="h-3.5 w-3.5" />Entendido</Principal></div>
    </div>
  );
}

/** B · Bola: el número de la mesa en una bola de billar, con el horario al lado. */
function Bola() {
  return (
    <div className={`${MARCO} max-w-[420px] p-5`}>
      <div className="flex items-center gap-5">
        <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full" style={{ background: 'radial-gradient(circle at 34% 28%, #FCD34D, #F59E0B 45%, #B45309)' }}>
          <span className="grid h-12 w-12 place-items-center rounded-full text-[24px] font-bold tabular-nums" style={{ background: '#ffffff', color: '#0f172a' }}>{MESA.numero}</span>
        </span>
        <div className="min-w-0">
          <p className="text-[20px] font-bold leading-tight text-slate-50">Tiempo culminado</p>
          <p className="mt-1 text-[14px] text-slate-300">{MESA.nombre}</p>
          <p className="mt-2 text-[13px] tabular-nums text-slate-400">{MESA.inicio} a {MESA.fin}<br />{MESA.tiempo} de juego</p>
        </div>
      </div>
      <Entendido className="mt-5 w-full" />
    </div>
  );
}

/** C · Aviso: el mismo diseño de los mensajes de sistema, con la línea ámbar completa. */
function Aviso() {
  return (
    <div className={`${MARCO} max-w-[460px] overflow-hidden`}>
      <div className="flex items-center gap-4 p-5">
        <Timer className="h-9 w-9 shrink-0 text-amber-400" strokeWidth={1.7} />
        <div className="min-w-0 flex-1 leading-snug">
          <p className="text-[16px] font-bold text-slate-50">Tiempo culminado en {MESA.nombre}</p>
          <p className="mt-0.5 text-[13px] text-slate-400">Terminaron sus {MESA.tiempo} de juego.</p>
        </div>
        <Entendido className="shrink-0" />
      </div>
      <div className="h-1 bg-amber-400" />
    </div>
  );
}

function Caja({ titulo, nota, children }: { titulo: string; nota: string; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-[22px] bg-[#1e1e1e] p-5">
      <p className="text-[15px] font-bold text-slate-100">{titulo}</p>
      <p className="mb-4 text-[13px] text-slate-400">{nota}</p>
      <div className="grid min-h-[320px] flex-1 place-items-center rounded-[18px] bg-[#121212] p-6">{children}</div>
    </section>
  );
}

/** Pruebas: el mensaje de tiempo culminado anterior y tres variantes. */
export function PruebaTiempoCulminado() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Caja titulo="Tiempo culminado · Anterior" nota="El mensaje que aparecía al terminar el tiempo definido de una mesa."><Actual /></Caja>
      <Caja titulo="Variante A · Mesa en grande (aplicada)" nota="Todo centrado y la mesa en letras grandes, para leerla de lejos."><TiempoCulminado nombre={MESA.nombre} segundos={5400} inicio={new Date(2026, 11, 22, 20, 10)} onAceptar={nada} /></Caja>
      <Caja titulo="Variante B · Bola de billar" nota="El número de la mesa en una bola, con el horario y el tiempo jugado."><Bola /></Caja>
      <Caja titulo="Variante C · Como los avisos" nota="Compacto, con el mismo estilo de los mensajes de sistema."><Aviso /></Caja>
    </div>
  );
}
