'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Loader2, PackageCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BLANCO, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { Producto, TrasladoInterSucursal } from '@/lib/tipos';
import { recibirTrasladoInterSucursal } from '@/lib/firebase/servicios/traslados';

/** Modal dividido para confirmar recepción: izquierda resumen y nota; derecha vinculación de cada producto local. */
export function ModalRecibirTraslado({
  traslado,
  productosLocales,
  onCerrar,
}: {
  traslado: TrasladoInterSucursal | null;
  productosLocales: Producto[];
  onCerrar: () => void;
}) {
  const { firestore } = useFirebase();
  const { user, profile } = useUser();
  const { toast } = useToast();

  const [mapeo, setMapeo] = useState<Record<number, string>>({});
  const [nota, setNota] = useState('');
  const [recibiendo, setRecibiendo] = useState(false);

  // Auto-emparejar por nombre exacto al abrir
  useEffect(() => {
    if (!traslado) return;
    const inicial: Record<number, string> = {};
    traslado.items.forEach((it, idx) => {
      const match = productosLocales.find(
        (p) => p.nombre.trim().toLowerCase() === it.nombreProducto.trim().toLowerCase(),
      );
      inicial[idx] = match ? match.id : '__nuevo__';
    });
    setMapeo(inicial);
    setNota('');
  }, [traslado, productosLocales]);

  const confirmar = async () => {
    if (!firestore || !user || !traslado) return;
    setRecibiendo(true);
    try {
      const usuarioNombre = profile?.nombre || user.displayName || user.email || 'Usuario';
      const mapeoFinal: Record<number, string> = {};
      Object.entries(mapeo).forEach(([k, v]) => {
        if (v && v !== '__nuevo__') mapeoFinal[Number(k)] = v;
      });
      await recibirTrasladoInterSucursal(
        firestore,
        traslado.id,
        user.uid,
        usuarioNombre,
        nota.trim() || undefined,
        Object.keys(mapeoFinal).length ? mapeoFinal : undefined,
      );
      toast({
        title: 'Traslado recibido',
        description: `Se sumaron ${traslado.cantidadTotalItems} unidades al inventario de ${traslado.sucursalDestinoNombre}.`,
      });
      onCerrar();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'No se pudo recibir', description: e?.message || 'Inténtalo de nuevo.' });
    } finally {
      setRecibiendo(false);
    }
  };

  return (
    <Dialog open={!!traslado} onOpenChange={(o) => !o && !recibiendo && onCerrar()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => recibiendo && e.preventDefault()}
        className="max-w-[920px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0"
      >
        {traslado && (
          <div className="grid max-h-[88dvh] grid-cols-[290px_minmax(0,1fr)]">
            <aside className="flex flex-col gap-5 bg-[#252526] p-6">
              <div>
                <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                  <PackageCheck className="h-[22px] w-[22px] text-emerald-400" />Recibir #TR-{traslado.idTraslado}
                </DialogTitle>
                <DialogDescription className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-400">
                  <span className="truncate">{traslado.sucursalOrigenNombre}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                  <span className="truncate text-slate-200">{traslado.sucursalDestinoNombre}</span>
                </DialogDescription>
              </div>

              <div className="my-auto">
                <Cifra
                  etiqueta="Total a recibir"
                  valor={qq(traslado.costoTotalTraslado)}
                  color="text-emerald-400"
                  pie={`${traslado.items.length} ${traslado.items.length === 1 ? 'producto' : 'productos'} · ${traslado.cantidadTotalItems} uds`}
                />
              </div>

              <label className="block">
                <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Nota de recepción (opcional)</span>
                <textarea
                  rows={2}
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Ej: recibido completo"
                  className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#1e1e1e] px-3.5 py-2.5 text-[13.5px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </label>
            </aside>

            <div className="flex min-h-0 min-w-0 flex-col gap-4 p-6">
              <div>
                <p className="text-[14px] font-semibold text-slate-100">A qué producto local se suma cada artículo</p>
                <p className="text-[12.5px] text-slate-400">Si coincide por nombre se vincula solo; puedes cambiarlo o crear uno nuevo.</p>
              </div>

              <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 custom-scrollbar">
                <ul className="divide-y divide-[#2e2e2e]/70">
                  {traslado.items.map((it, idx) => {
                    const selId = mapeo[idx] ?? '__nuevo__';
                    const local = productosLocales.find((p) => p.id === selId);
                    const esNuevo = selId === '__nuevo__' || !local;
                    return (
                      <li key={idx} className="space-y-2 py-3 first:pt-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 truncate text-[14.5px] font-semibold text-slate-100">
                            {it.cantidad} × {it.nombreProducto}
                          </span>
                          <span className="shrink-0 text-[12.5px] font-semibold tabular-nums">
                            {esNuevo ? (
                              <span className="text-amber-400">Se creará nuevo</span>
                            ) : (
                              <span className="text-emerald-400">
                                Stock {local.existencia ?? 0} → {(local.existencia ?? 0) + it.cantidad}
                              </span>
                            )}
                          </span>
                        </div>
                        <Select value={selId} onValueChange={(v) => setMapeo((p) => ({ ...p, [idx]: v }))}>
                          <SelectTrigger className="h-10 rounded-full border-[#2e2e2e] bg-[#252526] px-4 text-[13px] text-slate-100">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="max-h-64 font-body">
                            <SelectItem value="__nuevo__" className="text-[13px] font-semibold text-amber-400">
                              + Crear como producto nuevo (&quot;{it.nombreProducto}&quot;)
                            </SelectItem>
                            <SelectSeparator className="bg-[#2e2e2e]" />
                            {productosLocales.map((p) => (
                              <SelectItem key={p.id} value={p.id} className="text-[13px]">
                                {p.nombre} · stock {p.existencia ?? 0}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Secundario onClick={onCerrar} disabled={recibiendo} className="bg-[#252526] px-6">Cancelar</Secundario>
                <button
                  type="button"
                  onClick={confirmar}
                  disabled={recibiendo}
                  style={BLANCO}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-6 text-[14px] font-bold hover:bg-emerald-500 disabled:opacity-50"
                >
                  {recibiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                  Confirmar recepción
                </button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
