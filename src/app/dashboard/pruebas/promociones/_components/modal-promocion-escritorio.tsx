'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Clock, Layers, Loader2, Percent, Save, Search, Sparkles, Tag, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { BLANCO, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import type { TipoPromocion } from '@/lib/tipos';
import type { usePromociones } from '@/app/dashboard/mantenimiento/promociones/_hooks/use-promociones';
import { beneficioCorto } from './detalle-promocion';

const CAMPO =
  'h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none';
const ETIQUETA = 'mb-1.5 block pl-1 text-[12.5px] text-slate-400';

const TIPOS: { id: TipoPromocion; label: string; icon: typeof Percent }[] = [
  { id: 'nxm', label: 'NxM (2×1)', icon: Sparkles },
  { id: 'precio_especial', label: 'Precio especial', icon: Tag },
  { id: 'combo', label: 'Combo', icon: Layers },
  { id: 'porcentaje', label: 'Porcentaje %', icon: Percent },
];

const DIAS = [
  { id: 0, label: 'Dom' },
  { id: 1, label: 'Lun' },
  { id: 2, label: 'Mar' },
  { id: 3, label: 'Mié' },
  { id: 4, label: 'Jue' },
  { id: 5, label: 'Vie' },
  { id: 6, label: 'Sáb' },
];

const num = (v: string) => (v === '' ? '' : Number(v));

