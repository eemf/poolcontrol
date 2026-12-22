'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, Search, UserRoundPen } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { Nota } from '@/components/ui/nota';
import { Ilustracion, Principal, qq, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Inicial } from './traslado-cuenta-dividido';
import type { V } from './comun';

type S = V['formProps']['state'];

/** Corregir el cliente de la cuenta abierta: a la izquierda la cuenta y el cambio; a la derecha a quién pasa. */
export function CambioClienteDividido({ open, onOpenChange, s, onConfirmar }: {
  open: boolean; onOpenChange: (o: boolean) => void; s: S; onConfirmar: (id: string) => Promise<boolean>;
}) {
  const v = s.ventaActiva;
  const [id, setId] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (open) setId(''); }, [open]);

  const opciones = useMemo(() => s.opcionesClientes.filter((o) => o.value !== v?.clienteId), [s.opcionesClientes, v?.clienteId]);
  const nuevo = opciones.find((o) => o.value === id)?.label ?? '';
  const credito = v?.estado === 'credito';
  // El punto de venta maneja una sola cuenta pendiente por cliente; en crédito puede tener varias.
  const choque = id ? (credito ? s.ventasACredito : s.ventasPendientes).find((x) => x.clienteId === id) : undefined;
  const bloqueado = !credito && !!choque;

  const confirmar = async () => {
    setOcupado(true);
    const ok = await onConfirmar(id);
    setOcupado(false);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open && !!v} onOpenChange={(o) => !ocupado && onOpenChange(o)}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[720px] gap-0 overflow-visible rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        {v && (
          <div className="grid grid-cols-[260px_minmax(0,1fr)]">
            <aside className="flex h-[400px] flex-col gap-4 rounded-l-[26px] bg-[#252526] p-6">
              <div className="text-center">
                <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><UserRoundPen className="h-[22px] w-[22px] text-sky-400" />Cambiar cliente</DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] text-slate-400">Cuenta #{v.idVenta} · {credito ? 'Crédito' : 'Pendiente'}</DialogDescription>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-2">
                <div className="flex items-center gap-3">
                  <Inicial n={v.nombreCliente} />
                  <div className="min-w-0 leading-tight"><p className="text-[12px] text-slate-500">Está a nombre de</p><p className="truncate text-[14px] font-bold text-slate-300 line-through decoration-slate-500">{v.nombreCliente}</p></div>
                </div>
                <ArrowDown className="ml-3 h-4 w-4 text-slate-500" />
                <div className="flex items-center gap-3">
                  <Inicial n={nuevo || '?'} activo={!!nuevo} />
                  <div className="min-w-0 leading-tight"><p className="text-[12px] text-slate-500">Pasa a nombre de</p><p className="truncate text-[14px] font-bold text-slate-50">{nuevo || 'Elige un cliente'}</p></div>
                </div>
              </div>
              <div className="border-t border-dashed border-[#2e2e2e] pt-3 text-[13px]">
                <div className="flex justify-between py-0.5"><span className="text-slate-500">Total</span><span className="tabular-nums text-slate-200">{qq(v.total)}</span></div>
                <div className="flex justify-between py-0.5"><span className="text-slate-400">Saldo</span><span className="font-bold tabular-nums text-amber-400">{qq(v.saldo)}</span></div>
              </div>
            </aside>

            <div className="flex h-[400px] min-w-0 flex-col gap-4 p-6">
              <div>
                <p className="mb-1.5 text-[13px] font-medium text-slate-400">Cliente correcto</p>
                <AutocompleteInput options={opciones} value={id} onValueChange={setId} placeholder="Buscar cliente…" icon={Search} disabled={ocupado} autoFocus />
              </div>
              {bloqueado ? (
                <Nota tono="error">{nuevo} ya tiene una cuenta pendiente (#{choque!.idVenta}). Para juntarlas usa «Trasladar cuenta».</Nota>
              ) : choque ? (
                <Nota tono="aviso">{nuevo} ya tiene otra cuenta a crédito (#{choque.idVenta}); quedará con las dos.</Nota>
              ) : (
                <Ilustracion compacto tono="sky" icono={<UserRoundPen className="h-7 w-7" />} titulo="Solo cambia el nombre"
                  texto="Los productos, el saldo y los pagos de la cuenta quedan igual. Úsalo cuando se consignó otro cliente por error." />
              )}
              <div className="mt-auto flex gap-2">
                <Secundario onClick={() => onOpenChange(false)} disabled={ocupado}>Cancelar</Secundario>
                <Principal onClick={confirmar} disabled={!id || bloqueado || ocupado} cargando={ocupado} className="min-w-0 flex-1">
                  {!ocupado && <UserRoundPen className="h-4 w-4 shrink-0" />}<span className="truncate">Cambiar cliente</span>
                </Principal>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
