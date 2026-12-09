export type TipoDatoPoblacion = 'Censado' | 'Proyectado' | 'Estimado' | 'No disponible';

export interface Ciudad {
  id: string;
  nombre: string;
  estado_id: string;
  municipio_id: string;
  parroquia_id?: string;
  latitud: number;
  longitud: number;
  poblacion?: number;
  poblacion_tipo?: TipoDatoPoblacion;
  poblacion_fuente?: string;
  poblacion_año?: number;
}

export interface Parroquia {
  id: string;
  nombre: string;
  municipio_id: string;
  estado_id: string;
  capital?: string;
  latitud?: number;
  longitud?: number;
  codigo_territorial?: string;
  poblacion?: number;
  poblacion_tipo?: TipoDatoPoblacion;
  poblacion_fuente?: string;
  poblacion_año?: number;
  ciudades: Ciudad[];
  superficie_km2?: number;
  historia?: string;
  actividades_economicas?: string[];
  lugares_interes?: string[];
}

export interface Municipio {
  id: string;
  nombre: string;
  estado_id: string;
  capital: string;
  codigo_territorial: string;
  poblacion: number;
  poblacion_tipo: TipoDatoPoblacion;
  poblacion_fuente: string;
  poblacion_año: number;
  parroquias: Parroquia[];
  superficie_km2?: number;
  historia?: string;
  actividades_economicas?: string[];
  lugares_interes?: string[];
}

export interface Estado {
  id: string;
  codigo: string;
  codigo_ine_ubigeo?: string; // Código UBIGEO oficial del Instituto Nacional de Estadística (INE)
  codigo_iso?: string; // Código ISO 3166-2:VE (Open Admin Data)
  nombre: string;
  capital: string;
  gentilicio: string;
  superficie_km2: number;
  poblacion_censo_2011: number;
  poblacion_tipo: TipoDatoPoblacion;
  poblacion_fuente: string;
  poblacion_año: number;
  total_municipios: number;
  total_parroquias: number;
  latitud: number;
  longitud: number;
  municipios: Municipio[];
  descripcion: string;
  limites?: {
    norte?: string;
    sur?: string;
    este?: string;
    oeste?: string;
  };
  geografia?: {
    relieve?: string;
    hidrografia?: string;
    rios_principales?: string[];
    clima?: string;
    parques_nacionales?: string[];
    datos_ambientales_provita?: {
      ecorregion: string;
      bioma_predominante: string;
      fuente: string;
    };
  };
  economia_info?: {
    sectores_principales?: string[];
    actividades_productivas?: string;
  };
  cultura?: {
    historia_resumen?: string;
    gastronomia?: string[];
    festividades?: string[];
    patrimonio?: string[];
  };
}

export interface TotalNacional {
  poblacion_censo_2011: number;
  año: number;
  fuente: string;
  entidades_federales: number;
  total_municipios: number;
  total_parroquias: number;
  superficie_continental_km2: number;
}

export interface ConsultaCedulaResultado {
  nacionalidad: 'V' | 'E';
  cedula: string;
  primer_nombre?: string;
  segundo_nombre?: string;
  primer_apellido?: string;
  segundo_apellido?: string;
  nombre_completo?: string;
  rif?: string | null;
  fecha_nacimiento?: string | null; // DD/MM/AAAA únicamente si fuente oficial autorizada lo provee
  estado?: string;
  municipio?: string;
  parroquia?: string;
  localidad?: string;
  centro_electoral?: string | null;
  cne?: {
    estado?: string;
    municipio?: string;
    parroquia?: string;
    centro_electoral?: string;
  };
  request_date?: string;
  latitud?: number;
  longitud?: number;
  fuente: string;
  es_modo_pruebas: boolean;
}

export interface IndicadorNacional {
  id: string;
  categoria: 'Demografía' | 'Territorio' | 'Economía' | 'Educación' | 'Social';
  nombre: string;
  valor: number | string;
  unidad: string;
  periodo: string;
  fuente: string;
  tipo_dato: TipoDatoPoblacion | 'Oficial';
  descripcion?: string;
  comparativa?: string;
}

export type RolUsuario = 'visitante' | 'usuario_autorizado' | 'administrador';

export interface UsuarioActual {
  id: string;
  nombre: string;
  correo: string;
  rol: RolUsuario;
  permisos: {
    consultar_cedulas: boolean;
    exportar_pdf: boolean;
    administrar_sistema: boolean;
  };
}
