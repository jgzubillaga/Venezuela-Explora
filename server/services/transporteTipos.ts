/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 13: Sistema Nacional de Transporte, Infraestructura y Conectividad.
 * Modelo de datos centralizado vinculado a las 25 entidades canónicas (ESTADOS_VENEZUELA),
 * 335 municipios, códigos postales (Fase 11) y Directorio Nacional de Servicios (Fase 12).
 */

export type CategoriaTransporteId =
  | 'infraestructura_vial'
  | 'transporte_terrestre'
  | 'aeropuertos'
  | 'puertos'
  | 'estaciones_movilidad';

export type CapaMapaTransporteId =
  | 'carreteras'
  | 'puentes_tuneles'
  | 'terminales'
  | 'aeropuertos'
  | 'puertos'
  | 'estaciones_servicio';

export type EstadoOperativoTransporte =
  | 'confirmado'
  | 'cartografiado_no_verificado'
  | 'reportado_parcial'
  | 'cerrado_inactivo';

export type ClasificacionFuenteTransporte =
  | 'oficial'
  | 'institucional'
  | 'abierta_colaborativa'
  | 'abierta_especializada'
  | 'referencia_pendiente';

export type CuencaAcuatica =
  | 'mar_caribe'
  | 'lago_maracaibo'
  | 'rio_orinoco'
  | 'delta_orinoco'
  | 'region_insular'
  | 'oceano_atlantico'
  | 'otra';

export interface SubcategoriaTransporte {
  id: string;
  nombre: string;
  categoria_id: CategoriaTransporteId;
}

export interface CategoriaTransporte {
  id: CategoriaTransporteId;
  nombre: string;
  descripcion: string;
  color_hex: string;
  subcategorias: SubcategoriaTransporte[];
}

export interface FuenteTransporte {
  id: string;
  nombre: string;
  url: string;
  responsable: string;
  clasificacion: ClasificacionFuenteTransporte;
  tipo_informacion: string;
  cobertura_territorial: string;
  fecha_actualizacion: string;
  licencia: string;
  metodo_acceso: string;
  limitaciones: string;
  estado_integracion: 'activa' | 'referencia_institucional' | 'temporalmente_no_disponible';
}

export interface PistaAeronautica {
  identificador: string | null;
  longitud_m: number | null;
  ancho_m: number | null;
  superficie: string | null;
  iluminada: boolean | null;
  cerrada: boolean;
}

/**
 * Campos comunes de procedencia y vinculación territorial canónica (sin duplicar copias territoriales).
 */
export interface BaseInfraestructuraTransporte {
  id: string;
  nombre: string;
  nombre_alternativo: string | null;
  categoria_id: CategoriaTransporteId;
  subcategoria_id: string;
  capa_mapa: CapaMapaTransporteId;
  descripcion: string | null;
  direccion: string | null;
  estado_id: string | null;
  municipio_id: string | null;
  parroquia_id: string | null;
  ciudad_localidad: string | null;
  codigo_postal: string | null;
  ubicacion_revision: boolean;
  latitud: number | null;
  longitud: number | null;
  operador: string | null;
  pagina_web: string | null;
  estado_operativo: EstadoOperativoTransporte;
  fuente_id: string;
  url_procedencia: string | null;
  licencia: string;
  fecha_actualizacion: string;
  /** Vínculo directo con el Directorio Nacional de Servicios (Fase 12) para evitar duplicación */
  directorio_establecimiento_id: string | null;
}

/** 1. Infraestructura Vial (autopistas, troncales, carreteras, puentes, túneles, peajes, fronteras) */
export interface InfraestructuraVial extends BaseInfraestructuraTransporte {
  categoria_id: 'infraestructura_vial';
  codigo_via: string | null;
  tipo_via: string;
  longitud_km: number | null;
  estados_conectados: string[];
  municipios_atravesados: string[];
  /** Polilínea simplificada [[lng, lat], ...] para trazar en VenezuelaMap.tsx */
  geometria_linea?: Array<[number, number]>;
  superficie: string | null;
  restricciones: string | null;
  estado_conservacion: string | null;
  transitabilidad_confirmada: boolean;
}

