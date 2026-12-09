/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Calculadores Complementarios de Legislación Laboral Venezolana.
 * Funciones puras y auditables sustentadas en la LOTTT (G.O. 6.076),
 * Ley del Seguro Social (LSS), LOPCYMAT y Decreto de Cestaticket Socialista.
 */

import type {
  ConceptoCalculoDetalle,
  EmpresaConfig,
  ParametroLegalItem,
  TipoJornada,
  Trabajador,
} from './types';
import {
  calcularAntiguedad,
  calcularPrestacionesSociales,
  calcularSalarios,
  formatearFechaISO,
  horasPorJornada,
  parseFechaISO,
  redondear,
} from './calculationEngine';
import { resolverParametrosEnFecha } from './legalFramework';

// ============================================================================
// 1. HORAS EXTRAS, BONO NOCTURNO, FERIADOS Y JORNADA LABORAL (Arts. 117–120, 173 LOTTT)
// ============================================================================

export interface InputHorasExtrasJornada {
  horas_extras_diurnas: number;
  horas_extras_nocturnas: number;
  horas_nocturnas_ordinarias: number;
  dias_feriados_trabajados: number;
  dias_descanso_trabajados: number;
  dias_inasistencia_injustificada: number;
  comisiones_adicionales?: number;
  bonos_salariales_adicionales?: number;
}

