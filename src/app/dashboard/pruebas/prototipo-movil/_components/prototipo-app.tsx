'use client';

import React, { useState } from 'react';
import {
  BatteryFull, Boxes, Check, Contact, LayoutDashboard, Menu, Scale, Settings, Signal, Wallet, Wifi, X, Zap, type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { analizarComando } from '@/lib/utils/analizar-comando';
import { pantallaPorId } from './pantallas-datos';
import { Buscador, Fila, Grupo } from '@/components/movil/kit-movil';
import { PantallaInicio, PantallaSala } from './pantallas-operacion';
import { PantallaPos, PantallaTraga, PRODUCTOS } from './pantallas-caja';
import { CIFRA, fuenteTexto, TITULO } from '@/components/movil/fuentes';

const VISTAS = { inicio: PantallaInicio, sala: PantallaSala, pos: PantallaPos, traga: PantallaTraga };
const SUBTITULOS: Record<string, string> = {
  inicio: 'Caja, mesas y avisos del turno',
  sala: 'Mesas de billar y consolas en vivo',
  pos: 'Ventas, cuentas abiertas y créditos',
  traga: 'Premios, bases y extracciones del turno',
};
const EJEMPLOS = ['2*cerveza', '3*coca*p1', 'michelada', '-20'];

/** Interpreta el comando con el mismo analizador de la app y busca el producto en el catálogo de ejemplo. */
function interpretar(texto: string) {
  if (!texto.trim()) return null;
  try {
    const c = analizarComando(texto.trim());
    const nombre = c.nombreProducto === 'moneda-virtual' ? 'monedas' : c.nombreProducto;
    const producto = PRODUCTOS.find((p) => p.n.toLowerCase().includes(nombre));
    if (!producto) return { error: `No hay un producto que se llame “${nombre}”.` };
    if (producto.s < c.cantidad) return { error: `Solo quedan ${producto.s} de ${producto.n}.` };
    return { producto, cantidad: c.cantidad, prep: c.indicePreparacion, total: producto.p * c.cantidad };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/**
 * Prototipo con el estilo de Dist. La Fe 2.0 en un Galaxy Z Fold8 Ultra (pantalla exterior).
 * Barra inferior: Sala, Ventas, venta rápida (botón central), Tragamonedas y Más.
 */
export function PrototipoApp({ pantallaId, onNavegar }: { pantallaId: string; onNavegar: (id: string) => void }) {
  const [hoja, setHoja] = useState<'rapida' | 'mas' | null>(null);
  const [comando, setComando] = useState('');
  const [vendido, setVendido] = useState<string | null>(null);
  const pantalla = pantallaPorId(pantallaId);
  const Vista = VISTAS[pantalla.id];
  const ir = (id: string) => { setHoja(null); onNavegar(id); };
  const lectura = interpretar(comando);

  const vender = () => {
    if (!lectura || 'error' in lectura) return;
    setVendido(`${lectura.cantidad} × ${lectura.producto.n}, Q${lectura.total.toFixed(2)}`);
    setComando('');
    setTimeout(() => setVendido(null), 2500);
  };

  const pestana = (id: string, etiqueta: string, Icono: LucideIcon, activa: boolean, onClick: () => void) => (
    <button key={id} onClick={onClick} className={cn('flex flex-col items-center gap-1 pt-1 transition-colors', activa ? 'text-[#2DD4BF]' : 'text-[#A9B8D0]')}>
      <Icono className="h-[22px] w-[22px]" strokeWidth={activa ? 2.2 : 1.8} />
      <span className={cn('text-[11px] leading-tight', activa ? 'font-bold' : 'font-medium')}>{etiqueta}</span>
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[384px] rounded-[36px] bg-[#0F1726] p-[7px] shadow-[0_20px_50px_rgba(20,40,75,0.25)]">
      <div
        style={{ fontFamily: 'var(--font-texto)' }}
        className={cn(fuenteTexto.variable, 'relative h-[850px] rounded-[29px] bg-[#F4F7FB] overflow-hidden flex flex-col antialiased text-[#14284B]')}
      >
        {/* Barra de estado de Android con cámara perforada (Fold8 Ultra) */}
        <div className="h-9 shrink-0 flex items-center justify-between px-6 text-[12px] font-bold relative z-20">
          <span className="tabular-nums">21:41</span>
          <span className="absolute left-1/2 -translate-x-1/2 top-2.5 h-3.5 w-3.5 rounded-full bg-[#0A0A0A]" />
          <span className="flex items-center gap-1"><Wifi className="h-3.5 w-3.5" strokeWidth={2.5} /><Signal className="h-3.5 w-3.5" strokeWidth={2.5} /><BatteryFull className="h-4 w-4" />86%</span>
        </div>

        <main key={pantalla.id} className="flex-1 overflow-y-auto hide-scrollbar px-4 pt-1 pb-32 space-y-3.5">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <h1 className={TITULO}>{pantalla.titulo}</h1>
              <p className="text-[13px] text-[#5A6B85] mt-0.5 truncate">{SUBTITULOS[pantalla.id]}</p>
            </div>
            <span className="h-10 w-10 shrink-0 rounded-full bg-[#14284B] text-white text-[14px] font-extrabold flex items-center justify-center">AD</span>
          </div>
          <Buscador placeholder="Buscar mesa, producto o cliente" />
          <Vista ir={ir} />
        </main>

        {/* Hojas inferiores: venta rápida y Más */}
        {hoja && (
          <div className="absolute inset-0 z-30 bg-[#060E1C]/40 backdrop-blur-[2px] flex flex-col justify-end animate-in fade-in duration-200" onClick={() => setHoja(null)}>
            <div className="rounded-t-[24px] bg-white px-4 pt-2 pb-28 space-y-3 animate-in slide-in-from-bottom duration-300" onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto h-1 w-10 rounded-full bg-[#DCE3EE]" />
              {hoja === 'rapida' ? (
                <>
                  <div>
                    <p className="text-[17px] font-bold">Venta rápida</p>
                    <p className="text-[12.5px] text-[#5A6B85]">Cantidad * producto * preparación. Para monedas, escribe -20.</p>
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); vender(); }} className="flex gap-2">
                    <label className="flex-1 h-12 rounded-full border-[1.5px] border-[#0B7C77] bg-white shadow-[0_0_0_4px_rgba(11,124,119,0.12)] flex items-center gap-2 px-4">
                      <Zap className="h-[18px] w-[18px] text-[#0B7C77] shrink-0" strokeWidth={2} />
                      <input
                        autoFocus
                        value={comando}
                        onChange={(e) => setComando(e.target.value)}
                        placeholder="3*coca*p1"
                        autoCapitalize="none"
                        autoCorrect="off"
                        className="flex-1 min-w-0 bg-transparent text-[16px] font-semibold outline-none placeholder:text-[#A9B8D0] placeholder:font-medium"
                      />
                    </label>
                    <button type="submit" disabled={!lectura || 'error' in lectura} className="h-12 px-5 rounded-full bg-[#14284B] text-white text-[14px] font-bold disabled:opacity-40 transition-opacity">
                      Vender
                    </button>
                  </form>
                  {lectura && ('error' in lectura ? (
                    <p className="px-3.5 py-2.5 rounded-[14px] bg-[#FBE3E0] text-[#C0392B] text-[13px] font-semibold">{lectura.error}</p>
                  ) : (
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[14px] bg-[#E1F3F2] text-[#0B7C77]">
                      <span className="text-[13px] font-bold">
                        {lectura.cantidad} × {lectura.producto.n}{lectura.prep !== undefined && `, preparación ${lectura.prep + 1}`}
                      </span>
                      <span className={cn('text-[18px]', CIFRA)}>Q{lectura.total.toFixed(2)}</span>
                    </div>
                  ))}
                  {vendido && (
                    <p className="flex items-center gap-2 px-3.5 py-2.5 rounded-[14px] bg-[#DCF2E4] text-[#1F8A4C] text-[13px] font-semibold animate-in fade-in">
                      <Check className="h-4 w-4" strokeWidth={2.5} /> Vendido: {vendido}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {EJEMPLOS.map((x) => (
                      <button key={x} onClick={() => setComando(x)} className="px-3.5 py-2 rounded-full bg-[#EDF1F7] text-[12.5px] font-semibold active:bg-[#DCE3EE]">{x}</button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p className="px-1 text-[13px] font-bold text-[#5A6B85]">Más opciones</p>
                  <Grupo>
                    <Fila icono={LayoutDashboard} titulo="Resumen del turno" sub="Caja, mesas y avisos" chevron onClick={() => ir('inicio')} />
                    <Fila icono={Scale} titulo="Cierre de caja" sub="Fuera de este prototipo" />
                    <Fila icono={Wallet} titulo="Gastos" sub="Fuera de este prototipo" />
                    <Fila icono={Boxes} titulo="Inventario" sub="Fuera de este prototipo" />
                    <Fila icono={Contact} titulo="Clientes" sub="Fuera de este prototipo" />
                    <Fila icono={Settings} titulo="Configuraciones" sub="Fuera de este prototipo" />
                  </Grupo>
                </>
              )}
            </div>
          </div>
        )}

        {/* Barra inferior: azul marino con botón central de venta rápida */}
        <nav className="absolute z-40 inset-x-0 bottom-0 grid grid-cols-5 items-start pt-2 pb-5 bg-[#14284B] border-t border-[#2B4573] rounded-b-[29px]">
          {pestana('sala', 'Sala', pantallaPorId('sala').icon, pantalla.id === 'sala' && !hoja, () => ir('sala'))}
          {pestana('pos', 'Ventas', pantallaPorId('pos').icon, pantalla.id === 'pos' && !hoja, () => ir('pos'))}
          <div className="flex justify-center">
            <button
              onClick={() => setHoja(hoja === 'rapida' ? null : 'rapida')}
              aria-label="Venta rápida"
              aria-expanded={hoja === 'rapida'}
              className="-mt-5 h-[60px] w-[60px] rounded-full bg-[#0B7C77] text-white border-[5px] border-[#14284B] shadow-[0_6px_20px_rgba(11,124,119,0.45)] flex items-center justify-center active:scale-95 transition-transform"
            >
              {hoja === 'rapida' ? <X className="h-6 w-6" strokeWidth={2.4} /> : <Zap className="h-6 w-6" strokeWidth={2.2} fill="currentColor" />}
            </button>
          </div>
          {pestana('traga', 'Tragamonedas', pantallaPorId('traga').icon, pantalla.id === 'traga' && !hoja, () => ir('traga'))}
          {pestana('mas', 'Más', Menu, hoja === 'mas' || (pantalla.id === 'inicio' && !hoja), () => setHoja(hoja === 'mas' ? null : 'mas'))}
        </nav>
      </div>
    </div>
  );
}
