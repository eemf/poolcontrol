'use client';

import React, { useEffect, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Check, Eye, EyeOff, Loader2, LockKeyhole, Mail } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto } from '@/components/movil/fuentes';
import { BolaBillarIcon } from '@/components/comunes';
import { CAMPO } from '@/components/movil/campos';
import { appVersion } from '@/lib/version';

type Valores = { email: string; password: string; recordar: boolean };

/**
 * Entrada en el teléfono: franja de marca en verde de mesa con los diamantes del riel, y una hoja blanca que sube
 * sobre ella con el formulario, la opción de mantener la sesión abierta y el botón justo debajo.
 */
export function LoginMovil({ form, cargando, onSubmit }: { form: UseFormReturn<Valores>; cargando: boolean; onSubmit: (v: Valores) => void }) {
  const [ver, setVer] = useState(false);
  const e = form.formState.errors;
  const recordar = form.watch('recordar');
  useEffect(() => {
    document.body.classList.add(fuenteTexto.variable);
    return () => document.body.classList.remove(fuenteTexto.variable);
  }, []);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden min-h-[100dvh] flex flex-col bg-[var(--mo-fondo,#0B3B3A)] text-[#14284B] antialiased')}>
      {/* Marca */}
      <div className="relative overflow-hidden px-7 pt-[max(3rem,env(safe-area-inset-top))] pb-16 text-white"
        style={{ background: 'var(--mo-isla, radial-gradient(120% 90% at 85% 0%, #14706A 0%, #0E4E4B 45%, #0B3B3A 100%))' }}>
        <span aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/[0.07]" />
        <span aria-hidden className="absolute -right-6 -top-6 h-44 w-44 rounded-full border border-white/[0.07]" />
        <div className="relative flex items-center gap-3">
          <BolaBillarIcon className="h-12 w-12 shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)]" />
          <h1 className="text-[30px] leading-none font-bold tracking-[-0.02em]">Pool Control</h1>
        </div>
        <p className="relative mt-4 max-w-[17rem] text-[15px] leading-snug text-white/70">Mesas, ventas y caja de tu sucursal en un solo lugar.</p>
        {/* Diamantes del riel */}
        <div aria-hidden className="absolute inset-x-7 bottom-11 flex justify-between">
          {Array.from({ length: 7 }).map((_, i) => <span key={i} className="h-1.5 w-1.5 rotate-45 bg-white/25" />)}
        </div>
      </div>

      {/* Formulario */}
      <div className="relative -mt-6 flex-1 flex flex-col rounded-t-[28px] bg-[var(--mo-fondo,#fff)] px-6 pt-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <h2 className="text-[22px] font-bold">Iniciar sesión</h2>
        <p className="mt-1 text-[14.5px] text-[#5A6B85]">Usa el correo y la contraseña de tu usuario.</p>

        <form onSubmit={form.handleSubmit(onSubmit)} noValidate autoComplete="off" className="mt-7 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[#5A6B85]">Correo</span>
            <span className="relative block">
              <Mail aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#8A97AB]" />
              <input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" placeholder="usuario@sucursal.com" disabled={cargando}
                autoComplete="off" data-lpignore="true" aria-invalid={!!e.email} {...form.register('email')}
                className={cn(CAMPO, 'pl-11', e.email && 'ring-2 ring-[#C0392B]/40')} />
            </span>
            {e.email && <span className="block text-[12.5px] text-[#C0392B]">{e.email.message}</span>}
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[#5A6B85]">Contraseña</span>
            <span className="relative block">
              <LockKeyhole aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#8A97AB]" />
              <input type={ver ? 'text' : 'password'} placeholder="Tu contraseña" disabled={cargando}
                autoComplete="new-password" data-lpignore="true" aria-invalid={!!e.password} {...form.register('password')}
                className={cn(CAMPO, 'pl-11 pr-12', e.password && 'ring-2 ring-[#C0392B]/40')} />
              <button type="button" tabIndex={-1} onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full grid place-items-center text-[#5A6B85] active:bg-[#E3E8F0]">
                {ver ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </span>
            {e.password && <span className="block text-[12.5px] text-[#C0392B]">{e.password.message}</span>}
          </label>

          <button type="button" role="checkbox" aria-checked={recordar} disabled={cargando}
            onClick={() => form.setValue('recordar', !recordar)} className="flex w-full items-center gap-3 py-1 text-left active:opacity-60">
            <span className={cn('h-[22px] w-[22px] shrink-0 rounded-md border-2 grid place-items-center transition', recordar ? 'bg-[#0B7C77] border-[#0B7C77] text-white' : 'border-[var(--mo-borde-fuerte,#C9D2DF)]')}>
              {recordar && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold">Mantener sesión abierta</span>
              <span className="block text-[12.5px] text-[#8A97AB]">No se cerrará al salir de la app; solo con «Cerrar sesión».</span>
            </span>
          </button>

          <button type="submit" disabled={cargando}
            className="!mt-6 w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[17px] font-semibold inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px_rgba(11,124,119,0.7)] active:opacity-90 disabled:opacity-60">
            {cargando ? <><Loader2 className="h-5 w-5 animate-spin" />Entrando…</> : 'Entrar'}
          </button>
        </form>

        <p className="mt-auto pt-8 text-center text-[12px] text-[#8A97AB]">
          Si no tienes acceso, pide tu usuario al administrador.
          <span className="block mt-1 tabular-nums">Versión {appVersion.version} (compilación {appVersion.build})</span>
        </p>
      </div>
    </div>
  );
}
