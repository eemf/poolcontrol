'use client';

import { useEffect, useMemo, useState } from 'react';
import { Dices, Gamepad2, Save, ShoppingCart, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { ConsumptionDialogProps } from '../consumption-dialog';
import { BLANCO, Ilustracion, Principal, qq, Secundario } from './cobro-piezas';
import { Entrada, ListaCarrito, Preparaciones } from './consumo-piezas';

/** Consumo en el estilo «Dividido»: a la izquierda lo que suma la cuenta; a la derecha agregar y la lista. */
export function ConsumoDividido(p: ConsumptionDialogProps) {
  const mesa = p.mesaParaConsumo;
  const consola = mesa?.tipoDeMesa === 'Consola';
  const I = consola ? Gamepad2 : Dices;
  const [quitar, setQuitar] = useState<any | null>(null);
  const [quitando, setQuitando] = useState(false);
  useEffect(() => { if (!p.isOpen) { setQuitar(null); setQuitando(false); } }, [p.isOpen]);

  const items = p.carritoConsumoTemporal;
  const guardados = useMemo(() => new Set((mesa?.consumos || []).map((c: any) => c.id)), [mesa]);
  const nuevos = useMemo(() => new Set(items.filter((i) => !guardados.has(i.id)).map((i) => i.id)), [items, guardados]);
  const total = items.reduce((a, i) => a + (Number(i.total) || 0), 0);
  const totalNuevo = items.filter((i) => nuevos.has(i.id)).reduce((a, i) => a + (Number(i.total) || 0), 0);
  const ya = (mesa?.consumos || []).reduce((a: number, c: any) => a + (Number(c.total) || 0), 0);

  const confirmarQuitar = async () => {
    if (!quitar) return;
    setQuitando(true);
    try { await p.onRemoveFromTempCart(quitar.id); setQuitar(null); } finally { setQuitando(false); }
  };

  return (
    <Dialog open={p.isOpen} onOpenChange={(o) => { if (!o && quitar) { if (!quitando) setQuitar(null); return; } p.onOpenChange(o); }}>
      <DialogContent className="max-w-[820px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 sm:p-0">
        <div className="grid grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex h-[480px] flex-col gap-4 bg-[#252526] p-6">
            <div className="text-center">
              <DialogTitle className="flex items-center justify-center gap-2 text-[22px] font-bold text-slate-50"><I className="h-[22px] w-[22px] text-sky-400" />{consola ? 'Consola' : 'Mesa'} {mesa?.numeroMesa}</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] text-slate-400">Consumo de la sesión</DialogDescription>
            </div>
            <div className="text-center">
              <p className="text-[13px] text-slate-400">Total en consumo</p>
              <p className="text-[36px] font-extrabold leading-tight tabular-nums tracking-[-0.03em] text-slate-50">{qq(total)}</p>
            </div>
            <div className="text-[14px]">
              <div className="flex justify-between py-1.5"><span className="text-slate-400">Ya en la cuenta</span><span className="font-semibold tabular-nums text-slate-100">{qq(ya)}</span></div>
              <div className="flex justify-between py-1.5"><span className="text-slate-400">Por guardar ({nuevos.size})</span><span className={cn('font-semibold tabular-nums', totalNuevo ? 'text-emerald-400' : 'text-slate-100')}>{totalNuevo ? '+' : ''}{qq(totalNuevo)}</span></div>
              <div className="flex justify-between py-1.5"><span className="text-slate-400">Productos</span><span className="font-semibold tabular-nums text-slate-100">{items.reduce((a, i) => a + (Number(i.cantidad) || 0), 0)}</span></div>
            </div>
            <div className="mt-auto space-y-1.5 border-t border-dashed border-[#2e2e2e] pt-3 text-[12.5px] text-slate-500">
              <p className="flex justify-between"><span>Guardar</span><kbd className="rounded-md bg-[#1e1e1e] px-1.5 font-sans text-slate-300">F3</kbd></p>
              <p className="flex justify-between"><span>Producto o cargo manual</span><kbd className="rounded-md bg-[#1e1e1e] px-1.5 font-sans text-slate-300">F6</kbd></p>
              <p>Lo que no se guarde vuelve al inventario al cancelar.</p>
            </div>
          </aside>

          <div className="flex h-[480px] flex-col gap-4 p-6">
            {quitar ? (
              <>
                <Ilustracion tono="rose" icono={<Trash2 className="h-9 w-9" />} titulo={`¿Quitar ${quitar.nombreProducto}?`}
                  texto={quitar.idProducto !== 'item-manual' ? `Se devuelven ${quitar.cantidad} ${quitar.cantidad === 1 ? 'unidad' : 'unidades'} al inventario.` : 'Se descuenta este cargo manual de la cuenta.'}>
                  <p className="mt-2 border-y border-dashed border-[#2e2e2e] px-10 py-3 text-[26px] font-extrabold tabular-nums text-slate-50">{qq(Number(quitar.total || 0))}</p>
                </Ilustracion>
                <div className="flex gap-2">
                  <Secundario onClick={() => setQuitar(null)} disabled={quitando}>Volver</Secundario>
                  <button type="button" onClick={confirmarQuitar} disabled={quitando} style={BLANCO}
                    className="h-11 flex-1 rounded-full bg-rose-600 text-[14px] font-bold hover:bg-rose-500 disabled:opacity-60">{quitando ? 'Quitando…' : 'Sí, quitar'}</button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="mb-2 pr-8 text-[13px] font-medium text-slate-400">Agregar a la cuenta</p>
                  <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-[#252526] p-1">
                    {[{ v: false, t: 'Producto' }, { v: true, t: 'Cargo manual' }].map((x) => (
                      <button key={x.t} role="tab" type="button" aria-selected={p.isConsumoManual === x.v} onClick={() => p.setIsConsumoManual(x.v)} style={p.isConsumoManual === x.v ? BLANCO : undefined}
                        className={cn('h-9 rounded-full text-[13px] font-semibold transition-colors', p.isConsumoManual === x.v ? 'bg-sky-600' : 'text-slate-400 hover:text-slate-200')}>{x.t}</button>
                    ))}
                  </div>
                </div>
                <Entrada p={p} />
                <Preparaciones p={p} />
                {items.length ? <ListaCarrito items={items} nuevos={nuevos} onQuitar={setQuitar} /> : (
                  <Ilustracion compacto icono={<ShoppingCart className="h-7 w-7" />} titulo="Sin productos todavía" texto="Busca un producto o cambia a cargo manual para agregarlo a la cuenta." />
                )}
                <div className="flex gap-2">
                  <Secundario onClick={() => p.onOpenChange(false)}>Cancelar</Secundario>
                  <Principal onClick={p.onSave} disabled={p.processingConsumption} cargando={p.processingConsumption} className="flex-1">
                    {!p.processingConsumption && <Save className="h-4 w-4" />}Guardar · {qq(total)} <span className="font-semibold opacity-70">F3</span>
                  </Principal>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
