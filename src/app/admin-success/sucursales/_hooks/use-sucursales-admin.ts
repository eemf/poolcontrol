'use client'

import { useState, useEffect, useMemo, FormEvent } from "react"
import {
  LayoutGrid, ShoppingCart, Dices, Truck, Scale, Zap, MonitorCheck,
  Boxes, DollarSign, PiggyBank, BookUser, CalendarDays, Calendar,
  Settings, Contact, Package, Ghost, ShieldCheck, HandCoins, Eraser, Percent
} from "lucide-react"
import { useFirebase, useUser, useCollection, useMemoFirebase } from "@/firebase"
import { initiateAnonymousSignIn } from "@/firebase/non-blocking-login"
import { collection, doc, setDoc, deleteDoc, query, orderBy, runTransaction } from "firebase/firestore"
import { useRouter } from "next/navigation"

export const FEATURE_GROUPS = [
  {
    name: "Módulos Base",
    features: [
      { id: 'mesas', label: 'Control de Mesas', icon: LayoutGrid },
      { id: 'ventas', label: 'Punto de Venta', icon: ShoppingCart },
      { id: 'ventasRapidas', label: 'Ventas Rápidas (Comandos)', icon: Zap },
      { id: 'cierreCaja', label: 'Cierre de Caja', icon: Scale },
      { id: 'compras', label: 'Compras', icon: Truck },
      { id: 'tragamonedas', label: 'Tragamonedas (Operación)', icon: Dices },
    ]
  },
  {
    name: "Reportes",
    features: [
      { id: 'repMonitoreo', label: 'Monitoreo Integral', icon: MonitorCheck },
      { id: 'repControlPagos', label: 'Control de Pagos', icon: HandCoins },
      { id: 'repAuditoria', label: 'Auditoría', icon: ShieldCheck },
      { id: 'repEliminarRango', label: 'Eliminar por Rango de Fecha', icon: Eraser },
    ]
  },
  {
    name: "Administración",
    features: [
      { id: 'adminInventario', label: 'Inventario (Admin)', icon: Boxes },
      { id: 'adminGastos', label: 'Gastos', icon: DollarSign },
      { id: 'adminCuadreTraga', label: 'Cuadre Tragamonedas', icon: PiggyBank },
      { id: 'adminCuentas', label: 'Cuentas Financieras', icon: BookUser },
      { id: 'adminCuadreSemanal', label: 'Cuadre Semanal', icon: CalendarDays },
      { id: 'adminCuadreMensual', label: 'Cuadre Mensual', icon: Calendar },
    ]
  },
  {
    name: "Configuraciones y Mantenimiento",
    features: [
      { id: 'configMesas', label: 'Config. Mesas', icon: Settings },
      { id: 'configTragamonedas', label: 'Config. Tragamonedas', icon: Dices },
      { id: 'mantClientes', label: 'Mantenimiento Clientes', icon: Contact },
      { id: 'mantProductos', label: 'Mantenimiento Productos', icon: Package },
      { id: 'mantProductosVirt', label: 'Mantenimiento Prod. Virtuales', icon: Ghost },
      { id: 'mantPromociones', label: 'Gestión de Promociones', icon: Percent },
      { id: 'mantRoles', label: 'Mantenimiento Roles', icon: ShieldCheck },
    ]
  }
];

export const ALL_FEATURES = FEATURE_GROUPS.flatMap(g => g.features);

export type SucursalAdmin = {
  idSucursal: number;
  nombre: string;
  direccion?: string;
  features?: { [key: string]: boolean };
};

export type SucursalConDocId = SucursalAdmin & { docId: string };

