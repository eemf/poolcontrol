'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  applyFontScale,
  clampFontScale,
  FONT_SCALE_DEFAULT,
  readStoredDeviceFontScale,
  saveDeviceFontScale,
} from '@/components/comunes/user-font-scale-sync';

export interface PresetFuente {
  id: string;
  nombre: string;
  descripcion: string;
  escala: number;
}

export const PRESETS_FUENTE: PresetFuente[] = [
  { id: 'compacto', nombre: 'Compacto', descripcion: 'Más contenido en pantalla', escala: 94 },
  { id: 'normal', nombre: 'Normal', descripcion: 'Tamaño estándar del sistema', escala: 100 },
  { id: 'grande', nombre: 'Grande', descripcion: 'Lectura cómoda y descansada', escala: 112 },
  { id: 'extra', nombre: 'Extra grande', descripcion: 'Máxima legibilidad en textos', escala: 125 },
];

/**
 * Hook para gestionar el tamaño de fuente por dispositivo usando exclusivamente `localStorage`.
 * Cada equipo conserva su propia configuración sin afectar ni sobrescribir otros dispositivos.
 */
export function usePreferenciaFuente() {
  const { toast } = useToast();

  const [escala, setEscalaState] = useState<number>(FONT_SCALE_DEFAULT);
  const [escalaGuardada, setEscalaGuardada] = useState<number>(FONT_SCALE_DEFAULT);
  const [guardando, setGuardando] = useState(false);

  // Carga inicial exclusivamente desde la caché local del dispositivo
  useEffect(() => {
    const guardada = readStoredDeviceFontScale();
    setEscalaState(guardada);
    setEscalaGuardada(guardada);
    applyFontScale(guardada);
  }, []);

  /** Actualiza la escala en tiempo real para previsualizar el cambio al instante. */
  const actualizarEscala = (nuevaEscala: number) => {
    const clamped = clampFontScale(nuevaEscala);
    setEscalaState(clamped);
    applyFontScale(clamped);
  };

  /** Guarda la preferencia localmente en la caché de este dispositivo. */
  const guardarPreferencia = async (valorExplicit?: number) => {
    const valorFinal = clampFontScale(valorExplicit ?? escala);
    setGuardando(true);

    try {
      const aplicado = saveDeviceFontScale(valorFinal);
      setEscalaState(aplicado);
      setEscalaGuardada(aplicado);
      toast({
        title: 'Tamaño guardado',
        description: `Este equipo mostrará el texto al ${aplicado}%. Los demás equipos no cambian.`,
      });
    } catch (error: any) {
      toast({
        title: 'No se pudo guardar el tamaño',
        description: error.message || 'El navegador no permitió guardarlo; revisa que no esté en modo privado.',
        variant: 'destructive',
      });
    } finally {
      setGuardando(false);
    }
  };

  const restablecerPreferencia = () => guardarPreferencia(FONT_SCALE_DEFAULT);

  return {
    escala,
    escalaGuardada,
    hayCambios: escala !== escalaGuardada,
    guardando,
    isLoading: false,
    actualizarEscala,
    guardarPreferencia,
    restablecerPreferencia,
  };
}

