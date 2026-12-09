/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sistema Integral de Recursos Humanos — Venezuela (RRHH).
 * Contratos de dominio isomórficos (navegador PWA + pruebas unitarias + catálogo legal).
 */

export type EstadoReglaLegal = 'vigente' | 'sustituido' | 'derogado' | 'pendiente_confirmar';

export interface ReglaMarcoLegal {
  id: string;
  nombre_norma: string;
  articulo: string;
  resumen_regla: string;
  fuente_oficial: string;
  fecha_publicacion: string;
  fecha_vigencia: string;
  ultima_verificacion: string;
  estado: EstadoReglaLegal;
  notas_aplicacion?: string;
}

export type ClaveParametroLegal =
  | 'salario_minimo_mensual'
  | 'cestaticket_mensual_usd'
  | 'ingreso_minimo_integral_usd'
  | 'tasa_bcv_referencial'
  | 'dias_vacaciones_base'
  | 'dias_vacaciones_max_adicionales'
  | 'dias_bono_vacacional_base'
  | 'dias_bono_vacacional_max'
  | 'dias_utilidades_min'
  | 'dias_utilidades_max'
  | 'tasa_interes_prestaciones_anual'
  | 'recargo_hora_extra_pct'
  | 'recargo_nocturno_pct'
  | 'recargo_feriado_pct'
  | 'ivss_patrono_minimo_pct'
  | 'ivss_patrono_medio_pct'
  | 'ivss_patrono_maximo_pct'
  | 'ivss_trabajador_pct'
  | 'ivss_tope_salarios_minimos'
  | 'rpe_patrono_pct'
  | 'rpe_trabajador_pct'
  | 'rpe_tope_salarios_minimos'
  | 'faov_patrono_pct'
  | 'faov_trabajador_pct'
  | 'inces_patrono_pct'
  | 'inces_trabajador_utilidades_pct'
  | 'pensiones_patrono_pct';

export interface ParametroLegalItem {
  id: string;
  clave: ClaveParametroLegal;
  etiqueta: string;
  valor: number;
  unidad: string;
  fuente_legal: string;
  articulo: string;
  fecha_publicacion: string;
  fecha_vigencia_inicio: string;
  fecha_vigencia_fin: string | null;
  fecha_ultima_verificacion: string;
  fecha_actualizacion: string;
  actualizado_por: string;
  version: number;
  estado: EstadoReglaLegal;
  advertencia_incertidumbre?: string;
}

export interface FeriadoCalendario {
  fecha: string; // YYYY-MM-DD
  nombre: string;
  ambito: 'nacional' | 'regional';
  estado_id?: string;
  fundamento_legal: string;
}

export interface EmpresaConfig {
  razon_social: string;
  rif: string;
  direccion_fiscal: string;
  nivel_riesgo_ivss: 'minimo' | 'medio' | 'maximo';
  es_sector_privado: boolean;
  es_emprendimiento_rne: boolean;
  dias_utilidades_empresa: number;
  moneda_base: 'VES' | 'USD';
  tasa_cambio_aplicable: number;
  decimales_redondeo: 2 | 4;
  actualizado_en: string;
}

export type TipoContrato =
  | 'tiempo_indeterminado'
  | 'tiempo_determinado'
  | 'obra_determinada';

export type TipoJornada = 'diurna' | 'nocturna' | 'mixta';

export type ModalidadRemuneracion = 'mensual' | 'quincenal' | 'semanal';

export type TipoSalario = 'fijo' | 'variable' | 'mixto';

export type EstadoLaboral = 'activo' | 'suspendido' | 'vacaciones' | 'retirado';

export type MotivoEgreso =
  | 'renuncia_voluntaria'
  | 'retiro_justificado'
  | 'despido_justificado'
  | 'despido_injustificado'
  | 'mutuo_acuerdo'
  | 'fin_contrato_determinado'
  | 'fin_obra'
  | 'otra_causa_legal';

export interface CambioSalarial {
  id: string;
  fecha_vigencia: string; // YYYY-MM-DD
  salario_basico_mensual: number;
  bonificaciones_salariales_mensuales: number;
  comisiones_promedio_mensual: number;
  beneficios_no_salariales_mensuales: number;
  cestaticket_mensual: number;
  moneda: 'VES' | 'USD';
  motivo: string;
  registrado_por: string;
  registrado_en: string;
}

export interface AnticipoPrestaciones {
  id: string;
  fecha: string;
  monto: number;
  motivo: string;
  registrado_por: string;
}

export interface PagoInteresesPrestaciones {
  id: string;
  fecha: string;
  periodo: string;
  monto: number;
  capitalizado: boolean;
}

export interface DepositoPrestaciones {
  id: string;
  trimestre: string; // ej. 2025-T1
  fecha_deposito: string;
  monto: number;
  entidad_custodia: 'contabilidad_empresa' | 'fideicomiso_bancario' | 'fondo_nacional';
}

