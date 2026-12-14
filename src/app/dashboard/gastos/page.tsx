'use client';

import { BotonVolverArriba } from '@/components/comunes';
import { EncabezadoGastos } from './_components/encabezado-gastos';
import { ListaGastos } from './_components/lista-gastos';
import { ModalGasto } from './_components/modal-gasto';
import { DialogoEliminarGasto } from './_components/dialogo-eliminar-gasto';
import { useGastos } from './_hooks/use-gastos';
import { useIsMobile } from '@/hooks/use-mobile';
import { GastosMovil } from './_components/gastos-movil';

/**
 * Página de administración de gastos operativos de la sucursal.
 */
export default function PaginaGastos() {
  const g = useGastos();
  const movil = useIsMobile();
  const {
    isModalOpen,
    setIsModalOpen,
    loading,
    mostrarTodos,
    setMostrarTodos,
    searchTerm,
    setSearchTerm,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    totalPages,
    editingGasto,
    gastoToDelete,
    setGastoToDelete,
    descripcion,
    setDescripcion,
    monto,
    setMonto,
    paginatedGastos,
    totalItems,
    totalPendientes,
    totalTodos,
    cargando,
    handleOpenEdit,
    handleNuevoGasto,
    handleSubmit,
    handleDelete,
  } = g;

  return (
    <div className="space-y-4 font-body pb-10 max-md:pb-0">
      <GastosMovil g={g} />
      <div className="hidden md:block space-y-4">
      <EncabezadoGastos onNuevoGasto={handleNuevoGasto} />

      <ListaGastos
        gastos={paginatedGastos}
        totalItems={totalItems}
        totalPendientes={totalPendientes}
        totalTodos={totalTodos}
        cargando={cargando}
        terminoBusqueda={searchTerm}
        onTerminoBusquedaChange={setSearchTerm}
        mostrarTodos={mostrarTodos}
        onMostrarTodosChange={setMostrarTodos}
        onEditar={handleOpenEdit}
        onEliminar={setGastoToDelete}
        paginacion={{
          paginaActual: currentPage,
          itemsPorPagina: itemsPerPage,
          totalPaginas: totalPages,
          onPaginaChange: setCurrentPage,
          onItemsPorPaginaChange: setItemsPerPage,
        }}
      />
      </div>

      {!movil && <>
      <ModalGasto
        abierto={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editando={!!editingGasto}
        onSubmit={handleSubmit}
        procesando={loading}
        descripcion={descripcion}
        setDescripcion={setDescripcion}
        monto={monto}
        setMonto={setMonto}
      />

      <DialogoEliminarGasto
        gasto={gastoToDelete}
        abierto={!!gastoToDelete}
        onOpenChange={(o) => !o && setGastoToDelete(null)}
        onConfirmar={handleDelete}
        procesando={loading}
      />
      </>}

      <div className="hidden md:block"><BotonVolverArriba /></div>
    </div>
  );
}
