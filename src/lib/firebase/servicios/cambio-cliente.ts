'use client';

import { doc, runTransaction, type Firestore } from 'firebase/firestore';
import type { Venta } from '@/lib/tipos';
import { validarSucursal } from './utils';
import { registrarAuditoria } from './auditoria';

/**
 * Corrige el cliente de una cuenta pendiente o a crédito (p. ej. se consignó otro nombre por error).
 * Solo cambia a quién pertenece la cuenta: productos, saldos y pagos quedan igual.
 */
export async function cambiarClienteCuenta(
  firestore: Firestore, sucursalId: string, ventaId: string,
  nuevo: { id: string; nombre: string }, usuario: { id: string; nombre?: string },
) {
  const sid = validarSucursal(sucursalId);
  const ref = doc(firestore, `sucursales/${sid}/ventas`, ventaId);
  await runTransaction(firestore, async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists()) throw new Error('La cuenta ya no existe.');
    const v = snap.data() as Venta;
    if (v.estado !== 'Pendiente de pago' && v.estado !== 'credito') throw new Error('Solo se puede cambiar el cliente de cuentas pendientes o a crédito.');
    if (v.clienteId === nuevo.id) throw new Error('La cuenta ya es de ese cliente.');
    t.update(ref, { clienteId: nuevo.id, nombreCliente: nuevo.nombre });
    registrarAuditoria(firestore, sid, {
      usuarioId: usuario.id, usuarioNombre: usuario.nombre, categoria: 'VENTAS', accion: 'VENTA_CAMBIAR_CLIENTE',
      titulo: `Cliente cambiado en la cuenta #${v.idVenta}`,
      descripcion: `La cuenta #${v.idVenta} (${v.estado === 'credito' ? 'crédito' : 'pendiente'}) pasó de ${v.nombreCliente} a ${nuevo.nombre}.`,
      detalles: { ventaId, clienteAnteriorId: v.clienteId, clienteAnteriorNombre: v.nombreCliente, clienteNuevoId: nuevo.id, clienteNuevoNombre: nuevo.nombre },
    }, t);
  });
}
