'use client';

import { SignoQ } from '@/components/ui/signo-q';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { toDate } from '@/lib/firebase/servicios/utils';
import { AlertTriangle, CheckCircle, CreditCard, Dices, Gamepad2, Hand, Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { InputNumero } from '@/components/ui/input-numero';
import { cn } from '@/lib/utils';
import type { TipoPagoAnticipadoMesa } from '@/lib/firebase/servicios/mesas';
import type { BillingDialogProps } from '../billing-dialog';
import { BLANCO, Ilustracion, Principal, qq, Secundario } from './cobro-piezas';
import { PestanaAnticipado, PestanaCuenta, PestanaDividir, PestanaRapido } from './cobro-pestanas';

type Modo = 'rapido' | 'dividir' | 'anticipado' | null;

/** Cobro de sesión en el estilo «Dividido»: a la izquierda el total y su desglose; a la derecha la forma de cobro. */
export function CobroDividido(p: BillingDialogProps) {
  const mesa = p.tableToCharge;
  const consola = mesa?.tipoDeMesa === 'Consola';
  const I = consola ? Gamepad2 : Dices;
  const definido = mesa?.modoJuego === 'definido';
  const tiempoPend = definido ? Math.max(0, Number(p.editableCost) || 0) : 0;
  const hayTiempo = definido && tiempoPend > 0;
  const hayConsumos = p.consumoFijoModal > 0;
  const puedeAnticipar = hayTiempo || hayConsumos;

  const [tarjeta, setTarjeta] = useState<Modo>(null);
  const [tipoAnt, setTipoAnt] = useState<TipoPagoAnticipadoMesa>('ambos');
  const [cancelarDiv, setCancelarDiv] = useState(false);
  const [enCuenta, setEnCuenta] = useState(false);
  const ocupado = p.processingCharge || p.procesandoDivision;

  useEffect(() => { setTipoAnt(hayTiempo && hayConsumos ? 'ambos' : hayTiempo ? 'tiempo' : 'consumos'); }, [p.isOpen, hayTiempo, hayConsumos]);
  useEffect(() => { if (!p.isOpen) { setTarjeta(null); setCancelarDiv(false); setEnCuenta(false); } }, [p.isOpen]);
  useEffect(() => { if (!ocupado) setEnCuenta(false); }, [ocupado]);

  const montoAnt = tipoAnt === 'ambos' ? tiempoPend + p.consumoFijoModal : tipoAnt === 'tiempo' ? tiempoPend : p.consumoFijoModal;
  const montoTarjeta = tarjeta === 'dividir' ? p.montoPorParte : tarjeta === 'anticipado' ? montoAnt : p.totalAPagarModal;
  const cerrar = () => p.onOpenChange(false);

  const cambiarPestana = (t: string) => {
    p.setActiveTab(t);
    if (t === 'cuenta') {
      if (mesa) p.setTableToCharge({ ...mesa, clienteId: '', nombreCliente: '' });
      setTimeout(() => p.clienteInputRef.current?.focus(), 60);
    }
  };
  const confirmarTarjeta = async () => {
    if (tarjeta === 'rapido') await p.onProcederConPago('Tarjeta');
    else if (tarjeta === 'anticipado') await p.onPagoAnticipado(tipoAnt, 'Tarjeta');
    else if (tarjeta === 'dividir') await p.onPagoDivision('Tarjeta');
    setTarjeta(null);
  };
  const alCambiar = (o: boolean) => {
    if (!o && tarjeta) { if (!ocupado) setTarjeta(null); return; }
    if (!o && cancelarDiv) { setCancelarDiv(false); return; }
    if (!o && p.currentDivisionStep !== null) { setCancelarDiv(true); return; }
    p.onOpenChange(o);
  };

  const PESTANAS = [
    { id: 'rapido', t: 'Rápido' }, { id: 'cuenta', t: 'A cuenta' }, { id: 'dividir', t: 'Dividir' },
    ...(puedeAnticipar ? [{ id: 'anticipado', t: 'Anticipado' }] : []),
  ];
  const sinSaldo = p.totalAPagarModal <= 0 && !p.isEditingCost;

  return (
    <Dialog open={p.isOpen} onOpenChange={alCambiar}>
      <DialogContent className="max-w-[780px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="grid grid-cols-[280px_minmax(0,1fr)]">
          <aside className="flex h-[460px] flex-col gap-3 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><I className="h-[22px] w-[22px] text-sky-400" />{consola ? 'Consola' : 'Mesa'} {mesa?.numeroMesa}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">{p.tiempoJugadoFinal} jugado · {mesa?.nombreCliente || 'Venta rápida'}</DialogDescription>
            </div>
            <div className="text-center">
              <p className="text-[13px] text-slate-400">Total a pagar</p>
              <p className="text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">{qq(p.totalAPagarModal)}</p>
            </div>
            <div className="text-[14px]">
              <div className="flex items-center justify-between gap-2 py-1.5">
                <span className="text-slate-400">Alquiler</span>
                {p.isEditingCost ? (
                  <div className="relative w-28">
                    <SignoQ className="inset-y-1.5 w-8 text-[12px]" />
                    <InputNumero value={p.editableCost} autoFocus onFocus={(e) => e.target.select()} onBlur={() => p.setIsEditingCost(false)}
                      onChange={(e) => p.setEditableCost(e.target.value === '' ? '' : Number(e.target.value))}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); p.setIsEditingCost(false); } }}
                      className="text-center h-8 rounded-full border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] font-bold text-slate-100" />
                  </div>
                ) : (
                  <button type="button" onClick={() => p.setIsEditingCost(true)} title="Toca para corregir el alquiler" className="group inline-flex items-center gap-1.5 font-semibold tabular-nums text-slate-100 hover:text-sky-400">
                    <Pencil className="h-3.5 w-3.5 text-slate-500 group-hover:text-sky-400" />{qq(Number(p.editableCost))}
                  </button>
                )}
              </div>
              <div className="flex justify-between py-1.5"><span className="text-slate-400">Consumos y ajustes</span><span className="font-semibold tabular-nums text-slate-100">{qq(p.consumoFijoModal)}</span></div>
            </div>
            {!consola && !!mesa?.numGuantes && (
              <p className="flex items-center justify-center gap-2 rounded-full bg-amber-500/15 py-2 text-[13.5px] font-bold text-amber-400"><Hand className="h-4 w-4" />Debe devolver {mesa.numGuantes} {mesa.numGuantes === 1 ? 'guante' : 'guantes'}</p>
            )}
            <Detalle mesa={mesa} />
          </aside>

          <div className="flex h-[460px] flex-col gap-5 p-6">
            {tarjeta ? (
              <>
                <Ilustracion icono={<CreditCard className="h-9 w-9" />} titulo="¿Confirmar pago con tarjeta?" texto="Se registra como tarjeta y no suma al efectivo en caja.">
                  <div className="mt-2 w-full max-w-[320px] border-y border-dashed border-[#2e2e2e] py-3">
                    <p className="text-[13px] text-slate-400">{tarjeta === 'dividir' ? `Pago ${(p.currentDivisionStep ?? 0) + 1} de ${p.numeroDePartes}` : tarjeta === 'anticipado' ? 'Pago anticipado' : 'Monto con tarjeta'}</p>
                    <p className="text-[30px] font-extrabold tabular-nums text-slate-50">{qq(montoTarjeta)}</p>
                  </div>
                </Ilustracion>
                <div className="flex gap-2">
                  <Secundario onClick={() => setTarjeta(null)} disabled={ocupado}>Volver</Secundario>
                  <Principal onClick={confirmarTarjeta} disabled={ocupado} cargando={ocupado} className="flex-1">{ocupado ? 'Procesando…' : 'Confirmar pago'}</Principal>
                </div>
              </>
            ) : cancelarDiv ? (
              <>
                <Ilustracion tono="amber" icono={<AlertTriangle className="h-9 w-9" />} titulo="¿Cancelar la división?" texto="Los pagos que ya se hicieron no se revierten." />
                <div className="flex gap-2">
                  <Secundario onClick={() => setCancelarDiv(false)}>No, continuar</Secundario>
                  <Principal onClick={() => { setCancelarDiv(false); p.setNumeroDePartes(null); p.setCurrentDivisionStep(null); cerrar(); }} className="flex-1">Sí, cancelar</Principal>
                </div>
              </>
            ) : sinSaldo ? (
              <>
                <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  <CheckCircle className="h-10 w-10 text-emerald-400" />
                  <p className="text-[16px] font-bold text-slate-100">Sin saldo pendiente</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">Todo está pagado; solo falta liberar {consola ? 'la consola' : 'la mesa'}.</p>
                </div>
                <div className="flex gap-2">
                  <Secundario onClick={cerrar}>Cancelar</Secundario>
                  <Principal tono="emerald" onClick={p.onFinalizarSinCosto} disabled={p.processingCharge} cargando={p.processingCharge} className="flex-1">Finalizar y liberar</Principal>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="mb-2 pr-8 text-[13px] font-medium text-slate-400">Forma de cobro</p>
                  <div role="tablist" className="grid gap-1 rounded-full bg-[#252526] p-1" style={{ gridTemplateColumns: `repeat(${PESTANAS.length}, minmax(0, 1fr))` }}>
                    {PESTANAS.map((x) => (
                      <button key={x.id} role="tab" type="button" aria-selected={p.activeTab === x.id} onClick={() => cambiarPestana(x.id)} style={p.activeTab === x.id ? BLANCO : undefined}
                        className={cn('h-9 rounded-full text-[13px] font-semibold transition-colors', p.activeTab === x.id ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{x.t}</button>
                    ))}
                  </div>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-3">
                {p.activeTab === 'rapido' && <PestanaRapido p={p} onTarjeta={() => setTarjeta('rapido')} />}
                {p.activeTab === 'cuenta' && <PestanaCuenta p={p} enviando={enCuenta} setEnviando={setEnCuenta} />}
                {p.activeTab === 'dividir' && <PestanaDividir p={p} onTarjeta={() => setTarjeta('dividir')} enviando={enCuenta} setEnviando={setEnCuenta} />}
                {p.activeTab === 'anticipado' && puedeAnticipar && (
                  <PestanaAnticipado p={p} tipo={tipoAnt} setTipo={setTipoAnt} monto={montoAnt} tiempo={tiempoPend} hayTiempo={hayTiempo} hayConsumos={hayConsumos} onTarjeta={() => setTarjeta('anticipado')} />
                )}
                </div>
              </>
            )}
          </div>
        </div>

      </DialogContent>
    </Dialog>
  );
}

