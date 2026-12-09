/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 12: Directorio Nacional de Servicios
 * Definiciones de tipos, catálogo extensible de categorías, subcategorías y registro de fuentes.
 */

export type CategoriaDirectorioId =
  | 'salud'
  | 'educacion'
  | 'seguridad'
  | 'organismos_publicos'
  | 'servicios_publicos'
  | 'otros_utilidad_publica';

export type TipoGestion = 'publico' | 'privado' | 'mixto' | 'desconocido';

export type EstadoOperativo = 'confirmado' | 'reportado' | 'no_verificado' | 'cerrado';

export type ClasificacionFuente =
  | 'oficial'
  | 'colaborativa'
  | 'institucional'
  | 'terceros'
  | 'pendiente_verificacion';

export interface SubcategoriaDirectorio {
  id: string;
  nombre: string;
  categoria_id: CategoriaDirectorioId;
}

export interface CategoriaDirectorio {
  id: CategoriaDirectorioId;
  nombre: string;
  descripcion: string;
  color_hex: string;
  subcategorias: SubcategoriaDirectorio[];
}

export interface FuenteDirectorio {
  id: string;
  nombre: string;
  url: string;
  responsable: string;
  clasificacion: ClasificacionFuente;
  tipo_informacion: string;
  cobertura_territorial: string;
  fecha_actualizacion: string;
  licencia: string;
  metodo_acceso: string;
  limitaciones: string;
  estado_integracion: 'activa' | 'referencia_pendiente' | 'temporalmente_no_disponible';
}

export interface ProcedenciaAdicional {
  fuente_id: string;
  url_procedencia?: string | null;
  id_externo?: string | null;
}

/**
 * Modelo centralizado de Establecimiento / Servicio de Utilidad Pública.
 * Utiliza exclusivamente los identificadores canónicos de ESTADOS_VENEZUELA
 * (estado_id, municipio_id, parroquia_id) sin duplicar copias de la división territorial.
 */
export interface EstablecimientoRegistro {
  id: string;
  nombre: string;
  nombre_alternativo: string | null;
  categoria_id: CategoriaDirectorioId;
  subcategoria_id: string;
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
  telefono: string | null;
  telefono_verificado: boolean;
  correo_institucional: string | null;
  pagina_web: string | null;
  horario_atencion: string | null;
  tipo_gestion: TipoGestion;
  estado_operativo: EstadoOperativo;
  fuente_id: string;
  url_procedencia: string | null;
  fecha_obtencion: string;
  fecha_ultima_verificacion: string | null;
  fuentes_adicionales?: ProcedenciaAdicional[];
  campos_incompletos?: string[];
}

/**
 * Vista enriquecida de un establecimiento servida por la API REST
 * con resolución relacional de nombres territoriales desde el núcleo territorial.
 */
export interface EstablecimientoAPI extends EstablecimientoRegistro {
  categoria_nombre: string;
  subcategoria_nombre: string;
  estado_nombre: string | null;
  municipio_nombre: string | null;
  parroquia_nombre: string | null;
  fuente_nombre: string;
  fuente_clasificacion: ClasificacionFuente;
  distancia_km?: number;
}

export interface DirectorioDbMeta {
  version: string;
  generado_en: string;
  total_registros: number;
  total_georreferenciados: number;
  total_incompletos: number;
  duplicados_detectados: number;
  duplicados_fusionados: number;
  registros_descartados_sin_nombre: number;
  entidades_con_datos: number;
}

export interface DirectorioDbFile {
  meta: DirectorioDbMeta;
  establecimientos: EstablecimientoRegistro[];
}

