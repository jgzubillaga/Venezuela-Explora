/**
 * Familia Oficial Completa de Iconos Vectoriales de A MANO.
 * Basada directamente en la propuesta oficial `a_mano_iconos_familia_01`:
 * - Formas orgánicas y geométricas continuas inspiradas en una cinta suave.
 * - Trazo uniforme redondeado en dos tonos oficiales:
 *   · Tono principal (`currentColor`): Verde Bosque (#263B2B) en modo claro / Marfil (#F5F1E5) en modo oscuro.
 *   · Segundo tono (`var(--amano-icon-secondary)`): Verde Oliva (#718653) en modo claro / Verde Claro (#B7C77A) en modo oscuro.
 * - Lectura limpia tanto a 14px/16px como a 32px/48px.
 */

import React from 'react';

export interface AManoIconProps {
  className?: string;
  filled?: boolean;
}

const SECONDARY = 'var(--amano-icon-secondary, currentColor)';

const svgProps = (className = 'w-6 h-6') => ({
  viewBox: '0 0 32 32',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className,
  'aria-hidden': true as const,
});

// ============================================================================
// 1. LOS 7 SÍMBOLOS PRINCIPALES OFICIALES + MARCA CINTA (Propuesta 01)
// ============================================================================

/** Símbolo de principios del sistema: cinta continua en dos arcos superpuestos */
export const IconCintaAMano: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5 23 C8.2 15.5 11.4 12.5 14.4 12.5 C17.4 12.5 20.6 16.5 23.2 23"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M12.2 23 C14.6 17.5 17 15.2 19.6 15.2 C22.2 15.2 24.8 18 27 23"
      stroke={SECONDARY}
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

/** 1. Calculadoras (fiel a a_mano_iconos_familia_01.svg) */
export const IconCalculadora: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect
      x="6.5"
      y="4"
      width="19"
      height="24"
      rx="5.2"
      stroke="currentColor"
      strokeWidth="3.1"
    />
    <path
      d="M11 9.5 H21 M11 14 H21 M11 18.5 H21 M11 23 H21"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M16 13.8 V23.2"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

/** 2. Finanzas (fiel a a_mano_iconos_familia_01.svg: base horizontal + cinta ascendente + flecha) */
export const IconFinanzas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M13 16.5 C14.8 12.4 18.4 10.6 21.5 10.6 C21 13.8 18.6 16.8 15 18 Z"
      fill="#B7C77A"
      fillOpacity="0.45"
    />
    <path
      d="M7.2 21 L12.5 16.5 C14.5 19.2 17 19.4 19.6 16 L24.2 10.5"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.5 17 C14 12.2 18.5 9.2 24.5 8.8"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M19.5 8.5 H24.8 V13.8"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5 25.5 H27"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

/** 3. Deportes (fiel a a_mano_iconos_familia_01.svg: aro + costuras orgánicas + arco central) */
export const IconDeportes: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.8" stroke="currentColor" strokeWidth="3.1" />
    <path
      d="M16 5.5 C13.5 10 11 12.8 5.6 13.8 M16 5.5 C18.5 10 21 12.8 26.4 13.8 M9.5 24.5 C12.5 19 13 14.5 16 10.5 M22.5 24.5 C19.5 19 19 14.5 16 10.5 M7.2 20 C13 21.5 19 21.5 24.8 20"
      stroke={SECONDARY}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13 13.5 C17.5 13.2 20.2 15.8 20.5 20.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

/** 4. Comida (fiel a a_mano_iconos_familia_01.svg: cuenco en U + borde y brote de dos hojas) */
export const IconComida: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 16.2 C5.5 22.5 10.2 26.8 16 26.8 C21.8 26.8 26.5 22.5 26.5 16.2"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M6.2 16.2 H25.8"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M16 16 V11.5 M16 11.8 C12.5 11.8 10 9.5 10 5.8 C13.6 5.8 16 8.2 16 11.8 Z M16 11.8 C19.5 11.8 22 9.5 22 5.8 C18.4 5.8 16 8.2 16 11.8 Z"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** 5. Ubicación (fiel a a_mano_iconos_familia_01.svg: pin limpio + aro interior en dos tonos) */
export const IconUbicacion: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 27.5 C16 27.5 7 19.8 7 12.8 C7 7.9 11 4.2 16 4.2 C21 4.2 25 7.9 25 12.8 C25 19.8 16 27.5 16 27.5 Z"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="12.6" r="3.6" stroke={SECONDARY} strokeWidth="3" />
    <path
      d="M16 9 A3.6 3.6 0 0 1 19.6 12.6"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

/** 6. Organización (fiel a a_mano_iconos_familia_01.svg: hoja + esquina doblada y visto bueno) */
export const IconOrganizacion: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7.5 5 H18.5 L24.5 11 V26.5 H7.5 Z"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinejoin="round"
    />
    <path
      d="M18.5 5 V11 H24.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.5 10.5 H15"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <path
      d="M11 17.5 L14.5 21 L21 14"
      stroke={SECONDARY}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** 7. Viajes (fiel a a_mano_iconos_familia_01.svg: ruta S orgánica + flecha/avión sólido) */
export const IconViajes: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6.5 25 C9.5 20.5 9.5 15.5 13 12 C16.5 8.5 22 9 26.5 5.5"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
    />
    <circle cx="6.5" cy="25" r="2.2" fill={SECONDARY} />
    <path
      d="M25.5 11 L15 16 L19.5 18 L21.5 22.5 Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

// ============================================================================
// 2. NAVEGACIÓN PRINCIPAL Y CONTROLES DE INTERFAZ
// ============================================================================

export const IconInicio: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 14.5 L16 5.5 L26.5 14.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 16.5 V24.8 C8.5 26 9.5 27 10.7 27 H21.3 C22.5 27 23.5 26 23.5 24.8 V16.5"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="20.5" r="1.7" fill="currentColor" />
  </svg>
);

