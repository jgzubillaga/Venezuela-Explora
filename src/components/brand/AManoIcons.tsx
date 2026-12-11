/**
 * Identidad Vectorial Oficial de A MANO — Tecnología Venezolana.
 * - Logotipo oficial: conserva al 100% la geometría vectorial exacta de la cinta continua "A"
 *   (/public/icon.svg), recoloreada exclusivamente al Azul venezolano (#1456A0 / #3979C9),
 *   Amarillo vibrante (#F5C928) y Blanco puro (#FFFFFF) sobre Azul noche (#102A43 / #14243A).
 * - Familia completa de iconos propios geométricos con curvas continuas, terminaciones redondeadas
 *   y predominio azul con detalles amarillos y acento rojo selectivo en alertas/emergencias.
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
  /** Clases del contenedor redondeado suave con predominio azul */
  badgeClass: string;
  /** Color de texto para acentos del módulo */
  textClass: string;
  /** Hex principal del módulo */
  hex: string;
}

export const MODULO_ESTILOS: Record<ClaveCromaticaModulo, EstiloModulo> = {
  calculadora: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#1456A0]/15 dark:ring-[#3979C9]/30',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  finanzas: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#F5C928]/45 dark:ring-[#F5C928]/35',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  deportes: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#1456A0]/15 dark:ring-[#3979C9]/30',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  comida: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#F5C928]/45 dark:ring-[#F5C928]/35',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  ubicacion: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#1456A0]/15 dark:ring-[#3979C9]/30',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  organizacion: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#1456A0]/15 dark:ring-[#3979C9]/30',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  viajes: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#F5C928]/45 dark:ring-[#F5C928]/35',
    textClass: 'text-[#1456A0] dark:text-[#63A4FF]',
    hex: '#1456A0',
  },
  favoritos: {
    badgeClass:
      'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9] ring-1 ring-inset ring-[#F5C928]/55 dark:ring-[#F5C928]/40',
    textClass: 'text-[#1456A0] dark:text-[#F5C928]',
    hex: '#1456A0',
  },
};

/**
 * Logotipo oficial A MANO — Geometría 100% original preservada (/public/icon.svg),
 * adaptada cromáticamente a Azul venezolano (#1456A0 / #3979C9) y Amarillo vibrante (#F5C928).
 */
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
        className="fill-[#102A43] dark:fill-[#14243A] stroke-[#1456A0]/40 dark:stroke-[#3979C9]/50"
        strokeWidth="2.5"
      />
    )}
    <path
      d="M32 96 L59.5 32.5 C61.2 28.6 66.8 28.6 68.5 32.5 L80 59"
      className={showBadge ? 'stroke-[#3979C9]' : 'stroke-[#1456A0] dark:stroke-[#3979C9]'}
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M65.5 34 L95 96 C90 96 76 74 52 74 L43 74"
      stroke="#F5C928"
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="64" cy="34" r="6" fill="#FFFFFF" fillOpacity="0.96" />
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