export const CATEGORIAS_DIRECTORIO: CategoriaDirectorio[] = [
  {
    id: 'salud',
    nombre: 'Salud',
    descripcion: 'Hospitales, ambulatorios, centros de diagnóstico, clínicas, farmacias y laboratorios.',
    color_hex: '#C80010',
    subcategorias: [
      { id: 'hospital', nombre: 'Hospitales', categoria_id: 'salud' },
      { id: 'hospital_especializado', nombre: 'Hospitales especializados', categoria_id: 'salud' },
      { id: 'ambulatorio', nombre: 'Ambulatorios', categoria_id: 'salud' },
      { id: 'centro_diagnostico', nombre: 'Centros de diagnóstico', categoria_id: 'salud' },
      { id: 'clinica', nombre: 'Clínicas', categoria_id: 'salud' },
      { id: 'consultorio', nombre: 'Consultorios', categoria_id: 'salud' },
      { id: 'centro_odontologico', nombre: 'Centros odontológicos', categoria_id: 'salud' },
      { id: 'laboratorio', nombre: 'Laboratorios', categoria_id: 'salud' },
      { id: 'rehabilitacion', nombre: 'Centros de rehabilitación', categoria_id: 'salud' },
      { id: 'farmacia', nombre: 'Farmacias', categoria_id: 'salud' },
      { id: 'banco_sangre', nombre: 'Bancos de sangre', categoria_id: 'salud' },
      { id: 'centro_vacunacion', nombre: 'Centros de vacunación', categoria_id: 'salud' },
    ],
  },
  {
    id: 'educacion',
    nombre: 'Educación',
    descripcion: 'Universidades, institutos tecnológicos, escuelas, liceos, educación inicial y bibliotecas.',
    color_hex: '#0050B8',
    subcategorias: [
      { id: 'universidad', nombre: 'Universidades', categoria_id: 'educacion' },
      { id: 'instituto_universitario', nombre: 'Institutos universitarios', categoria_id: 'educacion' },
      { id: 'instituto_tecnologico', nombre: 'Institutos tecnológicos', categoria_id: 'educacion' },
      { id: 'escuela', nombre: 'Escuelas', categoria_id: 'educacion' },
      { id: 'liceo', nombre: 'Liceos', categoria_id: 'educacion' },
      { id: 'educacion_inicial', nombre: 'Centros de educación inicial', categoria_id: 'educacion' },
      { id: 'escuela_tecnica', nombre: 'Escuelas técnicas', categoria_id: 'educacion' },
      { id: 'formacion_profesional', nombre: 'Centros de formación profesional', categoria_id: 'educacion' },
      { id: 'biblioteca', nombre: 'Bibliotecas', categoria_id: 'educacion' },
    ],
  },
  {
    id: 'seguridad',
    nombre: 'Seguridad y emergencias',
    descripcion: 'Cuerpos de bomberos, Protección Civil, estaciones policiales y gestión de riesgos.',
    color_hex: '#D97706',
    subcategorias: [
      { id: 'bomberos', nombre: 'Bomberos', categoria_id: 'seguridad' },
      { id: 'proteccion_civil', nombre: 'Protección Civil', categoria_id: 'seguridad' },
      { id: 'policia', nombre: 'Estaciones policiales', categoria_id: 'seguridad' },
      { id: 'emergencias', nombre: 'Servicios de emergencia', categoria_id: 'seguridad' },
      { id: 'defensa_civil', nombre: 'Defensa Civil', categoria_id: 'seguridad' },
      { id: 'gestion_riesgos', nombre: 'Organismos de gestión de riesgos', categoria_id: 'seguridad' },
    ],
  },
  {
    id: 'organismos_publicos',
    nombre: 'Organismos públicos',
    descripcion: 'Alcaldías, gobernaciones, registros, notarías, SAIME, SENIAT, IVSS, INTT e instituciones.',
    color_hex: '#00277A',
    subcategorias: [
      { id: 'alcaldia', nombre: 'Alcaldías', categoria_id: 'organismos_publicos' },
      { id: 'gobernacion', nombre: 'Gobernaciones', categoria_id: 'organismos_publicos' },
      { id: 'registro_publico', nombre: 'Registros públicos', categoria_id: 'organismos_publicos' },
      { id: 'notaria', nombre: 'Notarías', categoria_id: 'organismos_publicos' },
      { id: 'saime', nombre: 'Oficinas del SAIME', categoria_id: 'organismos_publicos' },
      { id: 'seniat', nombre: 'Oficinas del SENIAT', categoria_id: 'organismos_publicos' },
      { id: 'ivss', nombre: 'Oficinas del IVSS', categoria_id: 'organismos_publicos' },
      { id: 'intt', nombre: 'Oficinas del INTT', categoria_id: 'organismos_publicos' },
      { id: 'institucion_nacional', nombre: 'Instituciones nacionales', categoria_id: 'organismos_publicos' },
      {
        id: 'institucion_regional_municipal',
        nombre: 'Instituciones regionales y municipales',
        categoria_id: 'organismos_publicos',
      },
    ],
  },
  {
    id: 'servicios_publicos',
    nombre: 'Servicios públicos',
    descripcion: 'Atención eléctrica, agua potable, gas doméstico, telecomunicaciones y servicios municipales.',
    color_hex: '#047857',
    subcategorias: [
      { id: 'energia_electrica', nombre: 'Oficinas de atención eléctrica', categoria_id: 'servicios_publicos' },
      { id: 'agua_potable', nombre: 'Oficinas de agua', categoria_id: 'servicios_publicos' },
      { id: 'gas', nombre: 'Oficinas de gas', categoria_id: 'servicios_publicos' },
      { id: 'telecomunicaciones', nombre: 'Operadores de telecomunicaciones', categoria_id: 'servicios_publicos' },
      { id: 'atencion_ciudadano', nombre: 'Centros de atención al ciudadano', categoria_id: 'servicios_publicos' },
      { id: 'servicios_municipales', nombre: 'Oficinas de servicios municipales', categoria_id: 'servicios_publicos' },
    ],
  },
  {
    id: 'otros_utilidad_publica',
    nombre: 'Otros servicios de utilidad pública',
    descripcion: 'Terminales de transporte público, oficinas postales y centros de apoyo comunitario.',
    color_hex: '#475569',
    subcategorias: [
      { id: 'transporte_publico', nombre: 'Terminales y transporte público', categoria_id: 'otros_utilidad_publica' },
      { id: 'correos_postal', nombre: 'Oficinas postales', categoria_id: 'otros_utilidad_publica' },
      { id: 'centro_comunitario', nombre: 'Centros comunitarios', categoria_id: 'otros_utilidad_publica' },
    ],
  },
];

