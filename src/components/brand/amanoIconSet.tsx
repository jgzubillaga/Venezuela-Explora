/**
 * Familia Oficial de Iconografía Vectorial A MANO — Identidad Tecnológica Venezolana.
 *
 * Sistema geométrico unificado de precisión:
 * - Lienzo normalizado 32×32 con trazos finos y precisos (1.9–2.25px), terminaciones redondeadas
 *   y proporciones equilibradas para legibilidad nítida desde 20px hasta 64px.
 * - Cromática del sistema:
 *   · Estructura principal (`currentColor`): Azul venezolano (#1456A0 / #63A4FF).
 *   · Segundo tono significativo (`var(--amano-icon-secondary)`): Amarillo vibrante (#F5C928).
 *   · Acento estratégico (`var(--amano-icon-alert)`): Rojo venezolano (#D7263D / #E34A59),
 *     reservado exclusivamente para alertas, emergencias, pulso crítico y haz de escáner.
 */

import React from 'react';

export type AManoIconSizeToken = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AManoIconProps {
  className?: string;
  size?: AManoIconSizeToken;
  filled?: boolean;
}

const SIZE_MAP: Record<AManoIconSizeToken, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
  xl: 'w-10 h-10',
};

const SECONDARY = 'var(--amano-icon-secondary, #F5C928)';
const ALERT = 'var(--amano-icon-alert, #D7263D)';

const svgProps = (className?: string, size?: AManoIconSizeToken) => ({
  viewBox: '0 0 32 32',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className: className || (size ? SIZE_MAP[size] : 'w-5 h-5'),
  'aria-hidden': true as const,
});

// ============================================================================
// 1. LOS 7 EMBLEMAS PRINCIPALES DE MÓDULOS + CINTA IDENTITARIA A MANO
// ============================================================================

/** Principio de identidad: doble cinta continua arquitectónica */
export const IconCintaAMano: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M4.5 23 C7.8 13.5 11.2 9.5 14.5 9.5 C17.8 9.5 21 14 23.5 23"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M12.5 23 C15.2 16 17.8 13 20.5 13 C23.2 13 25.5 16.5 27.5 23"
      stroke={SECONDARY}
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * 1. CALCULADORAS
 * Matriz matemática geométrica de 4 cuadrantes de precisión (+ − × =) con eje áureo dorado.
 * Transmite inteligencia matemática y versatilidad, lejos de una calculadora básica.
 */
export const IconCalculadora: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect
      x="5"
      y="5"
      width="22"
      height="22"
      rx="6.5"
      stroke="currentColor"
      strokeWidth="2.1"
    />
    <path
      d="M16 7.5 V24.5 M7.5 16 H24.5"
      stroke={SECONDARY}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* + en cuadrante superior izquierdo */}
    <path
      d="M9.6 11.2 H13.2 M11.4 9.4 V13"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* − en cuadrante superior derecho */}
    <path d="M18.8 11.2 H22.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    {/* × en cuadrante inferior izquierdo */}
    <path
      d="M10 19.4 L12.8 22.2 M12.8 19.4 L10 22.2"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* = dorado destacado en cuadrante inferior derecho */}
    <path
      d="M18.8 19.7 H22.4 M18.8 22.1 H22.4"
      stroke={SECONDARY}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16" r="2.1" fill={SECONDARY} stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

/**
 * 2. FINANZAS
 * Emblema orbital de flujo e intercambio financiero con vector ascendente dorado.
 * Evita barras genéricas; comunica evolución, divisas y análisis económico.
 */
export const IconFinanzas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle
      cx="16"
      cy="16"
      r="10.8"
      fill={SECONDARY}
      fillOpacity="0.08"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeDasharray="48 16"
      strokeLinecap="round"
    />
    <path
      d="M8 20.5 C10.8 20.5 12.2 14.5 15.2 14.5 C17.6 14.5 18.6 17.2 20.8 15.4 L25.2 10.6"
      stroke={SECONDARY}
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M21 10.2 H25.6 V14.8"
      stroke={SECONDARY}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9 24.5 H23"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="15.2" cy="14.5" r="2" fill="currentColor" />
  </svg>
);

/**
 * 3. DEPORTES
 * Emblema atlético universal: doble arco de pista/estadio en movimiento y estela de victoria.
 * Representa competición, dinamismo y múltiples disciplinas sin favorecer ni amontonar pelotas.
 */
export const IconDeportes: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    {/* Arco de estadio y pista exterior */}
    <path
      d="M6 21.5 C6 12.6 11.8 6.5 21 6.5 C23.2 6.5 25.2 6.9 26.8 7.6"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Cinta dinámica ascendente hacia el podio/meta */}
    <path
      d="M6.5 25.2 C11.5 23.2 15.2 18.6 17.5 12.2 C18.2 10.2 19.8 8.8 22 8.2"
      stroke={SECONDARY}
      strokeWidth="2.25"
      strokeLinecap="round"
    />
    {/* Segunda línea de velocidad paralela */}
    <path
      d="M11.5 25.5 C15.8 23.8 19.2 20.2 21.6 15.4"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Llama / estrella de victoria deportiva */}
    <path
      d="M23.5 5.2 L24.5 7.4 L26.8 8.2 L24.5 9.1 L23.5 11.4 L22.5 9.1 L20.2 8.2 L22.5 7.4 Z"
      fill={SECONDARY}
      stroke={SECONDARY}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * 4. COMIDA
 * Alimentación y análisis nutricional: retícula óptica de escáner alrededor de hoja/cuenco orgánico.
 * Une recetas cotidianas, escaneo de códigos y nutrición.
 */
export const IconComida: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    {/* Esquinas de retícula óptica de escaneo/análisis */}
    <path
      d="M5.5 10.5 V7.5 C5.5 6.4 6.4 5.5 7.5 5.5 H10.5 M21.5 5.5 H24.5 C25.6 5.5 26.5 6.4 26.5 7.5 V10.5 M26.5 21.5 V24.5 C26.5 25.6 25.6 26.5 24.5 26.5 H21.5 M10.5 26.5 H7.5 C6.4 26.5 5.5 25.6 5.5 24.5 V21.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Cuenco equilibrado de alimentación */}
    <path
      d="M9.2 17.2 H22.8 C22.2 20.6 19.4 22.8 16 22.8 C12.6 22.8 9.8 20.6 9.2 17.2 Z"
      fill={SECONDARY}
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Brote nutricional superior */}
    <path
      d="M16 17 V13.2 C16 10.8 17.8 9.2 20.2 9.2 C20.2 11.8 18.5 13.4 16 13.4"
      stroke={SECONDARY}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16 13.8 C13.5 13.8 11.8 12.2 11.8 9.8 C14 9.8 15.8 11.2 16 13.8 Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * 5. UBICACIÓN
 * Brújula geodésica arquitectónica con meridiano y aguja cardinal dual.
 * Símbolo geográfico contemporáneo y preciso sin recurrir al pin convencional.
 */