/** 2. Transporte Terrestre (terminales, metro, ferrocarriles, paradas, transporte masivo) */
export interface TerminalTransporte extends BaseInfraestructuraTransporte {
  categoria_id: 'transporte_terrestre';
  sistema_transporte: string | null;
  red_linea: string | null;
  es_interurbano: boolean;
  es_ferroviario: boolean;
  /** Estructura extensible para futuras fuentes verificables de operadores/frecuencias/tarifas */
  operadores_registrados: string[];
  horarios_verificados: string | null;
  tarifas_verificadas: string | null;
}

/** 3. Aeropuertos y Transporte Aéreo */
export interface Aeropuerto extends BaseInfraestructuraTransporte {
  categoria_id: 'aeropuertos';
  codigo_iata: string | null;
  codigo_oaci: string | null;
  elevacion_pies: number | null;
  servicio_comercial_regular: boolean | null;
  pistas: PistaAeronautica[];
}

/** 4. Puertos y Transporte Acuático */
export interface Puerto extends BaseInfraestructuraTransporte {
  categoria_id: 'puertos';
  cuenca_sistema: CuencaAcuatica;
  codigo_unlocode: string | null;
  tipo_navegacion: 'maritimo' | 'fluvial' | 'lacustre' | 'insular' | 'mixto';
  caracteristicas_tecnicas: string | null;
}

/** 5. Estaciones de Servicio y Movilidad */
export interface EstacionMovilidad extends BaseInfraestructuraTransporte {
  categoria_id: 'estaciones_movilidad';
  marca_bandera: string | null;
  combustibles_reportados: string[];
  disponibilidad_tiempo_real_confirmada: false;
}

export type RegistroInfraestructuraTransporte =
  | InfraestructuraVial
  | TerminalTransporte
  | Aeropuerto
  | Puerto
  | EstacionMovilidad;

/** 6. Ruta de Transporte / Corredor Nacional verificable */
export interface RutaTransporte {
  id: string;
  codigo: string;
  nombre: string;
  modalidad: 'vial_troncal' | 'ferroviario' | 'metro' | 'maritimo_insular' | 'fluvial';
  origen_nombre: string;
  origen_estado_id: string;
  destino_nombre: string;
  destino_estado_id: string;
  estados_recorridos: string[];
  longitud_referencial_km: number | null;
  geometria_linea: Array<[number, number]>;
  descripcion: string;
  estado_operativo: EstadoOperativoTransporte;
  fuente_id: string;
  licencia: string;
  fecha_actualizacion: string;
  horarios_verificados: string | null;
  frecuencias_verificadas: string | null;
  tarifas_verificadas: string | null;
}

/** 7. Conexión Territorial estructurada entre entidades */
export interface ConexionTerritorial {
  id: string;
  origen_estado_id: string;
  destino_estado_id: string;
  distancia_recta_km: number;
  corredores_asociados: string[];
  modalidades_disponibles: Array<'vial' | 'aerea' | 'maritima' | 'fluvial' | 'ferroviaria'>;
}

export interface TransporteRegistroAPI {
  id: string;
  nombre: string;
  nombre_alternativo: string | null;
  categoria_id: CategoriaTransporteId;
  categoria_nombre: string;
  subcategoria_id: string;
  subcategoria_nombre: string;
  capa_mapa: CapaMapaTransporteId;
  descripcion: string | null;
  direccion: string | null;
  estado_id: string | null;
  estado_nombre: string | null;
  municipio_id: string | null;
  municipio_nombre: string | null;
  parroquia_id: string | null;
  parroquia_nombre: string | null;
  ciudad_localidad: string | null;
  codigo_postal: string | null;
  ubicacion_revision: boolean;
  latitud: number | null;
  longitud: number | null;
  operador: string | null;
  pagina_web: string | null;
  estado_operativo: EstadoOperativoTransporte;
  fuente_id: string;
  fuente_nombre: string;
  fuente_clasificacion: ClasificacionFuenteTransporte;
  url_procedencia: string | null;
  licencia: string;
  fecha_actualizacion: string;
  directorio_establecimiento_id: string | null;
  distancia_km?: number;
  // Detalles específicos por modalidad (solo los aplicables)
  detalles: Record<string, unknown>;
}

export interface TransporteDbMeta {
  version: string;
  generado_en: string;
  total_registros: number;
  total_georreferenciados: number;
  total_rutas_corredores: number;
  total_vinculados_directorio: number;
  duplicados_detectados: number;
  registros_descartados_sin_nombre: number;
  entidades_con_datos: number;
}

