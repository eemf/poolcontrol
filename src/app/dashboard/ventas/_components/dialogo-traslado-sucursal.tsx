'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { ArrowRightLeft, Building2, Loader2, User } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import type { Cliente, Sucursal, Venta } from '@/lib/tipos';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AutocompleteInput, type AutocompleteOption } from '@/components/ui/autocomplete-input';
import { SurfaceCard } from '@/components/comunes';

interface DialogoTrasladoSucursalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venta: Venta | null;
  sucursalActualId: string;
  procesando: boolean;
  onConfirmar: (params: {
    sucursalOrigenNombre: string;
    sucursalDestinoId: string;
    sucursalDestinoNombre: string;
    clienteDestinoId: string;
    clienteDestinoNombre: string;
    ventaDestinoExistenteId?: string | null;
  }) => Promise<void> | void;
}

/**
 * Modal para trasladar el saldo pendiente de una cuenta hacia otra sucursal,
 * permitiendo seleccionar el cliente destino (aunque tenga otro distintivo) y elegir
 * entre crear una nueva cuenta o sumarlo a una cuenta abierta en esa sucursal.
 */
export function DialogoTrasladoSucursal({
  open,
  onOpenChange,
  venta,
  sucursalActualId,
  procesando,
  onConfirmar,
}: DialogoTrasladoSucursalProps) {
  const { firestore } = useFirebase();

  const [sucursalDestinoId, setSucursalDestinoId] = useState('');
  const [clienteDestinoId, setClienteDestinoId] = useState('');
  const [ventaDestinoExistenteId, setVentaDestinoExistenteId] = useState<string>('nueva');

  // Reiniciar selecciones al abrir/cerrar
  useEffect(() => {
    if (!open) {
      setSucursalDestinoId('');
      setClienteDestinoId('');
      setVentaDestinoExistenteId('nueva');
    }
  }, [open]);

  useEffect(() => {
    setClienteDestinoId('');
    setVentaDestinoExistenteId('nueva');
  }, [sucursalDestinoId]);

  useEffect(() => {
    setVentaDestinoExistenteId('nueva');
  }, [clienteDestinoId]);

  // 1. Sucursales disponibles
  const sucursalesQuery = useMemoFirebase(
    () => (firestore && open ? query(collection(firestore, 'sucursales'), orderBy('idSucursal')) : null),
    [firestore, open]
  );
  const { data: sucursales } = useCollection<Sucursal>(sucursalesQuery);

  const sucursalActual = useMemo(
    () => (sucursales || []).find((s) => s.id === sucursalActualId),
    [sucursales, sucursalActualId]
  );

  const sucursalesDestino = useMemo(
    () => (sucursales || []).filter((s) => s.id !== sucursalActualId),
    [sucursales, sucursalActualId]
  );

  // 2. Clientes de la sucursal destino seleccionada
  const clientesDestinoQuery = useMemoFirebase(
    () =>
      firestore && open && sucursalDestinoId
        ? query(collection(firestore, `sucursales/${sucursalDestinoId}/clientes`), orderBy('nombre'))
        : null,
    [firestore, open, sucursalDestinoId]
  );
  const { data: clientesDestino, isLoading: cargandoClientes } =
    useCollection<Cliente>(clientesDestinoQuery);

  const clientesOptions: AutocompleteOption[] = useMemo(
    () =>
      (clientesDestino || [])
        .filter((c) => c.id !== '0')
        .map((c) => ({
          value: c.id,
          label: `${c.nombre}${c.idcliente ? ` (#${c.idcliente})` : ''}`,
        })),
    [clientesDestino]
  );

  const clienteDestinoObj = useMemo(
    () => (clientesDestino || []).find((c) => c.id === clienteDestinoId),
    [clientesDestino, clienteDestinoId]
  );

  // 3. Cuentas abiertas/pendientes del cliente seleccionado en la sucursal destino
  const ventasClienteDestinoQuery = useMemoFirebase(
    () =>
      firestore && open && sucursalDestinoId && clienteDestinoId
        ? query(
            collection(firestore, `sucursales/${sucursalDestinoId}/ventas`),
            where('clienteId', '==', clienteDestinoId)
          )
        : null,
    [firestore, open, sucursalDestinoId, clienteDestinoId]
  );
  const { data: ventasClienteDestino } = useCollection<Venta>(ventasClienteDestinoQuery);

  const cuentasAbiertasDestino = useMemo(
    () =>
      (ventasClienteDestino || []).filter(
        (v) => (v.estado === 'Pendiente de pago' || v.estado === 'credito') && (v.saldo || 0) > 0
      ),
    [ventasClienteDestino]
  );

  const sucursalDestinoObj = useMemo(
    () => sucursalesDestino.find((s) => s.id === sucursalDestinoId),
    [sucursalesDestino, sucursalDestinoId]
  );

  const handleConfirmar = () => {
    if (!sucursalDestinoObj || !clienteDestinoObj || !venta) return;
    onConfirmar({
      sucursalOrigenNombre: sucursalActual?.nombre || sucursalActualId,
      sucursalDestinoId: sucursalDestinoObj.id,
      sucursalDestinoNombre: sucursalDestinoObj.nombre,
      clienteDestinoId: clienteDestinoObj.id,
      clienteDestinoNombre: clienteDestinoObj.nombre,
      ventaDestinoExistenteId: ventaDestinoExistenteId === 'nueva' ? null : ventaDestinoExistenteId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !procesando && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg rounded-2xl bg-[#1e1e1e] border border-[#2e2e2e] p-5 sm:p-6 text-slate-100 font-body">
        <DialogHeader className="text-left space-y-2">
          <div className="flex items-center gap-3 pr-6">
            <div className="h-10 w-10 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-headline text-lg text-slate-100">
                Trasladar Cuenta a Otra Sucursal
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Envía el saldo pendiente de esta cuenta hacia otra ubicación.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {venta && (
          <div className="space-y-4">
            <SurfaceCard variant="surface" className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <User className="h-4 w-4 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-100 truncate">
                    {venta.nombreCliente}
                  </p>
                  <p className="text-[0.6875rem] text-slate-400">Venta #{venta.idVenta}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[0.6875rem] text-slate-400">Saldo a trasladar</p>
                <p className="text-base font-bold text-amber-400 tabular-nums">
                  Q{(venta.saldo || 0).toFixed(2)}
                </p>
              </div>
            </SurfaceCard>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-300 ml-1">
                1. Sucursal destino
              </Label>
              <Select value={sucursalDestinoId} onValueChange={setSucursalDestinoId}>
                <SelectTrigger className="rounded-full h-9 bg-[#252526] border-[#2e2e2e] text-slate-100">
                  <SelectValue placeholder="Seleccionar sucursal..." />
                </SelectTrigger>
                <SelectContent className="bg-[#252526] border-[#2e2e2e] text-slate-100">
                  {sucursalesDestino.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {sucursalDestinoId && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-300 ml-1">
                  2. Cliente en {sucursalDestinoObj?.nombre}
                </Label>
                <AutocompleteInput
                  placeholder={
                    cargandoClientes
                      ? 'Cargando clientes de destino...'
                      : 'Buscar cliente en sucursal destino...'
                  }
                  options={clientesOptions}
                  value={clienteDestinoId}
                  onValueChange={setClienteDestinoId}
                  disabled={cargandoClientes}
                />
              </div>
            )}

            {sucursalDestinoId && clienteDestinoId && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-300 ml-1">
                  3. Cuenta destino para {clienteDestinoObj?.nombre}
                </Label>
                <Select
                  value={ventaDestinoExistenteId}
                  onValueChange={setVentaDestinoExistenteId}
                >
                  <SelectTrigger className="rounded-full h-9 bg-[#252526] border-[#2e2e2e] text-slate-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#252526] border-[#2e2e2e] text-slate-100">
                    <SelectItem value="nueva">
                      Crear nueva cuenta a crédito en {sucursalDestinoObj?.nombre}
                    </SelectItem>
                    {cuentasAbiertasDestino.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        Agregar a Venta #{v.idVenta} ({v.estado === 'credito' ? 'Crédito' : 'Pendiente'} • Q
                        {(v.saldo || 0).toFixed(2)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex flex-row items-center justify-between gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={procesando}
            onClick={() => onOpenChange(false)}
            className="rounded-full h-9 px-5 bg-[#252526] border-[#2e2e2e] hover:bg-[#313131] text-slate-200 font-semibold text-xs"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={procesando || !sucursalDestinoId || !clienteDestinoId}
            onClick={handleConfirmar}
            className="rounded-full h-9 px-5 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs"
          >
            {procesando ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ArrowRightLeft className="mr-2 h-4 w-4" />
            )}
            Confirmar Traslado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

