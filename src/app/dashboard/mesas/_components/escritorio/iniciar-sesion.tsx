'use client';

import { Dices, Gamepad2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { q, type M } from './comun';
import { precioTarifa } from './cuenta-panel';
import { Botones, CobrarAhora, DURACIONES, etiqueta, Extras, Fichas, IconoEstacion, Modo, Titulo, useInicio, type Inicio } from './iniciar-piezas';
import { InicioLateral, InicioTarifario } from './iniciar-sesion-2';

export type EstiloInicio = 'sencillo' | 'dividido' | 'lateral' | 'tarifario';

/** A · Sencillo: una sola superficie, modo en segmentado, duración en fichas y resumen tras una línea punteada. */
function InicioSencillo({ i }: { i: Inicio }) {
  return (
    <Dialog open={i.abierto} onOpenChange={i.cambiar}>
      <DialogContent disableClose={i.enviando} className="max-w-[440px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="space-y-5 p-6 pb-4">
          <div className="flex items-center gap-3 pr-8">
            <IconoEstacion i={i} />
            <div className="min-w-0">
              <DialogTitle className="text-[20px] font-bold leading-tight text-slate-50">{i.nombre}</DialogTitle>
              <DialogDescription className="truncate text-[13px] text-slate-400">{i.detalle}</DialogDescription>
            </div>
          </div>
          <div>
            <Modo i={i} />
            <p className="mt-2 px-1 text-[12.5px] text-slate-500">{i.definido ? 'Cuenta hacia atrás y avisa cuando se acaba.' : 'Cuenta hacia arriba; se cobra lo jugado al finalizar.'}</p>
          </div>
          {i.definido && (
            <div>
              <Titulo>Duración</Titulo>
              <Fichas columnas={4} opciones={DURACIONES} valor={i.m.selectedInterval} onChange={i.m.setSelectedInterval} texto={etiqueta} />
              <div className="mt-3 px-1"><CobrarAhora i={i} /></div>
            </div>
          )}
          <Extras i={i} />
          <div className="flex items-baseline justify-between border-t border-dashed border-[#2e2e2e] pt-3 text-[13.5px]">
            <span className="text-slate-400">{i.definido ? `Termina cerca de las ${i.fin}` : 'Se cobra al finalizar'}</span>
            {i.definido && <span className="text-[18px] font-bold tabular-nums text-slate-50">{q(i.costo)}</span>}
          </div>
        </div>
        <Botones i={i} className="px-6 pb-6" />
      </DialogContent>
    </Dialog>
  );
}

/** B · Dividido: a la izquierda un resumen grande (duración, hora de fin y monto); a la derecha las opciones. */
function InicioDividido({ i }: { i: Inicio }) {
  const I = i.consola ? Gamepad2 : Dices;
  return (
    <Dialog open={i.abierto} onOpenChange={i.cambiar}>
      <DialogContent disableClose={i.enviando} className="max-w-[760px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col items-center justify-center gap-4 bg-[#252526] p-6 text-center">
            <div>
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50">
                <I className="h-[22px] w-[22px] shrink-0 text-emerald-400" strokeWidth={2} />{i.nombre}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{i.detalle}</DialogDescription>
              <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-400"><span className="h-2 w-2 rounded-full bg-emerald-400" />Disponible</p>
            </div>
            <div className="grid h-36 w-36 place-items-center rounded-full border-[6px] border-sky-500/70">
              <div className="leading-tight">
                <p className="text-[26px] font-extrabold tracking-[-0.03em] text-slate-50">{i.definido ? etiqueta(i.m.selectedInterval) : '∞'}</p>
                <p className="text-[12px] text-slate-400">{i.definido ? `hasta ${i.fin}` : 'Tiempo libre'}</p>
              </div>
            </div>
            <div>
              <p className="text-[12.5px] text-slate-400">{i.definido ? (i.m.pagadoDeContado ? 'Se cobra ahora' : 'Se cobra al finalizar') : 'Se cobra lo jugado'}</p>
              <p className={i.definido ? 'text-[28px] font-extrabold tabular-nums tracking-[-0.03em] text-slate-50' : 'text-[16px] font-bold text-slate-50'}>{i.definido ? q(i.costo) : precioTarifa(i.tarifa)}</p>
            </div>
          </aside>
          <div className="flex flex-col gap-5 p-6">
            <div className="pr-8"><Titulo>Modo de juego</Titulo><Modo i={i} /></div>
            {i.definido && <div><Titulo>Duración</Titulo><Fichas columnas={4} opciones={DURACIONES} valor={i.m.selectedInterval} onChange={i.m.setSelectedInterval} texto={etiqueta} /></div>}
            {i.definido && <CobrarAhora i={i} />}
            <Extras i={i} />
            <Botones i={i} className="mt-auto pt-2" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Modal de inicio de pruebas en el diseño elegido. */
export function IniciarSesion({ m, estilo = 'sencillo' }: { m: M; estilo?: EstiloInicio }) {
  const i = useInicio(m);
  if (!i.mesa) return null;
  if (estilo === 'dividido') return <InicioDividido i={i} />;
  if (estilo === 'lateral') return <InicioLateral i={i} />;
  if (estilo === 'tarifario') return <InicioTarifario i={i} />;
  return <InicioSencillo i={i} />;
}
