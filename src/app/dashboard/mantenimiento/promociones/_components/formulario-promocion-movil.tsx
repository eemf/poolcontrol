'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronRight, Trash2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil, Interruptor, Opciones, Seccion } from '@/components/movil/hoja';
import { FilaMonto, q } from '@/components/movil/filas';
import { Contador } from '../../productos/_components/formulario-producto-movil';
import { Cabecera, CampoBuscar, norm } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import type { TipoPromocion } from '@/lib/tipos';
import type { usePromociones, FormPromocionState } from '../_hooks/use-promociones';

type H = ReturnType<typeof usePromociones>;
const TIPOS: { valor: TipoPromocion; texto: string }[] = [
  { valor: 'nxm', texto: 'Lleva y paga' }, { valor: 'precio_especial', texto: 'Precio especial' },
  { valor: 'combo', texto: 'Combo' }, { valor: 'porcentaje', texto: 'Porcentaje' },
];
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const CAMPO = 'w-full h-12 rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 text-[16px] outline-none focus:ring-[#0B7C77] placeholder:text-[#8A97AB]';

/** Nueva / editar promoción en el teléfono: nombre, tipo, su regla, productos (en una página interna), horario y activa. */
export function FormularioPromocionMovil({ h }: { h: H }) {
  const f = h.form;
  const pon = <K extends keyof FormPromocionState>(k: K, v: FormPromocionState[K]) => h.setForm((p) => ({ ...p, [k]: v }));
  const [eligiendo, setEligiendo] = useState(false);
  const [busca, setBusca] = useState('');
  const editando = h.editingPromo;
  const cerrar = () => { setEligiendo(false); setBusca(''); h.cerrarModal(); };

  const elegidos = f.productosIds.map((id) => h.mapaProductos.get(id)?.nombre).filter(Boolean) as string[];
  const visibles = useMemo(() => {
    const t = norm(busca.trim());
    return t ? h.productosElegibles.filter((p) => norm(p.nombre).includes(t)) : h.productosElegibles;
  }, [busca, h.productosElegibles]);
  const alternar = (id: string) => h.setForm((p) => ({ ...p, productosIds: p.productosIds.includes(id) ? p.productosIds.filter((x) => x !== id) : [...p.productosIds, id] }));
  const alternarDia = (d: number) => h.setForm((p) => ({ ...p, diasSemana: p.diasSemana.includes(d) ? p.diasSemana.filter((x) => x !== d) : [...p.diasSemana, d].sort((a, b) => a - b) }));

  const pagina = eligiendo ? {
    onAtras: () => { setEligiendo(false); setBusca(''); },
    contenido: (
      <>
        <Cabecera titulo="Productos" sub={`${f.productosIds.length} elegidos`} onAtras={() => { setEligiendo(false); setBusca(''); }} />
        <CampoBuscar valor={busca} onCambio={setBusca} placeholder="Buscar producto…" />
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 divide-y divide-[#EEF1F6]">
          {h.cargandoProductos ? <p className="py-10 text-center text-[14px] text-[#8A97AB]">Cargando productos…</p>
            : visibles.length === 0 ? <p className="py-10 text-center text-[14px] text-[#8A97AB]">Ningún producto con «{busca}».</p>
            : visibles.map((p) => {
              const si = f.productosIds.includes(p.id);
              return (
                <button key={p.id} type="button" onClick={() => alternar(p.id)} className="w-full py-3 flex items-center gap-3 text-left active:opacity-70">
                  <span className="flex-1 min-w-0 leading-tight">
                    <span className="block text-[15.5px] font-semibold truncate">{p.nombre}</span>
                    <span className="block text-[12.5px] text-[#8A97AB] mt-0.5">{q(p.precioVenta)}{p.esVirtual && ' · Virtual'}</span>
                  </span>
                  <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center', si ? 'bg-[#0B7C77] text-white' : 'ring-2 ring-inset ring-[#C9D3E1]')}>{si && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                </button>
              );
            })}
        </div>
      </>
    ),
  } : undefined;

  return (
    <HojaMovil open={h.isModalOpen} onOpenChange={(o) => !o && cerrar()} pagina={pagina}
      titulo={editando ? 'Editar promoción' : 'Nueva promoción'} sub={editando ? `#${editando.idPromocion}` : undefined}
      accion={{ texto: editando ? 'Guardar cambios' : 'Guardar promoción', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() || f.productosIds.length === 0 }}>
      <input value={f.nombre} onChange={(e) => pon('nombre', e.target.value)} placeholder="Nombre (ej. Cervezas 2x1)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />

      <Seccion titulo="Tipo">
        <Opciones columnas={2} opciones={TIPOS} valor={f.tipo} onChange={(v) => pon('tipo', v)} />
      </Seccion>

      <div className="shrink-0 rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden">
        {f.tipo === 'nxm' && <>
          <Contador etiqueta="Lleva" valor={f.cantidadLleva} onCambio={(v) => pon('cantidadLleva', v)} />
          <Contador etiqueta="Paga" valor={f.cantidadPaga} onCambio={(v) => pon('cantidadPaga', v)} />
        </>}
        {f.tipo === 'precio_especial' && <FilaMonto etiqueta="Precio por unidad" valor={f.precioPromocion} onCambio={(v) => pon('precioPromocion', v)} />}
        {f.tipo === 'combo' && <>
          <Contador etiqueta="Unidades" valor={f.cantidadRequerida} onCambio={(v) => pon('cantidadRequerida', v)} />
          <FilaMonto etiqueta="Precio del paquete" valor={f.precioPaquete} onCambio={(v) => pon('precioPaquete', v)} />
        </>}
        {f.tipo === 'porcentaje' && <Contador etiqueta="Descuento (%)" valor={f.porcentajeDescuento} onCambio={(v) => pon('porcentajeDescuento', v === '' ? '' : Math.min(100, v))} />}
      </div>
      {f.tipo === 'nxm' && (
        <Interruptor titulo="Mezclar productos" sub="Cuenta productos distintos de la promoción juntos (ej. 1 cerveza de cada marca)" activo={f.combinable} onChange={(v) => pon('combinable', v)} />
      )}

      <Seccion titulo="Productos">
        <button type="button" onClick={() => setEligiendo(true)} className="w-full min-h-[52px] rounded-[16px] bg-[#F4F7FB] px-4 py-3 flex items-center gap-3 text-left active:bg-[#EDF1F7]">
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[15px] font-semibold">{elegidos.length ? `${elegidos.length} ${elegidos.length === 1 ? 'producto' : 'productos'}` : 'Elegir productos'}</span>
            {elegidos.length > 0 && <span className="block text-[12.5px] text-[#5A6B85] mt-0.5 line-clamp-2">{elegidos.join(', ')}</span>}
          </span>
          <ChevronRight className="h-5 w-5 text-[#8A97AB] shrink-0" />
        </button>
      </Seccion>

      <Seccion titulo="Horario">
        <div className="space-y-2">
          <Interruptor titulo="Solo ciertos días y horas" sub={f.usarVigencia ? undefined : 'Si está apagado, aplica siempre'} activo={f.usarVigencia} onChange={(v) => pon('usarVigencia', v)} />
          {f.usarVigencia && <>
            <div className="grid grid-cols-7 gap-1">
              {DIAS.map((d, i) => (
                <button key={d} type="button" onClick={() => alternarDia(i)} aria-pressed={f.diasSemana.includes(i)}
                  className={cn('h-10 rounded-full text-[13px] font-semibold', f.diasSemana.includes(i) ? 'bg-[#0B7C77] text-white' : 'bg-[#F1F4F8] text-[#5A6B85]')}>{d}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1"><span className="text-[12.5px] text-[#5A6B85]">Desde</span>
                <input type="time" value={f.horaInicio} onChange={(e) => pon('horaInicio', e.target.value)} className={CAMPO} /></label>
              <label className="space-y-1"><span className="text-[12.5px] text-[#5A6B85]">Hasta</span>
                <input type="time" value={f.horaFin} onChange={(e) => pon('horaFin', e.target.value)} className={CAMPO} /></label>
            </div>
            {f.diasSemana.length === 0 && <p className="text-[12.5px] text-[#8A97AB]">Sin días marcados aplica todos los días en ese horario.</p>}
          </>}
        </div>
      </Seccion>

      <Interruptor titulo="Activa" sub="Se aplica en el punto de venta" activo={f.activa} onChange={(v) => pon('activa', v)} />

      {editando && (
        <button type="button" onClick={() => { h.setPromoToDelete(editando); cerrar(); }}
          className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Eliminar promoción</button>
      )}
    </HojaMovil>
  );
}
