'use client';

import { useUsuariosSucursal } from '@/app/dashboard/configuraciones/usuarios/_hooks/use-usuarios-sucursal';
import { UsuariosEscritorio } from '@/app/dashboard/configuraciones/usuarios/_components/escritorio/usuarios-escritorio';

/** Pruebas: muestra el diseño de usuarios de escritorio que ya usa la página real. */
export default function PruebaUsuarios() {
  return <UsuariosEscritorio h={useUsuariosSucursal()} />;
}
