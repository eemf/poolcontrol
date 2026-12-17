import type { MetadataRoute } from 'next';

/**
 * Manifiesto PWA para que al instalar Pool Control en Android o iOS se abra en modo standalone
 * (pantalla completa sin barra de direcciones del navegador).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pool Control 2.0',
    short_name: 'Pool Control',
    description: 'Control operativo y financiero de salas de billar y juegos.',
    id: '/dashboard',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait',
    background_color: '#ffffff',
    // Color de la barra de botones de Android en la app instalada: es fijo (Chrome no lo cambia con el modo),
    // así que se usa el gris de la barra inferior oscura. La barra de arriba sí cambia con el modo (layout.tsx).
    theme_color: '#1e1e1e',
    lang: 'es',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      // Ícono adaptable de Android: la bola ocupa ~58 % para que, al recortarlo en círculo, se vea del tamaño de los demás.
      {
        src: '/icons/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
