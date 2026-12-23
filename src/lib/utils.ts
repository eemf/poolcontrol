import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Texto de un monto mientras se escribe: solo dígitos y un punto. La coma vale como punto («125,50»), salvo en «1,250.50», donde separa miles. */
export function limpiarMonto(t: string) {
  const s = t.includes(',') && t.includes('.') && t.lastIndexOf('.') > t.lastIndexOf(',') ? t.replace(/,/g, '') : t.replace(/,/g, '.');
  const [entero, ...resto] = s.replace(/[^\d.]/g, '').split('.');
  return resto.length ? `${entero}.${resto.join('')}` : entero;
}