export const FUENTES_DIRECTORIO: FuenteDirectorio[] = [
  {
    id: 'hotosm_openstreetmap',
    nombre: 'OpenStreetMap vía HOTOSM / Humanitarian Data Exchange (HDX)',
    url: 'https://data.humdata.org/organization/hot',
    responsable: 'Humanitarian OpenStreetMap Team (HOT) y colaboradores de OpenStreetMap',
    clasificacion: 'colaborativa',
    tipo_informacion: 'Establecimientos georreferenciados de salud, educación, bomberos, policía, alcaldías, bibliotecas y servicios comunitarios (GeoJSON).',
    cobertura_territorial: 'Nacional (24 entidades federales de Venezuela)',
    fecha_actualizacion: '2026-11-03',
    licencia: 'Open Database License (ODbL 1.0) — © Colaboradores de OpenStreetMap',
    metodo_acceso: 'Exportación abierta en formato GeoJSON desde HDX / HOTOSM Raw Data API (almacenada localmente).',
    limitaciones: 'Fuente cartográfica colaborativa, no un directorio oficial. Muchos registros carecen de teléfono, horario o confirmación de operatividad actual.',
    estado_integracion: 'activa',
  },
  {
    id: 'venezuela_digital_observatory',
    nombre: 'Venezuela Digital Observatory (Registro WHOIS NIC-VE .gob.ve)',
    url: 'https://github.com/ggangix/venezuela-digital-observatory',
    responsable: 'Giuseppe Gangi (compilación abierta sobre registros públicos NIC-VE)',
    clasificacion: 'institucional',
    tipo_informacion: 'Directorio de instituciones gubernamentales con dominio oficial .gob.ve, organización titular, código postal registrado y estado de disponibilidad web.',
    cobertura_territorial: 'Nacional (organismos nacionales, gobernaciones, alcaldías y entes públicos)',
    fecha_actualizacion: '2026-11-24',
    licencia: 'CC0 1.0 Public Domain (datos WHOIS) / MIT License (repositorio)',
    metodo_acceso: 'Descarga estructurada en JSON (whois_gobve.json y status.json) cruzada con la base postal IPOSTEL.',
    limitaciones: 'No incluye coordenadas exactas de sede ni teléfonos verificados; el código postal refleja el domicilio administrativo del dominio.',
    estado_integracion: 'activa',
  },
  {
    id: 'wikidata_cc0',
    nombre: 'Wikidata (Instituciones Educativas, Hospitalarias y Bibliotecas de Venezuela)',
    url: 'https://www.wikidata.org/',
    responsable: 'Fundación Wikimedia y comunidad abierta de Wikidata',
    clasificacion: 'colaborativa',
    tipo_informacion: 'Universidades, hospitales y bibliotecas con coordenadas WGS84 y sitios web institucionales verificables.',
    cobertura_territorial: 'Nacional (instituciones principales en múltiples entidades)',
    fecha_actualizacion: '2026-11-24',
    licencia: 'Creative Commons CC0 1.0 Universal (Dominio Público)',
    metodo_acceso: 'Consulta estructurada SPARQL almacenada localmente y deduplicada contra OSM.',
    limitaciones: 'Cobertura concentrada en instituciones históricas o de mayor notoriedad pública; no sustituye padrones oficiales.',
    estado_integracion: 'activa',
  },
  {
    id: 'healthsites_io',
    nombre: 'Global Healthsites Mapping Project (Healthsites.io)',
    url: 'https://healthsites.io/map?country=Venezuela',
    responsable: 'Healthsites.io / Global Healthsites Mapping Project',
    clasificacion: 'terceros',
    tipo_informacion: 'Infraestructura sanitaria georreferenciada basada en OpenStreetMap y aportes humanitarios.',
    cobertura_territorial: 'Nacional (Venezuela)',
    fecha_actualizacion: '2026-11-24',
    licencia: 'ODbL 1.0',
    metodo_acceso: 'API REST v3 (requiere registro de token API; cobertura base cubierta mediante HOTOSM OpenStreetMap).',
    limitaciones: 'El acceso directo a su API v3 requiere clave registrada; se documenta como fuente de referencia y contraste.',
    estado_integracion: 'referencia_pendiente',
  },
  {
    id: 'venezuela_se_levanta',
    nombre: 'Venezuela Se Levanta — Centros de Salud (Excluye personas y pacientes)',
    url: 'https://venezuelaselevanta.info/api',
    responsable: 'Iniciativa ciudadana Venezuela Se Levanta',
    clasificacion: 'colaborativa',
    tipo_informacion: 'Directorio abierto de centros de salud (/api/health-centers.json). Se excluyen estrictamente endpoints de pacientes y personas desaparecidas.',
    cobertura_territorial: 'Nacional (enfoque de emergencia)',
    fecha_actualizacion: '2026-11-24',
    licencia: 'CC BY 4.0',
    metodo_acceso: 'API pública JSON/GeoJSON (al momento de la auditoría devolvió error de origen fetch failed).',
    limitaciones: 'Servicio externo temporalmente no disponible al momento de la importación; el importador está preparado para incorporarlo cuando vuelva a responder.',
    estado_integracion: 'temporalmente_no_disponible',
  },
  {
    id: 'loeu_opsu',
    nombre: 'Libro de Oportunidades de Estudio Universitario (LOEU — OPSU)',
    url: 'https://loeu.opsu.gob.ve/',
    responsable: 'Oficina de Planificación del Sector Universitario (OPSU — MPPEU)',
    clasificacion: 'oficial',
    tipo_informacion: 'Instituciones oficiales de educación universitaria acreditadas en la República Bolivariana de Venezuela.',
    cobertura_territorial: 'Nacional',
    fecha_actualizacion: '2026-11-24',
    licencia: 'Información pública institucional .gob.ve',
    metodo_acceso: 'Portal web institucional (sin API JSON pública estructurada).',
    limitaciones: 'No expone descarga directa abierta en JSON/GeoJSON; se emplea como referencia normativa para validación de universidades.',
    estado_integracion: 'referencia_pendiente',
  },
];

export const MAPA_CATEGORIAS = new Map<CategoriaDirectorioId, CategoriaDirectorio>(
  CATEGORIAS_DIRECTORIO.map((c) => [c.id, c])
);

export const MAPA_SUBCATEGORIAS = new Map<string, SubcategoriaDirectorio>(
  CATEGORIAS_DIRECTORIO.flatMap((c) => c.subcategorias.map((s) => [s.id, s]))
);

export const MAPA_FUENTES = new Map<string, FuenteDirectorio>(
  FUENTES_DIRECTORIO.map((f) => [f.id, f])
);