export interface TransporteDbFile {
  meta: TransporteDbMeta;
  registros: RegistroInfraestructuraTransporte[];
  rutas: RutaTransporte[];
  conexiones: ConexionTerritorial[];
}

export const CATEGORIAS_TRANSPORTE: CategoriaTransporte[] = [
  {
    id: 'infraestructura_vial',
    nombre: 'Infraestructura vial',
    descripcion: 'Autopistas, troncales, carreteras nacionales/estadales, puentes, túneles, peajes y pasos fronterizos.',
    color_hex: '#00277A',
    subcategorias: [
      { id: 'autopista', nombre: 'Autopistas', categoria_id: 'infraestructura_vial' },
      { id: 'troncal_nacional', nombre: 'Troncales y carreteras nacionales', categoria_id: 'infraestructura_vial' },
      { id: 'carretera_estadal', nombre: 'Carreteras estadales y locales', categoria_id: 'infraestructura_vial' },
      { id: 'puente', nombre: 'Puentes y viaductos', categoria_id: 'infraestructura_vial' },
      { id: 'tunel', nombre: 'Túneles', categoria_id: 'infraestructura_vial' },
      { id: 'distribuidor', nombre: 'Distribuidores viales', categoria_id: 'infraestructura_vial' },
      { id: 'peaje', nombre: 'Peajes', categoria_id: 'infraestructura_vial' },
      { id: 'paso_fronterizo', nombre: 'Pasos fronterizos', categoria_id: 'infraestructura_vial' },
    ],
  },
  {
    id: 'transporte_terrestre',
    nombre: 'Transporte terrestre',
    descripcion: 'Terminales de pasajeros, estaciones de metro, estaciones ferroviarias y sistemas de transporte masivo.',
    color_hex: '#0050B8',
    subcategorias: [
      { id: 'terminal_interurbano', nombre: 'Terminales interurbanos', categoria_id: 'transporte_terrestre' },
      { id: 'terminal_suburbano', nombre: 'Terminales suburbanos y urbanos', categoria_id: 'transporte_terrestre' },
      { id: 'estacion_metro', nombre: 'Estaciones de metro', categoria_id: 'transporte_terrestre' },
      { id: 'estacion_ferroviaria', nombre: 'Estaciones ferroviarias', categoria_id: 'transporte_terrestre' },
      { id: 'transporte_masivo', nombre: 'Sistemas de transporte masivo (BRT / Teleférico)', categoria_id: 'transporte_terrestre' },
      { id: 'parada_transporte', nombre: 'Paradas principales de transporte público', categoria_id: 'transporte_terrestre' },
    ],
  },
  {
    id: 'aeropuertos',
    nombre: 'Aeropuertos y transporte aéreo',
    descripcion: 'Aeropuertos internacionales, nacionales, aeródromos, pistas y helipuertos con códigos IATA/OACI.',
    color_hex: '#0284C7',
    subcategorias: [
      { id: 'aeropuerto_internacional', nombre: 'Aeropuertos internacionales', categoria_id: 'aeropuertos' },
      { id: 'aeropuerto_nacional', nombre: 'Aeropuertos nacionales', categoria_id: 'aeropuertos' },
      { id: 'aerodromo', nombre: 'Aeródromos y pistas regionales', categoria_id: 'aeropuertos' },
      { id: 'helipuerto', nombre: 'Helipuertos', categoria_id: 'aeropuertos' },
      { id: 'instalacion_aeronautica', nombre: 'Otras instalaciones aeronáuticas', categoria_id: 'aeropuertos' },
    ],
  },
  {
    id: 'puertos',
    nombre: 'Puertos y transporte acuático',
    descripcion: 'Puertos marítimos, fluviales (Orinoco y Delta), lacustres (Lago de Maracaibo), muelles y conexiones insulares.',
    color_hex: '#0F766E',
    subcategorias: [
      { id: 'puerto_maritimo', nombre: 'Puertos marítimos', categoria_id: 'puertos' },
      { id: 'puerto_fluvial', nombre: 'Puertos fluviales', categoria_id: 'puertos' },
      { id: 'puerto_lacustre', nombre: 'Instalaciones lacustres (Lago de Maracaibo)', categoria_id: 'puertos' },
      { id: 'terminal_acuatico_pasajeros', nombre: 'Terminales acuáticos y ferries insulares', categoria_id: 'puertos' },
      { id: 'muelle_embarcadero', nombre: 'Muelles y embarcaderos', categoria_id: 'puertos' },
      { id: 'instalacion_pesquera', nombre: 'Instalaciones pesqueras y marinas', categoria_id: 'puertos' },
    ],
  },
  {
    id: 'estaciones_movilidad',
    nombre: 'Estaciones de servicio y movilidad',
    descripcion: 'Estaciones de combustible, gas vehicular, carga eléctrica, estacionamientos públicos y asistencia vial.',
    color_hex: '#D97706',
    subcategorias: [
      { id: 'estacion_combustible', nombre: 'Estaciones de combustible', categoria_id: 'estaciones_movilidad' },
      { id: 'gas_vehicular', nombre: 'Estaciones de gas vehicular (GNV)', categoria_id: 'estaciones_movilidad' },
      { id: 'carga_electrica', nombre: 'Estaciones de carga eléctrica', categoria_id: 'estaciones_movilidad' },
      { id: 'area_descanso', nombre: 'Áreas de descanso y servicios viales', categoria_id: 'estaciones_movilidad' },
      { id: 'asistencia_taller', nombre: 'Talleres y puntos de asistencia vial', categoria_id: 'estaciones_movilidad' },
      { id: 'estacionamiento_publico', nombre: 'Estacionamientos públicos', categoria_id: 'estaciones_movilidad' },
    ],
  },
];