/** Datos de la sesión y productos consumidos: llenan el resto de la columna izquierda. */
function Detalle({ mesa }: { mesa: BillingDialogProps['tableToCharge'] }) {
  if (!mesa) return <div className="flex-1" />;
  const consumos = (mesa.consumos || []) as { id?: string; cantidad: number; nombreProducto: string; total: number }[];
  const filas = [
    mesa.horaInicio ? ['Inicio', format(toDate(mesa.horaInicio), 'h:mm a')] : null,
    ['Modo', mesa.modoJuego === 'definido' ? 'Tiempo definido' : 'Tiempo libre'],
    mesa.numControles ? ['Controles', String(mesa.numControles)] : null,
  ].filter(Boolean) as string[][];
  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-dashed border-[#2e2e2e] pt-3 text-[13px]">
      {filas.map(([e, v]) => <div key={e} className="flex justify-between py-0.5"><span className="text-slate-500">{e}</span><span className="text-slate-300">{v}</span></div>)}
      <p className="mt-1.5 pb-0.5 text-slate-500">{consumos.length ? `Productos (${consumos.length})` : 'Sin productos consumidos'}</p>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {consumos.map((c, i) => (
          <li key={c.id || i} className="flex gap-2 py-0.5"><span className="min-w-0 flex-1 truncate text-slate-300">{c.cantidad}× {c.nombreProducto}</span><span className="tabular-nums text-slate-300">{qq(c.total)}</span></li>
        ))}
      </ul>
    </div>
  );
}
