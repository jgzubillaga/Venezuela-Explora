/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Motor Principal de Cálculos Laborales de Venezuela — RRHH (Isomórfico: PWA Navegador + Pruebas).
 * Reglas deterministas, trazables, reproducibles, con fórmula explícita y fundamento jurídico.
 * Cumple LOTTT (G.O. Ext. 6.076), LOPCYMAT, LSS (IVSS), RPE, FAOV, INCES y Ley de Pensiones (Decreto 4.952).
 *
 * Correcciones integradas de auditoría:
 * - Promedios reales de 3 meses (Art. 121 LOTTT) y 6 meses (Art. 122 LOTTT) para salarios variables/mixtos.
 * - Intereses de prestaciones (Art. 143 LOTTT) calculados sobre capital neto descontando anticipos hasta cada trimestre.
 * - Validación estricta de fechas invertidas o incompletas sin producir NaN ni saldos negativos.
 * - Resumen de asistencias por período para precarga automática en nómina.
 * - Versionado de parámetros legales reflejado en cada resultado.
 */

import {
  AntiguedadExacta,
  CalculoLiquidacionResult,
  CalculoPrestacionesResult,
  CalculoSalarialResult,
  CalculoSeguridadSocialResult,
  CalculoUtilidadesResult,
  CalculoVacacionesResult,
  ConceptoCalculoDetalle,
  EmpresaConfig,
  HallazgoAuditoria,
  InformeAuditoriaLaboral,
  InputLiquidacion,
  InputNominaPeriodo,
  MotivoEgreso,
  ObligacionSeguridadSocialItem,
  ParametroLegalItem,
  PeriodoVacacionalDetalle,
  ReciboNomina,
  SeveridadAuditoria,
  TipoJornada,
  Trabajador,
  TrimestrePrestaciones,
} from './types';
import { resolverParametrosEnFecha } from './legalFramework';

export function redondear(valor: number, decimales: 2 | 4 = 2): number {
  if (!Number.isFinite(valor)) return 0;
  const factor = Math.pow(10, decimales);
  return Math.round((valor + Number.EPSILON) * factor) / factor;
}