export const IconUbicacion: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.8" stroke="currentColor" strokeWidth="2.1" />
    {/* Marcas cardinales limpias */}
    <path
      d="M16 4.2 V7.2 M16 24.8 V27.8 M4.2 16 H7.2 M24.8 16 H27.8"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Rombo direccional norte en amarillo + sur en azul */}
    <path
      d="M16 8.5 L19.8 16 L16 15.2 L12.2 16 Z"
      fill={SECONDARY}
      fillOpacity="0.28"
      stroke={SECONDARY}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M16 23.5 L19.8 16 L16 16.8 L12.2 16 Z"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16" r="1.4" fill="currentColor" />
  </svg>
);

/**
 * 6. ORGANIZACIÓN
 * Agenda modular inteligente con lomo estructurado, líneas de control y verificación continua.
 */
export const IconOrganizacion: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect
      x="6.5"
      y="5"
      width="19"
      height="22"
      rx="4.2"
      stroke="currentColor"
      strokeWidth="2.1"
    />
    {/* Lomo / guía vertical del cuaderno */}
    <path d="M11.2 5 V27" stroke="currentColor" strokeWidth="1.8" />
    {/* Líneas de notas y trámites */}
    <path
      d="M14.5 11.2 H22 M14.5 15.6 H20"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Cinta de validación / tarea completada en amarillo */}
    <path
      d="M14.5 21 L16.8 23.2 L22 18"
      stroke={SECONDARY}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8.8" cy="11.2" r="1.1" fill={SECONDARY} />
    <circle cx="8.8" cy="16" r="1.1" fill={SECONDARY} />
    <circle cx="8.8" cy="20.8" r="1.1" fill={SECONDARY} />
  </svg>
);

/**
 * 7. VIAJES
 * Travesía y descubrimiento: horizonte curvo, ruta continua S y vector direccional dorado.
 * Transmite movimiento, camino y exploración sin depender de un avión genérico.
 */
export const IconViajes: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    {/* Arco de horizonte geográfico */}
    <path
      d="M5 20.5 C10.5 14 21.5 14 27 20.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.45"
    />
    {/* Trayectoria continua desde origen hacia destino */}
    <path
      d="M6.5 25 C10.5 25 11.5 18.8 15.5 15.5 C18.2 13.2 21.8 12.2 24.5 8.5"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="6.5" cy="25" r="2.2" fill={SECONDARY} stroke="currentColor" strokeWidth="1.6" />
    {/* Flecha / baliza de exploración dorada */}
    <path
      d="M20.2 6.8 L26.5 6 L25 12.2 L23.1 9.5 Z"
      fill={SECONDARY}
      fillOpacity="0.26"
      stroke={SECONDARY}
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

// ============================================================================
// 2. NAVEGACIÓN PRINCIPAL Y CONTROLES DE INTERFAZ
// ============================================================================

export const IconInicio: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.5 14.5 L16 5.8 L26.5 14.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 15.5 V24 C8.5 25.4 9.6 26.5 11 26.5 H21 C22.4 26.5 23.5 25.4 23.5 24 V15.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M13.5 21.5 H18.5" stroke={SECONDARY} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IconFavoritos: React.FC<AManoIconProps> = ({ className, size, filled }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M16 5.2 L19.2 11.7 L26.4 12.8 L21.2 17.8 L22.4 25 L16 21.6 L9.6 25 L10.8 17.8 L5.6 12.8 L12.8 11.7 Z"
      fill={filled ? SECONDARY : 'none'}
      fillOpacity={filled ? 0.34 : 0}
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {!filled && (
      <path
        d="M16 8.8 L17.9 12.7 L22.2 13.3"
        stroke={SECONDARY}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
    <circle cx="16" cy="16" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconBuscar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="14.2" cy="14.2" r="8" stroke="currentColor" strokeWidth="2.1" />
    <path d="M20.2 20.2 L26.2 26.2" stroke={SECONDARY} strokeWidth="2.35" strokeLinecap="round" />
    <path
      d="M11 11.2 C12.2 10 14 9.6 15.6 10.1"
      stroke={SECONDARY}
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

export const IconExplorar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2.5" stroke="currentColor" strokeWidth="2.05" />
    <rect x="18" y="18" width="8.5" height="8.5" rx="2.5" stroke="currentColor" strokeWidth="2.05" />
    <rect
      x="18"
      y="5.5"
      width="8.5"
      height="8.5"
      rx="2.5"
      fill={SECONDARY}
      fillOpacity="0.16"
      stroke={SECONDARY}
      strokeWidth="2.05"
    />
    <rect x="5.5" y="18" width="8.5" height="8.5" rx="2.5" stroke={SECONDARY} strokeWidth="2.05" />
  </svg>
);

export const IconRecientes: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M7.2 10.2 C9.4 7.2 12.6 5.8 16 5.8 C21.6 5.8 26.2 10.4 26.2 16 C26.2 21.6 21.6 26.2 16 26.2 C11 26.2 6.8 22.6 5.9 17.8"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M6.5 6.5 V10.6 H10.6 M16 10.8 V16.2 L20 18.5"
      stroke={SECONDARY}
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16.2" r="1.3" fill="currentColor" />
  </svg>
);

export const IconAjustes: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.5 10.8 H11.5 M17.5 10.8 H26.5 M5.5 21.2 H14.5 M20.5 21.2 H26.5"
      stroke={SECONDARY}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <circle cx="14.5" cy="10.8" r="2.8" stroke="currentColor" strokeWidth="2.1" />
    <circle cx="17.5" cy="21.2" r="2.8" stroke="currentColor" strokeWidth="2.1" />
  </svg>
);

export const IconPerfil: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="10.8" r="4.2" stroke="currentColor" strokeWidth="2.1" />
    <path
      d="M6.8 25.8 C7.8 21 11.6 18.8 16 18.8 C20.4 18.8 24.2 21 25.2 25.8"
      stroke={SECONDARY}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconPersonas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="12.2" cy="11" r="3.4" stroke="currentColor" strokeWidth="2.05" />
    <circle cx="21" cy="12" r="2.7" stroke={SECONDARY} strokeWidth="1.95" />
    <path
      d="M5.8 24.8 C6.5 20.6 9.2 18.8 12.2 18.8 C15.2 18.8 17.9 20.6 18.6 24.8"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M19.8 19.2 C22.6 19.5 25.2 21.2 26.2 24.6"
      stroke={SECONDARY}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const IconVolver: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M13.5 8.8 L6.2 16 L13.5 23.2"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M7.2 16 H25.8" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" />
  </svg>
);

export const IconFlechaDerecha: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M18.5 8.8 L25.8 16 L18.5 23.2"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M6.2 16 H24.8" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" />
  </svg>
);

export const IconFlechaArriba: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M8.8 13.5 L16 6.2 L23.2 13.5"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M16 7.2 V25.8" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" />
  </svg>
);

