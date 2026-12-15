'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { collection, doc, query, where } from 'firebase/firestore';
import { ReceiptText } from '@/components/movil/iconos';
import { Vacio } from '@/components/movil/vacio';
import { EsqueletoLista } from '@/components/movil/esqueleto';
import { useCollection, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { Pago, Venta } from '@/lib/tipos';
import type { PagoConDocId, VentaAgrupada } from '@/app/dashboard/historial-ventas/_hooks/use-historial-ventas';
import { useToast } from '@/hooks/use-toast';
import { anularVentaCompleta, cambiarMetodoPago } from '@/lib/firebase/servicios/ventas-historial';
import { CapaConfirmar, CuerpoVenta } from './historial-ventas-movil';
import { PaginaHoja } from './comun';

/**
 * «Ver venta completa» dentro de la MISMA hoja: devuelve la página «Venta #n» (lee solo esa venta y sus pagos, con
 * anular y cambiar forma de pago) y su confirmación; quien la usa pasa `pagina`, `capa` y `bloqueada` a su HojaMovil.
 * `abrir` recibe el id del documento de la venta.
 */
export function useVentaCompleta(atras: string, /** Al cambiar (otro registro, hoja cerrada) se vuelve al contenido. */ clave: unknown) {
  const { firestore, user } = useFirebase();
  const { sucursalId } = useSucursal();
  const { toast } = useToast();
  const [id, setId] = useState<string | null>(null);
  const [va, setVa] = useState<VentaAgrupada | null>(null);
  const [pc, setPc] = useState<PagoConDocId | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const cancelar = () => { setVa(null); setPc(null); };
  const cerrar = () => { if (!ocupado) { cancelar(); setId(null); } };
  useEffect(() => { setVa(null); setPc(null); setId(null); }, [clave]);

  // Las mismas operaciones que el historial de ventas del escritorio.
  const confirmar = async () => {
    if (!firestore || !sucursalId || !user || ocupado) return;
    setOcupado(true);
    try {
      if (va) {
        await anularVentaCompleta(firestore, sucursalId, va.ventaDocId, user.uid);
        toast({ title: 'Venta anulada', description: `La venta #${va.idVenta} se anuló.` });
        cancelar(); setId(null);
      } else if (pc) {
        const nuevo = pc.metodoPago === 'Efectivo' ? 'Tarjeta' : 'Efectivo';
        await cambiarMetodoPago(firestore, sucursalId, pc.id, nuevo);
        toast({ title: 'Forma de pago cambiada', description: `El pago #${pc.idPago} ahora es ${nuevo}.` });
        cancelar();
      }
    } catch (e: any) {
      toast({ title: 'No se pudo completar', description: e?.message || 'Intente de nuevo.', variant: 'destructive' });
    } finally {
      setOcupado(false);
    }
  };

  return {
    abrir: (ventaId: string) => { cancelar(); setId(ventaId); },
    pagina: id ? {
      onAtras: cerrar,
      contenido: (
        <PaginaHoja atras={atras} titulo={`Venta #${id}`} onAtras={cerrar} ocupado={ocupado}>
          <Contenido id={id} onAnular={setVa} onCambiar={setPc} />
        </PaginaHoja>
      ),
    } : undefined,
    capa: <CapaConfirmar va={va} pc={pc} ocupado={ocupado} onConfirmar={confirmar} onCancelar={cancelar} />,
    bloqueada: ocupado,
  };
}

function Contenido({ id, onAnular, onCambiar }: { id: string; onAnular: (v: VentaAgrupada) => void; onCambiar: (p: PagoConDocId) => void }) {
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const { data: venta, isLoading: cargaVenta } = useDoc<Venta>(useMemoFirebase(
    () => (firestore && sucursalId ? doc(firestore, `sucursales/${sucursalId}/ventas`, id) : null), [firestore, sucursalId, id]));
  const { data: pagos, isLoading: cargaPagos } = useCollection<Pago>(useMemoFirebase(
    () => (firestore && sucursalId ? query(collection(firestore, `sucursales/${sucursalId}/pagos`), where('ventaDocId', '==', id)) : null), [firestore, sucursalId, id]));

  const v = useMemo((): VentaAgrupada | null => {
    if (!venta) return null;
    const lista = [...(pagos || [])].sort((a, b) => toDate(b.fecha).getTime() - toDate(a.fecha).getTime()) as PagoConDocId[];
    return {
      ventaDocId: id, idVenta: venta.idVenta, clienteNombre: venta.nombreCliente || lista[0]?.clienteNombre || 'Consumidor final',
      totalPagadoPeriodo: lista.reduce((t, p) => t + (p.montoTotalPagado || 0), 0),
      ventaTotal: venta.total, saldoActual: venta.saldo || 0, estadoVenta: venta.estado,
      fueCredito: venta.estado === 'credito' || !!venta.fueCredito, pagos: lista, ventaOriginal: venta,
    };
  }, [venta, pagos, id]);

  if (cargaVenta || cargaPagos) return <EsqueletoLista className="mt-1" />;
  if (!v) return <Vacio icono={ReceiptText} titulo="La venta ya no existe" texto="Pudo haberse anulado o eliminado." />;
  return <CuerpoVenta v={v} onAnular={() => onAnular(v)} onCambiar={onCambiar} />;
}
