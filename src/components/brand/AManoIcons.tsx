/**
 * Identidad Vectorial Oficial de A MANO — Sistema Grafito & Cobalto.
 * - Logotipo: símbolo A construido con una cinta continua en tonos Azul Cobalto (#2563EB y #60A5FA)
 *   con terminaciones redondeadas suaves sobre grafito profundo (#0F172A / #1E293B).
 * - Iconografía propia de los 7 módulos en cinta geométrica adaptable vía `currentColor`
 *   para brillar en la identidad cromática asignada a cada módulo.
 */

import React from 'react';
import type { ModuloAManoId } from '../../config/toolRegistry';

interface IconProps {
  className?: string;
  size?: number;
}

export type ClaveCromaticaModulo = ModuloAManoId | 'favoritos';

export interface EstiloModulo {
  /** Clases del contenedor cuadrado redondeado (fondo suave 12-15% + color vibrante del icono) */
  badgeClass: string;
  /** Color de texto sutil para acentos del módulo */
  textClass: string;
  /** Hex principal del módulo */
  hex: string;
}

export const MODULO_ESTILOS: Record<ClaveCromaticaModulo, EstiloModulo> = {
  calculadora: {
    badgeClass:
      'bg-[#2563EB]/12 dark:bg-[#3B82F6]/18 text-[#2563EB] dark:text-[#60A5FA] ring-1 ring-inset ring-[#2563EB]/15 dark:ring-[#60A5FA]/20',
    textClass: 'text-[#2563EB] dark:text-[#60A5FA]',
    hex: '#2563EB',
  },
  finanzas: {
    badgeClass:
      'bg-[#10B981]/12 dark:bg-[#10B981]/18 text-[#10B981] dark:text-[#34D399] ring-1 ring-inset ring-[#10B981]/15 dark:ring-[#34D399]/20',
    textClass: 'text-[#059669] dark:text-[#34D399]',
    hex: '#10B981',
  },
  deportes: {
    badgeClass:
      'bg-[#06B6D4]/12 dark:bg-[#06B6D4]/18 text-[#06B6D4] dark:text-[#22D3EE] ring-1 ring-inset ring-[#06B6D4]/15 dark:ring-[#22D3EE]/20',
    textClass: 'text-[#0891B2] dark:text-[#22D3EE]',
    hex: '#06B6D4',
  },
  comida: {
    badgeClass:
      'bg-[#F59E0B]/14 dark:bg-[#F59E0B]/18 text-[#F59E0B] dark:text-[#FBBF24] ring-1 ring-inset ring-[#F59E0B]/20 dark:ring-[#FBBF24]/20',
    textClass: 'text-[#D97706] dark:text-[#FBBF24]',
    hex: '#F59E0B',
  },
  ubicacion: {
    badgeClass:
      'bg-[#EF4444]/12 dark:bg-[#EF4444]/18 text-[#EF4444] dark:text-[#F87171] ring-1 ring-inset ring-[#EF4444]/15 dark:ring-[#F87171]/20',
    textClass: 'text-[#DC2626] dark:text-[#F87171]',
    hex: '#EF4444',
  },
  organizacion: {
    badgeClass:
      'bg-[#8B5CF6]/12 dark:bg-[#8B5CF6]/18 text-[#8B5CF6] dark:text-[#A78BFA] ring-1 ring-inset ring-[#8B5CF6]/15 dark:ring-[#A78BFA]/20',
    textClass: 'text-[#7C3AED] dark:text-[#A78BFA]',
    hex: '#8B5CF6',
  },
  viajes: {
    badgeClass:
      'bg-[#6366F1]/12 dark:bg-[#6366F1]/18 text-[#6366F1] dark:text-[#818CF8] ring-1 ring-inset ring-[#6366F1]/15 dark:ring-[#818CF8]/20',
    textClass: 'text-[#4F46E5] dark:text-[#818CF8]',
    hex: '#6366F1',
  },
  favoritos: {
    badgeClass:
      'bg-[#EAB308]/14 dark:bg-[#EAB308]/18 text-[#EAB308] dark:text-[#FACC15] ring-1 ring-inset ring-[#EAB308]/20 dark:ring-[#FACC15]/20',
    textClass: 'text-[#CA8A04] dark:text-[#FACC15]',
    hex: '#EAB308',
  },
};

