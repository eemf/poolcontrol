import {
  AlertTriangle, ArrowLeftRight, Banknote, CheckCircle2, Info, KeyRound, Package, PiggyBank, ShoppingCart, Trash2, Truck, XCircle, type LucideIcon,
} from 'lucide-react';

type Variante = 'default' | 'destructive' | 'success' | 'warning' | 'info';
const sinAcentos = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Tema del aviso → icono (el primero que coincide gana).
const TEMAS: [RegExp, LucideIcon][] = [
  [/elimin|anulad|descartad|quitad|cancelad/, Trash2],
  [/traslad|despach/, ArrowLeftRight],
  [/pago|cobr|abono|credito|cortesia/, Banknote],
  [/venta|consumo/, ShoppingCart],
  [/compra|proveedor/, Truck],
  [/contrasena|sesion|autentic|pin\b|correo/, KeyRound],
  [/producto|inventario|revision|stock|existencia/, Package],
  [/cuadre|caja|base|extraccion|premio/, PiggyBank],
];
const ERROR = /error|no se pudo|fall/;
const ALERTA = /insuficiente|sin existencia|invalid|incomplet|falta|sin seleccion|sin productos|atencion|aviso|no autorizado|ya registrado/;
const EXITO = /exito|listo|pasad|guardad|agregad|cread|registrad|actualiz|procesad|restaurad|complet|cambiad|ajustad|inicializ|recibid|enviad|despachad|elimin|anulad|quitad|trasladad|realizad|cancelad|descartad/;

/** Tipo e icono de un aviso según lo que dice su título, para que cada mensaje se distinga de un vistazo. */
export function tipoAviso(titulo: unknown, variante?: Variante | null): { variante: Variante; Icono: LucideIcon } {
  const t = typeof titulo === 'string' ? sinAcentos(titulo) : '';
  let v: Variante = variante || 'default';
  if (v === 'default' && t) v = ERROR.test(t) ? 'destructive' : ALERTA.test(t) ? 'warning' : EXITO.test(t) ? 'success' : 'default';
  if (v === 'destructive') return { variante: v, Icono: XCircle };
  if (v === 'warning') return { variante: v, Icono: AlertTriangle };
  const tema = TEMAS.find(([re]) => re.test(t))?.[1];
  return { variante: v, Icono: tema ?? (v === 'success' ? CheckCircle2 : Info) };
}
