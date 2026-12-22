
import { Timestamp } from 'firebase/firestore';

export interface UserAuthLookup {
  nombre: string;
  email: string;
  rol: string;
  sucursalId: string;
  accesoGlobal?: boolean;
  sucursalesPermitidas?: string[]; // IDs de las sucursales que este usuario puede ver/cambiar
}

export interface Suscripcion {
  plan: 'Básico' | 'Premium' | 'Pro';
  estado: 'activo' | 'vencido' | 'suspendido';
  motivoSuspension?: 'administrativo' | 'tecnico';
  fechaInicio: Timestamp;
  fechaVencimiento: Timestamp;
  ciclo: 'Mensual' | 'Anual';
  montoAcordado: number;
  ultimoPago?: Timestamp | null;
}

export interface PagoSuscripcion {
  id: string;
  idPago: number;
  fecha: Timestamp;
  monto: number;
  metodo: string;
  meses: number;
  planAlMomento: string;
  vencimientoPrevio: Timestamp;
  vencimientoNuevo: Timestamp;
  usuarioId: string;
}

export interface Sucursal {
  id: string;
  idSucursal: number;
  nombre: string;
  direccion?: string;
  features?: { [key: string]: boolean };
  suscripcion?: Suscripcion;
}

export interface Producto {
  id: string;
  idProducto: number;
  nombre: string;
  codigoBusqueda?: string;
  busquedaTokens?: string[];
  precioCompra: number;
  precioVenta: number;
  existencia: number;
  existenciaMinima?: number;
  preparaciones?: Preparacion[];
  ubicacion?: string;
  esVirtual?: boolean; // Los productos virtuales (monedas) llegan mezclados en algunas listas.
}

export interface ProductoVirtual {
  id: string;
  idProductoVirtual: number;
  nombre: string;
  codigoBusqueda?: string;
  precioVenta: number;
  categoria?: string;
  existencia: number;
  incluirEnPOS: boolean;
  incluirEnCompras: boolean;
}

export interface Preparacion {
  nombre: string;
  precioVenta: number;
  ingredientes: Ingrediente[];
}

export interface Ingrediente {
  productoId: string;
  cantidad: number;
  nombreProducto?: string; // Se guarda al armar la preparación para mostrarlo sin buscar el producto.
}

export interface Cliente {
  id: string;
  idcliente: number;
  nombre: string;
  tipoCliente: 'Cliente' | 'Proveedor' | 'Ambos';
  telefono?: string;
  permiteConsumoInterno?: boolean;
  pinConsumoInterno?: string;
  consumoInterno?: boolean;
  permiteCredito?: boolean;
}

export type TipoPromocion = 'nxm' | 'precio_especial' | 'combo' | 'porcentaje';

export interface VigenciaPromocion {
  fechaInicio?: Timestamp | string;
  fechaFin?: Timestamp | string;
  diasSemana?: number[]; // 0 (Dom) - 6 (Sáb)
  horaInicio?: string;   // "HH:mm"
  horaFin?: string;      // "HH:mm"
}

export interface Promocion {
  id: string;
  idPromocion: number;
  sucursalId: string;
  nombre: string;
  descripcion?: string;
  tipo: TipoPromocion;
  activa: boolean;
  // Reglas según tipo
  cantidadLleva?: number;       // nxm (ej. 2)
  cantidadPaga?: number;        // nxm (ej. 1)
  combinable?: boolean;         // nxm: permite combinar distintos productos de la promo
  precioPromocion?: number;     // precio_especial (ej. Q10.00 en lugar de Q12.00)
  cantidadRequerida?: number;   // combo (ej. 2 unidades)
  precioPaquete?: number;       // combo (ej. Q20.00)
  porcentajeDescuento?: number; // porcentaje (ej. 15)
  // Productos a los que aplica
  productosIds: string[];
  vigencia?: VigenciaPromocion;
  fechaCreacion?: Timestamp;
  fechaActualizacion?: Timestamp;
}

