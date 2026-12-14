'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { BotonVolverArriba, ModalConfirmacion } from '@/components/comunes';
import { useCompras } from './_hooks/use-compras';
import { PurchaseHeader } from './_components/purchase-header';
import { PurchaseList } from './_components/purchase-list';
import { PurchaseModal } from './_components/purchase-modal';
import { DeleteConfirmDialog } from './_components/delete-confirm-dialog';
import { ComprasMovil } from './_components/compras-movil';
import { FormCompraMovil } from './_components/movil/form-compra-movil';
import { useIsMobile } from '@/hooks/use-mobile';

export default function PaginaCompras() {
  const c = useCompras();
  const movil = useIsMobile();
  const {
    isLoading,
    loading,
    isModalOpen,
    setIsModalOpen,
    editingCompra,
    compraToDelete,
    setCompraToDelete,
    proveedorToDelete,
    setProveedorToDelete,
    deletingProveedor,
    proveedorSeleccionadoId,
    setProveedorSeleccionadoId,
    itemsEnCompra,
    setItemsEnCompra,
    searchTerm,
    setSearchTerm,
    mostrarTodas,
    setMostrarTodas,
    totalPendientes,
    totalCompras,
    paginatedCompras,
    filteredCompras,
    proveedores,
    productosConDocId,
    comprasHistorialProveedor,
    pagination,
    handleNew,
    handleEdit,
    handleCrearProveedor,
    handleRequestDeleteProveedor,
    handleConfirmDeleteProveedor,
    handleSubmit,
    handleDeleteConfirm,
  } = c;

  return (
    <div className="space-y-4 font-body pb-2">
      <ComprasMovil c={c} />
      <div className="hidden md:block space-y-4">
      <PurchaseHeader onNewPurchase={handleNew} />

      <PurchaseList
        compras={paginatedCompras}
        totalPendientes={totalPendientes}
        totalCompras={totalCompras}
        isLoading={isLoading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        mostrarTodas={mostrarTodas}
        onMostrarTodasChange={setMostrarTodas}
        onEdit={handleEdit}
        onDelete={setCompraToDelete}
        totalItems={filteredCompras.length}
        pagination={pagination}
      />
      </div>

      {movil ? <FormCompraMovil c={c} /> : <PurchaseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isEditing={!!editingCompra}
        onSubmit={handleSubmit}
        loading={loading}
        proveedorSeleccionadoId={proveedorSeleccionadoId}
        setProveedorSeleccionadoId={setProveedorSeleccionadoId}
        itemsEnCompra={itemsEnCompra}
        setItemsEnCompra={setItemsEnCompra}
        proveedorOptions={proveedores.map((p) => ({ value: p.docId, label: p.nombre }))}
        productoOptions={productosConDocId.map((p) => ({
          value: p.docId,
          label: p.nombre,
          description: `Stock: ${p.existencia}`,
        }))}
        productos={productosConDocId}
        compras={comprasHistorialProveedor}
        editingCompraId={editingCompra?.docId}
        onCrearProveedor={handleCrearProveedor}
        onDeleteProveedor={handleRequestDeleteProveedor}
      />}

      <DeleteConfirmDialog
        compra={compraToDelete}
        isOpen={!!compraToDelete}
        onOpenChange={(o) => !o && setCompraToDelete(null)}
        onConfirm={handleDeleteConfirm}
        loading={loading}
      />

      <ModalConfirmacion
        open={!!proveedorToDelete}
        onOpenChange={(o) => !o && setProveedorToDelete(null)}
        tipo="destructivo"
        swalTipo="error"
        titulo="¿Eliminar Proveedor?"
        subtitulo={`Se borrará permanentemente el registro de ${proveedorToDelete?.nombre || 'este proveedor'}. Esta acción no se puede deshacer.`}
        textoCancelar="Cancelar"
        textoConfirmar="Sí, Eliminar"
        iconoConfirmar={Trash2}
        procesando={deletingProveedor}
        onConfirmar={handleConfirmDeleteProveedor}
      />

      <div className="hidden md:block"><BotonVolverArriba /></div>
    </div>
  );
}
