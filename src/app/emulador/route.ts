import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Emulador de teléfono y escritorio copiado de Dist. La Fe 2.0. Solo en desarrollo.
export async function GET() {
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const html = await readFile(path.join(process.cwd(), 'src/app/emulador/emulador.html'), 'utf-8');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

