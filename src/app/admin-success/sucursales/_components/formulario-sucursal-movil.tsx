'use client';

import React, { useState } from 'react';
import { Check, ChevronRight } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil, Seccion } from '@/components/movil/hoja';
import { Cabecera } from '@/app/dashboard/compras/_components/movil/paginas-compra';
import { FEATURE_GROUPS, type useSucursalesAdmin } from '../_hooks/use-sucursales-admin';

type H = ReturnType<typeof useSucursalesAdmin>;

/** Crear o editar una sucursal: nombre, dirección y módulos por grupo (cada grupo abre su página con interruptores). */
export function FormularioSucursalMovil({ h }: { h: H }) {
  const [grupo, setGrupo] = useState<string | null>(null);
  const f = h.formState;
  const activo = (id: string) => f.features?.[id] ?? false;
  const poner = (cambios: Record<string, boolean>) => h.setFormState((p) => ({ ...p, features: { ...p.features, ...cambios } }));
  const cerrar = () => { setGrupo(null); h.handleCloseModal(); };

  const g = FEATURE_GROUPS.find((x) => x.name === grupo);
  const todos = !!g && g.features.every((x) => activo(x.id));
  const pagina = g ? {
    onAtras: () => setGrupo(null),
    contenido: (
      <>
        <Cabecera titulo={g.name} sub={`${g.features.filter((x) => activo(x.id)).length} de ${g.features.length} activos`} onAtras={() => setGrupo(null)}
          derecha={<button type="button" onClick={() => poner(Object.fromEntries(g.features.map((x) => [x.id, !todos])))} className="h-9 px-3.5 rounded-full bg-[#F1F4F8] text-[14px] font-semibold text-[#0B7C77] active:bg-[#E3E8F0]">{todos ? 'Ninguno' : 'Todos'}</button>} />
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 divide-y divide-[#EEF1F6]">
          {g.features.map((x) => (
            <button key={x.id} type="button" role="switch" aria-checked={activo(x.id)} onClick={() => poner({ [x.id]: !activo(x.id) })} className="w-full py-3 flex items-center gap-3 text-left active:opacity-70">
              <x.icon className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
              <span className="flex-1 min-w-0 text-[15.5px]">{x.label}</span>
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
      accion={{ texto: h.editingSucursal ? 'Guardar cambios' : 'Guardar sucursal', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !f.nombre.trim() }}>
      <input value={f.nombre} onChange={(e) => h.setFormState((p) => ({ ...p, nombre: e.target.value }))} placeholder="Nombre (ej. Pool Centro)" autoFocus={!h.editingSucursal}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />
      <input value={f.direccion} onChange={(e) => h.setFormState((p) => ({ ...p, direccion: e.target.value }))} placeholder="Dirección (opcional)"
        className="w-full h-12 shrink-0 rounded-[14px] bg-[#F4F7FB] px-4 text-[16px] outline-none ring-1 ring-inset ring-[#E6EBF2] focus:ring-[#0B7C77] placeholder:text-[#8A97AB]" />

      <Seccion titulo="Módulos" ayuda="Solo lo activado aparece en el panel de la sucursal.">
        <div className="rounded-[16px] bg-[#EDF1F7] divide-y divide-[#DCE3EE] overflow-hidden">
          {FEATURE_GROUPS.map((x) => {
            const n = x.features.filter((y) => activo(y.id)).length;
            return (
              <button key={x.name} type="button" onClick={() => setGrupo(x.name)} className="w-full min-h-[52px] pl-4 pr-3 flex items-center gap-2 text-left active:bg-[#DCE3EE]">
                <span className="flex-1 min-w-0 text-[15px] font-semibold truncate">{x.name}</span>
                <span className="text-[13.5px] text-[#5A6B85] tabular-nums">{n} de {x.features.length}</span>
                <ChevronRight className="h-4 w-4 text-[#8A97AB]" />
              </button>
            );
          })}
        </div>
      </Seccion>
    </HojaMovil>
  );
}
