'use client';

import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Vacio } from '@/components/movil/vacio';
import { Check, ChevronLeft, ChevronRight, Loader2, Plus, Search, User, X } from '@/components/movil/iconos';
import type { AutocompleteOption } from '@/components/ui/autocomplete-input';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { collection, query, where } from 'firebase/firestore';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { useSucursal } from '@/hooks/use-sucursal';
import type { Cliente } from '@/lib/tipos';
import { BUSCADOR } from '@/components/movil/campos';

/**
 * Elección de cliente en el teléfono, estilo iOS. En la hoja se ve un campo (CampoCliente); al tocarlo, la MISMA hoja
 * cambia a la página de clientes (PaginaClientes, vía la prop `pagina` de HojaMovil): búsqueda arriba y lista abajo,
 * con "‹ Atrás" para volver. No se abre una segunda hoja encima.
 */
/**
 * El teléfono solo abre el teclado si el foco ocurre dentro del mismo toque. Como el buscador aparece después
 * (cambia la página de la hoja), se enfoca al instante un campo invisible dentro de la hoja; cuando el buscador
 * aparece toma el foco y el teclado sigue abierto. El campo invisible se quita enseguida.
 */
export function abrirTeclado(desde?: Element | null) {
  const t = document.createElement('input');
  t.setAttribute('aria-hidden', 'true');
  t.tabIndex = -1;
  t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0';
  (desde?.closest('[role="dialog"]') ?? document.body).appendChild(t);
  t.focus();
  setTimeout(() => t.remove(), 1500);
}

export function CampoCliente({ opciones, valor, onAbrir, deshabilitado }: {
  opciones: AutocompleteOption[];
  valor: string;
  onAbrir: () => void;
  deshabilitado?: boolean;
}) {
  const elegido = opciones.find((o) => o.value === valor);
  return (
    <button
      type="button"
      disabled={deshabilitado}
      onClick={(e) => { abrirTeclado(e.currentTarget); onAbrir(); }}
      className={cn('w-full h-11 flex items-center gap-2.5 rounded-full px-4 text-left', elegido ? 'bg-[#E1F3F2]' : 'bg-[#EDF1F7]')}
    >
      {elegido ? <User className="h-[18px] w-[18px] text-[#0B7C77] shrink-0" /> : <Search className="h-[18px] w-[18px] text-[#5A6B85] shrink-0" />}
      <span className={cn('flex-1 min-w-0 truncate text-[15px]', elegido ? 'font-semibold text-[#14284B]' : 'text-[#5A6B85]')}>
        {elegido ? elegido.label : 'Buscar o crear cliente'}
      </span>
      {elegido ? <span className="text-[14px] font-semibold text-[#0B7C77]">Cambiar</span> : <ChevronRight className="h-[18px] w-[18px] text-[#A9B8D0]" />}
    </button>
  );
}

