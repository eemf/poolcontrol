'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldAlert, Trash2 } from '@/components/movil/iconos';
import { HojaMovil, Opciones, Seccion } from '@/components/movil/hoja';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser } from '@/firebase';
import { cambiarPasswordUsuario } from '@/lib/firebase/servicios/usuarios-auth';
import type { useUsuariosSucursal, UsuarioConDocId } from '../_hooks/use-usuarios-sucursal';

type H = ReturnType<typeof useUsuariosSucursal>;
const CAMPO = 'w-full h-12 rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 text-[16px] outline-none focus:ring-[#0B7C77] placeholder:text-[#8A97AB] disabled:text-[#8A97AB]';

/** Contraseña con botón para mostrarla u ocultarla. */
function CampoClave({ valor, onCambio, placeholder, ver, onVer }: { valor: string; onCambio: (v: string) => void; placeholder: string; ver: boolean; onVer?: () => void }) {
  return (
    <div className="relative">
      <input type={ver ? 'text' : 'password'} value={valor} onChange={(e) => onCambio(e.target.value)} placeholder={placeholder} autoComplete="new-password" className={`${CAMPO} pr-12`} />
      {onVer && (
        <button type="button" onClick={onVer} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full grid place-items-center text-[#5A6B85] active:bg-[#E3E8F0]">
          {ver ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      )}
    </div>
  );
}

/** Nuevo / editar usuario: nombre, correo, contraseña (solo al crear) y rol. Al editar, cambiar contraseña y quitar. */
export function FormularioUsuarioMovil({ h }: { h: H }) {
  const f = h.form;
  const editando = h.editingUser;
  const [ver, setVer] = useState(false);
  const roles = (h.roles || []) as unknown as { id: string; nombre: string }[];
  const cerrar = () => { setVer(false); h.setIsModalOpen(false); h.setEditingUser(null); };
  const listo = f.nombre.trim() && f.email.trim() && f.rol && (editando || f.password.length >= 6);

  return (
    <HojaMovil open={h.isModalOpen || !!editando} onOpenChange={(o) => !o && cerrar()} titulo={editando ? 'Editar usuario' : 'Nuevo usuario'}
      accion={{ texto: editando ? 'Guardar cambios' : 'Crear usuario', onClick: () => h.handleSubmit({ preventDefault() {} } as React.FormEvent), cargando: h.loading, deshabilitada: !listo }}>
      <input value={f.nombre} onChange={(e) => f.setNombre(e.target.value)} placeholder="Nombre (ej. Samuel López)" autoFocus={!editando}
        className="w-full text-[22px] font-bold bg-transparent border-b-2 border-[#E3E8F0] focus:border-[#0B7C77] outline-none py-1.5 placeholder:text-[#B7C1D1] placeholder:font-semibold" />

      <Seccion titulo="Correo" ayuda={editando ? 'El correo no se puede cambiar.' : 'Con este correo entrará a la app.'}>
        <input type="email" inputMode="email" autoCapitalize="none" value={f.email} onChange={(e) => f.setEmail(e.target.value)} disabled={!!editando}
          placeholder="correo@ejemplo.com" className={CAMPO} />
      </Seccion>

      {!editando && (
        <Seccion titulo="Contraseña" ayuda="Mínimo 6 caracteres.">
          <CampoClave valor={f.password} onCambio={f.setPassword} placeholder="Contraseña" ver={ver} onVer={() => setVer(!ver)} />
        </Seccion>
      )}

      <Seccion titulo="Rol">
        {roles.length ? <Opciones columnas={2} opciones={roles.map((r) => ({ valor: r.id, texto: r.nombre }))} valor={f.rol} onChange={f.setRol} />
          : <p className="text-[14px] text-[#8A97AB]">No hay roles. Créalos primero en Roles.</p>}
      </Seccion>

      {editando && (
        <div className="space-y-1">
          <button type="button" onClick={() => { h.setUsuarioParaPassword(editando); cerrar(); h.setModalPasswordOpen(true); }}
            className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#0B7C77] inline-flex items-center justify-center gap-1.5 active:bg-[#E6F4F3]"><KeyRound className="h-4 w-4" />Cambiar contraseña</button>
          <button type="button" onClick={() => { h.setUserToDelete(editando); cerrar(); }}
            className="w-full h-11 shrink-0 rounded-full text-[15px] font-semibold text-[#C0392B] inline-flex items-center justify-center gap-1.5 active:bg-[#FBEAEA]"><Trash2 className="h-4 w-4" />Quitar de la sucursal</button>
        </div>
      )}
    </HojaMovil>
  );
}

/** Cambiar la contraseña de un usuario (misma lógica que el diálogo de escritorio). */
export function HojaContrasenaMovil({ usuario, abierto, onOpenChange }: { usuario: Pick<UsuarioConDocId, 'authUid' | 'nombre' | 'email'> | null; abierto: boolean; onOpenChange: (o: boolean) => void }) {
  const { auth } = useFirebase();
  const { user: currentUser } = useUser();
  const { toast } = useToast();
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [ver, setVer] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cerrar = (o: boolean) => {
    if (cargando) return;
    if (!o) { setNueva(''); setRepetir(''); setVer(false); setError(null); }
    onOpenChange(o);
  };
  const guardar = async () => {
    if (!usuario) return;
    if (nueva.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.');
    if (nueva !== repetir) return setError('Las contraseñas no coinciden.');
    setError(null);
    setCargando(true);
    try {
      const r = await cambiarPasswordUsuario({ authUid: usuario.authUid, email: usuario.email, nuevaPassword: nueva, currentUser, auth });
      if (r.ok) {
        toast({ title: 'Contraseña actualizada', description: `Se cambió la contraseña de ${usuario.nombre}.` });
        setNueva(''); setRepetir(''); setVer(false);
        onOpenChange(false);
        return;
      }
      setError(r.code === 'ADMIN_CREDENTIALS_NEEDED' ? 'Para cambiarla directo faltan las credenciales de servicio en el servidor.' : r.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <HojaMovil open={abierto && !!usuario} onOpenChange={cerrar} titulo="Cambiar contraseña" sub={usuario ? `${usuario.nombre} · ${usuario.email}` : undefined}
      accion={{ texto: 'Guardar contraseña', onClick: guardar, cargando, deshabilitada: !nueva || !repetir }}>
      {error && (
        <p className="shrink-0 rounded-[14px] bg-[#FBEAEA] px-4 py-3 text-[14px] text-[#C0392B] flex items-start gap-2"><ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />{error}</p>
      )}
      <Seccion titulo="Nueva contraseña" ayuda="Mínimo 6 caracteres.">
        <CampoClave valor={nueva} onCambio={setNueva} placeholder="Nueva contraseña" ver={ver} onVer={() => setVer(!ver)} />
      </Seccion>
      <Seccion titulo="Repetir contraseña">
        <CampoClave valor={repetir} onCambio={setRepetir} placeholder="Repite la contraseña" ver={ver} />
      </Seccion>
    </HojaMovil>
  );
}
