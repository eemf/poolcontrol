'use client';

import React, { useState } from 'react';
import { Check, ChevronRight } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { Cabecera } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { FEATURE_GROUPS, type useSucursalesAdmin } from '../_hooks/use-sucursales-admin';
import { CAMPO, LISTA } from '@/components/movil/campos';

type H = ReturnType<typeof useSucursalesAdmin>;

const CORTO: Record<string, string> = {
  'Módulos Base': 'Base',
  'Reportes': 'Reportes',
  'Administración': 'Administración',
  'Configuraciones y Mantenimiento': 'Configuración',
};

/**
 * Crear o editar una sucursal, igual que el modal de escritorio «Dos columnas» pero en hoja: título y número,
 * nombre y dirección, y las cuatro áreas como índice con su conteo y lo que les falta. Cada área abre su página
 * con los módulos para encender o apagar.
 */
export function FormularioSucursalMovil({ h }: { h: H }) {
  const [grupo, setGrupo] = useState<string | null>(null);
  const f = h.formState;
  // Un módulo sin valor guardado cuenta como encendido, como en el resto de la app.
  const activo = (id: string) => f.features?.[id] !== false;
  const poner = (cambios: Record<string, boolean>) => h.setFormState((p) => ({ ...p, features: { ...p.features, ...cambios } }));
  const cerrar = () => { setGrupo(null); h.handleCloseModal(); };

  const g = FEATURE_GROUPS.find((x) => x.name === grupo);
  const todos = !!g && g.features.every((x) => activo(x.id));
  const pagina = g ? {
    onAtras: () => setGrupo(null),
    contenido: (
      <>
        <Cabecera titulo={CORTO[g.name] ?? g.name} sub={`${g.features.filter((x) => activo(x.id)).length} de ${g.features.length} encendidos`} onAtras={() => setGrupo(null)}
          derecha={<button type="button" onClick={() => poner(Object.fromEntries(g.features.map((x) => [x.id, !todos])))} className="h-9 px-3.5 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">{todos ? 'Ninguno' : 'Todos'}</button>} />
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 divide-y divide-[#EEF1F6]">
          {g.features.map((x) => (
            <button key={x.id} type="button" role="switch" aria-checked={activo(x.id)} onClick={() => poner({ [x.id]: !activo(x.id) })} className="w-full py-3 flex items-center gap-3 text-left active:opacity-70">
              <x.icon className={cn('h-5 w-5 shrink-0', activo(x.id) ? 'text-[#0B7C77]' : 'text-[#8A97AB]')} strokeWidth={1.75} />
              <span className={cn('flex-1 min-w-0 text-[15.5px]', !activo(x.id) && 'text-[#8A97AB]')}>{x.label}</span>
              <span className={cn('h-6 w-6 shrink-0 rounded-full grid place-items-center', activo(x.id) ? 'bg-[#0B7C77] text-white' : 'ring-[1.5px] ring-inset ring-[#C9D3E1]')}>
                {activo(x.id) && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
            </button>
          ))}
        </div>
      </>
    ),
  } : undefined;

  return (
    <HojaMovil open={h.isModalOpen} onOpenChange={(o) => !o && cerrar()} pagina={pagina} titulo={h.editingSucursal ? 'Editar sucursal' : 'Nueva sucursal'}
      sub={h.editingSucursal ? `Sucursal #${h.editingSucursal.idSucursal}` : 'Datos del local y sus módulos'}
      accion={{ texto: h.editingSucursal ? 'Guardar cambios' : 'Crear sucursal', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() }}>
      <label className="block shrink-0">
        <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">Nombre comercial</span>
        <input value={f.nombre} onChange={(e) => h.setFormState((p) => ({ ...p, nombre: e.target.value }))} placeholder="Ej. Pool Centro" autoFocus={!h.editingSucursal} enterKeyHint="next" className={CAMPO} />
      </label>
      <label className="block shrink-0">
        <span className="block pb-1.5 text-[13px] font-medium text-[#5A6B85]">Dirección</span>
        <input value={f.direccion} onChange={(e) => h.setFormState((p) => ({ ...p, direccion: e.target.value }))} placeholder="Ej. 5ta Avenida 12-30 Zona 1" className={CAMPO} />
      </label>

      <Seccion titulo="Módulos" ayuda={`${FEATURE_GROUPS.reduce((t, x) => t + x.features.filter((y) => activo(y.id)).length, 0)} de ${FEATURE_GROUPS.reduce((t, x) => t + x.features.length, 0)} encendidos. Solo lo encendido aparece en el panel de la sucursal.`}>
        <div className={LISTA}>
          {FEATURE_GROUPS.map((x) => {
            const apagados = x.features.filter((y) => !activo(y.id));
            const n = x.features.length - apagados.length;
            return (
              <button key={x.name} type="button" onClick={() => setGrupo(x.name)} className="w-full min-h-[58px] py-2 flex items-center gap-2 text-left active:opacity-70">
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-[15px] font-semibold truncate">{CORTO[x.name] ?? x.name}</span>
                  <span className={cn('block mt-0.5 text-[12.5px] truncate', apagados.length ? 'text-[#B45309]' : 'text-[#1F8A4C]')}>
                    {apagados.length ? `Sin ${apagados.map((y) => y.label).join(', ')}` : 'Completo'}
                  </span>
                </span>
                <span className={cn('text-[13.5px] tabular-nums', apagados.length ? 'text-[#B45309] font-semibold' : 'text-[#5A6B85]')}>{n}/{x.features.length}</span>
                <ChevronRight className="h-4 w-4 text-[#8A97AB]" />
              </button>
            );
          })}
        </div>
      </Seccion>
    </HojaMovil>
  );
}
