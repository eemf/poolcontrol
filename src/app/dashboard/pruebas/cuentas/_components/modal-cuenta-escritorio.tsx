'use client';

import { useEffect, useRef } from 'react';
import { AlertCircle, Banknote, BookUser, Landmark, Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { MontoCentrado } from '@/app/dashboard/administracion/cuadre-tragamonedas/_components/escritorio/monto-centrado';
import type { useMantenimientoCuentas } from '@/app/dashboard/mantenimiento/cuentas/_hooks/use-mantenimiento-cuentas';

const CAMPO =
  'h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] px-4 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none';
const ETIQUETA = 'mb-1.5 block pl-1 text-[12.5px] text-slate-400';

const TIPOS: { id: 'Efectivo' | 'Bancaria'; label: string; desc: string; icon: typeof Banknote }[] = [
  { id: 'Efectivo', label: 'Efectivo', desc: 'Caja chica o efectivo físico', icon: Banknote },
  { id: 'Bancaria', label: 'Bancaria', desc: 'Cuenta de banco o depósitos', icon: Landmark },
];

const num = (v: string) => (v === '' ? '' : Number(v));

/** Modal dividido para crear o editar una cuenta financiera: izquierda vista previa con icono; derecha formulario. */
export function ModalCuentaEscritorio({ h }: { h: ReturnType<typeof useMantenimientoCuentas> }) {
  const { formState, setFormState } = h;
  const nombreRef = useRef<HTMLInputElement>(null);
  const editando = h.editingCuenta;
  const esEfectivo = formState.tipo === 'Efectivo';
  const IconoTipo = esEfectivo ? Banknote : Landmark;
  const saldoNum = Number(formState.saldo) || 0;

  const cerrar = () => !h.loading && h.setIsModalOpen(false);

  useEffect(() => {
    if (h.isModalOpen) {
      setTimeout(() => nombreRef.current?.focus(), 20);
    }
  }, [h.isModalOpen, editando]);

  const falta = !formState.nombre.trim()
    ? 'Escribe el nombre de la cuenta.'
    : formState.saldo === ''
      ? 'Escribe el saldo inicial (puede ser 0).'
      : '';

  return (
    <Dialog open={h.isModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => h.loading && e.preventDefault()}
        className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0"
      >
        <div className="grid grid-cols-[270px_minmax(0,1fr)]">
          {/* Izquierda: icono circular dinámico y vista previa en vivo */}
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                <BookUser className="h-[22px] w-[22px] text-sky-400" />
                {editando ? 'Editar cuenta' : 'Nueva cuenta'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">
                {editando
                  ? 'Actualiza el nombre, tipo o saldo de esta cuenta.'
                  : 'Agrega una cuenta de efectivo o bancaria para llevar tus saldos.'}
              </DialogDescription>
            </div>

            <div className="my-auto flex flex-col items-center text-center">
              <IconoTipo
                className={cn('h-12 w-12', esEfectivo ? 'text-emerald-400' : 'text-sky-400')}
                strokeWidth={1.5}
              />
              <p className="mt-3 max-w-[210px] truncate text-[16px] font-bold text-slate-100">
                {formState.nombre.trim() || 'Sin nombre todavía'}
              </p>
              <p
                className={cn(
                  'mt-1 text-[34px] font-extrabold leading-none tabular-nums tracking-[-0.03em]',
                  esEfectivo ? 'text-emerald-400' : 'text-sky-400',
                )}
              >
                {qq(saldoNum)}
              </p>
              <p className="mt-2 text-[13px] font-medium text-slate-400">
                {esEfectivo ? 'Cuenta de efectivo' : 'Cuenta bancaria'}
              </p>
            </div>
          </aside>

          {/* Derecha: formulario limpio directo sobre #1e1e1e */}
          <form onSubmit={h.handleSubmit} className="flex flex-col gap-5 p-6">
            <label className="block">
              <span className={ETIQUETA}>Nombre de la cuenta</span>
              <input
                ref={nombreRef}
                required
                value={formState.nombre}
                onChange={(e) => setFormState((p) => ({ ...p, nombre: e.target.value }))}
                placeholder="Ej.: Caja Chica o Banco Industrial"
                className={CAMPO}
              />
            </label>

            <div>
              <span className={ETIQUETA}>Tipo de cuenta</span>
              <div className="grid grid-cols-2 gap-2.5">
                {TIPOS.map((t) => {
                  const on = formState.tipo === t.id;
                  const Ico = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFormState((p) => ({ ...p, tipo: t.id }))}
                      style={on ? BLANCO : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors',
                        on ? 'bg-sky-600' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]',
                      )}
                    >
                      <Ico className={cn('h-5 w-5 shrink-0', !on && (t.id === 'Efectivo' ? 'text-emerald-400' : 'text-sky-400'))} />
                      <span className="min-w-0 leading-tight">
                        <span className="block text-[14px] font-bold">{t.label}</span>
                        <span className={cn('block truncate text-[11.5px]', on ? 'text-white/80' : 'text-slate-400')}>
                          {t.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <MontoCentrado
              compacto
              etiqueta={editando ? 'Saldo actual' : 'Saldo inicial'}
              valor={String(formState.saldo)}
              onCambio={(v) => setFormState((p) => ({ ...p, saldo: num(v) }))}
            />

            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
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
                {editando ? 'Guardar cambios' : 'Guardar cuenta'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
