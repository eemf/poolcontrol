'use client';

import { useEffect, useMemo, useState } from 'react';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { ArrowRightLeft, Building2, Search } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import type { Cliente, Sucursal, Venta } from '@/lib/tipos';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AutocompleteInput, type AutocompleteOption } from '@/components/ui/autocomplete-input';
import { cn } from '@/lib/utils';
import { BLANCO, Ilustracion, Principal, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Inicial, Marca } from './traslado-cuenta-dividido';

type Props = {
  open: boolean; onOpenChange: (o: boolean) => void; venta: Venta | null; sucursalActualId: string; procesando: boolean;
  onConfirmar: (p: { sucursalOrigenNombre: string; sucursalDestinoId: string; sucursalDestinoNombre: string; clienteDestinoId: string; clienteDestinoNombre: string; ventaDestinoExistenteId?: string | null }) => Promise<void> | void;
};

const Paso = ({ n, t, children }: { n: number; t: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <p className="pr-8 text-[13px] font-medium text-slate-400">{n}. {t}</p>
    {children}
  </section>
);
const Dato = ({ k, v, vacio }: { k: string; v?: string; vacio: string }) => (
  <div className="flex justify-between gap-3 py-0.5"><span className="text-slate-500">{k}</span><span className={cn('truncate text-right', v ? 'text-slate-200' : 'text-slate-600')}>{v || vacio}</span></div>
);

/** Traslado de un crédito a otra sucursal en estilo «Dividido»: a la izquierda qué sale y el recorrido; a la derecha sucursal, cliente y cuenta. */
export function TrasladoSucursalDividido({ open, onOpenChange, venta, sucursalActualId, procesando, onConfirmar }: Props) {
  const { firestore } = useFirebase();
  const [sucId, setSucId] = useState('');
  const [cliId, setCliId] = useState('');
  const [cuentaId, setCuentaId] = useState('nueva');
  useEffect(() => { if (!open) { setSucId(''); setCliId(''); setCuentaId('nueva'); } }, [open]);
  useEffect(() => { setCliId(''); setCuentaId('nueva'); }, [sucId]);
  useEffect(() => { setCuentaId('nueva'); }, [cliId]);

  const qSuc = useMemoFirebase(() => (firestore && open ? query(collection(firestore, 'sucursales'), orderBy('idSucursal')) : null), [firestore, open]);
  const { data: sucursales } = useCollection<Sucursal>(qSuc);
  const qCli = useMemoFirebase(() => (firestore && open && sucId ? query(collection(firestore, `sucursales/${sucId}/clientes`), orderBy('nombre')) : null), [firestore, open, sucId]);
  const { data: clientes, isLoading: cargando } = useCollection<Cliente>(qCli);
  const qVen = useMemoFirebase(() => (firestore && open && sucId && cliId ? query(collection(firestore, `sucursales/${sucId}/ventas`), where('clienteId', '==', cliId)) : null), [firestore, open, sucId, cliId]);
  const { data: ventas } = useCollection<Venta>(qVen);

  const actual = sucursales?.find((s) => s.id === sucursalActualId);
  const destinos = useMemo(() => (sucursales || []).filter((s) => s.id !== sucursalActualId), [sucursales, sucursalActualId]);
  const suc = destinos.find((s) => s.id === sucId);
  const opciones = useMemo<AutocompleteOption[]>(() => (clientes || []).filter((c) => c.id !== '0').map((c) => ({ value: c.id, label: `${c.nombre}${c.idcliente ? ` (#${c.idcliente})` : ''}` })), [clientes]);
  const cli = clientes?.find((c) => c.id === cliId);
  const abiertas = useMemo(() => (ventas || []).filter((v) => (v.estado === 'Pendiente de pago' || v.estado === 'credito') && (v.saldo || 0) > 0), [ventas]);
  const cuenta = abiertas.find((v) => v.id === cuentaId);

  const confirmar = () => {
    if (!suc || !cli || !venta) return;
    onConfirmar({ sucursalOrigenNombre: actual?.nombre || sucursalActualId, sucursalDestinoId: suc.id, sucursalDestinoNombre: suc.nombre, clienteDestinoId: cli.id, clienteDestinoNombre: cli.nombre, ventaDestinoExistenteId: cuentaId === 'nueva' ? null : cuentaId });
  };
  if (!venta) return null;
  const saldo = venta.saldo || 0;
  const filas = [{ id: 'nueva', t: 'Cuenta nueva a crédito', s: `Se abre en ${suc?.nombre ?? 'la sucursal'}` }, ...abiertas.map((v) => ({ id: v.id, t: `Agregar a la venta #${v.idVenta}`, s: `${v.estado === 'credito' ? 'Crédito' : 'Pendiente'} · ${qq(v.saldo || 0)}` }))];

  return (
    <Dialog open={open} onOpenChange={(o) => !procesando && onOpenChange(o)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[290px_minmax(0,1fr)]">
          <aside className="flex h-[500px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><Building2 className="h-[22px] w-[22px] text-cyan-400" />Otra sucursal</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">El crédito pasa a otra ubicación</DialogDescription>
            </div>
            <div className="flex items-center gap-3">
              <Inicial n={venta.nombreCliente} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-[12px] text-slate-500">Sale de {actual?.nombre ?? 'esta sucursal'}</p>
                <p className="truncate text-[14px] font-bold text-slate-50">{venta.nombreCliente} <span className="font-medium text-slate-500">#{venta.idVenta}</span></p>
              </div>
            </div>
            <div className="mt-2 text-center">
              <p className="text-[13px] text-slate-400">Saldo a trasladar</p>
              <p className="text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-amber-400">{qq(saldo)}</p>
            </div>
            <div className="mt-auto border-t border-dashed border-[#2e2e2e] pt-3 text-[13px]">
              <p className="pb-1 text-slate-500">Llega a</p>
              <Dato k="Sucursal" v={suc?.nombre} vacio="Sin elegir" />
              <Dato k="Cliente" v={cli?.nombre} vacio="Sin elegir" />
              <Dato k="Cuenta" v={cli ? (cuenta ? `Venta #${cuenta.idVenta}` : 'Nueva a crédito') : undefined} vacio="—" />
            </div>
          </aside>

          <div className="flex h-[500px] min-w-0 flex-col gap-4 p-6">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
              <Paso n={1} t="Sucursal destino">
                {destinos.length === 0 ? <p className="text-[13px] text-slate-500">No hay otras sucursales.</p> : (
                  <div className="flex flex-wrap gap-2">
                    {destinos.map((s) => (
                      <button key={s.id} type="button" aria-pressed={s.id === sucId} onClick={() => setSucId(s.id)} style={s.id === sucId ? BLANCO : undefined}
                        className={cn('h-10 rounded-full px-4 text-[13.5px] font-semibold transition-colors', s.id === sucId ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>{s.nombre}</button>
                    ))}
                  </div>
                )}
              </Paso>
              {suc && (
                <Paso n={2} t={`Cliente en ${suc.nombre}`}>
                  <AutocompleteInput placeholder={cargando ? 'Cargando clientes…' : 'Buscar cliente…'} options={opciones} value={cliId} onValueChange={setCliId}
                    disabled={cargando} icon={Search} className="h-11 rounded-full border-[#2e2e2e] bg-[#252526] text-[14px] text-slate-100" />
                </Paso>
              )}
              {cli && (
                <Paso n={3} t={`Cuenta para ${cli.nombre}`}>
                  <div className="space-y-2">
                    {filas.map((f) => {
                      const on = f.id === cuentaId;
                      return (
                        <button key={f.id} type="button" aria-pressed={on} onClick={() => setCuentaId(f.id)}
                          className={cn('flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors', on ? 'bg-sky-500/10' : 'bg-[#252526] hover:bg-[#313131]')}>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block truncate text-[14px] font-semibold text-slate-100">{f.t}</span>
                            <span className="block truncate text-[12px] text-slate-400">{f.s}</span>
                          </span>
                          <Marca on={on} />
                        </button>
                      );
                    })}
                  </div>
                </Paso>
              )}
              {!suc && <Ilustracion compacto icono={<Building2 className="h-7 w-7" />} titulo="Elige a dónde va" texto="Luego eliges el cliente y si se abre una cuenta nueva o se suma a una que ya tiene." />}
            </div>
            <div className="flex gap-2">
              <Secundario onClick={() => onOpenChange(false)} disabled={procesando}>Cancelar</Secundario>
              <Principal onClick={confirmar} disabled={procesando || !suc || !cli} cargando={procesando} className="min-w-0 flex-1">
                {!procesando && <ArrowRightLeft className="h-4 w-4 shrink-0" />}
                <span className="truncate">{!suc ? 'Elige la sucursal' : !cli ? 'Elige el cliente' : `Trasladar ${qq(saldo)} a ${suc.nombre}`}</span>
              </Principal>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
