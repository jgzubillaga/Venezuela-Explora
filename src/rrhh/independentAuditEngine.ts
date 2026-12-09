/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MOTOR DE VERIFICACIÓN INDEPENDIENTE — AUDITORÍA LEGAL Y COMPARADOR DE CÁLCULOS.
 *
 * IMPORTANTE DE ARQUITECTURA:
 * Este módulo NO importa ni invoca ninguna función de `calculationEngine.ts`.
 * Implementa de forma completamente independiente la aritmética legal de la LOTTT:
 * - Prestaciones Sociales (Arts. 141–144 LOTTT)
 * - Vacaciones y Bono Vacacional (Arts. 190–203 LOTTT)
 * - Utilidades / Aguinaldos (Arts. 131–140 LOTTT + Art. 50 Ley INCES)
 * - Liquidación Final (Arts. 76–95 y Art. 92 LOTTT)
 *
 * Su único objetivo es cruzar el resultado del Motor Principal contra una segunda
 * evaluación independiente para detectar cualquier discrepancia matemática o legal.
 */

import type {
  CalculoLiquidacionResult,
  CalculoPrestacionesResult,
  CalculoUtilidadesResult,
  CalculoVacacionesResult,
  ComparacionAuditoriaItem,
  EmpresaConfig,
  InformeComparadorLegal,
  InputLiquidacion,
  MotivoEgreso,
  ParametroLegalItem,
  Trabajador,
} from './types';
import { resolverParametrosEnFecha } from './legalFramework';

const TOLERANCIA_DIFERENCIA = 0.01;

function fixDec(n: number, d: number): number {
  if (!Number.isFinite(n)) return 0;
  const p = 10 ** d;
  return Math.round((n + Number.EPSILON) * p) / p;
}

function toUtcDate(iso: string): Date | null {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, day] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== day) return null;
  return dt;
}

function toIsoDate(dt: Date): string {
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function addMonths(base: Date, deltaMonths: number): Date {
  const target = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + deltaMonths, 1));
  const lastDom = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(base.getUTCDate(), lastDom));
  return target;
}

interface AntiguedadIndep {
  anios: number;
  meses: number;
  dias: number;
  diasTotales: number;
  aniosRetroactivo: number;
}

function evaluarAntiguedadIndep(ingresoISO: string, corteISO: string): AntiguedadIndep {
  const d1 = toUtcDate(ingresoISO);
  const d2 = toUtcDate(corteISO);
  if (!d1 || !d2 || d2 < d1) {
    return { anios: 0, meses: 0, dias: 0, diasTotales: 0, aniosRetroactivo: 0 };
  }
  let y = d2.getUTCFullYear() - d1.getUTCFullYear();
  let m = d2.getUTCMonth() - d1.getUTCMonth();
  let day = d2.getUTCDate() - d1.getUTCDate();
  if (day < 0) {
    m -= 1;
    day += new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), 0)).getUTCDate();
  }
  if (m < 0) {
    y -= 1;
    m += 12;
  }
  const diasTotales = Math.floor((d2.getTime() - d1.getTime()) / 86_400_000) + 1;
  const superaSeisMeses = m > 6 || (m === 6 && day > 0);
  return {
    anios: y,
    meses: m,
    dias: day,
    diasTotales,
    aniosRetroactivo: y + (superaSeisMeses ? 1 : 0),
  };
}