export interface RegistroVacaciones {
  id: string;
  anio_servicio: number;
  tipo: 'individual' | 'colectiva' | 'anticipada';
  fecha_inicio: string;
  fecha_fin: string;
  dias_habiles_disfrutados: number;
  bono_vacacional_pagado: number;
  salario_vacaciones_pagado: number;
  observacion?: string;
}

export interface RegistroUtilidades {
  id: string;
  anio_fiscal: number;
  fecha_pago: string;
  tipo: 'anticipo' | 'pago_parcial' | 'liquidacion_anual';
  dias_pagados: number;
  monto_bruto: number;
  retencion_inces: number;
  monto_neto: number;
}

export interface RegistroAsistencia {
  id: string;
  fecha: string;
  turno: TipoJornada;
  horas_ordinarias: number;
  horas_extras_diurnas: number;
  horas_extras_nocturnas: number;
  horas_nocturnas: number;
  es_feriado: boolean;
  es_dia_descanso: boolean;
  ausencia_injustificada: boolean;
  observacion?: string;
}

export type TipoPermisoReposo =
  | 'reposo_medico'
  | 'accidente_laboral'
  | 'enfermedad_ocupacional'
  | 'maternidad'
  | 'paternidad'
  | 'permiso_remunerado'
  | 'permiso_no_remunerado'
  | 'suspension_laboral';

export interface RegistroPermisoReposo {
  id: string;
  tipo: TipoPermisoReposo;
  fecha_inicio: string;
  fecha_fin: string;
  dias_continuos: number;
  remunerado: boolean;
  con_inamovilidad: boolean;
  fecha_fin_inamovilidad?: string;
  soporte_documento?: string;
  reincorporado: boolean;
  observacion?: string;
}

export interface Trabajador {
  id: string;
  nombres: string;
  apellidos: string;
  nacionalidad: 'V' | 'E';
  cedula: string;
  fecha_nacimiento: string;
  direccion: string;
  telefono: string;
  correo: string;
  estado_civil: 'soltero' | 'casado' | 'divorciado' | 'viudo' | 'union_estable';
  contacto_emergencia_nombre: string;
  contacto_emergencia_telefono: string;

  codigo_interno: string;
  cargo: string;
  departamento: string;
  centro_trabajo: string;
  fecha_ingreso: string;
  fecha_egreso: string | null;
  tipo_contrato: TipoContrato;
  jornada: TipoJornada;
  horario_trabajo: string;
  dias_descanso: string;
  modalidad_remuneracion: ModalidadRemuneracion;
  estado_laboral: EstadoLaboral;
  motivo_egreso: MotivoEgreso | null;
  inamovilidad_especial: boolean;
  capitalizar_intereses_prestaciones: boolean;

  tipo_salario: TipoSalario;
  salario_basico_mensual: number;
  bonificaciones_salariales_mensuales: number;
  comisiones_promedio_mensual: number;
  otros_conceptos_salariales_mensuales: number;
  beneficios_no_salariales_mensuales: number;
  cestaticket_mensual: number;
  moneda_pago: 'VES' | 'USD';

  historial_salarial: CambioSalarial[];
  anticipos_prestaciones: AnticipoPrestaciones[];
  depositos_prestaciones: DepositoPrestaciones[];
  pagos_intereses: PagoInteresesPrestaciones[];
  vacaciones_registros: RegistroVacaciones[];
  utilidades_registros: RegistroUtilidades[];
  asistencias: RegistroAsistencia[];
  permisos_reposos: RegistroPermisoReposo[];

  creado_en: string;
  actualizado_en: string;
}

export interface ConceptoCalculoDetalle {
  concepto: string;
  monto: number;
  cantidad?: string;
  base_aplicada?: string;
  formula: string;
  fundamento_legal: string;
  naturaleza?: 'asignacion' | 'deduccion' | 'informativo' | 'aporte_patronal';
}

export interface AntiguedadExacta {
  anios: number;
  meses: number;
  dias: number;
  dias_totales: number;
  meses_completos_ultimo_anio: number;
  fraccion_mayor_seis_meses: boolean;
  anios_para_retroactivo: number;
  texto: string;
}