export interface DetalleVenta {
  idDetalle: number;
  idProducto: string;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  precioOriginal?: number;
  subtotal: number;
  saldo: number;
  pagadoEfectivo: number;
  pagadoTarjeta: number;
  metodoPago: 'Efectivo' | 'Tarjeta' | 'Mixto' | 'Consumo Interno' | null;
  estado: 'Pagada' | 'Pendiente de pago';
  fechaAgregado: string | Date | Timestamp;
  ingredientesConsumidos?: { productoId: string; cantidad: number }[];
  esVirtual?: boolean;
  esTrasladoCuenta?: boolean;
  trasladoCuentaId?: string;
  sucursalOrigenNombre?: string;
  promocionAplicada?: {
    id: string;
    nombre: string;
    tipo: TipoPromocion;
    descuento: number;
  };
  metadata?: {
    tipo?: 'alquiler' | 'ajuste' | 'consumo';
    modo?: 'libre' | 'definido';
    horaInicio?: any;
    horaFin?: any;
    pagadoContado?: boolean;
  };
}

export type EstadoCompra = "Pendiente" | "Pagado";

export interface Compra {
  id: string;
  idCompra: number;
  sucursalId: string;
  fecha: Timestamp;
  proveedorId?: string;
  proveedorNombre?: string;
  items: ItemCompra[];
  montoTotal: number;
  usuarioId: string;
  estado: EstadoCompra;
}

export interface ItemCompra {
  tipo: 'producto' | 'gasto';
  productoId?: string;
  nombreProducto: string;
  cantidad: number;
  costoUnitario: number;
}

export type EstadoTraslado = 'en_transito' | 'recibido' | 'cancelado';

export interface ItemTraslado {
  productoOrigenId: string;
  productoDestinoId?: string;
  nombreProducto: string;
  nombreProductoDestino?: string;
  cantidad: number;
  costoUnitario: number;
  costoTotal: number;
  precioVenta?: number;
}

export interface TrasladoInterSucursal {
  id: string;
  idTraslado: number;
  sucursalOrigenId: string;
  sucursalOrigenNombre: string;
  sucursalDestinoId: string;
  sucursalDestinoNombre: string;
  sucursalesIds: string[]; // [origenId, destinoId] para consultas array-contains eficientes
  fechaEnvio: Timestamp;
  fechaRecepcion?: Timestamp;
  usuarioEnvioId: string;
  usuarioEnvioNombre?: string;
  usuarioRecepcionId?: string;
  usuarioRecepcionNombre?: string;
  estado: EstadoTraslado;
  items: ItemTraslado[];
  costoTotalTraslado: number;
  cantidadTotalItems: number;
  observacionesEnvio?: string;
  observacionesRecepcion?: string;
  idCompraGeneradaDestino?: string;
  estadoLiquidacion?: 'pendiente' | 'liquidado';
}

export interface Venta {
  id: string; // Document ID
  idVenta: number;
  sucursalId: string;
  fecha: string | Date | Timestamp;
  fechaUltimoPago?: Timestamp;
  clienteId: string;
  nombreCliente: string;
  total: number;
  saldo: number;
  tipoVenta: 'Rapida' | 'POS';
  metodoPago: 'Efectivo' | 'Tarjeta' | 'Mixto' | 'Consumo Interno' | null;
  estado: 'Pagada' | 'Pendiente de pago' | 'credito';
  fueCredito?: boolean;
  esTrasladoCuenta?: boolean;
  trasladoCuentaId?: string;
  sucursalOrigenId?: string;
  sucursalOrigenNombre?: string;
  sucursalDestinoId?: string;
  sucursalDestinoNombre?: string;
  montoTrasladoPendiente?: number;
  detalles: DetalleVenta[];
}

