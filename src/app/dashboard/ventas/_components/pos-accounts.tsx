'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import { SurfaceCard, PillTabs } from '@/components/comunes';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from "@/components/ui/button";
import { 
  FileClock, 
  CreditCard, 
  Coins, 
  GlassWater, 
  Gift, 
  PencilIcon, 
  CheckCircle, 
  ReceiptText, 
  BadgeCheck, 
  BadgeHelp, 
  PieChart, 
  Clock, 
  User, 
  UserPlus,
  Sigma,
  ArrowRightLeft,
  Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Timestamp } from 'firebase/firestore';
import type { Venta, DetalleVenta } from '@/lib/tipos';
import { PermissionGuard } from '@/components/permission-guard';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const toDate = (fecha: any): Date => {
  if (fecha instanceof Timestamp) return fecha.toDate();
  if (fecha instanceof Date) return fecha;
  if (typeof fecha === 'string') {
    const d = new Date(fecha);
    if (!isNaN(d.getTime())) return d;
  }
  return new Date(0);
};

interface POSAccountsProps {
  state: {
    vistaCuentas: 'pendientes' | 'credito';
    filtroCuentas: string;
    ventasPendientes: Venta[];
    ventasACredito: Venta[];
    idVentaActiva: string | null;
    clientesConCreditoIds: Set<string>;
    clientesConConsumoInternoIds: Set<string>;
    clientesExistentesIds?: Set<string>;
    procesandoCredito: string | null;
    ultimaCuentaModificadaId?: string | null;
  };
  actions: {
    setVistaCuentas: (val: 'pendientes' | 'credito') => void;
    setFiltroCuentas: (val: string) => void;
    manejarClickEditar: (venta: Venta) => void;
    handleTap: (venta: Venta) => void;
    abrirDialogoConsumoInterno: (venta: Venta) => void;
    manejarClickPasarACredito: (venta: Venta) => void;
    abrirDialogoPago: (venta: Venta) => void;
    abrirDialogoTraslado?: (venta: Venta) => void;
    abrirDialogoTrasladoSucursal?: (venta: Venta) => void;
    manejarRestaurarCliente?: (venta: Venta) => void;
  };
  refs: {
    filtroCuentasInputRef: React.RefObject<HTMLInputElement | null>;
  };
}

interface FilaBotonesAccionCuentaProps {
  venta: Venta;
  permiteConsumoInterno: boolean;
  clienteEliminado: boolean;
  esVentaCredito: boolean;
  idVentaActiva: string | null;
  procesandoCredito: string | null;
  actions: POSAccountsProps['actions'];
}

