'use client';

import React, { useEffect, useState } from 'react';
import { Hand } from 'lucide-react';
import { CheckCircle2, Clock, Coins, CreditCard, IconoMesa, Gamepad2, Loader2, User, Users, Zap, type LucideIcon } from '@/components/movil/iconos';
import type { TipoPagoAnticipadoMesa } from '@/lib/firebase/servicios/mesas';
import { cn, limpiarMonto } from '@/lib/utils';
import { CampoCliente, PaginaClientes } from './buscador-cliente-movil';
import { DivisionMovil, PaginaRevision, PieDivision, useDivision } from './division-movil';
import { HojaMovil, Opciones, PaginaConfirmar, Seccion } from '@/components/movil/hoja';
import type { BillingDialogProps } from './billing-dialog';
import { AVISO, AVISO_AMBAR, AVISO_VERDE, LISTA } from '@/components/movil/campos';

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
type Forma = 'rapido' | 'cuenta' | 'dividir' | 'anticipado';

/**
 * Cobro de sesión en el teléfono (hoja inferior, modo claro). Mismas funciones que el diálogo de
 * escritorio: pagar ahora (efectivo o tarjeta), cargar a la cuenta de un cliente, dividir entre
 * varias personas (se configura todo y se cobra en una sola transacción), cobrar sin liberar la
 * estación, editar el alquiler y finalizar sin costo.
 */
