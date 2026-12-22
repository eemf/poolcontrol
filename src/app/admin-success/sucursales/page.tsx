'use client'

import { PageHeader, ModalConfirmacion, BotonVolverArriba } from "@/components/comunes"
import { Building, Plus, Loader2, Search, ShieldCheck, Trash2 } from "lucide-react"
import { useSucursalesAdmin } from "./_hooks/use-sucursales-admin"
import { ModalSucursalColumnas } from "./_components/ModalSucursalColumnas"
import { FichaSucursales } from "./_components/FichaSucursales"
import { useIsMobile } from "@/hooks/use-mobile"
import { SucursalesMovil } from "./_components/sucursales-movil"

export default function PaginaSucursales() {
  const h = useSucursalesAdmin();
  const movil = useIsMobile();
  const {
    isMounted,
    isLoading,
    hasPermissionError,
    filteredSucursales,
    conteos,
    searchTerm,
    setSearchTerm,
    isModalOpen,
    editingSucursal,
    sucursalToDelete,
    setSucursalToDelete,
    formState,
    setFormState,
    loading,
    handleOpenModal,
    handleCloseModal,
    handleSubmit,
    handleDeleteSucursal,
    handleLoginAsSucursal,
  } = h;

  if (!isMounted) return null;
  // El teléfono trae su propio formulario (FormularioSucursalMovil) dentro de SucursalesMovil.
  if (movil) return <SucursalesMovil h={h} />;
  const modalEscritorio = (
    <ModalSucursalColumnas abierto={isModalOpen} onCerrar={handleCloseModal} editando={editingSucursal}
      form={formState} setForm={setFormState} onSubmit={handleSubmit} guardando={loading} />
  );

  return (
    <div className="space-y-6 font-body pb-4">
      <PageHeader
        title="Sucursales"
        description="Entra a cada sucursal, edita sus datos y decide qué módulos tiene."
        icon={Building}
        action={
          !hasPermissionError ? (
            <button type="button" onClick={() => handleOpenModal(null)}
              className="h-9 px-4 rounded-full inline-flex items-center gap-2 bg-sky-600 hover:bg-[#0078D4] text-white text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">
              <Plus className="h-4 w-4" />Nueva sucursal
            </button>
          ) : undefined
        }
      />

      <section className="rounded-3xl bg-[#1e1e1e] border border-[#2e2e2e] overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <p className="text-[14px] text-slate-400">
            {isLoading ? 'Cargando…' : searchTerm
              ? `${filteredSucursales.length} de ${conteos.todas} ${conteos.todas === 1 ? 'sucursal' : 'sucursales'}`
              : `${conteos.todas} ${conteos.todas === 1 ? 'sucursal' : 'sucursales'}`}
          </p>
          <label className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar por nombre o dirección" aria-label="Buscar sucursal"
              className="w-full h-9 rounded-full bg-[#252526] border border-[#2e2e2e] pl-10 pr-4 text-[13.5px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/30" />
          </label>
        </header>

        {isLoading ? (
          <div className="flex items-center justify-center gap-3 h-48 border-t border-[#2e2e2e] text-[13px] text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-sky-400" />Cargando sucursales…
          </div>
        ) : hasPermissionError ? (
          <div className="border-t border-[#2e2e2e] px-6 py-12 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-rose-400" />
            <p className="mt-3 text-[15px] font-semibold text-slate-100">Sin permiso para gestionar sucursales</p>
            <p className="mt-1 text-[13px] text-slate-400">Solo el superadministrador puede ver y cambiar esta lista.</p>
          </div>
        ) : filteredSucursales.length > 0 ? (
          <div className="border-t border-[#2e2e2e]">
            <FichaSucursales sucursales={filteredSucursales} onIngresar={handleLoginAsSucursal} onEditar={handleOpenModal} onEliminar={setSucursalToDelete} sinMarco />
          </div>
        ) : (
          <div className="border-t border-[#2e2e2e] px-6 py-12 text-center">
            <p className="text-[15px] font-semibold text-slate-100">{searchTerm ? `Ninguna sucursal coincide con «${searchTerm}»` : 'Aún no hay sucursales'}</p>
            <p className="mt-1 text-[13px] text-slate-400">{searchTerm ? 'Revisa el nombre o la dirección.' : 'Crea la primera para empezar a registrar mesas y ventas.'}</p>
            {searchTerm
              ? <button type="button" onClick={() => setSearchTerm('')} className="mt-4 h-9 px-4 rounded-full bg-[#252526] border border-[#2e2e2e] hover:bg-[#313131] text-[13px] font-semibold text-slate-200">Quitar búsqueda</button>
              : <button type="button" onClick={() => handleOpenModal(null)} className="mt-4 h-9 px-4 rounded-full bg-sky-600 hover:bg-[#0078D4] text-[13px] font-semibold text-white">Nueva sucursal</button>}
          </div>
        )}
      </section>


      {modalEscritorio}

      <ModalConfirmacion
        open={!!sucursalToDelete}
        onOpenChange={(open) => !open && setSucursalToDelete(null)}
        tipo="destructivo"
        swalTipo="error"
        titulo="¿Eliminar sucursal?"
        subtitulo={`Esta acción es definitiva. Se borrarán permanentemente todos los datos de "${sucursalToDelete?.nombre || ''}", incluyendo inventarios, ventas y personal.`}
        textoCancelar="Volver"
        textoConfirmar="Sí, eliminar todo"
        iconoConfirmar={Trash2}
        procesando={loading}
        onConfirmar={handleDeleteSucursal}
      />

      <BotonVolverArriba threshold={150} />
    </div>
  )
}