function normalMensualEnFechaIndep(t: Trabajador, fechaISO: string, dec: number): number {
  const hist = t.historial_salarial || [];
  if (hist.length === 0) {
    return fixDec(
      Math.max(0, t.salario_basico_mensual) +
        Math.max(0, t.bonificaciones_salariales_mensuales) +
        Math.max(0, t.comisiones_promedio_mensual) +
        Math.max(0, t.otros_conceptos_salariales_mensuales || 0),
      dec
    );
  }
  const sorted = [...hist].sort((a, b) => a.fecha_vigencia.localeCompare(b.fecha_vigencia));
  let chosen = sorted[0];
  for (const row of sorted) {
    if (row.fecha_vigencia <= fechaISO) {
      chosen = row;
    }
  }
  return fixDec(
    Math.max(0, chosen.salario_basico_mensual) +
      Math.max(0, chosen.bonificaciones_salariales_mensuales) +
      Math.max(0, chosen.comisiones_promedio_mensual) +
      Math.max(0, t.otros_conceptos_salariales_mensuales || 0),
    dec
  );
}

function promedioMensualVentanaIndep(t: Trabajador, corteISO: string, ventanaMeses: number, dec: number): number {
  const dtCorte = toUtcDate(corteISO);
  const dtIng = toUtcDate(t.fecha_ingreso);
  if (!dtCorte || !dtIng || dtCorte < dtIng || t.tipo_salario === 'fijo') {
    return normalMensualEnFechaIndep(t, corteISO, dec);
  }
  const muestras: number[] = [];
  for (let k = 0; k < ventanaMeses; k++) {
    const dt = addMonths(dtCorte, -k);
    if (dt < dtIng && k > 0) break;
    const f = toIsoDate(dt < dtIng ? dtIng : dt);
    muestras.push(normalMensualEnFechaIndep(t, f, dec));
  }
  const unicos = new Set(muestras);
  if (unicos.size <= 1) return normalMensualEnFechaIndep(t, corteISO, dec);
  const sum = muestras.reduce((a, b) => a + b, 0);
  return fixDec(sum / muestras.length, dec);
}

function integralDiarioEnFechaIndep(
  t: Trabajador,
  paramsHist: ParametroLegalItem[],
  empresa: EmpresaConfig,
  fechaISO: string,
  usarPromedio6m: boolean
): number {
  const dec = empresa.decimales_redondeo || 2;
  const { valores: p } = resolverParametrosEnFecha(paramsHist, fechaISO);
  const ant = evaluarAntiguedadIndep(t.fecha_ingreso, fechaISO);
  const normalMensual = usarPromedio6m
    ? promedioMensualVentanaIndep(t, fechaISO, 6, dec)
    : normalMensualEnFechaIndep(t, fechaISO, dec);
  const normalDiario = fixDec(normalMensual / 30, dec);
  const diasBono = Math.min(p.dias_bono_vacacional_max, p.dias_bono_vacacional_base + ant.anios);
  const diasUtil = Math.max(p.dias_utilidades_min, empresa.dias_utilidades_empresa);
  const aliBono = fixDec((normalDiario * diasBono) / 360, dec);
  const aliUtil = fixDec((normalDiario * diasUtil) / 360, dec);
  return fixDec(normalDiario + aliBono + aliUtil, dec);
}

/**
 * Ejecuta la verificación paralela independiente de Prestaciones, Vacaciones, Utilidades y Liquidación
 * y contrasta cada rubro contra el Motor Principal.
 */
