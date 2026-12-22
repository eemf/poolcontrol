'use client';

import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, Loader2, ShieldAlert, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Nota } from '@/components/ui/nota';
import { useFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cambiarPasswordUsuario } from '@/lib/firebase/servicios/usuarios-auth';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BLANCO, Secundario } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';
import { CAMPO, ETIQUETA } from '@/app/dashboard/mantenimiento/productos/_components/escritorio/modal-producto-escritorio';
import type { UsuarioConDocId } from '@/app/dashboard/configuraciones/usuarios/_hooks/use-usuarios-sucursal';

/** Modal dividido para cambiar la contraseña de un usuario, con las reglas a la vista mientras se escribe. */
export function ModalPasswordEscritorio({ usuario, abierto, onCerrar }: { usuario: UsuarioConDocId | null; abierto: boolean; onCerrar: () => void }) {
  const { auth } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [nueva, setNueva] = useState('');
  const [otra, setOtra] = useState('');
  const [ver, setVer] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (abierto) { setNueva(''); setOtra(''); setVer(false); setError(null); } }, [abierto]);

  const largo = nueva.length >= 6;
  const iguales = !!nueva && nueva === otra;
  const cerrar = () => { if (!ocupado) onCerrar(); };
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario || !largo || !iguales) return;
    setOcupado(true); setError(null);
    try {
      const r = await cambiarPasswordUsuario({ authUid: usuario.authUid, email: usuario.email, nuevaPassword: nueva, currentUser: user, auth });
      if (r.ok) { toast({ title: 'Contraseña actualizada', description: `${usuario.nombre} ya puede entrar con la nueva contraseña.` }); onCerrar(); }
      else setError(r.code === 'ADMIN_CREDENTIALS_NEEDED' ? 'El servidor no tiene configuradas las credenciales para cambiar contraseñas de otros usuarios.' : r.message);
    } finally { setOcupado(false); }
  };
  const Regla = ({ ok, t }: { ok: boolean; t: string }) => (
    <p className={cn('flex items-center gap-2 text-[13px]', ok ? 'text-emerald-400' : 'text-slate-400')}>{ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4 text-slate-500" />}{t}</p>
  );

  return (
    <Dialog open={abierto && !!usuario} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} onPointerDownOutside={(e) => ocupado && e.preventDefault()}
        className="max-w-[720px] gap-0 overflow-hidden rounded-[26px] border-[#2e2e2e] bg-[#1e1e1e] p-0 text-slate-100 sm:p-0">
        <div className="grid grid-cols-[250px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5 bg-[#252526] p-6">
            <div>
              <DialogTitle className="flex items-center gap-2 text-[22px] font-bold text-slate-50"><KeyRound className="h-[22px] w-[22px] text-amber-400" />Contraseña</DialogTitle>
              <DialogDescription className="mt-0.5 truncate text-[13px] text-slate-400">{usuario?.nombre}</DialogDescription>
            </div>
            <div className="my-auto space-y-2">
              <p className="text-[13px] font-semibold text-slate-300">La nueva contraseña debe:</p>
              <Regla ok={largo} t="Tener 6 caracteres o más" />
              <Regla ok={iguales} t="Coincidir en los dos campos" />
              <Nota tono="info" className="pt-2 text-[12.5px]">Avísale a {usuario?.nombre?.split(' ')[0] || 'la persona'} la nueva contraseña; la anterior deja de funcionar.</Nota>
            </div>
          </aside>
          <form onSubmit={guardar} className="flex flex-col gap-4 p-6">
            <p className="truncate pr-8 text-[13px] text-slate-400">{usuario?.email}</p>
            {([['Nueva contraseña', nueva, setNueva], ['Repite la contraseña', otra, setOtra]] as const).map(([t, v, set], i) => (
              <label key={t} className="block"><span className={ETIQUETA}>{t}</span>
                <span className="relative block">
                  <input type={ver ? 'text' : 'password'} value={v} onChange={(e) => set(e.target.value)} autoComplete="new-password" autoFocus={i === 0} disabled={ocupado} className={cn(CAMPO, 'pr-12')} />
                  {i === 0 && <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-[#313131]">{ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>}
                </span>
              </label>
            ))}
            {error && <p className="flex items-start gap-2 text-[13px] text-rose-300"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
            <div className="mt-auto flex justify-end gap-2 pt-2">
              <Secundario onClick={cerrar} disabled={ocupado} className="bg-[#252526] px-6">Cancelar</Secundario>
              <button type="submit" disabled={ocupado || !largo || !iguales} style={BLANCO} className="inline-flex h-11 items-center gap-2 rounded-full bg-sky-600 px-6 text-[14px] font-bold hover:bg-sky-500 disabled:opacity-50">
                {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}Cambiar contraseña
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