export function esFechaISOValida(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseFechaISO(iso: string): Date {
  const clean = (iso || '').split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function formatearFechaISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sumarMesesUTC(date: Date, meses: number): Date {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + meses;
  const d = date.getUTCDate();
  const target = new Date(Date.UTC(y, m, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target;
}

export function horasPorJornada(jornada: TipoJornada): number {
  switch (jornada) {
    case 'nocturna':
      return 7; // Art. 173 LOTTT (máx. 7h diarias / 35h semanales)
    case 'mixta':
      return 7.5; // Art. 173 LOTTT (máx. 7.5h diarias / 37.5h semanales)
    case 'diurna':
    default:
      return 8; // Art. 173 LOTTT (máx. 8h diarias / 40h semanales)
  }
}

export const ETIQUETA_MOTIVO_EGRESO: Record<MotivoEgreso, string> = {
  renuncia_voluntaria: 'Renuncia voluntaria (Retiro voluntario · Art. 78 LOTTT)',
  retiro_justificado: 'Retiro justificado (Causas imputables al patrono · Art. 80 LOTTT)',
  despido_justificado: 'Despido justificado (Causa legal comprobada · Art. 79 LOTTT)',
  despido_injustificado: 'Despido injustificado (Sin causa justificada · Arts. 77 y 92 LOTTT)',
  mutuo_acuerdo: 'Terminación por mutuo acuerdo (Art. 76 LOTTT)',
  fin_contrato_determinado: 'Vencimiento de contrato a tiempo determinado (Art. 62 LOTTT)',
  fin_obra: 'Culminación de obra determinada (Art. 63 LOTTT)',
  otra_causa_legal: 'Otra causa ajena a la voluntad de las partes (Art. 76 LOTTT)',
};

export interface ResumenAsistenciaPeriodo {
  registros_encontrados: number;
  horas_ordinarias: number;
  horas_extras_diurnas: number;
  horas_extras_nocturnas: number;
  horas_nocturnas: number;
  dias_feriados_trabajados: number;
  dias_descanso_trabajados: number;
  dias_ausencia_injustificada: number;
}

/**
 * Agrega registros de asistencia dentro de un rango de fechas para precargar automáticamente Nómina.
 */
export function resumirAsistenciaPeriodo(
  trabajador: Trabajador,
  fechaInicioISO: string,
  fechaFinISO: string
): ResumenAsistenciaPeriodo {
  const registros = (trabajador.asistencias || []).filter(
    (a) => a.fecha >= fechaInicioISO && a.fecha <= fechaFinISO
  );
  return registros.reduce<ResumenAsistenciaPeriodo>(
    (acc, r) => ({
      registros_encontrados: acc.registros_encontrados + 1,
      horas_ordinarias: redondear(acc.horas_ordinarias + Math.max(0, r.horas_ordinarias || 0), 2),
      horas_extras_diurnas: redondear(acc.horas_extras_diurnas + Math.max(0, r.horas_extras_diurnas || 0), 2),
      horas_extras_nocturnas: redondear(acc.horas_extras_nocturnas + Math.max(0, r.horas_extras_nocturnas || 0), 2),
      horas_nocturnas: redondear(acc.horas_nocturnas + Math.max(0, r.horas_nocturnas || 0), 2),
      dias_feriados_trabajados: acc.dias_feriados_trabajados + (r.es_feriado && !r.ausencia_injustificada ? 1 : 0),
      dias_descanso_trabajados: acc.dias_descanso_trabajados + (r.es_dia_descanso && !r.ausencia_injustificada ? 1 : 0),
      dias_ausencia_injustificada: acc.dias_ausencia_injustificada + (r.ausencia_injustificada ? 1 : 0),
    }),
    {
      registros_encontrados: 0,
      horas_ordinarias: 0,
      horas_extras_diurnas: 0,
      horas_extras_nocturnas: 0,
      horas_nocturnas: 0,
      dias_feriados_trabajados: 0,
      dias_descanso_trabajados: 0,
      dias_ausencia_injustificada: 0,
    }
  );
}

/**
 * 1. CÁLCULO EXACTO DE ANTIGÜEDAD (años, meses, días y regla de fracción > 6 meses Art. 142c LOTTT)
 */
export function calcularAntiguedad(fechaIngresoISO: string, fechaCorteISO: string): AntiguedadExacta {
  if (!esFechaISOValida(fechaIngresoISO) || !esFechaISOValida(fechaCorteISO)) {
    return {
      anios: 0,
      meses: 0,
      dias: 0,
      dias_totales: 0,
      meses_completos_ultimo_anio: 0,
      fraccion_mayor_seis_meses: false,
      anios_para_retroactivo: 0,
      texto: '0 año(s), 0 mes(es), 0 día(s)',
    };
  }

  const inicio = parseFechaISO(fechaIngresoISO);
  const fin = parseFechaISO(fechaCorteISO);

  if (fin < inicio) {
    return {
      anios: 0,
      meses: 0,
      dias: 0,
      dias_totales: 0,
      meses_completos_ultimo_anio: 0,
      fraccion_mayor_seis_meses: false,
      anios_para_retroactivo: 0,
      texto: '0 año(s), 0 mes(es), 0 día(s)',
    };
  }

  let anios = fin.getUTCFullYear() - inicio.getUTCFullYear();
  let meses = fin.getUTCMonth() - inicio.getUTCMonth();
  let dias = fin.getUTCDate() - inicio.getUTCDate();

  if (dias < 0) {
    meses -= 1;
    const diasMesAnterior = new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth(), 0)).getUTCDate();
    dias += diasMesAnterior;
  }

  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }

  const diasTotales = Math.floor((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  // Art. 142 literal c LOTTT: fracción superior a seis (6) meses se computa como un año completo
  const fraccionMayorSeisMeses = meses > 6 || (meses === 6 && dias > 0);
  const aniosParaRetroactivo = anios + (fraccionMayorSeisMeses ? 1 : 0);

  return {
    anios,
    meses,
    dias,
    dias_totales: diasTotales,
    meses_completos_ultimo_anio: meses,
    fraccion_mayor_seis_meses: fraccionMayorSeisMeses,
    anios_para_retroactivo: aniosParaRetroactivo,
    texto: `${anios} año(s), ${meses} mes(es), ${dias} día(s)`,
  };
}

/**
 * Resuelve la estructura salarial vigente del trabajador en una fecha histórica específica.
 */
export function obtenerEstructuraSalarialEnFecha(
  trabajador: Trabajador,
  fechaISO: string
): {
  salario_basico_mensual: number;
  bonificaciones_salariales_mensuales: number;
  comisiones_promedio_mensual: number;
  otros_conceptos_salariales_mensuales: number;
  beneficios_no_salariales_mensuales: number;
  cestaticket_mensual: number;
  moneda: 'VES' | 'USD';
} {
  if (trabajador.historial_salarial && trabajador.historial_salarial.length > 0) {
    const ordenadosDesc = [...trabajador.historial_salarial].sort((a, b) =>
      b.fecha_vigencia.localeCompare(a.fecha_vigencia)
    );
    const match = ordenadosDesc.find((h) => h.fecha_vigencia <= fechaISO);
    const fuente = match || ordenadosDesc[ordenadosDesc.length - 1];
    return {
      salario_basico_mensual: Math.max(0, Number(fuente.salario_basico_mensual) || 0),
      bonificaciones_salariales_mensuales: Math.max(0, Number(fuente.bonificaciones_salariales_mensuales) || 0),
      comisiones_promedio_mensual: Math.max(0, Number(fuente.comisiones_promedio_mensual) || 0),
      otros_conceptos_salariales_mensuales: Math.max(0, Number(trabajador.otros_conceptos_salariales_mensuales) || 0),
      beneficios_no_salariales_mensuales: Math.max(0, Number(fuente.beneficios_no_salariales_mensuales) || 0),
      cestaticket_mensual: Math.max(0, Number(fuente.cestaticket_mensual) || 0),
      moneda: fuente.moneda || trabajador.moneda_pago,
    };
  }

  return {
    salario_basico_mensual: Math.max(0, Number(trabajador.salario_basico_mensual) || 0),
    bonificaciones_salariales_mensuales: Math.max(0, Number(trabajador.bonificaciones_salariales_mensuales) || 0),
    comisiones_promedio_mensual: Math.max(0, Number(trabajador.comisiones_promedio_mensual) || 0),
    otros_conceptos_salariales_mensuales: Math.max(0, Number(trabajador.otros_conceptos_salariales_mensuales) || 0),
    beneficios_no_salariales_mensuales: Math.max(0, Number(trabajador.beneficios_no_salariales_mensuales) || 0),
    cestaticket_mensual: Math.max(0, Number(trabajador.cestaticket_mensual) || 0),
    moneda: trabajador.moneda_pago,
  };
}

/**
 * Calcula el salario normal mensual promedio en una ventana de N meses anteriores a la fecha de corte.
 * Aplicable para salarios variables o mixtos: 3 meses en Vacaciones (Art. 121 LOTTT) y 6 meses en Prestaciones (Art. 122 LOTTT).
 */
export function calcularPromedioNormalMensualVentana(
  trabajador: Trabajador,
  fechaCorteISO: string,
  mesesVentana: number,
  dec: 2 | 4 = 2
): { promedioMensual: number; mesesEvaluados: number; usoPromedioVariable: boolean } {
  const corte = parseFechaISO(fechaCorteISO);
  const ingreso = parseFechaISO(trabajador.fecha_ingreso);
  if (corte < ingreso || mesesVentana <= 0) {
    const est = obtenerEstructuraSalarialEnFecha(trabajador, fechaCorteISO);
    return {
      promedioMensual: redondear(
        est.salario_basico_mensual +
          est.bonificaciones_salariales_mensuales +
          est.comisiones_promedio_mensual +
          est.otros_conceptos_salariales_mensuales,
        dec
      ),
      mesesEvaluados: 1,
      usoPromedioVariable: false,
    };
  }

  let suma = 0;
  let conteo = 0;
  const valoresDistintos = new Set<number>();

  for (let i = 0; i < mesesVentana; i++) {
    const fechaMuestra = sumarMesesUTC(corte, -i);
    if (fechaMuestra < ingreso && i > 0) break;
    const fechaMuestraISO = formatearFechaISO(fechaMuestra < ingreso ? ingreso : fechaMuestra);
    const est = obtenerEstructuraSalarialEnFecha(trabajador, fechaMuestraISO);
    const normalMes = redondear(
      est.salario_basico_mensual +
        est.bonificaciones_salariales_mensuales +
        est.comisiones_promedio_mensual +
        est.otros_conceptos_salariales_mensuales,
      dec
    );
    suma += normalMes;
    conteo += 1;
    valoresDistintos.add(normalMes);
  }

  const promedioMensual = conteo > 0 ? redondear(suma / conteo, dec) : 0;
  return {
    promedioMensual,
    mesesEvaluados: conteo,
    usoPromedioVariable: trabajador.tipo_salario !== 'fijo' && valoresDistintos.size > 1,
  };
}

function convertirDesdeVES(montoVES: number, monedaDestino: 'VES' | 'USD', tasaCambio: number): number {
  if (monedaDestino === 'VES') return montoVES;
  return tasaCambio > 0 ? montoVES / tasaCambio : montoVES;
}

function convertirDesdeUSD(montoUSD: number, monedaDestino: 'VES' | 'USD', tasaCambio: number): number {
  if (monedaDestino === 'USD') return montoUSD;
  return tasaCambio > 0 ? montoUSD * tasaCambio : montoUSD;
}

/**
 * 2. MOTOR DE CÁLCULO DE SALARIOS (Básico, Normal, Promedio 3m/6m, Integral y Bases diferenciadas)
 */
export function calcularSalarios(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  fechaCorteISO: string = formatearFechaISO(new Date())
): CalculoSalarialResult {
  const dec = empresaConfig.decimales_redondeo || 2;
  const { valores: params, versionMax } = resolverParametrosEnFecha(historialParametros, fechaCorteISO);
  const estructura = obtenerEstructuraSalarialEnFecha(trabajador, fechaCorteISO);
  const antiguedad = calcularAntiguedad(trabajador.fecha_ingreso, fechaCorteISO);
  const horasJornada = horasPorJornada(trabajador.jornada);
  const advertencias: string[] = [];

  if (!esFechaISOValida(trabajador.fecha_ingreso) || !esFechaISOValida(fechaCorteISO)) {
    advertencias.push('Verifique la fecha de ingreso y la fecha de corte (formato esperado AAAA-MM-DD).');
  } else if (parseFechaISO(fechaCorteISO) < parseFechaISO(trabajador.fecha_ingreso)) {
    advertencias.push(
      `La fecha de corte (${fechaCorteISO}) es anterior a la fecha de ingreso (${trabajador.fecha_ingreso}); antigüedad computada en 0.`
    );
  }

  // Salario Normal (Art. 104 LOTTT): excluye beneficios no salariales y cestaticket (Art. 105 LOTTT)
  const salarioNormalMensual = redondear(
    estructura.salario_basico_mensual +
      estructura.bonificaciones_salariales_mensuales +
      estructura.comisiones_promedio_mensual +
      estructura.otros_conceptos_salariales_mensuales,
    dec
  );

  const salarioNormalDiario = redondear(salarioNormalMensual / 30, dec);
  const salarioNormalQuincenal = redondear(salarioNormalMensual / 2, dec);
  const salarioNormalSemanal = redondear((salarioNormalMensual * 12) / 52, dec);
  const salarioPorHora = redondear(salarioNormalDiario / horasJornada, dec);

  // Días de bono vacacional aplicables al año de servicio en curso (Art. 192 LOTTT)
  const diasBonoVacacionalAnioActual = Math.min(
    params.dias_bono_vacacional_max,
    params.dias_bono_vacacional_base + antiguedad.anios
  );

  // Días de utilidades vigentes en la empresa (respetando piso legal de 30 días Art. 131-132 LOTTT)
  const diasUtilidadesAplicables = Math.max(params.dias_utilidades_min, empresaConfig.dias_utilidades_empresa);

  // Alícuotas sobre salario normal vigente (Art. 104 y 122 LOTTT)
  const alicuotaBonoVacacionalDiaria = redondear(
    (salarioNormalDiario * diasBonoVacacionalAnioActual) / 360,
    dec
  );
  const alicuotaUtilidadesDiaria = redondear(
    (salarioNormalDiario * diasUtilidadesAplicables) / 360,
    dec
  );

  const salarioIntegralDiario = redondear(
    salarioNormalDiario + alicuotaBonoVacacionalDiaria + alicuotaUtilidadesDiaria,
    dec
  );
  const salarioIntegralMensual = redondear(salarioIntegralDiario * 30, dec);

  // Bases legales diferenciadas para salarios variables o mixtos (Arts. 121 y 122 LOTTT)
  let salarioBaseVacacionesDiario = salarioNormalDiario;
  let salarioBasePrestacionesDiario = salarioIntegralDiario;

  if (trabajador.tipo_salario === 'variable' || trabajador.tipo_salario === 'mixto') {
    const prom3m = calcularPromedioNormalMensualVentana(trabajador, fechaCorteISO, 3, dec);
    const prom6m = calcularPromedioNormalMensualVentana(trabajador, fechaCorteISO, 6, dec);

    if (prom3m.usoPromedioVariable) {
      salarioBaseVacacionesDiario = redondear(prom3m.promedioMensual / 30, dec);
      advertencias.push(
        `Art. 121 LOTTT (salario ${trabajador.tipo_salario}): se aplicó el promedio normal de los últimos ${prom3m.mesesEvaluados} meses (${prom3m.promedioMensual} ${estructura.moneda}/mes → ${salarioBaseVacacionesDiario}/día) como base de vacaciones.`
      );
    } else {
      advertencias.push(
        `Salario ${trabajador.tipo_salario}: para vacaciones aplica el promedio normal de los últimos 3 meses (Art. 121 LOTTT); registre los cambios mensuales en el historial salarial si hubo variaciones.`
      );
    }

    if (prom6m.usoPromedioVariable) {
      const normal6mDiario = redondear(prom6m.promedioMensual / 30, dec);
      const aliBv6m = redondear((normal6mDiario * diasBonoVacacionalAnioActual) / 360, dec);
      const aliUtil6m = redondear((normal6mDiario * diasUtilidadesAplicables) / 360, dec);
      salarioBasePrestacionesDiario = redondear(normal6mDiario + aliBv6m + aliUtil6m, dec);
      advertencias.push(
        `Art. 122 LOTTT (salario ${trabajador.tipo_salario}): se aplicó el promedio integral de los últimos ${prom6m.mesesEvaluados} meses (${salarioBasePrestacionesDiario} ${estructura.moneda}/día) como base de prestaciones.`
      );
    }
  }

  // Paquete total percibido (incluye no salariales solo informativo + base Ley de Pensiones)
  const paqueteTotalMensual = redondear(
    salarioNormalMensual + estructura.beneficios_no_salariales_mensuales + estructura.cestaticket_mensual,
    dec
  );

  // Verificación contra salario mínimo oficial
  const tasa = empresaConfig.tasa_cambio_aplicable || params.tasa_bcv_referencial;
  const salarioMinimoEnMoneda = convertirDesdeVES(params.salario_minimo_mensual, estructura.moneda, tasa);
  if (salarioNormalMensual < salarioMinimoEnMoneda) {
    advertencias.push(
      `El salario normal mensual (${salarioNormalMensual} ${estructura.moneda}) es inferior al salario mínimo oficial vigente (${redondear(salarioMinimoEnMoneda, 2)} ${estructura.moneda}).`
    );
  }
  if (estructura.beneficios_no_salariales_mensuales > 0 || estructura.cestaticket_mensual > 0) {
    advertencias.push(
      'El Cestaticket Socialista y beneficios no remunerativos fueron excluidos del salario normal e integral (Art. 105 LOTTT), pero forman parte de la base de Contribución Especial de Pensiones (Decreto 4.952).'
    );
  }

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: 'Salario básico mensual',
      monto: redondear(estructura.salario_basico_mensual, dec),
      formula: 'Monto fijo pactado en contrato individual',
      fundamento_legal: 'Art. 104 LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Salario normal mensual',
      monto: salarioNormalMensual,
      formula: `${estructura.salario_basico_mensual} + ${estructura.bonificaciones_salariales_mensuales} (bonos sal.) + ${estructura.comisiones_promedio_mensual} (comisiones) + ${estructura.otros_conceptos_salariales_mensuales} (otros sal.)`,
      fundamento_legal: 'Art. 104 LOTTT (remuneración regular y permanente)',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Salario normal diario',
      monto: salarioNormalDiario,
      formula: `${salarioNormalMensual} / 30 días`,
      fundamento_legal: 'Art. 113 LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Salario por hora ordinaria',
      monto: salarioPorHora,
      formula: `${salarioNormalDiario} / ${horasJornada} h (jornada ${trabajador.jornada})`,
      fundamento_legal: 'Arts. 113 y 173 LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Alícuota diaria de bono vacacional',
      monto: alicuotaBonoVacacionalDiaria,
      formula: `(${salarioNormalDiario} × ${diasBonoVacacionalAnioActual} días) / 360`,
      fundamento_legal: 'Arts. 104, 122 y 192 LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Alícuota diaria de utilidades',
      monto: alicuotaUtilidadesDiaria,
      formula: `(${salarioNormalDiario} × ${diasUtilidadesAplicables} días) / 360`,
      fundamento_legal: 'Arts. 104, 122 y 131 LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Salario integral diario (base prestaciones y FAOV)',
      monto: salarioBasePrestacionesDiario,
      formula:
        salarioBasePrestacionesDiario !== salarioIntegralDiario
          ? `Promedio 6 meses Art. 122 LOTTT → ${salarioBasePrestacionesDiario}/día`
          : `${salarioNormalDiario} + ${alicuotaBonoVacacionalDiaria} + ${alicuotaUtilidadesDiaria}`,
      fundamento_legal: 'Arts. 104 y 122 LOTTT · Art. 30 Ley FAOV',
      naturaleza: 'informativo',
    },
  ];

  return {
    fecha_corte: fechaCorteISO,
    moneda: estructura.moneda,
    jornada_horas_diarias: horasJornada,
    salario_basico_mensual: redondear(estructura.salario_basico_mensual, dec),
    salario_normal_mensual: salarioNormalMensual,
    salario_normal_quincenal: salarioNormalQuincenal,
    salario_normal_semanal: salarioNormalSemanal,
    salario_normal_diario: salarioNormalDiario,
    salario_por_hora: salarioPorHora,
    alicuota_bono_vacacional_diaria: alicuotaBonoVacacionalDiaria,
    alicuota_utilidades_diaria: alicuotaUtilidadesDiaria,
    salario_integral_diario: salarioIntegralDiario,
    salario_integral_mensual: salarioIntegralMensual,
    salario_base_prestaciones_diario: salarioBasePrestacionesDiario,
    salario_base_vacaciones_diario: salarioBaseVacacionesDiario,
    salario_base_utilidades_diario: salarioNormalDiario,
    salario_base_horas_extras_hora: salarioPorHora,
    beneficios_no_salariales_mensuales: redondear(estructura.beneficios_no_salariales_mensuales, dec),
    cestaticket_mensual: redondear(estructura.cestaticket_mensual, dec),
    paquete_total_mensual: paqueteTotalMensual,
    version_parametros: versionMax,
    desglose,
    advertencias,
  };
}

/**
 * 3. MÓDULO DE PRESTACIONES SOCIALES (Arts. 141, 142, 143 y 144 LOTTT)
 */
export function calcularPrestacionesSociales(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  fechaCorteISO: string = formatearFechaISO(new Date())
): CalculoPrestacionesResult {
  const dec = empresaConfig.decimales_redondeo || 2;
  const antiguedad = calcularAntiguedad(trabajador.fecha_ingreso, fechaCorteISO);
  const salarioFinal = calcularSalarios(trabajador, historialParametros, empresaConfig, fechaCorteISO);
  const advertencias: string[] = [...salarioFinal.advertencias];

  const anticiposHastaCorte = (trabajador.anticipos_prestaciones || []).filter(
    (a) => !esFechaISOValida(a.fecha) || a.fecha <= fechaCorteISO
  );
  const anticiposTotal = redondear(
    anticiposHastaCorte.reduce((acc, a) => acc + Math.max(0, a.monto || 0), 0),
    dec
  );
  const interesesPagadosTotal = redondear(
    (trabajador.pagos_intereses || [])
      .filter((p) => !esFechaISOValida(p.fecha) || p.fecha <= fechaCorteISO)
      .reduce((acc, p) => acc + Math.max(0, p.monto || 0), 0),
    dec
  );

  // Validación fecha corte anterior al ingreso
  if (antiguedad.dias_totales <= 0) {
    return {
      trabajador_id: trabajador.id,
      fecha_corte: fechaCorteISO,
      moneda: salarioFinal.moneda,
      antiguedad,
      trimestres: [],
      total_dias_garantia: 0,
      total_dias_adicionales: 0,
      garantia_acumulada_total: 0,
      calculo_retroactivo_dias: 0,
      ultimo_salario_integral_diario: salarioFinal.salario_base_prestaciones_diario,
      calculo_retroactivo_total: 0,
      metodo_aplicable: 'garantia_trimestral',
      monto_bruto_prestaciones: 0,
      diferencia_retroactivo: 0,
      intereses_generados_total: 0,
      intereses_pagados_total: interesesPagadosTotal,
      intereses_pendientes: 0,
      anticipos_total: anticiposTotal,
      limite_anticipo_75_pct: 0,
      saldo_neto_prestaciones: 0,
      version_parametros: salarioFinal.version_parametros,
      desglose: [],
      advertencias,
    };
  }

  const inicio = parseFechaISO(trabajador.fecha_ingreso);
  const fin = parseFechaISO(fechaCorteISO);

  // Caso especial Art. 142 literal f: relación menor a 3 meses -> 5 días por mes o fracción
  const totalMesesExactos = antiguedad.anios * 12 + antiguedad.meses;
  if (totalMesesExactos < 3 && antiguedad.dias_totales > 0) {
    const mesesOFraccion = Math.max(1, Math.ceil(antiguedad.dias_totales / 30));
    const diasCorrespondientes = mesesOFraccion * 5;
    const montoBruto = redondear(diasCorrespondientes * salarioFinal.salario_base_prestaciones_diario, dec);
    const saldoNeto = redondear(Math.max(0, montoBruto - anticiposTotal), dec);

    return {
      trabajador_id: trabajador.id,
      fecha_corte: fechaCorteISO,
      moneda: salarioFinal.moneda,
      antiguedad,
      trimestres: [],
      total_dias_garantia: diasCorrespondientes,
      total_dias_adicionales: 0,
      garantia_acumulada_total: montoBruto,
      calculo_retroactivo_dias: 0,
      ultimo_salario_integral_diario: salarioFinal.salario_base_prestaciones_diario,
      calculo_retroactivo_total: 0,
      metodo_aplicable: 'menos_de_tres_meses_art_142f',
      monto_bruto_prestaciones: montoBruto,
      diferencia_retroactivo: 0,
      intereses_generados_total: 0,
      intereses_pagados_total: 0,
      intereses_pendientes: 0,
      anticipos_total: anticiposTotal,
      limite_anticipo_75_pct: redondear(montoBruto * 0.75, dec),
      saldo_neto_prestaciones: saldoNeto,
      version_parametros: salarioFinal.version_parametros,
      desglose: [
        {
          concepto: 'Prestaciones por relación menor a 3 meses',
          monto: montoBruto,
          cantidad: `${diasCorrespondientes} días (${mesesOFraccion} mes/fracción × 5 días)`,
          base_aplicada: `${salarioFinal.salario_base_prestaciones_diario} ${salarioFinal.moneda}/día`,
          formula: `${mesesOFraccion} × 5 días × ${salarioFinal.salario_base_prestaciones_diario}`,
          fundamento_legal: 'Art. 142 literal f LOTTT',
          naturaleza: 'asignacion',
        },
      ],
      advertencias: [
        ...advertencias,
        'Antigüedad inferior a 3 meses: se aplicó el literal f del Art. 142 LOTTT (5 días de salario por mes trabajado o fracción).',
      ],
    };
  }

  // Construcción de trimestres históricos (Art. 142 literales a y b + intereses Art. 143 sobre capital neto de anticipos)
  const trimestres: TrimestrePrestaciones[] = [];
  let acumuladoGarantia = 0;
  let interesesCapitalizados = 0;
  let interesesGeneradosTotal = 0;
  let totalDiasGarantia = 0;
  let totalDiasAdicionales = 0;

  const depositosSet = new Set((trabajador.depositos_prestaciones || []).map((d) => d.trimestre));
  let idxTrimestre = 1;
  let cursorInicio = new Date(inicio.getTime());

  while (cursorInicio <= fin) {
    const cursorFinTeorico = sumarMesesUTC(cursorInicio, 3);
    cursorFinTeorico.setUTCDate(cursorFinTeorico.getUTCDate() - 1);
    const fechaFinTrimestre = cursorFinTeorico <= fin ? cursorFinTeorico : fin;
    const fechaInicioStr = formatearFechaISO(cursorInicio);
    const fechaFinStr = formatearFechaISO(fechaFinTrimestre);

    const salarioTrimestre = calcularSalarios(trabajador, historialParametros, empresaConfig, fechaFinStr);
    const { valores: paramsTrimestre } = resolverParametrosEnFecha(historialParametros, fechaFinStr);

    const diasGarantia = 15; // Art. 142 literal a
    // Art. 142 literal b: después del primer año, 2 días adicionales por año acumulativos hasta 30 días
    let diasAdicionales = 0;
    if (idxTrimestre >= 8 && idxTrimestre % 4 === 0 && cursorFinTeorico <= fin) {
      const aniosCumplidos = idxTrimestre / 4;
      diasAdicionales = Math.min(30, (aniosCumplidos - 1) * 2);
    }

    const baseDiariaTrim = salarioTrimestre.salario_base_prestaciones_diario;
    const montoGarantia = redondear(diasGarantia * baseDiariaTrim, dec);
    const montoAdicional = redondear(diasAdicionales * baseDiariaTrim, dec);
    const montoTotalTrimestre = redondear(montoGarantia + montoAdicional, dec);

    acumuladoGarantia = redondear(acumuladoGarantia + montoTotalTrimestre, dec);
    totalDiasGarantia += diasGarantia;
    totalDiasAdicionales += diasAdicionales;

    // Anticipos efectivos otorgados hasta el cierre de este trimestre reducen el capital que devenga intereses (Art. 143 y 144 LOTTT)
    const anticiposFecha = redondear(
      anticiposHastaCorte
        .filter((a) => esFechaISOValida(a.fecha) && a.fecha <= fechaFinStr)
        .reduce((acc, a) => acc + Math.max(0, a.monto || 0), 0),
      dec
    );

    const capitalBaseIntereses = redondear(
      Math.max(0, acumuladoGarantia + interesesCapitalizados - anticiposFecha),
      dec
    );
    const tasaAnual = paramsTrimestre.tasa_interes_prestaciones_anual;
    const interesTrimestre = redondear(capitalBaseIntereses * (tasaAnual / 100) * (3 / 12), dec);
    interesesGeneradosTotal = redondear(interesesGeneradosTotal + interesTrimestre, dec);

    if (trabajador.capitalizar_intereses_prestaciones) {
      interesesCapitalizados = redondear(interesesCapitalizados + interesTrimestre, dec);
    }

    const etiquetaTrim = `${fechaFinTrimestre.getUTCFullYear()}-T${Math.floor(fechaFinTrimestre.getUTCMonth() / 3) + 1}`;
    trimestres.push({
      indice_trimestre: idxTrimestre,
      etiqueta: etiquetaTrim,
      fecha_inicio: fechaInicioStr,
      fecha_fin: fechaFinStr,
      dias_garantia: diasGarantia,
      dias_adicionales: diasAdicionales,
      salario_integral_diario: baseDiariaTrim,
      monto_garantia: montoGarantia,
      monto_adicional: montoAdicional,
      monto_total_trimestre: montoTotalTrimestre,
      acumulado_garantia: acumuladoGarantia,
      anticipos_acumulados_fecha: anticiposFecha,
      capital_base_intereses: capitalBaseIntereses,
      tasa_interes_anual_pct: tasaAnual,
      interes_generado: interesTrimestre,
      depositado: depositosSet.has(etiquetaTrim),
    });

    idxTrimestre += 1;
    cursorInicio = sumarMesesUTC(inicio, (idxTrimestre - 1) * 3);
  }

  // Cálculo retroactivo Art. 142 literal c: 30 días por año o fracción superior a 6 meses al último salario integral
  const diasRetroactivo = antiguedad.anios_para_retroactivo * 30;
  const montoRetroactivo = redondear(diasRetroactivo * salarioFinal.salario_base_prestaciones_diario, dec);

  // Comparación de favorabilidad Art. 142 literal d: el MAYOR entre garantía acumulada y retroactivo
  const ganaRetroactivo = montoRetroactivo > acumuladoGarantia;
  const metodoAplicable = ganaRetroactivo ? 'retroactivo_art_142c' : 'garantia_trimestral';
  const montoBrutoPrestaciones = ganaRetroactivo ? montoRetroactivo : acumuladoGarantia;
  const diferenciaRetroactivo = ganaRetroactivo ? redondear(montoRetroactivo - acumuladoGarantia, dec) : 0;

  const interesesPendientes = redondear(Math.max(0, interesesGeneradosTotal - interesesPagadosTotal), dec);

  const limiteAnticipo75 = redondear(acumuladoGarantia * 0.75, dec);
  if (anticiposTotal > limiteAnticipo75 && acumuladoGarantia > 0) {
    advertencias.push(
      `Los anticipos registrados (${anticiposTotal} ${salarioFinal.moneda}) superan el límite legal del 75% de la garantía acumulada (${limiteAnticipo75} ${salarioFinal.moneda}) previsto en el Art. 144 LOTTT.`
    );
  }

  const saldoNetoPrestaciones = redondear(
    Math.max(0, montoBrutoPrestaciones + interesesPendientes - anticiposTotal),
    dec
  );

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: 'Garantía trimestral acumulada (15 días/trimestre + días adicionales)',
      monto: acumuladoGarantia,
      cantidad: `${totalDiasGarantia} días garantía + ${totalDiasAdicionales} días adicionales (${trimestres.length} trimestres)`,
      base_aplicada: 'Salario integral histórico de cada trimestre',
      formula: 'Σ (15 días × sal. integral trimestral) + Σ (días adicionales Art. 142b)',
      fundamento_legal: 'Art. 142 literales a y b LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: 'Cálculo retroactivo al último salario integral',
      monto: montoRetroactivo,
      cantidad: `${diasRetroactivo} días (${antiguedad.anios_para_retroactivo} año(s) computables × 30 días)`,
      base_aplicada: `${salarioFinal.salario_base_prestaciones_diario} ${salarioFinal.moneda}/día`,
      formula: `${antiguedad.anios_para_retroactivo} × 30 días × ${salarioFinal.salario_base_prestaciones_diario}`,
      fundamento_legal: 'Art. 142 literal c LOTTT',
      naturaleza: 'informativo',
    },
    {
      concepto: ganaRetroactivo
        ? 'Prestaciones aplicables por favorabilidad (Retroactivo Art. 142c)'
        : 'Prestaciones aplicables por favorabilidad (Garantía Art. 142a-b)',
      monto: montoBrutoPrestaciones,
      formula: `MAX(Garantía ${acumuladoGarantia}, Retroactivo ${montoRetroactivo})`,
      fundamento_legal: 'Art. 142 literal d LOTTT (sin duplicación de conceptos)',
      naturaleza: 'asignacion',
    },
    {
      concepto: 'Intereses sobre prestaciones sociales pendientes',
      monto: interesesPendientes,
      formula: `Intereses generados sobre capital neto de anticipos (${interesesGeneradosTotal}) − Pagados (${interesesPagadosTotal})`,
      fundamento_legal: 'Art. 143 LOTTT (tasa BCV vigente)',
      naturaleza: 'asignacion',
    },
    {
      concepto: 'Anticipos de prestaciones sociales otorgados',
      monto: anticiposTotal,
      formula: `Suma de ${anticiposHastaCorte.length} anticipo(s) registrado(s) hasta ${fechaCorteISO}`,
      fundamento_legal: 'Art. 144 LOTTT',
      naturaleza: 'deduccion',
    },
  ];

  return {
    trabajador_id: trabajador.id,
    fecha_corte: fechaCorteISO,
    moneda: salarioFinal.moneda,
    antiguedad,
    trimestres,
    total_dias_garantia: totalDiasGarantia,
    total_dias_adicionales: totalDiasAdicionales,
    garantia_acumulada_total: acumuladoGarantia,
    calculo_retroactivo_dias: diasRetroactivo,
    ultimo_salario_integral_diario: salarioFinal.salario_base_prestaciones_diario,
    calculo_retroactivo_total: montoRetroactivo,
    metodo_aplicable: metodoAplicable,
    monto_bruto_prestaciones: montoBrutoPrestaciones,
    diferencia_retroactivo: diferenciaRetroactivo,
    intereses_generados_total: interesesGeneradosTotal,
    intereses_pagados_total: interesesPagadosTotal,
    intereses_pendientes: interesesPendientes,
    anticipos_total: anticiposTotal,
    limite_anticipo_75_pct: limiteAnticipo75,
    saldo_neto_prestaciones: saldoNetoPrestaciones,
    version_parametros: salarioFinal.version_parametros,
    desglose,
    advertencias,
  };
}