export interface Pago {
  id: string; // Document ID
  idPago: number;
  sucursalId: string;
  fecha: Timestamp;
  idVenta: number;
  ventaDocId: string;
  clienteNombre: string;
  montoTotalPagado: number;
  ventaTotal: number;
  metodoPago: 'Efectivo' | 'Tarjeta' | 'Consumo Interno';
  usuarioId: string;
  itemsSaldados: {
    idDetalle: number;
    nombreProducto: string;
    montoAplicado: number;
    subtotalItem?: number;
    esVirtual?: boolean;
  esTrasladoCuenta?: boolean;
  trasladoCuentaId?: string;
  sucursalOrigenNombre?: string;
    cantidad?: number;
    idProducto?: string;
    idVenta?: number;
  }[];
  grupoPagoId?: string;
  totalOperacion?: number;
  trasladoCuentaId?: string;
  sucursalBeneficiariaId?: string;
}

export interface TrasladoCuentaInterSucursal {
  id: string;
  idTrasladoCuenta: number;
  sucursalOrigenId: string;
  sucursalOrigenNombre: string;
  sucursalDestinoId: string;
  sucursalDestinoNombre: string;
  sucursalesIds: string[];
  ventaOrigenDocId: string;
  idVentaOrigen: number;
  clienteOrigenId: string;
  clienteOrigenNombre: string;
  ventaDestinoDocId: string;
  idVentaDestino: number;
  clienteDestinoId: string;
  clienteDestinoNombre: string;
  montoTrasladado: number;
  montoPagadoEnDestino: number;
  montoLiquidadoIngresoOrigen: number;
  montoLiquidadoEgresoDestino: number;
  estadoCobro: 'pendiente' | 'parcial' | 'pagado';
  estadoIngresoOrigen: 'sin_pagos' | 'pendiente' | 'liquidado';
  estadoEgresoDestino: 'sin_pagos' | 'pendiente' | 'liquidado';
  detallesSnapshot: DetalleVenta[];
  fechaTraslado: Timestamp;
  usuarioTrasladoId: string;
}

export interface CierreCaja {
    id: string; // Document ID
    idCuadre: number;
    sucursalId: string;
    fecha: Timestamp;
    inicioDelPeriodo: Timestamp;
    efectivoInicial: number;
    totalIngresoMesas: number;
    totalVentaMonedas: number;
    totalVentaConsumo: number;
    pagosTarjeta: number;
    efectivoEsperado: number;
    efectivoFinalContado: number;
    diferencia: number;
    totalLiquidado: number;
    cajaSiguienteTurno: number;
    observaciones: string;
    estadoEfectivo: 'procesado' | 'pendiente';
    estadoTarjeta?: 'procesado' | 'pendiente';
    snapshotMonedas: {
        existencia: number;
        existenciaAlInicio: number;
        totalMonedasNetoPeriodo: number;
        efectivoAcumulado: number;
    };
    usuarioId?: string;
    usuarioNombre?: string;
    usuarioEmail?: string;
}

export interface Gasto {
  id: string; // Document ID
  idGasto: number;
  sucursalId: string;
  fecha: Timestamp;
  descripcion: string;
  monto: number;
  categoria?: string;
  usuarioId: string;
  estado: 'pendiente' | 'processed';
}


export interface Generales {
    totalEfectivo: number;
    efectivoInicial: number;
    totalMesas: number;
    totalVentasTarjeta: number;
    totalVentasMonedas: number;
    fechaInicioPeriodo: Timestamp;
    monedasIniciales?: number;
    monedasTurnoAbierto?: number;
    efectivoAcumuladoMonedas?: number;
    acumuladoMonedasTarjeta?: number;
    acumuladoMonedasTraslado?: number;
    totalMonedasCredito?: number;
    totalMonedasTarjeta?: number;
    fechacuadretragamonedas?: Timestamp;
    porcentajetragamonedas?: number;
}

