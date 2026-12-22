'use client'

import { Dispatch, FormEvent, SetStateAction } from "react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Check, Loader2, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import { Campo } from "../../sucursales/_components/campos-sucursal"
import type { RolMaestro, SucursalMaestro, UsuarioConDocId } from "../_hooks/use-usuarios-maestro"

interface ModalUsuarioMaestroProps {
  isOpen: boolean
  onClose: () => void
  editingUser: UsuarioConDocId | null
  selectedSucursalId: string
  sucursales: SucursalMaestro[]
  roles: RolMaestro[]
  isLoadingRoles: boolean
  loading: boolean
  onSubmit: (e: FormEvent) => void
  form: {
    nombre: string
    setNombre: (v: string) => void
    email: string
    setEmail: (v: string) => void
    password: string
    setPassword: (v: string) => void
    rol: string
    setRol: (v: string) => void
    accesoGlobal: boolean
    setAccesoGlobal: (v: boolean) => void
    sucursalesPermitidas: string[]
    setSucursalesPermitidas: Dispatch<SetStateAction<string[]>>
  }
}

/**
 * Nuevo / editar usuario en escritorio, igual que el modal de sucursal «Dos columnas»: a la izquierda quién es
 * (nombre, correo y contraseña); a la derecha qué puede hacer (rol) y a qué sucursales puede entrar.
 */