export function useSucursalesAdmin() {
  const [isMounted, setIsMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sucursalToDelete, setSucursalToDelete] = useState<SucursalConDocId | null>(null);
  const [editingSucursal, setEditingSucursal] = useState<SucursalConDocId | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);

  const { auth, firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const defaultFeatures = useMemo(
    () => ALL_FEATURES.reduce((acc, f) => ({ ...acc, [f.id]: true }), {} as { [key: string]: boolean }),
    []
  );

  const [formState, setFormState] = useState({
    nombre: '',
    direccion: '',
    features: ALL_FEATURES.reduce((acc, f) => ({ ...acc, [f.id]: true }), {} as { [key: string]: boolean }),
  });

  const sucursalQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'sucursales'), orderBy("idSucursal", "asc"));
  }, [firestore, user]);

  const { data: sucursales, isLoading: isLoadingSucursales, error } = useCollection<SucursalAdmin>(sucursalQuery);

  const resetForm = () => {
    setFormState({
      nombre: '',
      direccion: '',
      features: { ...defaultFeatures },
    });
    setEditingSucursal(null);
  };

  useEffect(() => {
    if (editingSucursal) {
      setFormState({
        nombre: editingSucursal.nombre,
        direccion: editingSucursal.direccion || '',
        // Un módulo sin valor guardado cuenta como encendido (así lo lee toda la app): se rellena antes de mostrarlo.
        features: { ...defaultFeatures, ...editingSucursal.features },
      });
    } else {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingSucursal]);

  useEffect(() => {
    setIsMounted(true);
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  const handleOpenModal = (sucursal: SucursalConDocId | null) => {
    setEditingSucursal(sucursal);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingSucursal(null);
    setIsModalOpen(false);
    resetForm();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firestore || !user || !formState.nombre) return;
    setLoading(true);

    try {
      if (editingSucursal) {
        const dataToUpdate: Partial<SucursalAdmin> = {
          nombre: formState.nombre,
          direccion: formState.direccion,
          features: formState.features,
        };
        const sucursalRef = doc(firestore, 'sucursales', editingSucursal.docId);
        await setDoc(sucursalRef, dataToUpdate, { merge: true });
      } else {
        await runTransaction(firestore, async (transaction) => {
          const correlativoRef = doc(firestore, "correlativos", "sucursales");
          const correlativoDoc = await transaction.get(correlativoRef);

          let nuevoCorrelativo = 1;
          if (correlativoDoc.exists() && correlativoDoc.data()?.correlativo) {
            nuevoCorrelativo = correlativoDoc.data().correlativo + 1;
          }

          const nuevaSucursalRef = doc(firestore, 'sucursales', nuevoCorrelativo.toString());
          const finalData: SucursalAdmin = {
            idSucursal: nuevoCorrelativo,
            nombre: formState.nombre,
            direccion: formState.direccion,
            features: formState.features,
          };

          transaction.set(nuevaSucursalRef, finalData);
          transaction.set(correlativoRef, { correlativo: nuevoCorrelativo });
        });
      }
      handleCloseModal();
    } catch (err) {
      console.error("Error guardando sucursal:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSucursal = async () => {
    if (!firestore || !sucursalToDelete) return;
    setLoading(true);
    const sucursalRef = doc(firestore, 'sucursales', sucursalToDelete.docId);
    try {
      await deleteDoc(sucursalRef);
    } catch (err) {
      console.error("Error eliminando sucursal:", err);
    } finally {
      setLoading(false);
      setSucursalToDelete(null);
    }
  };

  const handleLoginAsSucursal = (sucursal: SucursalConDocId) => {
    localStorage.setItem('selectedSucursalId', sucursal.docId);
    router.push('/dashboard');
  };

  const sucursalesConDocId = useMemo((): SucursalConDocId[] => {
    return (sucursales || []).map((s) => ({
      ...s,
      docId: s.id,
    }));
  }, [sucursales]);

  const conteos = useMemo(() => ({
    todas: sucursalesConDocId.length,
  }), [sucursalesConDocId]);

  const filteredSucursales = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return sucursalesConDocId.filter((s) => {
      if (!term) return true;
      return (
        (s.nombre || '').toLowerCase().includes(term) ||
        (s.direccion || '').toLowerCase().includes(term)
      );
    });
  }, [sucursalesConDocId, searchTerm]);

  const hasPermissionError = Boolean(error && error.message.includes("Missing or insufficient permissions"));

  return {
    isMounted,
    isLoading: isLoadingSucursales || isUserLoading,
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
  };
}