function FilaBotonesAccionCuenta({
  venta,
  permiteConsumoInterno,
  clienteEliminado,
  esVentaCredito,
  idVentaActiva,
  procesandoCredito,
  actions,
}: FilaBotonesAccionCuentaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [mostrarTexto, setMostrarTexto] = useState(true);

  useEffect(() => {
    const checkSpace = () => {
      if (!containerRef.current || !measureRef.current) return;
      const availableWidth = containerRef.current.clientWidth;
      const requiredWidth = measureRef.current.offsetWidth;
      if (availableWidth > 0 && requiredWidth > 0) {
        setMostrarTexto(availableWidth >= requiredWidth + 4);
      }
    };

    checkSpace();

    const observer = new ResizeObserver(() => {
      checkSpace();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    if (measureRef.current) {
      observer.observe(measureRef.current);
    }

    return () => observer.disconnect();
  }, [
    permiteConsumoInterno,
    clienteEliminado,
    esVentaCredito,
    Boolean(actions.abrirDialogoTraslado),
    Boolean(actions.abrirDialogoTrasladoSucursal),
    Boolean(actions.manejarRestaurarCliente),
    (venta.saldo || 0) > 0,
  ]);

  const envolverTooltip = (
    habilitarTooltip: boolean,
    descripcion: string,
    elemento: React.ReactElement
  ) => {
    if (!habilitarTooltip) return elemento;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{elemento}</TooltipTrigger>
        <TooltipContent side="top">{descripcion}</TooltipContent>
      </Tooltip>
    );
  };

  const renderBotones = (conTexto: boolean, conTooltip: boolean) => (
    <>
      {clienteEliminado &&
        actions.manejarRestaurarCliente &&
        envolverTooltip(
          conTooltip,
          'Restaurar cliente eliminado con su ID original',
          <Button
            type="button"
            className={cn(
              'h-7 rounded-full text-[0.6875rem] font-semibold bg-teal-500/20 hover:bg-teal-600 text-teal-300 hover:text-white border border-teal-500/35 shadow-sm transition-colors shrink-0',
              conTexto ? 'px-2.5' : 'w-7 p-0'
            )}
            onClick={() => actions.manejarRestaurarCliente!(venta)}
            disabled={idVentaActiva === venta.id}
            aria-label="Restaurar cliente eliminado con su ID original"
          >
            <UserPlus className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
            {conTexto && <span>Restaurar</span>}
          </Button>
        )}

      {permiteConsumoInterno &&
        envolverTooltip(
          conTooltip,
          'Cortesía / Consumo interno',
          <Button
            type="button"
            className={cn(
              'h-7 rounded-full text-[0.6875rem] font-semibold bg-violet-500/20 hover:bg-violet-600 text-violet-300 hover:text-white border border-violet-500/35 shadow-sm transition-colors shrink-0',
              conTexto ? 'px-2.5' : 'w-7 p-0'
            )}
            onClick={() => actions.abrirDialogoConsumoInterno(venta)}
            disabled={idVentaActiva === venta.id}
            aria-label="Cortesía / Consumo interno"
          >
            <Gift className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
            {conTexto && <span>Cortesía</span>}
          </Button>
        )}

      {esVentaCredito ? (
        <PermissionGuard permission="ventas.editar_credito">
          {envolverTooltip(
            conTooltip,
            'Editar cuenta',
            <Button
              type="button"
              className={cn(
                'h-7 rounded-full text-[0.6875rem] font-semibold bg-sky-500/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/35 shadow-sm transition-colors shrink-0',
                conTexto ? 'px-2.5' : 'w-7 p-0'
              )}
              onClick={() => actions.manejarClickEditar(venta)}
              disabled={idVentaActiva === venta.id}
              aria-label="Editar cuenta"
            >
              <PencilIcon className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
              {conTexto && <span>Editar</span>}
            </Button>
          )}
        </PermissionGuard>
      ) : (
        envolverTooltip(
          conTooltip,
          'Editar cuenta',
          <Button
            type="button"
            className={cn(
              'h-7 rounded-full text-[0.6875rem] font-semibold bg-sky-500/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/35 shadow-sm transition-colors shrink-0',
              conTexto ? 'px-2.5' : 'w-7 p-0'
            )}
            onClick={() => actions.manejarClickEditar(venta)}
            disabled={idVentaActiva === venta.id}
            aria-label="Editar cuenta"
          >
            <PencilIcon className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
            {conTexto && <span>Editar</span>}
          </Button>
        )
      )}

      {!esVentaCredito &&
        envolverTooltip(
          conTooltip,
          'Pasar a crédito',
          <Button
            type="button"
            className={cn(
              'h-7 rounded-full text-[0.6875rem] font-semibold bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/35 shadow-sm transition-colors shrink-0',
              conTexto ? 'px-2.5' : 'w-7 p-0'
            )}
            onClick={() => actions.manejarClickPasarACredito(venta)}
            disabled={procesandoCredito === venta.id || idVentaActiva === venta.id}
            aria-label="Pasar a crédito"
          >
            {procesandoCredito === venta.id ? (
              <Clock className={cn('h-3.5 w-3.5 animate-spin shrink-0', conTexto && 'mr-1 h-3 w-3')} />
            ) : (
              <CreditCard className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
            )}
            {conTexto && <span>Crédito</span>}
          </Button>
        )}

      {!esVentaCredito &&
        actions.abrirDialogoTraslado &&
        envolverTooltip(
          conTooltip,
          'Trasladar a otro cliente',
          <Button
            type="button"
            className={cn(
              'h-7 rounded-full text-[0.6875rem] font-semibold bg-sky-500/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/35 shadow-sm transition-colors shrink-0',
              conTexto ? 'px-2.5' : 'w-7 p-0'
            )}
            onClick={() => actions.abrirDialogoTraslado!(venta)}
            disabled={idVentaActiva === venta.id}
            aria-label="Trasladar a otro cliente"
          >
            <ArrowRightLeft className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
            {conTexto && <span>Trasladar</span>}
          </Button>
        )}

      {esVentaCredito && actions.abrirDialogoTrasladoSucursal && (venta.saldo || 0) > 0 && (
        <PermissionGuard permission="ventas.trasladar_sucursal">
          {envolverTooltip(
            conTooltip,
            'Trasladar a otra sucursal',
            <Button
              type="button"
              className={cn(
                'h-7 rounded-full text-[0.6875rem] font-semibold bg-cyan-500/20 hover:bg-cyan-600 text-cyan-300 hover:text-white border border-cyan-500/35 shadow-sm transition-colors shrink-0',
                conTexto ? 'px-2.5' : 'w-7 p-0'
              )}
              onClick={() => actions.abrirDialogoTrasladoSucursal!(venta)}
              disabled={idVentaActiva === venta.id}
              aria-label="Trasladar a otra sucursal"
            >
              <Building2 className={cn('h-3.5 w-3.5 shrink-0', conTexto && 'mr-1 h-3 w-3')} />
              {conTexto && <span>Sucursal</span>}
            </Button>
          )}
        </PermissionGuard>
      )}

      {/* El botón Pagar siempre muestra icono + texto */}
      {envolverTooltip(
        conTooltip,
        'Pagar o abonar cuenta',
        <Button
          type="button"
          className="h-7 px-3 rounded-full text-[0.6875rem] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shrink-0"
          onClick={() => actions.abrirDialogoPago(venta)}
          disabled={idVentaActiva === venta.id}
          aria-label="Pagar o abonar cuenta"
        >
          <CheckCircle className="mr-1 h-3 w-3 shrink-0" />
          <span>Pagar</span>
        </Button>
      )}
    </>
  );

  return (
    <div ref={containerRef} className="w-full relative">
      {/* Medidor invisible del ancho total requerido con todos los textos visibles */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="fixed -top-[9999px] left-0 invisible pointer-events-none flex items-center gap-1.5 flex-nowrap w-max"
      >
        {renderBotones(true, false)}
      </div>

      {/* Barra real renderizada con tooltips y ajuste seguro sin recorte */}
      <TooltipProvider delayDuration={150}>
        <div className="flex items-center justify-center gap-1.5 flex-wrap w-full">
          {renderBotones(mostrarTexto, true)}
        </div>
      </TooltipProvider>
    </div>
  );
}

export function POSAccounts({ state, actions, refs }: POSAccountsProps) {
  const cuentasFiltradas = useMemo(() => {
    const listaAFiltrar = state.vistaCuentas === 'pendientes' ? state.ventasPendientes : state.ventasACredito;
    if (!state.filtroCuentas) return listaAFiltrar;
    const f = state.filtroCuentas.toLowerCase();
    return listaAFiltrar.filter(v => v.nombreCliente.toLowerCase().includes(f) || String(v.idVenta).includes(f));
  }, [state.vistaCuentas, state.ventasPendientes, state.ventasACredito, state.filtroCuentas]);

  const renderizarItemVenta = (item: DetalleVenta) => {
    const isPaid = item.estado === 'Pagada';
    const isPartiallyPaid = item.saldo < item.subtotal && item.saldo > 0.001;
    let Icono, color;
    if (isPaid) { Icono = BadgeCheck; color = 'text-green-500'; }
    else if (isPartiallyPaid) { Icono = PieChart; color = 'text-amber-500'; }
    else { Icono = BadgeHelp; color = 'text-red-500'; }
    const esItemManual = item.idProducto === 'item-manual';

    return (
      <div className="flex-1">
        <div className="flex items-center gap-2">
            {esItemManual ? <ReceiptText className="h-5 w-5 text-indigo-500 flex-shrink-0" /> : <Icono className={`h-5 w-5 ${color} flex-shrink-0`} />}
            <p className={`font-semibold leading-tight text-sm ${isPaid ? 'line-through text-muted-foreground' : ''}`}>{item.nombreProducto}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-x-2 text-xs text-muted-foreground ml-7">
            <span className="text-xs">{item.cantidad} &times; Q{(item.precioUnitario ?? 0).toFixed(2)}</span>
            <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {format(toDate(item.fechaAgregado), 'hh:mm a')}
            </div>
        </div>
        {isPartiallyPaid && (
          <div className="text-xs font-bold text-muted-foreground ml-7 mt-0.5">
            Pendiente: Q{item.saldo.toFixed(2)}
          </div>
        )}
      </div>
    );
  };

  const resumenCredito = useMemo(() => {
    const totalGlobal = state.ventasACredito.reduce((acc, v) => acc + (v.saldo || 0), 0);
    const cantidadGlobal = state.ventasACredito.length;

    const textoFiltro = (state.filtroCuentas || '').trim().toLowerCase();
    const hayFiltro = textoFiltro.length > 0;

    if (!hayFiltro) {
      return {
        hayFiltro: false,
        titulo: 'Total Cuentas a Crédito',
        subtitulo: `${cantidadGlobal} ${cantidadGlobal === 1 ? 'cuenta registrada' : 'cuentas registradas'}`,
        monto: totalGlobal,
        deudaTotalGlobal: null,
      };
    }

    const totalFiltrado = cuentasFiltradas.reduce((acc, v) => acc + (v.saldo || 0), 0);
    const cantidadFiltrada = cuentasFiltradas.length;

    // Detectar si el filtro corresponde a un único cliente
    const nombresClientes = Array.from(new Set(cuentasFiltradas.map(v => v.nombreCliente).filter(Boolean)));
    const esClienteUnico = nombresClientes.length === 1;

    if (esClienteUnico) {
      const nombre = nombresClientes[0];
      const clienteId = cuentasFiltradas[0]?.clienteId;

      // Buscar si tiene saldo en cuenta actual pendiente
      const saldoPendienteActual = clienteId
        ? state.ventasPendientes.filter(v => v.clienteId === clienteId).reduce((acc, v) => acc + (v.saldo || 0), 0)
        : 0;

      return {
        hayFiltro: true,
        titulo: `Deuda de ${nombre}`,
        subtitulo: saldoPendienteActual > 0
          ? `${cantidadFiltrada} ${cantidadFiltrada === 1 ? 'crédito' : 'créditos'} (+ Q${saldoPendienteActual.toFixed(2)} cuenta actual)`
          : `${cantidadFiltrada} ${cantidadFiltrada === 1 ? 'cuenta a crédito' : 'cuentas a crédito'}`,
        monto: totalFiltrado,
        deudaTotalGlobal: saldoPendienteActual > 0 ? (totalFiltrado + saldoPendienteActual) : null,
      };
    }

    if (cantidadFiltrada > 0) {
      return {
        hayFiltro: true,
        titulo: `Total Filtrado (${nombresClientes.length} clientes)`,
        subtitulo: `${cantidadFiltrada} ${cantidadFiltrada === 1 ? 'cuenta encontrada' : 'cuentas encontradas'}`,
        monto: totalFiltrado,
        deudaTotalGlobal: null,
      };
    }

    return {
      hayFiltro: true,
      titulo: 'Sin coincidencias en crédito',
      subtitulo: `No se encontraron cuentas para "${state.filtroCuentas}"`,
      monto: 0,
      deudaTotalGlobal: null,
    };
  }, [state.ventasACredito, state.ventasPendientes, cuentasFiltradas, state.filtroCuentas]);

  const resumenTraslados = useMemo(() => {
    const todas = [...state.ventasPendientes, ...state.ventasACredito];
    let total = 0;
    let cantidad = 0;
    todas.forEach((v) => {
      const montoItemsTraslado = (v.detalles || [])
        .filter((d) => d.esTrasladoCuenta && (d.saldo || 0) > 0)
        .reduce((acc, d) => acc + (d.saldo || 0), 0);
      const monto = montoItemsTraslado > 0 ? montoItemsTraslado : (v.esTrasladoCuenta ? (v.saldo || 0) : 0);
      if (monto > 0) {
        total += monto;
        cantidad += 1;
      }
    });
    return { total, cantidad };
  }, [state.ventasPendientes, state.ventasACredito]);

  return (
    <SurfaceCard variant="panel" className="w-full p-4 flex flex-col gap-3.5 font-body">
      {/* Pestañas Oficiales con Lupa Expandible Integrada */}
      <PillTabs
        value={state.vistaCuentas}
        onValueChange={(value) => actions.setVistaCuentas(value as 'pendientes' | 'credito')}
        searchValue={state.filtroCuentas}
        onSearchChange={actions.setFiltroCuentas}
        searchPlaceholder="Buscar cuenta o cliente..."
        searchInputRef={refs.filtroCuentasInputRef}
        inlineMobileTabs
        tabs={[
          {
            id: 'pendientes',
            label: 'Pendientes',
            icon: FileClock,
            count: state.ventasPendientes.length,
            badgeVariant: state.vistaCuentas === 'pendientes' ? 'amber' : 'sky',
          },
          {
            id: 'credito',
            label: 'Crédito',
            icon: CreditCard,
            count: state.ventasACredito.length,
            badgeVariant: state.vistaCuentas === 'credito' ? 'amber' : 'sky',
          },
        ]}
      />

      {/* Resumen unificado de Crédito y Traslado de Cuentas */}
      {state.vistaCuentas === 'credito' && state.ventasACredito.length > 0 && (
        <SurfaceCard variant="surface" className="p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center shrink-0 border',
                  resumenCredito.hayFiltro
                    ? 'bg-sky-500/15 border-sky-500/30 text-sky-400'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                )}
              >
                {resumenCredito.hayFiltro ? (
                  <User className="w-4 h-4" />
                ) : (
                  <CreditCard className="w-4 h-4" />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-100 truncate">
                  {resumenCredito.titulo}
                </span>
                <span className="text-[0.6875rem] text-slate-400 truncate">
                  {resumenCredito.subtitulo}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end shrink-0 pl-2">
              <span className="text-base font-bold text-sky-400 tabular-nums tracking-tight">
                Q{resumenCredito.monto.toFixed(2)}
              </span>
              {resumenCredito.deudaTotalGlobal !== null && (
                <span className="text-[0.625rem] text-slate-400 font-medium">
                  Total:{' '}
                  <span className="text-amber-400 font-bold tabular-nums">
                    Q{resumenCredito.deudaTotalGlobal.toFixed(2)}
                  </span>
                </span>
              )}
            </div>
          </div>

          {resumenTraslados.cantidad > 0 && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2e2e2e]">
              <div className="flex items-center gap-1.5 min-w-0">
                <ArrowRightLeft className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="text-xs font-semibold text-violet-300 truncate">
                  Traslado de Cuentas
                </span>
                <span className="text-[0.6875rem] text-slate-400 truncate">
                  ({resumenTraslados.cantidad}{' '}
                  {resumenTraslados.cantidad === 1 ? 'cuenta' : 'cuentas'})
                </span>
              </div>
              <span className="text-xs font-bold text-violet-400 tabular-nums shrink-0">
                Q{resumenTraslados.total.toFixed(2)}
              </span>
            </div>
          )}
        </SurfaceCard>
      )}

      {cuentasFiltradas.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-7 text-center text-slate-400 gap-2.5">
          {state.vistaCuentas === 'pendientes' ? (
            <FileClock className="h-10 w-10 text-slate-500 stroke-[1.75]" />
          ) : (
            <CreditCard className="h-10 w-10 text-slate-500 stroke-[1.75]" />
          )}
          <p className="text-sm font-medium">
            No hay cuentas {state.vistaCuentas === 'pendientes' ? 'pendientes' : 'a crédito'}.
          </p>
        </div>
      ) : (
        <div className="lg:max-h-[calc(100vh-15.5rem)] lg:overflow-y-auto custom-scrollbar lg:pr-1">
          <Accordion type="single" collapsible className="w-full space-y-2.5">
          {cuentasFiltradas.map((venta) => {
            const tieneCredito = state.clientesConCreditoIds.has(venta.clienteId);
            const permiteConsumoInterno = state.clientesConConsumoInternoIds.has(venta.clienteId);
            const clienteEliminado = Boolean(
              state.clientesExistentesIds &&
                state.clientesExistentesIds.size > 0 &&
                venta.clienteId &&
                venta.clienteId !== '0' &&
                !state.clientesExistentesIds.has(venta.clienteId)
            );
            const totalMonedas = venta.detalles
              .filter((d) => d.esVirtual)
              .reduce((acc, item) => acc + item.subtotal, 0);
            const saldoMonedas = venta.detalles
              .filter((d) => d.esVirtual)
              .reduce((acc, item) => acc + item.saldo, 0);
            const pagadoMonedas = totalMonedas - saldoMonedas;
            const totalConsumo = venta.detalles
              .filter((d) => !d.esVirtual)
              .reduce((acc, item) => acc + item.subtotal, 0);
            const saldoConsumo = venta.detalles
              .filter((d) => !d.esVirtual)
              .reduce((acc, item) => acc + item.saldo, 0);
            const pagadoConsumo = totalConsumo - saldoConsumo;
            const esVentaCredito = venta.estado === 'credito';

            // Lógica para mostrar totales cuando hay crédito asociado (local y/o trasladado)
            const mostrarDesgloseDeuda = state.vistaCuentas === 'pendientes' && tieneCredito;
            const creditosCliente = mostrarDesgloseDeuda
              ? state.ventasACredito.filter((v) => v.clienteId === venta.clienteId)
              : [];
            const saldoCredito = creditosCliente.reduce((acc, v) => acc + v.saldo, 0);
            const saldoCreditoTrasladado = creditosCliente.reduce((acc, v) => {
              const itemsTraslado = (v.detalles || [])
                .filter((d) => d.esTrasladoCuenta && (d.saldo || 0) > 0)
                .reduce((s, d) => s + (d.saldo || 0), 0);
              if (itemsTraslado > 0) return acc + itemsTraslado;
              return v.esTrasladoCuenta ? acc + (v.saldo || 0) : acc;
            }, 0);
            const saldoCreditoLocal = Math.max(0, saldoCredito - saldoCreditoTrasladado);

            const esRecienActualizada = Boolean(
              state.ultimaCuentaModificadaId &&
                (state.ultimaCuentaModificadaId === venta.id ||
                  String(state.ultimaCuentaModificadaId) === String(venta.idVenta))
            );

            return (
              <AccordionItem
                value={venta.id}
                key={venta.id}
                className={cn(
                  'border rounded-xl transition-all overflow-hidden',
                  state.idVentaActiva === venta.id
                    ? 'border-sky-500 bg-sky-500/10'
                    : esRecienActualizada
                    ? 'border-sky-400/80 bg-sky-500/15 shadow-md shadow-sky-500/10 ring-1 ring-sky-400/50'
                    : 'bg-[#252526] border-[#2e2e2e]'
                )}
              >
                <AccordionTrigger
                  className="p-3.5 hover:no-underline transition-colors"
                  onDoubleClick={esVentaCredito ? undefined : () => actions.manejarClickEditar(venta)}
                  handleTap={esVentaCredito ? undefined : () => actions.handleTap(venta)}
                >
                  <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 w-full text-left pr-2">
                    <div className="col-span-2 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <User className="h-4 w-4 text-sky-400 shrink-0" />
                          <p className="text-sm font-bold text-slate-100 truncate leading-tight">
                            {venta.nombreCliente}
                          </p>
                          {(venta.esTrasladoCuenta || venta.detalles?.some((d) => d.esTrasladoCuenta)) && (
                            <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/35 shrink-0">
                              <ArrowRightLeft className="h-2.5 w-2.5" />
                              Traslado{venta.sucursalOrigenNombre ? ` • ${venta.sucursalOrigenNombre}` : ''}
                            </span>
                          )}
                          {esRecienActualizada && (
                            <span className="text-[0.625rem] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/35 animate-pulse shrink-0">
                              Recién actualizada
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-sky-400 tabular-nums leading-tight shrink-0">
                          Q{venta.saldo.toFixed(2)}
                        </p>
                      </div>

                      {mostrarDesgloseDeuda && (
                        <>
                          {saldoCreditoLocal > 0 && (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <CreditCard className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                <span className="text-xs font-semibold text-slate-300 leading-tight">
                                  Crédito
                                </span>
                              </div>
                              <span className="text-xs font-bold text-amber-400 tabular-nums leading-tight">
                                Q{saldoCreditoLocal.toFixed(2)}
                              </span>
                            </div>
                          )}
                          {saldoCreditoTrasladado > 0 && (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <ArrowRightLeft className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                                <span className="text-xs font-semibold text-violet-300 leading-tight">
                                  Traslado de cuentas
                                </span>
                              </div>
                              <span className="text-xs font-bold text-violet-400 tabular-nums leading-tight">
                                Q{saldoCreditoTrasladado.toFixed(2)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-end py-0.5">
                            <Separator className="w-16 bg-[#2e2e2e]" />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Sigma className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              <span className="text-xs font-bold text-slate-100 leading-tight">
                                Total
                              </span>
                            </div>
                            <span className="text-sm font-bold text-emerald-400 tabular-nums leading-tight">
                              Q{(venta.saldo + saldoCredito).toFixed(2)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="col-span-1 flex flex-col text-xs text-slate-400 mt-0.5">
                      <span>Venta #{venta.idVenta}</span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <Coins className="h-3 w-3 text-amber-400" /> {pagadoMonedas.toFixed(2)}/
                        {totalMonedas.toFixed(2)}
                      </span>
                    </div>
                    <div className="col-span-1 flex flex-col text-xs text-slate-400 items-end mt-0.5">
                      <span>{format(toDate(venta.fecha), 'dd/MM/yy', { locale: es })}</span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <GlassWater className="h-3 w-3 text-sky-400" /> {pagadoConsumo.toFixed(2)}/
                        {totalConsumo.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-3.5 pb-3.5 pt-0">
                  <div className="border-t border-[#2e2e2e] pt-3 space-y-3">
                    <FilaBotonesAccionCuenta
                      venta={venta}
                      permiteConsumoInterno={permiteConsumoInterno}
                      clienteEliminado={clienteEliminado}
                      esVentaCredito={esVentaCredito}
                      idVentaActiva={state.idVentaActiva}
                      procesandoCredito={state.procesandoCredito}
                      actions={actions}
                    />

                    <ul className="divide-y divide-[#2e2e2e]">
                      {venta.detalles.map((detalle) => (
                        <li
                          key={detalle.idDetalle}
                          className="flex justify-between items-center py-2 px-1 first:pt-1 last:pb-0"
                        >
                          <div className="flex-1 min-w-0">{renderizarItemVenta(detalle)}</div>
                          <span
                            className={cn(
                              'text-xs font-bold tabular-nums ml-2 shrink-0',
                              detalle.estado === 'Pagada'
                                ? 'line-through text-slate-500'
                                : 'text-sky-400'
                            )}
                          >
                            Q{detalle.subtotal.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
          </Accordion>
        </div>
      )}
    </SurfaceCard>
  );
}