/**
 * 4. MÓDULO DE VACACIONES Y BONO VACACIONAL (Arts. 190 al 203 LOTTT)
 */
export function calcularVacaciones(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  fechaCorteISO: string = formatearFechaISO(new Date())
): CalculoVacacionesResult {
  const dec = empresaConfig.decimales_redondeo || 2;
  const antiguedad = calcularAntiguedad(trabajador.fecha_ingreso, fechaCorteISO);
  const salarios = calcularSalarios(trabajador, historialParametros, empresaConfig, fechaCorteISO);
  const { valores: params, versionMax } = resolverParametrosEnFecha(historialParametros, fechaCorteISO);
  const advertencias: string[] = [];

  if (antiguedad.dias_totales <= 0) {
    advertencias.push('Fecha de corte anterior o igual a la fecha de ingreso: no existen períodos vacacionales causados.');
    return {
      trabajador_id: trabajador.id,
      fecha_corte: fechaCorteISO,
      moneda: salarios.moneda,
      antiguedad,
      salario_normal_diario: salarios.salario_base_vacaciones_diario,
      periodos: [],
      dias_causados_totales: 0,
      dias_disfrutados_totales: 0,
      dias_disponibles_pendientes: 0,
      periodos_vencidos: 0,
      dias_vacaciones_fraccionadas: 0,
      dias_bono_vacacional_fraccionado: 0,
      monto_salario_vacaciones_pendientes: 0,
      monto_bono_vacacional_pendiente: 0,
      monto_vacaciones_fraccionadas: 0,
      monto_bono_vacacional_fraccionado: 0,
      total_vacaciones_y_bono: 0,
      version_parametros: versionMax,
      desglose: [],
      advertencias,
    };
  }

  const inicio = parseFechaISO(trabajador.fecha_ingreso);
  const registros = trabajador.vacaciones_registros || [];

  const periodos: PeriodoVacacionalDetalle[] = [];
  let diasCausadosTotales = 0;
  let diasDisfrutadosTotales = 0;
  let diasDisponiblesPendientes = 0;
  let periodosVencidos = 0;
  let montoSalarioVacacionesPendientes = 0;
  let montoBonoVacacionalPendiente = 0;

  for (let anio = 1; anio <= antiguedad.anios; anio++) {
    const fechaCausacion = formatearFechaISO(sumarMesesUTC(inicio, anio * 12));
    const diasAdicionales = Math.min(params.dias_vacaciones_max_adicionales, anio - 1);
    const diasVacacionesLegales = params.dias_vacaciones_base + diasAdicionales; // 15 + (anio - 1), máx 30
    const diasBonoVacacional = Math.min(
      params.dias_bono_vacacional_max,
      params.dias_bono_vacacional_base + (anio - 1)
    );

    const regsAnio = registros.filter((r) => r.anio_servicio === anio);
    const diasDisfrutados = regsAnio.reduce((acc, r) => acc + Math.max(0, r.dias_habiles_disfrutados || 0), 0);
    const bonoPagado = redondear(
      regsAnio.reduce((acc, r) => acc + Math.max(0, r.bono_vacacional_pagado || 0), 0),
      dec
    );

    const diasPendientes = Math.max(0, diasVacacionesLegales - diasDisfrutados);
    const vencida = diasPendientes > 0;
    if (vencida) periodosVencidos += 1;

    diasCausadosTotales += diasVacacionesLegales;
    diasDisfrutadosTotales += diasDisfrutados;
    diasDisponiblesPendientes += diasPendientes;

    // Salario correspondiente a los días de vacaciones pendientes (Arts. 190 y 121 LOTTT)
    const montoVacAnio = redondear(diasPendientes * salarios.salario_base_vacaciones_diario, dec);
    // Bono vacacional pendiente (Art. 192 LOTTT — separado estrictamente del salario de vacaciones)
    const montoBonoTotalAnio = redondear(diasBonoVacacional * salarios.salario_base_vacaciones_diario, dec);
    const montoBonoPendAnio = redondear(Math.max(0, montoBonoTotalAnio - bonoPagado), dec);

    montoSalarioVacacionesPendientes = redondear(montoSalarioVacacionesPendientes + montoVacAnio, dec);
    montoBonoVacacionalPendiente = redondear(montoBonoVacacionalPendiente + montoBonoPendAnio, dec);

    periodos.push({
      anio_servicio: anio,
      fecha_causacion: fechaCausacion,
      dias_vacaciones_legales: diasVacacionesLegales,
      dias_adicionales: diasAdicionales,
      dias_bono_vacacional: diasBonoVacacional,
      dias_disfrutados: diasDisfrutados,
      dias_pendientes: diasPendientes,
      vencida,
      bono_pagado: bonoPagado,
    });
  }

  // Vacaciones y bono vacacional fraccionados (Art. 196 LOTTT — meses completos del año en curso)
  const anioSiguiente = antiguedad.anios + 1;
  const diasVacAnioSiguiente =
    params.dias_vacaciones_base + Math.min(params.dias_vacaciones_max_adicionales, anioSiguiente - 1);
  const diasBonoAnioSiguiente = Math.min(
    params.dias_bono_vacacional_max,
    params.dias_bono_vacacional_base + (anioSiguiente - 1)
  );

  const mesesCompletos = antiguedad.meses_completos_ultimo_anio;
  const diasVacacionesFraccionadas = redondear((diasVacAnioSiguiente / 12) * mesesCompletos, 2);
  const diasBonoVacacionalFraccionado = redondear((diasBonoAnioSiguiente / 12) * mesesCompletos, 2);

  const montoVacacionesFraccionadas = redondear(
    diasVacacionesFraccionadas * salarios.salario_base_vacaciones_diario,
    dec
  );
  const montoBonoVacacionalFraccionado = redondear(
    diasBonoVacacionalFraccionado * salarios.salario_base_vacaciones_diario,
    dec
  );

  if (periodosVencidos > 2) {
    advertencias.push(
      `Alerta Art. 199 LOTTT: el trabajador acumula ${periodosVencidos} períodos vacacionales vencidos. La ley solo permite posponer el disfrute hasta por dos (2) períodos por acuerdo justificado.`
    );
  }

  const totalVacacionesYBono = redondear(
    montoSalarioVacacionesPendientes +
      montoBonoVacacionalPendiente +
      montoVacacionesFraccionadas +
      montoBonoVacacionalFraccionado,
    dec
  );

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: 'Salario correspondiente a vacaciones vencidas pendientes',
      monto: montoSalarioVacacionesPendientes,
      cantidad: `${diasDisponiblesPendientes} días hábiles`,
      base_aplicada: `${salarios.salario_base_vacaciones_diario} ${salarios.moneda}/día (salario normal)`,
      formula: `${diasDisponiblesPendientes} días × ${salarios.salario_base_vacaciones_diario}`,
      fundamento_legal: 'Arts. 190 y 121 LOTTT (remuneración de días de disfrute)',
      naturaleza: 'asignacion',
    },
    {
      concepto: 'Bono vacacional vencido pendiente (distinto del salario de vacaciones)',
      monto: montoBonoVacacionalPendiente,
      cantidad: `${periodosVencidos} período(s) con saldo`,
      base_aplicada: `${salarios.salario_base_vacaciones_diario} ${salarios.moneda}/día (salario normal)`,
      formula: 'Σ ((15 + años adicionales, máx. 30) × salario normal diario − bono ya pagado)',
      fundamento_legal: 'Art. 192 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: 'Vacaciones fraccionadas (año en curso)',
      monto: montoVacacionesFraccionadas,
      cantidad: `${diasVacacionesFraccionadas} días (${mesesCompletos} meses completos)`,
      base_aplicada: `${salarios.salario_base_vacaciones_diario} ${salarios.moneda}/día`,
      formula: `(${diasVacAnioSiguiente} / 12 × ${mesesCompletos}) × ${salarios.salario_base_vacaciones_diario}`,
      fundamento_legal: 'Art. 196 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: 'Bono vacacional fraccionado (año en curso)',
      monto: montoBonoVacacionalFraccionado,
      cantidad: `${diasBonoVacacionalFraccionado} días (${mesesCompletos} meses completos)`,
      base_aplicada: `${salarios.salario_base_vacaciones_diario} ${salarios.moneda}/día`,
      formula: `(${diasBonoAnioSiguiente} / 12 × ${mesesCompletos}) × ${salarios.salario_base_vacaciones_diario}`,
      fundamento_legal: 'Arts. 192 y 196 LOTTT',
      naturaleza: 'asignacion',
    },
  ];

  return {
    trabajador_id: trabajador.id,
    fecha_corte: fechaCorteISO,
    moneda: salarios.moneda,
    antiguedad,
    salario_normal_diario: salarios.salario_base_vacaciones_diario,
    periodos,
    dias_causados_totales: diasCausadosTotales,
    dias_disfrutados_totales: diasDisfrutadosTotales,
    dias_disponibles_pendientes: diasDisponiblesPendientes,
    periodos_vencidos: periodosVencidos,
    dias_vacaciones_fraccionadas: diasVacacionesFraccionadas,
    dias_bono_vacacional_fraccionado: diasBonoVacacionalFraccionado,
    monto_salario_vacaciones_pendientes: montoSalarioVacacionesPendientes,
    monto_bono_vacacional_pendiente: montoBonoVacacionalPendiente,
    monto_vacaciones_fraccionadas: montoVacacionesFraccionadas,
    monto_bono_vacacional_fraccionado: montoBonoVacacionalFraccionado,
    total_vacaciones_y_bono: totalVacacionesYBono,
    version_parametros: versionMax,
    desglose,
    advertencias,
  };
}

