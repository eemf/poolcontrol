'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getAuth, signOut } from 'firebase/auth';
import { collection, doc, orderBy, query } from 'firebase/firestore';
import { Check, KeyRound, LayoutDashboard, LogOut, Mic, Moon, Store, Sun, type LucideIcon } from '@/components/movil/iconos';
import { HojaMovil } from '@/components/movil/hoja';
import { useCollection, useDoc, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { SESION_ACTIVA_KEY } from '@/firebase/provider';
import { useSucursal } from '@/hooks/use-sucursal';
import { useTemaMovil } from '@/hooks/use-tema-movil';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/utils';
import type { Sucursal, UsuarioSucursal } from '@/lib/tipos';
import { HojaContrasenaMovil } from '@/app/dashboard/configuraciones/usuarios/_components/formulario-usuario-movil';
import { navItems } from './client-dashboard-nav';
import { BolaBillarIcon } from '@/components/comunes';
import { PaginaHoja } from '@/app/dashboard/ventas/_components/movil/comun';

type Item = (typeof navItems)[number];


// Lo que ya está en la barra inferior no se repite en Más.
const EN_BARRA = ['/dashboard/mesas', '/dashboard/ventas', '/dashboard/gestion-tragamonedas'];

/**
 * Menú «Más» del teléfono, con el aspecto del de Dist. La Fe 2.0: sin encabezado, títulos de sección pequeños en gris
 * y filas sueltas con icono Lucide gris y texto (sin flechas ni divisiones). Al pie, fija, la cuenta del usuario.
 * Mismos permisos y funciones por sucursal que el menú de escritorio.
 */
export function MenuMovil({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user, isAdmin, profile } = useUser();
  const { sucursalId } = useSucursal();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const [sucursales, setSucursales] = React.useState(false);
  const tema = useTemaMovil();
  const [clave, setClave] = React.useState(false);

  const { data: sucursal } = useDoc<Sucursal>(useMemoFirebase(() => (firestore && sucursalId ? doc(firestore, 'sucursales', sucursalId) : null), [firestore, sucursalId]));
  // Nombre: el del perfil general y, si no tiene, el de los usuarios de la sucursal.
  const { data: yo } = useDoc<UsuarioSucursal>(useMemoFirebase(() => (firestore && sucursalId && user && !profile?.nombre ? doc(firestore, 'sucursales', sucursalId, 'usuarios', user.uid) : null), [firestore, sucursalId, user, profile?.nombre]));
  const nombre = profile?.nombre || yo?.nombre || user?.displayName || (user?.email ? user.email.split('@')[0] : 'Usuario');
  const puedeSaltar = isAdmin || profile?.accesoGlobal === true;
  const { data: todas } = useCollection<Sucursal>(useMemoFirebase(
    () => (firestore && puedeSaltar && open ? query(collection(firestore, 'sucursales'), orderBy('idSucursal')) : null), [firestore, puedeSaltar, open]));
  const visibles = (todas || []).filter((s) => isAdmin || !profile?.sucursalesPermitidas?.length || profile.sucursalesPermitidas.includes(s.id));
  const features: Record<string, boolean> = sucursal?.features || {};

  React.useEffect(() => { if (!open) setSucursales(false); }, [open]);
  // Al abrir, la opción de la página actual queda en el medio de la lista.
  const lista = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => lista.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' }));
    return () => cancelAnimationFrame(id);
  }, [open]);

  const puede = (i: Item) => !(i.feature && features[i.feature] === false) &&
    (i.permission ? hasPermission(i.permission) : i.anyPermission ? hasAnyPermission(i.anyPermission) : true);
  const sueltos = navItems.filter((i) => i.href && !EN_BARRA.includes(i.href) && puede(i));
  const grupos = navItems.filter((i) => i.items && puede(i))
    .map((g) => [g.label, (g.items || []).filter((x) => x.href && puede(x))] as const).filter(([, l]) => l.length > 0);

  const cerrar = () => onOpenChange(false);
  const alMaestro = () => { localStorage.removeItem('selectedSucursalId'); cerrar(); router.push('/admin-success'); };
  const salir = async () => {
    try { sessionStorage.removeItem(SESION_ACTIVA_KEY); await signOut(getAuth()); } finally { cerrar(); router.push('/login'); }
  };
  const cambiar = (id: string) => { if (id === sucursalId) return setSucursales(false); localStorage.setItem('selectedSucursalId', id); window.location.reload(); };

  const iniciales = (nombre || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

  const Titulo = ({ children }: { children: React.ReactNode }) => <h3 className="pt-4 pb-1 text-[13px] font-medium text-[#5A6B85]">{children}</h3>;
  const Fila = ({ icono: I, texto, activa, peligro, onClick, href }: { icono: LucideIcon; texto: string; activa?: boolean; peligro?: boolean; onClick?: () => void; href?: string }) => {
    const clase = cn('w-full flex items-center gap-4 py-2.5 text-left text-[16px] active:opacity-60',
      activa ? 'text-[#0B7C77] font-semibold' : peligro ? 'text-[#C0392B]' : 'text-[#14284B]');
    const contenido = <><I className={cn('h-5 w-5 shrink-0', !activa && !peligro && 'text-[#5A6B85]')} strokeWidth={1.75} /><span className="flex-1 truncate">{texto}</span></>;
    return href
      ? <Link href={href} prefetch={false} onClick={cerrar} aria-current={activa ? 'page' : undefined} className={clase}>{contenido}</Link>
      : <button type="button" onClick={onClick} className={clase}>{contenido}</button>;
  };
  const fila = (i: Item) => (
    <Fila key={i.href} href={i.href} icono={i.icon as LucideIcon} texto={i.label}
      activa={pathname === i.href || (i.href !== '/dashboard' && pathname.startsWith(`${i.href}/`))} />
  );

  return (
    <>
    <HojaMovil open={open} onOpenChange={(o) => { if (sucursales) setSucursales(false); else onOpenChange(o); }} titulo="Más" altoFijo="78dvh"
      encabezado={
        <div className="flex items-center gap-3 pb-3 border-b border-[#EEF1F6]">
          <BolaBillarIcon className="h-10 w-10 shrink-0" />
          <div className="flex-1 min-w-0 leading-tight">
            <p className="text-[17px] font-bold truncate">Pool Control</p>
            <p className="text-[13px] font-semibold text-[#0B7C77] truncate">{sucursal?.nombre || 'Sin sucursal'}</p>
          </div>
          {/* Sucursal y modo claro/oscuro a la derecha del nombre de la aplicación. */}
          {puedeSaltar && visibles.length > 1 && (
            <button type="button" aria-label="Cambiar de sucursal" onClick={() => setSucursales(true)} className="h-9 w-9 shrink-0 rounded-full grid place-items-center bg-[#E1F3F2] text-[#0B7C77] active:bg-[#CDEBE8]"><Store className="h-4 w-4" /></button>
          )}
          <button type="button" role="switch" aria-checked={tema.oscuro} aria-label={tema.oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} onClick={() => tema.cambiar(!tema.oscuro)}
            className="h-9 w-9 shrink-0 rounded-full grid place-items-center bg-[#F1F4F8] text-[#14284B] active:bg-[#E3E8F0]">{tema.oscuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
        </div>
      }
      pie={
        // Cuenta fija al pie: iniciales, nombre y rol en una línea baja, con contraseña y cerrar sesión (o Panel Maestro).
        <div className="flex items-center gap-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <span className="h-8 w-8 shrink-0 rounded-full bg-[#EDF1F7] text-[#14284B] grid place-items-center text-[12px] font-bold">{iniciales}</span>
          <span className="flex-1 min-w-0 leading-tight">
            <span className="block text-[14px] font-bold truncate">{nombre}</span>
            <span className="block text-[12px] text-[#5A6B85] truncate">{[profile?.rol || yo?.rol, sucursal?.nombre].filter(Boolean).join(' · ')}</span>
          </span>
          {user && (
            <button type="button" aria-label="Cambiar contraseña" onClick={() => { cerrar(); setClave(true); }} className="h-9 w-9 shrink-0 rounded-full grid place-items-center bg-[#F1F4F8] text-[#14284B] active:bg-[#E3E8F0]"><KeyRound className="h-4 w-4" /></button>
          )}
          {/* Quien entró desde el Panel Maestro vuelve a él (allí se cierra la sesión); los demás cierran sesión aquí. */}
          {isAdmin && sucursalId ? (
            <button type="button" aria-label="Salir al Panel Maestro" onClick={alMaestro} className="h-9 w-9 shrink-0 rounded-full grid place-items-center bg-[#E6EEFA] text-[#1E3762] active:bg-[#D5E1F5]"><LayoutDashboard className="h-4 w-4" /></button>
          ) : (
            <button type="button" aria-label="Cerrar sesión" onClick={salir} className="h-9 w-9 shrink-0 rounded-full grid place-items-center bg-[#FBEAEA] text-[#C0392B] active:bg-[#FBE3E0]"><LogOut className="h-4 w-4" /></button>
          )}
        </div>
      }
      pagina={sucursales ? {
        alto: 'contenido', onAtras: () => setSucursales(false),
        contenido: (
          <PaginaHoja atras="Más" titulo="Sucursal" onAtras={() => setSucursales(false)}>
            <div>
              {visibles.map((s) => (
                <button key={s.id} type="button" onClick={() => cambiar(s.id)} className="w-full flex items-center gap-4 py-2.5 text-left text-[16px] active:opacity-60">
                  <Store className="h-5 w-5 shrink-0 text-[#5A6B85]" strokeWidth={1.75} />
                  <span className="flex-1">{s.nombre}</span>
                  {s.id === sucursalId && <Check className="h-5 w-5 text-[#0B7C77]" strokeWidth={2.4} />}
                </button>
              ))}
            </div>
          </PaginaHoja>
        ),
      } : undefined}
    >
      <div ref={lista} className="-mt-4">
        {sueltos.length > 0 && <><Titulo>General</Titulo>{sueltos.map(fila)}</>}
        {grupos.map(([titulo, l]) => <React.Fragment key={titulo}><Titulo>{titulo}</Titulo>{l.map(fila)}</React.Fragment>)}

        {sucursalId && sucursal?.features?.asistenteVoz !== false && <Titulo>Sesión</Titulo>}
        {sucursalId && sucursal?.features?.asistenteVoz !== false && (
          <Fila icono={Mic} texto="Asistente de voz" onClick={() => { cerrar(); window.dispatchEvent(new Event('abrir-asistente-voz')); }} />
        )}
      </div>
    </HojaMovil>
    {user && <HojaContrasenaMovil usuario={{ authUid: user.uid, email: user.email || '', nombre }} abierto={clave} onOpenChange={setClave} />}
    </>
  );
}