export const IconFlechaAbajo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M8.8 18.5 L16 25.8 L23.2 18.5"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M16 6.2 V24.8" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" />
  </svg>
);

export const IconIntercambiar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M7 11.2 H25 L21.2 7.4"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M25 20.8 H7 L10.8 24.6"
      stroke={SECONDARY}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconChevronArriba: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8.5 19.5 L16 12 L23.5 19.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconChevronAbajo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8.5 12.5 L16 20 L23.5 12.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconChevronDerecha: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M12.5 8.5 L20 16 L12.5 23.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconChevronIzquierda: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M19.5 8.5 L12 16 L19.5 23.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCompartir: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M20.8 8.8 L10.8 14.5 M20.8 23.2 L10.8 17.5" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <circle cx="23.5" cy="7.5" r="2.8" stroke="currentColor" strokeWidth="2" />
    <circle cx="8.2" cy="16" r="2.8" stroke="currentColor" strokeWidth="2" />
    <circle cx="23.5" cy="24.5" r="2.8" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const IconEscaner: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.5 11 V8.5 C5.5 6.8 6.8 5.5 8.5 5.5 H11 M21 5.5 H23.5 C25.2 5.5 26.5 6.8 26.5 8.5 V11 M26.5 21 V23.5 C26.5 25.2 25.2 26.5 23.5 26.5 H21 M11 26.5 H8.5 C6.8 26.5 5.5 25.2 5.5 23.5 V21"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path d="M9 16 H23" stroke={ALERT} strokeWidth="2.05" strokeLinecap="round" />
    <path d="M12 11.2 V13.2 M16 11.2 V13.2 M20 11.2 V13.2" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconTemaClaro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="4.8" fill={SECONDARY} fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
    <path
      d="M16 4.8 V7.2 M16 24.8 V27.2 M4.8 16 H7.2 M24.8 16 H27.2 M8.1 8.1 L9.8 9.8 M22.2 22.2 L23.9 23.9 M23.9 8.1 L22.2 9.8 M9.8 22.2 L8.1 23.9"
      stroke={SECONDARY}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const IconTemaOscuro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M23.5 19.6 C21.8 20.4 19.9 20.8 17.8 20.8 C12.4 20.8 8.2 16.6 8.2 11.2 C8.2 9.2 8.8 7.4 9.8 5.9 C6.7 7.5 4.8 10.7 4.8 14.3 C4.8 20.1 9.5 24.8 15.3 24.8 C19.3 24.8 22.7 22.5 24.4 19.1 Z"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="22.4" cy="9" r="1.8" fill={SECONDARY} />
  </svg>
);

export const IconInstalar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M16 5.8 V19.5 M11.2 15.2 L16 20 L20.8 15.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 21.5 V24 C6.5 25.4 7.6 26.5 9 26.5 H23 C24.4 26.5 25.5 25.4 25.5 24 V21.5"
      stroke={SECONDARY}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const IconOffline: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.2 13 C11.2 8 20.8 8 26.8 13 M9.2 17.4 C13 14.3 19 14.3 22.8 17.4"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
    />
    <path d="M6.2 25.8 L25.8 6.2" stroke={ALERT} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="23.4" r="1.7" fill={SECONDARY} />
  </svg>
);

export const IconOnline: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 13.5 C11.6 8.2 20.4 8.2 26.2 13.5" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <path d="M9.8 18 C13.3 14.7 18.7 14.7 22.2 18" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="22.8" r="2" fill={SECONDARY} />
  </svg>
);

// ============================================================================
// 3. ACCIONES Y ESTADOS COMUNES
// ============================================================================

export const IconCerrar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8.8 8.8 L23.2 23.2" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" />
    <path d="M23.2 8.8 L8.8 23.2" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" />
  </svg>
);

export const IconMas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 6.8 V25.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M6.8 16 H25.2" stroke={SECONDARY} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IconMenos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.8 16 H25.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IconAgregarCuadro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.5" y="5.5" width="21" height="21" rx="4.5" stroke="currentColor" strokeWidth="2.05" />
    <path d="M16 11.2 V20.8 M11.2 16 H20.8" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const IconEliminar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.8 9.5 H25.2 M12.5 5.8 H19.5" stroke={ALERT} strokeWidth="2.05" strokeLinecap="round" />
    <path
      d="M9.5 10 V23.8 C9.5 25.2 10.6 26.2 12 26.2 H20 C21.4 26.2 22.5 25.2 22.5 23.8 V10"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M13.5 14.5 V21.5 M18.5 14.5 V21.5" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconCopiar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="11" y="10" width="15" height="16.5" rx="3.2" stroke="currentColor" strokeWidth="2.05" />
    <path
      d="M8.5 21 C7 21 6 20 6 18.5 V8.5 C6 6.8 7.3 5.5 9 5.5 H18.5 C20 5.5 21 6.5 21 8"
      stroke={SECONDARY}
      strokeWidth="2.05"
      strokeLinecap="round"
    />
  </svg>
);

