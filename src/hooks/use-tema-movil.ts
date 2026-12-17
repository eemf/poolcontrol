'use client';

import { useEffect, useState } from 'react';
import { getAuth } from 'firebase/auth';

/**
 * Modo claro u oscuro del teléfono. No toca el tema de escritorio: pone la clase `movil-oscuro` en <html> y
 * `movil-oscuro.css` (paleta estándar) la aplica solo en pantallas de teléfono. El script del <head> (layout.tsx)
 * la pone antes de pintar, también en el login, para que no parpadee.
 */
export const CLAVE_TEMA_MOVIL = 'poolcontrol_tema_movil';
const EVENTO = 'tema-movil';
const claveUsuario = (uid: string) => `${CLAVE_TEMA_MOVIL}:${uid}`;

// Color de las barras de Android (estado y navegación) en la app instalada: azul en claro, el fondo en oscuro.
export const colorBarras = (oscuro: boolean) => (oscuro ? '#121212' : '#14284B');

function poner(oscuro: boolean) {
  document.documentElement.classList.toggle('movil-oscuro', oscuro);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', colorBarras(oscuro)));
  window.dispatchEvent(new Event(EVENTO));
}

/**
 * Al iniciar sesión: aplica el modo que ese usuario dejó guardado. Si no tiene, se queda el del dispositivo.
 * Al cerrar sesión no se toca nada, así el login vuelve a abrir en el modo del último usuario.
 */
export function aplicarTemaDeUsuario(uid: string) {
  try {
    const t = localStorage.getItem(claveUsuario(uid));
    if (!t) return;
    localStorage.setItem(CLAVE_TEMA_MOVIL, t);
    poner(t === 'oscuro');
  } catch { /* sin almacenamiento */ }
}

/** Se guarda en el dispositivo y para el usuario que tiene la sesión abierta. */
export function useTemaMovil() {
  const [oscuro, setOscuro] = useState(false);
  useEffect(() => {
    const leer = () => setOscuro(document.documentElement.classList.contains('movil-oscuro'));
    leer();
    window.addEventListener(EVENTO, leer);
    return () => window.removeEventListener(EVENTO, leer);
  }, []);
  const cambiar = (v: boolean) => {
    poner(v);
    try {
      const t = v ? 'oscuro' : 'claro';
      localStorage.setItem(CLAVE_TEMA_MOVIL, t);
      const uid = getAuth().currentUser?.uid;
      if (uid) localStorage.setItem(claveUsuario(uid), t);
    } catch { /* sin almacenamiento: dura hasta recargar */ }
  };
  return { oscuro, cambiar };
}
