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

export interface SubcategoriaConConteo {
  id: string;
  nombre: string;
  categoria_id: CategoriaDirectorioId;
  total: number;
}

export interface CategoriaConConteo {
  id: CategoriaDirectorioId;
  nombre: string;
  descripcion: string;
  color_hex: string;
  total: number;
  subcategorias: SubcategoriaConConteo[];
}

export interface EstablecimientoAPI {
  id: string;
  nombre: string;
  nombre_alternativo: string | null;
  categoria_id: CategoriaDirectorioId;
  categoria_nombre: string;
  subcategoria_id: string;
  subcategoria_nombre: string;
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
  telefono: string | null;
  telefono_verificado: boolean;
  correo_institucional: string | null;
  pagina_web: string | null;
  horario_atencion: string | null;
  tipo_gestion: TipoGestion;
  estado_operativo: EstadoOperativo;
  fuente_id: string;
  fuente_nombre: string;
  fuente_clasificacion: ClasificacionFuente;
  url_procedencia: string | null;
  fecha_obtencion: string;
  fecha_ultima_verificacion: string | null;
  fuentes_adicionales?: Array<{
    fuente_id: string;
    url_procedencia?: string | null;
    id_externo?: string | null;
  }>;
  campos_incompletos?: string[];
  distancia_km?: number;
}

export interface ListadoEstablecimientosResp {
  total: number;
  page: number;
  limit: number;
  total_paginas: number;
  resultados: EstablecimientoAPI[];
}

export interface BusquedaInteligenteResp extends ListadoEstablecimientosResp {
  consulta_original: string;
  interpretacion: {
    categoria_id: CategoriaDirectorioId | null;
    subcategoria_id: string | null;
    estado_id: string | null;
    estado_nombre: string | null;
    municipio_id: string | null;
    municipio_nombre: string | null;
    ciudad_detectada: string | null;
    texto_residual: string;
  };
}

export interface CercanosResp {
  centro: { lat: number; lng: number };
  radio_km: number;
  fuera_de_venezuela: boolean;
  aviso: string | null;
  total: number;
  resultados: EstablecimientoAPI[];
}

export interface MarcadorMapaDirectorio {
  id: string;
  es_cluster: boolean;
  cantidad: number;
  latitud: number;
  longitud: number;
  categoria_id: CategoriaDirectorioId;
  color_hex: string;
  titulo: string;
  subtitulo: string;
  estado_id: string | null;
  establecimiento_id?: string;
}

export interface MapaDirectorioResp {
  total_puntos: number;
  total_marcadores: number;
  agrupado: boolean;
  marcadores: MarcadorMapaDirectorio[];
}

export interface CoberturaEntidadItem {
  estado_id: string;
  estado_nombre: string;
  capital: string;
  total_municipios_oficiales: number;
  municipios_con_datos: number;
  total_registros: number;
  georreferenciados: number;
  con_telefono: number;
  con_web: number;
  por_categoria: Record<string, number>;
  estado_cobertura: 'con_datos' | 'sin_registros_verificados';
}

export interface EstadisticasDirectorioResp {
  resumen: {
    total_establecimientos: number;
    total_georreferenciados: number;
    porcentaje_georreferenciados: number;
    total_con_direccion: number;
    total_con_telefono: number;
    total_con_web: number;
    total_operativos_confirmados: number;
    total_con_campos_incompletos: number;
    total_pendientes_revision_ubicacion: number;
    registros_sin_estado_asignado: number;
    duplicados_detectados: number;
    duplicados_fusionados: number;
    registros_descartados_sin_nombre: number;
    entidades_con_datos: number;
    total_entidades_referencia: number;
    ultima_actualizacion: string;
  };
  por_categoria: Array<{
    categoria_id: CategoriaDirectorioId;
    nombre: string;
    color_hex: string;
    total: number;
  }>;
  por_fuente: Array<{
    fuente_id: string;
    nombre: string;
    clasificacion: ClasificacionFuente;
    estado_integracion: string;
    total: number;
  }>;
  cobertura_entidades: CoberturaEntidadItem[];
}

export interface FuenteDirectorioAPI {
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
  registros_incorporados: number;
}