export const FUENTES_TRANSPORTE: FuenteTransporte[] = [
  {
    id: 'hotosm_ven_roads',
    nombre: 'HOTOSM / OpenStreetMap — Red Vial de Venezuela (HDX)',
    url: 'https://data.humdata.org/dataset/hotosm_ven_roads',
    responsable: 'Humanitarian OpenStreetMap Team (HOT) y colaboradores de OpenStreetMap',
    clasificacion: 'abierta_colaborativa',
    tipo_informacion: 'Autopistas, carreteras troncales, primarias, secundarias, puentes, túneles y geometrías viales de Venezuela (GeoJSON).',
    cobertura_territorial: 'Nacional (24 entidades federales)',
    fecha_actualizacion: '2026-11-03',
    licencia: 'Open Database License (ODbL 1.0) — © Colaboradores de OpenStreetMap',
    metodo_acceso: 'Exportación abierta GeoJSON vía HDX / HOTOSM almacenada y normalizada localmente.',
    limitaciones: 'Fuente cartográfica colaborativa; la presencia de una vía en el mapa no garantiza su transitabilidad actual, pavimentación vigente ni ausencia de cierres.',
    estado_integracion: 'activa',
  },
  {
    id: 'hotosm_ven_transport',
    nombre: 'HOTOSM / OpenStreetMap — Puertos, Ferrocarriles, Aeropuertos y POI de Movilidad (HDX)',
    url: 'https://data.humdata.org/organization/hot',
    responsable: 'Humanitarian OpenStreetMap Team (HOT) y colaboradores de OpenStreetMap',
    clasificacion: 'abierta_colaborativa',
    tipo_informacion: 'Terminales de pasajeros, estaciones de metro y ferrocarril, puertos marítimos/fluviales/lacustres, muelles, aeródromos y estaciones de servicio.',
    cobertura_territorial: 'Nacional (24 entidades federales y zonas insulares)',
    fecha_actualizacion: '2026-11-03',
    licencia: 'Open Database License (ODbL 1.0) — © Colaboradores de OpenStreetMap',
    metodo_acceso: 'Exportaciones abiertas GeoJSON (airports, sea_ports, railways, points_of_interest) vinculadas al Directorio Nacional.',
    limitaciones: 'No provee disponibilidad de combustible, horarios de salidas ni estado operativo en tiempo real.',
    estado_integracion: 'activa',
  },
  {
    id: 'ourairports_public_domain',
    nombre: 'OurAirports — Directorio Aeronáutico y Pistas de Venezuela',
    url: 'https://ourairports.com/countries/VE/',
    responsable: 'Comunidad abierta OurAirports (David Megginson)',
    clasificacion: 'abierta_especializada',
    tipo_informacion: 'Aeropuertos internacionales, nacionales, aeródromos y helipuertos de Venezuela con códigos IATA, OACI, elevación y especificaciones técnicas de pistas (longitud, ancho, superficie, iluminación).',
    cobertura_territorial: 'Nacional (25 entidades federales incluyendo Dependencias Federales)',
    fecha_actualizacion: '2026-11-24',
    licencia: 'Public Domain (CC0 / Dominio Público)',
    metodo_acceso: 'Descarga directa de airports.csv y runways.csv filtrados por código ISO VE.',
    limitaciones: 'Catálogo aeronáutico colaborativo/técnico; no sustituye los NOTAM ni el AIP oficial del INAC ni confirma vuelos comerciales activos.',
    estado_integracion: 'activa',
  },
  {
    id: 'wikidata_transporte_cc0',
    nombre: 'Wikidata — Infraestructura Estratégica de Transporte de Venezuela',
    url: 'https://www.wikidata.org/',
    responsable: 'Fundación Wikimedia y comunidad abierta Wikidata',
    clasificacion: 'abierta_colaborativa',
    tipo_informacion: 'Estaciones de metro y ferrocarril, puentes emblemáticos, túneles, puertos y aeropuertos de Venezuela con coordenadas y enlaces institucionales.',
    cobertura_territorial: 'Nacional (principales nodos de conectividad)',
    fecha_actualizacion: '2026-11-24',
    licencia: 'Creative Commons CC0 1.0 Universal (Dominio Público)',
    metodo_acceso: 'Consultas estructuradas SPARQL almacenadas y deduplicadas localmente.',
    limitaciones: 'Cobertura orientada a infraestructura de mayor relevancia pública e histórica.',
    estado_integracion: 'activa',
  },
  {
    id: 'osrm_public_router',
    nombre: 'OSRM (Open Source Routing Machine sobre red OpenStreetMap)',
    url: 'https://project-osrm.org/',
    responsable: 'Proyecto OSRM / Colaboradores de OpenStreetMap',
    clasificacion: 'abierta_especializada',
    tipo_informacion: 'Cálculo dinámico de distancia por carretera, trazado vial y tiempo estimado teórico de conducción entre coordenadas de Venezuela.',
    cobertura_territorial: 'Nacional (sobre la red vial cartografiada en OSM)',
    fecha_actualizacion: 'En vivo por consulta',
    licencia: 'BSD-2-Clause (motor) / ODbL 1.0 (datos viales OSM)',
    metodo_acceso: 'API REST consultada desde el servidor proxy de A mano con respaldo Haversine local.',
    limitaciones: 'Calcula tiempo estimado teórico sin condiciones de tráfico en vivo, alcabalas, estado del pavimento ni eventuales derrumbes.',
    estado_integracion: 'activa',
  },
  {
    id: 'inac_inea_intt_referencia',
    nombre: 'Organismos Oficiales de Transporte (INAC · INEA · INTT · Bolipuertos)',
    url: 'https://www.inac.gob.ve/',
    responsable: 'Entes rectores del sector aéreo, acuático y terrestre de la República Bolivariana de Venezuela',
    clasificacion: 'oficial',
    tipo_informacion: 'Normativa aeronáutica (AIP/NOTAM INAC), autoridad acuática y portuaria (INEA / Bolipuertos) y regulación de transporte terrestre (INTT).',
    cobertura_territorial: 'Nacional',
    fecha_actualizacion: '2026-11-24',
    licencia: 'Información pública institucional .gob.ve',
    metodo_acceso: 'Portales institucionales de referencia (no exponen APIs públicas abiertas en JSON/GeoJSON).',
    limitaciones: 'Sin descarga abierta automatizada; se documentan como fuentes normativas de contraste y verificación oficial.',
    estado_integracion: 'referencia_institucional',
  },
];

export const MAPA_CATEGORIAS_TRANSPORTE = new Map<CategoriaTransporteId, CategoriaTransporte>(
  CATEGORIAS_TRANSPORTE.map((c) => [c.id, c])
);

export const MAPA_SUBCATEGORIAS_TRANSPORTE = new Map<string, SubcategoriaTransporte>(
  CATEGORIAS_TRANSPORTE.flatMap((c) => c.subcategorias.map((s) => [s.id, s]))
);

export const MAPA_FUENTES_TRANSPORTE = new Map<string, FuenteTransporte>(
  FUENTES_TRANSPORTE.map((f) => [f.id, f])
);
