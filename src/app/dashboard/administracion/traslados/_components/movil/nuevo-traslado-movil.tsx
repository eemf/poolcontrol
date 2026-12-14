'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowLeftRight, ChevronRight, Minus, Plus, X } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { Cabecera, CampoBuscar, norm } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { crearTrasladoInterSucursal, type InputItemTraslado } from '@/lib/firebase/servicios/traslados';
import type { Compra, Producto, Sucursal } from '@/lib/tipos';

const toDate = (f: any): Date => (typeof f?.toDate === 'function' ? f.toDate() : new Date(f));

/** Nuevo traslado en el teléfono: destino, productos (con existencia y costo) y nota; se envía de una vez. */
export function NuevoTrasladoMovil({ open, onOpenChange, origenId, origenNombre, sucursales, productos, compras }: {
  open: boolean; onOpenChange: (o: boolean) => void; origenId: string; origenNombre: string;
  sucursales: Sucursal[]; productos: Producto[]; compras: Compra[];
}) {
  const { firestore } = useFirebase();
  const { user, profile } = useUser();
  const { toast } = useToast();
  const [destino, setDestino] = useState('');
  const [items, setItems] = useState<InputItemTraslado[]>([]);
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pagina, setPagina] = useState<'destino' | 'producto' | null>(null);

  useEffect(() => {
    if (!open) return;
    setDestino(''); setItems([]); setNota(''); setPagina('destino');
  }, [open]);

  const destinos = sucursales.filter((s) => s.id !== origenId);
  const nombreDestino = destinos.find((s) => s.id === destino)?.nombre;
  const total = items.reduce((s, it) => s + it.cantidad * it.costoUnitario, 0);
  const unidades = items.reduce((s, it) => s + it.cantidad, 0);

  const enviar = async () => {
    if (!firestore || !user || !destino || !items.length) return;
    setEnviando(true);
    try {
      await crearTrasladoInterSucursal(firestore, {
        sucursalOrigenId: origenId, sucursalDestinoId: destino, usuarioId: user.uid,
        usuarioNombre: profile?.nombre || user.displayName || user.email || 'Usuario', items, observacionesEnvio: nota.trim() || undefined,
      });
      toast({ title: 'Traslado enviado', description: `Salieron ${unidades} unidades hacia ${nombreDestino}.` });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: 'No se pudo enviar el traslado', description: e?.message || 'Intenta de nuevo.', variant: 'destructive' });
    } finally {
      setEnviando(false);
    }
  };

  const contenido = pagina === 'destino' ? (
    <>
      <Cabecera titulo="¿A qué sucursal?" onAtras={() => (destino ? setPagina(null) : onOpenChange(false))} />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
        <div className="rounded-2xl bg-white divide-y divide-[#EEF1F6]">
          {destinos.map((s) => (
            <button key={s.id} type="button" onClick={() => { setDestino(s.id); setPagina(items.length ? null : 'producto'); }}
              className={cn('w-full px-4 py-3.5 text-left text-[15.5px] font-semibold active:bg-[#F4F7FB]', s.id === destino && 'text-[#0B7C77]')}>{s.nombre}</button>
          ))}
          {!destinos.length && <p className="px-4 py-6 text-center text-[14px] text-[#8A97AB]">No hay otras sucursales.</p>}
        </div>
      </div>
    </>
  ) : pagina === 'producto' ? (
    <ElegirProducto productos={productos} compras={compras} items={items} onAtras={() => setPagina(null)}
      onAgregar={(it) => {
        const i = items.findIndex((x) => x.productoOrigenId === it.productoOrigenId);
        setItems(i >= 0 ? items.map((x, j) => (j === i ? { ...x, cantidad: x.cantidad + it.cantidad, costoUnitario: it.costoUnitario } : x)) : [...items, it]);
        setPagina(null);
      }} />
  ) : null;

  return (
    <HojaMovil open={open} onOpenChange={(o) => !enviando && onOpenChange(o)} icono={ArrowLeftRight} altoFijo="85dvh" titulo="Nuevo traslado" sub={`Sale de ${origenNombre}`}
      pagina={contenido ? { contenido, onAtras: () => (pagina === 'destino' && !destino ? onOpenChange(false) : setPagina(null)) } : undefined}
      accion={{ texto: items.length ? `Enviar ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'} · ${q(total)}` : 'Agrega productos para enviar', onClick: enviar, cargando: enviando, deshabilitada: !destino || !items.length }}>
      <button type="button" onClick={() => setPagina('destino')} className="w-full h-14 px-4 rounded-2xl bg-[#F4F7FB] flex items-center gap-3 text-left active:bg-[#E9EEF5]">
        <span className="text-[13.5px] text-[#5A6B85]">Enviar a</span>
        <span className={cn('flex-1 min-w-0 text-right text-[15.5px] font-semibold truncate', !nombreDestino && 'text-[#0B7C77]')}>{nombreDestino || 'Elegir'}</span>
        <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
      </button>

      <div>
        <p className="text-[13px] font-semibold text-[#5A6B85] mb-1 px-1">{items.length ? `Productos (${items.length})` : 'Productos'}</p>
        <div className="divide-y divide-[#EEF1F6]">
          {items.map((it) => (
            <div key={it.productoOrigenId} className="py-2.5 flex items-center gap-3">
              <span className="flex-1 min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold truncate">{it.nombreProducto}</span>
                <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 tabular-nums">{it.cantidad} × {q(it.costoUnitario)}</span>
              </span>
              <span className="text-[15px] font-bold tabular-nums">{q(it.cantidad * it.costoUnitario)}</span>
              <button type="button" aria-label={`Quitar ${it.nombreProducto}`} onClick={() => setItems(items.filter((x) => x !== it))}
                className="h-8 w-8 rounded-full bg-[#F1F4F8] grid place-items-center text-[#5A6B85] active:bg-[#FBE3E0] active:text-[#C0392B]"><X className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" disabled={!destino} onClick={() => setPagina('producto')}
          className="mt-2 w-full h-12 rounded-full border-2 border-dashed border-[#C9D3E1] text-[#0B7C77] text-[15px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 active:bg-[#F2FAF9]">
          <Plus className="h-5 w-5" />Agregar producto
        </button>
      </div>

      <label className="block">
        <span className="block text-[13px] font-semibold text-[#5A6B85] mb-1 px-1">Nota (opcional)</span>
        <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={2} placeholder="Ej. reabastecer refrescos"
          className="w-full rounded-2xl bg-[#F4F7FB] px-4 py-3 text-[16px] outline-none resize-none placeholder:text-[#8A97AB]" />
      </label>
    </HojaMovil>
  );
}

/** Buscar un producto con existencia y elegir cantidad (hasta lo que queda) y costo. */
function ElegirProducto({ productos, compras, items, onAgregar, onAtras }: {
  productos: Producto[]; compras: Compra[]; items: InputItemTraslado[]; onAgregar: (it: InputItemTraslado) => void; onAtras: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [prod, setProd] = useState<Producto | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [costo, setCosto] = useState<number | ''>('');

  const yaVa = (p: Producto) => items.find((x) => x.productoOrigenId === p.id)?.cantidad || 0;
  const libre = (p: Producto) => (p.existencia ?? 0) - yaVa(p);
  // Costos de las compras recientes de un producto (el más reciente primero, sin repetir).
  const historialDe = (p: Producto) => {
    const r: { fecha: Date; costo: number }[] = [];
    for (const c of compras) {
      const it = c.items?.find((i) => i.tipo === 'producto' && (i.productoId === p.id || norm(i.nombreProducto) === norm(p.nombre)));
      if (it && it.costoUnitario > 0 && !r.some((x) => x.costo === it.costoUnitario)) r.push({ fecha: toDate(c.fecha), costo: it.costoUnitario });
    }
    return r.slice(0, 4);
  };
  const historial = useMemo(() => (prod ? historialDe(prod) : []), [prod]); // eslint-disable-line react-hooks/exhaustive-deps
  const elegir = (p: Producto) => { setProd(p); setCantidad(1); setCosto(historialDe(p)[0]?.costo ?? p.precioCompra ?? ''); };

  const lista = productos.filter((p) => libre(p) > 0 && norm(p.nombre).includes(norm(texto))).slice(0, 60);
  const max = prod ? libre(prod) : 0;
  const listo = !!prod && cantidad > 0 && cantidad <= max && costo !== '';
  const agregar = () => listo && onAgregar({ productoOrigenId: prod!.id, nombreProducto: prod!.nombre, cantidad, costoUnitario: Number(costo), precioVenta: prod!.precioVenta });

  if (!prod) return (
    <>
      <Cabecera titulo="Agregar producto" onAtras={onAtras} />
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar producto…" />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
        <div className="rounded-2xl bg-white divide-y divide-[#EEF1F6]">
          {lista.map((p) => (
            <button key={p.id} type="button" onClick={() => elegir(p)} className="w-full px-4 py-3 flex items-center gap-3 text-left active:bg-[#F4F7FB]">
              <span className="flex-1 min-w-0 text-[15.5px] font-semibold truncate">{p.nombre}</span>
              <span className="text-[12.5px] text-[#8A97AB] tabular-nums shrink-0">{libre(p)} disponibles</span>
            </button>
          ))}
          {!lista.length && <p className="px-4 py-6 text-center text-[14px] text-[#8A97AB]">{texto ? 'Ningún producto coincide.' : 'No hay productos con existencia.'}</p>}
        </div>
      </div>
    </>
  );

  return (
    <>
      <Cabecera titulo={prod.nombre} onAtras={() => setProd(null)} />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 space-y-3">
        <div className="rounded-2xl bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex-1 font-semibold">Cantidad</span>
            <button type="button" aria-label="Menos" disabled={cantidad <= 1} onClick={() => setCantidad(cantidad - 1)} className="h-10 w-10 rounded-full bg-[#F1F4F8] grid place-items-center disabled:opacity-40"><Minus className="h-4 w-4" /></button>
            <input inputMode="numeric" value={cantidad} onFocus={(e) => e.target.select()} onChange={(e) => setCantidad(parseInt(e.target.value.replace(/\D/g, '') || '0', 10))}
              className={cn('w-14 text-center bg-transparent text-[20px] font-bold tabular-nums outline-none', cantidad > max && 'text-[#C0392B]')} />
            <button type="button" aria-label="Más" disabled={cantidad >= max} onClick={() => setCantidad(cantidad + 1)} className="h-10 w-10 rounded-full bg-[#F1F4F8] grid place-items-center disabled:opacity-40"><Plus className="h-4 w-4" /></button>
          </div>
          <p className={cn('text-[12.5px] mt-1', cantidad > max ? 'text-[#C0392B]' : 'text-[#8A97AB]')}>
            {cantidad > max ? `Solo hay ${max} disponibles` : `${max} disponibles`}
          </p>
        </div>
        <div className="rounded-2xl bg-white overflow-hidden"><FilaMonto key={prod.id} etiqueta="Costo por unidad" valor={costo} onCambio={setCosto} onListo={agregar} /></div>
        {historial.length > 0 && (
          <div>
            <p className="text-[13px] font-semibold text-[#5A6B85] mb-1.5 px-1">Costos de compras recientes</p>
            <div className="flex flex-wrap gap-1.5">
              {historial.map((h, i) => (
                <button key={i} type="button" onClick={() => setCosto(h.costo)}
                  className={cn('h-9 px-3 rounded-full text-[13.5px] font-semibold tabular-nums', costo === h.costo ? 'bg-[#0B7C77] text-white' : 'bg-white')}>
                  {q(h.costo)} <span className="font-normal opacity-70">· {format(h.fecha, 'd MMM', { locale: es })}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#E3E8F0] bg-[#F4F7FB]">
        <button type="button" disabled={!listo} onClick={agregar} className="w-full h-12 rounded-full bg-[#0B7C77] text-white text-[16px] font-semibold disabled:opacity-40">
          Agregar{listo ? ` · ${q(cantidad * Number(costo))}` : ''}
        </button>
      </div>
    </>
  );
}