/** Modal dividido para crear o editar promociones: izquierda vista previa con icono y resumen; derecha formulario limpio. */
export function ModalPromocionEscritorio({ h }: { h: ReturnType<typeof usePromociones> }) {
  const { form, setForm } = h;
  const nombreRef = useRef<HTMLInputElement>(null);
  const [filtroProd, setFiltroProd] = useState('');

  const editando = h.editingPromo;
  const cerrar = () => !h.loading && h.cerrarModal();

  useEffect(() => {
    if (h.isModalOpen) {
      setFiltroProd('');
      setTimeout(() => nombreRef.current?.focus(), 20);
    }
  }, [h.isModalOpen, editando]);

  const productosFiltrados = useMemo(() => {
    const term = filtroProd.trim().toLowerCase();
    if (!term) return h.productosElegibles;
    return h.productosElegibles.filter((p) => p.nombre.toLowerCase().includes(term));
  }, [h.productosElegibles, filtroProd]);

  const toggleProducto = (id: string) => {
    setForm((prev) => ({
      ...prev,
      productosIds: prev.productosIds.includes(id)
        ? prev.productosIds.filter((pid) => pid !== id)
        : [...prev.productosIds, id],
    }));
  };

  const toggleDia = (dia: number) => {
    setForm((prev) => ({
      ...prev,
      diasSemana: prev.diasSemana.includes(dia)
        ? prev.diasSemana.filter((d) => d !== dia)
        : [...prev.diasSemana, dia].sort((a, b) => a - b),
    }));
  };

  const previewBeneficio = beneficioCorto({
    tipo: form.tipo,
    cantidadLleva: Number(form.cantidadLleva) || 0,
    cantidadPaga: Number(form.cantidadPaga) || 0,
    precioPromocion: Number(form.precioPromocion) || 0,
    cantidadRequerida: Number(form.cantidadRequerida) || 0,
    precioPaquete: Number(form.precioPaquete) || 0,
    porcentajeDescuento: Number(form.porcentajeDescuento) || 0,
  });

  const explicacionRegla = useMemo(() => {
    if (form.tipo === 'nxm') {
      const n = Number(form.cantidadLleva) || 0;
      const m = Number(form.cantidadPaga) || 0;
      if (n > 1 && m > 0 && m < n) {
        return `Lleva ${n} y paga ${m}${form.combinable ? ' · combinable' : ''}`;
      }
      return 'Define cuántas lleva y cuántas paga';
    }
    if (form.tipo === 'precio_especial') {
      return form.precioPromocion !== '' ? `Cada unidad a ${qq(Number(form.precioPromocion))}` : 'Escribe el precio por unidad';
    }
    if (form.tipo === 'combo') {
      const c = Number(form.cantidadRequerida) || 0;
      return c > 0 && form.precioPaquete !== ''
        ? `${c} unidades por ${qq(Number(form.precioPaquete))}`
        : 'Define cantidad y precio del paquete';
    }
    const pct = Number(form.porcentajeDescuento) || 0;
    return pct > 0 ? `${pct}% menos sobre el precio normal` : 'Escribe el porcentaje de descuento';
  }, [form]);

  const resumenVigencia = useMemo(() => {
    if (!form.usarVigencia) return 'Siempre activa';
    const dias = form.diasSemana.length
      ? form.diasSemana.map((d) => DIAS.find((x) => x.id === d)?.label).filter(Boolean).join(', ')
      : 'Todos los días';
    const horas = form.horaInicio && form.horaFin ? `${form.horaInicio}–${form.horaFin}` : '';
    return horas ? `${dias} · ${horas}` : dias;
  }, [form.usarVigencia, form.diasSemana, form.horaInicio, form.horaFin]);

  const tipoActual = TIPOS.find((t) => t.id === form.tipo) ?? TIPOS[0];
  const IconoTipo = tipoActual.icon;

  const falta = !form.nombre.trim()
    ? 'Escribe un nombre para la promoción.'
    : form.productosIds.length === 0
      ? 'Selecciona al menos un producto aplicable.'
      : '';

  return (
    <Dialog open={h.isModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[940px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0"
      >
        <div className="grid h-[min(660px,88dvh)] grid-cols-[280px_minmax(0,1fr)]">
          {/* Izquierda: identidad, icono visual con vista previa en vivo y estado */}
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                <Percent className="h-[22px] w-[22px] text-sky-400" />
                {editando ? `Promo #${editando.idPromocion}` : 'Nueva promoción'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">
                Ofertas automáticas en punto de venta sin alterar el catálogo.
              </DialogDescription>
            </div>

            <div className="my-auto flex flex-col items-center text-center">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-sky-500/10 text-sky-400 ring-8 ring-sky-500/[0.04]">
                <IconoTipo className="h-9 w-9" strokeWidth={1.6} />
              </span>
              <p className="mt-4 max-w-[220px] truncate text-[16px] font-bold text-slate-100">
                {form.nombre.trim() || 'Sin nombre todavía'}
              </p>
              <p
                className={cn(
                  'mt-1 text-[36px] font-extrabold leading-none tabular-nums tracking-[-0.03em]',
                  form.activa ? 'text-emerald-400' : 'text-slate-400',
                )}
              >
                {previewBeneficio}
              </p>
              <p className="mt-2 max-w-[220px] text-[13px] font-medium leading-snug text-slate-300">
                {explicacionRegla}
              </p>
              <p className="mt-3 text-[12.5px] text-slate-400">
                {form.productosIds.length} {form.productosIds.length === 1 ? 'producto' : 'productos'} · {resumenVigencia}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#1e1e1e] px-4 py-3">
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-slate-100">Promoción activa</p>
                <p className="text-[12px] text-slate-400">Aplicar en punto de venta</p>
              </div>
              <Switch
                checked={form.activa}
                onCheckedChange={(v) => setForm((p) => ({ ...p, activa: v }))}
                className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#313131] [&>span]:bg-white"
              />
            </div>
          </aside>

          {/* Derecha: formulario limpio directo sobre #1e1e1e */}
          <form onSubmit={h.handleSubmit} className="flex min-h-0 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 pb-3 custom-scrollbar">
              {/* Nombre y descripción */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={ETIQUETA}>Nombre</span>
                  <input
                    ref={nombreRef}
                    required
                    value={form.nombre}
                    onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                    placeholder="Ej.: Cervezas 2×1"
                    className={CAMPO}
                  />
                </label>
                <label className="block">
                  <span className={ETIQUETA}>Descripción (opcional)</span>
                  <input
                    value={form.descripcion}
                    onChange={(e) => setForm((p) => ({ ...p, descripcion: e.target.value }))}
                    placeholder="Ej.: Fines de semana en nacionales"
                    className={CAMPO}
                  />
                </label>
              </div>

              {/* Tipo en píldoras */}
              <div>
                <span className={ETIQUETA}>Tipo de promoción</span>
                <div className="flex flex-wrap gap-1.5">
                  {TIPOS.map((t) => {
                    const on = form.tipo === t.id;
                    const Ico = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, tipo: t.id }))}
                        style={on ? BLANCO : undefined}
                        className={cn(
                          'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors',
                          on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]',
                        )}
                      >
                        <Ico className={cn('h-3.5 w-3.5', !on && 'text-sky-400')} />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Regla según tipo (campos directos sobre #1e1e1e) */}
              {form.tipo === 'nxm' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className={cn(ETIQUETA, 'pl-0 text-center')}>Cantidad que lleva (N)</span>
                      <input
                        inputMode="numeric"
                        value={form.cantidadLleva}
                        onChange={(e) => setForm((p) => ({ ...p, cantidadLleva: num(e.target.value.replace(/\D/g, '')) }))}
                        onFocus={(e) => e.currentTarget.select()}
                        placeholder="2"
                        className={cn(CAMPO, 'text-center font-bold tabular-nums')}
                      />
                    </label>
                    <label className="block">
                      <span className={cn(ETIQUETA, 'pl-0 text-center')}>Cantidad que paga (M)</span>
                      <input
                        inputMode="numeric"
                        value={form.cantidadPaga}
                        onChange={(e) => setForm((p) => ({ ...p, cantidadPaga: num(e.target.value.replace(/\D/g, '')) }))}
                        onFocus={(e) => e.currentTarget.select()}
                        placeholder="1"
                        className={cn(CAMPO, 'text-center font-bold tabular-nums text-sky-400')}
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#252526] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-slate-100">Combinable entre productos</p>
                      <p className="text-[12px] text-slate-400">Permite mezclar distintos productos seleccionados.</p>
                    </div>
                    <Switch
                      checked={form.combinable}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, combinable: v }))}
                      className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#313131] [&>span]:bg-white"
                    />
                  </div>
                </div>
              )}

              {form.tipo === 'precio_especial' && (
                <MontoCentrado
                  compacto
                  etiqueta="Precio promocional por unidad"
                  valor={String(form.precioPromocion)}
                  onCambio={(v) => setForm((p) => ({ ...p, precioPromocion: num(v) }))}
                />
              )}

              {form.tipo === 'combo' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className={cn(ETIQUETA, 'pl-0 text-center')}>Cantidad requerida</span>
                    <input
                      inputMode="numeric"
                      value={form.cantidadRequerida}
                      onChange={(e) => setForm((p) => ({ ...p, cantidadRequerida: num(e.target.value.replace(/\D/g, '')) }))}
                      onFocus={(e) => e.currentTarget.select()}
                      placeholder="2"
                      className={cn(CAMPO, 'text-center font-bold tabular-nums')}
                    />
                  </label>
                  <MontoCentrado
                    compacto
                    etiqueta="Precio del paquete"
                    valor={String(form.precioPaquete)}
                    onCambio={(v) => setForm((p) => ({ ...p, precioPaquete: num(v) }))}
                  />
                </div>
              )}

              {form.tipo === 'porcentaje' && (
                <label className="block">
                  <span className={cn(ETIQUETA, 'pl-0 text-center')}>Porcentaje de descuento (%)</span>
                  <input
                    inputMode="numeric"
                    value={form.porcentajeDescuento}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, porcentajeDescuento: num(e.target.value.replace(/\D/g, '').slice(0, 3)) }))
                    }
                    onFocus={(e) => e.currentTarget.select()}
                    placeholder="15"
                    className={cn(CAMPO, 'text-center font-bold tabular-nums text-sky-400')}
                  />
                </label>
              )}

              {/* Productos aplicables */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12.5px] text-slate-400">
                    Productos aplicables · <strong className="font-semibold text-sky-400 tabular-nums">{form.productosIds.length}</strong> seleccionados
                  </span>
                  {form.productosIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, productosIds: [] }))}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-400 hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />Limpiar
                    </button>
                  )}
                </div>

                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={filtroProd}
                    onChange={(e) => setFiltroProd(e.target.value)}
                    placeholder="Buscar producto para incluir…"
                    className="h-10 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-10 pr-4 text-[13.5px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </label>

                <div className="max-h-44 space-y-1 overflow-y-auto pr-1 custom-scrollbar">
                  {h.cargandoProductos ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-[13px] text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin text-sky-400" />Cargando productos…
                    </div>
                  ) : productosFiltrados.length === 0 ? (
                    <p className="py-5 text-center text-[13px] text-slate-500">No se encontraron productos.</p>
                  ) : (
                    productosFiltrados.map((prod) => {
                      const on = form.productosIds.includes(prod.id);
                      return (
                        <button
                          key={`${prod.esVirtual ? 'v' : 'f'}-${prod.id}`}
                          type="button"
                          onClick={() => toggleProducto(prod.id)}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors',
                            on ? 'bg-sky-600/15 text-slate-50' : 'bg-[#252526]/70 text-slate-300 hover:bg-[#313131]',
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              style={on ? BLANCO : undefined}
                              className={cn(
                                'grid h-5 w-5 shrink-0 place-items-center rounded-full',
                                on ? 'bg-sky-600' : 'border border-slate-600',
                              )}
                            >
                              {on && <Check className="h-3 w-3" />}
                            </span>
                            <span className="truncate font-semibold">{prod.nombre}</span>
                          </span>
                          <span className="shrink-0 font-bold tabular-nums text-emerald-400">
                            {qq(prod.precioVenta)}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Vigencia opcional */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#252526] px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-100">
                      <Clock className="h-4 w-4 text-sky-400" />Limitar por días u horario
                    </p>
                    <p className="text-[12px] text-slate-400">Opcional: fines de semana o Happy Hour.</p>
                  </div>
                  <Switch
                    checked={form.usarVigencia}
                    onCheckedChange={(v) => setForm((p) => ({ ...p, usarVigencia: v }))}
                    className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#313131] [&>span]:bg-white"
                  />
                </div>

                {form.usarVigencia && (
                  <div className="space-y-3 pl-1">
                    <div>
                      <span className="mb-1.5 block text-[12px] text-slate-400">
                        Días activos (sin marcar = todos los días)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {DIAS.map((d) => {
                          const on = form.diasSemana.includes(d.id);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => toggleDia(d.id)}
                              style={on ? BLANCO : undefined}
                              className={cn(
                                'h-8 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors',
                                on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]',
                              )}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="mb-1 block pl-1 text-[12px] text-slate-400">Hora inicio</span>
                        <input
                          type="time"
                          value={form.horaInicio}
                          onChange={(e) => setForm((p) => ({ ...p, horaInicio: e.target.value }))}
                          className="h-10 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[13.5px] text-slate-100 focus:border-sky-500 focus:outline-none"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block pl-1 text-[12px] text-slate-400">Hora fin</span>
                        <input
                          type="time"
                          value={form.horaFin}
                          onChange={(e) => setForm((p) => ({ ...p, horaFin: e.target.value }))}
                          className="h-10 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[13.5px] text-slate-100 focus:border-sky-500 focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 p-6 pt-3">
              {falta && (
                <p className="mr-auto flex min-w-0 items-center gap-1.5 text-[12.5px] font-medium text-amber-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="truncate">{falta}</span>
                </p>
              )}
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">
                Cancelar
              </Secundario>
              <button
                type="submit"
                disabled={h.loading || !!falta}
                style={BLANCO}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50"
              >
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {editando ? 'Guardar cambios' : 'Guardar promoción'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