/**
 * 5. MÓDULO DE UTILIDADES Y AGUINALDOS (Arts. 131 al 140 LOTTT)
 */
export function calcularUtilidades(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  fechaCorteISO: string = formatearFechaISO(new Date()),
  anioFiscal?: number,
  diasPersonalizados?: number
): CalculoUtilidadesResult {
  const dec = empresaConfig.decimales_redondeo || 2;
  const corte = parseFechaISO(fechaCorteISO);
  const anio = anioFiscal || corte.getUTCFullYear();
  const { valores: params, versionMax } = resolverParametrosEnFecha(historialParametros, fechaCorteISO);
  const salarios = calcularSalarios(trabajador, historialParametros, empresaConfig, fechaCorteISO);
  const advertencias: string[] = [];

  const diasConfigurados = diasPersonalizados ?? empresaConfig.dias_utilidades_empresa;
  const diasAplicables = Math.max(params.dias_utilidades_min, diasConfigurados);
  if (diasConfigurados < params.dias_utilidades_min) {
    advertencias.push(
      `Se aplicó el mínimo legal de ${params.dias_utilidades_min} días (Arts. 131–132 LOTTT) en lugar de ${diasConfigurados} días.`
    );
  }
  if (diasAplicables > params.dias_utilidades_max) {
    advertencias.push(
      `Los ${diasAplicables} días superan el tope legal ordinario de ${params.dias_utilidades_max} días (4 meses, Art. 131 LOTTT); el excedente constituye beneficio superior por convención colectiva o contrato.`
    );
  }

  const inicioEjercicio = new Date(Date.UTC(anio, 0, 1));
  const finEjercicio = new Date(Date.UTC(anio, 11, 31));
  const ingreso = parseFechaISO(trabajador.fecha_ingreso);
  const desde = ingreso > inicioEjercicio ? ingreso : inicioEjercicio;
  const hasta = corte < finEjercicio ? corte : finEjercicio;

  let mesesTrabajados = 0;
  if (hasta >= desde && corte >= ingreso) {
    const antEjercicio = calcularAntiguedad(formatearFechaISO(desde), formatearFechaISO(hasta));
    mesesTrabajados = Math.min(12, antEjercicio.anios * 12 + antEjercicio.meses + (antEjercicio.dias >= 28 ? 1 : 0));
    if (mesesTrabajados === 0 && antEjercicio.dias_totales >= 15) {
      mesesTrabajados = 1;
    }
  }

  const diasProporcionales = redondear((diasAplicables / 12) * mesesTrabajados, 2);
  const montoBruto = redondear(diasProporcionales * salarios.salario_base_utilidades_diario, dec);

  const pagosPrevios = redondear(
    (trabajador.utilidades_registros || [])
      .filter((u) => u.anio_fiscal === anio)
      .reduce((acc, u) => acc + Math.max(0, u.monto_bruto || 0), 0),
    dec
  );

  const saldoBrutoPendiente = redondear(Math.max(0, montoBruto - pagosPrevios), dec);
  const retencionInces = redondear(saldoBrutoPendiente * (params.inces_trabajador_utilidades_pct / 100), dec);
  const saldoNeto = redondear(Math.max(0, saldoBrutoPendiente - retencionInces), dec);

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: `Utilidades proporcionales ejercicio ${anio}`,
      monto: montoBruto,
      cantidad: `${diasProporcionales} días (${mesesTrabajados}/12 meses de ${diasAplicables} días)`,
      base_aplicada: `${salarios.salario_base_utilidades_diario} ${salarios.moneda}/día`,
      formula: `(${diasAplicables} / 12 × ${mesesTrabajados}) × ${salarios.salario_base_utilidades_diario}`,
      fundamento_legal: 'Arts. 131, 132 y 136 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: 'Anticipos y pagos parciales de utilidades recibidos',
      monto: pagosPrevios,
      formula: `Suma de pagos registrados en ejercicio ${anio}`,
      fundamento_legal: 'Art. 132 LOTTT',
      naturaleza: 'deduccion',
    },
    {
      concepto: `Retención INCES trabajador (${params.inces_trabajador_utilidades_pct}%)`,
      monto: retencionInces,
      formula: `${saldoBrutoPendiente} × ${params.inces_trabajador_utilidades_pct}%`,
      fundamento_legal: 'Art. 50 Ley del INCES (G.O. Ext. 6.155)',
      naturaleza: 'deduccion',
    },
  ];

  return {
    trabajador_id: trabajador.id,
    anio_fiscal: anio,
    fecha_corte: fechaCorteISO,
    moneda: salarios.moneda,
    meses_trabajados_ejercicio: mesesTrabajados,
    dias_anuales_configurados: diasAplicables,
    dias_proporcionales: diasProporcionales,
    salario_base_diario: salarios.salario_base_utilidades_diario,
    monto_bruto: montoBruto,
    anticipos_y_pagos_previos: pagosPrevios,
    retencion_inces_trabajador: retencionInces,
    saldo_neto_a_pagar: saldoNeto,
    version_parametros: versionMax,
    desglose,
    advertencias,
  };
}

