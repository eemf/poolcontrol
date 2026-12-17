'use client';

import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';

type Preferencia = { barraInfo?: { fijada?: boolean } };

/**
 * Si el usuario dejó fijada la barra de caja del teléfono (siempre visible arriba) o no (oculta tras la manija, que es
 * lo normal). Se guarda en la base de datos para que lo siga en cualquier teléfono al iniciar sesión, en
 * `sucursales/{sucursal}/preferencias_usuarios/{uid}`, que las reglas ya permiten a quien pertenece a la sucursal.
 */
export function usePreferenciaBarra() {
  const { firestore, user } = useFirebase();
  const { sucursalId } = useSucursal();
  const ref = useMemoFirebase(
    () => (firestore && user && sucursalId ? doc(firestore, `sucursales/${sucursalId}/preferencias_usuarios`, user.uid) : null),
    [firestore, user, sucursalId],
  );
  const { data, isLoading } = useDoc<Preferencia>(ref);
  const fijada = data?.barraInfo?.fijada === true;

  const guardar = async (valor: boolean) => {
    if (!ref) throw new Error('No hay sesión o sucursal activa.');
    await setDoc(ref, { barraInfo: { fijada: valor }, actualizado: serverTimestamp() });
  };

  return { fijada, cargando: isLoading, guardar };
}