export const IconFavoritos: React.FC<AManoIconProps> = ({ className, filled }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 4.8 L19.4 11.7 L27 12.8 L21.5 18.1 L22.8 25.7 L16 22.1 L9.2 25.7 L10.5 18.1 L5 12.8 L12.6 11.7 Z"
      fill={filled ? SECONDARY : 'none'}
      fillOpacity={filled ? 0.28 : 0}
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {!filled && (
      <path
        d="M16 8.5 L18 12.6 L22.5 13.2"
        stroke={SECONDARY}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
    <circle cx="16" cy="16.2" r="1.6" fill={filled ? 'currentColor' : SECONDARY} />
  </svg>
);

export const IconBuscar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="14.2" cy="14.2" r="8.2" stroke="currentColor" strokeWidth="3.1" />
    <path
      d="M20.5 20.5 L26.5 26.5"
      stroke={SECONDARY}
      strokeWidth="3.3"
      strokeLinecap="round"
    />
    <path
      d="M11 11.2 C12.2 10 14 9.5 15.8 10"
      stroke={SECONDARY}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const IconExplorar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2.6" stroke="currentColor" strokeWidth="2.9" />
    <rect x="18" y="18" width="8.5" height="8.5" rx="2.6" stroke="currentColor" strokeWidth="2.9" />
    <rect x="18" y="5.5" width="8.5" height="8.5" rx="2.6" stroke={SECONDARY} strokeWidth="2.9" />
    <rect x="5.5" y="18" width="8.5" height="8.5" rx="2.6" stroke={SECONDARY} strokeWidth="2.9" />
  </svg>
);

export const IconRecientes: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7 10 C9.2 7 12.4 5.5 16 5.5 C21.8 5.5 26.5 10.2 26.5 16 C26.5 21.8 21.8 26.5 16 26.5 C10.8 26.5 6.4 22.7 5.6 17.7"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M6.5 6.2 V10.5 H10.8 M16 10.5 V16.2 L20.2 18.6"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16.2" r="1.4" fill="currentColor" />
  </svg>
);

export const IconAjustes: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 10.5 H11.5 M17.5 10.5 H26.5 M5.5 21.5 H14.5 M20.5 21.5 H26.5"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="14.5" cy="10.5" r="3" stroke="currentColor" strokeWidth="3" />
    <circle cx="17.5" cy="21.5" r="3" stroke="currentColor" strokeWidth="3" />
  </svg>
);

export const IconPerfil: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="10.5" r="4.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M6.5 26 C7.5 21 11.4 18.5 16 18.5 C20.6 18.5 24.5 21 25.5 26"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconPersonas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="12" cy="11" r="3.6" stroke="currentColor" strokeWidth="2.9" />
    <circle cx="21" cy="12" r="2.9" stroke={SECONDARY} strokeWidth="2.7" />
    <path
      d="M5.5 25 C6.2 20.5 9 18.5 12 18.5 C15 18.5 17.8 20.5 18.5 25"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M19.8 19 C22.8 19.2 25.5 21 26.5 24.8"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
  </svg>
);

export const IconVolver: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M13.5 8.5 L6 16 L13.5 23.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7 16 H26"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconFlechaDerecha: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M18.5 8.5 L26 16 L18.5 23.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6 16 H25"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconFlechaArriba: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8.5 13.5 L16 6 L23.5 13.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M16 7 V26" stroke={SECONDARY} strokeWidth="3.1" strokeLinecap="round" />
  </svg>
);

export const IconFlechaAbajo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8.5 18.5 L16 26 L23.5 18.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M16 6 V25" stroke={SECONDARY} strokeWidth="3.1" strokeLinecap="round" />
  </svg>
);

export const IconIntercambiar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7 11 H25 L21 7"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M25 21 H7 L11 25"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconChevronArriba: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8 20 L16 12 L24 20"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconChevronAbajo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8 12 L16 20 L24 12"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconChevronDerecha: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M12 8 L20 16 L12 24"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconChevronIzquierda: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M20 8 L12 16 L20 24"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCompartir: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M21 8.5 L10.5 14.5 M21 23.5 L10.5 17.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <circle cx="23.5" cy="7.5" r="3" stroke="currentColor" strokeWidth="2.8" />
    <circle cx="8" cy="16" r="3" stroke="currentColor" strokeWidth="2.8" />
    <circle cx="23.5" cy="24.5" r="3" stroke="currentColor" strokeWidth="2.8" />
  </svg>
);

export const IconEscaner: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 11 V8.5 C5.5 6.8 6.8 5.5 8.5 5.5 H11 M21 5.5 H23.5 C25.2 5.5 26.5 6.8 26.5 8.5 V11 M26.5 21 V23.5 C26.5 25.2 25.2 26.5 23.5 26.5 H21 M11 26.5 H8.5 C6.8 26.5 5.5 25.2 5.5 23.5 V21"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M9 16 H23 M12 11.5 V13 M16 11.5 V13 M20 11.5 V13"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconTemaClaro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M16 4.5 V7 M16 25 V27.5 M4.5 16 H7 M25 16 H27.5 M7.9 7.9 L9.7 9.7 M22.3 22.3 L24.1 24.1 M24.1 7.9 L22.3 9.7 M9.7 22.3 L7.9 24.1"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconTemaOscuro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M23.5 19.8 C21.8 20.6 19.9 21 17.8 21 C12.4 21 8 16.6 8 11.2 C8 9.2 8.6 7.4 9.6 5.8 C6.5 7.4 4.5 10.6 4.5 14.3 C4.5 20.2 9.3 25 15.2 25 C19.3 25 22.8 22.7 24.5 19.3 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="22.5" cy="9" r="1.8" fill={SECONDARY} />
  </svg>
);

export const IconInstalar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 5.5 V19.5 M11 15 L16 20 L21 15"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 21.5 V24 C6.5 25.4 7.6 26.5 9 26.5 H23 C24.4 26.5 25.5 25.4 25.5 24 V21.5"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const IconOffline: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5 13 C11.2 7.8 20.8 7.8 27 13 M9 17.5 C13 14.2 19 14.2 23 17.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <path
      d="M6 26 L26 6"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
    <circle cx="16" cy="23.5" r="1.8" fill="currentColor" />
  </svg>
);

export const IconOnline: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 13.5 C11.5 8 20.5 8 26.5 13.5"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M9.5 18 C13.2 14.5 18.8 14.5 22.5 18"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="16" cy="23" r="2.2" fill={SECONDARY} />
  </svg>
);

// ============================================================================
// 3. ACCIONES Y ESTADOS COMUNES (REEMPLAZO COMPLETO DE ICONOS GENÉRICOS)
// ============================================================================

export const IconCerrar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8.5 8.5 L23.5 23.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
    <path
      d="M23.5 8.5 L8.5 23.5"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconMas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M16 6.5 V25.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M6.5 16 H25.5" stroke={SECONDARY} strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export const IconMenos: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6.5 16 H25.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export const IconAgregarCuadro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="5.5" width="21" height="21" rx="4.5" stroke="currentColor" strokeWidth="3" />
    <path d="M16 11 V21 M11 16 H21" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const IconEliminar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6.5 9.5 H25.5 M12.5 5.5 H19.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <path
      d="M9.5 10 V24 C9.5 25.4 10.6 26.5 12 26.5 H20 C21.4 26.5 22.5 25.4 22.5 24 V10"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M13.5 14.5 V21.5 M18.5 14.5 V21.5" stroke={SECONDARY} strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export const IconCopiar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="11" y="10" width="15" height="16.5" rx="3.2" stroke="currentColor" strokeWidth="2.9" />
    <path
      d="M8.5 21 C7 21 6 20 6 18.5 V8.5 C6 6.8 7.3 5.5 9 5.5 H18.5 C20 5.5 21 6.5 21 8"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
  </svg>
);

