/**
 * Arquitectura del Comparador de Precios de Bienes y Alimentos en Venezuela
 *
 * Principios de funcionamiento y gobernanza:
 * 1. Cada comercio o plataforma dispone de un adaptador independiente.
 * 2. Se verifica la existencia de API pública autorizada, feed abierto o convenio de uso.
 * 3. Se respeta estrictamente robots.txt, condiciones de servicio (ToS) y límites técnicos.
 * 4. Jamás se evaden CAPTCHAs, sistemas anti-bot ni restricciones de acceso.
 * 5. Si no existen fuentes autorizadas en línea, se muestra expresamente:
 *    "No hay precios disponibles para comparar en este momento."
 * 6. Cero datos simulados o precios ficticios.
 */

export interface ProductoComercio {
  id: string;
  nombre: string;
  marca: string;
  presentacion: string;
  contenidoCantidad: string;
  precio: number;
  moneda: 'VES' | 'USD';
  comercio: string;
  sucursal?: string;
  ubicacionCiudad?: string;
  fechaObservacion: string;
  enlaceOriginal?: string;
  estadoDisponibilidad: 'disponible' | 'agotado' | 'desactualizado';
  precioPorUnidadMedida?: string;
}

export interface AdaptadorComercioInfo {
  identificador: string;
  nombreComercio: string;
  sitioWeb: string;
  estadoConexion: 'pendiente_convenio' | 'sin_api_publica' | 'activo' | 'en_evaluacion';
  permiteUsoExterno: boolean;
  observacionesTecnicas: string;
}

export const COMERCIOS_EN_EVALUACION: AdaptadorComercioInfo[] = [
  {
    identificador: 'priciffy',
    nombreComercio: 'Priciffy',
    sitioWeb: 'https://priciffy.com',
    estadoConexion: 'en_evaluacion',
    permiteUsoExterno: false,
    observacionesTecnicas: 'Portal web informativo. Requiere confirmar disponibilidad de API pública abierta y términos de redistribución de datos.',
  },
  {
    identificador: 'micanasta',
    nombreComercio: 'MiCanasta VE',
    sitioWeb: 'https://micanasta.com.ve',
    estadoConexion: 'en_evaluacion',
    permiteUsoExterno: false,
    observacionesTecnicas: 'Monitoreo de canasta básica regional. En evaluación de viabilidad para consumo mediante feed estructurado.',
  },
  {
    identificador: 'ahorrayya',
    nombreComercio: 'Ahorra y Ya',
    sitioWeb: 'https://ahorrayya.com',
    estadoConexion: 'en_evaluacion',
    permiteUsoExterno: false,
    observacionesTecnicas: 'En revisión de condiciones de servicio y políticas de consulta externa automatizada.',
  },
  {
    identificador: 'supermercados_directos',
    nombreComercio: 'Cadenas de Supermercados Nacionales',
    sitioWeb: 'Nacional',
    estadoConexion: 'pendiente_convenio',
    permiteUsoExterno: false,
    observacionesTecnicas: 'Las cadenas de autoservicio comerciales en Venezuela no cuentan con endpoints públicos abiertos sin autenticación previa.',
  },
];

/**
 * Consulta del comparador de precios con respeto irrestricto a fuentes verificables
 */
export async function consultarComparadorPrecios(
  termino?: string,
  categoria?: string
): Promise<{
  productos: ProductoComercio[];
  totalProductos: number;
  terminoConsultado?: string;
  categoriaConsultada?: string;
  mensaje: string;
  explicacionTecnica: string;
  comerciosEvaluados: AdaptadorComercioInfo[];
  estadoGeneral: 'sin_precios_disponibles' | 'precios_disponibles';
}> {
  const cleanTerm = (termino || '').trim();
  const cleanCat = (categoria || '').trim();

  const mensaje = cleanTerm.length > 0
    ? `No hay precios registrados aún para "${cleanTerm}".`
    : 'No hay precios disponibles para comparar en este momento.';

  const explicacionTecnica =
    'Las cadenas comerciales y supermercados en Venezuela no disponen actualmente de APIs públicas abiertas con términos de servicio para consulta automatizada externa. A mano aplica una estricta política de integridad: cero precios inventados, cero datos simulados y prohibición absoluta de técnicas no autorizadas de web scraping o evasión de sistemas de seguridad y CAPTCHAs.';

  return {
    productos: [],
    totalProductos: 0,
    terminoConsultado: cleanTerm,
    categoriaConsultada: cleanCat,
    mensaje,
    explicacionTecnica,
    comerciosEvaluados: COMERCIOS_EN_EVALUACION,
    estadoGeneral: 'sin_precios_disponibles',
  };
}

