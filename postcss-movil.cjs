/**
 * Un teléfono o plegable girado pasa de 768px de ancho, pero sigue siendo la vista móvil.
 * Aquí se ajustan todas las reglas de 768px (Tailwind `md:`/`max-md:` y los .css) a la condición de
 * src/lib/pantalla-movil.json, la misma que usa `CONSULTA_MOVIL` en src/hooks/use-mobile.tsx.
 *
 * El límite es igual para ancho y alto a propósito: al girar, Android actualiza la ventana antes que la
 * pantalla, y una condición que dependa de la orientación dejaba a veces la vista de escritorio.
 */
const { girada } = require('./src/lib/pantalla-movil.json');

const ESCRITORIO = /\(min-width:\s*768px\)/;
const MOVIL = /not all and \(min-width:\s*768px\)|\(max-width:\s*767px\)/;
// Lo contrario de `girada`, sin `not (...)` porque los navegadores viejos no lo entienden.
const NO_GIRADA = ['(pointer: fine)', '(pointer: none)', '(min-device-width: 1000px)', '(min-device-height: 1000px)'];

const ajustar = (consulta) =>
  consulta.split(',').map((c) => c.trim()).flatMap((c) => {
    if (MOVIL.test(c)) return [c, c.replace(MOVIL, girada)];
    if (ESCRITORIO.test(c)) return NO_GIRADA.map((n) => `${c} and ${n}`);
    return [c];
  }).join(', ');

module.exports = () => ({
  postcssPlugin: 'pantalla-movil',
  Once(root) {
    root.walkAtRules('media', (r) => { r.params = ajustar(r.params); });
    // Letra en rem: las clases `text-[14px]` no cambiaban con «Tamaño de fuente» ni con la letra grande del navegador.
    root.walkDecls(/^(font-size|line-height)$/, (d) => {
      d.value = d.value.replace(/^([\d.]+)px$/, (_, n) => `${n / 16}rem`);
    });
  },
});
module.exports.postcss = true;