export const IconCheck: React.FC<AManoIconProps> = ({ className, filled }) => (
  <svg {...svgProps(className)}>
    {filled && <circle cx="16" cy="16" r="10.5" stroke={SECONDARY} strokeWidth="2.9" />}
    <path
      d={filled ? 'M11 16.5 L14.5 20 L21.5 12.5' : 'M7.5 16.8 L13.5 22.8 L24.8 10.5'}
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCheckCirculo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke={SECONDARY} strokeWidth="2.9" />
    <path
      d="M11 16.5 L14.5 20 L21.5 12.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCasilla: React.FC<AManoIconProps> = ({ className, filled }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="5.5" width="21" height="21" rx="4.5" stroke="currentColor" strokeWidth="2.9" />
    {filled && (
      <path
        d="M11 16.2 L14.5 19.8 L21.2 12.5"
        stroke={SECONDARY}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

export const IconEditar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6.5 25.5 L11.5 24.2 L24.5 11.2 C25.5 10.2 25.5 8.6 24.5 7.6 L24.4 7.5 C23.4 6.5 21.8 6.5 20.8 7.5 L7.8 20.5 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path
      d="M18.2 10.2 L21.8 13.8 M16 25.5 H26"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconReiniciar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7 12 C8.8 8.2 12.2 6 16.2 6 C21.8 6 26.2 10.5 26.2 16 C26.2 21.5 21.8 26 16.2 26 C11.4 26 7.4 22.8 6.2 18.4"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M6.5 6.8 V12.5 H12.2"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconDescargar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 5.5 V19.5 M11 15 L16 20 L21 15"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 22.5 V24.5 C6.5 25.6 7.4 26.5 8.5 26.5 H23.5 C24.6 26.5 25.5 25.6 25.5 24.5 V22.5"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const IconImpresora: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M9.5 11.5 V6 H22.5 V11.5 M9.5 21.5 H6.5 C5.7 21.5 5 20.8 5 20 V13.5 C5 12.4 5.9 11.5 7 11.5 H25 C26.1 11.5 27 12.4 27 13.5 V20 C27 20.8 26.3 21.5 25.5 21.5 H22.5"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <rect x="9.5" y="18.5" width="13" height="8" rx="2" stroke={SECONDARY} strokeWidth="2.8" />
  </svg>
);

export const IconEnlaceExterno: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M14.5 7.5 H8.5 C6.8 7.5 5.5 8.8 5.5 10.5 V23.5 C5.5 25.2 6.8 26.5 8.5 26.5 H21.5 C23.2 26.5 24.5 25.2 24.5 23.5 V17.5"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <path
      d="M18.5 5.5 H26.5 V13.5 M26 6 L15 17"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconAlerta: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 5 L27 25 H5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M16 12.5 V18" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" />
    <circle cx="16" cy="21.5" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconInfo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="3" />
    <path d="M16 14.5 V21.5" stroke={SECONDARY} strokeWidth="3.1" strokeLinecap="round" />
    <circle cx="16" cy="10.5" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconReloj: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M16 10.5 V16.5 L20.5 19"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconTelefono: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8.5 6.5 H12.8 L14.8 11.8 L12.2 13.8 C13.5 16.5 15.5 18.5 18.2 19.8 L20.2 17.2 L25.5 19.2 V23.5 C25.5 25 24.2 26 22.8 25.8 C13.8 24.8 7.2 18.2 6.2 9.2 C6 7.8 7 6.5 8.5 6.5 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path
      d="M19 7.5 C21.8 8 24 10.2 24.5 13"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinecap="round"
    />
  </svg>
);

export const IconPlay: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M10 7.5 L24.5 16 L10 24.5 Z"
      fill={SECONDARY}
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconPausa: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M11.5 7.5 V24.5" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
    <path d="M20.5 7.5 V24.5" stroke={SECONDARY} strokeWidth="3.6" strokeLinecap="round" />
  </svg>
);

