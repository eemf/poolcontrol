'use client';

import { useEffect } from 'react';

export const FONT_SCALE_MIN = 90;
export const FONT_SCALE_MAX = 130;
export const FONT_SCALE_DEFAULT = 100;
export const FONT_SCALE_STORAGE_KEY = 'poolcontrol_device_font_scale';

export function clampFontScale(value: number): number {
  if (!Number.isFinite(value)) return FONT_SCALE_DEFAULT;
  return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, Math.round(value)));
}

export function getFontScaleStorageKey(_uid?: string | null): string {
  return FONT_SCALE_STORAGE_KEY;
}

/** Sin tamaño guardado se usa el del navegador (regla `html` de globals.css); antes se forzaba 16px y la app se veía pequeña. */
function escalaDelNavegador(): number {
  const raiz = document.documentElement;
  const previa = raiz.style.fontSize;
  raiz.style.fontSize = '';
  const px = parseFloat(getComputedStyle(raiz).fontSize);
  raiz.style.fontSize = previa;
  return clampFontScale((px / 16) * 100);
}

export function readStoredDeviceFontScale(): number {
  if (typeof window === 'undefined') return FONT_SCALE_DEFAULT;
  try {
    const raw = localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (!raw) return escalaDelNavegador();
    return clampFontScale(Number(raw));
  } catch {
    return FONT_SCALE_DEFAULT;
  }
}

export function saveDeviceFontScale(percent: number): number {
  const clamped = clampFontScale(percent);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(clamped));
    } catch {
      // Ignorar si el almacenamiento local no está disponible
    }
  }
  applyFontScale(clamped);
  return clamped;
}

/**
 * Aplica la escala de fuente porcentual sobre el elemento raíz `<html>` (base 16px = 100%).
 * Al escalar `rem`, toda la tipografía y controles de Tailwind se ajustan proporcionalmente.
 */
export function applyFontScale(percent: number): void {
  if (typeof document === 'undefined') return;
  const clamped = clampFontScale(percent);
  const px = Math.round((16 * clamped) / 100);
  document.documentElement.style.fontSize = `${px}px`;
}

/**
 * Sincronizador global de tamaño de fuente por dispositivo (localStorage).
 * Mantiene la escala configurada localmente en este navegador/dispositivo
 * sin sobrescribirse al cambiar de usuario, sucursal o al abrir desde otro equipo.
 */
export function UserFontScaleSync() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    applyFontScale(readStoredDeviceFontScale());

    const handleStorage = (event: StorageEvent) => {
      if (event.key === FONT_SCALE_STORAGE_KEY) {
        applyFontScale(readStoredDeviceFontScale());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return null;
}

