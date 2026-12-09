/**
 * Tipos y contratos para la arquitectura de adaptadores de El Renglón
 * en Venezuela Explora.
 */

export type EstadoServicioRenglon =
  | 'pendiente_de_conexion'
  | 'sin_configurar'
  | 'requiere_api_key'
  | 'disponible'
  | 'error_temporal'
  | 'limite_alcanzado';

export interface RespuestaServicioRenglon<T = any> {
  servicio: 'bcv' | 'rif' | 'arancel' | 'calendario' | 'comparador' | 'noticias' | 'iva';
  estado: EstadoServicioRenglon;
  mensaje: string;
  proveedor: 'El Renglón (Oficial)';
  requiere_credenciales: boolean;
  datos?: T;
  timestamp: string;
}

// Modelos oficiales verificados según la especificación OpenAPI 3.1 de El Renglón (elrenglonve.org):

export interface TasaDetalle {
  tasa_bs: string; // Montos devueltos como texto decimal exacto (p. ej. "857.00580000")
  compra_bs?: string;
  venta_bs?: string;
  valor_numerico?: number;
}

export interface RespuestaBcvActual {
  fecha_consultada: string; // AAAA-MM-DD
  fecha_valor: string;      // AAAA-MM-DD (fecha legalmente aplicable)
  tasas: {
    USD: TasaDetalle;
    EUR: TasaDetalle;
    CNY?: TasaDetalle;
    TRY?: TasaDetalle;
    RUB?: TasaDetalle;
    [moneda: string]: TasaDetalle | undefined;
  };
  advertencias?: string[];
  fuente_oficial: 'Banco Central de Venezuela (BCV)';
}

export interface RegistroHistoricoBcv {
  fecha_valor: string;
  moneda: string;
  tasa_bs: string;
  compra_bs?: string;
  venta_bs?: string;
}

export interface RespuestaBcvHistorico {
  moneda: string;
  desde: string;
  hasta: string;
  registros: RegistroHistoricoBcv[];
  cobertura_desde: '2025-01-01';
  fuente_oficial: 'Banco Central de Venezuela (BCV)';
}

export interface RespuestaConversionBcv {
  monto_origen: string;
  moneda_origen: string;
  moneda_destino: string;
  fecha_aplicable: string;
  tasa_aplicada: string;
  resultado: string;
  formula: string;
  fuente_oficial: 'Banco Central de Venezuela (BCV)';
}

export interface EmpresaRifRenglon {
  rif: string;
  razon_social: string;
  estado_fiscal?: string;
  categoria?: string;
  actividad_comercial?: string;
}

export interface ArancelItem {
  codigo_arancelario: string;
  descripcion: string;
  capitulo: string;
  ad_valorem_porcentaje?: number;
  regimen_legal?: string;
}

export interface ObligacionFiscalCalendario {
  id: string;
  tributo: 'IVA' | 'ISLR' | 'IGTF' | 'Retenciones';
  sujeto_pasivo: 'Especial' | 'Ordinario';
  terminal_rif: string;
  fecha_limite: string;
  periodo_impositivo: string;
}

export interface ItemComparador {
  id: string;
  rubro: string;
  unidad: string;
  precio_promedio_bs?: number;
  precio_referencial_usd?: number;
  establecimientos_relevados?: number;
}

export interface NoticiaNacional {
  id: string;
  titular: string;
  resumen?: string;
  medio_origen: string;
  url_original: string;
  fecha_publicacion: string;
  categoria: 'Economía' | 'Nacional' | 'Regiones' | 'Tecnología' | 'Cultura';
}

export interface ClasificacionIvaItem {
  bien_o_servicio: string;
  alicuota_tipo: 'General' | 'Reducida' | 'Adicional' | 'Exenta';
  porcentaje: number;
  fundamento_legal: string;
}