export const IconVolumen: React.FC<AManoIconProps> = ({ className, filled }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6 13 H10.5 L17 7.5 V24.5 L10.5 19 H6 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    {filled === false ? (
      <path d="M21 12.5 L26.5 19.5 M26.5 12.5 L21 19.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
    ) : (
      <path
        d="M21 12 C22.5 13.8 22.5 18.2 21 20 M24.2 9 C27 12.5 27 19.5 24.2 23"
        stroke={SECONDARY}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const IconSilencio: React.FC<AManoIconProps> = ({ className }) => (
  <IconVolumen className={className} filled={false} />
);

export const IconBandera: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M8 5.5 V26.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" />
    <path
      d="M8 7 H24 L20.5 12 L24 17 H8"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCandado: React.FC<AManoIconProps> = ({ className, filled }) => (
  <svg {...svgProps(className)}>
    <rect x="6.5" y="14" width="19" height="12.5" rx="3.2" stroke="currentColor" strokeWidth="3" />
    <path
      d={filled === false ? 'M10.5 14 V10 C10.5 7 13 5 16 5 C18.2 5 20 6 21 7.6' : 'M10.5 14 V10 C10.5 7 13 5 16 5 C19 5 21.5 7 21.5 10 V14'}
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="16" cy="20.2" r="1.6" fill="currentColor" />
  </svg>
);

export const IconEscudo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 4.8 L25.5 8.8 V15.5 C25.5 21.2 21.3 25.4 16 27.2 C10.7 25.4 6.5 21.2 6.5 15.5 V8.8 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M12 16 L14.8 18.8 L20.5 13"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCamara: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 11.5 C5.5 10 6.7 8.8 8.2 8.8 H11 L13 6 H19 L21 8.8 H23.8 C25.3 8.8 26.5 10 26.5 11.5 V23 C26.5 24.5 25.3 25.8 23.8 25.8 H8.2 C6.7 25.8 5.5 24.5 5.5 23 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="17.2" r="4.2" stroke={SECONDARY} strokeWidth="2.9" />
  </svg>
);

export const IconCargando: React.FC<AManoIconProps> = ({ className = 'w-5 h-5 animate-spin' }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10" stroke={SECONDARY} strokeOpacity="0.35" strokeWidth="3.2" />
    <path
      d="M16 6 A10 10 0 0 1 26 16"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

export const IconSinResultados: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="14.2" cy="14.2" r="8" stroke="currentColor" strokeWidth="3" />
    <path d="M20.5 20.5 L26.5 26.5" stroke={SECONDARY} strokeWidth="3.2" strokeLinecap="round" />
    <path
      d="M11.8 11.8 L16.6 16.6 M16.6 11.8 L11.8 16.6"
      stroke={SECONDARY}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

export const IconFiltro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 8.5 H26.5 L18.5 17.5 V25 L13.5 27 V17.5 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M10 12.5 H22" stroke={SECONDARY} strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export const IconOrdenar: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M10 6.5 V25 M6 10.5 L10 6.5 L14 10.5" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22 25.5 V7 M18 21.5 L22 25.5 L26 21.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconSmartphone: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="8.5" y="4.5" width="15" height="23" rx="3.4" stroke="currentColor" strokeWidth="3" />
    <path d="M14 23 H18 M13 8.5 H19" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconHojaCalculo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M8 5.5 H19.5 L24.5 10.5 V26.5 H8 Z" stroke="currentColor" strokeWidth="2.9" strokeLinejoin="round" />
    <path
      d="M11.5 15.5 H20.5 M11.5 20 H20.5 M15.5 12.5 V23"
      stroke={SECONDARY}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

export const IconBorrarTecla: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M11 7.5 H26 C26.8 7.5 27.5 8.2 27.5 9 V23 C27.5 23.8 26.8 24.5 26 24.5 H11 L4.5 16 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M15 12.5 L22 19.5 M22 12.5 L15 19.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconDestello: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 4.5 C16.8 11 19 13.2 25.5 14 C19 14.8 16.8 17 16 23.5 C15.2 17 13 14.8 6.5 14 C13 13.2 15.2 11 16 4.5 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="24" r="2" fill={SECONDARY} />
  </svg>
);

export const IconLlave: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="10.5" cy="16" r="5" stroke="currentColor" strokeWidth="3" />
    <path d="M15.5 16 H26.5 V20 M22.5 16 V19.5" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconQr: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" stroke="currentColor" strokeWidth="2.8" />
    <rect x="18.5" y="5.5" width="8" height="8" rx="1.8" stroke={SECONDARY} strokeWidth="2.8" />
    <rect x="5.5" y="18.5" width="8" height="8" rx="1.8" stroke={SECONDARY} strokeWidth="2.8" />
    <path d="M18.5 18.5 H21.5 M25.5 18.5 V21.5 M18.5 24.5 H25.5 V26.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconTarjeta: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="4.5" y="7.5" width="23" height="17" rx="3.4" stroke="currentColor" strokeWidth="3" />
    <path d="M4.5 13 H27.5 M9 19.5 H14.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
  </svg>
);

export const IconUsuarioVerificado: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="13" cy="10.5" r="4.2" stroke="currentColor" strokeWidth="2.9" />
    <path d="M5.5 25 C6.2 20.5 9.5 18.5 13 18.5 C15.2 18.5 17 19.2 18.4 20.4" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" />
    <path d="M19 22.5 L21.8 25.2 L27 19.5" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconBanca: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M5.5 12 L16 6 L26.5 12 Z M5.5 25.5 H26.5" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.5 13.5 V24 M16 13.5 V24 M22.5 13.5 V24" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconLibro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 7.5 C9 6.5 13 7 16 9 C19 7 23 6.5 26.5 7.5 V24 C23 23 19 23.5 16 25.5 C13 23.5 9 23 5.5 24 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M16 9 V25" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconCorreo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="4.5" y="7.5" width="23" height="17" rx="3.2" stroke="currentColor" strokeWidth="2.9" />
    <path d="M6 9.5 L16 17 L26 9.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconWeb: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="2.9" />
    <path
      d="M5.5 16 H26.5 M16 5.5 C19.5 9.5 19.5 22.5 16 26.5 C12.5 22.5 12.5 9.5 16 5.5 Z"
      stroke={SECONDARY}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

export const IconPalmera: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M15.5 26.5 C15.5 20 16.5 14.5 19 10.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" />
    <path
      d="M19 10.5 C14.5 6.5 9 7.5 6.5 11.5 M19 10.5 C16.5 5 12 4.5 9 6.5 M19 10.5 C23 6.5 26.5 8.5 26.8 12.8 M19 10.5 C22 12 24 14.8 23.5 17.5"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinecap="round"
    />
    <path d="M7.5 26.5 H24.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconTermometro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M13.5 18.2 V8.5 C13.5 6.8 14.6 5.5 16 5.5 C17.4 5.5 18.5 6.8 18.5 8.5 V18.2 C20 19.2 21 20.8 21 22.6 C21 25.3 18.8 27.5 16 27.5 C13.2 27.5 11 25.3 11 22.6 C11 20.8 12 19.2 13.5 18.2 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M16 12 V22.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
    <circle cx="16" cy="22.5" r="2.2" fill={SECONDARY} />
  </svg>
);

export const IconLluvia: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M8.5 19.5 H23 C25.2 19.5 27 17.8 27 15.6 C27 13.5 25.3 11.8 23.2 11.8 C22.5 8.2 19.4 5.5 15.6 5.5 C11.4 5.5 8 8.8 8 13 C6.2 13.4 5 15 5 16.8 C5 18.3 6.5 19.5 8.5 19.5 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M10.5 23 L9 26.5 M16 23 L14.5 26.5 M21.5 23 L20 26.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconViento: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5 12.5 H21 C23 12.5 24.5 11 24.5 9 C24.5 7 23 5.5 21 5.5 C19.4 5.5 18.2 6.5 18 8"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <path
      d="M5 17.5 H24.5 C26.2 17.5 27.5 18.8 27.5 20.5 C27.5 22.2 26.2 23.5 24.5 23.5 C23 23.5 21.8 22.5 21.5 21"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <path d="M5 22.5 H15" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" />
  </svg>
);

export const IconHumedad: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 5 C16 5 8 14 8 19.8 C8 24.2 11.6 27.5 16 27.5 C20.4 27.5 24 24.2 24 19.8 C24 14 16 5 16 5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M12.5 20 C12.5 22.2 14 23.5 16 23.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

// ============================================================================
// 4. HERRAMIENTAS ESPECÍFICAS DE CALCULADORAS (DOS TONOS)
// ============================================================================