export interface GeneralesTragamonedas {
  id: string;
  idTragamonedas: string;
  nombre: string;
  totalPremios: number;
  totalExtraccion: number;
  totalDeuda: number;
  totalBase: number;
  fechaActualizacion: Timestamp;
}

export interface HistorialTragamonedas {
    id: string;
    maquinaId: string;
    sucursalId: string;
    fecha: Timestamp;
    tipo: 'premio_total' | 'premio_parcial' | 'base' | 'extraccion';
    monto: number;
    descripcion: string;
    metadata?: any;
    anulado?: boolean;
}

export interface CuadreTragamonedas {
    id: string;
    idCuadre: number;
    fecha: Timestamp;
    estado: 'pendiente' | 'procesado';
    gananciaATrasladar: number;
    observaciones: string;
    maquinas: any[];
    resumen: any;
    existenciaSiguiente: number;
    efectivoAcumuladoSiguiente: number;
}


export interface Mesa {
  id: string;
  numeroMesa: number;
  tipoDeMesa: "Carambola" | "Billar Pool" | "Consola";
  tarifaId: string;
  estado: "disponible" | "ocupado" | "mantenimiento";
  horaInicio?: Timestamp | null;
  horaFin?: Timestamp | null;
  tiempoDefinido?: number; // en segundos
  modoJuego?: "libre" | "definido" | null;
  alquilerPagado?: boolean;
  alarmaAck?: boolean;
  montoACobrar?: number | null;
  clienteId?: string | null;
  nombreCliente?: string | null;
  consumos?: any[];
  ajustesDeTiempo?: any[];
  tiempoTranscurrido?: number; 
  costo?: number;
  numControles?: number;
  /** Guantes entregados en la sesión de una mesa de billar. */
  numGuantes?: number;
  idVentaPrepagada?: string | null;
}

export interface Rol {
  idRol: number;
  nombre: string;
  descripcion?: string;
  permisos: string[];
}

export interface UsuarioSucursal {
  authUid: string;
  nombre: string;
  email: string;
  rol?: string;
  sucursalId?: string;
  roles: string[]; // Array de IDs de roles
  permisosExtra?: string[];
  accesoGlobal?: boolean;
  sucursalesPermitidas?: string[]; // IDs de las sucursales que este usuario puede ver/cambiar
}

// Este tipo es para el estado de caja que se lee en el frontend
export interface EstadoCaja extends Generales {
    ExistenciaMonedas?: number;
}

export interface Cuenta {
    id: string;
    idCuenta: number;
    nombre: string;
    tipo: 'Efectivo' | 'Bancaria';
    saldo: number;
}

export interface Tarifa {
  id: string;
  idTarifa: number;
  nombre: string;
  tipoDeMesa: "Carambola" | "Billar Pool" | "Consola";
  tipoDeCalculo: "Por minuto" | "Por intervalo";
  costoPorMinuto?: number;
  intervalos?: Intervalo[];
  esDefault?: boolean;
  controlesBase?: number;
  costoControlExtra?: number; // Costo por hora por control adicional
}

export interface Intervalo {
  duracionMinutos: number;
  precio: number;
}

export interface DetalleAjusteInventario {
  productoId: string;
  nombreProducto: string;
  existenciaSistema: number;
  existenciaFisica: number;
  diferencia: number;
}

export interface AjusteInventario {
  id: string;
  idAjuste: number;
  fecha: Timestamp;
  usuarioId: string;
  observaciones: string;
  detalles: DetalleAjusteInventario[];
}

