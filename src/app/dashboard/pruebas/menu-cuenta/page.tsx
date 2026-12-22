'use client';

import { useState, type ReactNode } from 'react';
import { Check, CircleUserRound, LogOut, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase';
import { EncabezadoAcento } from '@/app/dashboard/_components/inicio/encabezado-acento';
import { BLANCO } from '@/app/dashboard/mesas/_components/escritorio/cobro-piezas';

type Tema = 'light' | 'dark' | 'system';
const TEMAS: { id: Tema; n: string; I: LucideIcon }[] = [
  { id: 'light', n: 'Claro', I: Sun }, { id: 'dark', n: 'Oscuro', I: Moon }, { id: 'system', n: 'Sistema', I: Monitor },
];
type P = { nombre: string; email: string; rol?: string; ini: string; tema: Tema; setTema: (t: Tema) => void };

const iniciales = (n: string) => { const p = n.trim().split(/\s+/); return (p.length > 1 && p[1] ? p[0][0] + p[1][0] : n.slice(0, 2)).toUpperCase(); };
const Avatar = ({ ini, grande }: { ini: string; grande?: boolean }) => (
  <span style={BLANCO} className={cn('grid shrink-0 place-items-center rounded-full bg-sky-600 font-bold', grande ? 'h-16 w-16 text-[20px]' : 'h-11 w-11 text-[14px]')}>{ini}</span>
);
const Rol = ({ rol }: { rol?: string }) => rol ? <span className="inline-flex h-6 items-center rounded-full bg-sky-500/10 px-2.5 text-[11.5px] font-semibold text-sky-300">{rol}</span> : null;
const Salir = ({ ancho }: { ancho?: boolean }) => (
  <button type="button" className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold text-rose-400 hover:bg-rose-500/10', ancho ? 'w-full' : 'px-4')}>
    <LogOut className="h-4 w-4" />Cerrar sesión
  </button>
);
const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('w-72 overflow-hidden rounded-[22px] bg-[#1e1e1e] text-slate-100 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] border border-[#2e2e2e]', className)}>{children}</div>
);

