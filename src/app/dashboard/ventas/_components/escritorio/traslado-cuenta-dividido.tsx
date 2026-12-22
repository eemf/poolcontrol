'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, Check, Minus, Plus, Search, UserPlus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AutocompleteInput, type AutocompleteOption } from '@/components/ui/autocomplete-input';
import { cn } from '@/lib/utils';
import type { Venta, Cliente } from '@/lib/tipos';
import type { DestinoTraslado, ItemATrasladar } from '@/lib/firebase/servicios/ventas';
import { BLANCO, Ilustracion, Principal, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';

export const Inicial = ({ n, activo }: { n: string; activo?: boolean }) => (
  <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full text-[15px] font-bold', activo ? 'bg-sky-600' : 'bg-[#313131] text-slate-200')} style={activo ? BLANCO : undefined}>{(n || '?').trim().charAt(0).toUpperCase()}</span>
);
export const Marca = ({ on }: { on: boolean }) => (
  <span className={cn('grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full', on ? 'bg-sky-600' : 'ring-[1.5px] ring-inset ring-slate-500/60')} style={on ? BLANCO : undefined}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
);
const Cambio = ({ k, de, a, tono }: { k: string; de?: number; a: number; tono: string }) => (
  <div className="flex items-center justify-between gap-3 py-0.5 text-[13px]">
    <span className="truncate text-slate-400">{k}</span>
    <span className="shrink-0 tabular-nums text-slate-400">{de !== undefined && <>{qq(de)} → </>}<b className={tono}>{qq(a)}</b></span>
  </div>
);

type Props = {
  open: boolean; onOpenChange: (o: boolean) => void; ventaOrigen: Venta | null; ventasPendientes: Venta[]; clientes: Cliente[];
  onConfirmarTraslado: (d: { ventaOrigenId: string; destino: DestinoTraslado; items: ItemATrasladar[] }) => Promise<void>; procesando: boolean;
};

/** Traslado de cuenta en estilo «Dividido»: a la izquierda lo que sale; a la derecha a quién pasa y cómo quedan los saldos. */
export function TrasladoCuentaDividido({ open, onOpenChange, ventaOrigen: o, ventasPendientes, clientes, onConfirmarTraslado, procesando }: Props) {
  const [tipo, setTipo] = useState<'existente' | 'nueva'>('existente');
  const [destinoId, setDestinoId] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [cant, setCant] = useState<Record<number, number>>({});
  const buscarRef = useRef<HTMLInputElement>(null);

  const cuentas = useMemo(() => (o ? ventasPendientes.filter((v) => v.id !== o.id && v.estado === 'Pendiente de pago') : []), [ventasPendientes, o]);
  const items = useMemo(() => (o ? o.detalles.filter((d) => d.estado !== 'Pagada' && d.saldo > 0) : []), [o]);
  const opciones = useMemo<AutocompleteOption[]>(() => clientes.filter((c) => c.id !== o?.clienteId).map((c) => ({ value: c.id, label: c.nombre, description: c.telefono ? `Tel: ${c.telefono}` : undefined })), [clientes, o?.clienteId]);

  useEffect(() => {
    if (!open || !o) return;
    setTipo(cuentas.length ? 'existente' : 'nueva');
    setDestinoId(cuentas[0]?.id ?? '');
    setClienteId('');
    setCant(Object.fromEntries(items.map((d) => [d.idDetalle, d.cantidad])));
  }, [open, o, cuentas, items]);
  useEffect(() => { if (open && tipo === 'nueva') { const t = setTimeout(() => buscarRef.current?.focus(), 60); return () => clearTimeout(t); } }, [open, tipo]);

  const elegidos: ItemATrasladar[] = items.filter((d) => cant[d.idDetalle] > 0).map((d) => ({ idDetalle: d.idDetalle, cantidad: cant[d.idDetalle] }));
  const monto = items.reduce((s, d) => s + Math.round((cant[d.idDetalle] || 0) * d.precioUnitario * 100) / 100, 0);
  const saldo = o?.saldo || 0;
  const restante = Math.max(0, saldo - monto);
  // Solo se elimina si se van todos los productos completos.
  const seElimina = restante <= 0.001 || (elegidos.length === items.length && items.every((d) => cant[d.idDetalle] === d.cantidad));
  const destino = cuentas.find((v) => v.id === destinoId);
  const cliente = clientes.find((c) => c.id === clienteId);
  const nombreDestino = tipo === 'existente' ? destino?.nombreCliente : cliente?.nombre;
  const puede = elegidos.length > 0 && monto > 0 && (tipo === 'existente' ? !!destinoId : !!clienteId);
  const todos = elegidos.length === items.length;

  const alternar = (id: number, max: number) => setCant((p) => ({ ...p, [id]: p[id] ? 0 : max }));
  const mover = (id: number, d: number, max: number) => setCant((p) => ({ ...p, [id]: Math.max(1, Math.min(max, (p[id] || 0) + d)) }));
  const confirmar = async () => {
    if (!puede || !o) return;
    const dest: DestinoTraslado = tipo === 'existente' ? { tipo: 'existente', ventaId: destinoId } : { tipo: 'nueva', clienteId: cliente!.id, nombreCliente: cliente!.nombre };
    await onConfirmarTraslado({ ventaOrigenId: o.id, destino: dest, items: elegidos });
  };

  if (!o) return null;
  const pestanas = [{ id: 'existente' as const, t: `Cuenta abierta${cuentas.length ? ` · ${cuentas.length}` : ''}` }, { id: 'nueva' as const, t: 'Cliente nuevo' }];

  return (
    <Dialog open={open} onOpenChange={(v) => !procesando && onOpenChange(v)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[860px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex h-[520px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><ArrowRightLeft className="h-[22px] w-[22px] text-sky-400" />Trasladar cuenta</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">Toda la cuenta o solo algunos productos</DialogDescription>
            </div>
            <div className="flex items-center gap-3">
              <Inicial n={o.nombreCliente} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-[12px] text-slate-500">Sale de</p>
                <p className="truncate text-[14px] font-bold text-slate-50">{o.nombreCliente} <span className="font-medium text-slate-500">#{o.idVenta}</span></p>
              </div>
              <div className="text-right leading-tight"><p className="text-[12px] text-slate-500">Saldo</p><p className="text-[14px] font-bold tabular-nums text-amber-400">{qq(saldo)}</p></div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col border-t border-dashed border-[#2e2e2e] pt-3">
              <div className="mb-1 flex items-center justify-between">
                <p className="text-[13px] text-slate-400">Productos · {elegidos.length} de {items.length}</p>
                <button type="button" onClick={() => setCant(todos ? {} : Object.fromEntries(items.map((d) => [d.idDetalle, d.cantidad])))} className="rounded-full px-2.5 py-1 text-[12.5px] font-semibold text-sky-400 hover:bg-[#313131]">{todos ? 'Quitar todos' : 'Elegir todos'}</button>
              </div>
              <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
                {items.map((d) => {
                  const n = cant[d.idDetalle] || 0;
                  return (
                    <li key={d.idDetalle} onClick={() => alternar(d.idDetalle, d.cantidad)} className={cn('flex cursor-pointer items-center gap-2.5 rounded-2xl px-2 py-2 hover:bg-[#313131]', !n && 'opacity-60')}>
                      <Marca on={n > 0} />
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="line-clamp-2 text-[13.5px] font-semibold text-slate-100">{d.nombreProducto}</p>
                        <p className="text-[11.5px] text-slate-500">{qq(d.precioUnitario)} c/u · tiene {d.cantidad}</p>
                      </div>
                      {n > 0 && d.cantidad > 1 && (
                        <span onClick={(e) => e.stopPropagation()} className="flex items-center rounded-full bg-[#1e1e1e] p-0.5">
                          <button type="button" aria-label="Uno menos" disabled={n <= 1} onClick={() => mover(d.idDetalle, -1, d.cantidad)} className="grid h-6 w-6 place-items-center rounded-full text-slate-300 hover:bg-[#313131] disabled:opacity-30"><Minus className="h-3 w-3" /></button>
                          <span className="w-5 text-center text-[12.5px] font-bold tabular-nums">{n}</span>
                          <button type="button" aria-label="Uno más" disabled={n >= d.cantidad} onClick={() => mover(d.idDetalle, 1, d.cantidad)} className="grid h-6 w-6 place-items-center rounded-full text-slate-300 hover:bg-[#313131] disabled:opacity-30"><Plus className="h-3 w-3" /></button>
                        </span>
                      )}
                      <span className="w-[62px] shrink-0 text-right text-[13px] font-semibold tabular-nums text-slate-200">{qq(n * d.precioUnitario)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="flex items-end justify-between border-t border-dashed border-[#2e2e2e] pt-3">
              <span className="text-[13px] text-slate-400">Se trasladan</span>
              <span className="text-[28px] font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-50">{qq(monto)}</span>
            </div>
          </aside>

          <div className="flex h-[520px] min-w-0 flex-col gap-4 p-6">
            <div>
              <p className="mb-2 pr-8 text-[13px] font-medium text-slate-400">Pasa a</p>
              <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
                {pestanas.map((p) => (
                  <button key={p.id} role="tab" type="button" aria-selected={tipo === p.id} onClick={() => setTipo(p.id)} style={tipo === p.id ? BLANCO : undefined}
                    className={cn('h-9 rounded-full text-[13px] font-semibold transition-colors', tipo === p.id ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{p.t}</button>
                ))}
              </div>
            </div>

            {tipo === 'existente' ? (
              cuentas.length === 0 ? (
                <Ilustracion compacto icono={<UserPlus className="h-7 w-7" />} titulo="No hay otras cuentas abiertas" texto="Pasa los productos a un cliente nuevo.">
                  <button type="button" onClick={() => setTipo('nueva')} className="h-9 rounded-full bg-[#252526] px-4 text-[13px] font-semibold text-sky-400 hover:bg-[#313131]">Elegir cliente nuevo</button>
                </Ilustracion>
              ) : (
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                  {cuentas.map((v) => {
                    const on = v.id === destinoId;
                    return (
                      <button key={v.id} type="button" aria-pressed={on} onClick={() => setDestinoId(v.id)}
                        className={cn('flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors', on ? 'bg-sky-500/10' : 'bg-[#252526] hover:bg-[#313131]')}>
                        <Inicial n={v.nombreCliente} activo={on} />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14px] font-semibold text-slate-100">{v.nombreCliente}</span>
                          <span className="block text-[12px] text-slate-400">Venta #{v.idVenta}</span>
                        </span>
                        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-amber-400">{qq(v.saldo)}</span>
                        <Marca on={on} />
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <AutocompleteInput id="traslado-cliente-search" ref={buscarRef} options={opciones} value={clienteId} onValueChange={setClienteId}
                  placeholder="Buscar cliente…" icon={Search} disabled={procesando} onFocus={(e) => e.target.select()}
                  className="h-11 rounded-full border-[#2e2e2e] bg-[#252526] text-[14px] text-slate-100" />
                <Ilustracion compacto icono={<UserPlus className="h-7 w-7" />} titulo={cliente ? cliente.nombre : 'Elige un cliente'}
                  texto={cliente ? 'Se le abrirá una cuenta nueva con estos productos.' : 'Busca por nombre; se le abrirá una cuenta nueva.'} />
              </div>
            )}

            <div className="mt-auto space-y-2">
              <div className="rounded-2xl bg-[#252526] px-4 py-2.5">
                <Cambio k={o.nombreCliente} de={saldo} a={restante} tono={seElimina ? 'text-rose-400' : 'text-amber-400'} />
                <Cambio k={nombreDestino || (tipo === 'existente' ? 'Destino' : 'Cliente nuevo')} de={tipo === 'existente' ? destino?.saldo || 0 : undefined} a={(tipo === 'existente' ? destino?.saldo || 0 : 0) + monto} tono="text-emerald-400" />
              </div>
              {seElimina && elegidos.length > 0 && (
                <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] leading-snug text-amber-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />La cuenta de {o.nombreCliente} queda en Q0.00 y se eliminará.
                </p>
              )}
              <div className="flex gap-2">
                <Secundario onClick={() => onOpenChange(false)} disabled={procesando}>Cancelar</Secundario>
                <Principal onClick={confirmar} disabled={!puede || procesando} cargando={procesando} className="min-w-0 flex-1">
                  {!procesando && <ArrowRightLeft className="h-4 w-4 shrink-0" />}
                  <span className="truncate">{!elegidos.length ? 'Elige qué trasladar' : nombreDestino ? `Trasladar ${qq(monto)} a ${nombreDestino}` : tipo === 'existente' ? 'Elige la cuenta' : 'Elige un cliente'}</span>
                </Principal>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
