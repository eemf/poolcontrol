'use client';

import { createElement, useEffect, useRef, useState } from 'react';
import { CONSULTA_MOVIL } from '@/hooks/use-mobile';

/**
 * Botón «atrás» del teléfono: con un emergente abierto lo cierra en lugar de salir de la página.
 * Cada emergente abierto agrega una entrada al historial con la misma dirección; atrás la consume y cierra el de más arriba.
 * Si el emergente se cierra de otra forma (X, Escape, Guardar o un enlace), NO se retrocede en el historial (eso podía
 * cancelar una navegación en curso y dejar la página colgada): su entrada queda «muerta» y el siguiente atrás la salta.
 */
type Entrada = { id: number; cerrar: () => void };
const pila: Entrada[] = [];
let siguiente = 0;
let saltando = 0;      // retrocesos propios en curso (para saltar entradas muertas)
let enMuerta = false;  // la entrada actual es de un emergente ya cerrado
let instalado = false;

function alVolver(e: PopStateEvent) {
  const veniaDeMuerta = enMuerta;
  enMuerta = false;
  if (saltando > 0) saltando--;
  else pila.pop()?.cerrar();
  // Si se llega a una entrada muerta, o se salió de una (misma página), se retrocede una más para que el toque cuente.
  if (e.state?.__muerta || veniaDeMuerta) { saltando++; window.history.back(); }
}

function instalar() {
  if (instalado) return;
  instalado = true;
  window.addEventListener('popstate', alVolver);
  // Cualquier navegación nueva deja atrás la entrada muerta.
  const push = window.history.pushState.bind(window.history);
  window.history.pushState = (d, u, url) => { enMuerta = false; return push(d, u, url); };
  const replace = window.history.replaceState.bind(window.history);
  window.history.replaceState = (d, u, url) => {
    if (url != null && new URL(String(url), window.location.href).href !== window.location.href) enMuerta = false;
    return replace(d, u, url);
  };
}

export function useAtrasCierra(abierto: boolean, cerrar: () => void) {
  const ref = useRef(cerrar);
  ref.current = cerrar;

  useEffect(() => {
    if (!abierto || typeof window === 'undefined') return;
    // Solo en el teléfono, y solo si la entrada actual es de Next (si no, su enrutador recargaría la página al volver).
    if (!window.matchMedia(CONSULTA_MOVIL).matches || !window.history.state?.__NA) return;
    instalar();
    const entrada: Entrada = { id: ++siguiente, cerrar: () => ref.current() };
    pila.push(entrada);
    // Se conserva el estado de Next.js para que su enrutador no recargue al volver.
    window.history.pushState({ ...window.history.state, __emergente: entrada.id, __muerta: undefined }, '');
    return () => {
      const i = pila.indexOf(entrada);
      if (i < 0) return; // ya lo cerró el botón atrás
      pila.splice(i, 1);
      // Si seguimos en su entrada, se marca como muerta (sin retroceder).
      if (window.history.state?.__emergente === entrada.id) {
        window.history.replaceState({ ...window.history.state, __emergente: undefined, __muerta: true }, '');
        enMuerta = true;
      }
    };
  }, [abierto]);
}

type RaizProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: React.ReactNode; modal?: boolean };

/** Envuelve la raíz de un diálogo de Radix (Dialog, AlertDialog, Sheet) para que el botón atrás lo cierre. */
export function conAtras<P extends RaizProps>(Raiz: React.ComponentType<P>) {
  function RaizConAtras({ open, defaultOpen, onOpenChange, ...resto }: P) {
    const [interno, setInterno] = useState(defaultOpen ?? false);
    const controlado = open !== undefined;
    const abierto = controlado ? !!open : interno;
    const cambiar = (o: boolean) => { if (!controlado) setInterno(o); onOpenChange?.(o); };
    useAtrasCierra(abierto, () => cambiar(false));
    return createElement(Raiz, { ...(resto as unknown as P), open: abierto, onOpenChange: cambiar });
  }
  return RaizConAtras;
}
