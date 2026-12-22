'use client';

import React from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Boxes, Gamepad2, Loader2, Monitor, Package, Scale, ShieldCheck, ShoppingCart, Smartphone, Tablet, Truck, type LucideIcon } from '@/components/movil/iconos';
import { cn } from '@/lib/utils';
import { HojaMovil } from '@/components/movil/hoja';
import { useVentaCompleta } from '@/app/dashboard/ventas/_components/movil/venta-completa-movil';
import { q } from '@/components/movil/filas';
import { Circulo, type Tono } from '@/app/dashboard/administracion/monitoreo-integral/_components/movil/comun';
import { toDate } from '@/lib/firebase/servicios/utils';
import type { RegistroAuditoria } from '@/lib/tipos';
import { extraerArticulosDeRegistro, resolverMetaDispositivo, type ItemAuditoriaVisual } from '../../_utils/auditoria-helpers';
import { VentaRelacionada, ventaDe } from './venta-relacionada';

/** Categorías: [etiqueta, icono, tono]. */
export const CATS: Record<string, [string, LucideIcon, Tono]> = {
  VENTAS: ['Ventas y cobros', ShoppingCart, 'marino'], MESAS: ['Sala de juegos', Gamepad2, 'verde'], CAJA: ['Caja y turnos', Scale, 'ambar'],
  CATALOGO: ['Catálogo', Package, 'morado'], INVENTARIO: ['Inventario', Boxes, 'teal'], COMPRAS: ['Compras', Truck, 'rojo'],
};
export const catDe = (c?: string): [string, LucideIcon, Tono] => CATS[(c || '').toUpperCase()] || [c || 'Otro', ShieldCheck, 'teal'];

const IGNORAR = new Set(['items', 'itemsAgregados', 'itemsEliminados', 'itemsDevueltos', 'itemsRevertidos', 'articulos', 'consumos', 'productosAjustados', 'itemsPagados',
  'producto', 'nombreProducto', 'cantidad', 'precio', 'precioUnitario', 'total', 'subtotal', 'esVirtual', 'idVenta', 'ventaId', 'metodoPago', 'metodo', 'usuarioId', 'nombreEquipo', 'tipoDispositivo', 'fecha']);
/** Nombres claros de datos conocidos. */
const NOMBRES: Record<string, string> = {
  estado: 'Estado', nombreCliente: 'Cliente', cliente: 'Cliente', saldo: 'Saldo', saldoCredito: 'Saldo a crédito', costoAlquiler: 'Costo del alquiler',
  numeroMesa: 'Mesa', cantidadItemsTotal: 'Productos en total', monto: 'Monto', abono: 'Abono', efectivoContado: 'Efectivo contado',
  motivo: 'Motivo', observacion: 'Observación', minutos: 'Minutos', modo: 'Modo', destino: 'Destino', origen: 'Origen',
};
/** Claves que son montos en quetzales. */
const ES_DINERO = /saldo|total|monto|costo|precio|abono|efectivo|pago|liquid|cobr|importe|diferencia/i;
export const MARCA: Partial<Record<NonNullable<ItemAuditoriaVisual['tipo']>, [string, string]>> = {
  eliminado: ['eliminado', 'text-[#C0392B]'], devuelto: ['devuelto', 'text-[#B26A00]'], ajustado: ['ajuste', 'text-[#0B7C77]'],
};
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Lo que se muestra de un registro, sin repetir datos: compartido por el teléfono y el escritorio. */
export function analizarRegistro(reg: RegistroAuditoria | null, recuperados: ItemAuditoriaVisual[] | null) {
  const d = (reg?.detalles || {}) as Record<string, unknown>;
  const directos = extraerArticulosDeRegistro(reg);
  const items = directos.length ? directos : recuperados || [];
  const metodo = (d.metodoPago || d.metodo || reg?.descripcion.match(/\((Efectivo|Tarjeta|Consumo Interno|Crédito)\)/i)?.[1]) as string | undefined;
  const total = d.total !== undefined ? Number(d.total) : d.monto !== undefined ? Number(d.monto) : items.length ? items.reduce((s, it) => s + (it.subtotal || 0), 0) : undefined;
  const repetida = items.some((it) => reg?.descripcion.toLowerCase().includes(it.nombre.toLowerCase()));
  const equipo = resolverMetaDispositivo(reg?.tipoDispositivo, reg?.nombreEquipo, reg?.detallesDispositivo?.so);
  const disp = reg?.detallesDispositivo || {};
  const venta = ventaDe(reg);
  // Sin repetir: con tarjeta de venta, el monto grande solo si es un pago/cobro (con forma de pago) y la descripción se omite
  // (cliente, total y saldo ya están en la tarjeta); de los otros datos se quita lo que ya se muestra.
  const verMonto = total !== undefined && total > 0 && (!venta || !!metodo);
  // Una descripción que solo dice el monto y la forma de pago («Total cobrado: Q25.00 (Efectivo)») ya está arriba.
  const soloMonto = verMonto && !!reg?.descripcion.includes(total!.toFixed(2)) && (!metodo || reg.descripcion.includes(metodo)) && reg.descripcion.replace(/[^:]*:\s*Q[\d.,]+\s*(\([^)]*\))?/, '').trim() === '';
  const verDescripcion = !venta && !soloMonto && (!items.length || !repetida || !verMonto);
  const extras = Object.entries(d).filter(([k, v]) => !IGNORAR.has(k) && !/id$/i.test(k) && !/metodo/i.test(k) && v !== null && v !== undefined && v !== '' && typeof v !== 'object'
    && !(venta && /cliente|saldo|estado|total|cantidaditems/i.test(k)) && !(verMonto && ES_DINERO.test(k) && Number(v) === total));
  return { items, metodo, total, equipo, disp, venta, verMonto, verDescripcion, extras };
}

