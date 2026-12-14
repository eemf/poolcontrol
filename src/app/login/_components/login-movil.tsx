'use client';

import React, { useEffect, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Eye, EyeOff, Loader2 } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { fuenteTexto } from '@/components/movil/fuentes';
import { BolaBillarIcon } from '@/components/comunes';

type Valores = { email: string; password: string };
const CAMPO = 'w-full h-[52px] rounded-[14px] bg-[#F4F7FB] ring-1 ring-inset ring-[#E6EBF2] px-4 text-[16px] outline-none focus:ring-2 focus:ring-[#0B7C77] placeholder:text-[#8A97AB] disabled:opacity-60';

/** Entrada en el teléfono: marca arriba, dos campos grandes y el botón al alcance del pulgar. */
export function LoginMovil({ form, cargando, onSubmit }: { form: UseFormReturn<Valores>; cargando: boolean; onSubmit: (v: Valores) => void }) {
  const [ver, setVer] = useState(false);
  const e = form.formState.errors;
  useEffect(() => {
    document.body.classList.add(fuenteTexto.variable);
    return () => document.body.classList.remove(fuenteTexto.variable);
  }, []);

  return (
    <div style={{ fontFamily: 'var(--font-texto)' }}
      className={cn(fuenteTexto.variable, 'md:hidden min-h-[100dvh] flex flex-col bg-white px-6 pt-[max(3.5rem,env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[#14284B] antialiased')}>
      <div className="flex-1 flex flex-col justify-center">
        <BolaBillarIcon className="h-16 w-16" />
        <h1 className="mt-5 text-[30px] leading-tight font-bold">Pool Control</h1>
        <p className="mt-1 text-[15px] text-[#5A6B85]">Entra para administrar tu sucursal.</p>

        <form id="form-login" onSubmit={form.handleSubmit(onSubmit)} noValidate autoComplete="off" className="mt-8 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[#5A6B85]">Correo</span>
            <input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" placeholder="usuario@sucursal.com" disabled={cargando}
              autoComplete="off" data-lpignore="true" {...form.register('email')} className={CAMPO} />
            {e.email && <span className="block text-[12.5px] text-[#C0392B]">{e.email.message}</span>}
          </label>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[#5A6B85]">Contraseña</span>
            <span className="relative block">
              <input type={ver ? 'text' : 'password'} placeholder="Tu contraseña" disabled={cargando}
                autoComplete="new-password" data-lpignore="true" {...form.register('password')} className={cn(CAMPO, 'pr-12')} />
              <button type="button" tabIndex={-1} onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full grid place-items-center text-[#5A6B85] active:bg-[#E3E8F0]">
                {ver ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </span>
            {e.password && <span className="block text-[12.5px] text-[#C0392B]">{e.password.message}</span>}
          </label>
        </form>
      </div>

      <button type="submit" form="form-login" disabled={cargando}
        className="mt-8 w-full h-[52px] rounded-full bg-[#0B7C77] text-white text-[17px] font-semibold inline-flex items-center justify-center gap-2 active:opacity-90 disabled:opacity-60">
        {cargando ? <><Loader2 className="h-5 w-5 animate-spin" />Entrando…</> : 'Entrar'}
      </button>
    </div>
  );
}