export const IconCalcBasica: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="6.5" y="4.5" width="19" height="23" rx="4.2" stroke="currentColor" strokeWidth="3" />
    <path
      d="M10.5 9.5 H21.5 M11 15.5 H14 M18 15.5 H21 M11 21 H14 M18 21 H21"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
  </svg>
);

export const IconCalcCientifica: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5 18.5 H8.5 L12.5 25.5 L17.5 7.5 H26.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19.5 15 L25 22.5 M25 15 L19.5 22.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
  </svg>
);

export const IconPorcentajes: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M7.5 24.5 L24.5 7.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="9.5" cy="9.5" r="3.2" stroke={SECONDARY} strokeWidth="2.9" />
    <circle cx="22.5" cy="22.5" r="3.2" stroke={SECONDARY} strokeWidth="2.9" />
  </svg>
);

export const IconReglaTres: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6.5 9.5 H13 M19 9.5 H25.5 M6.5 22.5 H13" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <path d="M10.5 19.5 L21.5 12.5 M19 22.5 H25.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
    <circle cx="22.2" cy="22.5" r="2.2" fill="currentColor" />
  </svg>
);

export const IconConversor: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6 11 H24.5 L20.5 6.8"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M26 21 H7.5 L11.5 25.2"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16" r="1.6" fill="currentColor" />
  </svg>
);

export const IconIva: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7.5 6.5 H24.5 V26 L21 23.5 L17.5 26 L14 23.5 L10.5 26 L7.5 23.5 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 18.5 L20 11.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
    <circle cx="12.5" cy="12" r="1.5" fill={SECONDARY} />
    <circle cx="19.5" cy="18" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconIslr: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 5 L25 9 V15.5 C25 21 21 25.2 16 27 C11 25.2 7 21 7 15.5 V9 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12.5 16 H19.5 M16 12.5 V19.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconNomina: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="10" width="21" height="16" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M11.5 10 V7.5 C11.5 6.4 12.4 5.5 13.5 5.5 H18.5 C19.6 5.5 20.5 6.4 20.5 7.5 V10 M5.5 16.5 H26.5"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16.5" r="1.8" fill="currentColor" />
  </svg>
);

export const IconPrecioMargen: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M15.5 5.5 H24.5 C25.6 5.5 26.5 6.4 26.5 7.5 V16.5 L16 27 L5 16 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.5 16.5 L15.5 12.5 L19.5 16"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="21.2" cy="10.8" r="1.8" fill={SECONDARY} />
  </svg>
);

export const IconVuelto: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="7.5" width="21" height="17" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M18.5 14 H26.5 V18.5 H18.5 C17.1 18.5 16 17.4 16 16 C16 14.9 17.1 14 18.5 14 Z"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <circle cx="18.8" cy="16.2" r="1.4" fill="currentColor" />
  </svg>
);

export const IconPromedio: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6.5 25 V17 M13 25 V11.5 M19.5 25 V14.5 M26 25 V7.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" />
    <path
      d="M6 12 L13 7.5 L19.5 10.5 L26 5.5"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ============================================================================
// 5. HERRAMIENTAS DE FINANZAS (DOS TONOS)
// ============================================================================

export const IconTasasBcv: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M16 4.5 V27.5" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" />
    <path
      d="M21 10 C21 8 18.8 6.8 16 6.8 C12.8 6.8 10.8 8.3 10.8 10.8 C10.8 13.5 13.4 14.7 16.4 15.5 C19.6 16.3 21.5 17.6 21.5 20.5 C21.5 23.2 19.2 25 15.8 25 C12.6 25 10.5 23.5 10.2 21.5"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconDivisas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="12" cy="15.5" r="6.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M19.5 10 C22.5 10.4 25 13 25 16.2 C25 19.6 22.2 22.3 18.8 22.3"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="12" cy="15.5" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconPagoMovil: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="8.5" y="4.5" width="15" height="23" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M13 11 H19 M16 14 V19 M13 16.5 H19 M14 23.5 H18"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconP2p: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6.5 11.5 H22 M18.5 7.5 L22.5 11.5 L18.5 15.5"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M25.5 20.5 H10 M13.5 16.5 L9.5 20.5 L13.5 24.5"
      stroke={SECONDARY}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="25" cy="11.5" r="1.6" fill={SECONDARY} />
    <circle cx="7" cy="20.5" r="1.6" fill="currentColor" />
  </svg>
);

export const IconComparadorPrecios: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M15.5 5.5 H24.5 C25.6 5.5 26.5 6.4 26.5 7.5 V16.5 L16 27 L5 16 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M11 16.5 H18.5 M14.8 13 V20" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="21.5" cy="10.5" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconCalendarioTributario: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="7.5" width="21" height="19" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path d="M11 4.5 V8 M21 4.5 V8 M5.5 13 H26.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M12 19.5 L14.8 22.2 L20.5 16.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconHistorial: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="6" y="5.5" width="20" height="21" rx="3.2" stroke="currentColor" strokeWidth="2.9" />
    <path d="M11 11.5 H21 M11 16.5 H21 M11 21.5 H17" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
  </svg>
);

export const IconGraficos: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M5.5 25.5 H26.5 M5.5 25.5 V6.5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
    <path
      d="M9 20 L14.5 14 L19 17.5 L25.5 9"
      stroke="currentColor"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="25.5" cy="9" r="1.8" fill={SECONDARY} />
  </svg>
);

export const IconMercados: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 12 H26.5 L24.5 24.5 C24.3 25.6 23.4 26.5 22.3 26.5 H9.7 C8.6 26.5 7.7 25.6 7.5 24.5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M11 12 V9 C11 6.8 13.2 5 16 5 C18.8 5 21 6.8 21 9 V12 M12.5 18.5 H19.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
    />
  </svg>
);

export const IconCotizaciones: React.FC<AManoIconProps> = IconP2p;

// ============================================================================
// 6. DEPORTES Y ENTRENAMIENTO (DOS TONOS)
// ============================================================================

export const IconCronometro: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M12.5 4.5 H19.5 M16 4.5 V7.8" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
    <circle cx="16" cy="17.2" r="9.5" stroke="currentColor" strokeWidth="3.1" />
    <path d="M16 17.2 L20.5 13" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" />
    <circle cx="16" cy="17.2" r="1.6" fill="currentColor" />
  </svg>
);