export const IconCheck: React.FC<AManoIconProps> = ({ className, size, filled }) => (
  <svg {...svgProps(className, size)}>
    {filled && <circle cx="16" cy="16" r="10.2" stroke={SECONDARY} strokeWidth="2.05" />}
    <path
      d={filled ? 'M11.2 16.5 L14.5 19.8 L21.2 12.8' : 'M7.8 16.8 L13.5 22.5 L24.5 10.8'}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCheckCirculo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" fill={SECONDARY} fillOpacity="0.12" stroke={SECONDARY} strokeWidth="2.05" />
    <path d="M11.2 16.5 L14.5 19.8 L21.2 12.8" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCasilla: React.FC<AManoIconProps> = ({ className, size, filled }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.5" y="5.5" width="21" height="21" rx="4.5" stroke="currentColor" strokeWidth="2.05" />
    {filled && (
      <path d="M11 16.2 L14.5 19.8 L21.2 12.5" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

export const IconEditar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M6.8 25.2 L11.6 24 L24.4 11.2 C25.3 10.3 25.3 8.8 24.4 7.9 L24.1 7.6 C23.2 6.7 21.7 6.7 20.8 7.6 L8 20.4 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M18.2 10.2 L21.8 13.8 M16 25.5 H25.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconReiniciar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M7.2 12 C9 8.3 12.3 6.2 16.2 6.2 C21.6 6.2 26 10.6 26 16 C26 21.4 21.6 25.8 16.2 25.8 C11.5 25.8 7.6 22.6 6.4 18.4"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path d="M6.8 7 V12.4 H12.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconDescargar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 5.8 V19.2 M11.2 14.8 L16 19.6 L20.8 14.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 22.5 V24.5 C6.5 25.6 7.4 26.5 8.5 26.5 H23.5 C24.6 26.5 25.5 25.6 25.5 24.5 V22.5" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const IconImpresora: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M9.5 11.5 V6.2 H22.5 V11.5 M9.5 21.5 H6.8 C6 21.5 5.2 20.7 5.2 19.8 V13.5 C5.2 12.4 6.1 11.5 7.2 11.5 H24.8 C25.9 11.5 26.8 12.4 26.8 13.5 V19.8 C26.8 20.7 26 21.5 25.2 21.5 H22.5"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <rect x="9.5" y="18.5" width="13" height="7.8" rx="2" stroke={SECONDARY} strokeWidth="2" />
  </svg>
);

export const IconEnlaceExterno: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M14.5 7.5 H8.5 C6.8 7.5 5.5 8.8 5.5 10.5 V23.5 C5.5 25.2 6.8 26.5 8.5 26.5 H21.5 C23.2 26.5 24.5 25.2 24.5 23.5 V17.5"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
    />
    <path d="M18.8 5.5 H26.5 V13.2 M26 6 L15.2 16.8" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAlerta: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 5.2 L26.8 24.8 H5.2 Z" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
    <path d="M16 12.5 V17.8" stroke={ALERT} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="21.4" r="1.5" fill={ALERT} />
  </svg>
);

export const IconInfo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.1" />
    <path d="M16 14.5 V21.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="10.6" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconReloj: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.1" />
    <path d="M16 10.5 V16.4 L20.2 18.8" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconTelefono: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M8.5 6.8 H12.6 L14.6 11.8 L12.2 13.6 C13.5 16.4 15.6 18.5 18.4 19.8 L20.2 17.4 L25.2 19.4 V23.5 C25.2 24.8 24 25.8 22.6 25.6 C13.8 24.6 7.4 18.2 6.4 9.4 C6.2 8 7.2 6.8 8.5 6.8 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M19 7.6 C21.8 8.1 23.9 10.2 24.4 13" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconPlay: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M10.2 7.8 L24.2 16 L10.2 24.2 Z" fill={SECONDARY} fillOpacity="0.26" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
  </svg>
);

export const IconPausa: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M11.8 7.8 V24.2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M20.2 7.8 V24.2" stroke={SECONDARY} strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const IconVolumen: React.FC<AManoIconProps> = ({ className, size, filled }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 13 H10.5 L16.8 7.8 V24.2 L10.5 19 H6.2 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    {filled === false ? (
      <path d="M21 12.5 L26 19.5 M26 12.5 L21 19.5" stroke={ALERT} strokeWidth="2.05" strokeLinecap="round" />
    ) : (
      <path d="M20.8 12.2 C22.2 14 22.2 18 20.8 19.8 M24 9.2 C26.6 12.6 26.6 19.4 24 22.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    )}
  </svg>
);

export const IconSilencio: React.FC<AManoIconProps> = ({ className, size }) => (
  <IconVolumen className={className} size={size} filled={false} />
);

export const IconBandera: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8.2 5.8 V26.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M8.2 7.2 H23.8 L20.5 12 L23.8 16.8 H8.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCandado: React.FC<AManoIconProps> = ({ className, size, filled }) => (
  <svg {...svgProps(className, size)}>
    <rect x="6.8" y="14" width="18.4" height="12.2" rx="3.2" stroke="currentColor" strokeWidth="2.05" />
    <path
      d={filled === false ? 'M10.8 14 V10.2 C10.8 7.2 13.2 5.2 16 5.2 C18.1 5.2 19.8 6.2 20.8 7.8' : 'M10.8 14 V10.2 C10.8 7.2 13.2 5.2 16 5.2 C18.8 5.2 21.2 7.2 21.2 10.2 V14'}
      stroke={SECONDARY}
      strokeWidth="2.05"
      strokeLinecap="round"
    />
    <circle cx="16" cy="20" r="1.4" fill="currentColor" />
  </svg>
);

export const IconEscudo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 5 L25.2 8.8 V15.5 C25.2 21 21.2 25.1 16 26.8 C10.8 25.1 6.8 21 6.8 15.5 V8.8 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M12 16 L14.8 18.8 L20.4 13.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCamara: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.8 11.5 C5.8 10 7 8.8 8.5 8.8 H11 L13 6.2 H19 L21 8.8 H23.5 C25 8.8 26.2 10 26.2 11.5 V22.8 C26.2 24.3 25 25.5 23.5 25.5 H8.5 C7 25.5 5.8 24.3 5.8 22.8 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="17.2" r="4" stroke={SECONDARY} strokeWidth="2.05" />
  </svg>
);

export const IconCargando: React.FC<AManoIconProps> = ({ className = 'w-5 h-5 animate-spin', size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10" stroke={SECONDARY} strokeOpacity="0.4" strokeWidth="2.2" />
    <path d="M16 6 A10 10 0 0 1 26 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IconSinResultados: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="14.2" cy="14.2" r="8" stroke="currentColor" strokeWidth="2.05" />
    <path d="M20.2 20.2 L26.2 26.2" stroke={SECONDARY} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M11.8 11.8 L16.6 16.6 M16.6 11.8 L11.8 16.6" stroke={ALERT} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconFiltro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 8.5 H26.2 L18.4 17.5 V24.8 L13.6 26.8 V17.5 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M10.2 12.5 H21.8" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconOrdenar: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M10 6.8 V24.8 M6.4 10.4 L10 6.8 L13.6 10.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22 25.2 V7.2 M18.4 21.6 L22 25.2 L25.6 21.6" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconSmartphone: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="8.8" y="4.8" width="14.4" height="22.4" rx="3.4" stroke="currentColor" strokeWidth="2.05" />
    <path d="M14 22.8 H18 M13.2 8.5 H18.8" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconHojaCalculo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8 5.8 H19.5 L24 10.3 V26.2 H8 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M11.5 15.5 H20.5 M11.5 20 H20.5 M15.5 12.5 V23" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconBorrarTecla: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M11 7.8 H25.6 C26.4 7.8 27 8.4 27 9.2 V22.8 C27 23.6 26.4 24.2 25.6 24.2 H11 L4.8 16 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M15 12.5 L21.8 19.5 M21.8 12.5 L15 19.5" stroke={ALERT} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconDestello: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 4.8 C16.8 11 19 13.2 25.2 14 C19 14.8 16.8 17 16 23.2 C15.2 17 13 14.8 6.8 14 C13 13.2 15.2 11 16 4.8 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <circle cx="24" cy="23.8" r="1.9" fill={SECONDARY} />
  </svg>
);

export const IconLlave: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="10.5" cy="16" r="4.8" stroke="currentColor" strokeWidth="2.1" />
    <path d="M15.4 16 H26.2 V19.8 M22.4 16 V19.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconQr: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.5" y="5.5" width="7.8" height="7.8" rx="1.8" stroke="currentColor" strokeWidth="2" />
    <rect x="18.7" y="5.5" width="7.8" height="7.8" rx="1.8" stroke={SECONDARY} strokeWidth="2" />
    <rect x="5.5" y="18.7" width="7.8" height="7.8" rx="1.8" stroke={SECONDARY} strokeWidth="2" />
    <path d="M18.7 18.7 H21.5 M25.5 18.7 V21.5 M18.7 24.5 H25.5 V26.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconTarjeta: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="4.8" y="7.8" width="22.4" height="16.4" rx="3.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M4.8 13 H27.2 M9 19.5 H14.5" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
  </svg>
);

