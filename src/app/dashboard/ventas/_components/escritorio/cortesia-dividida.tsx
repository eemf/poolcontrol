'use client';

import { useState } from 'react';
import { Gift, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Venta } from '@/lib/tipos';
import { BLANCO, Ilustracion, Principal, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Inicial, Marca } from './traslado-cuenta-dividido';
import type { V } from './comun';

type D = V['dialogsProps'];

/** Contenido de la cortesía; vive dentro del diálogo, así su estado se reinicia cada vez que se abre. */
function Contenido({ d, venta }: { d: D; venta: Venta }) {
  const { state: s, actions: a } = d;
  const [enviando, setEnviando] = useState(false);
  const cuentas = a.cuentasDelClienteConSaldo(venta.clienteId);
  const varias = cuentas.length > 1;
  const [todas, setTodas] = useState(false);
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(cuentas.map((c) => c.id)));
  const elegidas = varias && todas ? cuentas.filter((c) => marcadas.has(c.id)) : [venta];
  const monto = elegidas.reduce((t, c) => t + (c.saldo || 0), 0);
  const listo = s.pinConsumo.length === 4 && elegidas.length > 0;
  const ocupado = enviando || s.procesandoGuardado;
  const alternar = (id: string) => setMarcadas((m) => { const n = new Set(m); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const confirmar = async () => { if (!listo || ocupado) return; setEnviando(true); try { await a.confirmarConsumoInterno(elegidas.map((c) => c.id)); } finally { setEnviando(false); } };
  const opciones = [{ id: false, t: 'Esta cuenta' }, { id: true, t: `Todas sus cuentas · ${cuentas.length}` }];

  return (
    <div className="grid grid-cols-[260px_minmax(0,1fr)]">
      <aside className="flex h-[400px] flex-col gap-4 bg-[#252526] p-6">
        <div className="text-center">
          <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><Gift className="h-[22px] w-[22px] text-violet-400" />Cortesía</DialogTitle>
          <DialogDescription className="mt-0.5 text-[13px] text-slate-400">Consumo interno con PIN</DialogDescription>
        </div>
        <div className="flex items-center gap-3">
          <Inicial n={venta.nombreCliente} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[12px] text-slate-500">Autoriza</p>
            <p className="truncate text-[14px] font-bold text-slate-50">{venta.nombreCliente} <span className="font-medium text-slate-500">#{venta.idVenta}</span></p>
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-center text-center">
          <p className="text-[13px] text-slate-400">Monto en cortesía</p>
          <p className="text-[38px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-violet-300">{qq(monto)}</p>
          <p className="text-[12.5px] text-slate-500">{elegidas.length > 1 ? `${elegidas.length} cuentas` : '1 cuenta'}</p>
        </div>
        <div className="flex flex-col items-center gap-2 border-t border-dashed border-[#2e2e2e] pt-4">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-slate-400"><ShieldCheck className="h-4 w-4 text-violet-400" />PIN de autorización</p>
          <input id="pin-consumo" type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={4} autoFocus value={s.pinConsumo}
            onChange={(e) => a.setPinConsumo(e.target.value.replace(/\D/g, '').slice(0, 4))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); confirmar(); } }}
            aria-label="PIN de autorización" placeholder="••••"
            className="h-14 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] text-center text-[26px] font-bold tracking-[0.5em] text-slate-50 placeholder:text-slate-600 focus:border-violet-500 focus:outline-none" />
        </div>
      </aside>

      <div className="flex h-[400px] min-w-0 flex-col gap-4 p-6">
        {varias ? (
          <>
            <div>
              <p className="mb-2 pr-8 text-[13px] font-medium text-slate-400">Qué se liquida</p>
              <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
                {opciones.map((o) => (
                  <button key={o.t} role="tab" type="button" aria-selected={todas === o.id} onClick={() => setTodas(o.id)} style={todas === o.id ? BLANCO : undefined}
                    className={cn('h-9 rounded-full text-[13px] font-semibold transition-colors', todas === o.id ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{o.t}</button>
                ))}
              </div>
            </div>
            {todas ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-[13px] text-slate-400">Cuentas · {elegidas.length} de {cuentas.length}</p>
                  <button type="button" onClick={() => setMarcadas(new Set(elegidas.length === cuentas.length ? [] : cuentas.map((c) => c.id)))} className="rounded-full px-2.5 py-1 text-[12.5px] font-semibold text-sky-400 hover:bg-[#252526]">
                    {elegidas.length === cuentas.length ? 'Quitar todas' : 'Elegir todas'}
                  </button>
                </div>
                <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
                  {cuentas.map((c) => {
                    const si = marcadas.has(c.id);
                    return (
                      <li key={c.id}>
                        <button type="button" role="checkbox" aria-checked={si} onClick={() => alternar(c.id)} className={cn('flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-[#252526]', !si && 'opacity-60')}>
                          <Marca on={si} />
                          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-slate-100">Venta #{c.idVenta}<span className="font-normal text-slate-500">{c.id === venta.id ? ' · esta' : ''}{c.estado === 'credito' ? ' · crédito' : ''}</span></span>
                          <span className={cn('text-[14px] font-bold tabular-nums', si ? 'text-slate-100' : 'text-slate-500 line-through')}>{qq(c.saldo || 0)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : <Ilustracion tono="violet" icono={<Gift className="h-9 w-9" />} titulo={`Cortesía para ${venta.nombreCliente}`}
            texto={`${elegidas.length > 1 ? 'Las cuentas elegidas quedan liquidadas' : 'La cuenta queda liquidada'} como consumo interno. No entra dinero a caja.${varias ? ` Tiene ${cuentas.length} cuentas con saldo; en «Todas sus cuentas» puedes liquidarlas de una vez.` : ''}`} />}
          </>
        ) : <Ilustracion tono="violet" icono={<Gift className="h-9 w-9" />} titulo={`Cortesía para ${venta.nombreCliente}`}
            texto={`${elegidas.length > 1 ? 'Las cuentas elegidas quedan liquidadas' : 'La cuenta queda liquidada'} como consumo interno. No entra dinero a caja.${varias ? ` Tiene ${cuentas.length} cuentas con saldo; en «Todas sus cuentas» puedes liquidarlas de una vez.` : ''}`} />}

        <div className="flex gap-2">
          <Secundario onClick={() => a.setDialogoConsumoInternoAbierto(false)} disabled={ocupado}>Cancelar</Secundario>
          <Principal onClick={confirmar} disabled={!listo || ocupado} cargando={ocupado} className="min-w-0 flex-1">
            {!ocupado && <Gift className="h-4 w-4 shrink-0" />}<span className="truncate">{s.pinConsumo.length < 4 ? 'Escribe el PIN' : `Liquidar ${qq(monto)} como cortesía`}</span>
          </Principal>
        </div>
      </div>
    </div>
  );
}

/** Cortesía en estilo «Dividido»: a la izquierda quién autoriza y cuánto; a la derecha qué cuentas y el PIN. */
export function CortesiaDividida(d: D) {
  const { state: s, actions: a } = d;
  const venta = s.ventaParaConsumo;
  return (
    <Dialog open={s.dialogoConsumoInternoAbierto && !!venta} onOpenChange={(o) => !s.procesandoGuardado && a.setDialogoConsumoInternoAbierto(o)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[700px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        {venta && <Contenido d={d} venta={venta} />}
      </DialogContent>
    </Dialog>
  );
}
