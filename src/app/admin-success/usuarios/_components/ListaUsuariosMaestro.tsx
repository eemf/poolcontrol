'use client'

import { useState } from "react"
import { ArrowLeftRight, Building2, Check, KeyRound, Loader2, Mail, Pencil, Search, Trash2, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SucursalMaestro, UsuarioConDocId } from "../_hooks/use-usuarios-maestro"

type Filtro = 'todos' | 'global' | 'base'

interface ListaUsuariosMaestroProps {
  usuarios: UsuarioConDocId[]
  sucursales: SucursalMaestro[]
  selectedSucursalId: string
  selectedSucursalNombre: string
  onSucursalChange: (val: string) => void
  isLoadingSucursales: boolean
  isLoading: boolean
  searchTerm: string
  onSearchChange: (val: string) => void
  filtroAcceso: Filtro
  onFiltroAccesoChange: (val: Filtro) => void
  conteos: { todos: number; global: number; base: number }
  onEditar: (usuario: UsuarioConDocId) => void
  onEliminar: (usuario: UsuarioConDocId) => void
  onCambiarPassword: (usuario: UsuarioConDocId) => void
}

const iniciales = (n: string) => (n || 'U').split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()

/**
 * Usuarios del panel maestro en escritorio, con la misma idea de la ficha de Sucursales: arriba se elige la
 * sucursal y el filtro de acceso; abajo la lista corta de usuarios a la izquierda y la ficha del elegido a la
 * derecha, con su rol, sus sucursales autorizadas y sus acciones.
 */
export function ListaUsuariosMaestro(p: ListaUsuariosMaestroProps) {
  const { usuarios, sucursales, selectedSucursalId, onSucursalChange, isLoading, searchTerm, onSearchChange, filtroAcceso, onFiltroAccesoChange, conteos } = p
  const [id, setId] = useState<string | null>(null)
  const u = usuarios.find((x) => x.docId === id) ?? usuarios[0]
  const filtros: [Filtro, string, number][] = [['todos', 'Todos', conteos.todos], ['global', 'Multi-sucursal', conteos.global], ['base', 'Solo base', conteos.base]]

  return (
    <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] overflow-hidden font-body">
      {/* Sucursal */}
      <nav aria-label="Sucursal" className="flex flex-wrap items-center gap-1.5 px-6 pt-5">
        {sucursales.map((s) => (
          <button key={s.id} type="button" onClick={() => onSucursalChange(s.id)} aria-current={s.id === selectedSucursalId}
            className={cn('h-9 px-4 rounded-full inline-flex items-center gap-2 text-[13.5px] transition-colors',
              s.id === selectedSucursalId ? 'bg-sky-600 text-white font-semibold' : 'bg-[#252526] border border-[#2e2e2e] text-slate-300 hover:bg-[#313131]')}>
            <Building2 className="h-4 w-4" />{s.nombre}
          </button>
        ))}
        {p.isLoadingSucursales && <Loader2 className="h-4 w-4 animate-spin text-sky-400" />}
      </nav>

      {/* Filtro y búsqueda */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div role="tablist" className="flex items-center gap-5">
          {filtros.map(([f, texto, n]) => (
            <button key={f} role="tab" type="button" aria-selected={filtroAcceso === f} onClick={() => onFiltroAccesoChange(f)}
              className={cn('relative h-9 text-[14px] transition-colors', filtroAcceso === f ? 'font-semibold text-slate-100' : 'text-slate-400 hover:text-slate-200')}>
              {texto} <span className="tabular-nums text-slate-400">{n}</span>
              {filtroAcceso === f && <span className="absolute -bottom-[1px] inset-x-0 h-[2px] rounded-full bg-[#0078D4]" />}
            </button>
          ))}
        </div>
        <label className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input value={searchTerm} onChange={(e) => onSearchChange(e.target.value)} placeholder="Buscar por nombre, correo o rol" aria-label="Buscar usuario"
            className="w-full h-9 rounded-full bg-[#252526] border border-[#2e2e2e] pl-10 pr-4 text-[13.5px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/30" />
        </label>
      </header>

      {isLoading ? (
        <div className="flex items-center justify-center gap-3 h-48 border-t border-[#2e2e2e] text-[13px] text-slate-400"><Loader2 className="h-5 w-5 animate-spin text-sky-400" />Cargando usuarios…</div>
      ) : !selectedSucursalId ? (
        <Vacio titulo="Elige una sucursal" texto="Toca una sucursal de arriba para ver a su personal." />
      ) : !u ? (
        <Vacio titulo={searchTerm || filtroAcceso !== 'todos' ? 'Ningún usuario coincide' : 'Esta sucursal no tiene usuarios'}
          texto={searchTerm || filtroAcceso !== 'todos' ? 'Cambia el filtro o la búsqueda.' : 'Usa «Nuevo usuario» para agregar al primero.'} />
      ) : (
        <div className="grid grid-cols-[300px_minmax(0,1fr)] min-h-[440px] border-t border-[#2e2e2e]">
          <nav aria-label="Usuarios" className="border-r border-[#2e2e2e] py-3">
            {usuarios.map((x) => {
              const activo = x.docId === u.docId
              return (
                <button key={x.docId} type="button" onClick={() => setId(x.docId)} aria-current={activo}
                  className={cn('relative w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors', activo ? 'bg-[#252526]' : 'hover:bg-[#252526]')}>
                  {activo && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0078D4]" />}
                  <span className="h-9 w-9 shrink-0 rounded-full bg-sky-500/10 text-sky-400 grid place-items-center text-[12px] font-bold">{iniciales(x.nombre)}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[14px] truncate', activo ? 'font-semibold text-slate-100' : 'text-slate-300')}>{x.nombre}</span>
                    <span className="block text-[12px] text-slate-400 truncate">{x.rol}{x.accesoGlobal ? ', multi-sucursal' : ''}</span>
                  </span>
                </button>
              )
            })}
          </nav>
          <Ficha u={u} {...p} />
        </div>
      )}
    </section>
  )
}

