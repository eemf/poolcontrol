'use client';

import { Check, Coins, User, UserRoundPlus } from 'lucide-react';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { cn } from '@/lib/utils';
import type { TipoPagoAnticipadoMesa } from '@/lib/firebase/servicios/mesas';
import type { BillingDialogProps } from '../billing-dialog';
import { BLANCO, Ilustracion, PagoTarjetaEfectivo, Principal, qq, Secundario } from './cobro-piezas';

type P = { p: BillingDialogProps };
const Nota = ({ children }: { children: string }) => <p className="text-[13px] leading-snug text-slate-400">{children}</p>;

/** Rápido: cobra todo y libera la estación. */
export function PestanaRapido({ p, onTarjeta }: P & { onTarjeta: () => void }) {
  return (
    <>
      <Ilustracion tono="emerald" icono={<Coins className="h-9 w-9" />} titulo={<>Cobro completo · {qq(p.totalAPagarModal)}</>}
        texto={<>Al cobrar, {p.tableToCharge?.tipoDeMesa === 'Consola' ? 'la consola' : 'la mesa'} queda libre para el siguiente juego. Elige cómo paga el cliente.</>} />
      <div><PagoTarjetaEfectivo monto={p.totalAPagarModal} onTarjeta={onTarjeta} onEfectivo={() => p.onProcederConPago('Efectivo')} onCancelar={() => p.onOpenChange(false)} ocupado={p.processingCharge} /></div>
    </>
  );
}

/** A cuenta: el total se carga a la cuenta de un cliente (se puede crear ahí mismo). */
export function PestanaCuenta({ p, enviando, setEnviando }: P & { enviando: boolean; setEnviando: (v: boolean) => void }) {
  const mesa = p.tableToCharge;
  const ocupado = p.processingCharge || enviando;
  return (
    <>
      <div className="space-y-2">
        <Nota>Busca al cliente o escribe un nombre nuevo para crearlo.</Nota>
        <AutocompleteInput ref={p.clienteInputRef} options={p.clientesOptions} value={mesa?.clienteId || ''} disabled={ocupado}
          onValueChange={(v) => mesa && p.setTableToCharge({ ...mesa, clienteId: v, nombreCliente: p.clientesOptions.find((o) => o.value === v)?.label || '' })}
          placeholder="Buscar o crear cliente…" onCreateNew={p.manejarCrearCliente} onFocus={(e) => e.target.select()} />
      </div>
      {mesa?.clienteId ? (
        <Ilustracion compacto icono={<span className="text-[24px] font-extrabold">{(mesa.nombreCliente || '?').trim().charAt(0).toUpperCase()}</span>}
          titulo={mesa.nombreCliente} texto={<>Se cargan {qq(p.totalAPagarModal)} a su cuenta y la estación queda libre.</>} />
      ) : (
        <Ilustracion compacto icono={<UserRoundPlus className="h-7 w-7" />} titulo="Elige un cliente"
          texto="El total se suma a su saldo pendiente y la estación queda libre." />
      )}
      <div className="flex gap-2">
        <Secundario onClick={() => p.onOpenChange(false)} disabled={ocupado}>Cancelar</Secundario>
        <Principal className="flex-1" disabled={ocupado || !mesa?.clienteId} cargando={ocupado}
          onClick={() => { if (!mesa?.clienteId || ocupado) return; setEnviando(true); p.onPasarACuenta(mesa.clienteId); }}>
          Añadir {qq(p.totalAPagarModal)} a la cuenta
        </Principal>
      </div>
    </>
  );
}