export const IconFutbol: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M16 11.2 L20.4 14.4 L18.7 19.6 H13.3 L11.6 14.4 Z"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinejoin="round"
    />
    <path
      d="M16 5.5 V11.2 M25.5 12.5 L20.4 14.4 M22 24.5 L18.7 19.6 M10 24.5 L13.3 19.6 M6.5 12.5 L11.6 14.4"
      stroke={SECONDARY}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const IconBeisbol: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M10.2 8.2 C13.2 12.6 13.2 19.4 10.2 23.8 M21.8 8.2 C18.8 12.6 18.8 19.4 21.8 23.8"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconBaloncesto: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M5.5 16 H26.5 M16 5.5 V26.5 M9.5 7.5 C12.8 12.2 12.8 19.8 9.5 24.5 M22.5 7.5 C19.2 12.2 19.2 19.8 22.5 24.5"
      stroke={SECONDARY}
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

export const IconCompeticiones: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M9.5 6 H22.5 V13.5 C22.5 17.5 19.6 20.5 16 20.5 C12.4 20.5 9.5 17.5 9.5 13.5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 8.5 H6 C6 12.5 7.5 14.5 9.5 14.5 M22.5 8.5 H26 C26 12.5 24.5 14.5 22.5 14.5 M16 20.5 V26 M11 26 H21"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCalendarioDep: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="7.5" width="21" height="19" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path d="M11 4.5 V8 M21 4.5 V8 M5.5 13 H26.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="16" cy="19.5" r="2.2" fill={SECONDARY} />
  </svg>
);

export const IconResultados: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="4.5" y="8" width="23" height="16" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M16 8 V24 M9 14 H12 M20 14 H23 M9 18 H12 M20 18 H23"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinecap="round"
    />
  </svg>
);

export const IconClasificaciones: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 25.5 V16.5 H12.5 V25.5 M12.5 25.5 V8.5 H19.5 V25.5 M19.5 25.5 V13.5 H26.5 V25.5"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="5" r="1.7" fill={SECONDARY} />
  </svg>
);

export const IconEquipos: React.FC<AManoIconProps> = IconPersonas;

export const IconEstadisticas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6.5 24.5 V17.5 M12.8 24.5 V11 M19.2 24.5 V14.5 M25.5 24.5 V7.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="12.8" cy="7.5" r="1.6" fill={SECONDARY} />
    <circle cx="25.5" cy="4.8" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconHiit: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M17.5 4.5 L8.5 17 H16 L14.5 27.5 L23.5 15 H16 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconRitmo: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6 19.5 C6 13.5 10.5 9 16 9 C21.5 9 26 13.5 26 19.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" />
    <path d="M16 19.5 L21.5 13.5" stroke={SECONDARY} strokeWidth="3" strokeLinecap="round" />
    <circle cx="16" cy="19.5" r="2" fill="currentColor" />
  </svg>
);

// ============================================================================
// 7. COMIDA Y NUTRICIÓN (DOS TONOS)
// ============================================================================

export const IconComidaEscaner: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 11 V8.5 C5.5 6.8 6.8 5.5 8.5 5.5 H11 M21 5.5 H23.5 C25.2 5.5 26.5 6.8 26.5 8.5 V11 M26.5 21 V23.5 C26.5 25.2 25.2 26.5 23.5 26.5 H21 M11 26.5 H8.5 C6.8 26.5 5.5 25.2 5.5 23.5 V21"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M11 16 C11 19 13.2 21.5 16 21.5 C18.8 21.5 21 19 21 16 H11 Z"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="11.5" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconCodigoBarras: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6 8 V24 M11 8 V24 M16 8 V21 M21 8 V24 M26 8 V24" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M4.5 16 H27.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconAlimentos: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 10.5 C11 9.5 7 13 7 18.2 C7 23.4 10.8 26.8 14.5 26.5 C15.4 26.4 16 25.8 16 25.8 C16 25.8 16.6 26.4 17.5 26.5 C21.2 26.8 25 23.4 25 18.2 C25 13 21 9.5 16 10.5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M16 10 C16 7 18.2 5 21 5" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
  </svg>
);

export const IconNutricion: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 25.5 C16 25.5 6.5 19.5 6.5 12.8 C6.5 9.2 9.4 6.5 12.8 6.5 C14.6 6.5 16 7.5 16 7.5 C16 7.5 17.4 6.5 19.2 6.5 C22.6 6.5 25.5 9.2 25.5 12.8 C25.5 19.5 16 25.5 16 25.5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M10.5 14.5 H13.5 L15 11.5 L17 17.5 L18.5 14.5 H21.5"
      stroke={SECONDARY}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconIngredientes: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M7 25 C7 15.5 13 7 25 7 C25 18.5 16.5 25 7 25 Z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
    <path d="M7 25 L19 13" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconRecetas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M9 5.5 V12.5 C9 14 10.5 15 12 15 V26.5 M12 5.5 V11 M15 5.5 V12.5 C15 14 13.5 15 12 15"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22.5 5.5 V26.5 M22.5 5.5 C20 6.8 19.2 10.5 19.5 14.5 H22.5"
      stroke={SECONDARY}
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconListaCompras: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 13.5 H26.5 L24.2 24.5 C24 25.6 23 26.5 21.8 26.5 H10.2 C9 26.5 8 25.6 7.8 24.5 Z"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M10.5 13.5 L14 6.5 M21.5 13.5 L18 6.5 M13.5 20 L15.5 22 L19.5 18"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ============================================================================
// 8. UBICACIÓN, TERRITORIO Y SERVICIOS (DOS TONOS)
// ============================================================================

export const IconGps: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="8.5" stroke="currentColor" strokeWidth="3" />
    <path d="M16 4 V8 M16 24 V28 M4 16 H8 M24 16 H28" stroke={SECONDARY} strokeWidth="2.9" strokeLinecap="round" />
    <circle cx="16" cy="16" r="2.4" fill={SECONDARY} />
  </svg>
);

export const IconCoordenadas: React.FC<AManoIconProps> = IconWeb;

export const IconMapa: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 8 L12.5 5.5 L19.5 8.5 L26.5 6 V24 L19.5 26.5 L12.5 23.5 L5.5 26 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M12.5 5.5 V23.5 M19.5 8.5 V26.5" stroke={SECONDARY} strokeWidth="2.7" />
  </svg>
);

export const IconBrujula: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M19.8 12.2 L17.4 17.4 L12.2 19.8 L14.6 14.6 Z"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16" r="1.4" fill="currentColor" />
  </svg>
);

export const IconDistancias: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M6.5 11.5 H25.5 V20.5 H6.5 Z" stroke="currentColor" strokeWidth="2.9" strokeLinejoin="round" />
    <path d="M11 11.5 V15.5 M16 11.5 V17 M21 11.5 V15.5" stroke={SECONDARY} strokeWidth="2.7" strokeLinecap="round" />
  </svg>
);