export function ejecutarComparadorAuditoriaLegal(args: {
  trabajador: Trabajador;
  parametros: ParametroLegalItem[];
  empresa: EmpresaConfig;
  fechaCorteISO: string;
  motivoEgreso: MotivoEgreso;
  inputLiquidacion: InputLiquidacion;
  motorPrincipal: {
    prestaciones: CalculoPrestacionesResult;
    vacaciones: CalculoVacacionesResult;
    utilidades: CalculoUtilidadesResult;
    liquidacion: CalculoLiquidacionResult;
  };
}): InformeComparadorLegal {
  const { trabajador: t, parametros, empresa, fechaCorteISO, motivoEgreso, inputLiquidacion, motorPrincipal } = args;
  const dec = empresa.decimales_redondeo || 2;
  const { valores: pCorte, versionMax, itemsVigentes } = resolverParametrosEnFecha(parametros, fechaCorteISO);
  const ant = evaluarAntiguedadIndep(t.fecha_ingreso, fechaCorteISO);
  const alertasGenerales: string[] = [];

  if (ant.diasTotales <= 0) {
    alertasGenerales.push(
      `Fecha de corte (${fechaCorteISO}) anterior o igual a fecha de ingreso (${t.fecha_ingreso}): todos los conceptos se evaluaron en cero.`
    );
  }

  // Verificar si existen parámetros pendientes de confirmación
  const tasaIntMeta = itemsVigentes.tasa_interes_prestaciones_anual;
  if (tasaIntMeta?.estado === 'pendiente_confirmar') {
    alertasGenerales.push(
      `Parámetro variable pendiente de confirmar: ${tasaIntMeta.etiqueta} (${tasaIntMeta.valor}% · vigente desde ${tasaIntMeta.fecha_vigencia_inicio}).`
    );
  }

  // ============================================================================
  // A. CÁLCULO INDEPENDIENTE DE PRESTACIONES SOCIALES (Arts. 141–144 LOTTT)
  // ============================================================================
  const anticiposValidos = (t.anticipos_prestaciones || []).filter(
    (a) => !toUtcDate(a.fecha) || a.fecha <= fechaCorteISO
  );
  const totalAnticiposIndep = fixDec(
    anticiposValidos.reduce((s, a) => s + Math.max(0, a.monto || 0), 0),
    dec
  );
  const totalInteresesPagadosIndep = fixDec(
    (t.pagos_intereses || [])
      .filter((pi) => !toUtcDate(pi.fecha) || pi.fecha <= fechaCorteISO)
      .reduce((s, pi) => s + Math.max(0, pi.monto || 0), 0),
    dec
  );

  const ultimoIntegralIndep = integralDiarioEnFechaIndep(t, parametros, empresa, fechaCorteISO, true);
  let garantiaAcumIndep = 0;
  let retroactivoIndep = 0;
  let prestacionesBrutasIndep = 0;
  let interesesGeneradosIndep = 0;
  let trimestresContados = 0;
  let diasAdicTotalIndep = 0;

  const totalMesesIndep = ant.anios * 12 + ant.meses;
  if (ant.diasTotales > 0 && totalMesesIndep < 3) {
    const mesesFrac = Math.max(1, Math.ceil(ant.diasTotales / 30));
    garantiaAcumIndep = fixDec(mesesFrac * 5 * ultimoIntegralIndep, dec);
    prestacionesBrutasIndep = garantiaAcumIndep;
  } else if (ant.diasTotales > 0) {
    const dtIng = toUtcDate(t.fecha_ingreso)!;
    const dtFin = toUtcDate(fechaCorteISO)!;
    let capitalCapIntereses = 0;
    let q = 1;
    let qStart = new Date(dtIng.getTime());

    while (qStart <= dtFin) {
      const qTheoreticalEnd = addMonths(qStart, 3);
      qTheoreticalEnd.setUTCDate(qTheoreticalEnd.getUTCDate() - 1);
      const qEnd = qTheoreticalEnd <= dtFin ? qTheoreticalEnd : dtFin;
      const qEndIso = toIsoDate(qEnd);

      const salIntQ = integralDiarioEnFechaIndep(t, parametros, empresa, qEndIso, true);
      const { valores: pQ } = resolverParametrosEnFecha(parametros, qEndIso);
      const diasAddQ = q >= 8 && q % 4 === 0 && qTheoreticalEnd <= dtFin ? Math.min(30, (q / 4 - 1) * 2) : 0;
      diasAdicTotalIndep += diasAddQ;

      const montoQ = fixDec(fixDec(15 * salIntQ, dec) + fixDec(diasAddQ * salIntQ, dec), dec);
      garantiaAcumIndep = fixDec(garantiaAcumIndep + montoQ, dec);

      const anticiposHastaQ = fixDec(
        anticiposValidos
          .filter((a) => a.fecha <= qEndIso)
          .reduce((s, a) => s + Math.max(0, a.monto || 0), 0),
        dec
      );
      const baseIntQ = fixDec(Math.max(0, garantiaAcumIndep + capitalCapIntereses - anticiposHastaQ), dec);
      const intQ = fixDec(baseIntQ * (pQ.tasa_interes_prestaciones_anual / 100) * 0.25, dec);
      interesesGeneradosIndep = fixDec(interesesGeneradosIndep + intQ, dec);
      if (t.capitalizar_intereses_prestaciones) {
        capitalCapIntereses = fixDec(capitalCapIntereses + intQ, dec);
      }

      trimestresContados += 1;
      q += 1;
      qStart = addMonths(dtIng, (q - 1) * 3);
    }

    retroactivoIndep = fixDec(ant.aniosRetroactivo * 30 * ultimoIntegralIndep, dec);
    prestacionesBrutasIndep = Math.max(garantiaAcumIndep, retroactivoIndep);
  }

  const interesesPendientesIndep = fixDec(Math.max(0, interesesGeneradosIndep - totalInteresesPagadosIndep), dec);
  const saldoNetoPrestacionesIndep = fixDec(
    Math.max(0, prestacionesBrutasIndep + interesesPendientesIndep - totalAnticiposIndep),
    dec
  );

  // ============================================================================
  // B. CÁLCULO INDEPENDIENTE DE VACACIONES Y BONO VACACIONAL (Arts. 190–203 LOTTT)
  // ============================================================================
  const normalBaseVacMensual = promedioMensualVentanaIndep(t, fechaCorteISO, 3, dec);
  const normalBaseVacDiario = fixDec(normalBaseVacMensual / 30, dec);

  let salVacPendIndep = 0;
  let bonoVacPendIndep = 0;
  let diasVacPendTotalIndep = 0;
  let vacFracIndep = 0;
  let bonoFracIndep = 0;

  if (ant.diasTotales > 0) {
    for (let yr = 1; yr <= ant.anios; yr++) {
      const diasLeg = pCorte.dias_vacaciones_base + Math.min(pCorte.dias_vacaciones_max_adicionales, yr - 1);
      const diasBono = Math.min(pCorte.dias_bono_vacacional_max, pCorte.dias_bono_vacacional_base + (yr - 1));
      const regs = (t.vacaciones_registros || []).filter((r) => r.anio_servicio === yr);
      const disfrutados = regs.reduce((s, r) => s + Math.max(0, r.dias_habiles_disfrutados || 0), 0);
      const bonoYaPagado = fixDec(
        regs.reduce((s, r) => s + Math.max(0, r.bono_vacacional_pagado || 0), 0),
        dec
      );
      const pendDias = Math.max(0, diasLeg - disfrutados);
      diasVacPendTotalIndep += pendDias;
      salVacPendIndep = fixDec(salVacPendIndep + fixDec(pendDias * normalBaseVacDiario, dec), dec);
      const bonoTotalYr = fixDec(diasBono * normalBaseVacDiario, dec);
      bonoVacPendIndep = fixDec(bonoVacPendIndep + fixDec(Math.max(0, bonoTotalYr - bonoYaPagado), dec), dec);
    }

    const nextYr = ant.anios + 1;
    const diasVacNext = pCorte.dias_vacaciones_base + Math.min(pCorte.dias_vacaciones_max_adicionales, nextYr - 1);
    const diasBonoNext = Math.min(pCorte.dias_bono_vacacional_max, pCorte.dias_bono_vacacional_base + (nextYr - 1));
    const diasVacFrac = fixDec((diasVacNext / 12) * ant.meses, 2);
    const diasBonoFrac = fixDec((diasBonoNext / 12) * ant.meses, 2);
    vacFracIndep = fixDec(diasVacFrac * normalBaseVacDiario, dec);
    bonoFracIndep = fixDec(diasBonoFrac * normalBaseVacDiario, dec);
  }

  const totalVacYBonoIndep = fixDec(salVacPendIndep + bonoVacPendIndep + vacFracIndep + bonoFracIndep, dec);

  // ============================================================================
  // C. CÁLCULO INDEPENDIENTE DE UTILIDADES (Arts. 131–140 LOTTT + INCES 0,5%)
  // ============================================================================
  const dtCorte = toUtcDate(fechaCorteISO);
  const dtIng = toUtcDate(t.fecha_ingreso);
  const anioFiscal = dtCorte ? dtCorte.getUTCFullYear() : new Date().getUTCFullYear();
  const diasUtilAnual = Math.max(pCorte.dias_utilidades_min, empresa.dias_utilidades_empresa);
  const normalUtilDiario = fixDec(normalMensualEnFechaIndep(t, fechaCorteISO, dec) / 30, dec);

  let mesesUtilIndep = 0;
  if (dtCorte && dtIng && dtCorte >= dtIng) {
    const startFy = new Date(Date.UTC(anioFiscal, 0, 1));
    const endFy = new Date(Date.UTC(anioFiscal, 11, 31));
    const effStart = dtIng > startFy ? dtIng : startFy;
    const effEnd = dtCorte < endFy ? dtCorte : endFy;
    if (effEnd >= effStart) {
      const antFy = evaluarAntiguedadIndep(toIsoDate(effStart), toIsoDate(effEnd));
      mesesUtilIndep = Math.min(12, antFy.anios * 12 + antFy.meses + (antFy.dias >= 28 ? 1 : 0));
      if (mesesUtilIndep === 0 && antFy.diasTotales >= 15) mesesUtilIndep = 1;
    }
  }
  const diasUtilPropIndep = fixDec((diasUtilAnual / 12) * mesesUtilIndep, 2);
  const utilBrutoIndep = fixDec(diasUtilPropIndep * normalUtilDiario, dec);
  const utilPagosPrevIndep = fixDec(
    (t.utilidades_registros || [])
      .filter((u) => u.anio_fiscal === anioFiscal)
      .reduce((s, u) => s + Math.max(0, u.monto_bruto || 0), 0),
    dec
  );
  const utilPendBrutoIndep = fixDec(Math.max(0, utilBrutoIndep - utilPagosPrevIndep), dec);
  const utilIncesIndep = fixDec(utilPendBrutoIndep * (pCorte.inces_trabajador_utilidades_pct / 100), dec);
  const utilNetoIndep = fixDec(Math.max(0, utilPendBrutoIndep - utilIncesIndep), dec);

  // ============================================================================
  // D. CÁLCULO INDEPENDIENTE DE LIQUIDACIÓN FINAL (Arts. 76–95 y Art. 92 LOTTT)
  // ============================================================================
  const salPendIndep = fixDec(Math.max(0, inputLiquidacion.dias_salarios_pendientes || 0) * normalUtilDiario, dec);
  const procedeArt92Indep = motivoEgreso === 'despido_injustificado' || motivoEgreso === 'retiro_justificado';
  const indemnizacionIndep = procedeArt92Indep ? prestacionesBrutasIndep : 0;
  const otrosBenefIndep = fixDec(Math.max(0, inputLiquidacion.otros_beneficios_contractuales || 0), dec);
  const deduccionesAutIndep = fixDec(Math.max(0, inputLiquidacion.deducciones_autorizadas || 0), dec);

  const liqBrutoIndep = fixDec(
    salPendIndep +
      prestacionesBrutasIndep +
      interesesPendientesIndep +
      totalVacYBonoIndep +
      utilNetoIndep +
      indemnizacionIndep +
      otrosBenefIndep,
    dec
  );
  const liqNetoIndep = fixDec(Math.max(0, liqBrutoIndep - totalAnticiposIndep - deduccionesAutIndep), dec);

  // ============================================================================
  // CONSTRUCCIÓN DE MATRIZ DE COMPARACIÓN DETALLADA
  // ============================================================================
  const moneda = motorPrincipal.prestaciones.moneda;
  const crearFila = (cfg: {
    id: string;
    categoria: ComparacionAuditoriaItem['categoria'];
    concepto: string;
    principal: number;
    independiente: number;
    formula: string;
    base: string;
    periodos: string;
    anticipos: string;
    articulo: string;
    norma: string;
    vigencia: string;
    obs?: string[];
  }): ComparacionAuditoriaItem => {
    const diff = fixDec(cfg.principal - cfg.independiente, dec);
    const coincide = Math.abs(diff) <= TOLERANCIA_DIFERENCIA;
    return {
      id: cfg.id,
      categoria: cfg.categoria,
      concepto: cfg.concepto,
      resultado_principal: cfg.principal,
      resultado_independiente: cfg.independiente,
      diferencia: diff,
      coincide,
      moneda,
      formula_aplicada: cfg.formula,
      base_salarial_utilizada: cfg.base,
      dias_y_periodos: cfg.periodos,
      anticipos_y_pagos_acreditados: cfg.anticipos,
      articulo_legal: cfg.articulo,
      norma_y_version: `${cfg.norma} · Parámetros v${versionMax}`,
      fecha_vigencia_parametros: cfg.vigencia,
      observaciones_y_alertas: cfg.obs || [],
      origen_diferencia: coincide
        ? undefined
        : `Discrepancia detectada de ${diff} ${moneda} entre Motor Principal (${cfg.principal}) y Verificación Independiente (${cfg.independiente}). Revisar redondeos, historial salarial o parámetros vigentes.`,
    };
  };

  const items: ComparacionAuditoriaItem[] = [
    crearFila({
      id: 'cmp-prest-garantia',
      categoria: 'prestaciones',
      concepto: 'Garantía trimestral acumulada + días adicionales',
      principal: motorPrincipal.prestaciones.garantia_acumulada_total,
      independiente: garantiaAcumIndep,
      formula: 'Σ (15 días/trim. × sal. integral histórico) + Σ (2 días/año desde 2.º año, máx. 30)',
      base: `Último integral: ${ultimoIntegralIndep} ${moneda}/día`,
      periodos: `${trimestresContados} trimestres · ${diasAdicTotalIndep} días adicionales`,
      anticipos: `${totalAnticiposIndep} ${moneda} (se deducen al saldo neto)`,
      articulo: 'Art. 142 literales a, b y f LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: '2012-05-07',
    }),
    crearFila({
      id: 'cmp-prest-retroactivo',
      categoria: 'prestaciones',
      concepto: 'Cálculo retroactivo al último salario integral',
      principal: motorPrincipal.prestaciones.calculo_retroactivo_total,
      independiente: retroactivoIndep,
      formula: `${ant.aniosRetroactivo} año(s) computables × 30 días × ${ultimoIntegralIndep}`,
      base: `${ultimoIntegralIndep} ${moneda}/día (salario integral)`,
      periodos: `${ant.aniosRetroactivo * 30} días (${ant.anios}a ${ant.meses}m ${ant.dias}d)`,
      anticipos: 'N/A (bruto comparativo)',
      articulo: 'Art. 142 literal c LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: '2012-05-07',
    }),
    crearFila({
      id: 'cmp-prest-intereses',
      categoria: 'prestaciones',
      concepto: 'Intereses sobre prestaciones pendientes (netos de anticipos)',
      principal: motorPrincipal.prestaciones.intereses_pendientes,
      independiente: interesesPendientesIndep,
      formula: 'Σ [MAX(0, Acumulado − Anticipos a fecha) × Tasa BCV × 3/12] − Pagados',
      base: `Tasa BCV vigente: ${pCorte.tasa_interes_prestaciones_anual}% anual`,
      periodos: `${trimestresContados} trimestres evaluados`,
      anticipos: `Intereses pagados: ${totalInteresesPagadosIndep} ${moneda}`,
      articulo: 'Art. 143 LOTTT',
      norma: 'LOTTT · Boletín BCV',
      vigencia: tasaIntMeta?.fecha_vigencia_inicio || '2025-01-01',
      obs: tasaIntMeta?.advertencia_incertidumbre ? [tasaIntMeta.advertencia_incertidumbre] : [],
    }),
    crearFila({
      id: 'cmp-prest-neto',
      categoria: 'prestaciones',
      concepto: 'Saldo neto de prestaciones sociales (favorabilidad Art. 142d)',
      principal: motorPrincipal.prestaciones.saldo_neto_prestaciones,
      independiente: saldoNetoPrestacionesIndep,
      formula: 'MAX(Garantía, Retroactivo) + Intereses pendientes − Anticipos',
      base: `Último integral: ${ultimoIntegralIndep} ${moneda}/día`,
      periodos: `${ant.anios}a ${ant.meses}m ${ant.dias}d`,
      anticipos: `Anticipos acreditados: ${totalAnticiposIndep} ${moneda}`,
      articulo: 'Art. 142 literal d y Art. 144 LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: '2012-05-07',
    }),
    crearFila({
      id: 'cmp-vac-vencidas',
      categoria: 'vacaciones',
      concepto: 'Salario de vacaciones vencidas pendientes',
      principal: motorPrincipal.vacaciones.monto_salario_vacaciones_pendientes,
      independiente: salVacPendIndep,
      formula: 'Σ (Días hábiles legales − Disfrutados) × Salario normal diario',
      base: `${normalBaseVacDiario} ${moneda}/día (salario normal Art. 121)`,
      periodos: `${diasVacPendTotalIndep} días hábiles pendientes en ${ant.anios} año(s)`,
      anticipos: `${motorPrincipal.vacaciones.dias_disfrutados_totales} días ya disfrutados`,
      articulo: 'Arts. 190 y 121 LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: itemsVigentes.dias_vacaciones_base?.fecha_vigencia_inicio || '2012-05-07',
    }),
    crearFila({
      id: 'cmp-vac-bono',
      categoria: 'vacaciones',
      concepto: 'Bono vacacional pendiente (vencido + fraccionado)',
      principal: fixDec(
        motorPrincipal.vacaciones.monto_bono_vacacional_pendiente +
          motorPrincipal.vacaciones.monto_bono_vacacional_fraccionado,
        dec
      ),
      independiente: fixDec(bonoVacPendIndep + bonoFracIndep, dec),
      formula: 'Σ (Días bono Art. 192 × Sal. normal − Bono pagado) + Fracción meses completos',
      base: `${normalBaseVacDiario} ${moneda}/día`,
      periodos: `${ant.anios} año(s) + ${ant.meses} mes(es) completos`,
      anticipos: `Bonos ya pagados descontados por año de servicio`,
      articulo: 'Arts. 192 y 196 LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: itemsVigentes.dias_bono_vacacional_base?.fecha_vigencia_inicio || '2012-05-07',
    }),
    crearFila({
      id: 'cmp-vac-total',
      categoria: 'vacaciones',
      concepto: 'Total integral vacaciones y bono vacacional',
      principal: motorPrincipal.vacaciones.total_vacaciones_y_bono,
      independiente: totalVacYBonoIndep,
      formula: 'Vac. vencidas + Bono vencido + Vac. fraccionadas + Bono fraccionado',
      base: `${normalBaseVacDiario} ${moneda}/día`,
      periodos: `${diasVacPendTotalIndep}d vencidos + ${ant.meses}/12 fracc.`,
      anticipos: 'Incluye créditos por disfrutes y bonos pagados',
      articulo: 'Arts. 190, 192, 196 y 199 LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: '2012-05-07',
    }),
    crearFila({
      id: 'cmp-util-neto',
      categoria: 'utilidades',
      concepto: `Utilidades netas ejercicio ${anioFiscal} (tras anticipos e INCES 0,5%)`,
      principal: motorPrincipal.utilidades.saldo_neto_a_pagar,
      independiente: utilNetoIndep,
      formula: `((${diasUtilAnual}/12 × ${mesesUtilIndep}) × ${normalUtilDiario} − ${utilPagosPrevIndep}) × (1 − ${pCorte.inces_trabajador_utilidades_pct}%)`,
      base: `${normalUtilDiario} ${moneda}/día (salario normal)`,
      periodos: `${mesesUtilIndep}/12 meses → ${diasUtilPropIndep} días`,
      anticipos: `Anticipos: ${utilPagosPrevIndep} ${moneda} · INCES: ${utilIncesIndep} ${moneda}`,
      articulo: 'Arts. 131, 132 y 136 LOTTT · Art. 50 Ley INCES',
      norma: 'LOTTT / Ley INCES (G.O. Ext. 6.155)',
      vigencia: itemsVigentes.inces_trabajador_utilidades_pct?.fecha_vigencia_inicio || '2014-11-19',
    }),
    crearFila({
      id: 'cmp-liq-indemnizacion',
      categoria: 'liquidacion',
      concepto: `Indemnización por terminación (${motivoEgreso.replace(/_/g, ' ')})`,
      principal: motorPrincipal.liquidacion.rubros.indemnizaciones,
      independiente: indemnizacionIndep,
      formula: procedeArt92Indep
        ? '100% del monto bruto de prestaciones sociales (Art. 92 LOTTT)'
        : '0,00 (exento de indemnización para esta causa)',
      base: `Prestaciones brutas: ${prestacionesBrutasIndep} ${moneda}`,
      periodos: `Causa: ${motivoEgreso.replace(/_/g, ' ')}`,
      anticipos: 'No admite deducción sobre la base indemnizatoria',
      articulo: procedeArt92Indep ? 'Arts. 80 y 92 LOTTT' : 'Arts. 76–79 LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: '2012-05-07',
    }),
    crearFila({
      id: 'cmp-liq-neto',
      categoria: 'liquidacion',
      concepto: 'Total neto final de liquidación laboral (11 rubros)',
      principal: motorPrincipal.liquidacion.total_neto_a_pagar,
      independiente: liqNetoIndep,
      formula: 'Salarios pend. + Prestaciones (sin duplicar) + Intereses + Vacaciones/Bono + Utilidades + Indemnización + Otros − Anticipos − Deducciones',
      base: `Normal ${normalUtilDiario}/d · Integral ${ultimoIntegralIndep}/d`,
      periodos: `${t.fecha_ingreso} → ${fechaCorteISO}`,
      anticipos: `Anticipos ${totalAnticiposIndep} + Deducciones ${deduccionesAutIndep} ${moneda}`,
      articulo: 'Arts. 76–95, 131–144 y 190–196 LOTTT',
      norma: 'LOTTT (G.O. Ext. 6.076)',
      vigencia: '2012-05-07',
    }),
  ];

  const totalCoincidencias = items.filter((i) => i.coincide).length;
  const totalDiferencias = items.length - totalCoincidencias;

  return {
    trabajador_id: t.id,
    trabajador_nombre: `${t.nombres} ${t.apellidos}`.trim(),
    fecha_corte: fechaCorteISO,
    motivo_egreso_evaluado: motivoEgreso,
    moneda,
    total_conceptos: items.length,
    total_coincidencias: totalCoincidencias,
    total_diferencias: totalDiferencias,
    items,
    alertas_generales: alertasGenerales,
    ejecutado_en: new Date().toISOString(),
  };
}
