'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, ArrowDown01, ArrowDownAZ, ArrowUp01, ArrowUpZA, Check, KeyRound, Loader2, Pencil, Plus, Search, ShieldCheck, ShieldOff, Trash2, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO, Ilustracion } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { Cifra, Efecto, Molde } from '@/app/dashboard/gestion-tragamonedas/_components/escritorio/piezas-traga';
import { ALL_PERMISSION_KEYS, PERMISSIONS_GROUPS } from '@/lib/config/permisos';
import type { useRoles, RolConDocId } from '@/app/dashboard/mantenimiento/roles/_hooks/use-roles';
import { ModalRolEscritorio } from './modal-rol-escritorio';

export type HR = ReturnType<typeof useRoles>;
const ORDENES = [
  { id: 'id-asc', label: 'Antiguos', icon: ArrowUp01 }, { id: 'id-desc', label: 'Recientes', icon: ArrowDown01 },
  { id: 'name-asc', label: 'A-Z', icon: ArrowDownAZ }, { id: 'name-desc', label: 'Z-A', icon: ArrowUpZA },
] as const;
const BOTON = 'grid h-9 w-9 shrink-0 place-items-center rounded-full';
const TOTAL = ALL_PERMISSION_KEYS.length;
const cuantos = (r: RolConDocId) => (r.permisos || []).filter((k) => ALL_PERMISSION_KEYS.includes(k)).length;

/** Roles de escritorio a dos tonos: a la izquierda la lista; a la derecha el rol elegido con sus permisos por grupo. */
export function RolesEscritorio({ h }: { h: HR }) {
  const [elegidoId, setElegidoId] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const lista = h.rolesFiltrados;
  const elegido = lista.find((r) => r.docId === elegidoId) ?? lista[0] ?? null;
  const borrar = h.rolToDelete;
  const sinPermisos = lista.filter((r) => !cuantos(r)).length;
  const ordenIdx = Math.max(0, ORDENES.findIndex((o) => o.id === h.sortOrder));
  const Orden = ORDENES[ordenIdx];

  return (
    <div className="flex flex-col gap-5 font-body">
      <EncabezadoAcento titulo="Roles" icono={ShieldCheck} descripcion="Perfiles de acceso de la sucursal; los permisos de cada uno se ajustan en Permisos."
        accesos={<button type="button" onClick={() => { h.setEditingRol(null); h.setIsModalOpen(true); }} style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><Plus className="h-4 w-4" />Nuevo rol</button>} />

      <div className="grid grid-cols-1 overflow-hidden rounded-[26px] bg-[#1e1e1e] lg:h-[calc(100dvh-12.5rem)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col gap-3 bg-[#252526] p-5">
          <div className="flex items-center gap-1.5">
            <div className="min-w-0 flex-1 px-1">
              <p className="text-[13px] text-slate-400">Roles de la sucursal</p>
              <p className="text-[32px] font-extrabold leading-[1.05] tabular-nums tracking-[-0.03em] text-slate-50">{lista.length}</p>
            </div>
            <button type="button" onClick={() => h.setSortOrder(ORDENES[(ordenIdx + 1) % ORDENES.length].id)} title={`Orden: ${Orden.label} (clic para cambiar)`}
              aria-label={`Cambiar orden, actual: ${Orden.label}`} className={cn(BOTON, 'bg-[#1e1e1e] hover:bg-[#313131]')}><Orden.icon className="h-4 w-4 text-sky-400" /></button>
            <button type="button" onClick={() => { if (buscando) h.setSearchTerm(''); setBuscando(!buscando); }} aria-pressed={buscando} aria-label="Buscar rol" title="Buscar rol"
              style={buscando ? BLANCO : undefined} className={cn(BOTON, buscando ? 'bg-sky-600' : 'bg-[#1e1e1e] text-slate-300 hover:bg-[#313131]')}><Search className="h-4 w-4" /></button>
          </div>
          <p className={cn('-mt-2 px-1 text-[12.5px]', sinPermisos ? 'text-amber-400' : 'text-slate-400')}>{sinPermisos ? `${sinPermisos} sin permisos asignados` : 'Todos tienen permisos asignados'}</p>

          {buscando && (
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input autoFocus value={h.searchTerm} onChange={(e) => h.setSearchTerm(e.target.value)} placeholder="Nombre o descripción" aria-label="Buscar rol"
                onKeyDown={(e) => { if (e.key === 'Escape') { h.setSearchTerm(''); setBuscando(false); } }}
                className="h-11 w-full rounded-full border border-[#2e2e2e] bg-[#1e1e1e] pl-10 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" />
            </label>
          )}

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 custom-scrollbar">
            {h.cargando ? <div className="grid h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-sky-400" /></div>
              : !lista.length ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <ShieldCheck className="h-9 w-9 text-slate-600" strokeWidth={1.6} />
                  <p className="text-[15px] font-semibold text-slate-200">{h.searchTerm ? 'Ningún rol coincide' : 'Aún no hay roles'}</p>
                  <p className="max-w-[260px] text-[13px] text-slate-400">{h.searchTerm ? `No hay roles con «${h.searchTerm}».` : 'Crea el primero con Nuevo rol.'}</p>
                </div>
              ) : lista.map((r) => {
                const n = cuantos(r);
                return (
                  <button key={r.docId} type="button" onClick={() => setElegidoId(r.docId)}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', elegido?.docId === r.docId ? 'bg-[#1e1e1e]' : 'hover:bg-[#2e2e2e]')}>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold text-slate-50">{r.nombre}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-400">#{r.idRol}{r.descripcion && ` · ${r.descripcion}`}</span>
                    </span>
                    <span className={cn('shrink-0 text-[12.5px] font-semibold tabular-nums', n ? 'text-emerald-400' : 'text-amber-400')}>{n ? `${n} permisos` : 'Sin permisos'}</span>
                  </button>
                );
              })}
          </div>
        </section>

        <section className="min-h-0 p-6 lg:overflow-y-auto custom-scrollbar">
          {elegido ? <Detalle r={elegido} onEditar={() => h.setEditingRol(elegido)} onEliminar={() => h.setRolToDelete(elegido)} />
            : <div className="flex h-full min-h-[360px]"><Ilustracion icono={<ShieldCheck className="h-9 w-9" />} tono="sky" titulo="Elige un rol" texto="Selecciona uno de la lista o crea uno nuevo con el botón de arriba." /></div>}
        </section>
      </div>

      <ModalRolEscritorio h={h} />

      <Molde open={!!borrar} onCerrar={() => h.setRolToDelete(null)} ocupado={h.loading} onConfirmar={h.handleDelete} tono="rose"
        titulo="Eliminar" descripcion={borrar ? `${cuantos(borrar)} permisos` : ''} icono={<Trash2 className="h-[22px] w-[22px] text-rose-400" />}
        confirmar="Sí, eliminar" iconoConfirmar={<Trash2 className="h-4 w-4 shrink-0" />}
        izquierda={borrar && <Cifra etiqueta="Se eliminará" valor={`#${borrar.idRol}`} color="text-rose-400" pie={<span className="block truncate font-semibold text-slate-300">{borrar.nombre}</span>} />}
        derecha={<>
          <p className="flex items-start gap-2 pr-8 text-[13px] font-medium text-slate-400"><AlertTriangle className="mt-[1px] h-4 w-4 shrink-0 text-amber-400" /><span>Al eliminar <strong className="font-semibold text-slate-100">{borrar?.nombre}</strong>:</span></p>
          <ul>
            <Efecto I={ShieldOff} color="text-rose-400" t="Sus permisos se pierden" d="El rol y su lista de permisos salen de la sucursal." />
            <Efecto I={UserX} color="text-amber-400" t="Revisa a los usuarios con este rol" d="Asígnales otro rol en Usuarios para que no pierdan el acceso." />
          </ul>
          <Nota tono="final" className="text-[12.5px]">No se puede deshacer.</Nota>
        </>} />
    </div>
  );
}

