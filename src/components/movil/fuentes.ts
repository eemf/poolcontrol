// Tipografía del sistema de diseño de Dist. La Fe 2.0: Plus Jakarta Sans en títulos y texto.
// Se carga con <link> en app/layout.tsx (como Poppins) y no con next/font/google: Turbopack de Next 15.5 falla al
// compilar las URL nuevas de Google Fonts ("next/font/google queries have exactly one entry").
// La clase `fuente-texto` (globals.css) define --font-texto; se mantiene `.variable` para no tocar a quien la usa.
export const fuenteTexto = { variable: 'fuente-texto' };

/** Cifras grandes: extra negrita con interletrado cerrado. */
export const CIFRA = 'font-extrabold tracking-[-0.03em] tabular-nums';
/** Títulos de página (24px, negrita). */
export const TITULO = 'text-[24px] leading-[1.15] font-bold text-[#14284B]';