/**
 * 6. MÓDULO DE LIQUIDACIONES LABORALES (11 rubros obligatorios · Arts. 76–95 y 141–144 LOTTT)
 */
export function calcularLiquidacion(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  input: InputLiquidacion
): CalculoLiquidacionResult {
  const dec = empresaConfig.decimales_redondeo || 2;
  const fechaEgreso = input.fecha_egreso;
  const antiguedad = calcularAntiguedad(trabajador.fecha_ingreso, fechaEgreso);
  const salarios = calcularSalarios(trabajador, historialParametros, empresaConfig, fechaEgreso);
  const prestaciones = calcularPrestacionesSociales(trabajador, historialParametros, empresaConfig, fechaEgreso);
  const vacaciones = calcularVacaciones(trabajador, historialParametros, empresaConfig, fechaEgreso);
  const utilidades = calcularUtilidades(trabajador, historialParametros, empresaConfig, fechaEgreso);

  const advertencias: string[] = [
    ...prestaciones.advertencias,
    ...vacaciones.advertencias,
    ...utilidades.advertencias,
  ];

  // Determinación estricta de procedencia de Indemnización Art. 92 LOTTT
  let procedeArt92 = false;
  let razonIndemnizacion = 'No procede indemnización del Art. 92 LOTTT para esta causa de terminación.';

  if (input.motivo_terminacion === 'despido_injustificado') {
    procedeArt92 = true;
    razonIndemnizacion =
      'Procede indemnización equivalente al monto de prestaciones sociales por despido sin causa justificada (Art. 92 LOTTT).';
  } else if (input.motivo_terminacion === 'retiro_justificado') {
    procedeArt92 = true;
    razonIndemnizacion =
      'Procede indemnización equivalente al monto de prestaciones sociales por retiro justificado imputable al patrono (Arts. 80 y 92 LOTTT).';
  } else if (
    (input.motivo_terminacion === 'fin_contrato_determinado' || input.motivo_terminacion === 'fin_obra') &&
    input.incluir_indemnizacion_art_92_manual
  ) {
    advertencias.push(
      'Atención Art. 83 LOTTT: en contratos a tiempo determinado o para obra determinada terminados anticipadamente sin causa justificada, la indemnización corresponde a los salarios que faltaren hasta la conclusión del contrato u obra (no al Art. 92 genérico). Verifique con asesoría laboral.'
    );
  }

  // Alerta por inamovilidad laboral activa ante despido
  const tieneInamovilidadActiva =
    trabajador.inamovilidad_especial ||
    (trabajador.permisos_reposos || []).some(
      (p) => p.con_inamovilidad && (!p.fecha_fin_inamovilidad || p.fecha_fin_inamovilidad >= fechaEgreso)
    );
  if (
    tieneInamovilidadActiva &&
    (input.motivo_terminacion === 'despido_injustificado' || input.motivo_terminacion === 'despido_justificado')
  ) {
    advertencias.push(
      'ALERTA LEGAL CRÍTICA: El trabajador registra fuero o inamovilidad laboral vigente. Ningún despido puede ejecutarse sin autorización previa de la Inspectoría del Trabajo (Arts. 94 y 422 LOTTT).'
    );
  }

  // 11 Rubros obligatorios sin duplicar garantía y retroactivo
  const diasSalPend = Math.max(0, input.dias_salarios_pendientes || 0);
  const salariosPendientes = redondear(diasSalPend * salarios.salario_normal_diario, dec);

  const prestacionesBase =
    prestaciones.metodo_aplicable === 'menos_de_tres_meses_art_142f'
      ? prestaciones.monto_bruto_prestaciones
      : prestaciones.garantia_acumulada_total;
  const diferenciaPrestaciones = prestaciones.diferencia_retroactivo;
  const interesesPrestaciones = prestaciones.intereses_pendientes;
  const vacacionesVencidas = vacaciones.monto_salario_vacaciones_pendientes;
  const vacacionesFraccionadas = vacaciones.monto_vacaciones_fraccionadas;
  const bonoVacacionalPendiente = redondear(
    vacaciones.monto_bono_vacacional_pendiente + vacaciones.monto_bono_vacacional_fraccionado,
    dec
  );
  const utilidadesPendientes = utilidades.saldo_neto_a_pagar;
  const indemnizaciones = procedeArt92 ? prestaciones.monto_bruto_prestaciones : 0;
  const otrosBeneficios = redondear(Math.max(0, input.otros_beneficios_contractuales || 0), dec);

  const deduccionesAutorizadas = redondear(Math.max(0, input.deducciones_autorizadas || 0), dec);
  const totalPagosAnteriores = prestaciones.anticipos_total;
  const anticiposYDeducciones = redondear(totalPagosAnteriores + deduccionesAutorizadas, dec);

  const totalBruto = redondear(
    salariosPendientes +
      prestacionesBase +
      diferenciaPrestaciones +
      interesesPrestaciones +
      vacacionesVencidas +
      vacacionesFraccionadas +
      bonoVacacionalPendiente +
      utilidadesPendientes +
      indemnizaciones +
      otrosBeneficios,
    dec
  );

  const totalNetoAPagar = redondear(Math.max(0, totalBruto - anticiposYDeducciones), dec);

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: '1. Salarios pendientes',
      monto: salariosPendientes,
      cantidad: `${diasSalPend} día(s)`,
      formula: `${diasSalPend} días × ${salarios.salario_normal_diario} (salario normal diario)`,
      fundamento_legal: 'Arts. 104 y 126 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '2. Prestaciones sociales (Garantía acumulada / Art. 142)',
      monto: prestacionesBase,
      cantidad: `${prestaciones.total_dias_garantia + prestaciones.total_dias_adicionales} días`,
      formula:
        prestaciones.metodo_aplicable === 'menos_de_tres_meses_art_142f'
          ? '5 días por mes o fracción × salario integral diario'
          : 'Σ Garantía trimestral (15 días/trim.) + días adicionales Art. 142b',
      fundamento_legal: 'Art. 142 literales a, b y f LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '3. Diferencia de prestaciones sociales (Ajuste retroactivo Art. 142c)',
      monto: diferenciaPrestaciones,
      cantidad: `${prestaciones.calculo_retroactivo_dias} días retroactivo`,
      formula: `MAX(0, Retroactivo ${prestaciones.calculo_retroactivo_total} − Garantía ${prestaciones.garantia_acumulada_total})`,
      fundamento_legal: 'Art. 142 literales c y d LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '4. Intereses sobre prestaciones sociales pendientes',
      monto: interesesPrestaciones,
      formula: `Generados (${prestaciones.intereses_generados_total}) − Pagados (${prestaciones.intereses_pagados_total})`,
      fundamento_legal: 'Art. 143 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '5. Vacaciones vencidas pendientes',
      monto: vacacionesVencidas,
      cantidad: `${vacaciones.dias_disponibles_pendientes} días hábiles`,
      formula: `${vacaciones.dias_disponibles_pendientes} días × ${salarios.salario_base_vacaciones_diario}`,
      fundamento_legal: 'Arts. 190 y 121 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '6. Vacaciones fraccionadas',
      monto: vacacionesFraccionadas,
      cantidad: `${vacaciones.dias_vacaciones_fraccionadas} días`,
      formula: `${vacaciones.dias_vacaciones_fraccionadas} días × ${salarios.salario_base_vacaciones_diario}`,
      fundamento_legal: 'Art. 196 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '7. Bono vacacional pendiente (vencido + fraccionado)',
      monto: bonoVacacionalPendiente,
      formula: `Vencido (${vacaciones.monto_bono_vacacional_pendiente}) + Fraccionado (${vacaciones.monto_bono_vacacional_fraccionado})`,
      fundamento_legal: 'Arts. 192 y 196 LOTTT',
      naturaleza: 'asignacion',
    },
    {
      concepto: '8. Utilidades pendientes (netas de anticipos e INCES 0,5%)',
      monto: utilidadesPendientes,
      cantidad: `${utilidades.dias_proporcionales} días proporcionales`,
      formula: `Bruto (${utilidades.monto_bruto}) − Pagos previos (${utilidades.anticipos_y_pagos_previos}) − INCES (${utilidades.retencion_inces_trabajador})`,
      fundamento_legal: 'Arts. 131, 132 y 136 LOTTT · Art. 50 Ley INCES',
      naturaleza: 'asignacion',
    },
    {
      concepto: '9. Indemnizaciones por terminación de la relación de trabajo',
      monto: indemnizaciones,
      formula: procedeArt92
        ? `100% del monto de prestaciones sociales (${prestaciones.monto_bruto_prestaciones})`
        : 'No aplica para la causa de terminación seleccionada',
      fundamento_legal: procedeArt92 ? 'Art. 92 LOTTT' : 'Arts. 76–80 LOTTT (exento de indemnización)',
      naturaleza: 'asignacion',
    },
    {
      concepto: '10. Otros beneficios contractuales pendientes',
      monto: otrosBeneficios,
      formula: 'Monto contractual declarado',
      fundamento_legal: 'Art. 59 LOTTT / Contrato individual o convención colectiva',
      naturaleza: 'asignacion',
    },
    {
      concepto: '11. Anticipos de prestaciones y deducciones procedentes',
      monto: anticiposYDeducciones,
      formula: `Anticipos prestaciones (${totalPagosAnteriores}) + Deducciones autorizadas (${deduccionesAutorizadas})`,
      fundamento_legal: 'Arts. 144 y 154 LOTTT',
      naturaleza: 'deduccion',
    },
  ];

  return {
    trabajador_id: trabajador.id,
    fecha_ingreso: trabajador.fecha_ingreso,
    fecha_egreso: fechaEgreso,
    motivo_terminacion: input.motivo_terminacion,
    etiqueta_motivo: ETIQUETA_MOTIVO_EGRESO[input.motivo_terminacion],
    moneda: salarios.moneda,
    antiguedad,
    procede_indemnizacion_art_92: procedeArt92,
    razon_indemnizacion: razonIndemnizacion,
    rubros: {
      salarios_pendientes: salariosPendientes,
      prestaciones_sociales: prestacionesBase,
      diferencia_prestaciones: diferenciaPrestaciones,
      intereses_prestaciones: interesesPrestaciones,
      vacaciones_vencidas: vacacionesVencidas,
      vacaciones_fraccionadas: vacacionesFraccionadas,
      bono_vacacional_pendiente: bonoVacacionalPendiente,
      utilidades_pendientes: utilidadesPendientes,
      indemnizaciones,
      otros_beneficios: otrosBeneficios,
      anticipos_y_deducciones: anticiposYDeducciones,
    },
    total_bruto: totalBruto,
    total_deducciones: deduccionesAutorizadas,
    total_pagos_anteriores: totalPagosAnteriores,
    total_neto_a_pagar: totalNetoAPagar,
    version_parametros: salarios.version_parametros,
    desglose,
    advertencias,
  };
}