export interface CuadreSemanal {
  id: string;
  idCuadreSemanal: number;
  fecha: Timestamp;
  usuarioId: string;
  resumen: {
    totalIngresosEfectivo: number;
    totalIngresosTarjeta: number;
    totalIngresosTragamonedas: number;
    totalIngresosTraslados?: number;
    totalIngresosTrasladosCuentas?: number;
    totalEgresosTrasladosCuentas?: number;
    totalCompras: number;
    totalGastos: number;
    balanceNetoCalculado: number;
    balanceLiquidado: number;
  };
  cuentas: {
    origenId: string;
    origenNombre: string;
    destinoId: string;
    destinoNombre: string;
  };
  idsProcesados: {
    ingresosEfectivo: string[];
    ingresosTarjeta: string[];
    ingresosTragamonedas: string[];
    ingresosTraslados?: string[];
    ingresosTrasladosCuentas?: string[];
    egresosTrasladosCuentas?: string[];
    compras: string[];
    gastos: string[];
  };
  observaciones: string;
  estadoMensual: 'pendiente' | 'procesado';
}

export interface CuadreMensual {
  id: string;
  idCuadreMensual: number;
  fecha: Timestamp;
  usuarioId: string;
  resumen: {
    totalIngresosEfectivo: number;
    totalIngresosTarjeta: number;
    totalIngresosTragamonedas?: number;
    totalCompras: number;
    totalGastos: number;
    balanceNetoCalculado: number;
    balanceLiquidado: number;
  };
  cuentas: {
    origenId: string;
    origenNombre: string;
    destinoId: string;
    destinoNombre: string;
  };
  idsCuadresProcesados: string[];
  observaciones: string;
  mesCorrespondiente?: string; // ej: "2026-09"
  fechaPeriodo?: Timestamp;
}

export interface HistorialInventario {
  id: string;
  idHistorial: number;
  sucursalId: string;
  fecha: Timestamp;
  productoId: string;
  nombreProducto: string;
  tipoMovimiento: "Venta" | "Compra" | "Ajuste" | "Venta Anulada" | "Producto Eliminado" | string;
  cantidad: number; // Negativo para salidas, positivo para entradas
  existenciaAnterior: number;
  existenciaNueva: number;
  referencia: string; // ej: "Venta #123", "Compra #45", "Ajuste #10"
  usuarioId: string;
  verificado?: boolean; // Nuevo campo para auditoría visual de éxito
}

export type CategoriaAuditoria = 
  | 'ventas' | 'mesas' | 'caja' | 'compras' | 'inventario' | 'catalogo'
  | 'VENTAS' | 'MESAS' | 'CAJA' | 'COMPRAS' | 'INVENTARIO' | 'CATALOGO';

export type AccionAuditoria = 
  | 'venta_guardada' | 'venta_anulada' | 'producto_agregado' | 'producto_eliminado'
  | 'pago_recibido' | 'abono_registrado' | 'credito_otorgado'
  | 'mesa_iniciada' | 'mesa_cobrada' | 'mesa_trasladada' | 'mesa_tiempo_ajustado' | 'mesa_consumo_agregado' | 'mesa_consumo_eliminado'
  | 'cierre_caja' | 'apertura_caja' | 'compra_registrada'
  | 'ajuste_inventario' | 'producto_creado' | 'producto_editado' | 'producto_eliminado_catalogo'
  | 'VENTA_CREAR' | 'VENTA_EDITAR' | 'VENTA_ELIMINAR_PRODUCTO' | 'VENTA_ANULAR' | 'VENTA_PAGAR' | 'VENTA_ABONAR' | 'VENTA_RAPIDA' | 'VENTA_EDITAR_DESCARTAR'
  | (string & {});

export interface RegistroAuditoria {
  id?: string;
  sucursalId: string;
  fecha: Timestamp | Date;
  usuarioId: string;
  usuarioNombre: string;
  usuarioEmail?: string;
  usuarioRol?: string;
  nombreEquipo?: string;
  tipoDispositivo?: 'computadora' | 'tablet' | 'telefono';
  detallesDispositivo?: {
    so?: string;
    navegador?: string;
    modelo?: string;
    resolucion?: string;
  };
  categoria: CategoriaAuditoria;
  accion: AccionAuditoria;
  titulo: string;
  descripcion: string;
  detalles?: Record<string, any>;
}
