import type { Metadata, Viewport } from 'next';
import './globals.css';
import './movil-oscuro.css';
import { Toaster } from "@/components/ui/toaster"
import { FirebaseClientProvider } from '@/firebase';
import { ThemeProvider } from '@/context/theme-provider';
import { MobileKeyboardHandler, UserFontScaleSync } from '@/components/comunes';

export const metadata: Metadata = {
  title: 'Pool Control 2.0',
  description: 'Manage your pool hall with ease.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Pool Control',
  },
  icons: {
    apple: '/icons/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  // La app se dibuja también detrás de la barra de navegación de Android: ahí se ve el color de la barra inferior
  // de la app (azul en claro, oscuro en modo oscuro). Las barras ya dejan su espacio con env(safe-area-inset-bottom).
  viewportFit: 'cover',
  // El color de las barras de Android (theme-color) se pone en el <head> de abajo: cambia con el modo oscuro.
  // El teclado se pone encima de la app en vez de achicarla: la barra inferior queda quieta debajo de él.
  // Las hojas siguen sobre el teclado porque se colocan con el área visible (--app-vv-height, dialog.tsx).
  interactiveWidget: 'resizes-visual',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#14284B" suppressHydrationWarning />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var raw=localStorage.getItem('poolcontrol_device_font_scale');if(raw){var n=Number(raw);if(Number.isFinite(n)){var c=Math.min(130,Math.max(90,Math.round(n)));document.documentElement.style.fontSize=Math.round((16*c)/100)+'px';}}}catch(e){}try{if(localStorage.getItem('poolcontrol_tema_movil')==='oscuro'){document.documentElement.classList.add('movil-oscuro');var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#121212');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <FirebaseClientProvider>
            {children}
            <MobileKeyboardHandler />
            <UserFontScaleSync />
          </FirebaseClientProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
