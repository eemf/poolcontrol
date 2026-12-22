'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { ArrowRight, Loader2, PackageOpen, Plus, Search, Send, Trash2, Truck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AutocompleteInput } from '@/components/ui/autocomplete-input';
import { BLANCO, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { Compra, Producto, Sucursal } from '@/lib/tipos';
import { crearTrasladoInterSucursal, type InputItemTraslado } from '@/lib/firebase/servicios/traslados';

interface ItemEdicion extends InputItemTraslado {
  existenciaDisponible: number;
}

const aFecha = (f: any): Date => (f?.toDate ? f.toDate() : f instanceof Date ? f : new Date(f || 0));
const enfocar = (r: React.RefObject<HTMLInputElement | null>) =>
  setTimeout(() => {
    r.current?.focus();
    r.current?.select();
  }, 20);

/** Modal dividido de nuevo traslado: izquierda destino, ruta, total y nota; derecha buscador y lista de productos. */
export function ModalNuevoTraslado({
  open,
  onOpenChange,
  origenId,
  origenNombre,
  sucursales,
  productos,
  compras,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  origenId: string;
  origenNombre: string;
  sucursales: Sucursal[];
  productos: Producto[];
  compras: Compra[];
}) {
  const { firestore } = useFirebase();
  const { user, profile } = useUser();
  const { toast } = useToast();

  const [destinoId, setDestinoId] = useState('');
  const [items, setItems] = useState<ItemEdicion[]>([]);
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [prodId, setProdId] = useState('');
  const [cant, setCant] = useState('1');
  const [costo, setCosto] = useState('');

  const cantRef = useRef<HTMLInputElement>(null);
  const prodRef = useRef<HTMLInputElement>(null);
  const costoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (destinoId) enfocar(cantRef);
  }, [destinoId]);

  useEffect(() => {
    if (!open) {
      setDestinoId('');
      setItems([]);
      setNota('');
      setProdId('');
      setCant('1');
      setCosto('');
    }
  }, [open]);

  const destinos = useMemo(() => sucursales.filter((s) => s.id !== origenId), [sucursales, origenId]);
  const destino = destinos.find((s) => s.id === destinoId);

  const opcionesProductos = useMemo(
    () =>
      productos
        .filter((p) => (p.existencia ?? 0) > 0)
        .map((p) => ({
          value: p.id,
          label: p.nombre,
          description: `Disponible: ${p.existencia ?? 0} · Costo base: ${qq(p.precioCompra ?? 0)}`,
          badge: `${p.existencia ?? 0} uds`,
        })),
    [productos],
  );

  const prodActual = useMemo(() => productos.find((p) => p.id === prodId), [productos, prodId]);

  const costosRecientes = useMemo(() => {
    if (!prodActual || !compras.length) return [];
    const vistos = new Set<number>();
    const res: { costo: number; fecha: Date }[] = [];
    for (const c of compras) {
      const it = c.items?.find(
        (i) =>
          i.tipo === 'producto' &&
          (i.productoId === prodActual.id || i.nombreProducto.trim().toLowerCase() === prodActual.nombre.trim().toLowerCase()),
      );
      if (it && it.costoUnitario > 0 && !vistos.has(it.costoUnitario)) {
        vistos.add(it.costoUnitario);
        res.push({ costo: it.costoUnitario, fecha: aFecha(c.fecha) });
        if (res.length >= 4) break;
      }
    }
    return res;
  }, [prodActual, compras]);

  const elegirProducto = (id: string) => {
    setProdId(id);
    const p = productos.find((x) => x.id === id);
    if (!p) return;
    const ultimoCosto =
      compras
        .flatMap((c) => c.items || [])
        .find((i) => i.tipo === 'producto' && (i.productoId === p.id || i.nombreProducto.trim().toLowerCase() === p.nombre.trim().toLowerCase()))
        ?.costoUnitario ?? p.precioCompra ?? 0;
    setCosto(ultimoCosto > 0 ? ultimoCosto.toFixed(2) : '');
    enfocar(costoRef);
  };

  const agregar = () => {
    if (!prodActual) return;
    const cNum = Math.floor(Number(cant));
    const pNum = Number(costo) || 0;
    if (!cNum || cNum <= 0) {
      toast({ variant: 'destructive', title: 'Cantidad inválida', description: 'Escribe una cantidad mayor a cero.' });
      return;
    }
    const disponible = prodActual.existencia ?? 0;
    const yaEnLista = items.find((i) => i.productoOrigenId === prodActual.id)?.cantidad ?? 0;
    if (yaEnLista + cNum > disponible) {
      toast({
        variant: 'destructive',
        title: 'Stock insuficiente',
        description: `Solo hay ${disponible} unidades disponibles de ${prodActual.nombre}.`,
      });
      return;
    }

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productoOrigenId === prodActual.id);
      if (idx >= 0) {
        const copia = [...prev];
        copia[idx] = { ...copia[idx], cantidad: copia[idx].cantidad + cNum, costoUnitario: pNum };
        return copia;
      }
      return [
        ...prev,
        {
          productoOrigenId: prodActual.id,
          nombreProducto: prodActual.nombre,
          cantidad: cNum,
          costoUnitario: pNum,
          precioVenta: prodActual.precioVenta ?? 0,
          existenciaDisponible: disponible,
        },
      ];
    });
    setProdId('');
    setCant('1');
    setCosto('');
    enfocar(cantRef);
  };

  const total = items.reduce((s, i) => s + i.cantidad * i.costoUnitario, 0);
  const unidades = items.reduce((s, i) => s + i.cantidad, 0);
  const falta = !destinoId ? 'Elige la sucursal destino para empezar.' : !items.length ? 'Agrega al menos un producto.' : '';
  const cerrar = () => !enviando && onOpenChange(false);

  const enviar = async () => {
    if (!firestore || !user || !origenId || !destinoId || !items.length) return;
    setEnviando(true);
    try {
      const usuarioNombre = profile?.nombre || user.displayName || user.email || 'Usuario';
      await crearTrasladoInterSucursal(firestore, {
        sucursalOrigenId: origenId,
        sucursalDestinoId: destinoId,
        usuarioId: user.uid,
        usuarioNombre,
        items: items.map(({ existenciaDisponible: _, ...rest }) => rest),
        observacionesEnvio: nota.trim() || undefined,
      });
      toast({ title: 'Traslado enviado', description: `Se despacharon ${unidades} unidades hacia ${destino?.nombre || 'destino'}.` });
      onOpenChange(false);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'No se pudo enviar', description: e?.message || 'Inténtalo de nuevo.' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        className="max-w-[1000px] gap-0 overflow-visible rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0"
      >
        <div className="grid h-[min(640px,88dvh)] grid-cols-[300px_minmax(0,1fr)]">
          {/* Izquierda: destino, ruta, total y nota */}
          <aside className="flex flex-col gap-5 rounded-l-[26px] bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                <Truck className="h-[22px] w-[22px] text-sky-400" />Nuevo traslado
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">
                Descuenta de {origenNombre || 'esta sucursal'} al enviarlo.
              </DialogDescription>
            </div>

            <label className="block">
              <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Sucursal destino</span>
              <Select value={destinoId} onValueChange={setDestinoId}>
                <SelectTrigger className="h-11 rounded-full border-[#2e2e2e] bg-[#1e1e1e] px-4 text-[14px] font-semibold text-slate-100">
                  <SelectValue placeholder="Elegir sucursal…" />
                </SelectTrigger>
                <SelectContent className="font-body">
                  {destinos.map((s) => (
                    <SelectItem key={s.id} value={s.id} className="text-[14px]">{s.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#1e1e1e] px-3 py-2.5 text-[13px] font-semibold text-slate-200">
              <span className="truncate">{origenNombre || 'Origen'}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-sky-400" />
              <span className={destino ? 'truncate text-sky-400' : 'truncate text-slate-500'}>
                {destino?.nombre ?? 'Sin destino'}
              </span>
            </div>

            <div className="my-auto text-center">
              <p className="text-[13px] text-slate-400">Valor del traslado</p>
              <p className="text-[40px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">
                {qq(total)}
              </p>
              <p className="text-[12.5px] text-slate-400">
                {items.length ? `${items.length} ${items.length === 1 ? 'producto' : 'productos'} · ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}` : 'Sin productos todavía'}
              </p>
            </div>

            <label className="block">
              <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Observaciones (opcional)</span>
              <textarea
                rows={2}
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Ej: envío de fin de semana"
                className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#1e1e1e] px-3.5 py-2.5 text-[13.5px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>
          </aside>

          {/* Derecha: agregar producto + lista + botones */}
          <div className="flex min-h-0 min-w-0 flex-col gap-4 p-6">
            <div className={!destinoId ? 'pointer-events-none space-y-2.5 opacity-50' : 'space-y-2.5'}>
              <div className="flex items-end gap-2">
                <label className="w-[84px] shrink-0">
                  <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Cantidad</span>
                  <input
                    ref={cantRef}
                    inputMode="numeric"
                    value={cant}
                    disabled={!destinoId}
                    onChange={(e) => setCant(e.target.value.replace(/\D/g, ''))}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        enfocar(prodRef);
                      }
                    }}
                    aria-label="Cantidad"
                    placeholder="1"
                    className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-3 text-center text-[15px] font-bold tabular-nums text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none disabled:opacity-50"
                  />
                </label>

                <div className="min-w-0 flex-1">
                  <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Producto</span>
                  <AutocompleteInput
                    ref={prodRef}
                    placeholder={destinoId ? 'Buscar producto con stock…' : 'Elige primero el destino'}
                    icon={Search}
                    value={prodId}
                    aria-label="Producto"
                    options={opcionesProductos}
                    onValueChange={elegirProducto}
                    onEnterKey={() => enfocar(costoRef)}
                    onClick={(e) => e.currentTarget.select()}
                    disabled={!destinoId}
                    className="h-11 rounded-full border-[#2e2e2e] bg-[#252526] text-[15px]"
                  />
                </div>

                <label className="w-[120px] shrink-0">
                  <span className="mb-1 block pl-1 text-[12.5px] text-slate-400">Precio c/u</span>
                  <span className="relative block">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[14px] font-bold text-sky-400">Q</span>
                    <input
                      ref={costoRef}
                      inputMode="decimal"
                      value={costo}
                      disabled={!destinoId}
                      onChange={(e) => setCosto(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))}
                      onFocus={(e) => e.target.select()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          agregar();
                        }
                      }}
                      aria-label="Precio unitario"
                      placeholder="0.00"
                      className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-8 pr-3 text-[15px] font-bold tabular-nums text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none disabled:opacity-50"
                    />
                  </span>
                </label>

                <button
                  type="button"
                  onClick={agregar}
                  disabled={!destinoId || !prodActual}
                  aria-label="Agregar"
                  title="Agregar (Enter)"
                  style={BLANCO}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              {costosRecientes.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pl-1 text-[12px] text-slate-400">
                  <span>Costos recientes:</span>
                  {costosRecientes.map((r, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCosto(r.costo.toFixed(2))}
                      className="rounded-full bg-[#252526] px-2.5 py-0.5 font-semibold tabular-nums text-sky-400 hover:bg-[#313131]"
                    >
                      {qq(r.costo)} <span className="font-normal text-slate-500">({format(r.fecha, 'dd/MM')})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 custom-scrollbar">
              {items.length ? (
                <ul className="divide-y divide-[#2e2e2e]/60">
                  {items.map((it) => (
                    <li key={it.productoOrigenId} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-[#252526]/60">
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[15px] font-semibold text-slate-100">{it.nombreProducto}</span>
                        <span className="block text-[12.5px] text-slate-400 tabular-nums">
                          {it.cantidad} × {qq(it.costoUnitario)} · queda {it.existenciaDisponible - it.cantidad} en origen
                        </span>
                      </span>
                      <span className="text-[15px] font-bold tabular-nums text-slate-100">{qq(it.cantidad * it.costoUnitario)}</span>
                      <button
                        type="button"
                        aria-label={`Quitar ${it.nombreProducto}`}
                        onClick={() => setItems((prev) => prev.filter((x) => x.productoOrigenId !== it.productoOrigenId))}
                        className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-[#313131] hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                  <PackageOpen className="h-10 w-10 text-slate-600" strokeWidth={1.5} />
                  <p className="text-[15px] font-semibold text-slate-200">Aún no hay productos</p>
                  <p className="max-w-[320px] text-[13px] text-slate-400">
                    Escribe la cantidad, busca el producto y su precio. Enter pasa al siguiente campo y al final lo agrega.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              {falta && <p className="min-w-0 flex-1 truncate text-[13px] text-amber-400">{falta}</p>}
              <div className="ml-auto flex gap-2">
                <Secundario onClick={cerrar} disabled={enviando} className="bg-[#252526] px-6">Cancelar</Secundario>
                <button
                  type="button"
                  onClick={enviar}
                  disabled={enviando || !!falta}
                  style={BLANCO}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50"
                >
                  {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Enviar traslado
                </button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