export interface ResultadoHorasExtrasJornada {
  moneda: 'VES' | 'USD';
  jornada: TipoJornada;
  horas_diarias_jornada: number;
  limite_semanal_horas: number;
  salario_normal_diario: number;
  salario_por_hora: number;
  valor_hora_extra_diurna: number;
  valor_hora_extra_nocturna: number;
  valor_recargo_hora_nocturna: number;
  monto_horas_extras_diurnas: number;
  monto_horas_extras_nocturnas: number;
  monto_bono_nocturno: number;
  monto_feriados_trabajados: number;
  monto_descansos_trabajados: number;
  descuento_inasistencias: number;
  total_recargos_y_asignaciones: number;
  total_neto_conceptos: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export function calcularHorasExtrasYJornada(
  trabajador: Trabajador,
  parametros: ParametroLegalItem[],
  empresa: EmpresaConfig,
  input: InputHorasExtrasJornada,
  fechaCorteISO: string = formatearFechaISO(new Date())
): ResultadoHorasExtrasJornada {
  const dec = empresa.decimales_redondeo || 2;
  const { valores: params } = resolverParametrosEnFecha(parametros, fechaCorteISO);
  const sal = calcularSalarios(trabajador, parametros, empresa, fechaCorteISO);

  const horasDiarias = horasPorJornada(trabajador.jornada);
  const limiteSemanal = trabajador.jornada === 'nocturna' ? 35 : trabajador.jornada === 'mixta' ? 37.5 : 40;

  const pctExtra = params.recargo_hora_extra_pct / 100; // 0.50 (Art. 118)
  const pctNocturno = params.recargo_nocturno_pct / 100; // 0.30 (Art. 117)
  // Art. 120 LOTTT: trabajo en feriado/descanso = 100% del día laborado + 50% recargo = 150% adicional al salario mensual
  const factorFeriado = 1 + params.recargo_feriado_pct / 100; // 1.50

  const valorHoraExtraDiurna = redondear(sal.salario_por_hora * (1 + pctExtra), dec);
  // Hora extra nocturna: hora base × (1 + 30% nocturno) × (1 + 50% extra) = 1.95× (Arts. 117 y 118 LOTTT)
  const valorHoraExtraNocturna = redondear(sal.salario_por_hora * (1 + pctNocturno) * (1 + pctExtra), dec);
  const valorRecargoHoraNocturna = redondear(sal.salario_por_hora * pctNocturno, dec);

  const hED = Math.max(0, Number(input.horas_extras_diurnas) || 0);
  const hEN = Math.max(0, Number(input.horas_extras_nocturnas) || 0);
  const hNoc = Math.max(0, Number(input.horas_nocturnas_ordinarias) || 0);
  const dFer = Math.max(0, Number(input.dias_feriados_trabajados) || 0);
  const dDesc = Math.max(0, Number(input.dias_descanso_trabajados) || 0);
  const dInas = Math.max(0, Number(input.dias_inasistencia_injustificada) || 0);
  const comAdic = Math.max(0, Number(input.comisiones_adicionales) || 0);
  const bonosAdic = Math.max(0, Number(input.bonos_salariales_adicionales) || 0);

  const montoED = redondear(hED * valorHoraExtraDiurna, dec);
  const montoEN = redondear(hEN * valorHoraExtraNocturna, dec);
  const montoNoc = redondear(hNoc * valorRecargoHoraNocturna, dec);
  const montoFer = redondear(dFer * sal.salario_normal_diario * factorFeriado, dec);
  const montoDesc = redondear(dDesc * sal.salario_normal_diario * factorFeriado, dec);
  const descInas = redondear(dInas * sal.salario_normal_diario, dec);

  const desglose: ConceptoCalculoDetalle[] = [];
  const advertencias: string[] = [];

  if (hED > 0) {
    desglose.push({
      concepto: 'Horas extraordinarias diurnas (+50%)',
      cantidad: `${hED} h`,
      base_aplicada: `${sal.salario_por_hora} ${sal.moneda}/h`,
      formula: `${hED} h × (${sal.salario_por_hora} × 1,50) = ${hED} × ${valorHoraExtraDiurna}`,
      monto: montoED,
      fundamento_legal: 'Art. 118 LOTTT (recargo mínimo 50% sobre hora ordinaria)',
      naturaleza: 'asignacion',
    });
  }

  if (hEN > 0) {
    desglose.push({
      concepto: 'Horas extraordinarias nocturnas (+30% nocturno + 50% extra)',
      cantidad: `${hEN} h`,
      base_aplicada: `${sal.salario_por_hora} ${sal.moneda}/h`,
      formula: `${hEN} h × (${sal.salario_por_hora} × 1,30 × 1,50) = ${hEN} × ${valorHoraExtraNocturna}`,
      monto: montoEN,
      fundamento_legal: 'Arts. 117 y 118 LOTTT (acumulación de recargo nocturno y extraordinario)',
      naturaleza: 'asignacion',
    });
  }

  if (hNoc > 0) {
    desglose.push({
      concepto: 'Bono nocturno ordinario (+30%)',
      cantidad: `${hNoc} h`,
      base_aplicada: `${sal.salario_por_hora} ${sal.moneda}/h`,
      formula: `${hNoc} h × (${sal.salario_por_hora} × 30%) = ${hNoc} × ${valorRecargoHoraNocturna}`,
      monto: montoNoc,
      fundamento_legal: 'Art. 117 LOTTT (jornada entre 7:00 p.m. y 5:00 a.m.)',
      naturaleza: 'asignacion',
    });
  }

  if (dFer > 0) {
    desglose.push({
      concepto: 'Recargo por días feriados trabajados (+150%)',
      cantidad: `${dFer} día(s)`,
      base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
      formula: `${dFer} × ${sal.salario_normal_diario} × 150%`,
      monto: montoFer,
      fundamento_legal: 'Art. 120 LOTTT (recargo adicional del 50% sobre el día trabajado = 150% adicional al salario mensual)',
      naturaleza: 'asignacion',
    });
  }

  if (dDesc > 0) {
    desglose.push({
      concepto: 'Recargo por días de descanso trabajados (+150%)',
      cantidad: `${dDesc} día(s)`,
      base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
      formula: `${dDesc} × ${sal.salario_normal_diario} × 150%`,
      monto: montoDesc,
      fundamento_legal: 'Arts. 120 y 188 LOTTT (recargo 150% + derecho a día de descanso compensatorio remunerado)',
      naturaleza: 'asignacion',
    });
    advertencias.push(
      'Art. 188 LOTTT: además del recargo monetario del 150%, el trabajador que labore en su día de descanso tiene derecho a un día de descanso compensatorio remunerado en la semana siguiente.'
    );
  }

  if (comAdic > 0) {
    desglose.push({
      concepto: 'Comisiones salariales del período',
      cantidad: 'Monto ingresado',
      base_aplicada: 'Salario variable',
      formula: 'Monto directo de comisiones devengadas',
      monto: comAdic,
      fundamento_legal: 'Art. 104 LOTTT (remuneración variable salarial)',
      naturaleza: 'asignacion',
    });
  }

  if (bonosAdic > 0) {
    desglose.push({
      concepto: 'Bonificaciones salariales del período',
      cantidad: 'Monto ingresado',
      base_aplicada: 'Salario normal',
      formula: 'Monto directo de bonificaciones salariales',
      monto: bonosAdic,
      fundamento_legal: 'Art. 104 LOTTT (bonificaciones de carácter salarial)',
      naturaleza: 'asignacion',
    });
  }

  if (dInas > 0) {
    desglose.push({
      concepto: 'Descuento por inasistencias injustificadas',
      cantidad: `${dInas} día(s)`,
      base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
      formula: `${dInas} × ${sal.salario_normal_diario}`,
      monto: descInas,
      fundamento_legal: 'Art. 119 LOTTT (pérdida de remuneración por ausencia injustificada)',
      naturaleza: 'deduccion',
    });
  }

  if (hED + hEN > 10) {
    advertencias.push(
      `Art. 178 LOTTT: el límite legal de horas extraordinarias es de 10 horas semanales y 100 horas anuales. Se introdujeron ${hED + hEN} horas extraordinarias.`
    );
  }

  if (trabajador.jornada === 'mixta') {
    advertencias.push(
      'Art. 173 LOTTT: la jornada mixta no puede exceder de 7,5 horas diarias ni 37,5 horas semanales; si supera 4 horas nocturnas se considera jornada nocturna (7h/día, 35h/sem).'
    );
  }

  const totalAsignaciones = redondear(montoED + montoEN + montoNoc + montoFer + montoDesc + comAdic + bonosAdic, dec);
  const totalNeto = redondear(Math.max(0, totalAsignaciones - descInas), dec);

  return {
    moneda: sal.moneda,
    jornada: trabajador.jornada,
    horas_diarias_jornada: horasDiarias,
    limite_semanal_horas: limiteSemanal,
    salario_normal_diario: sal.salario_normal_diario,
    salario_por_hora: sal.salario_por_hora,
    valor_hora_extra_diurna: valorHoraExtraDiurna,
    valor_hora_extra_nocturna: valorHoraExtraNocturna,
    valor_recargo_hora_nocturna: valorRecargoHoraNocturna,
    monto_horas_extras_diurnas: montoED,
    monto_horas_extras_nocturnas: montoEN,
    monto_bono_nocturno: montoNoc,
    monto_feriados_trabajados: montoFer,
    monto_descansos_trabajados: montoDesc,
    descuento_inasistencias: descInas,
    total_recargos_y_asignaciones: totalAsignaciones,
    total_neto_conceptos: totalNeto,
    desglose,
    advertencias,
  };
}

// ============================================================================
// 2. INDEMNIZACIONES ESPECIALES (Art. 92, Art. 83 Contrato Determinado, Art. 142.f)
// ============================================================================

export type TipoIndemnizacionEspecial =
  | 'despido_injustificado_art_92'
  | 'contrato_tiempo_determinado_art_83'
  | 'relacion_menor_tres_meses_art_142f';

export interface ResultadoIndemnizacionEspecial {
  tipo: TipoIndemnizacionEspecial;
  titulo: string;
  moneda: 'VES' | 'USD';
  base_calculo: string;
  dias_o_meses_considerados: string;
  monto_total: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export function calcularIndemnizacionEspecial(
  trabajador: Trabajador,
  parametros: ParametroLegalItem[],
  empresa: EmpresaConfig,
  tipo: TipoIndemnizacionEspecial,
  fechaCorteISO: string,
  fechaVencimientoContratoISO?: string
): ResultadoIndemnizacionEspecial {
  const dec = empresa.decimales_redondeo || 2;
  const sal = calcularSalarios(trabajador, parametros, empresa, fechaCorteISO);
  const ant = calcularAntiguedad(trabajador.fecha_ingreso, fechaCorteISO);
  const desglose: ConceptoCalculoDetalle[] = [];
  const advertencias: string[] = [];

  if (tipo === 'despido_injustificado_art_92') {
    const prest = calcularPrestacionesSociales(trabajador, parametros, empresa, fechaCorteISO);
    const monto = prest.monto_bruto_prestaciones;
    desglose.push({
      concepto: 'Prestaciones sociales determinantes (base Art. 92)',
      cantidad: prest.metodo_aplicable === 'retroactivo_art_142c'
        ? `${prest.calculo_retroactivo_dias} días (retroactivo)`
        : `${prest.total_dias_garantia + prest.total_dias_adicionales} días (garantía)`,
      base_aplicada: `${prest.ultimo_salario_integral_diario} ${sal.moneda}/día integral`,
      formula: 'Monto equivalente al total que corresponda por prestaciones sociales (Art. 142)',
      monto,
      fundamento_legal: 'Art. 92 LOTTT (indemnización por despido sin causa justificada o retiro justificado)',
      naturaleza: 'asignacion',
    });
    advertencias.push(
      'Art. 92 LOTTT: la indemnización equivale al monto de las prestaciones sociales y solo procede si el trabajador acepta el despido injustificado (en lugar de solicitar reenganche) o se retira justificadamente.'
    );
    return {
      tipo,
      titulo: 'Indemnización por Despido Injustificado o Retiro Justificado (Art. 92 LOTTT)',
      moneda: sal.moneda,
      base_calculo: `Prestaciones sociales definitivas (${prest.metodo_aplicable})`,
      dias_o_meses_considerados: ant.texto,
      monto_total: monto,
      desglose,
      advertencias,
    };
  }

  if (tipo === 'contrato_tiempo_determinado_art_83') {
    const fin = parseFechaISO(fechaVencimientoContratoISO || fechaCorteISO);
    const corte = parseFechaISO(fechaCorteISO);
    const diasRestantes = Math.max(0, Math.floor((fin.getTime() - corte.getTime()) / 86_400_000));
    const monto = redondear(diasRestantes * sal.salario_normal_diario, dec);

    desglose.push({
      concepto: 'Daños y perjuicios por ruptura anticipada de contrato a tiempo determinado',
      cantidad: `${diasRestantes} días restantes`,
      base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día normal`,
      formula: `${diasRestantes} días hasta vencimiento (${fechaVencimientoContratoISO || fechaCorteISO}) × ${sal.salario_normal_diario}`,
      monto,
      fundamento_legal: 'Art. 83 LOTTT (salarios dejados de percibir hasta la conclusión convenida del contrato)',
      naturaleza: 'asignacion',
    });

    if (diasRestantes === 0) {
      advertencias.push('Indique una fecha de vencimiento del contrato posterior a la fecha de egreso/corte para calcular los días restantes.');
    } else {
      advertencias.push('Art. 83 LOTTT: en contratos a tiempo determinado u obra determinada, el despido injustificado antes del término obliga al pago de daños y perjuicios equivalentes a los salarios hasta el vencimiento pactado.');
    }

    return {
      tipo,
      titulo: 'Indemnización por Ruptura Anticipada de Contrato a Tiempo Determinado (Art. 83 LOTTT)',
      moneda: sal.moneda,
      base_calculo: `${sal.salario_normal_diario} ${sal.moneda}/día (salario normal diario)`,
      dias_o_meses_considerados: `${diasRestantes} días restantes hasta vencimiento`,
      monto_total: monto,
      desglose,
      advertencias,
    };
  }

  // Relación laboral menor a 3 meses (Art. 142 literal f)
  const mesesOFraccion = ant.dias_totales > 0 ? Math.min(3, Math.max(1, Math.ceil(ant.dias_totales / 30))) : 0;
  const diasPrestacion = mesesOFraccion * 5;
  const monto = redondear(diasPrestacion * sal.salario_base_prestaciones_diario, dec);

  desglose.push({
    concepto: 'Prestaciones por relación laboral menor a tres (3) meses',
    cantidad: `${diasPrestacion} días (${mesesOFraccion} mes/fracción × 5 días)`,
    base_aplicada: `${sal.salario_base_prestaciones_diario} ${sal.moneda}/día integral`,
    formula: `${mesesOFraccion} mes(es) o fracción × 5 días × ${sal.salario_base_prestaciones_diario}`,
    monto,
    fundamento_legal: 'Art. 142 literal f) LOTTT',
    naturaleza: 'asignacion',
  });

  if (ant.anios > 0 || ant.meses >= 3) {
    advertencias.push(
      `Nota: la antigüedad del trabajador (${ant.texto}) es de 3 meses o superior; en ese caso aplica el régimen ordinario del Art. 142 literales a–d (use el calculador de Prestaciones Sociales).`
    );
  }

  return {
    tipo,
    titulo: 'Prestaciones en Relación Laboral Menor a 3 Meses (Art. 142 literal f LOTTT)',
    moneda: sal.moneda,
    base_calculo: `${sal.salario_base_prestaciones_diario} ${sal.moneda}/día integral`,
    dias_o_meses_considerados: `${mesesOFraccion} mes(es) o fracción (${diasPrestacion} días)`,
    monto_total: monto,
    desglose,
    advertencias,
  };
}

// ============================================================================
// 3. PERMISOS, REPOSOS, MATERNIDAD Y PATERNIDAD (Arts. 335–339 LOTTT, Art. 9 LSS)
// ============================================================================

export type TipoPermisoCalculo =
  | 'maternidad'
  | 'paternidad'
  | 'reposo_enfermedad_comun'
  | 'accidente_enfermedad_ocupacional';

export interface ResultadoPermisoReposo {
  tipo: TipoPermisoCalculo;
  titulo: string;
  moneda: 'VES' | 'USD';
  dias_totales: number;
  dias_cargo_patrono: number;
  dias_cargo_ivss: number;
  monto_estimado_patrono: number;
  monto_estimado_ivss: number;
  monto_total_referencial: number;
  fecha_fin_estimada: string;
  fecha_fin_inamovilidad?: string;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export function calcularPermisoOReposo(
  trabajador: Trabajador,
  parametros: ParametroLegalItem[],
  empresa: EmpresaConfig,
  tipo: TipoPermisoCalculo,
  fechaInicioISO: string,
  diasReposoInput: number = 10
): ResultadoPermisoReposo {
  const dec = empresa.decimales_redondeo || 2;
  const sal = calcularSalarios(trabajador, parametros, empresa, fechaInicioISO);
  const inicio = parseFechaISO(fechaInicioISO);

  const sumarDias = (d: Date, n: number) =>
    formatearFechaISO(new Date(d.getTime() + Math.max(0, n - 1) * 86_400_000));
  const sumarAnios = (d: Date, anios: number) =>
    formatearFechaISO(new Date(Date.UTC(d.getUTCFullYear() + anios, d.getUTCMonth(), d.getUTCDate())));

  if (tipo === 'maternidad') {
    const diasPre = 42; // 6 semanas
    const diasPost = 140; // 20 semanas
    const totalDias = diasPre + diasPost; // 182 días (26 semanas)
    const montoRef = redondear(totalDias * sal.salario_normal_diario, dec);
    const fechaFin = sumarDias(inicio, totalDias);
    const fechaPartoEst = new Date(inicio.getTime() + diasPre * 86_400_000);
    const finInamovilidad = sumarAnios(fechaPartoEst, 2);

    return {
      tipo,
      titulo: 'Descanso Pre y Postnatal por Maternidad (Art. 336 LOTTT)',
      moneda: sal.moneda,
      dias_totales: totalDias,
      dias_cargo_patrono: 0,
      dias_cargo_ivss: totalDias,
      monto_estimado_patrono: 0,
      monto_estimado_ivss: montoRef,
      monto_total_referencial: montoRef,
      fecha_fin_estimada: fechaFin,
      fecha_fin_inamovilidad: finInamovilidad,
      desglose: [
        {
          concepto: 'Descanso prenatal (6 semanas)',
          cantidad: '42 días continuos',
          base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
          formula: '6 semanas × 7 días = 42 días',
          monto: redondear(diasPre * sal.salario_normal_diario, dec),
          fundamento_legal: 'Art. 336 LOTTT',
          naturaleza: 'informativo',
        },
        {
          concepto: 'Descanso postnatal (20 semanas)',
          cantidad: '140 días continuos',
          base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
          formula: '20 semanas × 7 días = 140 días',
          monto: redondear(diasPost * sal.salario_normal_diario, dec),
          fundamento_legal: 'Art. 336 LOTTT',
          naturaleza: 'informativo',
        },
      ],
      advertencias: [
        `Fuero maternal (Arts. 335 y 420 LOTTT): protección de inamovilidad desde el inicio del embarazo hasta dos (2) años después del parto (fecha referencial: ${finInamovilidad}).`,
        'Art. 11 Ley del Seguro Social: la indemnización diaria por maternidad corresponde al IVSS (equivalente al salario de cotización); el tiempo de descanso computa íntegramente para antigüedad, prestaciones y vacaciones (Art. 341 LOTTT).',
      ],
    };
  }

  if (tipo === 'paternidad') {
    const totalDias = 14;
    const montoRef = redondear(totalDias * sal.salario_normal_diario, dec);
    const fechaFin = sumarDias(inicio, totalDias);
    const finInamovilidad = sumarAnios(inicio, 2);

    return {
      tipo,
      titulo: 'Licencia de Paternidad Remunerada (Art. 339 LOTTT)',
      moneda: sal.moneda,
      dias_totales: totalDias,
      dias_cargo_patrono: totalDias,
      dias_cargo_ivss: 0,
      monto_estimado_patrono: montoRef,
      monto_estimado_ivss: 0,
      monto_total_referencial: montoRef,
      fecha_fin_estimada: fechaFin,
      fecha_fin_inamovilidad: finInamovilidad,
      desglose: [
        {
          concepto: 'Permiso remunerado de paternidad',
          cantidad: '14 días continuos',
          base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
          formula: `14 días × ${sal.salario_normal_diario}`,
          monto: montoRef,
          fundamento_legal: 'Art. 339 LOTTT y Ley para Protección de las Familias',
          naturaleza: 'asignacion',
        },
      ],
      advertencias: [
        `Fuero paternal (Arts. 339 y 420 LOTTT): inamovilidad laboral desde la concepción hasta dos (2) años después del nacimiento (referencia: ${finInamovilidad}). En partos múltiples el permiso se extiende a 21 días continuos.`,
      ],
    };
  }

  if (tipo === 'accidente_enfermedad_ocupacional') {
    const dias = Math.max(1, Math.floor(diasReposoInput) || 1);
    const montoTotal = redondear(dias * sal.salario_normal_diario, dec);
    return {
      tipo,
      titulo: 'Reposo por Accidente de Trabajo o Enfermedad Ocupacional (LOPCYMAT)',
      moneda: sal.moneda,
      dias_totales: dias,
      dias_cargo_patrono: Math.min(3, dias),
      dias_cargo_ivss: Math.max(0, dias - 3),
      monto_estimado_patrono: redondear(Math.min(3, dias) * sal.salario_normal_diario, dec),
      monto_estimado_ivss: redondear(Math.max(0, dias - 3) * sal.salario_normal_diario, dec),
      monto_total_referencial: montoTotal,
      fecha_fin_estimada: sumarDias(inicio, dias),
      desglose: [
        {
          concepto: 'Prestación dineraria por discapacidad temporal (100% salario)',
          cantidad: `${dias} días continuos`,
          base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
          formula: `${dias} días × ${sal.salario_normal_diario} (100% del salario de referencia)`,
          monto: montoTotal,
          fundamento_legal: 'Art. 79 LOPCYMAT (100% del salario de referencia durante discapacidad temporal)',
          naturaleza: 'informativo',
        },
      ],
      advertencias: [
        'Art. 79 LOPCYMAT: los primeros 3 días son cancelados directamente por el empleador y a partir del 4to día corresponde la prestación del 100% del salario de referencia por la Seguridad Social. Requiere declaración ante INPSASEL.',
      ],
    };
  }

  // Reposo por enfermedad común (IVSS Art. 9 LSS)
  const dias = Math.max(1, Math.floor(diasReposoInput) || 1);
  const diasPatrono = Math.min(3, dias);
  const diasIvss = Math.max(0, dias - 3);
  const montoPatrono = redondear(diasPatrono * sal.salario_normal_diario, dec);
  const porcentajeIvss = 2 / 3; // 66,67% referencial Art. 9 LSS / Art. 141 RLSS
  const montoIvss = redondear(diasIvss * sal.salario_normal_diario * porcentajeIvss, dec);
  const totalRef = redondear(montoPatrono + montoIvss, dec);

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: 'Primeros 3 días de reposo (a cargo del patrono — 100%)',
      cantidad: `${diasPatrono} día(s)`,
      base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
      formula: `${diasPatrono} × ${sal.salario_normal_diario}`,
      monto: montoPatrono,
      fundamento_legal: 'Art. 9 Ley del Seguro Social · Art. 73 LOTTT (suspensión de la relación)',
      naturaleza: 'asignacion',
    },
  ];

  if (diasIvss > 0) {
    desglose.push({
      concepto: 'Días a partir del 4to día (indemnización diaria IVSS — 66,67% ref.)',
      cantidad: `${diasIvss} día(s)`,
      base_aplicada: `${sal.salario_normal_diario} ${sal.moneda}/día`,
      formula: `${diasIvss} × ${sal.salario_normal_diario} × 66,67%`,
      monto: montoIvss,
      fundamento_legal: 'Art. 9 Ley del Seguro Social · Art. 141 Reglamento LSS (sujeto a tope salarial IVSS)',
      naturaleza: 'informativo',
    });
  }

  return {
    tipo,
    titulo: 'Reposo Médico por Enfermedad o Accidente Común (Art. 9 LSS / Art. 73 LOTTT)',
    moneda: sal.moneda,
    dias_totales: dias,
    dias_cargo_patrono: diasPatrono,
    dias_cargo_ivss: diasIvss,
    monto_estimado_patrono: montoPatrono,
    monto_estimado_ivss: montoIvss,
    monto_total_referencial: totalRef,
    fecha_fin_estimada: sumarDias(inicio, dias),
    desglose,
    advertencias: [
      'La indemnización diaria del IVSS (66,67% desde el 4to día) se liquida sobre el salario de cotización registrado en el IVSS (sujeto al tope legal de 5 salarios mínimos). Muchos patronos complementan voluntariamente el 33,33% restante según contrato o convención colectiva.',
      'Art. 73 LOTTT: durante la suspensión por enfermedad, el tiempo sigue computándose para la antigüedad del trabajador.',
    ],
  };
}

// ============================================================================
// 4. CESTATICKET SOCIALISTA Y PRORRATEO POR INASISTENCIAS
// ============================================================================

export interface ResultadoCestaticket {
  moneda: 'VES' | 'USD';
  monto_mensual_completo: number;
  valor_diario: number;
  dias_inasistencia_injustificada: number;
  descuento_inasistencias: number;
  monto_neto_a_pagar: number;
  equivalente_referencial_otra_moneda: number;
  otra_moneda: 'VES' | 'USD';
  tasa_bcv_usada: number;
  desglose: ConceptoCalculoDetalle[];
  advertencias: string[];
}

export function calcularCestaticketSocialista(
  montoMensual: number,
  moneda: 'VES' | 'USD',
  tasaBcv: number,
  diasInasistenciaInjustificada: number = 0,
  dec: 2 | 4 = 2
): ResultadoCestaticket {
  const mensual = Math.max(0, Number(montoMensual) || 0);
  const diasInas = Math.min(30, Math.max(0, Math.floor(diasInasistenciaInjustificada) || 0));
  const valorDiario = redondear(mensual / 30, dec);
  const descuento = redondear(valorDiario * diasInas, dec);
  const neto = redondear(Math.max(0, mensual - descuento), dec);
  const tasa = tasaBcv > 0 ? tasaBcv : 45;
  const otraMoneda: 'VES' | 'USD' = moneda === 'VES' ? 'USD' : 'VES';
  const equiv = moneda === 'VES' ? redondear(neto / tasa, dec) : redondear(neto * tasa, dec);

  const desglose: ConceptoCalculoDetalle[] = [
    {
      concepto: 'Cestaticket Socialista mensual completo',
      cantidad: '30 días',
      base_aplicada: `${valorDiario} ${moneda}/día`,
      formula: 'Beneficio de alimentación mensual (Decreto de Cestaticket Socialista)',
      monto: mensual,
      fundamento_legal: 'Ley del Cestaticket Socialista · Decreto de ajuste del Ingreso Mínimo Integral',
      naturaleza: 'asignacion',
    },
  ];

  if (diasInas > 0) {
    desglose.push({
      concepto: 'Descuento por inasistencias injustificadas',
      cantidad: `${diasInas} día(s)`,
      base_aplicada: `${valorDiario} ${moneda}/día`,
      formula: `${diasInas} × (${mensual} / 30)`,
      monto: descuento,
      fundamento_legal: 'Art. 6 Decreto con Rango, Valor y Fuerza de Ley del Cestaticket Socialista',
      naturaleza: 'deduccion',
    });
  }

  return {
    moneda,
    monto_mensual_completo: mensual,
    valor_diario: valorDiario,
    dias_inasistencia_injustificada: diasInas,
    descuento_inasistencias: descuento,
    monto_neto_a_pagar: neto,
    equivalente_referencial_otra_moneda: equiv,
    otra_moneda: otraMoneda,
    tasa_bcv_usada: tasa,
    desglose,
    advertencias: [
      'El Cestaticket Socialista NO tiene carácter salarial (no incide en prestaciones sociales, vacaciones ni utilidades), pero SÍ forma parte de la base de la Contribución Especial de Pensiones (9%) para el sector privado.',
      'No se descuenta por vacaciones, reposo médico justificado, maternidad, paternidad ni permisos remunerados.',
    ],
  };
}