export function PaginaClientes({ onAtras, atras = 'Atrás', opciones, valor, onElegir, onCrear, inputRef }: {
  onAtras: () => void;
  /** Texto del botón para volver (nombre de la vista anterior). */
  atras?: string;
  opciones: AutocompleteOption[];
  valor: string;
  onElegir: (id: string) => void;
  onCrear: (nombre: string) => Promise<string | null>;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const [texto, setTexto] = useState('');
  const [creando, setCreando] = useState(false);
  // El buscador toma el foco al aparecer (el teclado ya viene abierto por abrirTeclado).
  const campoRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(inputRef, () => campoRef.current as HTMLInputElement);
  useEffect(() => { campoRef.current?.focus(); }, []);
  const buscado = texto.trim().toLowerCase();

  // Datos extra de cada cliente (código, crédito, consumo interno) y su saldo pendiente: solo mientras esta página se ve.
  const { firestore } = useFirebase();
  const { sucursalId } = useSucursal();
  const clientesQ = useMemoFirebase(() => (firestore && sucursalId) ? collection(firestore, `sucursales/${sucursalId}/clientes`) : null, [firestore, sucursalId]);
  const pendientesQ = useMemoFirebase(() => (firestore && sucursalId) ? query(collection(firestore, `sucursales/${sucursalId}/ventas`), where('estado', '==', 'Pendiente de pago')) : null, [firestore, sucursalId]);
  const { data: clientes } = useCollection<Cliente>(clientesQ);
  const { data: pendientes } = useCollection<{ clienteId?: string; saldo?: number }>(pendientesQ);
  const fichas = useMemo(() => new Map((clientes ?? []).map((c) => [c.id, c])), [clientes]);
  const saldos = useMemo(() => {
    const m = new Map<string, number>();
    for (const v of pendientes ?? []) if (v.clienteId) m.set(v.clienteId, (m.get(v.clienteId) ?? 0) + (Number(v.saldo) || 0));
    return m;
  }, [pendientes]);

  const filtrados = useMemo(() => {
    const lista = buscado ? opciones.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(buscado)) : opciones;
    return [...lista].sort((a, b) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }));
  }, [opciones, buscado]);

  // Sin búsqueda: secciones por letra inicial, como Contactos. Con búsqueda: una sola lista.
  const secciones = useMemo((): [string, AutocompleteOption[]][] => {
    if (buscado) return [['', filtrados]];
    const mapa = new Map<string, AutocompleteOption[]>();
    for (const o of filtrados) {
      const l = o.label.trim().charAt(0).toUpperCase();
      const letra = l === 'Ñ' ? 'Ñ' : l.normalize('NFD').replace(/[̀-ͯ]/g, '');
      const clave = /[A-ZÑ]/.test(letra) ? letra : '#';
      mapa.set(clave, [...(mapa.get(clave) ?? []), o]);
    }
    return [...mapa.entries()];
  }, [filtrados, buscado]);

  const existeExacto = opciones.some((o) => o.label.trim().toLowerCase() === buscado);

  const crear = async () => {
    setCreando(true);
    try {
      const id = await onCrear(texto.trim());
      if (id) { setTexto(''); onElegir(id); }
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      {/* Cabecera: volver y título; debajo la búsqueda */}
      <div className="shrink-0 px-4 pt-1 pb-3 space-y-3">
        <div className="relative flex items-center justify-center h-8">
          <button type="button" onClick={onAtras} className="absolute left-0 -ml-1 flex items-center text-[16px] text-[#0B7C77]">
            <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />{atras}
          </button>
          <DialogTitle className="text-[16px] font-semibold">Elegir cliente</DialogTitle>
          <DialogDescription className="sr-only">Busque un cliente por nombre o cree uno nuevo.</DialogDescription>
        </div>
        <label className={BUSCADOR}>
          <Search className="h-[17px] w-[17px] text-[#5A6B85] shrink-0" />
          <input
            ref={campoRef}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar"
            enterKeyHint="search"
            className="flex-1 min-w-0 bg-transparent text-[16px] text-[#14284B] placeholder:text-[#7A8AA3] outline-none"
          />
          {texto && (
            <button type="button" aria-label="Borrar búsqueda" onClick={() => setTexto('')} className="h-[18px] w-[18px] rounded-full bg-[#9AA8BD] text-white flex items-center justify-center">
              <X className="h-3 w-3" strokeWidth={3} />
            </button>
          )}
        </label>
      </div>

        {/* Lista */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-4">
          {buscado && !existeExacto && (
            <Grupo>
              <button type="button" disabled={creando} onClick={crear} className="w-full flex items-center gap-3 pl-3.5 text-left active:bg-[#F4F7FB]">
                <span className="h-9 w-9 shrink-0 rounded-full bg-[#E1F3F2] text-[#0B7C77] flex items-center justify-center">
                  {creando ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Plus className="h-[18px] w-[18px]" strokeWidth={2.5} />}
                </span>
                <span className="flex-1 min-w-0 h-14 flex flex-col justify-center pr-3.5 leading-tight">
                  <span className="text-[15px] font-semibold text-[#0B7C77]">Nuevo cliente</span>
                  <span className="mt-0.5 text-[13px] text-[#5A6B85] truncate">Crear «{texto.trim()}»</span>
                </span>
              </button>
            </Grupo>
          )}

          {filtrados.length > 0 && (
            <Grupo>
              {secciones.map(([letra, lista]) => (
                <section key={letra || 'resultados'}>
                  {letra && <h3 className="px-4 pt-3 pb-1 text-[13px] font-semibold text-[#5A6B85]">{letra}</h3>}
                  {lista.map((o, i) => (
                    <FilaCliente
                      key={o.value}
                      opcion={o}
                      ficha={fichas.get(o.value)}
                      saldo={saldos.get(o.value) ?? 0}
                      cargandoSaldo={!pendientes}
                      buscado={texto.trim()}
                      elegido={o.value === valor}
                      ultima={i === lista.length - 1}
                      onElegir={() => onElegir(o.value)}
                    />
                  ))}
                </section>
              ))}
            </Grupo>
          )}

          {filtrados.length === 0 && (
            <Vacio titulo={buscado ? 'Ningún cliente coincide' : 'Aún no hay clientes'} className="min-h-[24dvh]" />
          )}
        </div>
    </div>
  );
}

function Grupo({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

const q = (n: number) => `Q${n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Fila de cliente: iniciales, nombre, código y etiquetas; a la derecha su saldo pendiente o "Al día". */
function FilaCliente({ opcion, ficha, saldo, cargandoSaldo, buscado, elegido, ultima, onElegir }: {
  opcion: AutocompleteOption; ficha?: Cliente; saldo: number; cargandoSaldo: boolean; buscado: string; elegido: boolean; ultima: boolean; onElegir: () => void;
}) {
  const etiquetas = [
    ficha?.permiteCredito && 'Crédito',
    (ficha?.permiteConsumoInterno || ficha?.consumoInterno) && 'Consumo interno',
    ficha?.tipoCliente && ficha.tipoCliente !== 'Cliente' && ficha.tipoCliente,
  ].filter(Boolean) as string[];

  return (
    <button type="button" onClick={onElegir} className={cn('w-full flex items-center gap-3 pl-4 text-left active:bg-[#F4F7FB]', elegido && 'bg-[#F2FAF9]')}>
      <Iniciales nombre={opcion.label} />
      <span className={cn('flex-1 min-w-0 min-h-[64px] py-2.5 flex items-center gap-3 pr-4', !ultima && 'border-b border-[#EEF1F6]')}>
        <span className="flex-1 min-w-0">
          <span className="block text-[15.5px] font-semibold leading-tight truncate"><Resaltado texto={opcion.label} buscado={buscado} /></span>
          <span className="mt-1 flex items-center gap-1.5 overflow-hidden">
            {ficha?.idcliente != null && <span className="shrink-0 text-[12.5px] text-[#5A6B85] tabular-nums">Código {ficha.idcliente}</span>}
            {etiquetas.map((e) => (
              <span key={e} className="shrink-0 h-5 px-2 rounded-full bg-[#EDF1F7] text-[11.5px] font-medium text-[#5A6B85] inline-flex items-center">{e}</span>
            ))}
          </span>
        </span>
        <span className="shrink-0 text-right">
          {cargandoSaldo ? (
            <span className="block h-4 w-12 rounded-full bg-[#EDF1F7] animate-pulse" />
          ) : saldo > 0 ? (
            <>
              <span className="block text-[11.5px] text-[#B26A00]">Debe</span>
              <span className="block text-[14.5px] font-bold tabular-nums text-[#B26A00]">{q(saldo)}</span>
            </>
          ) : (
            <span className="text-[12.5px] font-medium text-[#1F8A4C]">Al día</span>
          )}
        </span>
        {elegido && <Check className="h-[18px] w-[18px] text-[#0B7C77] shrink-0" strokeWidth={2.5} />}
      </span>
    </button>
  );
}

const TONOS = ['bg-[#E1F3F2] text-[#0B7C77]', 'bg-[#E6ECFA] text-[#3A5BA9]', 'bg-[#FDF0D8] text-[#A0620A]', 'bg-[#F3E6F5] text-[#8A4A96]', 'bg-[#DCF2E4] text-[#1F7A45]'];

/** Círculo con las iniciales del cliente; el color sale del nombre para que siempre sea el mismo. */
function Iniciales({ nombre }: { nombre: string }) {
  const partes = nombre.trim().split(/\s+/);
  const ini = ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || '?';
  const tono = TONOS[[...nombre].reduce((a, c) => a + c.charCodeAt(0), 0) % TONOS.length];
  return <span className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-[13.5px] font-bold ${tono}`}>{ini}</span>;
}

/** Nombre con la parte buscada en negrita, como en Contactos de iOS. */
function Resaltado({ texto, buscado }: { texto: string; buscado: string }) {
  const i = texto.toLowerCase().indexOf(buscado.toLowerCase());
  if (i < 0 || !buscado) return <>{texto}</>;
  return <>{texto.slice(0, i)}<b className="font-bold">{texto.slice(i, i + buscado.length)}</b>{texto.slice(i + buscado.length)}</>;
}
