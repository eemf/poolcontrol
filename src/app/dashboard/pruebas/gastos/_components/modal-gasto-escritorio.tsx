'use client';

import { SignoQ } from '@/components/ui/signo-q';
import { useEffect, useRef, useState } from 'react';
import { Loader2, ReceiptText, Save } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario, qq } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import type { useGastos } from '@/app/dashboard/gastos/_hooks/use-gastos';

const limpiarDecimal = (v: string) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');

/** Modal dividido para crear o editar un gasto: izquierda vista previa del monto; derecha formulario. */
export function ModalGastoEscritorio({ g }: { g: ReturnType<typeof useGastos> }) {
  const descRef = useRef<HTMLTextAreaElement>(null);
  const [montoTexto, setMontoTexto] = useState('');
  const editando = g.editingGasto;
  const montoNum = Number(g.monto) || 0;
  const invalido = !g.descripcion.trim() || !(montoNum > 0);
  const cerrar = () => !g.loading && g.setIsModalOpen(false);

  useEffect(() => {
    if (g.isModalOpen) {
      setMontoTexto(g.monto === '' ? '' : String(g.monto));
      setTimeout(() => descRef.current?.focus(), 20);
    }
  }, [g.isModalOpen, editando]);

  return (
    <Dialog open={g.isModalOpen} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => g.loading && e.preventDefault()}
        className="max-w-[760px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0"
      >
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50">
                <ReceiptText className="h-[22px] w-[22px] text-sky-400" />
                {editando ? `Gasto #${editando.idGasto}` : 'Nuevo gasto'}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">
                {editando
                  ? 'Actualiza el concepto o el monto del gasto.'
                  : 'Se registrará como pendiente para descontarlo al cerrar caja.'}
              </DialogDescription>
            </div>

            <div className="my-auto">
              <Cifra
                etiqueta="Monto del gasto"
                valor={qq(montoNum)}
                color={montoNum > 0 ? 'text-amber-400' : 'text-slate-400'}
                pie={g.descripcion.trim() ? g.descripcion.trim().slice(0, 48) : 'Sin descripción todavía'}
              />
            </div>
          </aside>

          <form onSubmit={g.handleSubmit} className="flex flex-col gap-4 p-6">
            <label className="block">
              <span className="mb-1.5 block pl-1 text-[12.5px] text-slate-400">Descripción del gasto</span>
              <textarea
                ref={descRef}
                rows={4}
                required
                value={g.descripcion}
                onChange={(e) => g.setDescripcion(e.target.value)}
                placeholder="Ej: Pago de servicio de luz, hielo, limpieza…"
                className="w-full resize-none rounded-2xl border border-[#2e2e2e] bg-[#252526] px-4 py-3 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block pl-1 text-[12.5px] text-slate-400">Monto</span>
              <span className="relative block">
                <SignoQ />
                <input
                  inputMode="decimal"
                  required
                  value={montoTexto}
                  onChange={(e) => {
                    const limpio = limpiarDecimal(e.target.value);
                    setMontoTexto(limpio);
                    g.setMonto(limpio === '' ? '' : Number(limpio));
                  }}
                  onFocus={(e) => e.target.select()}
                  placeholder="0.00"
                  className="text-center h-11 w-full rounded-full border border-[#2e2e2e] bg-[#252526] pl-14 pr-4 text-[16px] font-bold tabular-nums text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </span>
            </label>

            <div className="mt-auto flex justify-end gap-2 pt-3">
              <Secundario onClick={cerrar} disabled={g.loading} className="bg-[#252526] px-6">
                Cancelar
              </Secundario>
              <button
                type="submit"
                disabled={g.loading || invalido}
                style={BLANCO}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50"
              >
                {g.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {editando ? 'Guardar cambios' : 'Guardar gasto'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
