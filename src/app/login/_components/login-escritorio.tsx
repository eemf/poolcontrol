'use client';

import React, { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Check, Eye, EyeOff, Loader2, LockKeyhole, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BolaBillarIcon } from '@/components/comunes';
import { appVersion } from '@/lib/version';

type Valores = { email: string; password: string; recordar: boolean };

const CAMPO = 'w-full h-11 rounded-full bg-[#252526] border border-[#2e2e2e] pl-11 pr-4 text-[14px] text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/30 disabled:opacity-60';

/**
 * Entrada en escritorio con la paleta oscura oficial: panel de marca a la izquierda (fondo de la app con los
 * diamantes del riel) y el formulario en un panel #1e1e1e a la derecha.
 */
export function LoginEscritorio({ form, cargando, onSubmit }: { form: UseFormReturn<Valores>; cargando: boolean; onSubmit: (v: Valores) => void }) {
  const [ver, setVer] = useState(false);
  const e = form.formState.errors;
  const recordar = form.watch('recordar');

  return (
    <div className="dark min-h-screen bg-[#121212] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-[880px] grid md:grid-cols-[1.05fr_1fr] rounded-3xl border border-[#2e2e2e] bg-[#1e1e1e] overflow-hidden shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        {/* Marca */}
        <div className="relative overflow-hidden p-10 flex flex-col"
          style={{ background: 'linear-gradient(140deg, #252526 0%, #1d2a33 60%, #0d3552 100%)' }}>
          <span aria-hidden className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full border border-white/[0.06]" />
          <span aria-hidden className="absolute -right-10 -bottom-10 h-52 w-52 rounded-full border border-white/[0.06]" />
          <div className="relative flex items-center gap-3">
            <BolaBillarIcon className="h-11 w-11 shrink-0" />
            <span className="text-[22px] font-bold tracking-[-0.01em]">Pool Control</span>
          </div>
          <div className="relative mt-auto pt-16">
            <h1 className="text-[30px] leading-[1.15] font-bold tracking-[-0.02em]">Mesas, ventas y caja de tu sucursal en un solo lugar.</h1>
            <p className="mt-3 text-[14px] text-slate-400 max-w-[22rem]">Cada sucursal trabaja con sus propios datos y su propio turno.</p>
          </div>
          <div aria-hidden className="relative mt-10 flex justify-between">
            {Array.from({ length: 7 }).map((_, i) => <span key={i} className="h-1.5 w-1.5 rotate-45 bg-white/20" />)}
          </div>
        </div>

        {/* Formulario */}
        <div className="p-10 flex flex-col">
          <h2 className="text-[22px] font-bold">Iniciar sesión</h2>
          <p className="mt-1 text-[14px] text-slate-400">Usa el correo y la contraseña de tu usuario.</p>

          <form onSubmit={form.handleSubmit(onSubmit)} noValidate autoComplete="off" className="mt-8 space-y-5">
            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-semibold text-slate-300">Correo electrónico</span>
              <span className="relative block">
                <Mail aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input type="email" placeholder="usuario@sucursal.com" disabled={cargando} autoComplete="off" data-lpignore="true"
                  aria-invalid={!!e.email} {...form.register('email')} className={cn(CAMPO, e.email && 'border-red-500/60')} />
              </span>
              {e.email && <span className="block text-[12px] text-red-400">{e.email.message}</span>}
            </label>

            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-semibold text-slate-300">Contraseña</span>
              <span className="relative block">
                <LockKeyhole aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input type={ver ? 'text' : 'password'} placeholder="Tu contraseña" disabled={cargando} autoComplete="new-password" data-lpignore="true"
                  aria-invalid={!!e.password} {...form.register('password')} className={cn(CAMPO, 'pr-11', e.password && 'border-red-500/60')} />
                <button type="button" tabIndex={-1} onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full grid place-items-center text-slate-400 hover:bg-[#313131] hover:text-slate-200">
                  {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
              {e.password && <span className="block text-[12px] text-red-400">{e.password.message}</span>}
            </label>

            <button type="button" role="checkbox" aria-checked={recordar} disabled={cargando}
              onClick={() => form.setValue('recordar', !recordar)} className="flex items-center gap-2.5 text-left group">
              <span className={cn('h-[18px] w-[18px] shrink-0 rounded-[5px] border grid place-items-center transition',
                recordar ? 'bg-[#0078D4] border-[#0078D4] text-white' : 'border-[#48484a] group-hover:border-slate-500')}>
                {recordar && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className="text-[13.5px] text-slate-300">Mantener sesión abierta</span>
            </button>

            <button type="submit" disabled={cargando}
              className="w-full h-11 rounded-full bg-sky-600 hover:bg-[#0078D4] text-white text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-60">
              {cargando ? <><Loader2 className="h-4 w-4 animate-spin" />Entrando…</> : 'Entrar'}
            </button>
          </form>

          <p className="mt-auto pt-10 text-[12px] text-slate-500">
            Si no tienes acceso, pide tu usuario al administrador. · Versión {appVersion.version} (compilación {appVersion.build})
          </p>
        </div>
      </div>
    </div>
  );
}