function Detalle({ r, onEditar, onEliminar }: { r: RolConDocId; onEditar: () => void; onEliminar: () => void }) {
  const tiene = new Set(r.permisos || []);
  const n = cuantos(r);
  const grupos = PERMISSIONS_GROUPS.map((g) => ({ ...g, si: g.permissions.filter((p) => tiene.has(p.key)) })).filter((g) => g.si.length);
  return (
    <div className="mx-auto flex max-w-[640px] flex-col">
      <div className="flex items-center gap-4">
        <ShieldCheck className="h-11 w-11 shrink-0 text-sky-400" strokeWidth={1.6} />
        <div className="min-w-0">
          <p className="text-[13.5px] text-slate-400">Rol #{r.idRol}</p>
          <h2 className="truncate text-[26px] font-bold leading-tight text-slate-50">{r.nombre}</h2>
          <p className="mt-0.5 text-[14px] text-slate-400">{r.descripcion || 'Sin descripción'}</p>
        </div>
      </div>

      <div className="mt-7">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-semibold text-slate-400">Permisos</p>
          <p className={cn('text-[13px] font-semibold tabular-nums', n ? 'text-emerald-400' : 'text-amber-400')}>{n} de {TOTAL}</p>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#252526]"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(n / TOTAL) * 100}%` }} /></div>
        {grupos.length ? grupos.map((g) => (
          <div key={g.groupName} className="mt-5">
            <p className="mb-1 text-[13px] text-slate-400">{g.groupName} · {g.si.length} de {g.permissions.length}</p>
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              {g.si.map((p) => (
                <p key={p.key} title={p.description} className="flex items-start gap-2 py-1 text-[14px] text-slate-100"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{p.label}</p>
              ))}
            </div>
          </div>
        )) : <Nota tono="aviso" className="mt-4 text-[13.5px]">Este rol todavía no tiene permisos: quien lo tenga no podrá entrar a ningún módulo.</Nota>}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/dashboard/configuraciones/permisos" style={BLANCO} className="inline-flex h-10 items-center gap-2 rounded-full bg-sky-600 px-5 text-[13.5px] font-semibold hover:bg-sky-500"><KeyRound className="h-4 w-4" />Ajustar permisos</Link>
        <button type="button" onClick={onEditar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-slate-200 hover:bg-[#313131]"><Pencil className="h-4 w-4 text-sky-400" />Editar nombre</button>
        <button type="button" onClick={onEliminar} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#252526] px-5 text-[13.5px] font-semibold text-rose-300 hover:bg-[#313131]"><Trash2 className="h-4 w-4" />Eliminar</button>
      </div>
    </div>
  );
}