/** Nombre y valor legibles de un dato guardado. */
export const datoExtra = (k: string, v: unknown): [string, string] => [
  NOMBRES[k] || mayus(k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()),
  ES_DINERO.test(k) && !isNaN(Number(v)) ? q(Number(v)) : typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v),
];

/**
 * Detalle de un registro: qué pasó (monto, productos con precio), la venta relacionada con su estado y su historia,
 * quién (nombre, rol, correo), en qué equipo (sistema, navegador, modelo, pantalla), cuándo y los demás datos guardados.
 */
export function HojaRegistro({ reg, usuario, recuperados, cargando, registros, nombreDe, onAbrir, onCerrar }: {
  reg: RegistroAuditoria | null; usuario: { nombre: string; rol: string; email: string };
  recuperados: ItemAuditoriaVisual[] | null; cargando: boolean;
  registros: RegistroAuditoria[]; nombreDe: (r: RegistroAuditoria) => string; onAbrir: (r: RegistroAuditoria) => void; onCerrar: () => void;
}) {
  const { items, metodo, total, equipo, disp, venta, verMonto, verDescripcion, extras } = analizarRegistro(reg, recuperados);
  const [cat, Icono, tono] = catDe(reg?.categoria);
  const vc = useVentaCompleta('Registro', reg?.id);
  const fecha = reg ? toDate(reg.fecha) : new Date();

  const Seccion = ({ t, children }: { t: string; children: React.ReactNode }) => (
    <section><h3 className="pb-1 text-[13px] font-medium text-[#5A6B85]">{t}</h3>{children}</section>
  );
  const fila = (k: string, v: React.ReactNode, c?: string) => (
    <div key={k} className="flex items-start justify-between gap-4 py-2 text-[14.5px] border-b border-[#EEF1F6] last:border-0">
      <span className="text-[#5A6B85] shrink-0">{k}</span><b className={cn('text-right font-semibold break-words min-w-0', c)}>{v}</b>
    </div>
  );

  return (
    <HojaMovil open={!!reg} onOpenChange={(o) => !o && onCerrar()} pagina={vc.pagina} capa={vc.capa} bloqueada={vc.bloqueada} titulo={reg?.titulo || 'Registro'} sub={reg ? `${cat} · ${formatDistanceToNow(fecha, { addSuffix: true, locale: es })}` : undefined}>
      {reg && (
        <>
          {(verMonto || verDescripcion || metodo) && <div className="flex items-start gap-3">
            <Circulo icono={Icono} tono={tono} />
            <div className="flex-1 min-w-0">
              {verMonto && <p className="text-[28px] font-extrabold tabular-nums leading-none mb-1">{q(total!)}</p>}
              {verDescripcion && <p className="text-[15px] leading-snug text-[#14284B]">{reg.descripcion}</p>}
              {metodo && <span className="mt-1.5 inline-flex h-6 px-2.5 rounded-full bg-[#F1F4F8] text-[12px] font-semibold items-center">{metodo}</span>}
            </div>
          </div>}

          {cargando ? (
            <p className="flex items-center gap-2 text-[14px] text-[#5A6B85]"><Loader2 className="h-4 w-4 animate-spin" />Buscando los productos…</p>
          ) : items.length > 0 && (
            <Seccion t={`Productos (${items.length})`}>
              {items.map((it, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-[#EEF1F6] last:border-0">
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[14.5px] truncate">{it.cantidad} × {it.nombre}{it.tipo && MARCA[it.tipo] && <span className={MARCA[it.tipo]![1]}> · {MARCA[it.tipo]![0]}</span>}</span>
                    {!!it.precioUnitario && it.cantidad > 1 && <span className="block text-[12px] text-[#8A97AB]">{q(it.precioUnitario)} c/u</span>}
                  </span>
                  {!!it.subtotal && <b className={cn('tabular-nums shrink-0 text-[14.5px]', it.tipo === 'eliminado' && 'text-[#C0392B]')}>{it.tipo === 'eliminado' ? '−' : ''}{q(it.subtotal)}</b>}
                </div>
              ))}
            </Seccion>
          )}

          {venta && <VentaRelacionada key={venta} id={venta} actual={reg} registros={registros} nombreDe={nombreDe} onAbrir={onAbrir} onVerVenta={vc.abrir} />}

          <Seccion t="Quién lo hizo">
            <div className="flex items-center gap-3 py-1">
              <span className="h-10 w-10 shrink-0 rounded-full bg-[#E6EDF8] grid place-items-center text-[15px] font-bold">{usuario.nombre.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{usuario.nombre}</span>
                <span className="block text-[12.5px] text-[#8A97AB] truncate">{[usuario.rol?.trim(), usuario.email].filter(Boolean).join(' · ')}</span>
              </span>
            </div>
          </Seccion>

          <Seccion t="Desde qué equipo">
            <div className="flex items-center gap-3 py-1">
              <span className="h-10 w-10 shrink-0 rounded-full bg-[#F1F4F8] grid place-items-center">
                {equipo.label === 'Teléfono' ? <Smartphone className="h-[18px] w-[18px]" /> : equipo.label === 'Tablet' ? <Tablet className="h-[18px] w-[18px]" /> : <Monitor className="h-[18px] w-[18px]" />}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[15.5px] font-semibold truncate">{reg.nombreEquipo || equipo.label}</span>
                <span className="block text-[12.5px] text-[#8A97AB]">{[equipo.label, disp.so, disp.navegador, disp.modelo, disp.resolucion && `pantalla ${disp.resolucion}`]
                  .filter((x, i, l) => x && l.indexOf(x) === i && !(reg.nombreEquipo || '').toLowerCase().includes(String(x).toLowerCase())).join(' · ')}</span>
              </span>
            </div>
          </Seccion>

          <Seccion t="Cuándo">
            <p className="py-1 text-[15px] font-semibold">{mayus(format(fecha, "EEEE d 'de' MMMM yyyy · h:mm:ss a", { locale: es }))}</p>
          </Seccion>

          {extras.length > 0 && (
            <Seccion t="Otros datos guardados">
              {extras.map(([k, v]) => fila(...datoExtra(k, v)))}
            </Seccion>
          )}

          <p className="text-center text-[11.5px] text-[#B7C1D1]">Registro {reg.id}</p>
        </>
      )}
    </HojaMovil>
  );
}
