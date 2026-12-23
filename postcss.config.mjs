/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    // Ruta completa: el servidor de desarrollo (Turbopack) no resuelve las relativas.
    [`${process.cwd()}/postcss-movil.cjs`]: {},
  },
};

export default config;