export function CobroMovil(p: BillingDialogProps) {
  const { tableToCharge: mesa, editableCost, consumoFijoModal, totalAPagarModal: total, processingCharge, procesandoDivision } = p;
  const consola = mesa?.tipoDeMesa === 'Consola';
  const nombre = `${consola ? 'Consola' : 'Mesa'} ${mesa?.numeroMesa ?? ''}`;
  const tiempoPendiente = mesa?.modoJuego === 'definido' ? Math.max(0, Number(editableCost) || 0) : 0;
  const puedeAnticipar = tiempoPendiente > 0 || consumoFijoModal > 0;
  const ocupado = processingCharge || procesandoDivision;

  const [tarjeta, setTarjeta] = useState<'rapido' | 'anticipado' | null>(null);
  const [enviandoCuenta, setEnviandoCuenta] = useState(false);
  const [anticipo, setAnticipo] = useState<TipoPagoAnticipadoMesa>('ambos');
  // Página de clientes dentro de la misma hoja: para cargar todo a cuenta o para una parte de la división.
  const [eligiendo, setEligiendo] = useState<null | 'cuenta' | { parte: number }>(null);
  const division = useDivision(total);
  const [revisando, setRevisando] = useState(false);

  useEffect(() => {
    setAnticipo(tiempoPendiente > 0 && consumoFijoModal > 0 ? 'ambos' : tiempoPendiente > 0 ? 'tiempo' : 'consumos');
  }, [p.isOpen, tiempoPendiente, consumoFijoModal]);
  useEffect(() => {
    if (!p.isOpen) { setTarjeta(null); setRevisando(false); setEnviandoCuenta(false); setEligiendo(null); division.reiniciar(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.isOpen]);
  useEffect(() => { if (!ocupado) setEnviandoCuenta(false); setEligiendo(null); }, [ocupado]);

  const montoAnticipo = anticipo === 'ambos' ? tiempoPendiente + consumoFijoModal : anticipo === 'tiempo' ? tiempoPendiente : consumoFijoModal;
  const forma = p.activeTab as Forma;
  const elegirForma = (f: Forma) => {
    p.setActiveTab(f);
    if (f === 'cuenta' && mesa) p.setTableToCharge({ ...mesa, clienteId: '', nombreCliente: '' });
  };

  // Cerrar: primero se cierran las confirmaciones.
  const alCambiarApertura = (abrir: boolean) => {
    if (abrir) return p.onOpenChange(true);
    if (tarjeta || revisando) { if (!ocupado) { setTarjeta(null); setRevisando(false); } return; }
    p.onOpenChange(false);
  };

  const cobrarDivision = async () => {
    try {
      await p.onCobroDividido?.(division.paraCobrar(p.clientesOptions));
      setRevisando(false);
    } catch { /* el aviso de error ya se mostró; la revisión sigue abierta para corregir */ }
  };

  const confirmarTarjeta = async () => {
    if (tarjeta === 'rapido') await p.onProcederConPago('Tarjeta');
    else if (tarjeta === 'anticipado') await p.onPagoAnticipado(anticipo, 'Tarjeta');
    setTarjeta(null);
  };

  const formas: [Forma, string, string, LucideIcon][] = [
    ['rapido', 'Pagar ahora', `Cobrar todo y liberar ${consola ? 'la consola' : 'la mesa'}`, Zap],
    ['cuenta', 'Cargar a cuenta', 'Queda como saldo pendiente del cliente', User],
    ['dividir', 'Dividir entre personas', 'Cada persona paga su parte', Users],
    ...(puedeAnticipar ? [['anticipado', 'Cobrar sin liberar', 'El reloj sigue corriendo', Clock] as [Forma, string, string, LucideIcon]] : []),
  ];

  const montoActual = forma === 'anticipado' ? montoAnticipo : total;
  const botonesPago = (modo: 'rapido' | 'anticipado', efectivo: () => void, deshabilitado = false) => (
    <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
      <button type="button" disabled={ocupado || deshabilitado} onClick={() => setTarjeta(modo)} className="h-[52px] rounded-full bg-white ring-1 ring-inset ring-[#DCE3EE] text-[15px] font-bold text-[#14284B] inline-flex items-center justify-center gap-2 active:bg-[#F4F7FB] disabled:opacity-45">
        <CreditCard className="h-[18px] w-[18px] text-[#1E3762]" /> Tarjeta
      </button>
      <button type="button" disabled={ocupado || deshabilitado} onClick={efectivo} className="h-[52px] rounded-full bg-[#0B7C77] text-[15px] font-bold text-white inline-flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-45">
        {ocupado ? <Loader2 className="h-5 w-5 animate-spin" /> : <Coins className="h-[18px] w-[18px]" />} Efectivo {q(montoActual)}
      </button>
    </div>
  );
  const botonCuenta = (texto: string, listo: boolean, enviar: () => void) => (
    <button
      type="button"
      disabled={!listo || ocupado || enviandoCuenta}
      onClick={() => { setEnviandoCuenta(true); enviar(); }}
      className="w-full h-[52px] rounded-full bg-[#0B7C77] text-[15px] font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-45"
    >
      {(ocupado || enviandoCuenta) && <Loader2 className="h-5 w-5 animate-spin" />} {texto}
    </button>
  );

  // ---------- Pie según la forma de pago ----------
  let pie: React.ReactNode;
  if (total <= 0 && !p.isEditingCost) {
    pie = (
      <button type="button" disabled={processingCharge} onClick={p.onFinalizarSinCosto} className="w-full h-[52px] rounded-full bg-[#0B7C77] text-[15px] font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-45">
        {processingCharge ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />} Finalizar y liberar
      </button>
    );
  } else if (forma === 'cuenta') {
    pie = botonCuenta(`Cargar ${q(total)} a la cuenta`, !!mesa?.clienteId, () => p.onPasarACuenta(mesa!.clienteId!));
  } else if (forma === 'dividir') {
    pie = <PieDivision d={division} ocupado={ocupado} onRevisar={() => setRevisando(true)} />;
  } else if (forma === 'anticipado') {
    pie = botonesPago('anticipado', () => p.onPagoAnticipado(anticipo, 'Efectivo'), montoAnticipo <= 0);
  } else {
    pie = botonesPago('rapido', () => p.onProcederConPago('Efectivo'));
  }

  return (
    <HojaMovil
      open={p.isOpen}
      onOpenChange={alCambiarApertura}
      icono={consola ? Gamepad2 : IconoMesa}
      titulo={`Cobrar ${nombre}`}
      sub={mesa?.nombreCliente || 'Venta rápida'}
      pie={pie}
      pagina={tarjeta ? {
        alto: 'contenido',
        onAtras: () => { if (!ocupado) setTarjeta(null); },
        contenido: (
          <PaginaConfirmar
            atras="Cobro"
            titulo="Pago con tarjeta"
            icono={CreditCard}
            monto={q(tarjeta === 'anticipado' ? montoAnticipo : total)}
            texto="Pase la tarjeta en el lector antes de confirmar. Este pago no suma al efectivo en caja."
            confirmar={`Confirmar ${q(tarjeta === 'anticipado' ? montoAnticipo : total)}`}
            ocupado={ocupado}
            onAtras={() => setTarjeta(null)}
            onConfirmar={confirmarTarjeta}
          />
        ),
      } : revisando ? {
        alto: 'contenido',
        onAtras: () => { if (!ocupado) setRevisando(false); },
        contenido: <PaginaRevision d={division} opciones={p.clientesOptions} ocupado={ocupado} onVolver={() => setRevisando(false)} onCobrar={cobrarDivision} />,
      } : eligiendo ? {
        onAtras: () => setEligiendo(null),
        contenido: (
          <PaginaClientes
            atras="Cobro"
            inputRef={eligiendo === 'cuenta' ? p.clienteInputRef : undefined}
            opciones={p.clientesOptions}
            valor={eligiendo === 'cuenta' ? (mesa?.clienteId || '') : division.partes.find((x) => x.id === eligiendo.parte)?.clienteId || ''}
            onAtras={() => setEligiendo(null)}
            onCrear={p.manejarCrearCliente}
            onElegir={(v) => {
              if (eligiendo !== 'cuenta') division.cliente(eligiendo.parte, v);
              else if (mesa) p.setTableToCharge({ ...mesa, clienteId: v, nombreCliente: p.clientesOptions.find((o) => o.value === v)?.label || '' });
              setEligiendo(null);
            }}
          />
        ),
      } : undefined}
    >
      {/* Total sobrio: cifra centrada con "Q" y decimales discretos; desglose en dos columnas finas */}
      <div className="text-center pt-1">
        <p className="text-[13px] text-[#5A6B85]">Total a cobrar</p>
        <p className="mt-1 flex items-start justify-center tabular-nums text-[#14284B]">
          <span className="text-[22px] font-semibold text-[#5A6B85] mt-[7px] mr-1">Q</span>
          <span className="text-[50px] leading-none font-bold tracking-[-0.035em]">{Number(total.toFixed(2).split('.')[0]).toLocaleString('es-GT')}</span>
          <span className="text-[22px] font-semibold text-[#5A6B85] mt-[7px]">.{total.toFixed(2).split('.')[1]}</span>
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-[#5A6B85] tabular-nums">
          <Clock className="h-3.5 w-3.5" /> {p.tiempoJugadoFinal} jugados
        </p>
        <div className="mt-4 grid grid-cols-2 border-y border-[#E6EBF2] divide-x divide-[#E6EBF2]">
          {p.isEditingCost ? (
            <label className="py-2.5 px-2">
              <span className="block text-[12px] text-[#0B7C77] font-semibold">Alquiler</span>
              <span className="flex items-baseline justify-center gap-0.5">
                <span className="text-[16px] font-semibold text-[#5A6B85]">Q</span>
                <CampoMonto
                  inicial={editableCost}
                  onCambio={p.setEditableCost}
                  onListo={() => p.setIsEditingCost(false)}
                />
              </span>
            </label>
          ) : (
            <button type="button" onClick={() => p.setIsEditingCost(true)} className="py-2.5 px-2 active:bg-[#F4F7FB]">
              <span className="block text-[12px] text-[#5A6B85]">Alquiler · <span className="text-[#0B7C77] font-semibold">Cambiar</span></span>
              <span className="block text-[16px] font-bold tabular-nums">{q(Number(editableCost) || 0)}</span>
            </button>
          )}
          <div className="py-2.5 px-2">
            <span className="block text-[12px] text-[#5A6B85]">Consumos y ajustes</span>
            <span className="block text-[16px] font-bold tabular-nums">{q(consumoFijoModal)}</span>
          </div>
        </div>
      </div>

      {!consola && !!mesa?.numGuantes && (
        <p className={cn(AVISO, AVISO_AMBAR, 'items-center justify-center font-bold')}>
          <Hand className="h-5 w-5 shrink-0" /> Debe devolver {mesa.numGuantes} {mesa.numGuantes === 1 ? 'guante' : 'guantes'}
        </p>
      )}

      {total <= 0 && !p.isEditingCost ? (
        <p className={cn(AVISO, AVISO_VERDE, 'items-center font-medium')}>
          <CheckCircle2 className="h-5 w-5 shrink-0" /> No hay nada pendiente por cobrar.
        </p>
      ) : (
        <>
          <Seccion titulo="¿Cómo va a pagar?">
            <div className={LISTA}>
              {formas.map(([id, titulo, sub, Icono]) => {
                const activo = forma === id;
                return (
                  <button key={id} type="button" aria-pressed={activo} onClick={() => elegirForma(id)} className={cn('w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors', !activo && 'active:bg-[#F4F7FB]')}>
                    <span className={cn('h-9 w-9 shrink-0 rounded-full flex items-center justify-center', activo ? 'bg-[#0B7C77] text-white' : 'bg-[#EDF1F7] text-[#0B7C77]')}>
                      <Icono className="h-[18px] w-[18px]" />
                    </span>
                    <span className="flex-1 min-w-0 leading-tight">
                      <span className={cn('block text-[15px] font-semibold', activo && 'text-[#0B7C77]')}>{titulo}</span>
                      <span className="block text-[12.5px] text-[#5A6B85] truncate">{sub}</span>
                    </span>
                    <span className={cn('h-5 w-5 shrink-0 rounded-full', activo ? 'border-[6px] border-[#0B7C77]' : 'border-2 border-[#C9D3E1]')} />
                  </button>
                );
              })}
            </div>
          </Seccion>

          {forma === 'cuenta' && (
            <Seccion titulo="Cliente">
              <CampoCliente opciones={p.clientesOptions} valor={mesa?.clienteId || ''} onAbrir={() => setEligiendo('cuenta')} deshabilitado={ocupado || enviandoCuenta} />
            </Seccion>
          )}

          {forma === 'dividir' && (
            <DivisionMovil d={division} opciones={p.clientesOptions} deshabilitado={ocupado} onElegirCliente={(parte) => setEligiendo({ parte })} />
          )}

          {forma === 'anticipado' && (
            <Seccion titulo="¿Qué cobra ahora?" ayuda={`${consola ? 'La consola' : 'La mesa'} sigue ocupada y el reloj corriendo hasta que finalice la sesión.`}>
              <Opciones
                columnas={1}
                valor={anticipo}
                onChange={setAnticipo}
                opciones={[
                  ...(tiempoPendiente > 0 && consumoFijoModal > 0 ? [{ valor: 'ambos' as const, texto: `Todo · ${q(tiempoPendiente + consumoFijoModal)}` }] : []),
                  ...(tiempoPendiente > 0 ? [{ valor: 'tiempo' as const, texto: `Solo el tiempo · ${q(tiempoPendiente)}` }] : []),
                  ...(consumoFijoModal > 0 ? [{ valor: 'consumos' as const, texto: `Solo los consumos · ${q(consumoFijoModal)}` }] : []),
                ]}
              />
            </Seccion>
          )}
        </>
      )}
    </HojaMovil>
  );
}

/**
 * Campo del monto del alquiler. Es de texto con teclado numérico (no type="number") para que el monto
 * quede seleccionado al enfocarlo y lo que se escriba lo reemplace, también en iPhone. Guarda el texto
 * localmente para permitir escribir decimales ("12.") y avisa el número al padre en cada cambio.
 */
function CampoMonto({ inicial, onCambio, onListo }: { inicial: number | ''; onCambio: (v: number | '') => void; onListo: () => void }) {
  const [texto, setTexto] = useState(inicial === '' ? '' : String(inicial));
  return (
    <input
      type="text"
      inputMode="decimal"
      enterKeyHint="done"
      autoFocus
      aria-label="Monto del alquiler"
      value={texto}
      onFocus={(e) => e.target.setSelectionRange(0, e.target.value.length)}
      onChange={(e) => {
        const limpio = limpiarMonto(e.target.value);
        setTexto(limpio);
        onCambio(limpio === '' || limpio === '.' ? '' : Number(limpio));
      }}
      onBlur={onListo}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); onListo(); } }}
      className="h-7 w-24 p-0 border-0 border-b-2 border-[#0B7C77] bg-transparent text-center text-[16px] font-bold text-[#14284B] outline-none tabular-nums"
    />
  );
}