export function ModalUsuarioMaestro({ isOpen, onClose, editingUser, selectedSucursalId, sucursales, roles, isLoadingRoles, loading, onSubmit, form }: ModalUsuarioMaestroProps) {
  const base = sucursales.find((s) => s.id === selectedSucursalId)
  const entra = form.accesoGlobal ? new Set([selectedSucursalId, ...form.sucursalesPermitidas]).size : 1
  const listo = form.nombre.trim() && form.email.trim() && form.rol && (editingUser || form.password.length >= 6)
  const marcar = (id: string) => form.setSucursalesPermitidas((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && !loading && onClose()}>
      <DialogContent className="sm:max-w-[860px] p-0 sm:p-0 gap-0 outline-none focus:outline-none focus-visible:outline-none overflow-hidden bg-[#1e1e1e] border-[#2e2e2e] rounded-3xl text-slate-100 font-body">
        <form onSubmit={onSubmit} className="grid grid-cols-[320px_minmax(0,1fr)] h-[580px]">
          <aside className="flex flex-col border-r border-[#2e2e2e] bg-[#252526] p-6">
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 shrink-0 rounded-full bg-sky-500/10 border border-sky-500/20 grid place-items-center text-sky-400"><UserCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <DialogTitle className="text-[18px] leading-tight font-bold text-slate-50 truncate">{editingUser ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
                <DialogDescription className="mt-0.5 text-[12.5px] leading-snug text-slate-400 truncate">{base ? `Sucursal base: ${base.nombre}` : 'Cuenta de acceso al sistema'}</DialogDescription>
              </div>
            </div>
            <div className="mt-6 space-y-3.5">
              <Campo etiqueta="Nombre completo" valor={form.nombre} onCambiar={form.setNombre} ejemplo="Ej: Samuel López" autoFocus requerido />
              <Campo etiqueta="Correo" tipo="email" valor={form.email} onCambiar={form.setEmail} ejemplo="correo@sucursal.com" requerido deshabilitado={!!editingUser}
                ayuda={editingUser ? 'El correo no se puede cambiar.' : undefined} />
              <Campo etiqueta={editingUser ? 'Nueva contraseña' : 'Contraseña'} tipo="password" valor={form.password} onCambiar={form.setPassword} autoComplete="new-password"
                ejemplo={editingUser ? 'Déjala vacía para no cambiarla' : 'Mínimo 6 caracteres'} requerido={!editingUser}
                ayuda={!editingUser && form.password && form.password.length < 6 ? `Faltan ${6 - form.password.length} caracteres.` : undefined} />
            </div>
          </aside>

          <section className="flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 pt-6 pb-4 pr-14">
              <h3 className="text-[16px] font-bold text-slate-100">Rol</h3>
              <div role="radiogroup" aria-label="Rol" className="mt-2 flex flex-wrap gap-2">
                {isLoadingRoles ? <p className="text-[13px] text-slate-400 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Cargando roles…</p>
                  : roles.length === 0 ? <p className="text-[13px] text-slate-400">Esta sucursal no tiene roles creados.</p>
                  : roles.map((r) => {
                    const id = (r as RolMaestro & { id: string }).id
                    const si = form.rol === id
                    return (
                      <button key={id} type="button" role="radio" aria-checked={si} onClick={() => form.setRol(id)} title={r.descripcion}
                        className={cn('flex items-center gap-2.5 rounded-full h-10 pl-3 pr-4 text-left border transition-colors', si ? 'bg-sky-600 border-sky-600 text-white' : 'bg-[#252526] border-[#2e2e2e] hover:bg-[#313131] text-slate-200')}>
                        <span className={cn('h-4 w-4 shrink-0 rounded-full grid place-items-center', si ? 'bg-white' : 'border-2 border-[#48484a]')}>{si && <span className="h-2 w-2 rounded-full bg-sky-600" />}</span>
                        <span className="text-[13.5px] font-semibold whitespace-nowrap">{r.nombre}</span>
                      </button>
                    )
                  })}
              </div>

              <label htmlFor="acceso-global" className="mt-6 flex items-center gap-3 border-t border-[#2e2e2e] pt-5 cursor-pointer">
                <span className="flex-1">
                  <span className="block text-[16px] font-bold text-slate-100">Entrar a otras sucursales</span>
                  <span className="block text-[12.5px] text-slate-400">Podrá cambiar de sucursal sin volver a iniciar sesión.</span>
                </span>
                <Switch id="acceso-global" checked={form.accesoGlobal} className="data-[state=checked]:bg-sky-600 data-[state=unchecked]:bg-[#3c3c3c]"
                  onCheckedChange={(v) => { form.setAccesoGlobal(v); if (v && form.sucursalesPermitidas.length === 0) form.setSucursalesPermitidas(sucursales.map((s) => s.id)) }} />
              </label>

              {form.accesoGlobal && (
                <div className="mt-3">
                  <div className="flex justify-end gap-1 text-[12.5px] font-semibold">
                    <button type="button" onClick={() => form.setSucursalesPermitidas(sucursales.map((s) => s.id))} className="h-7 px-2.5 rounded-full text-sky-400 hover:bg-[#252526]">Todas</button>
                    <button type="button" onClick={() => form.setSucursalesPermitidas(selectedSucursalId ? [selectedSucursalId] : [])} className="h-7 px-2.5 rounded-full text-sky-400 hover:bg-[#252526]">Solo la base</button>
                  </div>
                  <ul className="divide-y divide-[#2e2e2e]">
                    {sucursales.map((s) => {
                      const esBase = s.id === selectedSucursalId
                      const si = esBase || form.sucursalesPermitidas.includes(s.id)
                      return (
                        <li key={s.id}>
                          <button type="button" role="checkbox" aria-checked={si} disabled={esBase} onClick={() => marcar(s.id)}
                            className="w-full flex items-center gap-3 px-1 py-2.5 text-left disabled:cursor-default">
                            <span className={cn('h-5 w-5 shrink-0 rounded-md grid place-items-center', si ? 'bg-sky-600 text-white' : 'border-2 border-[#48484a]')}>{si && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                            <span className={cn('flex-1 text-[14px]', si ? 'text-slate-100' : 'text-slate-400')}>{s.nombre}</span>
                            {esBase && <span className="text-[12px] font-semibold text-sky-400">Base</span>}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>

            <footer className="flex items-center gap-3 border-t border-[#2e2e2e] px-6 py-4">
              <p className="text-[13px] text-slate-400 whitespace-nowrap">Entra a <span className="font-semibold tabular-nums text-slate-200">{entra === 1 ? '1 sucursal' : `${entra} sucursales`}</span></p>
              <button type="button" onClick={onClose} disabled={loading} className="ml-auto h-9 px-4 rounded-full text-[13px] font-semibold text-slate-300 hover:bg-[#252526] disabled:opacity-50">Cancelar</button>
              <button type="submit" disabled={!listo || loading} className="h-9 px-5 whitespace-nowrap rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] disabled:opacity-50 text-white text-[13px] font-semibold">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}{editingUser ? 'Guardar cambios' : 'Crear usuario'}
              </button>
            </footer>
          </section>
        </form>
      </DialogContent>
    </Dialog>
  )
}