/** Dividir: se elige entre cuántas personas y se cobra parte por parte (efectivo, tarjeta o a cuenta). */
export function PestanaDividir({ p, onTarjeta, enviando, setEnviando }: P & { onTarjeta: () => void; enviando: boolean; setEnviando: (v: boolean) => void }) {
  if (p.currentDivisionStep === null) {
    return (
      <>
        <Nota>¿Entre cuántas personas se divide la cuenta?</Nota>
        <div className="grid flex-1 grid-cols-2 gap-2">
          {[2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => { p.setNumeroDePartes(n); p.setCurrentDivisionStep(0); }}
              className="group/div flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#252526] hover:bg-[#313131]">
              <span className="flex -space-x-1.5 text-slate-500 group-hover/div:text-sky-400">{Array.from({ length: n }, (_, i) => <User key={i} className="h-5 w-5" />)}</span>
              <span className="text-[15px] font-bold text-slate-100">{n} personas</span>
              <span className="text-[12.5px] tabular-nums text-slate-400">{qq(p.totalAPagarModal / n)} c/u</span>
            </button>
          ))}
        </div>
        <div className="flex"><Secundario onClick={() => p.onOpenChange(false)}>Cancelar</Secundario></div>
      </>
    );
  }
  const paso = p.currentDivisionStep, total = p.numeroDePartes ?? 0;
  const ocupado = p.procesandoDivision || enviando;
  return (
    <>
      <div className="flex items-baseline justify-between">
        <span className="text-[14px] text-slate-300">Pago {paso + 1} de {total}</span>
        <span className="text-[22px] font-extrabold tabular-nums text-slate-50">{qq(p.montoPorParte)}</span>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {Array.from({ length: total }, (_, i) => {
          const hecho = i < paso, ahora = i === paso;
          return (
            <li key={i} className={cn('flex items-center gap-3 rounded-full px-3 py-1 text-[13.5px]', ahora && 'bg-sky-500/10')}>
              <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11.5px] font-bold', hecho ? 'bg-emerald-500/15 text-emerald-400' : ahora ? 'bg-sky-600' : 'bg-[#252526] text-slate-500')} style={ahora ? BLANCO : undefined}>
                {hecho ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn('flex-1', ahora ? 'font-semibold text-slate-100' : 'text-slate-400')}>Persona {i + 1}</span>
              <span className={cn('text-[12.5px]', hecho ? 'text-emerald-400' : ahora ? 'text-sky-400' : 'text-slate-500')}>{hecho ? 'Pagado' : ahora ? 'Cobrando' : 'Pendiente'}</span>
              <span className={cn('w-20 text-right tabular-nums', hecho ? 'text-slate-500 line-through' : 'text-slate-200')}>{qq(p.montoPorParte)}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        <div className="flex-1"><AutocompleteInput options={p.clientesOptions} value={p.divisionClienteId} disabled={ocupado} onValueChange={p.setDivisionClienteId} placeholder="O envía esta parte a la cuenta de…" onCreateNew={p.manejarCrearCliente} /></div>
        <Principal disabled={!p.divisionClienteId || ocupado} cargando={enviando}
          onClick={() => { if (!p.divisionClienteId || ocupado) return; setEnviando(true); p.onPagoDivision('A Cuenta'); }}>A cuenta</Principal>
      </div>
      <PagoTarjetaEfectivo monto={p.montoPorParte} onTarjeta={onTarjeta} onEfectivo={() => p.onPagoDivision('Efectivo')} onCancelar={() => p.setCurrentDivisionStep(null)} ocupado={p.procesandoDivision} etiquetaEfectivo="Contado" />
    </>
  );
}

/** Anticipado: cobra sin liberar la estación; el reloj sigue corriendo. */
export function PestanaAnticipado({ p, tipo, setTipo, monto, tiempo, hayTiempo, hayConsumos, onTarjeta }: P & {
  tipo: TipoPagoAnticipadoMesa; setTipo: (t: TipoPagoAnticipadoMesa) => void; monto: number; tiempo: number; hayTiempo: boolean; hayConsumos: boolean; onTarjeta: () => void;
}) {
  const opciones = [
    ...(hayTiempo && hayConsumos ? [{ id: 'ambos' as const, t: 'Todo', v: tiempo + p.consumoFijoModal }] : []),
    ...(hayTiempo ? [{ id: 'tiempo' as const, t: 'Solo tiempo', v: tiempo }] : []),
    ...(hayConsumos ? [{ id: 'consumos' as const, t: 'Solo consumos', v: p.consumoFijoModal }] : []),
  ];
  return (
    <>
      <Nota>Cobra ahora sin liberar la estación; el reloj sigue corriendo hasta finalizar la sesión.</Nota>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}>
        {opciones.map((o) => (
          <button key={o.id} type="button" onClick={() => setTipo(o.id)} aria-pressed={tipo === o.id} style={tipo === o.id ? BLANCO : undefined}
            className={cn('flex h-16 flex-col items-center justify-center rounded-2xl transition-colors', tipo === o.id ? 'bg-sky-600' : 'bg-[#252526] hover:bg-[#313131]')}>
            <span className={cn('text-[13px] font-semibold', tipo !== o.id && 'text-slate-200')}>{o.t}</span>
            <span className={cn('text-[12px] tabular-nums', tipo !== o.id && 'text-slate-500')}>{qq(o.v)}</span>
          </button>
        ))}
      </div>
      <div className="flex-1" />
      <div><PagoTarjetaEfectivo monto={monto} onTarjeta={onTarjeta} onEfectivo={() => p.onPagoAnticipado(tipo, 'Efectivo')} onCancelar={() => p.onOpenChange(false)} ocupado={p.processingCharge} /></div>
    </>
  );
}
