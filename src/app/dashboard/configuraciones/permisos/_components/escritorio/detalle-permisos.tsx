'use client';

import { useMemo, useState } from 'react';
import { Check, Loader2, Pencil, Save, ShieldCheck, Trash2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { Nota } from '@/components/ui/nota';
import { ALL_PERMISSION_KEYS, PERMISSIONS_GROUPS } from '@/lib/config/permisos';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import type { Rol, UsuarioSucursal } from '@/lib/tipos';
import { idDe, validos, type HP } from './permisos-escritorio';

const SW = 'border border-[#2e2e2e] data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#252526] [&>span]:bg-white';
const BOTON = 'inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold hover:bg-[#313131]';

/** Detalle de un rol: sus permisos por grupo con interruptores; se guardan todos juntos. */
export function DetalleRolPermisos({ h, rol, usan }: { h: HP; rol: Rol; usan: number }) {
  const inicial = useMemo(() => validos(rol.permisos), [rol.permisos]);
  const [marcados, setMarcados] = useState(() => new Set(inicial));
  const cambios = marcados.size !== inicial.length || inicial.some((k) => !marcados.has(k));
  const poner = (keys: string[], on: boolean) => setMarcados((p) => { const n = new Set(p); keys.forEach((k) => (on ? n.add(k) : n.delete(k))); return n; });
  const pct = Math.round((marcados.size / ALL_PERMISSION_KEYS.length) * 100);

  return (
    <div className="mx-auto flex max-w-[720px] flex-col">
      <div className="flex items-start gap-4">
        <ShieldCheck className="h-11 w-11 shrink-0 text-sky-400" strokeWidth={1.5} />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] text-slate-400">{usan ? `${usan} ${usan === 1 ? 'persona tiene' : 'personas tienen'} este rol` : 'Nadie tiene este rol todavía'}</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{rol.nombre}</h2>
          {rol.descripcion && <p className="mt-0.5 text-[14px] text-slate-400">{rol.descripcion}</p>}
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={() => h.abrirEditarRol(rol)} title="Editar nombre" aria-label="Editar nombre" className="grid h-9 w-9 place-items-center rounded-full bg-[#252526] text-slate-300 hover:bg-[#313131]"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={() => h.setRolToDelete(rol)} title="Eliminar rol" aria-label="Eliminar rol" className="grid h-9 w-9 place-items-center rounded-full bg-[#252526] text-rose-300 hover:bg-[#313131]"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between text-[13px]"><span className="text-slate-400">Permisos marcados</span><span className="font-semibold tabular-nums text-slate-200">{marcados.size} de {ALL_PERMISSION_KEYS.length}</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#252526]"><div className="h-full rounded-full bg-sky-500 transition-[width]" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="mt-6 space-y-6">
        {PERMISSIONS_GROUPS.map((g) => {
          const keys = g.permissions.map((p) => p.key);
          const todos = keys.every((k) => marcados.has(k));
          return (
            <div key={g.groupName}>
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="text-[14px] font-bold text-slate-200">{g.groupName} <span className="ml-1 font-semibold tabular-nums text-slate-500">{keys.filter((k) => marcados.has(k)).length}/{keys.length}</span></p>
                <button type="button" onClick={() => poner(keys, !todos)} className="text-[12.5px] font-semibold text-sky-400 hover:text-sky-300">{todos ? 'Quitar todos' : 'Marcar todos'}</button>
              </div>
              <div className="overflow-hidden rounded-2xl bg-[#252526]">
                {g.permissions.map((p) => (
                  <label key={p.key} className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#2e2e2e]">
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block text-[14px] font-semibold text-slate-100">{p.label}</span>
                      <span className="mt-0.5 block text-[12.5px] text-slate-400">{p.description}</span>
                    </span>
                    <Switch checked={marcados.has(p.key)} onCheckedChange={(v) => poner([p.key], v)} aria-label={p.label} className={SW} />
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-0 -mx-6 mt-6 flex items-center gap-2 bg-[#1e1e1e] px-6 py-4">
        {cambios ? <Nota tono="aviso" className="mr-auto">Tienes cambios sin guardar.</Nota> : <Nota tono="info" className="mr-auto">Los cambios se aplican a todos los que tengan este rol.</Nota>}
        {cambios && <button type="button" onClick={() => setMarcados(new Set(inicial))} disabled={h.loading} className={cn(BOTON, 'text-slate-200')}><Undo2 className="h-4 w-4 text-slate-400" />Descartar</button>}
        <button type="button" disabled={!cambios || h.loading} onClick={() => h.guardarPermisosRol(rol, Array.from(marcados))} style={BLANCO}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500 disabled:opacity-50">
          {h.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Guardar permisos
        </button>
      </div>
    </div>
  );
}

/** Detalle de una persona: sus roles con interruptores (se guardan al tocarlos) y lo que suman. */
export function DetallePersona({ h, u }: { h: HP; u: UsuarioSucursal }) {
  const roles = h.roles || [];
  const suyos = roles.filter((r) => u.roles?.includes(idDe(r)));
  const total = new Set(suyos.flatMap((r) => validos(r.permisos))).size;
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <p className="text-[13.5px] text-slate-400">{u.email}</p>
      <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{u.nombre}</h2>
      <p className="mt-1 text-[14px] text-slate-300">{suyos.length ? <>Suma <strong className="font-bold text-slate-50">{total} de {ALL_PERMISSION_KEYS.length}</strong> permisos con sus roles.</> : 'No tiene roles asignados.'}</p>
      {!suyos.length && <Nota tono="aviso" className="mt-2">Sin un rol no podrá usar ningún módulo. Activa al menos uno abajo.</Nota>}

      <p className="mb-2 mt-7 px-1 text-[14px] font-bold text-slate-200">Roles</p>
      <div className="overflow-hidden rounded-2xl bg-[#252526]">
        {roles.map((r) => {
          const on = !!u.roles?.includes(idDe(r));
          return (
            <label key={idDe(r)} className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-[#2e2e2e]">
              <ShieldCheck className={cn('h-5 w-5 shrink-0', on ? 'text-cyan-400' : 'text-slate-500')} />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[14px] font-semibold text-slate-100">{r.nombre}</span>
                <span className="mt-0.5 block text-[12.5px] text-slate-400">{validos(r.permisos).length} permisos{r.descripcion ? ` · ${r.descripcion}` : ''}</span>
              </span>
              {on && <Check className="h-4 w-4 text-cyan-400" />}
              <Switch checked={on} onCheckedChange={() => h.toggleRolAUsuario(u.authUid, idDe(r), u.roles || [])} aria-label={`Rol ${r.nombre}`} className={SW} />
            </label>
          );
        })}
      </div>
      <Nota tono="info" className="mt-3">Cada cambio se guarda en cuanto lo tocas.</Nota>
    </div>
  );
}