/**
 * 7. MÓDULO DE SEGURIDAD SOCIAL Y APORTES PATRONALES (IVSS, RPE, FAOV, INCES, Pensiones 9%)
 */
export function calcularSeguridadSocial(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  totalTrabajadoresActivos: number,
  fechaCorteISO: string = formatearFechaISO(new Date()),
  lunesMes: number = 4
): CalculoSeguridadSocialResult {
  const dec = empresaConfig.decimales_redondeo || 2;
  const { valores: params, versionMax } = resolverParametrosEnFecha(historialParametros, fechaCorteISO);
  const salarios = calcularSalarios(trabajador, historialParametros, empresaConfig, fechaCorteISO);
  const tasa = empresaConfig.tasa_cambio_aplicable || params.tasa_bcv_referencial;
  const advertencias: string[] = [];

  const salarioMinimoEnMoneda = convertirDesdeVES(params.salario_minimo_mensual, salarios.moneda, tasa);
  const imiiEnMoneda = convertirDesdeUSD(params.ingreso_minimo_integral_usd, salarios.moneda, tasa);

  // 1. IVSS (Tope 5 salarios mínimos, cálculo por lunes del mes)
  const alicuotaIvssPatrono =
    empresaConfig.nivel_riesgo_ivss === 'maximo'
      ? params.ivss_patrono_maximo_pct
      : empresaConfig.nivel_riesgo_ivss === 'medio'
      ? params.ivss_patrono_medio_pct
      : params.ivss_patrono_minimo_pct;
  const topeIvssMensual = redondear(params.ivss_tope_salarios_minimos * salarioMinimoEnMoneda, dec);
  const baseIvssMensual = Math.min(salarios.salario_normal_mensual, topeIvssMensual);
  const baseIvssSemanal = redondear((baseIvssMensual * 12) / 52, dec);
  const baseIvssPeriodo = redondear(baseIvssSemanal * lunesMes, dec);
  const ivssPatrono = redondear(baseIvssPeriodo * (alicuotaIvssPatrono / 100), dec);
  const ivssTrabajador = redondear(baseIvssPeriodo * (params.ivss_trabajador_pct / 100), dec);

  // 2. RPE (Tope 10 salarios mínimos, por lunes del mes)
  const topeRpeMensual = redondear(params.rpe_tope_salarios_minimos * salarioMinimoEnMoneda, dec);
  const baseRpeMensual = Math.min(salarios.salario_normal_mensual, topeRpeMensual);
  const baseRpeSemanal = redondear((baseRpeMensual * 12) / 52, dec);
  const baseRpePeriodo = redondear(baseRpeSemanal * lunesMes, dec);
  const rpePatrono = redondear(baseRpePeriodo * (params.rpe_patrono_pct / 100), dec);
  const rpeTrabajador = redondear(baseRpePeriodo * (params.rpe_trabajador_pct / 100), dec);

  // 3. FAOV / BANAVIH (Salario Integral, SIN tope)
  const baseFaov = salarios.salario_integral_mensual;
  const faovPatrono = redondear(baseFaov * (params.faov_patrono_pct / 100), dec);
  const faovTrabajador = redondear(baseFaov * (params.faov_trabajador_pct / 100), dec);

  // 4. INCES (2% patronal sobre salario normal si empresa tiene >= 5 trabajadores)
  const aplicaIncesPatrono = totalTrabajadoresActivos >= 5;
  const incesPatronoMensualRef = aplicaIncesPatrono
    ? redondear(salarios.salario_normal_mensual * (params.inces_patrono_pct / 100), dec)
    : 0;

  // 5. Contribución Especial para la Protección de las Pensiones (9% patrono privado · Decreto N.º 4.952)
  const aplicaPensiones = empresaConfig.es_sector_privado && !empresaConfig.es_emprendimiento_rne;
  const basePensionesReal = salarios.paquete_total_mensual;
  const basePensionesTributable = redondear(Math.max(basePensionesReal, imiiEnMoneda), dec);
  const pensionesPatrono = aplicaPensiones
    ? redondear(basePensionesTributable * (params.pensiones_patrono_pct / 100), dec)
    : 0;

  if (aplicaPensiones && basePensionesReal < imiiEnMoneda) {
    advertencias.push(
      `Ley de Protección de Pensiones: los pagos totales del trabajador (${basePensionesReal} ${salarios.moneda}) son inferiores al mínimo tributable IMII (${redondear(imiiEnMoneda, 2)} ${salarios.moneda}); se aplicó el mínimo tributable legal.`
    );
  }

  const obligaciones: ObligacionSeguridadSocialItem[] = [
    {
      id: 'ivss',
      organismo: 'IVSS',
      concepto: `Seguro Social Obligatorio (Riesgo ${empresaConfig.nivel_riesgo_ivss})`,
      base_calculo_desc: `Salario normal semanal × ${lunesMes} lunes`,
      base_monto: baseIvssPeriodo,
      tope_aplicado: `${params.ivss_tope_salarios_minimos} salarios mínimos (${topeIvssMensual} ${salarios.moneda}/mes)`,
      alicuota_patrono_pct: alicuotaIvssPatrono,
      alicuota_trabajador_pct: params.ivss_trabajador_pct,
      aporte_patrono: ivssPatrono,
      retencion_trabajador: ivssTrabajador,
      periodicidad: 'Mensual (facturación por lunes del mes)',
      vencimiento_referencial: 'Primeros 5 días hábiles del mes siguiente',
      formula: `(${baseIvssMensual} × 12 / 52) × ${lunesMes} lunes × [${alicuotaIvssPatrono}% patr. / ${params.ivss_trabajador_pct}% trab.]`,
      fundamento_legal: 'Arts. 66–67 Ley del Seguro Social · Arts. 98 y 109 Reglamento LSS',
    },
    {
      id: 'rpe',
      organismo: 'RPE (IVSS)',
      concepto: 'Régimen Prestacional de Empleo',
      base_calculo_desc: `Salario normal semanal × ${lunesMes} lunes`,
      base_monto: baseRpePeriodo,
      tope_aplicado: `${params.rpe_tope_salarios_minimos} salarios mínimos (${topeRpeMensual} ${salarios.moneda}/mes)`,
      alicuota_patrono_pct: params.rpe_patrono_pct,
      alicuota_trabajador_pct: params.rpe_trabajador_pct,
      aporte_patrono: rpePatrono,
      retencion_trabajador: rpeTrabajador,
      periodicidad: 'Mensual (recaudado junto con IVSS)',
      vencimiento_referencial: 'Primeros 5 días hábiles del mes siguiente',
      formula: `(${baseRpeMensual} × 12 / 52) × ${lunesMes} lunes × [${params.rpe_patrono_pct}% patr. / ${params.rpe_trabajador_pct}% trab.]`,
      fundamento_legal: 'Art. 46 Ley del Régimen Prestacional de Empleo (G.O. 38.281)',
    },
    {
      id: 'faov',
      organismo: 'FAOV / BANAVIH',
      concepto: 'Fondo de Ahorro Obligatorio para la Vivienda',
      base_calculo_desc: 'Salario integral mensual',
      base_monto: baseFaov,
      tope_aplicado: 'Sin tope salarial máximo',
      alicuota_patrono_pct: params.faov_patrono_pct,
      alicuota_trabajador_pct: params.faov_trabajador_pct,
      aporte_patrono: faovPatrono,
      retencion_trabajador: faovTrabajador,
      periodicidad: 'Mensual',
      vencimiento_referencial: 'Primeros 5 días hábiles del mes siguiente',
      formula: `${baseFaov} (salario integral) × [${params.faov_patrono_pct}% patr. / ${params.faov_trabajador_pct}% trab.]`,
      fundamento_legal: 'Arts. 28 y 30 Ley del Régimen Prestacional de Vivienda y Hábitat',
    },
    {
      id: 'inces',
      organismo: 'INCES',
      concepto: 'Aporte Patronal Capacitación Socialista (provisión mensual de pago trimestral)',
      base_calculo_desc: 'Salario normal pagado',
      base_monto: salarios.salario_normal_mensual,
      tope_aplicado: aplicaIncesPatrono ? 'Aplica (≥ 5 trabajadores)' : 'Exento (< 5 trabajadores)',
      alicuota_patrono_pct: aplicaIncesPatrono ? params.inces_patrono_pct : 0,
      alicuota_trabajador_pct: 0,
      aporte_patrono: incesPatronoMensualRef,
      retencion_trabajador: 0,
      periodicidad: 'Trimestral (patrono) · Anual sobre utilidades 0,5% (trabajador)',
      vencimiento_referencial: 'Dentro de los 5 días hábiles siguientes al cierre de cada trimestre',
      formula: aplicaIncesPatrono
        ? `${salarios.salario_normal_mensual} × ${params.inces_patrono_pct}% (trabajador retiene ${params.inces_trabajador_utilidades_pct}% al pagar utilidades)`
        : 'Entidad con menos de 5 trabajadores: exenta del 2% patronal (Art. 49)',
      fundamento_legal: 'Arts. 49 y 50 Ley del INCES (G.O. Ext. 6.155)',
      exonerado: !aplicaIncesPatrono,
    },
    {
      id: 'pensiones',
      organismo: 'SENIAT — Pensiones',
      concepto: 'Contribución Especial para la Protección de las Pensiones',
      base_calculo_desc: 'Total pagos salariales + bonificaciones no salariales (mínimo IMII)',
      base_monto: basePensionesTributable,
      tope_aplicado: `Mínimo tributable IMII (${redondear(imiiEnMoneda, 2)} ${salarios.moneda})`,
      alicuota_patrono_pct: aplicaPensiones ? params.pensiones_patrono_pct : 0,
      alicuota_trabajador_pct: 0,
      aporte_patrono: pensionesPatrono,
      retencion_trabajador: 0,
      periodicidad: 'Mensual (Declaración SENIAT)',
      vencimiento_referencial: 'Según Calendario SENIAT de Sujetos Pasivos',
      formula: aplicaPensiones
        ? `MAX(${basePensionesReal}, IMII ${redondear(imiiEnMoneda, 2)}) × ${params.pensiones_patrono_pct}%`
        : empresaConfig.es_emprendimiento_rne
        ? 'Exonerado como emprendimiento inscrito en RNE (Decreto N.º 4.952)'
        : 'No aplicable a entidades del sector público',
      fundamento_legal: 'Ley Protección de Pensiones (G.O. Ext. 6.806) · Decreto N.º 4.952 (G.O. 42.880)',
      exonerado: !aplicaPensiones,
    },
  ];

  const totalAportePatronal = redondear(
    obligaciones.reduce((acc, o) => acc + o.aporte_patrono, 0),
    dec
  );
  const totalRetencionTrabajador = redondear(
    obligaciones.reduce((acc, o) => acc + o.retencion_trabajador, 0),
    dec
  );

  return {
    trabajador_id: trabajador.id,
    moneda: salarios.moneda,
    lunes_mes: lunesMes,
    nivel_riesgo_ivss: empresaConfig.nivel_riesgo_ivss,
    obligaciones,
    total_aporte_patronal: totalAportePatronal,
    total_retencion_trabajador: totalRetencionTrabajador,
    carga_parafiscal_total: redondear(totalAportePatronal + totalRetencionTrabajador, dec),
    version_parametros: versionMax,
    advertencias,
  };
}

