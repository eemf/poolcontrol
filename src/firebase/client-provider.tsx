'use client';

import React, { useEffect, useMemo, type ReactNode } from 'react';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    // Initialize Firebase on the client side, once per component mount.
    return initializeFirebase();
  }, []); // Empty dependency array ensures this runs only once on mount

  // En el teléfono, al dejar la app en segundo plano el sistema congela la conexión con Firestore y al
  // volver los listeners siguen mostrando lo viejo. Al regresar se cierra y reabre la conexión: los
  // listeners quedan como están y reciben de inmediato los datos actuales del servidor.
  useEffect(() => {
    const db = firebaseServices.firestore;
    let ocultaDesde = 0;
    let reconectando = false;
    const reconectar = async () => {
      if (reconectando) return;
      reconectando = true;
      try { await disableNetwork(db); await enableNetwork(db); } catch { /* sin conexión: Firestore reintenta solo */ }
      reconectando = false;
    };
    const alCambiar = () => {
      if (document.visibilityState === 'hidden') { ocultaDesde = Date.now(); return; }
      // ponytail: umbral fijo de 5 s para no reconectar en cambios de pestaña instantáneos.
      if (ocultaDesde && Date.now() - ocultaDesde > 5000) reconectar();
      ocultaDesde = 0;
    };
    const alMostrar = (e: PageTransitionEvent) => { if (e.persisted) reconectar(); };
    document.addEventListener('visibilitychange', alCambiar);
    window.addEventListener('pageshow', alMostrar);
    window.addEventListener('online', reconectar);
    return () => {
      document.removeEventListener('visibilitychange', alCambiar);
      window.removeEventListener('pageshow', alMostrar);
      window.removeEventListener('online', reconectar);
    };
  }, [firebaseServices]);

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      {children}
    </FirebaseProvider>
  );
}