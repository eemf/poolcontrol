'use client';

import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, ChevronRight, PackageCheck, Plus } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { Cabecera, CampoBuscar, norm } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { recibirTrasladoInterSucursal } from '@/lib/firebase/servicios/traslados';
import type { Producto, TrasladoInterSucursal } from '@/lib/tipos';

const NUEVO = '__nuevo__';

/** Recibir un traslado en el teléfono: cada producto se suma a uno de aquí (o se crea nuevo) y se confirma. */
export function RecibirTrasladoMovil({ traslado: tr, productos, onCerrar }: { traslado: TrasladoInterSucursal | null; productos: Producto[]; onCerrar: () => void }) {
  const { firestore } = useFirebase();
  const { user, profile } = useUser();
  const { toast } = useToast();
  const [mapeo, setMapeo] = useState<Record<number, string>>({});
  const [nota, setNota] = useState('');
  const [recibiendo, setRecibiendo] = useState(false);
  const [eligiendo, setEligiendo] = useState<number | null>(null);

  // Al abrir: cada producto se enlaza al de aquí con el mismo nombre; si no hay, se creará nuevo.
  useEffect(() => {
    if (!tr) { setMapeo({}); setNota(''); setEligiendo(null); return; }
    setMapeo((prev) => Object.fromEntries(tr.items.map((it, i) => [i, prev[i] ?? productos.find((p) => norm(p.nombre) === norm(it.nombreProducto))?.id ?? NUEVO])));
  }, [tr?.id, productos]); // eslint-disable-line react-hooks/exhaustive-deps

  const recibir = async () => {
    if (!firestore || !user || !tr) return;
    setRecibiendo(true);
    try {
      await recibirTrasladoInterSucursal(firestore, tr.id, user.uid, profile?.nombre || user.displayName || user.email || 'Usuario', nota.trim() || undefined, mapeo);
      toast({ title: 'Traslado recibido', description: `Entraron ${tr.cantidadTotalItems} unidades al inventario y se registró la compra por ${q(tr.costoTotalTraslado)}.` });
      onCerrar();
    } catch (e: any) {
      toast({ title: 'No se pudo recibir el traslado', description: e?.message || 'Intenta de nuevo.', variant: 'destructive' });
    } finally {
      setRecibiendo(false);
    }
  };

  const pagina = tr && eligiendo !== null ? (
    <ElegirDestino nombre={tr.items[eligiendo].nombreProducto} productos={productos} valor={mapeo[eligiendo]}
      onElegir={(id) => { setMapeo({ ...mapeo, [eligiendo]: id }); setEligiendo(null); }} onAtras={() => setEligiendo(null)} />
  ) : null;
  const fecha = tr?.fechaEnvio?.toDate ? format(tr.fechaEnvio.toDate(), "d MMM yyyy · h:mm a", { locale: es }) : '';

  return (
    <HojaMovil open={!!tr} onOpenChange={(o) => !o && !recibiendo && onCerrar()} icono={PackageCheck} altoFijo="85dvh"
      titulo={tr ? `Recibir traslado #TR-${tr.idTraslado}` : ''} sub={tr ? `De ${tr.sucursalOrigenNombre} · ${fecha}` : ''}
      pagina={pagina ? { contenido: pagina, onAtras: () => setEligiendo(null) } : undefined}
      accion={{ texto: tr ? `Recibir ${tr.cantidadTotalItems} ${tr.cantidadTotalItems === 1 ? 'unidad' : 'unidades'} · ${q(tr.costoTotalTraslado)}` : '', onClick: recibir, cargando: recibiendo }}>
      {tr && (
        <>
          {tr.observacionesEnvio && <p className="rounded-2xl bg-[#F4F7FB] px-4 py-3 text-[14px] text-[#5A6B85] italic">«{tr.observacionesEnvio}»</p>}
          <div>
            <p className="text-[13px] font-semibold text-[#5A6B85] mb-1 px-1">Revisa a qué producto de aquí se suma cada uno</p>
            <div className="divide-y divide-[#EEF1F6]">
              {tr.items.map((it, i) => {
                const local = productos.find((p) => p.id === mapeo[i]);
                const antes = local?.existencia ?? 0;
                return (
                  <button key={i} type="button" onClick={() => setEligiendo(i)} className="w-full py-3 flex items-center gap-3 text-left active:bg-[#F6F8FB]">
                    <span className="flex-1 min-w-0 leading-tight">
                      <span className="block text-[15px] font-semibold truncate">{it.cantidad} × {it.nombreProducto}</span>
                      {local ? (
                        <span className="block text-[12.5px] text-[#1F8A4C] mt-0.5 truncate">
                          {norm(local.nombre) === norm(it.nombreProducto) ? 'Se suma' : `Se suma a ${local.nombre}`} · existencia {antes} → {antes + it.cantidad}
                        </span>
                      ) : <span className="block text-[12.5px] text-[#B26A00] mt-0.5">Se crea como producto nuevo</span>}
                    </span>
                    <span className="text-[15px] font-bold tabular-nums">{q(it.costoTotal ?? it.cantidad * it.costoUnitario)}</span>
                    <ChevronRight className="h-5 w-5 text-[#B7C1D1] shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
          <label className="block">
            <span className="block text-[13px] font-semibold text-[#5A6B85] mb-1 px-1">Nota (opcional)</span>
            <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={2} placeholder="Ej. llegó una caja golpeada"
              className="w-full rounded-2xl bg-[#F4F7FB] px-4 py-3 text-[16px] outline-none resize-none placeholder:text-[#8A97AB]" />
          </label>
        </>
      )}
    </HojaMovil>
  );
}

function ElegirDestino({ nombre, productos, valor, onElegir, onAtras }: { nombre: string; productos: Producto[]; valor?: string; onElegir: (id: string) => void; onAtras: () => void }) {
  const [texto, setTexto] = useState('');
  const lista = productos.filter((p) => norm(p.nombre).includes(norm(texto))).slice(0, 80);
  return (
    <>
      <Cabecera titulo={nombre} onAtras={onAtras} />
      <CampoBuscar valor={texto} onCambio={setTexto} placeholder="Buscar producto de aquí…" />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 space-y-3">
        <button type="button" onClick={() => onElegir(NUEVO)} className="w-full rounded-2xl bg-white px-4 py-3.5 flex items-center gap-3 text-left text-[#0B7C77] font-semibold active:bg-[#F4F7FB]">
          <Plus className="h-5 w-5 shrink-0" /><span className="flex-1 min-w-0 truncate">Crear como nuevo «{nombre}»</span>
          {valor === NUEVO && <Check className="h-5 w-5 shrink-0" strokeWidth={2.5} />}
        </button>
        <div className="rounded-2xl bg-white divide-y divide-[#EEF1F6]">
          {lista.map((p) => (
            <button key={p.id} type="button" onClick={() => onElegir(p.id)} className="w-full px-4 py-3 flex items-center gap-3 text-left active:bg-[#F4F7FB]">
              <span className={cn('flex-1 min-w-0 text-[15.5px] font-semibold truncate', p.id === valor && 'text-[#0B7C77]')}>{p.nombre}</span>
              <span className="text-[12.5px] text-[#8A97AB] tabular-nums shrink-0">{p.existencia ?? 0} en existencia</span>
              {p.id === valor && <Check className="h-5 w-5 text-[#0B7C77] shrink-0" strokeWidth={2.5} />}
            </button>
          ))}
          {!lista.length && <p className="px-4 py-6 text-center text-[14px] text-[#8A97AB]">Ningún producto coincide.</p>}
        </div>
      </div>
    </>
  );
}
