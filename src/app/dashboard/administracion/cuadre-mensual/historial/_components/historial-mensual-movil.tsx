'use client';

import { EsqueletoLista } from '@/components/movil/esqueleto';
import React, { useEffect, useState } from 'react';
import { format, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { doc, getDoc, type Firestore } from 'firebase/firestore';
import { ArrowRight, CalendarCheck, Loader2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { CIFRA } from '@/components/movil/fuentes';
import { Vacio } from '@/components/movil/vacio';
import { HojaMovil } from '@/components/movil/hoja';
import { q } from '@/components/movil/filas';
import { FilaPlana } from '@/components/movil/monto-grande';
import { BotonLupa, CampoLupa } from '@/components/movil/lupa';
import { FilaMov, PASO, VerMas } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { Cabecera } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { useHistorialCuadreMensual, type CuadreMensualConId as C } from '../_hooks/use-historial-cuadre-mensual';

const qN = (n: number) => (n < 0 ? `−${q(-n)}` : q(n));
const fecha = (c: C) => format(c.fecha.toDate(), 'd MMM yyyy · h:mm a', { locale: es });
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Mes al que corresponde el cuadre (mismo criterio que la vista de escritorio). */
const mes = (c: C) => {
  if (c.fechaPeriodo) return mayus(format(c.fechaPeriodo.toDate(), 'MMMM yyyy', { locale: es }));
  const [y, m] = (c.mesCorrespondiente || '').split('-').map(Number);
  if (y && m) return mayus(format(new Date(y, m - 1, 1), 'MMMM yyyy', { locale: es }));
  const f = new Date(c.fecha.toDate().getTime() - 5 * 3600 * 1000);
  return mayus(format(f.getDate() <= 20 ? subMonths(f, 1) : f, 'MMMM yyyy', { locale: es }));
};

/** Historial de cuadres mensuales en una hoja emergente; el hook solo se monta la primera vez que se abre. */
export function HojaHistorialMensual({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [usada, setUsada] = useState(open);
  useEffect(() => { if (open) setUsada(true); }, [open]);
  return usada ? <Historial open={open} onOpenChange={onOpenChange} /> : null;
}

function Historial({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const h = useHistorialCuadreMensual();
  const [abierto, setAbierto] = useState<C | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [cuantos, setCuantos] = useState(PASO);
  const lista = h.cuadresFiltrados;
  useEffect(() => setCuantos(PASO), [lista]);

  const pagina = abierto ? (
    <>
      <Cabecera titulo={mes(abierto)} sub={`Cuadre mensual #${abierto.idCuadreMensual} · ${fecha(abierto)}`} onAtras={() => setAbierto(null)} />
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-8 space-y-4"><Detalle c={abierto} firestore={h.firestore} sucursalId={h.sucursalId} /></div>
    </>
  ) : null;

  return (
    <HojaMovil open={open} onOpenChange={(o) => { if (!o) setAbierto(null); onOpenChange(o); }} titulo="Historial de cuadres mensuales" altoFijo="90dvh"
      pagina={pagina ? { contenido: pagina, onAtras: () => setAbierto(null) } : undefined}>
      <div className="flex-1 flex flex-col">
        {buscando ? <CampoLupa valor={h.filtro} onCambio={h.setFiltro} placeholder="Número o nota…" onCerrar={() => setBuscando(false)} />
          : (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[12.5px] text-[#8A97AB]">{!h.cargando && lista.length > 0 && `${lista.length} ${lista.length === 1 ? 'cuadre' : 'cuadres'}`}</p>
            <BotonLupa onClick={() => setBuscando(true)} />
          </div>
        )}

        <div className="mt-1 flex-1 flex flex-col divide-y divide-[#EEF1F6]">
          {h.error ? <Vacio icono={CalendarCheck} titulo="No se pudo cargar" texto={h.error.message} />
            : h.cargando ? <EsqueletoLista className="mt-1" />
            : lista.length === 0 ? <Vacio icono={CalendarCheck} titulo={h.filtro ? 'Sin resultados' : 'No hay cuadres mensuales'}
                texto={h.filtro ? `Ningún cuadre con «${h.filtro}».` : 'Los meses cerrados aparecerán aquí.'} />
            : lista.slice(0, cuantos).map((c) => (
              <FilaMov key={c.id} icono={CalendarCheck} tono="verde" titulo={mes(c)} sub={`#${c.idCuadreMensual} · ${fecha(c)}`}
                cifra={qN(c.resumen.balanceLiquidado)} pie={`${c.idsCuadresProcesados?.length || 0} semanas`} onClick={() => setAbierto(c)} />
            ))}
        </div>
        {!h.cargando && <VerMas resto={lista.length - cuantos} onClick={() => setCuantos(cuantos + PASO)} />}
      </div>
    </HojaMovil>
  );
}

/** Detalle: lo liquidado y entre qué cuentas, el cálculo (sin ceros) y las semanas que entraron. */
function Detalle({ c, firestore, sucursalId }: { c: C; firestore: Firestore | null; sucursalId: string | null }) {
  const r = c.resumen;
  const [semanas, setSemanas] = useState<any[] | null>(null);
  useEffect(() => {
    if (!firestore || !sucursalId) return;
    let vivo = true;
    Promise.all((c.idsCuadresProcesados || []).map((id) => getDoc(doc(firestore, `sucursales/${sucursalId}/cuadre_semanal`, id))))
      .then((ds) => vivo && setSemanas(ds.filter((d) => d.exists()).map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.fecha?.toMillis?.() || 0) - (a.fecha?.toMillis?.() || 0))))
      .catch(() => vivo && setSemanas([]));
    return () => { vivo = false; };
  }, [c, firestore, sucursalId]);

  const filas: [string, number, boolean][] = [
    ['Efectivo', r.totalIngresosEfectivo, true], ['Tarjeta', r.totalIngresosTarjeta, true], ['Tragamonedas', r.totalIngresosTragamonedas, true],
    ['Compras', r.totalCompras, false], ['Gastos', r.totalGastos, false],
  ];
  const distinto = Math.abs(r.balanceLiquidado - r.balanceNetoCalculado) >= 0.005;
  const titulo = 'text-[13px] font-semibold text-[#5A6B85] px-1 mb-1.5';

  return (
    <>
      <div className="rounded-2xl bg-white px-4 py-3.5">
        <p className="text-[13.5px] text-[#5A6B85]">Liquidado</p>
        <p className={cn(CIFRA, 'text-[30px] leading-tight', r.balanceLiquidado < 0 && 'text-[#C0392B]')}>{qN(r.balanceLiquidado)}</p>
        {distinto && <p className="text-[13px] text-[#5A6B85] tabular-nums">Calculado {qN(r.balanceNetoCalculado)}</p>}
        {c.cuentas?.origenNombre && (
          <p className="mt-3 pt-3 border-t border-[#EEF1F6] flex items-center gap-2 text-[14px] font-semibold">
            <span className="font-normal text-[#5A6B85]">Cuenta</span><span className="truncate">{c.cuentas.origenNombre}</span>
            {c.cuentas.destinoNombre !== c.cuentas.origenNombre && <><ArrowRight className="h-4 w-4 shrink-0 text-[#8A97AB]" /><span className="truncate">{c.cuentas.destinoNombre}</span></>}
          </p>
        )}
      </div>

      {filas.some(([, v]) => v) && (
        <div>
          <p className={titulo}>Cálculo</p>
          <div className="rounded-2xl bg-white px-4">
            {filas.filter(([, v]) => v).map(([t, v, entra]) => <FilaPlana key={t} t={t} v={entra ? q(v) : `−${q(v)}`} clase={entra ? undefined : 'text-[#C0392B]'} />)}
            <FilaPlana t="Balance calculado" v={qN(r.balanceNetoCalculado)} fuerte />
          </div>
        </div>
      )}

      <div>
        <p className={titulo}>Semanas{semanas ? ` (${semanas.length})` : ''}</p>
        <div className="rounded-2xl bg-white px-4 divide-y divide-[#EEF1F6]">
          {!semanas ? <div className="py-4 grid place-items-center"><Loader2 className="h-5 w-5 animate-spin text-[#0B7C77]" /></div>
            : semanas.map((s) => (
              <div key={s.id} className="py-3 flex items-center gap-3">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold truncate">Cuadre semanal #{s.idCuadreSemanal}</span>
                  <span className="block text-[12.5px] text-[#8A97AB] mt-0.5 truncate">{s.fecha?.toDate ? format(s.fecha.toDate(), 'd MMM yyyy · h:mm a', { locale: es }) : ''}</span>
                </span>
                <span className="text-[15px] font-bold tabular-nums">{qN(s.resumen?.balanceLiquidado || 0)}</span>
              </div>
            ))}
        </div>
      </div>

      {c.observaciones && (
        <div>
          <p className={titulo}>Nota</p>
          <p className="rounded-2xl bg-white px-4 py-3 text-[15px]">{c.observaciones}</p>
        </div>
      )}
    </>
  );
}