export const IconUsuarioVerificado: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="13" cy="10.8" r="4" stroke="currentColor" strokeWidth="2.05" />
    <path d="M5.8 24.8 C6.5 20.5 9.6 18.5 13 18.5 C15.2 18.5 17 19.2 18.4 20.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    <path d="M19.2 22.4 L21.8 25 L26.8 19.5" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconBanca: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.5 12 L16 6.2 L26.5 12 Z M5.5 25.5 H26.5" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.5 13.5 V24 M16 13.5 V24 M22.5 13.5 V24" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconLibro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.5 7.5 C9 6.5 13 7 16 9 C19 7 23 6.5 26.5 7.5 V24 C23 23 19 23.5 16 25.5 C13 23.5 9 23 5.5 24 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M16 9 V25" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconCorreo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="4.8" y="7.8" width="22.4" height="16.4" rx="3.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M6.2 9.6 L16 17 L25.8 9.6" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconWeb: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M5.8 16 H26.2 M16 5.8 C19.4 9.6 19.4 22.4 16 26.2 C12.6 22.4 12.6 9.6 16 5.8 Z" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconPalmera: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M15.5 26.2 C15.5 19.8 16.5 14.5 18.8 10.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M18.8 10.6 C14.5 6.8 9.2 7.8 6.8 11.6 M18.8 10.6 C16.5 5.2 12 4.8 9 6.6 M18.8 10.6 C22.8 6.8 26.2 8.6 26.5 12.8 M18.8 10.6 C21.8 12 23.8 14.8 23.4 17.5" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
    <path d="M7.8 26.2 H24.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconTermometro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M13.5 18.2 V8.5 C13.5 6.8 14.6 5.5 16 5.5 C17.4 5.5 18.5 6.8 18.5 8.5 V18.2 C20 19.2 21 20.8 21 22.6 C21 25.3 18.8 27.5 16 27.5 C13.2 27.5 11 25.3 11 22.6 C11 20.8 12 19.2 13.5 18.2 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M16 12 V22.4" stroke={ALERT} strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="22.4" r="2" fill={ALERT} />
  </svg>
);

export const IconLluvia: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M8.5 19.5 H23 C25.2 19.5 26.8 17.8 26.8 15.6 C26.8 13.5 25.2 11.8 23.1 11.8 C22.4 8.2 19.3 5.5 15.6 5.5 C11.4 5.5 8 8.8 8 13 C6.2 13.4 5.2 15 5.2 16.8 C5.2 18.3 6.6 19.5 8.5 19.5 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M10.5 23 L9.2 26.2 M16 23 L14.7 26.2 M21.5 23 L20.2 26.2" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconViento: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.2 12.5 H21 C23 12.5 24.4 11 24.4 9 C24.4 7 23 5.6 21 5.6 C19.4 5.6 18.2 6.6 18 8" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    <path d="M5.2 17.5 H24.4 C26.1 17.5 27.2 18.8 27.2 20.5 C27.2 22.2 26.1 23.4 24.4 23.4 C22.9 23.4 21.8 22.4 21.5 21" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
    <path d="M5.2 22.5 H15" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
  </svg>
);

export const IconHumedad: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 5.2 C16 5.2 8.2 14 8.2 19.8 C8.2 24.1 11.7 27.2 16 27.2 C20.3 27.2 23.8 24.1 23.8 19.8 C23.8 14 16 5.2 16 5.2 Z" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
    <path d="M12.5 20 C12.5 22.1 14 23.4 16 23.4" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// ============================================================================
// 4. CALCULADORAS (BÁSICA, CIENTÍFICA, %, REGLA DE 3, CONVERSOR, IVA, ISLR, NÓMINA, PRECIO/MARGEN, VUELTO, PROMEDIO)
// ============================================================================

export const IconCalcBasica: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="6.8" y="4.8" width="18.4" height="22.4" rx="4.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M10.8 9.6 H21.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <path d="M11 15.5 H14.5 M17.5 15.5 H21 M11 21.2 H14.5 M17.5 21.2 H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconCalcCientifica: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.2 18 H8.8 L12.4 25 L17.6 7.2 H26.2"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M19.5 15.5 L24.8 22.2 M24.8 15.5 L19.5 22.2" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const IconPorcentajes: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M7.8 24.2 L24.2 7.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="9.8" cy="9.8" r="3" fill={SECONDARY} fillOpacity="0.16" stroke={SECONDARY} strokeWidth="2" />
    <circle cx="22.2" cy="22.2" r="3" fill={SECONDARY} fillOpacity="0.16" stroke={SECONDARY} strokeWidth="2" />
  </svg>
);

export const IconReglaTres: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 9.5 H12.5 M19.5 9.5 H25.8 M6.2 22.5 H12.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M10.5 19.5 L21.5 12.5" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="22.5" cy="22.5" r="2.5" stroke={SECONDARY} strokeWidth="2" />
  </svg>
);

export const IconConversor: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 11 H24.5 L20.6 7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M25.8 21 H7.5 L11.4 25" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="1.6" fill="currentColor" />
  </svg>
);

export const IconIva: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M7.8 6 H24.2 V25.8 L20.8 23.4 L17.5 25.8 L14.2 23.4 L10.8 25.8 L7.8 23.4 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12.2 18.2 L19.8 11.4" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
    <circle cx="12.6" cy="11.8" r="1.4" fill={SECONDARY} />
    <circle cx="19.4" cy="17.8" r="1.4" fill={SECONDARY} />
  </svg>
);

export const IconIslr: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M16 5 L24.8 9 V15.5 C24.8 20.8 20.8 25 16 26.8 C11.2 25 7.2 20.8 7.2 15.5 V9 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M11.6 14 H20.4 M11.6 18.4 H17.4" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
  </svg>
);

export const IconNomina: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.8" y="10" width="20.4" height="15.8" rx="3.4" stroke="currentColor" strokeWidth="2.05" />
    <path
      d="M11.5 10 V7.6 C11.5 6.5 12.4 5.6 13.5 5.6 H18.5 C19.6 5.6 20.5 6.5 20.5 7.6 V10 M5.8 16.5 H26.2"
      stroke={SECONDARY}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16.5" r="1.7" fill="currentColor" />
  </svg>
);

export const IconPrecioMargen: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M15.5 5.8 H24.2 C25.3 5.8 26.2 6.7 26.2 7.8 V16.5 L16 26.6 L5.4 16 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M10.8 17 L14.5 13.2 L18.5 16.5" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="21" cy="11" r="1.7" fill={SECONDARY} />
  </svg>
);

