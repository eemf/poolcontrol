/**
 * Estilo único del teléfono para campos y contenedores, para que todas las pantallas y hojas se vean iguales.
 *
 * Regla:
 * - Páginas y hojas tienen fondo blanco.
 * - Datos de solo lectura (detalles, listas para elegir, resúmenes, notas) van SIN contenedor:
 *   filas planas con línea divisoria (LISTA) y un título gris arriba de cada sección.
 * - Solo los controles que se tocan o se escriben (montos, contadores, interruptores, opciones, acciones)
 *   van agrupados en una caja gris (GRUPO), igual que los campos (CAMPO).
 * - Los avisos usan una caja de color tenue (AVISO + tono).
 */
export const CAMPO = 'w-full h-12 rounded-full bg-[#F4F7FB] ring-inset px-4 text-[16px] outline-none focus:ring-2 focus:ring-[#0B7C77] placeholder:text-[#8A97AB] disabled:opacity-60';
export const CAMPO_LARGO = 'w-full rounded-2xl bg-[#F4F7FB] ring-inset px-4 py-3 text-[16px] outline-none resize-none focus:ring-2 focus:ring-[#0B7C77] placeholder:text-[#8A97AB]';
export const BUSCADOR = 'h-11 rounded-full bg-[#F4F7FB] ring-inset focus-within:ring-2 focus-within:ring-[#0B7C77] flex items-center gap-2 px-4';

/** Caja gris para controles agrupados (filas con montos, contadores, interruptores, opciones o acciones). */
export const GRUPO = 'rounded-2xl bg-[#F4F7FB] divide-y divide-white overflow-hidden';
/** Lista plana de datos o de opciones para elegir: sin caja, solo líneas; las filas no llevan margen lateral propio. */
export const LISTA = 'divide-y divide-[#EEF1F6] [&>*]:!px-0';
/** Nota u observación: texto simple bajo su título gris. */
export const NOTA = 'text-[15px] leading-snug whitespace-pre-line break-words';
/** Aviso con fondo de color tenue; se completa con un tono: AVISO_AMBAR, AVISO_VERDE o AVISO_ROJO. */
export const AVISO = 'rounded-2xl px-4 py-3 text-[14px] leading-snug flex items-start gap-2';
export const AVISO_AMBAR = 'bg-[#FDF0D8] text-[#8A5300]';
export const AVISO_VERDE = 'bg-[#E4F4EA] text-[#1F8A4C]';
export const AVISO_ROJO = 'bg-[#FBEAEA] text-[#C0392B]';
