/**
 * Identidad Vectorial Oficial de A MANO — Bosque, Oliva, Marfil & Petróleo.
 * - Logotipo oficial: símbolo A de cinta continua en dos tonos verdes (#718653 y #B7C77A)
 *   sobre fondo Verde Bosque (#263B2B) con remate Marfil (#F5F1E5), fiel a /public/icon.svg.
 * - Familia completa de iconos propios en cinta continua de dos trazos + punto focal,
 *   adaptable vía `currentColor` en la identidad cromática armónica de cada módulo.
 */

import React from 'react';
import type { ModuloAManoId } from '../../config/toolRegistry';
import {
  IconCalculadora,
  IconComida,
  IconDeportes,
  IconFinanzas,
  IconOrganizacion,
  IconUbicacion,
  IconViajes,
} from './amanoIconSet';

export * from './amanoIconSet';

export type ClaveCromaticaModulo = ModuloAManoId | 'favoritos';

export interface EstiloModulo {
  /** Clases del contenedor redondeado suave con tinte armónico */
  badgeClass: string;
  /** Color de texto sutil para acentos del módulo */
  textClass: string;
  /** Hex principal del módulo */
  hex: string;
}

export const MODULO_ESTILOS: Record<ClaveCromaticaModulo, EstiloModulo> = {
  calculadora: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#E2DDD0] dark:ring-[#2F4736]',
    textClass: 'text-[#173F46] dark:text-[#B7C77A]',
    hex: '#263B2B',
  },
  finanzas: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#718653]/30 dark:ring-[#B7C77A]/25',
    textClass: 'text-[#556B3A] dark:text-[#B7C77A]',
    hex: '#718653',
  },
  deportes: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#173F46]/20 dark:ring-[#B7C77A]/25',
    textClass: 'text-[#173F46] dark:text-[#B7C77A]',
    hex: '#173F46',
  },
  comida: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#718653]/30 dark:ring-[#B7C77A]/25',
    textClass: 'text-[#556B3A] dark:text-[#B7C77A]',
    hex: '#718653',
  },
  ubicacion: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#E2DDD0] dark:ring-[#2F4736]',
    textClass: 'text-[#173F46] dark:text-[#B7C77A]',
    hex: '#263B2B',
  },
  organizacion: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#E2DDD0] dark:ring-[#2F4736]',
    textClass: 'text-[#263B2B] dark:text-[#B7C77A]',
    hex: '#263B2B',
  },
  viajes: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#173F46]/20 dark:ring-[#B7C77A]/25',
    textClass: 'text-[#173F46] dark:text-[#B7C77A]',
    hex: '#173F46',
  },
  favoritos: {
    badgeClass:
      'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] ring-1 ring-inset ring-[#718653]/35 dark:ring-[#B7C77A]/30',
    textClass: 'text-[#556B3A] dark:text-[#B7C77A]',
    hex: '#718653',
  },
};

/** Logotipo oficial A MANO — Símbolo A de cinta continua en dos tonos verdes (/public/icon.svg) */
export const AManoLogo: React.FC<{ className?: string; showBadge?: boolean }> = ({
  className = 'w-9 h-9',
  showBadge = true,
}) => (
  <svg
    viewBox="0 0 128 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {showBadge && (
      <rect
        width="128"
        height="128"
        rx="32"
        fill="#263B2B"
        className="stroke-[#718653]/35 dark:stroke-[#B7C77A]/35"
        strokeWidth="2.5"
      />
    )}
    <path
      d="M32 96 L59.5 32.5 C61.2 28.6 66.8 28.6 68.5 32.5 L80 59"
      stroke="#718653"
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M65.5 34 L95 96 C90 96 76 74 52 74 L43 74"
      stroke="#B7C77A"
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="64" cy="34" r="6" fill="#F5F1E5" fillOpacity="0.94" />
  </svg>
);

export const ModuleRibbonIcon: React.FC<{
  moduloId: ModuloAManoId;
  className?: string;
}> = ({ moduloId, className = 'w-6 h-6' }) => {
  switch (moduloId) {
    case 'deportes':
      return <IconDeportes className={className} />;
    case 'finanzas':
      return <IconFinanzas className={className} />;
    case 'comida':
      return <IconComida className={className} />;
    case 'calculadora':
      return <IconCalculadora className={className} />;
    case 'ubicacion':
      return <IconUbicacion className={className} />;
    case 'organizacion':
      return <IconOrganizacion className={className} />;
    case 'viajes':
      return <IconViajes className={className} />;
  }
};