export const IconVuelto: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.2" y="7.8" width="21.6" height="16.4" rx="3.6" stroke="currentColor" strokeWidth="2.05" />
    <path
      d="M18 13.8 H26.8 V18.2 H18 C16.6 18.2 15.6 17.2 15.6 16 C15.6 14.8 16.6 13.8 18 13.8 Z"
      stroke={SECONDARY}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="18.6" cy="16" r="1.3" fill="currentColor" />
  </svg>
);

export const IconPromedio: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.8 24.8 V17.2 M13 24.8 V11.8 M19.2 24.8 V14.6 M25.4 24.8 V7.8" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" />
    <path d="M6.2 12 L13 7.8 L19.2 10.6 L25.8 5.6" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ============================================================================
// 5. FINANZAS (BCV, DIVISAS, PAGO MÓVIL, P2P, CALENDARIO, GRÁFICOS, INDICADORES, COMPARADORES)
// ============================================================================

export const IconTasasBcv: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 4.8 V27.2" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" />
    <path
      d="M21 10 C21 8.1 18.8 6.8 16 6.8 C12.8 6.8 10.8 8.3 10.8 10.8 C10.8 13.4 13.4 14.6 16.4 15.4 C19.5 16.2 21.4 17.6 21.4 20.4 C21.4 23 19.1 24.8 15.8 24.8 C12.7 24.8 10.6 23.4 10.2 21.5"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
    />
  </svg>
);

export const IconDivisas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="11.8" cy="15.8" r="6.4" stroke="currentColor" strokeWidth="2.05" />
    <path d="M19.5 10 C22.8 10.4 25.4 13.2 25.4 16.5 C25.4 19.8 22.6 22.6 19 22.6" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
    <circle cx="11.8" cy="15.8" r="1.7" fill={SECONDARY} />
  </svg>
);

export const IconPagoMovil: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="8.8" y="4.8" width="14.4" height="22.4" rx="3.4" stroke="currentColor" strokeWidth="2.05" />
    <path d="M12.6 12 H19.4 M16 9.6 V18.4 M12.6 15.4 H19.4" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <path d="M14 22.8 H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconP2p: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.8 11.5 H22 M18.6 7.6 L22.4 11.5 L18.6 15.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M25.2 20.5 H10 M13.4 16.6 L9.6 20.5 L13.4 24.4" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="25.2" cy="11.5" r="1.6" fill={SECONDARY} />
    <circle cx="6.8" cy="20.5" r="1.6" fill="currentColor" />
  </svg>
);

export const IconComparadorPrecios: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 10 H25.8 M16 7 V25.2 M10.5 25.2 H21.5" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    <path d="M6.2 10 L4.4 17 C4.4 18.6 5.6 19.8 7.3 19.8 C9 19.8 10.2 18.6 10.2 17 L8.4 10" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M23.6 10 L21.8 17 C21.8 18.6 23 19.8 24.7 19.8 C26.4 19.8 27.6 18.6 27.6 17 L25.8 10" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCalendarioTributario: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.8" y="7.5" width="20.4" height="18.8" rx="3.6" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11 4.8 V8 M21 4.8 V8 M5.8 13 H26.2" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <path d="M12.2 19.5 L14.8 22.1 L20.2 16.6" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconHistorial: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="6.2" y="5.8" width="19.6" height="20.4" rx="3.4" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11 11.6 H21 M11 16.4 H21 M11 21.2 H17" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconGraficos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 25.2 H26.2 M5.8 25.2 V6.8" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    <path d="M9.2 19.8 L14.5 14 L19 17.4 L25.2 9.2" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="25.2" cy="9.2" r="1.9" fill="currentColor" />
  </svg>
);

export const IconIndicadores: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 21 C6.2 14.6 10.6 9.8 16 9.8 C21.4 9.8 25.8 14.6 25.8 21" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M16 21 L21.4 13.8" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="21" r="2" fill="currentColor" />
    <path d="M8.8 25.2 H23.2" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconMercados: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.8 12 H26.2 L24.2 24.4 C24 25.5 23.1 26.2 22 26.2 H10 C8.9 26.2 8 25.5 7.8 24.4 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M11.2 12 V9.2 C11.2 7 13.3 5.2 16 5.2 C18.7 5.2 20.8 7 20.8 9.2 V12 M12.5 18.5 H19.5" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconCotizaciones: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.2" y="7.2" width="21.6" height="17.6" rx="3.8" stroke="currentColor" strokeWidth="2.05" />
    <path d="M9.6 18.8 L14 14.5 L18 17 L22.4 12.2" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ============================================================================
// 6. DEPORTES Y ENTRENAMIENTO
// ============================================================================

export const IconCronometro: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M12.5 4.8 H19.5 M16 4.8 V7.8" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
    <circle cx="16" cy="17.2" r="9.4" stroke="currentColor" strokeWidth="2.1" />
    <path d="M16 17.2 L20.4 13" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="17.2" r="1.5" fill="currentColor" />
  </svg>
);

export const IconFutbol: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M16 11.4 L20.2 14.5 L18.6 19.4 H13.4 L11.8 14.5 Z" stroke={SECONDARY} strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M16 5.8 V11.4 M25.2 12.6 L20.2 14.5 M21.8 24.2 L18.6 19.4 M10.2 24.2 L13.4 19.4 M6.8 12.6 L11.8 14.5" stroke={SECONDARY} strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const IconBeisbol: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M10.4 8.4 C13.2 12.6 13.2 19.4 10.4 23.6 M21.6 8.4 C18.8 12.6 18.8 19.4 21.6 23.6" stroke={ALERT} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconBaloncesto: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M5.8 16 H26.2 M16 5.8 V26.2 M9.8 7.8 C12.8 12.2 12.8 19.8 9.8 24.2 M22.2 7.8 C19.2 12.2 19.2 19.8 22.2 24.2" stroke={SECONDARY} strokeWidth="1.85" strokeLinecap="round" />
  </svg>
);

export const IconCompeticiones: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M9.6 6.2 H22.4 V13.5 C22.4 17.4 19.6 20.4 16 20.4 C12.4 20.4 9.6 17.4 9.6 13.5 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M9.6 8.6 H6.2 C6.2 12.4 7.6 14.4 9.6 14.4 M22.4 8.6 H25.8 C25.8 12.4 24.4 14.4 22.4 14.4 M16 20.4 V25.8 M11.2 25.8 H20.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCalendarioDep: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.8" y="7.5" width="20.4" height="18.8" rx="3.5" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11 4.8 V8 M21 4.8 V8 M5.8 13 H26.2" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="19.4" r="2.1" fill={SECONDARY} />
  </svg>
);

export const IconResultados: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="4.8" y="8.2" width="22.4" height="15.6" rx="3.6" stroke="currentColor" strokeWidth="2.05" />
    <path d="M16 8.2 V23.8 M9 14 H12 M20 14 H23 M9 18 H12 M20 18 H23" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconClasificaciones: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 25.2 V16.5 H12.5 V25.2 M12.5 25.2 V8.8 H19.5 V25.2 M19.5 25.2 V13.5 H26.2 V25.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="5.2" r="1.8" fill={SECONDARY} />
  </svg>
);