export const IconRutas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M8.5 23.5 C8.5 17 23.5 17 23.5 9.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" />
    <circle cx="8.5" cy="24" r="2.8" stroke={SECONDARY} strokeWidth="2.8" />
    <circle cx="23.5" cy="8.5" r="2.8" stroke={SECONDARY} strokeWidth="2.8" />
    <circle cx="23.5" cy="8.5" r="1.2" fill="currentColor" />
  </svg>
);

export const IconUbicacionActual: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M25.5 6.5 L5.5 15 L14.5 17.5 L17 26.5 Z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconServicios: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6.5 26.5 V8.5 C6.5 6.8 7.8 5.5 9.5 5.5 H16.5 C18.2 5.5 19.5 6.8 19.5 8.5 V26.5 M19.5 14 H23.5 C24.9 14 26 15.1 26 16.5 V26.5"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M11 11 H15 M11 16 H15 M11 21 H15 M5 26.5 H27" stroke={SECONDARY} strokeWidth="2.7" strokeLinecap="round" />
  </svg>
);

export const IconDirectorio: React.FC<AManoIconProps> = IconServicios;

export const IconPostales: React.FC<AManoIconProps> = IconCorreo;

export const IconEmergencias: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7.5 10 C7.5 7 10 5 12.5 6.8 L14.5 9.8 C15.2 10.8 14.8 12.2 13.7 12.8 L12.5 13.5 C13.5 16 15.8 18.3 18.5 19.5 L19.2 18.3 C19.8 17.2 21.2 16.8 22.2 17.5 L25.2 19.5 C27 20.8 25.5 24.5 22.5 25 C14.5 26 6.5 18 7.5 10 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M19 6.5 C22.5 7 25 9.5 25.5 13 M19 10 C20.8 10.4 21.6 11.4 22 13" stroke={SECONDARY} strokeWidth="2.7" strokeLinecap="round" />
  </svg>
);

export const IconClimaSismos: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5 17.5 H9.5 L13 10.5 L16.8 22.5 L20.5 13.5 L23 17.5 H27"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="7" r="1.8" fill={SECONDARY} />
  </svg>
);

// ============================================================================
// 9. ORGANIZACIÓN Y VIAJES (DOS TONOS)
// ============================================================================

export const IconNotas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M7.5 5.5 H24.5 V20 L19.5 26.5 H7.5 Z" stroke="currentColor" strokeWidth="2.9" strokeLinejoin="round" />
    <path
      d="M18.5 26.5 V20 H24.5 M11.5 11.5 H20.5 M11.5 16 H17.5"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconTareas: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="6" y="6" width="20" height="20" rx="4.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M11.2 16 L14.8 19.5 L21.2 12.8"
      stroke={SECONDARY}
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCalendarioOrg: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5.5" y="7.5" width="21" height="19" rx="3.5" stroke="currentColor" strokeWidth="3" />
    <path
      d="M11 4.5 V8 M21 4.5 V8 M5.5 13 H26.5 M10.5 18 H14.5 M17.5 18 H21.5 M10.5 22 H14.5"
      stroke={SECONDARY}
      strokeWidth="2.7"
      strokeLinecap="round"
    />
  </svg>
);

export const IconRecordatorios: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M9.5 20.5 V14 C9.5 10.1 12.4 7 16 7 C19.6 7 22.5 10.1 22.5 14 V20.5 L25 23 H7 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path
      d="M13.5 26 C14.2 27 15 27.5 16 27.5 C17 27.5 17.8 27 18.5 26 M16 4.5 V6.8"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconTransporte: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M7 9.5 C7 7.5 8.5 6 10.5 6 H21.5 C23.5 6 25 7.5 25 9.5 V20 C25 21.6 23.7 23 22 23 H10 C8.3 23 7 21.6 7 20 Z"
      stroke="currentColor"
      strokeWidth="2.9"
    />
    <path d="M7 15 H25 M10.5 23 V26 M21.5 23 V26" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="11" cy="19" r="1.4" fill="currentColor" />
    <circle cx="21" cy="19" r="1.4" fill="currentColor" />
  </svg>
);

export const IconHoteles: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 25 V9 M5.5 20 H26.5 V25 M13.5 20 V13.5 H23.5 C25.2 13.5 26.5 14.8 26.5 16.5 V20"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9.8" cy="15.5" r="2.2" stroke={SECONDARY} strokeWidth="2.7" />
  </svg>
);

export const IconAviones: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M5.5 16 H26.5 L21.5 11.5 M13 16 L17.5 6.5 L20 6.5 L17.5 16 M13 16 L17.5 25.5 L20 25.5 L17.5 16"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="25" cy="16" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconDocumentos: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M8 5.5 H19.5 L24.5 10.5 V26.5 H8 Z" stroke="currentColor" strokeWidth="2.9" strokeLinejoin="round" />
    <path d="M19 5.5 V11 H24.5 M12 16 H20 M12 20.5 H17.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconTramites: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="7" y="5.5" width="18" height="21" rx="3.2" stroke="currentColor" strokeWidth="2.9" />
    <path
      d="M11.5 15 L14.5 18 L20.5 11.5 M11.5 22 H20.5"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCedula: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <rect x="5" y="7.5" width="22" height="17" rx="3.2" stroke="currentColor" strokeWidth="2.9" />
    <circle cx="11.5" cy="15.5" r="2.6" stroke={SECONDARY} strokeWidth="2.7" />
    <path d="M17.5 13 H23 M17.5 17.5 H22" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconComunicaciones: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M16 14 V26.5 M10.5 26.5 H21.5 M11.5 9.5 C14 7.5 18 7.5 20.5 9.5 M8 6.5 C12.5 3.5 19.5 3.5 24 6.5"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="16" cy="13.5" r="2.2" fill="currentColor" />
  </svg>
);

export const IconUniversidades: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M4.5 13 L16 7.5 L27.5 13 L16 18.5 Z" stroke="currentColor" strokeWidth="2.9" strokeLinejoin="round" />
    <path
      d="M9.5 16 V22 C9.5 23.8 12.4 25.5 16 25.5 C19.6 25.5 22.5 23.8 22.5 22 V16 M25.5 14 V21"
      stroke={SECONDARY}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const IconPulso: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M4.5 16 H9.5 L12.8 8.5 L17.2 23.5 L21 13 L23.2 16 H27.5"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12.8" cy="8.5" r="1.7" fill={SECONDARY} />
  </svg>
);

