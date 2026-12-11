/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sistema global de notificaciones tipo Toast para A MANO.
 * - Breves, no intrusivas, posicionadas sobre la barra inferior móvil.
 * - Soporte nativo para acción "Deshacer" (Undo) al borrar o limpiar datos.
 * - Accesible (role="status", aria-live="polite") y con animación compositor-only.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  IconAlerta,
  IconCerrar,
  IconCheckCirculo,
  IconInfo,
  IconReiniciar,
} from '../brand/AManoIcons';

export type ToastTipo = 'exito' | 'info' | 'alerta';

export interface ToastOptions {
  mensaje: string;
  tipo?: ToastTipo;
  duracionMs?: number;
  deshacer?: () => void;
  etiquetaDeshacer?: string;
}

interface ToastItem extends ToastOptions {
  id: string;
  tipo: ToastTipo;
  duracionMs: number;
}

const TOAST_EVENT = 'amano:toast';

/** Dispara una notificación Toast desde cualquier componente o servicio sin prop-drilling. */
export function mostrarToast(opciones: ToastOptions | string): void {
  if (typeof window === 'undefined') return;
  const detalle: ToastOptions =
    typeof opciones === 'string' ? { mensaje: opciones, tipo: 'exito' } : opciones;
  window.dispatchEvent(new CustomEvent<ToastOptions>(TOAST_EVENT, { detail: detalle }));
}

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const cerrarToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const timers = new Map<string, number>();

    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastOptions>).detail;
      if (!detail || !detail.mensaje) return;

      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const duracionMs = detail.duracionMs ?? (detail.deshacer ? 4800 : 3000);
      const nuevo: ToastItem = {
        ...detail,
        id,
        tipo: detail.tipo || 'exito',
        duracionMs,
      };

      setToasts((prev) => [...prev.slice(-2), nuevo]);

      const timerId = window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timers.delete(id);
      }, duracionMs);

      timers.set(id, timerId);
    };

    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-[76px] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((t) => {
        const Icono =
          t.tipo === 'alerta' ? IconAlerta : t.tipo === 'info' ? IconInfo : IconCheckCirculo;
        const iconClass =
          t.tipo === 'alerta'
            ? 'text-[#F5C928] amano-icon-mono'
            : 'text-[#FFFFFF] amano-icon-on-accent';

        return (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto amano-toast-enter bg-[#102A43] dark:bg-[#14243A] text-[#FFFFFF] border border-[#1456A0]/50 dark:border-[#3979C9]/45 rounded-2xl shadow-xl shadow-[#0D1726]/35 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <Icono className={`w-4 h-4 shrink-0 ${iconClass}`} />
              <span className="text-xs sm:text-sm font-bold leading-snug truncate">
                {t.mensaje}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {t.deshacer && (
                <button
                  type="button"
                  onClick={() => {
                    t.deshacer?.();
                    cerrarToast(t.id);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#F5C928] hover:opacity-92 text-[#102A43] amano-icon-mono text-xs font-black inline-flex items-center gap-1 transition active:scale-95 whitespace-nowrap"
                >
                  <IconReiniciar className="w-3.5 h-3.5" />
                  <span>{t.etiquetaDeshacer || 'Deshacer'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => cerrarToast(t.id)}
                className="min-h-[34px] min-w-[34px] rounded-xl text-[#CBD5E1] hover:text-[#FFFFFF] hover:bg-white/10 amano-icon-mono flex items-center justify-center transition active:scale-95"
                aria-label="Cerrar notificación"
              >
                <IconCerrar className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