function Ficha({ u, sucursales, selectedSucursalNombre, onEditar, onEliminar, onCambiarPassword }: { u: UsuarioConDocId } & ListaUsuariosMaestroProps) {
  const permitidas = u.sucursalesPermitidas
  const todas = !permitidas || permitidas.length === 0 || permitidas.length >= sucursales.length
  const lista = !u.accesoGlobal ? [u.sucursalId] : todas ? sucursales.map((s) => s.id) : permitidas!
  const nombre = (sid: string) => sucursales.find((s) => s.id === sid)?.nombre || (sid === u.sucursalId ? selectedSucursalNombre : `Sucursal ${sid}`)

  return (
    <section className="p-8">
      <header className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <span className="h-14 w-14 shrink-0 rounded-full bg-sky-500/10 text-sky-400 grid place-items-center text-[18px] font-bold">{iniciales(u.nombre)}</span>
          <div className="min-w-0">
            <h2 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-slate-50 truncate">{u.nombre}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-[14px] text-slate-400 truncate"><Mail className="h-4 w-4 shrink-0" />{u.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => onEliminar(u)} title="Eliminar usuario" aria-label={`Eliminar ${u.nombre}`} className="h-9 w-9 rounded-full grid place-items-center text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"><Trash2 className="h-4 w-4" /></button>
          <button type="button" onClick={() => onCambiarPassword(u)} className="h-9 px-3.5 rounded-full inline-flex items-center gap-2 bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-slate-200"><KeyRound className="h-4 w-4" />Contraseña</button>
          <button type="button" onClick={() => onEditar(u)} className="h-9 px-4 rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] text-white text-[13px] font-semibold"><Pencil className="h-4 w-4" />Editar</button>
        </div>
      </header>

      <dl className="mt-7 grid grid-cols-3 gap-6 border-y border-[#2e2e2e] py-5">
        <div><dt className="text-[12.5px] text-slate-400">Rol</dt><dd className="mt-1 text-[17px] font-semibold text-slate-100 capitalize">{u.rol || 'Sin rol'}</dd></div>
        <div><dt className="text-[12.5px] text-slate-400">Acceso</dt><dd className={cn('mt-1 text-[17px] font-semibold flex items-center gap-1.5', u.accesoGlobal ? 'text-emerald-400' : 'text-slate-100')}>{u.accesoGlobal && <ArrowLeftRight className="h-4 w-4" />}{u.accesoGlobal ? 'Multi-sucursal' : 'Solo su sucursal'}</dd></div>
        <div><dt className="text-[12.5px] text-slate-400">Sucursal base</dt><dd className="mt-1 text-[17px] font-semibold text-slate-100 truncate">{nombre(u.sucursalId)}</dd></div>
      </dl>

      <h3 className="mt-6 text-[14px] font-semibold text-slate-200">Puede entrar a {lista.length === 1 ? '1 sucursal' : `${lista.length} sucursales`}</h3>
      <ul className="mt-2 max-w-md divide-y divide-[#2e2e2e]">
        {lista.map((sid) => (
          <li key={sid} className="flex items-center gap-2.5 py-2.5 text-[14px] text-slate-300">
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="flex-1 truncate">{nombre(sid)}</span>
            {sid === u.sucursalId && <span className="text-[12px] font-semibold text-sky-400">Base</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Vacio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="border-t border-[#2e2e2e] px-6 py-14 text-center">
      <UserCheck className="mx-auto h-8 w-8 text-slate-500" />
      <p className="mt-3 text-[15px] font-semibold text-slate-100">{titulo}</p>
      <p className="mt-1 text-[13px] text-slate-400">{texto}</p>
    </div>
  )
}