/** A · Píldora de apariencia: quién eres arriba, el tema en un selector de tres píldoras y salir abajo. */
function VarA(p: P) {
  return (
    <Panel className="p-2">
      <div className="flex items-center gap-3 p-3">
        <Avatar ini={p.ini} />
        <div className="min-w-0 leading-tight"><p className="truncate text-[14.5px] font-bold text-slate-50">{p.nombre}</p>{p.email !== p.nombre && <p className="truncate text-[12.5px] text-slate-400">{p.email}</p>}</div>
      </div>
      {p.rol && <div className="px-3 pb-2"><Rol rol={p.rol} /></div>}
      <div className="mx-1 border-t border-[#2e2e2e] px-2 pb-1 pt-3">
        <p className="mb-2 text-[12.5px] font-medium text-slate-400">Apariencia</p>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-[#252526] p-1">
          {TEMAS.map(({ id, n, I }) => (
            <button key={id} type="button" onClick={() => p.setTema(id)} style={p.tema === id ? BLANCO : undefined}
              className={cn('inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold', p.tema === id ? 'bg-sky-600' : 'text-slate-300 hover:bg-[#313131]')}>
              <I className="h-3.5 w-3.5" />{n}
            </button>
          ))}
        </div>
      </div>
      <div className="mx-1 mt-3 border-t border-[#2e2e2e] pt-2"><Salir ancho /></div>
    </Panel>
  );
}

/** B · Lista: el tema como filas con una marca en el elegido, igual que hoy pero con el estilo nuevo. */
function VarB(p: P) {
  return (
    <Panel className="p-2">
      <div className="flex items-center gap-3 p-3">
        <Avatar ini={p.ini} />
        <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-[14.5px] font-bold text-slate-50">{p.nombre}</p>{p.email !== p.nombre && <p className="truncate text-[12.5px] text-slate-400">{p.email}</p>}</div>
      </div>
      <div className="mx-1 border-t border-[#2e2e2e] pt-2">
        <p className="px-3 py-1.5 text-[12.5px] font-medium text-slate-400">Apariencia</p>
        {TEMAS.map(({ id, n, I }) => (
          <button key={id} type="button" onClick={() => p.setTema(id)} className="flex h-10 w-full items-center gap-3 rounded-full px-3 text-[13.5px] text-slate-200 hover:bg-[#313131]">
            <I className={cn('h-4 w-4', p.tema === id ? 'text-sky-400' : 'text-slate-400')} />
            <span className={cn('flex-1 text-left', p.tema === id && 'font-semibold text-slate-50')}>Modo {n.toLowerCase()}</span>
            {p.tema === id && <Check className="h-4 w-4 text-sky-400" />}
          </button>
        ))}
      </div>
      <div className="mx-1 mt-2 border-t border-[#2e2e2e] pt-2"><Salir ancho /></div>
    </Panel>
  );
}

/** C · Tarjeta de perfil: arriba en gris claro el avatar grande y el rol; abajo tres cuadros de tema y salir. */
function VarC(p: P) {
  return (
    <Panel>
      <div className="flex flex-col items-center gap-2 bg-[#252526] px-5 pb-5 pt-6 text-center">
        <Avatar ini={p.ini} grande />
        <div className="min-w-0 max-w-full leading-tight"><p className="truncate text-[15px] font-bold text-slate-50">{p.nombre !== p.email ? p.nombre : 'Sin nombre'}</p><p className="truncate text-[12.5px] text-slate-400">{p.email}</p></div>
        <Rol rol={p.rol} />
      </div>
      <div className="p-4">
        <p className="mb-2 text-[12.5px] font-medium text-slate-400">Apariencia</p>
        <div className="grid grid-cols-3 gap-2">
          {TEMAS.map(({ id, n, I }) => (
            <button key={id} type="button" onClick={() => p.setTema(id)}
              className={cn('flex h-16 flex-col items-center justify-center gap-1.5 rounded-2xl text-[12.5px] font-semibold', p.tema === id ? 'bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/50' : 'bg-[#252526] text-slate-300 hover:bg-[#313131]')}>
              <I className="h-5 w-5" />{n}
            </button>
          ))}
        </div>
        <div className="mt-3 border-t border-[#2e2e2e] pt-2"><Salir ancho /></div>
      </div>
    </Panel>
  );
}

/** Pruebas: el menú de la cuenta (avatar de la barra superior) en tres variantes, con los datos del usuario. */
export default function PruebaMenuCuenta() {
  const { user, profile } = useUser();
  const [tema, setTema] = useState<Tema>('dark');
  const nombre = profile?.nombre || user?.displayName || user?.email || 'Usuario';
  const p: P = { nombre, email: profile?.email || user?.email || '', rol: profile?.rol, ini: iniciales(nombre), tema, setTema };
  const Caja = ({ t, n, children }: { t: string; n: string; children: ReactNode }) => (
    <section className="rounded-[22px] bg-[#1e1e1e] p-5"><p className="text-[15px] font-bold text-slate-100">{t}</p><p className="mb-4 text-[13px] text-slate-400">{n}</p><div className="flex justify-center rounded-2xl bg-[#121212] p-6">{children}</div></section>
  );
  return (
    <div className="flex flex-col gap-6 font-body">
      <EncabezadoAcento titulo="Menú de cuenta" icono={CircleUserRound} descripcion="Lo que se abre al tocar tus iniciales arriba a la derecha. Aquí el tema no se aplica: solo se ve cuál queda marcado." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Caja t="Variante A · Píldora" n="El tema se elige en un selector de tres píldoras, como las pestañas de la aplicación.">{<VarA {...p} />}</Caja>
        <Caja t="Variante B · Lista" n="Como el menú de hoy, con filas redondeadas y una marca en el tema elegido.">{<VarB {...p} />}</Caja>
        <Caja t="Variante C · Tarjeta de perfil" n="Arriba tu perfil con el avatar grande y el rol; abajo tres cuadros para el tema.">{<VarC {...p} />}</Caja>
      </div>
    </div>
  );
}