export const IconEquipos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 5.2 L25.2 9 V15.8 C25.2 21.2 21.2 25.2 16 26.8 C10.8 25.2 6.8 21.2 6.8 15.8 V9 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M16 10.6 L17.5 13.8 L21 14.3 L18.5 16.7 L19.1 20.2 L16 18.5 L12.9 20.2 L13.5 16.7 L11 14.3 L14.5 13.8 Z" stroke={SECONDARY} strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IconEstadisticas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.8 24.5 V17.5 M13 24.5 V11.2 M19 24.5 V14.5 M25.2 24.5 V7.8" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" />
    <circle cx="13" cy="7.8" r="1.6" fill={SECONDARY} />
    <circle cx="25.2" cy="5" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconHiit: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M17.4 4.8 L8.8 16.8 H16 L14.6 27.2 L23.2 15.2 H16 Z" fill={SECONDARY} fillOpacity="0.16" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="1.4" fill={SECONDARY} />
  </svg>
);

export const IconRitmo: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 19.5 C6.2 13.6 10.6 9.2 16 9.2 C21.4 9.2 25.8 13.6 25.8 19.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M16 19.5 L21.4 13.6" stroke={SECONDARY} strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="16" cy="19.5" r="1.8" fill="currentColor" />
  </svg>
);

// ============================================================================
// 7. COMIDA Y NUTRICIÓN
// ============================================================================

export const IconComidaEscaner: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.5 11 V8.5 C5.5 6.8 6.8 5.5 8.5 5.5 H11 M21 5.5 H23.5 C25.2 5.5 26.5 6.8 26.5 8.5 V11 M26.5 21 V23.5 C26.5 25.2 25.2 26.5 23.5 26.5 H21 M11 26.5 H8.5 C6.8 26.5 5.5 25.2 5.5 23.5 V21"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path d="M10.5 16.6 C10.5 19.6 13 21.8 16 21.8 C19 21.8 21.5 19.6 21.5 16.6 H10.5 Z" stroke={SECONDARY} strokeWidth="2" strokeLinejoin="round" />
    <path d="M9.2 12.6 H22.8" stroke={ALERT} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconCodigoBarras: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 8.2 V23.8 M11 8.2 V23.8 M16 8.2 V21 M21 8.2 V23.8 M25.8 8.2 V23.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M4.8 16 H27.2" stroke={ALERT} strokeWidth="2.05" strokeLinecap="round" />
  </svg>
);

export const IconAlimentos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 18 H26.2 C25.5 22.8 21.4 26.2 16 26.2 C10.6 26.2 6.5 22.8 5.8 18 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M9.6 18 C9.6 13.2 12.6 9.8 16 9.8 C19.4 9.8 22.4 13.2 22.4 18" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="7.4" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconNutricion: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M16 5.8 V16 L24.2 21.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="14" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconIngredientes: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="6.8" y="7.2" width="18.4" height="18.6" rx="4.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11 4.8 V9 M21 4.8 V9 M11.5 14 H20.5 M11.5 19.2 H17.5" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconRecetas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M9.2 5.8 V12.5 C9.2 14 10.6 15 12 15 V26.2 M12 5.8 V11 M14.8 5.8 V12.5 C14.8 14 13.4 15 12 15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M22.2 5.8 V26.2 M22.2 5.8 C19.8 7 19.2 10.6 19.5 14.5 H22.2" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconListaCompras: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M5.8 13.5 H26.2 L24 24.4 C23.8 25.5 22.8 26.2 21.6 26.2 H10.4 C9.2 26.2 8.2 25.5 8 24.4 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M10.6 13.5 L14 6.8 M21.4 13.5 L18 6.8 M13.5 19.8 L15.5 21.8 L19.5 17.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ============================================================================
// 8. UBICACIÓN, TERRITORIO Y SERVICIOS
// ============================================================================

export const IconGps: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="8.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M16 4.4 V8 M16 24 V27.6 M4.4 16 H8 M24 16 H27.6" stroke={SECONDARY} strokeWidth="2.05" strokeLinecap="round" />
    <circle cx="16" cy="16" r="2.2" fill={SECONDARY} />
  </svg>
);

export const IconCoordenadas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.8 12 H25.2 M6.8 20 H25.2 M12 6.8 V25.2 M20 6.8 V25.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <circle cx="16" cy="16" r="2.5" fill={SECONDARY} />
  </svg>
);

export const IconMapa: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 8 L12.5 5.6 L19.5 8.4 L26.2 6 V23.8 L19.5 26.2 L12.5 23.4 L5.8 25.8 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M12.5 5.6 V23.4 M19.5 8.4 V26.2" stroke={SECONDARY} strokeWidth="1.9" />
  </svg>
);

export const IconBrujula: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M19.6 12.4 L17.3 17.3 L12.4 19.6 L14.7 14.7 Z" fill={SECONDARY} fillOpacity="0.2" stroke={SECONDARY} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="1.3" fill="currentColor" />
  </svg>
);

export const IconDistancias: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.5 11.5 H25.5 V20.5 H6.5 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M11 11.5 V15.4 M16 11.5 V16.8 M21 11.5 V15.4" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconRutas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8.5 23.5 C8.5 17 23.5 17 23.5 9.5" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" />
    <circle cx="8.5" cy="23.8" r="2.6" stroke={SECONDARY} strokeWidth="2" />
    <circle cx="23.5" cy="8.5" r="2.6" stroke={SECONDARY} strokeWidth="2" />
    <circle cx="23.5" cy="8.5" r="1.1" fill="currentColor" />
  </svg>
);

export const IconUbicacionActual: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M25.2 6.8 L5.8 15 L14.5 17.5 L17 26.2 Z" fill={SECONDARY} fillOpacity="0.18" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconServicios: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M6.8 26.2 V8.6 C6.8 7 8 5.8 9.6 5.8 H16.4 C18 5.8 19.2 7 19.2 8.6 V26.2 M19.2 14 H23.2 C24.6 14 25.8 15.1 25.8 16.5 V26.2"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M11 11 H15 M11 16 H15 M11 21 H15 M5.2 26.2 H26.8" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconDirectorio: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="7.2" y="5.8" width="17.6" height="20.4" rx="3.4" stroke="currentColor" strokeWidth="2.05" />
    <circle cx="16" cy="12.6" r="2.3" stroke={SECONDARY} strokeWidth="1.9" />
    <path d="M11.6 20.4 C12.5 18.2 14 17.5 16 17.5 C18 17.5 19.5 18.2 20.4 20.4" stroke={SECONDARY} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const IconPostales: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="4.8" y="7.8" width="22.4" height="16.4" rx="3.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M6.5 10 L16 16.6 L25.5 10" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="22.4" cy="20.4" r="1.5" fill={SECONDARY} />
  </svg>
);