/**
 * 8. MÓDULO DE NÓMINA (Semanal, Quincenal, Mensual, Extraordinaria)
 */
export function calcularNominaPeriodo(
  trabajador: Trabajador,
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  totalTrabajadoresActivos: number,
  input: InputNominaPeriodo,
  generadoPor: string = 'Usuario local'
): ReciboNomina {
  const dec = empresaConfig.decimales_redondeo || 2;
  const { valores: params, versionMax } = resolverParametrosEnFecha(historialParametros, input.fecha_fin);
  const salarios = calcularSalarios(trabajador, historialParametros, empresaConfig, input.fecha_fin);
  const asignaciones: ConceptoCalculoDetalle[] = [];
  const deducciones: ConceptoCalculoDetalle[] = [];
  const advertencias: string[] = [];

  if (esFechaISOValida(input.fecha_inicio) && esFechaISOValida(input.fecha_fin) && input.fecha_fin < input.fecha_inicio) {
    advertencias.push('La fecha de fin del período de nómina es anterior a la fecha de inicio; verifique el rango.');
  }

  const diasTrabajados = Math.max(0, input.dias_trabajados);
  const diasAusencia = Math.max(0, input.dias_ausencia_injustificada || 0);
  const diasEfectivos = Math.max(0, diasTrabajados - diasAusencia);

  const sueldoPeriodo = redondear(diasEfectivos * (salarios.salario_basico_mensual / 30), dec);
  asignaciones.push({
    concepto: `Sueldo base (${diasEfectivos} días efectivos)`,
    monto: sueldoPeriodo,
    cantidad: `${diasEfectivos} días`,
    formula: `${diasEfectivos} × (${salarios.salario_basico_mensual} / 30)`,
    fundamento_legal: 'Arts. 104 y 113 LOTTT',
    naturaleza: 'asignacion',
  });

  const bonosSalarialesBase =
    input.bonificaciones_salariales !== undefined
      ? Math.max(0, input.bonificaciones_salariales)
      : redondear((trabajador.bonificaciones_salariales_mensuales / 30) * diasEfectivos, dec);
  if (bonosSalarialesBase > 0) {
    asignaciones.push({
      concepto: 'Bonificaciones de carácter salarial',
      monto: redondear(bonosSalarialesBase, dec),
      formula: 'Concepto salarial regular y permanente del período',
      fundamento_legal: 'Art. 104 LOTTT',
      naturaleza: 'asignacion',
    });
  }

  const comisionesPeriodo = redondear(Math.max(0, input.comisiones_periodo || 0), dec);
  if (comisionesPeriodo > 0) {
    asignaciones.push({
      concepto: 'Comisiones devengadas',
      monto: comisionesPeriodo,
      formula: 'Remuneración variable devengada en el período',
      fundamento_legal: 'Art. 104 LOTTT',
      naturaleza: 'asignacion',
    });
  }

  const heDiurnas = Math.max(0, input.horas_extras_diurnas || 0);
  if (heDiurnas > 0) {
    const factorHe = 1 + params.recargo_hora_extra_pct / 100;
    const montoHeDiurna = redondear(heDiurnas * salarios.salario_por_hora * factorHe, dec);
    asignaciones.push({
      concepto: `Horas extraordinarias diurnas (+${params.recargo_hora_extra_pct}%)`,
      monto: montoHeDiurna,
      cantidad: `${heDiurnas} h`,
      formula: `${heDiurnas} h × ${salarios.salario_por_hora}/h × ${factorHe}`,
      fundamento_legal: 'Art. 117 LOTTT',
      naturaleza: 'asignacion',
    });
    if (heDiurnas > 10) {
      advertencias.push(
        `Atención Art. 178 LOTTT: se registraron ${heDiurnas} horas extras diurnas; recuerde el límite legal de 10 horas semanales y 100 horas anuales.`
      );
    }
  }

  const heNocturnas = Math.max(0, input.horas_extras_nocturnas || 0);
  if (heNocturnas > 0) {
    const horaNocturna = salarios.salario_por_hora * (1 + params.recargo_nocturno_pct / 100);
    const factorHe = 1 + params.recargo_hora_extra_pct / 100;
    const montoHeNoc = redondear(heNocturnas * horaNocturna * factorHe, dec);
    asignaciones.push({
      concepto: `Horas extraordinarias nocturnas (+${params.recargo_nocturno_pct}% noc. + ${params.recargo_hora_extra_pct}% HE)`,
      monto: montoHeNoc,
      cantidad: `${heNocturnas} h`,
      formula: `${heNocturnas} h × (${salarios.salario_por_hora} × ${1 + params.recargo_nocturno_pct / 100}) × ${factorHe}`,
      fundamento_legal: 'Arts. 117 y 118 LOTTT',
      naturaleza: 'asignacion',
    });
  }

  const hNocturnas = Math.max(0, input.horas_nocturnas || 0);
  if (hNocturnas > 0) {
    const montoBonoNoc = redondear(hNocturnas * salarios.salario_por_hora * (params.recargo_nocturno_pct / 100), dec);
    asignaciones.push({
      concepto: `Bono nocturno (+${params.recargo_nocturno_pct}%)`,
      monto: montoBonoNoc,
      cantidad: `${hNocturnas} h`,
      formula: `${hNocturnas} h × ${salarios.salario_por_hora}/h × ${params.recargo_nocturno_pct}%`,
      fundamento_legal: 'Art. 118 LOTTT',
      naturaleza: 'asignacion',
    });
  }

  const diasFeriados = Math.max(0, input.dias_feriados_trabajados || 0);
  if (diasFeriados > 0) {
    const factorFer = 1 + params.recargo_feriado_pct / 100;
    const montoFeriados = redondear(diasFeriados * salarios.salario_normal_diario * factorFer, dec);
    asignaciones.push({
      concepto: `Trabajo en días feriados (+${params.recargo_feriado_pct}%)`,
      monto: montoFeriados,
      cantidad: `${diasFeriados} día(s)`,
      formula: `${diasFeriados} × ${salarios.salario_normal_diario} × ${factorFer}`,
      fundamento_legal: 'Arts. 119 y 120 LOTTT',
      naturaleza: 'asignacion',
    });
  }

  const diasDescansoTrab = Math.max(0, input.dias_descanso_trabajados || 0);
  if (diasDescansoTrab > 0) {
    const factorDesc = 1 + params.recargo_feriado_pct / 100;
    const montoDescanso = redondear(diasDescansoTrab * salarios.salario_normal_diario * factorDesc, dec);
    asignaciones.push({
      concepto: `Trabajo en día de descanso (+${params.recargo_feriado_pct}% + día compensatorio Art. 188)`,
      monto: montoDescanso,
      cantidad: `${diasDescansoTrab} día(s)`,
      formula: `${diasDescansoTrab} × ${salarios.salario_normal_diario} × ${factorDesc}`,
      fundamento_legal: 'Arts. 120 y 188 LOTTT',
      naturaleza: 'asignacion',
    });
  }

  const totalAsignacionesSalariales = redondear(
    asignaciones.reduce((acc, a) => acc + a.monto, 0),
    dec
  );

  let totalBeneficiosNoSalariales = 0;
  const benefNoSal =
    input.beneficios_no_salariales !== undefined
      ? redondear(Math.max(0, input.beneficios_no_salariales), dec)
      : redondear((trabajador.beneficios_no_salariales_mensuales / 30) * diasEfectivos, dec);
  if (benefNoSal > 0) {
    asignaciones.push({
      concepto: 'Beneficios no salariales (no inciden en prestaciones/vacaciones)',
      monto: benefNoSal,
      formula: 'Asignación no remunerativa del período',
      fundamento_legal: 'Art. 105 LOTTT',
      naturaleza: 'asignacion',
    });
    totalBeneficiosNoSalariales = redondear(totalBeneficiosNoSalariales + benefNoSal, dec);
  }

  const incluirCesta = input.incluir_cestaticket ?? input.tipo_periodo !== 'extraordinaria';
  if (incluirCesta && trabajador.cestaticket_mensual > 0) {
    const proporcionPeriodo =
      input.tipo_periodo === 'mensual' ? 1 : input.tipo_periodo === 'quincenal' ? 0.5 : 7 / 30;
    const montoCesta = redondear(trabajador.cestaticket_mensual * proporcionPeriodo, dec);
    asignaciones.push({
      concepto: 'Cestaticket Socialista (beneficio de alimentación no salarial)',
      monto: montoCesta,
      formula: `${trabajador.cestaticket_mensual} × ${redondear(proporcionPeriodo, 2)}`,
      fundamento_legal: 'Ley del Cestaticket Socialista · Art. 105 LOTTT',
      naturaleza: 'asignacion',
    });
    totalBeneficiosNoSalariales = redondear(totalBeneficiosNoSalariales + montoCesta, dec);
  }

  const salarioBruto = redondear(totalAsignacionesSalariales + totalBeneficiosNoSalariales, dec);

  const lunesPeriodo =
    input.lunes_del_periodo ??
    (input.tipo_periodo === 'mensual' ? 4 : input.tipo_periodo === 'quincenal' ? 2 : input.tipo_periodo === 'semanal' ? 1 : 0);

  const ss = calcularSeguridadSocial(
    trabajador,
    historialParametros,
    empresaConfig,
    totalTrabajadoresActivos,
    input.fecha_fin,
    lunesPeriodo || 4
  );

  const factorPeriodoMensual =
    input.tipo_periodo === 'mensual'
      ? 1
      : input.tipo_periodo === 'quincenal'
      ? 0.5
      : input.tipo_periodo === 'semanal'
      ? 0.25
      : 0;

  if (factorPeriodoMensual > 0) {
    const ivssOb = ss.obligaciones.find((o) => o.id === 'ivss');
    const rpeOb = ss.obligaciones.find((o) => o.id === 'rpe');
    const faovOb = ss.obligaciones.find((o) => o.id === 'faov');

    if (ivssOb && ivssOb.retencion_trabajador > 0) {
      deducciones.push({
        concepto: `Retención IVSS (${params.ivss_trabajador_pct}% · ${lunesPeriodo} lunes)`,
        monto: ivssOb.retencion_trabajador,
        formula: ivssOb.formula,
        fundamento_legal: ivssOb.fundamento_legal,
        naturaleza: 'deduccion',
      });
    }
    if (rpeOb && rpeOb.retencion_trabajador > 0) {
      deducciones.push({
        concepto: `Retención RPE (${params.rpe_trabajador_pct}% · ${lunesPeriodo} lunes)`,
        monto: rpeOb.retencion_trabajador,
        formula: rpeOb.formula,
        fundamento_legal: rpeOb.fundamento_legal,
        naturaleza: 'deduccion',
      });
    }
    if (faovOb && faovOb.retencion_trabajador > 0) {
      const faovPer = redondear(faovOb.retencion_trabajador * factorPeriodoMensual, dec);
      deducciones.push({
        concepto: `Retención FAOV / BANAVIH (${params.faov_trabajador_pct}% salario integral)`,
        monto: faovPer,
        formula: `${faovOb.base_monto} × ${params.faov_trabajador_pct}% × ${factorPeriodoMensual}`,
        fundamento_legal: faovOb.fundamento_legal,
        naturaleza: 'deduccion',
      });
    }
  }

  const descuentosAut = redondear(Math.max(0, input.descuentos_autorizados || 0), dec);
  if (descuentosAut > 0) {
    deducciones.push({
      concepto: 'Descuentos autorizados por el trabajador',
      monto: descuentosAut,
      formula: 'Deducción expresamente autorizada (límite legal Art. 154 LOTTT)',
      fundamento_legal: 'Art. 154 LOTTT',
      naturaleza: 'deduccion',
    });
  }

  const anticiposNom = redondear(Math.max(0, input.anticipos_nomina || 0), dec);
  if (anticiposNom > 0) {
    deducciones.push({
      concepto: 'Anticipo de nómina / préstamo',
      monto: anticiposNom,
      formula: 'Amortización de anticipo salarial',
      fundamento_legal: 'Art. 154 LOTTT',
      naturaleza: 'deduccion',
    });
  }

  const totalDeducciones = redondear(
    deducciones.reduce((acc, d) => acc + d.monto, 0),
    dec
  );
  const salarioNeto = redondear(Math.max(0, salarioBruto - totalDeducciones), dec);

  return {
    id: `nom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    trabajador_id: trabajador.id,
    trabajador_nombre: `${trabajador.nombres} ${trabajador.apellidos}`.trim(),
    trabajador_cedula: `${trabajador.nacionalidad}-${trabajador.cedula}`,
    cargo: trabajador.cargo,
    departamento: trabajador.departamento,
    tipo_periodo: input.tipo_periodo,
    fecha_inicio: input.fecha_inicio,
    fecha_fin: input.fecha_fin,
    moneda: salarios.moneda,
    asignaciones,
    deducciones,
    total_asignaciones_salariales: totalAsignacionesSalariales,
    total_beneficios_no_salariales: totalBeneficiosNoSalariales,
    salario_bruto: salarioBruto,
    total_deducciones: totalDeducciones,
    salario_neto: salarioNeto,
    aportes_patronales_estimados: redondear(ss.total_aporte_patronal * (factorPeriodoMensual || 1), dec),
    advertencias,
    generado_en: new Date().toISOString(),
    generado_por: generadoPor,
    version_parametros: versionMax,
  };
}

/**
 * 9. MÓDULO DE AUDITORÍA LABORAL AUTOMATIZADA (Crítico, Alto, Medio, Bajo)
 */
export function ejecutarAuditoriaLaboral(
  trabajadores: Trabajador[],
  nominas: ReciboNomina[],
  historialParametros: ParametroLegalItem[],
  empresaConfig: EmpresaConfig,
  fechaCorteISO: string = formatearFechaISO(new Date())
): InformeAuditoriaLaboral {
  const hallazgos: HallazgoAuditoria[] = [];
  const activos = trabajadores.filter((t) => t.estado_laboral !== 'retirado');
  const { valores: params } = resolverParametrosEnFecha(historialParametros, fechaCorteISO);
  const tasa = empresaConfig.tasa_cambio_aplicable || params.tasa_bcv_referencial;

  for (const t of activos) {
    const nombre = `${t.nombres} ${t.apellidos}`.trim();
    const salarios = calcularSalarios(t, historialParametros, empresaConfig, fechaCorteISO);
    const prest = calcularPrestacionesSociales(t, historialParametros, empresaConfig, fechaCorteISO);
    const vac = calcularVacaciones(t, historialParametros, empresaConfig, fechaCorteISO);
    const util = calcularUtilidades(t, historialParametros, empresaConfig, fechaCorteISO);

    const smEnMoneda = convertirDesdeVES(params.salario_minimo_mensual, salarios.moneda, tasa);
    if (salarios.salario_normal_mensual < smEnMoneda) {
      hallazgos.push({
        id: `aud-sm-${t.id}`,
        severidad: 'critico',
        modulo: 'Salarios',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: 'Salario normal inferior al salario mínimo legal',
        descripcion: `El salario normal mensual (${salarios.salario_normal_mensual} ${salarios.moneda}) está por debajo del salario mínimo oficial (${redondear(smEnMoneda, 2)} ${salarios.moneda}).`,
        impacto_economico_estimado: redondear(smEnMoneda - salarios.salario_normal_mensual, 2),
        moneda: salarios.moneda,
        fundamento_legal: 'Art. 91 CRBV · Art. 99 LOTTT · Decreto N.º 4.653',
        recomendacion: 'Ajustar inmediatamente el salario básico y recalcular diferencias retroactivas.',
      });
    }

    if (vac.periodos_vencidos > 2) {
      hallazgos.push({
        id: `aud-vac-crit-${t.id}`,
        severidad: 'critico',
        modulo: 'Vacaciones',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: `${vac.periodos_vencidos} períodos vacacionales vencidos acumulados`,
        descripcion: `El trabajador acumula ${vac.dias_disponibles_pendientes} días hábiles sin disfrutar en ${vac.periodos_vencidos} períodos vencidos, superando el máximo de 2 períodos acumulables.`,
        impacto_economico_estimado: redondear(
          vac.monto_salario_vacaciones_pendientes + vac.monto_bono_vacacional_pendiente,
          2
        ),
        moneda: vac.moneda,
        fundamento_legal: 'Arts. 190, 192 y 199 LOTTT',
        recomendacion: 'Programar el disfrute obligatorio de vacaciones y cancelar el bono vacacional pendiente al salario normal vigente.',
      });
    } else if (vac.periodos_vencidos >= 1) {
      hallazgos.push({
        id: `aud-vac-alto-${t.id}`,
        severidad: 'alto',
        modulo: 'Vacaciones',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: `${vac.periodos_vencidos} período(s) de vacaciones pendiente(s) de disfrute`,
        descripcion: `Existen ${vac.dias_disponibles_pendientes} días hábiles y bono vacacional pendiente por otorgar.`,
        impacto_economico_estimado: redondear(
          vac.monto_salario_vacaciones_pendientes + vac.monto_bono_vacacional_pendiente,
          2
        ),
        moneda: vac.moneda,
        fundamento_legal: 'Arts. 190 y 192 LOTTT',
        recomendacion: 'Acordar calendario de disfrute con el trabajador y emitir constancia formal.',
      });
    }

    if (prest.intereses_pendientes > 0 && prest.antiguedad.anios >= 1 && !t.capitalizar_intereses_prestaciones) {
      hallazgos.push({
        id: `aud-int-${t.id}`,
        severidad: 'alto',
        modulo: 'Prestaciones Sociales',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: 'Intereses anuales de prestaciones sociales pendientes de pago',
        descripcion: `Se acumulan ${prest.intereses_pendientes} ${prest.moneda} en intereses sobre garantía sin pago anual ni autorización escrita de capitalización.`,
        impacto_economico_estimado: prest.intereses_pendientes,
        moneda: prest.moneda,
        fundamento_legal: 'Art. 143 LOTTT',
        recomendacion: 'Efectuar el pago anual de intereses o recabar autorización escrita del trabajador para su capitalización.',
      });
    }

    const trimSinDeposito = prest.trimestres.filter((tr) => !tr.depositado).length;
    if (trimSinDeposito > 0) {
      hallazgos.push({
        id: `aud-dep-${t.id}`,
        severidad: 'medio',
        modulo: 'Prestaciones Sociales',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: `${trimSinDeposito} trimestre(s) de garantía sin constancia de depósito`,
        descripcion: `No consta registro de depósito o acreditación contable para ${trimSinDeposito} de ${prest.trimestres.length} trimestres causados.`,
        impacto_economico_estimado: prest.garantia_acumulada_total,
        moneda: prest.moneda,
        fundamento_legal: 'Art. 142 literal a y Art. 143 LOTTT',
        recomendacion: 'Registrar la acreditación en contabilidad de la empresa o fideicomiso bancario y entregar informe trimestral al trabajador.',
      });
    }

    if (prest.anticipos_total > prest.limite_anticipo_75_pct && prest.garantia_acumulada_total > 0) {
      hallazgos.push({
        id: `aud-ant-${t.id}`,
        severidad: 'alto',
        modulo: 'Prestaciones Sociales',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: 'Anticipos de prestaciones superan el tope legal del 75%',
        descripcion: `Anticipos otorgados (${prest.anticipos_total}) exceden el 75% de la garantía (${prest.limite_anticipo_75_pct}).`,
        impacto_economico_estimado: redondear(prest.anticipos_total - prest.limite_anticipo_75_pct, 2),
        moneda: prest.moneda,
        fundamento_legal: 'Art. 144 LOTTT',
        recomendacion: 'Suspender nuevos anticipos hasta recuperar cobertura del 75% y documentar el soporte legal.',
      });
    }

    if (t.cestaticket_mensual <= 0) {
      const cestaRef = convertirDesdeUSD(params.cestaticket_mensual_usd, salarios.moneda, tasa);
      hallazgos.push({
        id: `aud-cesta-${t.id}`,
        severidad: 'alto',
        modulo: 'Beneficios Legales',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: 'Beneficio de Cestaticket Socialista en cero',
        descripcion: `No se registra monto de Cestaticket Socialista (referencia vigente: US$ ${params.cestaticket_mensual_usd}/mes).`,
        impacto_economico_estimado: redondear(cestaRef, 2),
        moneda: salarios.moneda,
        fundamento_legal: 'Ley del Cestaticket Socialista para los Trabajadores y Trabajadoras',
        recomendacion: 'Incorporar el pago mensual de alimentación o documentar su otorgamiento en comedor/especie.',
      });
    }

    if (!t.contacto_emergencia_nombre || !t.correo || !t.direccion) {
      hallazgos.push({
        id: `aud-exp-${t.id}`,
        severidad: 'bajo',
        modulo: 'Expediente Laboral',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: 'Expediente digital con datos de contacto incompletos',
        descripcion: 'Faltan campos de dirección, correo electrónico o contacto de emergencia.',
        fundamento_legal: 'LOPCYMAT y buenas prácticas de administración de personal',
        recomendacion: 'Actualizar el expediente individual del trabajador.',
      });
    }

    const mesActual = parseFechaISO(fechaCorteISO).getUTCMonth() + 1;
    if (mesActual === 12 && util.anticipos_y_pagos_previos <= 0 && util.saldo_neto_a_pagar > 0) {
      hallazgos.push({
        id: `aud-util-${t.id}`,
        severidad: 'alto',
        modulo: 'Utilidades',
        trabajador_id: t.id,
        trabajador_nombre: nombre,
        titulo: 'Bonificación de fin de año / utilidades pendiente en diciembre',
        descripcion: `A la fecha no consta pago de anticipo de utilidades del ejercicio ${util.anio_fiscal}.`,
        impacto_economico_estimado: util.saldo_neto_a_pagar,
        moneda: util.moneda,
        fundamento_legal: 'Art. 132 LOTTT (pago dentro de los primeros 15 días de diciembre)',
        recomendacion: 'Procesar el pago de bonificación de fin de año de al menos 30 días de salario.',
      });
    }
  }

  if (activos.length > 0 && nominas.length === 0) {
    hallazgos.push({
      id: 'aud-nom-vacia',
      severidad: 'medio',
      modulo: 'Nómina y Recibos',
      titulo: 'Sin recibos de nómina generados en el historial del sistema',
      descripcion: `Existen ${activos.length} trabajador(es) activo(s) sin recibos de pago emitidos para respaldo documental.`,
      fundamento_legal: 'Art. 106 LOTTT (obligación de entregar recibo de pago detallado)',
      recomendacion: 'Generar y archivar los recibos de pago periódicos desde el módulo de Nómina.',
    });
  }

  const parPendientes = historialParametros.filter(
    (p) => p.estado === 'pendiente_confirmar' && p.fecha_vigencia_fin === null
  );
  if (parPendientes.length > 0) {
    hallazgos.push({
      id: 'aud-param-pend',
      severidad: 'bajo',
      modulo: 'Parámetros Legales',
      titulo: `${parPendientes.length} parámetro(s) variable(s) pendiente(s) de confirmar`,
      descripcion: `Verifique con el último boletín oficial: ${parPendientes.map((p) => p.etiqueta).join(', ')}.`,
      fundamento_legal: 'Art. 143 LOTTT y publicaciones mensuales del BCV / Ejecutivo',
      recomendacion: 'Revisar la pestaña Configuración → Parámetros Legales al inicio de cada mes.',
    });
  }

  const resumenSeveridad: Record<SeveridadAuditoria, number> = {
    critico: 0,
    alto: 0,
    medio: 0,
    bajo: 0,
  };
  for (const h of hallazgos) {
    resumenSeveridad[h.severidad] += 1;
  }

  const ordenSev: Record<SeveridadAuditoria, number> = { critico: 0, alto: 1, medio: 2, bajo: 3 };
  hallazgos.sort((a, b) => ordenSev[a.severidad] - ordenSev[b.severidad]);

  return {
    fecha_ejecucion: fechaCorteISO,
    total_trabajadores_evaluados: activos.length,
    resumen_severidad: resumenSeveridad,
    hallazgos,
  };
}