export interface CalculoSalarialResult {
  fecha_corte: string;
  moneda: 'VES' | 'USD';
  jornada_horas_diarias: number;
  salario_basico_mensual: number;
  salario_normal_mensual: number;
  salario_normal_quincenal: number;
  salario_normal_semanal: number;
  salario_normal_diario: number;
  salario_por_hora: number;
  alicuota_bono_vacacional_diaria: number;
  alicuota_utilidades_diaria: number;
  salario_integral_diario: number;
  salario_integral_mensual: number;
  salario_base_prestaciones_diario: number;
  salario_base_vacaciones_diario: number;
  salario_base_utilidades_diario: number;
  salario_base_horas_extras_hora: number;
  beneficios_no_salariales_mensuales: number;
  cestaticket_mensual: number;
  paquete_total_mensual: number;
  version_parametros: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export interface TrimestrePrestaciones {
  indice_trimestre: number;
  etiqueta: string;
  fecha_inicio: string;
  fecha_fin: string;
  dias_garantia: number;
  dias_adicionales: number;
  salario_integral_diario: number;
  monto_garantia: number;
  monto_adicional: number;
  monto_total_trimestre: number;
  acumulado_garantia: number;
  anticipos_acumulados_fecha: number;
  capital_base_intereses: number;
  tasa_interes_anual_pct: number;
  interes_generado: number;
  depositado: boolean;
}

export interface CalculoPrestacionesResult {
  trabajador_id: string;
  fecha_corte: string;
  moneda: 'VES' | 'USD';
  antiguedad: AntiguedadExacta;
  trimestres: TrimestrePrestaciones[];
  total_dias_garantia: number;
  total_dias_adicionales: number;
  garantia_acumulada_total: number;
  calculo_retroactivo_dias: number;
  ultimo_salario_integral_diario: number;
  calculo_retroactivo_total: number;
  metodo_aplicable: 'garantia_trimestral' | 'retroactivo_art_142c' | 'menos_de_tres_meses_art_142f';
  monto_bruto_prestaciones: number;
  diferencia_retroactivo: number;
  intereses_generados_total: number;
  intereses_pagados_total: number;
  intereses_pendientes: number;
  anticipos_total: number;
  limite_anticipo_75_pct: number;
  saldo_neto_prestaciones: number;
  version_parametros: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export interface PeriodoVacacionalDetalle {
  anio_servicio: number;
  fecha_causacion: string;
  dias_vacaciones_legales: number;
  dias_adicionales: number;
  dias_bono_vacacional: number;
  dias_disfrutados: number;
  dias_pendientes: number;
  vencida: boolean;
  bono_pagado: number;
}

export interface CalculoVacacionesResult {
  trabajador_id: string;
  fecha_corte: string;
  moneda: 'VES' | 'USD';
  antiguedad: AntiguedadExacta;
  salario_normal_diario: number;
  periodos: PeriodoVacacionalDetalle[];
  dias_causados_totales: number;
  dias_disfrutados_totales: number;
  dias_disponibles_pendientes: number;
  periodos_vencidos: number;
  dias_vacaciones_fraccionadas: number;
  dias_bono_vacacional_fraccionado: number;
  monto_salario_vacaciones_pendientes: number;
  monto_bono_vacacional_pendiente: number;
  monto_vacaciones_fraccionadas: number;
  monto_bono_vacacional_fraccionado: number;
  total_vacaciones_y_bono: number;
  version_parametros: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export interface CalculoUtilidadesResult {
  trabajador_id: string;
  anio_fiscal: number;
  fecha_corte: string;
  moneda: 'VES' | 'USD';
  meses_trabajados_ejercicio: number;
  dias_anuales_configurados: number;
  dias_proporcionales: number;
  salario_base_diario: number;
  monto_bruto: number;
  anticipos_y_pagos_previos: number;
  retencion_inces_trabajador: number;
  saldo_neto_a_pagar: number;
  version_parametros: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export interface InputLiquidacion {
  fecha_egreso: string;
  motivo_terminacion: MotivoEgreso;
  dias_salarios_pendientes?: number;
  otros_beneficios_contractuales?: number;
  deducciones_autorizadas?: number;
  incluir_indemnizacion_art_92_manual?: boolean;
}

export interface CalculoLiquidacionResult {
  trabajador_id: string;
  fecha_ingreso: string;
  fecha_egreso: string;
  motivo_terminacion: MotivoEgreso;
  etiqueta_motivo: string;
  moneda: 'VES' | 'USD';
  antiguedad: AntiguedadExacta;
  procede_indemnizacion_art_92: boolean;
  razon_indemnizacion: string;
  rubros: {
    salarios_pendientes: number;
    prestaciones_sociales: number;
    diferencia_prestaciones: number;
    intereses_prestaciones: number;
    vacaciones_vencidas: number;
    vacaciones_fraccionadas: number;
    bono_vacacional_pendiente: number;
    utilidades_pendientes: number;
    indemnizaciones: number;
    otros_beneficios: number;
    anticipos_y_deducciones: number;
  };
  total_bruto: number;
  total_deducciones: number;
  total_pagos_anteriores: number;
  total_neto_a_pagar: number;
  version_parametros: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export interface InputNominaPeriodo {
  trabajador_id: string;
  tipo_periodo: 'semanal' | 'quincenal' | 'mensual' | 'extraordinaria';
  fecha_inicio: string;
  fecha_fin: string;
  dias_trabajados: number;
  horas_extras_diurnas?: number;
  horas_extras_nocturnas?: number;
  horas_nocturnas?: number;
  dias_feriados_trabajados?: number;
  dias_descanso_trabajados?: number;
  comisiones_periodo?: number;
  bonificaciones_salariales?: number;
  beneficios_no_salariales?: number;
  incluir_cestaticket?: boolean;
  dias_ausencia_injustificada?: number;
  descuentos_autorizados?: number;
  anticipos_nomina?: number;
  lunes_del_periodo?: number;
}

export interface ReciboNomina {
  id: string;
  trabajador_id: string;
  trabajador_nombre: string;
  trabajador_cedula: string;
  cargo: string;
  departamento: string;
  tipo_periodo: 'semanal' | 'quincenal' | 'mensual' | 'extraordinaria';
  fecha_inicio: string;
  fecha_fin: string;
  moneda: 'VES' | 'USD';
  asignaciones: ConceptoCalculoDetalle[];
  deducciones: ConceptoCalculoDetalle[];
  total_asignaciones_salariales: number;
  total_beneficios_no_salariales: number;
  salario_bruto: number;
  total_deducciones: number;
  salario_neto: number;
  aportes_patronales_estimados: number;
  advertencias: string[];
  generado_en: string;
  generado_por: string;
  version_parametros: number;
}

export interface ObligacionSeguridadSocialItem {
  id: string;
  organismo: string;
  concepto: string;
  base_calculo_desc: string;
  base_monto: number;
  tope_aplicado: string;
  alicuota_patrono_pct: number;
  alicuota_trabajador_pct: number;
  aporte_patrono: number;
  retencion_trabajador: number;
  periodicidad: string;
  vencimiento_referencial: string;
  formula: string;
  fundamento_legal: string;
  exonerado?: boolean;
  nota?: string;
}

export interface CalculoSeguridadSocialResult {
  trabajador_id: string;
  moneda: 'VES' | 'USD';
  lunes_mes: number;
  nivel_riesgo_ivss: 'minimo' | 'medio' | 'maximo';
  obligaciones: ObligacionSeguridadSocialItem[];
  total_aporte_patronal: number;
  total_retencion_trabajador: number;
  carga_parafiscal_total: number;
  version_parametros: number;
  advertencias: string[];
}

export type SeveridadAuditoria = 'critico' | 'alto' | 'medio' | 'bajo';

export interface HallazgoAuditoria {
  id: string;
  severidad: SeveridadAuditoria;
  modulo: string;
  trabajador_id?: string;
  trabajador_nombre?: string;
  titulo: string;
  descripcion: string;
  impacto_economico_estimado?: number;
  moneda?: 'VES' | 'USD';
  fundamento_legal: string;
  recomendacion: string;
}

export interface InformeAuditoriaLaboral {
  fecha_ejecucion: string;
  total_trabajadores_evaluados: number;
  resumen_severidad: Record<SeveridadAuditoria, number>;
  hallazgos: HallazgoAuditoria[];
}

/**
 * Comparador Independiente de Auditoría Legal (Motor Principal vs Motor Independiente)
 */
export interface ComparacionAuditoriaItem {
  id: string;
  categoria: 'prestaciones' | 'vacaciones' | 'utilidades' | 'liquidacion';
  concepto: string;
  resultado_principal: number;
  resultado_independiente: number;
  diferencia: number;
  coincide: boolean;
  moneda: 'VES' | 'USD';
  formula_aplicada: string;
  base_salarial_utilizada: string;
  dias_y_periodos: string;
  anticipos_y_pagos_acreditados: string;
  articulo_legal: string;
  norma_y_version: string;
  fecha_vigencia_parametros: string;
  observaciones_y_alertas: string[];
  origen_diferencia?: string;
}

export interface InformeComparadorLegal {
  trabajador_id: string;
  trabajador_nombre: string;
  fecha_corte: string;
  motivo_egreso_evaluado: MotivoEgreso;
  moneda: 'VES' | 'USD';
  total_conceptos: number;
  total_coincidencias: number;
  total_diferencias: number;
  items: ComparacionAuditoriaItem[];
  alertas_generales: string[];
  ejecutado_en: string;
}

export interface RegistroActividadLocal {
  id: string;
  fecha: string;
  accion: string;
  entidad: string;
  entidad_id?: string;
  detalle: string;
}

export interface RrhhWorkspaceData {
  version_esquema: number;
  empresa: EmpresaConfig;
  trabajadores: Trabajador[];
  nominas: ReciboNomina[];
  parametros_legales: ParametroLegalItem[];
  feriados: FeriadoCalendario[];
  bitacora: RegistroActividadLocal[];
  actualizado_en: string;
}
