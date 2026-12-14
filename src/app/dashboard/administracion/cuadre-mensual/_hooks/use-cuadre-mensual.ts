'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, Timestamp } from 'firebase/firestore';
import { useFirebase, useCollection, useMemoFirebase, useUser } from '@/firebase';
import type { CuadreSemanal, Cuenta } from '@/lib/tipos';
import { useSucursal } from '@/hooks/use-sucursal';
import { useToast } from '@/hooks/use-toast';
import { realizarCuadreMensual, type CuadreMensualData } from '@/lib/firebase/servicios/cuadre-mensual';
import { format, subMonths, startOfMonth } from 'date-fns';

export type CuadreSemanalConId = CuadreSemanal & { id: string };

// Cada semana se suma ya redondeada a centavos, para que el total coincida con lo que se ve en cada fila.
const c2 = (n: number | undefined) => Math.round((n || 0) * 100) / 100;

/**
 * Hook de consolidación y cierre mensual a partir de cuadres semanales pendientes.
 * Filtra directamente en Firestore por `estadoMensual == 'pendiente'` para evitar leer todo el histórico.
 */
export function useCuadreMensual() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const { sucursalId, isLoading: isLoadingSucursal } = useSucursal();

  const router = useRouter();
  const [selectedCuadres, setSelectedCuadres] = useState<Set<string>>(new Set());
  const [balanceALiquidar, setBalanceALiquidar] = useState<number | ''>('');
  const [cuentaOrigenId, setCuentaOrigenId] = useState('');
  const [cuentaDestinoId, setCuentaDestinoId] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Consulta únicamente cuadres semanales pendientes de cierre mensual (sin orderBy compuesto para no requerir índice adicional)
  const cuadresQuery = useMemoFirebase(() => {
    if (!firestore || !sucursalId) return null;
    return query(
      collection(firestore, `sucursales/${sucursalId}/cuadre_semanal`),
      where('estadoMensual', '==', 'pendiente')
    );
  }, [firestore, sucursalId, refreshKey]);

  const cuentasQuery = useMemoFirebase(() => {
    if (!firestore || !sucursalId) return null;
    return query(collection(firestore, `sucursales/${sucursalId}/cuentas`));
  }, [firestore, sucursalId, refreshKey]);

  const { data: todosLosCuadres, isLoading, error } = useCollection<CuadreSemanalConId>(cuadresQuery);
  const { data: cuentas, isLoading: isLoadingCuentas } = useCollection<Cuenta>(cuentasQuery);
  
  // Ordena cronológicamente descendente en memoria los pocos registros pendientes
  const cuadresSemanales = useMemo(() => {
    if (!todosLosCuadres) return null;
    return [...todosLosCuadres].sort((a, b) => {
      const fa = a.fecha instanceof Timestamp ? a.fecha.toMillis() : 0;
      const fb = b.fecha instanceof Timestamp ? b.fecha.toMillis() : 0;
      return fb - fa;
    });
  }, [todosLosCuadres]);

  const handleSelectCuadre = (id: string, isSelected: boolean) => {
    setSelectedCuadres(prev => {
      const newSet = new Set(prev);
      if (isSelected) newSet.add(id);
      else newSet.delete(id);
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (!cuadresSemanales) return;
    if (selectedCuadres.size === cuadresSemanales.length) {
      setSelectedCuadres(new Set());
    } else {
      setSelectedCuadres(new Set(cuadresSemanales.map(c => c.id)));
    }
  };

  const resumenMensual = useMemo(() => {
    const resumenBase = {
      cantidad: 0,
      totalIngresosEfectivo: 0,
      totalIngresosTarjeta: 0,
      totalCompras: 0,
      totalGastos: 0,
      balanceNeto: 0,
      balanceLiquidado: 0,
    };
    
    if (!cuadresSemanales) return resumenBase;

    const seleccionados = cuadresSemanales.filter(c => selectedCuadres.has(c.id));
    
    return seleccionados.reduce((acc, cuadre) => {
      acc.cantidad++;
      acc.totalIngresosEfectivo = c2(acc.totalIngresosEfectivo + c2(cuadre.resumen.totalIngresosEfectivo));
      acc.totalIngresosTarjeta = c2(acc.totalIngresosTarjeta + c2(cuadre.resumen.totalIngresosTarjeta));
      acc.totalCompras = c2(acc.totalCompras + c2(cuadre.resumen.totalCompras));
      acc.totalGastos = c2(acc.totalGastos + c2(cuadre.resumen.totalGastos));
      acc.balanceNeto = c2(acc.balanceNeto + c2(cuadre.resumen.balanceNetoCalculado));
      acc.balanceLiquidado = c2(acc.balanceLiquidado + c2(cuadre.resumen.balanceLiquidado));
      return acc;
    }, resumenBase);
  }, [selectedCuadres, cuadresSemanales]);

  useEffect(() => {
    setBalanceALiquidar(resumenMensual.balanceLiquidado);
  }, [resumenMensual.balanceLiquidado]);

  useEffect(() => {
    if (cuentas && cuentas.length > 0) {
      if (!cuentaOrigenId) setCuentaOrigenId(cuentas[0].id);
      if (!cuentaDestinoId) setCuentaDestinoId(cuentas.length > 1 ? cuentas[1].id : cuentas[0].id);
    }
  }, [cuentas, cuentaOrigenId, cuentaDestinoId]);

  const handleProcess = async () => {
    if (!firestore || !user || !sucursalId || !cuentaOrigenId || !cuentaDestinoId) {
      toast({ title: "Atención", description: "Faltan datos de configuración (usuario o cuentas).", variant: "destructive" });
      return;
    }
    if (selectedCuadres.size === 0) {
      toast({ title: "Sin Selección", description: "Debes seleccionar al menos un cuadre semanal para procesar.", variant: "default" });
      return;
    }

    setIsProcessing(true);

    const seleccionados = cuadresSemanales ? cuadresSemanales.filter(c => selectedCuadres.has(c.id)) : [];
    let fechaPeriodoDate = new Date();
    if (seleccionados.length > 0) {
      fechaPeriodoDate = seleccionados[0].fecha.toDate();
    } else {
      const hoy = new Date();
      fechaPeriodoDate = hoy.getDate() <= 20 ? subMonths(hoy, 1) : hoy;
    }
    const mesCorrespondiente = format(fechaPeriodoDate, 'yyyy-MM');

    const data: CuadreMensualData = {
      usuarioId: user.uid,
      resumen: {
        totalIngresosEfectivo: resumenMensual.totalIngresosEfectivo,
        totalIngresosTarjeta: resumenMensual.totalIngresosTarjeta,
        totalCompras: resumenMensual.totalCompras,
        totalGastos: resumenMensual.totalGastos,
        balanceNetoCalculado: resumenMensual.balanceNeto,
        balanceLiquidado: Number(balanceALiquidar) || 0,
      },
      cuentas: {
        origenId: cuentaOrigenId,
        destinoId: cuentaDestinoId,
      },
      idsCuadresProcesados: Array.from(selectedCuadres),
      observaciones,
      mesCorrespondiente,
      fechaPeriodo: Timestamp.fromDate(startOfMonth(fechaPeriodoDate)),
    };

    try {
      await realizarCuadreMensual(firestore, sucursalId, data);
      toast({ title: "Cuadre Mensual Procesado", description: "El cuadre mensual se ha consolidado correctamente." });
      setSelectedCuadres(new Set());
      setObservaciones('');
      setBalanceALiquidar('');
      setRefreshKey((k) => k + 1);
      router.refresh();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (error: any) {
      console.error("Error al procesar cuadre mensual:", error);
      toast({ title: "Error al Procesar", description: error.message || 'Ocurrió un error inesperado.', variant: "destructive" });
    } finally {
      setIsProcessing(false);
      setIsConfirmOpen(false);
    }
  };

  const cargando = isLoading || isLoadingSucursal || isLoadingCuentas;

  return {
    cargando,
    error,
    cuadresSemanales,
    cuentas,
    selectedCuadres,
    handleSelectCuadre,
    handleSelectAll,
    resumenMensual,
    balanceALiquidar,
    setBalanceALiquidar,
    cuentaOrigenId,
    setCuentaOrigenId,
    cuentaDestinoId,
    setCuentaDestinoId,
    observaciones,
    setObservaciones,
    isProcessing,
    isConfirmOpen,
    setIsConfirmOpen,
    handleProcess,
  };
}
