'use client';

import React from 'react';
import { ArrowRightLeft, Building2, CheckSquare } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { SurfaceCard } from '@/components/comunes';
import { cn } from '@/lib/utils';
import type { TrasladoCuentaInterSucursal } from '@/lib/tipos';

interface ListaTrasladosCuentasProps {
  tipo: 'ingreso' | 'egreso';
  items: TrasladoCuentaInterSucursal[];
  selected: Set<string>;
  onSelect: (id: string, isSelected: boolean) => void;
  onSelectAll: () => void;
}

/**
 * Lista reutilizable para liquidar en el Cuadre Semanal los cobros de cuentas trasladadas
 * entre sucursales: como Ingreso en la sucursal origen (A) y como Egreso en la sucursal cobradora (B).
 */
export function ListaTrasladosCuentas({
  tipo,
  items,
  selected,
  onSelect,
  onSelectAll,
}: ListaTrasladosCuentasProps) {
  if (!items || items.length === 0) return null;

  const esIngreso = tipo === 'ingreso';
  const titulo = esIngreso
    ? 'Ingresos por Traslados de Cuentas'
    : 'Egresos por Traslados de Cuentas';
  const descripcion = esIngreso
    ? 'Cobros recibidos en otras sucursales correspondientes a cuentas originadas aquí.'
    : 'Cobros realizados en esta sucursal que pertenecen a la sucursal de origen.';

  const getMontoPendiente = (t: TrasladoCuentaInterSucursal) =>
    esIngreso
      ? Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoIngresoOrigen || 0))
      : Math.max(0, (t.montoPagadoEnDestino || 0) - (t.montoLiquidadoEgresoDestino || 0));

  return (
    <SurfaceCard variant="panel" className="p-4 sm:p-5 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              'h-9 w-9 rounded-full border flex items-center justify-center shrink-0',
              esIngreso
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
            )}
          >
            <ArrowRightLeft className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-100">{titulo}</h3>
            <p className="text-xs text-slate-400">{descripcion}</p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="rounded-full bg-[#252526] border-[#2e2e2e] text-slate-300 text-xs font-semibold shrink-0"
        >
          {items.length}
        </Badge>
      </div>

      <div className="flex items-center p-2 border-b border-[#2e2e2e]">
        <Checkbox
          id={`select-all-tc-${tipo}`}
          checked={selected.size === items.length && items.length > 0}
          onCheckedChange={onSelectAll}
        />
        <Label
          htmlFor={`select-all-tc-${tipo}`}
          className="ml-3 flex-1 font-semibold text-xs text-slate-300 cursor-pointer flex items-center gap-1.5"
        >
          <CheckSquare className="h-3.5 w-3.5 text-sky-400" />
          Seleccionar todos
        </Label>
      </div>

      <div className="space-y-2.5">
        {items.map((t) => {
          const monto = getMontoPendiente(t);
          const sucursalContraparte = esIngreso
            ? `Cobrado en ${t.sucursalDestinoNombre}`
            : `Pertenece a ${t.sucursalOrigenNombre}`;

          return (
            <div
              key={t.id}
              className="flex items-center p-3 rounded-xl bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] transition-colors"
            >
              <Checkbox
                id={`tc-${tipo}-${t.id}`}
                checked={selected.has(t.id)}
                onCheckedChange={(checked) => onSelect(t.id, !!checked)}
              />
              <Label
                htmlFor={`tc-${tipo}-${t.id}`}
                className="ml-3.5 flex-1 cursor-pointer min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="hidden sm:flex h-8 w-8 rounded-full bg-[#1e1e1e] border border-[#2e2e2e] text-cyan-400 items-center justify-center shrink-0">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100 truncate">
                        Traslado #{t.idTrasladoCuenta} — {t.clienteDestinoNombre}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {sucursalContraparte}
                        {t.fechaTraslado?.toDate
                          ? ` • ${format(t.fechaTraslado.toDate(), 'dd/MM/yyyy', { locale: es })}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        'text-base font-bold tabular-nums whitespace-nowrap',
                        esIngreso ? 'text-emerald-400' : 'text-rose-400'
                      )}
                    >
                      {esIngreso ? '+' : '-'} Q{monto.toFixed(2)}
                    </p>
                    <span className="text-[0.6875rem] text-slate-400">
                      {t.estadoCobro === 'pagado' ? 'Pagado total' : 'Abono parcial'}
                    </span>
                  </div>
                </div>
              </Label>
            </div>
          );
        })}
      </div>
    </SurfaceCard>
  );
}