export const IconConductor: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path
      d="M6 17 L8.8 10.5 C9.4 9.2 10.7 8.5 12.1 8.5 H19.9 C21.3 8.5 22.6 9.2 23.2 10.5 L26 17 V23 H6 Z"
      stroke="currentColor"
      strokeWidth="2.9"
      strokeLinejoin="round"
    />
    <path d="M8.5 23 V26 M23.5 23 V26 M11 18 H21" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="10.2" cy="19.5" r="1.4" fill="currentColor" />
    <circle cx="21.8" cy="19.5" r="1.4" fill="currentColor" />
  </svg>
);

export const IconVehiculos: React.FC<AManoIconProps> = IconConductor;

export const IconPatrimonio: React.FC<AManoIconProps> = ({ className }) => (
  <svg {...svgProps(className)}>
    <path d="M5.5 12.5 L16 6 L26.5 12.5 Z M6 26 H26" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.5 13 V25.5 M16 13 V25.5 M22.5 13 V25.5" stroke={SECONDARY} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const AMANO_ICON_REGISTRY = {
  cinta: IconCintaAMano,
  inicio: IconInicio,
  favoritos: IconFavoritos,
  buscar: IconBuscar,
  explorar: IconExplorar,
  modulos: IconExplorar,
  recientes: IconRecientes,
  ajustes: IconAjustes,
  perfil: IconPerfil,
  personas: IconPersonas,
  volver: IconVolver,
  'flecha-derecha': IconFlechaDerecha,
  'flecha-arriba': IconFlechaArriba,
  'flecha-abajo': IconFlechaAbajo,
  intercambiar: IconIntercambiar,
  'chevron-arriba': IconChevronArriba,
  'chevron-abajo': IconChevronAbajo,
  'chevron-derecha': IconChevronDerecha,
  'chevron-izquierda': IconChevronIzquierda,
  compartir: IconCompartir,
  escaner: IconEscaner,
  'tema-claro': IconTemaClaro,
  'tema-oscuro': IconTemaOscuro,
  instalar: IconInstalar,
  offline: IconOffline,
  online: IconOnline,
  cerrar: IconCerrar,
  mas: IconMas,
  menos: IconMenos,
  'agregar-cuadro': IconAgregarCuadro,
  eliminar: IconEliminar,
  copiar: IconCopiar,
  check: IconCheck,
  'check-circulo': IconCheckCirculo,
  casilla: IconCasilla,
  editar: IconEditar,
  reiniciar: IconReiniciar,
  descargar: IconDescargar,
  impresora: IconImpresora,
  'enlace-externo': IconEnlaceExterno,
  alerta: IconAlerta,
  info: IconInfo,
  reloj: IconReloj,
  telefono: IconTelefono,
  play: IconPlay,
  pausa: IconPausa,
  volumen: IconVolumen,
  silencio: IconSilencio,
  bandera: IconBandera,
  candado: IconCandado,
  escudo: IconEscudo,
  camara: IconCamara,
  cargando: IconCargando,
  'sin-resultados': IconSinResultados,
  filtro: IconFiltro,
  ordenar: IconOrdenar,
  smartphone: IconSmartphone,
  'hoja-calculo': IconHojaCalculo,
  'borrar-tecla': IconBorrarTecla,
  destello: IconDestello,
  llave: IconLlave,
  qr: IconQr,
  tarjeta: IconTarjeta,
  'usuario-verificado': IconUsuarioVerificado,
  banca: IconBanca,
  libro: IconLibro,
  correo: IconCorreo,
  web: IconWeb,
  palmera: IconPalmera,
  termometro: IconTermometro,
  lluvia: IconLluvia,
  viento: IconViento,
  humedad: IconHumedad,

  calculadora: IconCalculadora,
  'calc-basica': IconCalcBasica,
  'calc-cientifica': IconCalcCientifica,
  porcentajes: IconPorcentajes,
  'regla-tres': IconReglaTres,
  conversor: IconConversor,
  iva: IconIva,
  islr: IconIslr,
  nomina: IconNomina,
  'precio-margen': IconPrecioMargen,
  vuelto: IconVuelto,
  promedio: IconPromedio,

  finanzas: IconFinanzas,
  'tasas-bcv': IconTasasBcv,
  divisas: IconDivisas,
  'pago-movil': IconPagoMovil,
  p2p: IconP2p,
  comparador: IconComparadorPrecios,
  'calendario-tributario': IconCalendarioTributario,
  historial: IconHistorial,
  graficos: IconGraficos,
  mercados: IconMercados,
  cotizaciones: IconCotizaciones,

  deportes: IconDeportes,
  cronometro: IconCronometro,
  futbol: IconFutbol,
  beisbol: IconBeisbol,
  baloncesto: IconBaloncesto,
  competiciones: IconCompeticiones,
  'calendario-dep': IconCalendarioDep,
  resultados: IconResultados,
  clasificaciones: IconClasificaciones,
  equipos: IconEquipos,
  estadisticas: IconEstadisticas,
  hiit: IconHiit,
  ritmo: IconRitmo,

  comida: IconComida,
  'comida-escaner': IconComidaEscaner,
  'codigo-barras': IconCodigoBarras,
  alimentos: IconAlimentos,
  nutricion: IconNutricion,
  ingredientes: IconIngredientes,
  recetas: IconRecetas,
  'lista-compras': IconListaCompras,

  ubicacion: IconUbicacion,
  gps: IconGps,
  coordenadas: IconCoordenadas,
  mapa: IconMapa,
  brujula: IconBrujula,
  distancias: IconDistancias,
  rutas: IconRutas,
  'ubicacion-actual': IconUbicacionActual,
  servicios: IconServicios,
  directorio: IconDirectorio,
  postales: IconPostales,
  emergencias: IconEmergencias,
  'clima-sismos': IconClimaSismos,

  organizacion: IconOrganizacion,
  notas: IconNotas,
  tareas: IconTareas,
  'calendario-org': IconCalendarioOrg,
  recordatorios: IconRecordatorios,
  viajes: IconViajes,
  transporte: IconTransporte,
  hoteles: IconHoteles,
  aviones: IconAviones,
  documentos: IconDocumentos,
  tramites: IconTramites,
  cedula: IconCedula,
  comunicaciones: IconComunicaciones,
  universidades: IconUniversidades,
  pulso: IconPulso,
  conductor: IconConductor,
  vehiculos: IconVehiculos,
  patrimonio: IconPatrimonio,
} as const;

export type AManoIconName = keyof typeof AMANO_ICON_REGISTRY;

export const AManoIcon: React.FC<{
  name: AManoIconName;
  className?: string;
  filled?: boolean;
}> = ({ name, className = 'w-5 h-5', filled }) => {
  const IconComp = AMANO_ICON_REGISTRY[name] || IconExplorar;
  return <IconComp className={className} filled={filled} />;
};
