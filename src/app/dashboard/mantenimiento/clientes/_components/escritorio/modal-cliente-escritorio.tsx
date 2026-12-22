'use client';

import { useEffect, useRef } from 'react';
import { Contact, CreditCard, KeyRound, Loader2, Save, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { Cliente } from '@/lib/tipos';
import type { useClientes } from '../../_hooks/use-clientes';

const TIPOS: Cliente['tipoCliente'][] = ['Cliente', 'Proveedor', 'Ambos'];

const iniciales = (nombre: string) =>
  (nombre || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

/** Modal dividido para crear o editar un cliente: izquierda vista previa en vivo; derecha formulario. */
export function ModalClienteEscritorio({ h }: { h: ReturnType<typeof useClientes> }) {
  const nombreRef = useRef<HTMLInputElement>(null);
  const abierto = h.isModalOpen || !!h.editingCustomer;
  const editando = h.editingCustomer;
  const { formData, setFormData } = h;
  const invalido = !formData.nombre.trim();

  const cerrar = () => {
    if (h.loading) return;
    h.setIsModalOpen(false);
    h.setEditingCustomer(null);
  };

  useEffect(() => {
    if (abierto) {
      setTimeout(() => nombreRef.current?.focus(), 20);
    }
  }, [abierto, editando]);

  const inic = iniciales(formData.nombre);

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0"
      >
        <div className="grid grid-cols-[270px_minmax(0,1fr)]">
          {/* Izquierda: identidad y vista previa en vivo */}
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                <Contact className="h-[22px] w-[22px] text-sky-400" />
                {editando ? `Cliente #${editando.idcliente}` : 'Nuevo cliente'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">
                {editando
                  ? 'Actualiza los datos y permisos de este registro.'
                  : 'Agrega un cliente o proveedor al catálogo de la sucursal.'}
              </DialogDescription>
            </div>

            <div className="my-auto flex flex-col items-center text-center">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-sky-500/15 text-[24px] font-extrabold text-sky-400 ring-8 ring-sky-500/[0.04]">
                {inic || <Contact className="h-9 w-9" strokeWidth={1.6} />}
              </span>
              <p className="mt-3 max-w-[210px] truncate text-[16px] font-bold text-slate-100">
                {formData.nombre.trim() || 'Sin nombre todavía'}
              </p>
              <p className="mt-0.5 text-[13px] font-semibold text-sky-400">{formData.tipoCliente}</p>
              <p className="mt-2 text-[12.5px] text-slate-400">
                {formData.permiteCredito ? 'Crédito habilitado' : 'Solo contado'}
                {formData.consumoInterno ? ' · Consumo interno' : ''}
              </p>
            </div>
          </aside>

          {/* Derecha: campos y permisos */}
          <form onSubmit={h.handleSubmit} className="flex flex-col gap-4 p-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block pl-1 text-[12.5px] text-slate-400">Nombre completo</span>
                <input
                  ref={nombreRef}
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Ej: Juan Pérez"
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block pl-1 text-[12.5px] text-slate-400">Teléfono (opcional)</span>
                <input
                  inputMode="tel"
                  value={formData.telefono}
                  onChange={(e) => setFormData((p) => ({ ...p, telefono: e.target.value }))}
                  placeholder="Ej: 5512 3456"
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[15px] tabular-nums text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </label>
            </div>

            <div>
              <span className="mb-1.5 block pl-1 text-[12.5px] text-slate-400">Tipo de registro</span>
              <div className="grid grid-cols-3 gap-2">
                {TIPOS.map((tipo) => {
                  const on = formData.tipoCliente === tipo;
                  return (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, tipoCliente: tipo }))}
                      style={on ? BLANCO : undefined}
                      className={cn(
                        'h-10 rounded-full text-[13.5px] font-semibold transition-colors',
                        on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]',
                      )}
                    >
                      {tipo}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#252526] px-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-100">
                    <CreditCard className="h-4 w-4 shrink-0 text-sky-400" />Crédito
                  </p>
                  <p className="text-[12px] text-slate-400">Cuentas por cobrar</p>
                </div>
                <Switch
                  checked={formData.permiteCredito}
                  onCheckedChange={(v) => setFormData((p) => ({ ...p, permiteCredito: v }))}
                  className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#1e1e1e] border border-[#2e2e2e] [&>span]:bg-white"
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#252526] px-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-100">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />Consumo interno
                  </p>
                  <p className="text-[12px] text-slate-400">Personal autorizado</p>
                </div>
                <Switch
                  checked={formData.consumoInterno}
                  onCheckedChange={(v) => setFormData((p) => ({ ...p, consumoInterno: v }))}
                  className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#1e1e1e] border border-[#2e2e2e] [&>span]:bg-white"
                />
              </div>
            </div>

            {formData.consumoInterno && (
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 pl-1 text-[12.5px] text-slate-400">
                  <KeyRound className="h-3.5 w-3.5 text-amber-400" />PIN de seguridad (4 dígitos, opcional)
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={formData.pinConsumoInterno}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, pinConsumoInterno: e.target.value.replace(/\D/g, '').slice(0, 4) }))
                  }
                  placeholder="••••"
                  className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-center text-[16px] font-bold tracking-[0.75em] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </label>
            )}

            <div className="mt-auto flex justify-end gap-2 pt-2">
              <Secundario onClick={cerrar} disabled={h.loading} className="bg-[#252526] px-6">
                Cancelar
              </Secundario>
              <button
                type="submit"
                disabled={h.loading || invalido}
                style={BLANCO}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50"
              >
                {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {editando ? 'Guardar cambios' : 'Guardar cliente'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
