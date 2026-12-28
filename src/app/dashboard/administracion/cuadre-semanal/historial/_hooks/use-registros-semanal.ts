'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { doc, getDoc, type Firestore } from 'firebase/firestore';
import type { CuadreSemanalConId } from './use-historial-cuadre-semanal';

// Grupos de registros procesados: [título, ruta de la colección, ids, monto y nombre de cada documento].
type Grupo = { titulo: string; ruta: string; ids: string[]; monto: (d: any) => number; nombre: (d: any) => string };

function useRegistros(firestore: Firestore | null, grupos: Grupo[]) {
  const [filas, setFilas] = useState<{ key: string; titulo: string; sub: string; monto: number; t: number }[] | null>(null);
  useEffect(() => {
    if (!firestore) return;
    let vivo = true;
    Promise.all(grupos.flatMap((g) => (g.ids || []).map(async (id) => {
      const s = await getDoc(doc(firestore, g.ruta, id));
      if (!s.exists()) return null;
      const d: any = s.data();
      const f = d.fecha || d.fechaEnvio || d.fechaTraslado;
      return { key: `${g.titulo}/${g.ruta}/${id}`, titulo: g.nombre(d), sub: `${g.titulo}${f?.toDate ? ` · ${format(f.toDate(), 'd MMM · h:mm a', { locale: es })}` : ''}`, monto: g.monto(d) || 0, t: f?.toMillis ? f.toMillis() : 0 };
    }))).then((r) => vivo && setFilas((r.filter((x) => x && Math.abs(x.monto) >= 0.005) as any[]).sort((a, b) => b.t - a.t))).catch(() => vivo && setFilas([]));
    return () => { vivo = false; };
  }, [firestore]); // eslint-disable-line react-hooks/exhaustive-deps
  return filas;
}

/** Lo que entró y salió en un cuadre semanal, con cada registro. Se usa con key={c.id}: los lee una sola vez al montarse. */
export function useRegistrosSemanal(c: CuadreSemanalConId, firestore: Firestore | null, sucursalId: string | null) {
  const r = c.resumen, ids = c.idsProcesados, s = `sucursales/${sucursalId}`;
  const entra = r.totalIngresosEfectivo + r.totalIngresosTarjeta + (r.totalIngresosTragamonedas || 0) + (r.totalIngresosTraslados || 0) + (r.totalIngresosTrasladosCuentas || 0);
  const sale = r.totalCompras + r.totalGastos + (r.totalEgresosTrasladosCuentas || 0);
  const cuenta = (d: any) => `Cuenta de ${d.clienteDestinoNombre}`;
  const entradas = useRegistros(firestore, [
    { titulo: 'Efectivo', ruta: `${s}/cierre_caja`, ids: ids.ingresosEfectivo, monto: (d) => d.totalLiquidado, nombre: (d) => `Cierre #${d.idCuadre}` },
    { titulo: 'Tarjeta', ruta: `${s}/cierre_caja`, ids: ids.ingresosTarjeta, monto: (d) => d.pagosTarjeta, nombre: (d) => `Cierre #${d.idCuadre}` },
    { titulo: 'Tragamonedas', ruta: `${s}/cuadre_tragamonedas`, ids: ids.ingresosTragamonedas || [], monto: (d) => d.gananciaATrasladar, nombre: (d) => `Cuadre #${d.idCuadre}` },
    { titulo: 'Traslado', ruta: 'traslados', ids: ids.ingresosTraslados || [], monto: (d) => d.costoTotalTraslado, nombre: (d) => `#TR-${d.idTraslado} a ${d.sucursalDestinoNombre}` },
    { titulo: 'Cuenta trasladada', ruta: 'traslados_cuentas', ids: ids.ingresosTrasladosCuentas || [], monto: (d) => d.montoPagadoEnDestino, nombre: cuenta },
  ]);
  const salidas = useRegistros(firestore, [
    { titulo: 'Compra', ruta: `${s}/compras`, ids: ids.compras, monto: (d) => d.montoTotal, nombre: (d) => `Compra #${d.idCompra} · ${d.proveedorNombre || 'Sin proveedor'}` },
    { titulo: 'Gasto', ruta: `${s}/gastos`, ids: ids.gastos, monto: (d) => d.monto, nombre: (d) => d.descripcion },
    { titulo: 'Cuenta trasladada', ruta: 'traslados_cuentas', ids: ids.egresosTrasladosCuentas || [], monto: (d) => d.montoPagadoEnDestino, nombre: cuenta },
  ]);
  return { entra, sale, entradas, salidas };
}
