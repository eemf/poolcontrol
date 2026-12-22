'use client'

import { PageHeader, ModalConfirmacion, BotonVolverArriba } from "@/components/comunes"
import { UserCheck, Plus, Trash2 } from "lucide-react"
import { DialogoCambiarPassword } from "@/components/usuarios/DialogoCambiarPassword"
import { useUsuariosMaestro } from "./_hooks/use-usuarios-maestro"
import { ListaUsuariosMaestro } from "./_components/ListaUsuariosMaestro"
import { ModalUsuarioMaestro } from "./_components/ModalUsuarioMaestro"
import { useIsMobile } from "@/hooks/use-mobile"
import { UsuariosMaestroMovil } from "./_components/usuarios-maestro-movil"

export default function PaginaUsuariosMaestro() {
  const h = useUsuariosMaestro()
  const movil = useIsMobile()
  const {
    isMounted,
    isLoading,
    isLoadingSucursales,
    isLoadingRoles,
    sucursales,
    roles,
    selectedSucursalId,
    setSelectedSucursalId,
    selectedSucursalNombre,
    filteredUsuarios,
    conteos,
    searchTerm,
    setSearchTerm,
    filtroAcceso,
    setFiltroAcceso,
    isModalOpen,
    editingUser,
    userToDelete,
    setUserToDelete,
    usuarioParaPassword,
    setUsuarioParaPassword,
    modalPasswordOpen,
    setModalPasswordOpen,
    loading,
    form,
    handleOpenModal,
    handleCloseModal,
    handleSubmit,
    handleDeleteUser,
  } = h

  if (!isMounted) return null
  if (movil) return <UsuariosMaestroMovil h={h} />

  return (
    <div className="space-y-6 font-body pb-4">
      <PageHeader
        title="Usuarios"
        description="Personal de cada sucursal, su rol y a qué sucursales puede entrar."
        icon={UserCheck}
        action={
          selectedSucursalId ? (
            <button type="button" onClick={() => handleOpenModal(null)}
              className="h-9 px-4 rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] text-white text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">
              <Plus className="h-4 w-4" />Nuevo usuario
            </button>
          ) : undefined
        }
      />

      <ListaUsuariosMaestro
        usuarios={filteredUsuarios}
        sucursales={sucursales}
        selectedSucursalId={selectedSucursalId}
        selectedSucursalNombre={selectedSucursalNombre}
        onSucursalChange={setSelectedSucursalId}
        isLoadingSucursales={isLoadingSucursales}
        isLoading={isLoading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filtroAcceso={filtroAcceso}
        onFiltroAccesoChange={setFiltroAcceso}
        conteos={conteos}
        onEditar={handleOpenModal}
        onEliminar={setUserToDelete}
        onCambiarPassword={(u) => {
          setUsuarioParaPassword(u)
          setModalPasswordOpen(true)
        }}
      />

      <ModalUsuarioMaestro
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        editingUser={editingUser}
        selectedSucursalId={selectedSucursalId}
        sucursales={sucursales}
        roles={roles}
        isLoadingRoles={isLoadingRoles}
        loading={loading}
        onSubmit={handleSubmit}
        form={form}
      />

      <ModalConfirmacion
        open={!!userToDelete}
        onOpenChange={(open) => !open && setUserToDelete(null)}
        tipo="destructivo"
        swalTipo="error"
        titulo="¿Eliminar usuario?"
        subtitulo={`Esta acción eliminará a "${userToDelete?.nombre || ''}" de la sucursal seleccionada. Su cuenta de autenticación global no será eliminada.`}
        textoCancelar="Cancelar"
        textoConfirmar="Sí, eliminar"
        iconoConfirmar={Trash2}
        procesando={loading}
        onConfirmar={handleDeleteUser}
      />

      <DialogoCambiarPassword
        usuario={usuarioParaPassword}
        abierto={modalPasswordOpen}
        onOpenChange={setModalPasswordOpen}
      />

      <BotonVolverArriba threshold={150} />
    </div>
  )
}
