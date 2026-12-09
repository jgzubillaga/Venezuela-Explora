/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos del frontend para el Sistema Nacional de Transporte, Infraestructura y Conectividad (Fase 13).
 */

import { MarcadorServicioMapa } from '../components/VenezuelaMap';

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

export type CuencaAcuatica =
  | 'mar_caribe'
  | 'lago_maracaibo'
  | 'rio_orinoco'
  | 'delta_orinoco'
  | 'region_insular'
  | 'oceano_atlantico'
  | 'otra';

export interface SubcategoriaTransporteConteo {
  id: string;
  nombre: string;
  categoria_id: CategoriaTransporteId;
  total: number;
}

export interface CategoriaTransporteConteo {
  id: CategoriaTransporteId;
  nombre: string;
  descripcion: string;
  color_hex: string;
  total: number;
  subcategorias: SubcategoriaTransporteConteo[];
}

export interface PistaAeronautica {
  identificador: string | null;
  longitud_m: number | null;
  ancho_m: number | null;
  superficie: string | null;
  iluminada: boolean | null;
  cerrada: boolean;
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
  fuente_clasificacion: string;
  url_procedencia: string | null;
  licencia: string;
  fecha_actualizacion: string;
  directorio_establecimiento_id: string | null;
  distancia_km?: number;
  detalles: Record<string, unknown>;
}

export interface ServicioCercanoDirectorio {
  id: string;
  nombre: string;
  categoria_nombre: string;
  subcategoria_nombre: string;
  distancia_km?: number;
}

export interface TransporteDetalleAPI extends TransporteRegistroAPI {
  servicios_cercanos_directorio: ServicioCercanoDirectorio[];
}

export interface ListadoInfraestructuraResponse {
  total: number;
  page: number;
  limit: number;
  total_paginas: number;
  resultados: TransporteRegistroAPI[];
}

export interface BusquedaTransporteResponse extends ListadoInfraestructuraResponse {
  consulta_original: string;
  interpretacion: {
    categoria_id: CategoriaTransporteId | null;
    subcategoria_id: string | null;
    estado_id: string | null;
    estado_nombre: string | null;
    texto_residual: string;
  };
}

export interface CercanaTransporteResponse {
  centro: { lat: number; lng: number };
  radio_km: number;
  fuera_de_venezuela: boolean;
  total: number;
  resultados: Array<TransporteRegistroAPI & { distancia_km: number }>;
}

export interface RutaCorredorAPI {
  id: string;
  codigo: string;
  nombre: string;
  modalidad: 'vial_troncal' | 'ferroviario' | 'metro' | 'maritimo_insular' | 'fluvial';
  origen_nombre: string;
  origen_estado_id: string;
  origen_estado_nombre: string;
  destino_nombre: string;
  destino_estado_id: string;
  destino_estado_nombre: string;
  estados_recorridos: string[];
  estados_recorridos_nombres: string[];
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

export interface RutasCorredoresResponse {
  total: number;
  rutas: RutaCorredorAPI[];
  conexiones: Array<{
    id: string;
    origen_estado_id: string;
    destino_estado_id: string;
    distancia_recta_km: number;
    corredores_asociados: string[];
    modalidades_disponibles: string[];
  }>;
}

export interface ResultadoCalculoRuta {
  origen: {
    nombre: string;
    estado_id: string | null;
    estado_nombre: string | null;
    lat: number;
    lng: number;
    es_insular: boolean;
  };
  destino: {
    nombre: string;
    estado_id: string | null;
    estado_nombre: string | null;
    lat: number;
    lng: number;
    es_insular: boolean;
  };
  metricas: {
    distancia_linea_recta_km: number;
    distancia_carretera_km: number | null;
    tiempo_estimado_teorico_min: number | null;
    tiempo_real_trafico_min: null;
    aviso_tiempo_real: string;
  };
  motor_carretera_disponible: boolean;
  fuente_calculo: string;
  nota: string | null;
  geometria_linea: Array<[number, number]>;
  alternativas: Array<{
    indice: number;
    distancia_carretera_km: number;
    tiempo_estimado_teorico_min: number;
    geometria_linea: Array<[number, number]>;
  }>;
  corredores_relacionados: Array<{
    id: string;
    codigo: string;
    nombre: string;
    longitud_referencial_km: number | null;
  }>;
  conectividad_modal: {
    aeropuertos_origen: Array<{ id: string; nombre: string; iata: string | null; oaci: string | null }>;
    aeropuertos_destino: Array<{ id: string; nombre: string; iata: string | null; oaci: string | null }>;
    puertos_destino: Array<{ id: string; nombre: string; subcategoria: string }>;
  };
}

export interface LineaMapaTransporte {
  id: string;
  codigo?: string;
  nombre: string;
  color_hex: string;
  coordenadas: Array<[number, number]>;
}

export interface MapaTransporteResponse {
  total_puntos: number;
  total_lineas: number;
  agrupado: boolean;
  lineas: LineaMapaTransporte[];
  marcadores: MarcadorServicioMapa[];
}

export interface CoberturaEntidadTransporte {
  estado_id: string;
  estado_nombre: string;
  capital: string;
  total_registros: number;
  georreferenciados: number;
  aeropuertos: number;
  puertos: number;
  transporte_terrestre: number;
  infraestructura_vial: number;
  estaciones_movilidad: number;
  estado_cobertura: 'con_datos' | 'sin_registros_verificados';
}

export interface EstadisticasTransporteResponse {
  resumen: {
    total_registros: number;
    total_georreferenciados: number;
    porcentaje_georreferenciados: number;
    total_rutas_corredores: number;
    total_vinculados_directorio: number;
    duplicados_detectados: number;
    registros_descartados_sin_nombre: number;
    registros_sin_estado_asignado: number;
    entidades_con_datos: number;
    total_entidades_canonicas: number;
    aeropuertos_con_iata: number;
    aeropuertos_con_oaci: number;
    aeropuertos_con_pistas: number;
    ultima_actualizacion: string;
  };
  por_categoria: Array<{
    categoria_id: CategoriaTransporteId;
    nombre: string;
    color_hex: string;
    total: number;
  }>;
  por_cuenca_acuatica: Record<string, number>;
  cobertura_entidades: CoberturaEntidadTransporte[];
}

export interface FuenteTransporteAPI {
  id: string;
  nombre: string;
  url: string;
  responsable: string;
  clasificacion: string;
  tipo_informacion: string;
  cobertura_territorial: string;
  fecha_actualizacion: string;
  licencia: string;
  metodo_acceso: string;
  limitaciones: string;
  estado_integracion: 'activa' | 'referencia_institucional' | 'temporalmente_no_disponible';
  registros_incorporados: number;
}
