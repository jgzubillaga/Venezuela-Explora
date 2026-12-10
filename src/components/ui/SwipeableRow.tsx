/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Fila táctil deslizable (SwipeableRow) para acciones rápidas sin fricción en móvil/tablet:
 * - Deslizar a la derecha: completar / marcar listo
 * - Deslizar a la izquierda: eliminar (idealmente acompañado de Toast con Deshacer)
 * Usa transformaciones GPU (translate3d) y nunca interfiere con el scroll vertical.
 */

import React, { useRef, useState } from 'react';
import { IconCheck, IconEliminar } from '../brand/AManoIcons';

interface SwipeableRowProps {
  children: React.ReactNode;
  onSwipeRight?: () => void;
  onSwipeLeft?: () => void;
  etiquetaDerecha?: string;
  etiquetaIzquierda?: string;
  className?: string;
}

const UMBRAL_ACCION = 72;
const MAX_DESPLAZAMIENTO = 104;

export const SwipeableRow: React.FC<SwipeableRowProps> = ({
  children,
  onSwipeRight,
  onSwipeLeft,
  etiquetaDerecha = 'Listo',
  etiquetaIzquierda = 'Eliminar',
  className = '',
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [arrastrando, setArrastrando] = useState(false);

  const inicioX = useRef(0);
  const inicioY = useRef(0);
  const bloqueado = useRef<'none' | 'horizontal' | 'vertical'>('none');

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    inicioX.current = e.touches[0].clientX;
    inicioY.current = e.touches[0].clientY;
    bloqueado.current = 'none';
    setArrastrando(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || bloqueado.current === 'vertical') return;
    const dx = e.touches[0].clientX - inicioX.current;
    const dy = e.touches[0].clientY - inicioY.current;

    if (bloqueado.current === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        bloqueado.current = 'vertical';
        return;
      }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
        bloqueado.current = 'horizontal';
        setArrastrando(true);
      } else {
        return;
      }
    }

    if (bloqueado.current === 'horizontal') {
      if (dx > 0 && !onSwipeRight) {
        setOffsetX(0);
        return;
      }
      if (dx < 0 && !onSwipeLeft) {
        setOffsetX(0);
        return;
      }
      const limitado = Math.max(-MAX_DESPLAZAMIENTO, Math.min(MAX_DESPLAZAMIENTO, dx * 0.85));
      setOffsetX(limitado);
    }
  };

  const handleTouchEnd = () => {
    if (bloqueado.current === 'horizontal') {
      if (offsetX >= UMBRAL_ACCION && onSwipeRight) {
        onSwipeRight();
      } else if (offsetX <= -UMBRAL_ACCION && onSwipeLeft) {
        onSwipeLeft();
      }
    }
    bloqueado.current = 'none';
    setArrastrando(false);
    setOffsetX(0);
  };

  const progresoDerecha = Math.min(1, Math.max(0, offsetX / UMBRAL_ACCION));
  const progresoIzquierda = Math.min(1, Math.max(0, -offsetX / UMBRAL_ACCION));

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Fondo revelado al deslizar */}
      {offsetX !== 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-between px-4 pointer-events-none"
        >
          <div
            className="flex items-center gap-1.5 text-xs font-black text-white transition-opacity"
            style={{
              opacity: progresoDerecha,
            }}
          >
            {onSwipeRight && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#718653] text-[#F5F1E5] amano-icon-mono">
                <IconCheck className="w-3.5 h-3.5" />
                <span>{etiquetaDerecha}</span>
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 text-xs font-black text-white transition-opacity"
            style={{
              opacity: progresoIzquierda,
            }}
          >
            {onSwipeLeft && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#9E3B33] text-[#F5F1E5] amano-icon-mono">
                <IconEliminar className="w-3.5 h-3.5" />
                <span>{etiquetaIzquierda}</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Contenido frontal deslizable */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          transition: arrastrando
            ? 'none'
            : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative bg-white dark:bg-[#1A291E]"
      >
        {children}
      </div>
    </div>
  );
};
