export type TipoMovimientoPOS = 
  | 'venta_rapida'
  | 'venta_creada'
  | 'productos_agregados'
  | 'pago'
  | 'abono'
  | 'item_eliminado'
  | 'consumo_interno'
  | 'venta_anulada';

export interface ItemMovimientoPOS {
  nombre: string;
  cantidad: number;
  precioUnitario?: number;
  subtotal?: number;
  /** Pagos: total del producto en la cuenta, para ver si se pagó completo o solo una parte. */
  totalItem?: number;
  /** Pagos: lo que le quedó pendiente al producto después del pago (0 = pagado completo). */
  saldoItem?: number;
}

export interface MovimientoRecientePOS {
  id: string;
  tipo: TipoMovimientoPOS;
  titulo: string;
  descripcion: string;
  idVenta?: number | string;
  clienteNombre?: string;
  /** Para poner el nombre cuando el registro solo trae el ID (abonos de la versión de escritorio). */
  clienteId?: string;
  montoTotal?: number;
  metodoPago?: string;
  promocionNombre?: string;
  fecha: Date;
  usuarioNombre?: string;
  items?: ItemMovimientoPOS[];
  /** Documento de la cuenta, para consultar su saldo cuando el registro no lo guardó. */
  ventaDocId?: string;
  /** Traslado de cuenta entre sucursales: documento en `traslados_cuentas`. */
  trasladoId?: string;
  /** Pagos: total de la cuenta y lo que quedó pendiente después de este pago. */
  totalCuenta?: number;
  saldoRestante?: number;
}