export const IconEmergencias: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path
      d="M7.6 10.2 C7.6 7.2 10 5.4 12.4 7.1 L14.4 9.9 C15.1 10.9 14.7 12.2 13.7 12.8 L12.5 13.5 C13.5 15.9 15.8 18.2 18.4 19.4 L19.1 18.2 C19.7 17.2 21 16.8 22 17.5 L24.8 19.5 C26.5 20.8 25.1 24.4 22.2 24.8 C14.5 25.8 6.8 18 7.6 10.2 Z"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinejoin="round"
    />
    <path d="M19 6.6 C22.3 7.1 24.8 9.6 25.2 13 M19 10 C20.6 10.4 21.4 11.4 21.8 13" stroke={ALERT} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconClimaSismos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.2 17.5 H9.6 L13 10.8 L16.8 22.4 L20.4 13.6 L22.8 17.5 H26.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="7.2" r="1.8" fill={ALERT} />
  </svg>
);

// ============================================================================
// 9. ORGANIZACIÓN Y VIAJES
// ============================================================================

export const IconNotas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M7.8 5.8 H24.2 V20 L19.4 26.2 H7.8 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M18.6 26.2 V20 H24.2 M11.5 11.5 H20.2 M11.5 16 H17.2" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconTareas: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="6.2" y="6.2" width="19.6" height="19.6" rx="4.2" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11.2 16 L14.8 19.4 L21.2 12.8" stroke={SECONDARY} strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCalendarioOrg: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.8" y="7.5" width="20.4" height="18.8" rx="3.6" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11 4.8 V8 M21 4.8 V8 M5.8 13 H26.2 M10.6 18 H14.4 M17.6 18 H21.4 M10.6 22 H14.4" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconRecordatorios: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M9.6 20.4 V14 C9.6 10.2 12.4 7.2 16 7.2 C19.6 7.2 22.4 10.2 22.4 14 V20.4 L24.8 22.8 H7.2 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M13.6 25.8 C14.3 26.8 15.1 27.2 16 27.2 C16.9 27.2 17.7 26.8 18.4 25.8 M16 4.8 V7" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconTransporte: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M7.2 9.5 C7.2 7.6 8.6 6.2 10.5 6.2 H21.5 C23.4 6.2 24.8 7.6 24.8 9.5 V19.8 C24.8 21.4 23.5 22.8 21.8 22.8 H10.2 C8.5 22.8 7.2 21.4 7.2 19.8 Z" stroke="currentColor" strokeWidth="2.05" />
    <path d="M7.2 15 H24.8 M10.6 22.8 V25.8 M21.4 22.8 V25.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <circle cx="11" cy="18.8" r="1.3" fill="currentColor" />
    <circle cx="21" cy="18.8" r="1.3" fill="currentColor" />
  </svg>
);

export const IconHoteles: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 24.8 V9.2 M5.8 19.8 H26.2 V24.8 M13.6 19.8 V13.6 H23.4 C25 13.6 26.2 14.8 26.2 16.4 V19.8" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.8" cy="15.4" r="2.1" stroke={SECONDARY} strokeWidth="1.95" />
  </svg>
);

export const IconAviones: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 16 H26.2 L21.4 11.6 M13 16 L17.4 6.8 L19.8 6.8 L17.4 16 M13 16 L17.4 25.2 L19.8 25.2 L17.4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="24.8" cy="16" r="1.6" fill={SECONDARY} />
  </svg>
);

export const IconDocumentos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M8 5.8 H19.4 L24 10.4 V26.2 H8 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M19 5.8 V10.8 H24 M12 16 H20 M12 20.4 H17.4" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconTramites: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="7.2" y="5.8" width="17.6" height="20.4" rx="3.4" stroke="currentColor" strokeWidth="2.05" />
    <path d="M11.5 15 L14.5 18 L20.4 11.6 M11.5 22 H20.4" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCedula: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <rect x="5.2" y="7.8" width="21.6" height="16.4" rx="3.2" stroke="currentColor" strokeWidth="2.05" />
    <circle cx="11.5" cy="15.6" r="2.4" stroke={SECONDARY} strokeWidth="1.95" />
    <path d="M17.4 13.2 H22.8 M17.4 17.5 H21.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconComunicaciones: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M16 14 V26.2 M10.6 26.2 H21.4 M11.5 9.6 C14 7.6 18 7.6 20.5 9.6 M8.2 6.6 C12.5 3.6 19.5 3.6 23.8 6.6" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="13.5" r="2.1" fill="currentColor" />
  </svg>
);

export const IconUniversidades: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M4.8 13 L16 7.8 L27.2 13 L16 18.2 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M9.6 16 V21.8 C9.6 23.6 12.4 25.2 16 25.2 C19.6 25.2 22.4 23.6 22.4 21.8 V16 M25.2 14 V20.8" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconPulso: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M4.8 16 H9.6 L12.8 8.8 L17.2 23.2 L20.8 13.2 L23 16 H27.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12.8" cy="8.8" r="1.8" fill={ALERT} />
  </svg>
);

export const IconConductor: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M6.2 17 L8.9 10.6 C9.5 9.4 10.7 8.6 12.1 8.6 H19.9 C21.3 8.6 22.5 9.4 23.1 10.6 L25.8 17 V22.8 H6.2 Z" stroke="currentColor" strokeWidth="2.05" strokeLinejoin="round" />
    <path d="M8.6 22.8 V25.8 M23.4 22.8 V25.8 M11 18 H21" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
    <circle cx="10.2" cy="19.4" r="1.3" fill="currentColor" />
    <circle cx="21.8" cy="19.4" r="1.3" fill="currentColor" />
  </svg>
);

export const IconVehiculos: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <circle cx="16" cy="16" r="9.8" stroke="currentColor" strokeWidth="2.05" />
    <circle cx="16" cy="16" r="2.4" stroke={SECONDARY} strokeWidth="1.9" />
    <path d="M7.2 15 H13.6 M18.4 15 H24.8 M16 18.4 V25.2" stroke={SECONDARY} strokeWidth="1.95" strokeLinecap="round" />
  </svg>
);

export const IconPatrimonio: React.FC<AManoIconProps> = ({ className, size }) => (
  <svg {...svgProps(className, size)}>
    <path d="M5.8 12.5 L16 6.2 L26.2 12.5 Z M6.2 25.8 H25.8" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.6 13 V25.2 M16 13 V25.2 M22.4 13 V25.2" stroke={SECONDARY} strokeWidth="2" strokeLinecap="round" />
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
  indicadores: IconIndicadores,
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
  size?: AManoIconSizeToken;
  filled?: boolean;
}> = ({ name, className, size = 'md', filled }) => {
  const IconComp = AMANO_ICON_REGISTRY[name] || IconExplorar;
  return <IconComp className={className} size={size} filled={filled} />;
};