export const AManoLogo: React.FC<{ className?: string; showBadge?: boolean }> = ({
  className = 'w-9 h-9',
  showBadge = true,
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {showBadge && (
      <rect
        width="64"
        height="64"
        rx="16"
        className="fill-[#0F172A] dark:fill-[#1E293B] stroke-[#2563EB]/35 dark:stroke-[#60A5FA]/35"
        strokeWidth="1.5"
      />
    )}
    {/* Cinta izquierda + vértice superior (Azul Cobalto #2563EB) */}
    <path
      d="M16 48 L29.8 16.4 C30.6 14.5 33.4 14.5 34.2 16.4 L40 29.6"
      stroke="#2563EB"
      strokeWidth="7.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Continuación de cinta derecha + barra curva interior (Cobalto claro #60A5FA) */}
    <path
      d="M32.8 17.2 L47.6 48 C44.6 48 38.2 37.2 26.2 37.2 L21.4 37.2"
      stroke="#60A5FA"
      strokeWidth="7.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="17" r="2.8" fill="#F8FAFC" />
  </svg>
);

/** 1. Deportes A MANO — Cinta en forma de cronómetro deportivo */
export const IconDeportes: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 4.5 H20 M16 4.5 V8"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M16 8 C10.4 8 6 12.4 6 18 C6 23.6 10.4 28 16 28 C18.8 28 21.3 26.9 23.1 25.1"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M23.1 25.1 C24.9 23.3 26 20.8 26 18 C26 12.4 21.6 8 16 8 L16 18 L21.5 14.5"
      stroke="currentColor"
      strokeOpacity="0.62"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** 2. Finanzas y Economía — Cinta ascendente con pulso de balance */
export const IconFinanzas: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.5 23.5 L12.5 16.5 L17.5 21 L26.5 10.5"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20.5 10.5 H26.5 V16.5"
      stroke="currentColor"
      strokeOpacity="0.62"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 27 H25.5"
      stroke="currentColor"
      strokeOpacity="0.55"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

/** 3. Comida A MANO — Bol cálido y hoja de cinta continua */
export const IconComida: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.5 16.5 H26.5 C26.5 22.8 22 27 16 27 C10 27 5.5 22.8 5.5 16.5 Z"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 12.5 C15.5 7.5 20.5 5 25 5.5 C24.5 10 21 13 15.5 12.5 Z"
      stroke="currentColor"
      strokeOpacity="0.62"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11 11.5 C11 9.2 12.5 7.5 12.5 6"
      stroke="currentColor"
      strokeOpacity="0.55"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

/** 4. Calculadora A MANO — Signos geométricos en cinta redondeada */
export const IconCalculadora: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M9.5 6.5 V14.5 M5.5 10.5 H13.5"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M18.5 10.5 H26.5"
      stroke="currentColor"
      strokeOpacity="0.62"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M6.5 19.5 L12.5 25.5 M12.5 19.5 L6.5 25.5"
      stroke="currentColor"
      strokeOpacity="0.62"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M18.5 20.5 H26.5 M18.5 25 H26.5"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

/** 5. Ubicación y Coordenadas — Pin continuo con retícula GPS */
export const IconUbicacion: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M16 28 C16 28 7.5 20.6 7.5 13.5 C7.5 8.8 11.3 5 16 5 C20.7 5 24.5 8.8 24.5 13.5 C24.5 17.8 21.1 22.3 18.4 25.4"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle
      cx="16"
      cy="13.5"
      r="3.8"
      stroke="currentColor"
      strokeOpacity="0.62"
      strokeWidth="3"
    />
  </svg>
);

/** 6. Organización y Herramientas Personales — Libreta / marca continua */
export const IconOrganizacion: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 9.5 C7 7 9 5 11.5 5 H22.5 C25 5 27 7 27 9.5 V22.5 C27 25 25 27 22.5 27 H11.5 C9 27 7 25 7 22.5 V18"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
    <path
      d="M11.5 15.5 L15 19 L22.5 11.5"
      stroke="currentColor"
      strokeOpacity="0.65"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** 7. Viajes y Transporte — Ruta curva y brújula en cinta */
export const IconViajes: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M6 24 C6 18 11 18 16 18 C21 18 26 18 26 11.5 C26 7.8 23.2 6 20 6"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M16.5 9.5 L20.5 6 L16.5 2.8"
      stroke="currentColor"
      strokeOpacity="0.65"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="24" r="3" stroke="currentColor" strokeOpacity="0.65" strokeWidth="3" />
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
