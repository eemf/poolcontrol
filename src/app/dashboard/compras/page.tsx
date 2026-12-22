'use client';

import { Trash2 } from 'lucide-react';
import { BotonVolverArriba, ModalConfirmacion } from '@/components/comunes';
import { useIsMobile } from '@/hooks/use-mobile';
import { useCompras } from './_hooks/use-compras';
import { DeleteConfirmDialog } from './_components/delete-confirm-dialog';
import { ComprasMovil } from './_components/compras-movil';
import { FormCompraMovil } from './_components/movil/form-compra-movil';
import { ComprasEscritorio } from './_components/escritorio/compras-escritorio';

export default function PaginaCompras() {
  const c = useCompras();
  if (!useIsMobile()) return (<><ComprasEscritorio c={c} /><BotonVolverArriba /></>);
  return (
    <div className="font-body">
      <ComprasMovil c={c} />
      <FormCompraMovil c={c} />
      <DeleteConfirmDialog compra={c.compraToDelete} isOpen={!!c.compraToDelete} onOpenChange={(o) => !o && c.setCompraToDelete(null)}
        onConfirm={c.handleDeleteConfirm} loading={c.loading} />
      <ModalConfirmacion open={!!c.proveedorToDelete} onOpenChange={(o) => !o && c.setProveedorToDelete(null)} tipo="destructivo" swalTipo="error"
        titulo="¿Eliminar proveedor?" subtitulo={`Se borrará permanentemente el registro de ${c.proveedorToDelete?.nombre || 'este proveedor'}. Esta acción no se puede deshacer.`}
        textoCancelar="Cancelar" textoConfirmar="Sí, eliminar" iconoConfirmar={Trash2} procesando={c.deletingProveedor} onConfirmar={c.handleConfirmDeleteProveedor} />
    </div>
  );
}
