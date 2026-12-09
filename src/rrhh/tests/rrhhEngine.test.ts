/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Suite Integral de Pruebas Automatizadas — Calculadora Laboral Venezuela (LOTTT).
 * Ejecución: npx tsx src/rrhh/tests/rrhhEngine.test.ts
 *
 * Verifica 28 casos críticos:
 *  1–15. Motor Principal + Comparador Independiente (0,00 diff) across Salario, Prestaciones,
 *        Intereses Art. 143 netos de anticipos, Art. 144 tope 75%, Vacaciones, Utilidades + INCES,
 *        Liquidaciones con/sin Art. 92, Seguridad Social (FAOV sobre salario integral, RNE 9%),
 *        promedios variables 3m/6m (Arts. 121–122) y fechas invertidas.
 *  16. Horas extras diurnas (+50%), extras nocturnas (×1,95), bono nocturno (+30%), feriados (+150%) y jornada mixta.
 *  17. Indemnización Art. 83 LOTTT por ruptura anticipada de contrato a tiempo determinado.
 *  18. Relación menor a 3 meses (Art. 142 literal f LOTTT: 5 días por mes o fracción).
 *  19. Maternidad (182 días + fuero 2 años), Paternidad (14 días) y Reposo IVSS (3d patrono + 66,67% IVSS).
 *  20. Cestaticket Socialista y prorrateo por inasistencia injustificada.
 *  21. Flujo temporal de la Calculadora (caso Juan Pérez Bs. 325.000 reutilizado en todos los calculadores sin repetición).
 *  22. Neutralización CSV contra inyección de fórmulas (=, +, -, @).
 *  23–26. Formato numérico venezolano (miles con punto, decimales con coma, pegado, edición en vivo, sin conversión Bs./US$ y exactitud matemática).
 *  27. Explicación sencilla de conceptos laborales para presentación completa en la PWA.
 *  28. Integración con Consultar Cédula (encontrado real, 404 no encontrado, rechazo de modo pruebas sin inventar nombres, y error de red sin bloqueo).
 */

import assert from 'node:assert/strict';
import {
  calcularAntiguedad,
  calcularLiquidacion,
  calcularPrestacionesSociales,
  calcularSalarios,
  calcularSeguridadSocial,
  calcularUtilidades,
  calcularVacaciones,
} from '../calculationEngine';
import { ejecutarComparadorAuditoriaLegal } from '../independentAuditEngine';
import {
  calcularCestaticketSocialista,
  calcularHorasExtrasYJornada,
  calcularIndemnizacionEspecial,
  calcularPermisoOReposo,
} from '../extraCalculators';
import { PARAMETROS_LEGALES_INICIALES } from '../legalFramework';
import type { EmpresaConfig, Trabajador } from '../types';
import {
  construirEntidadesCalculo,
  crearContextoEjemplo,
} from '../../services/rrhhSessionStore';
import {
  generarExplicacionSencillaConcepto,
  neutralizarCeldaCSV,
} from '../../services/rrhhDocumentsService';
import {
  canonicoAVisualVenezolano,
  formatearEntradaVenezolana,
  formatearMontoMonedaVE,
  formatearNumeroVenezolano,
  parsearMontoVenezolano,
  visualVenezolanoACanonico,
} from '../venezuelanNumberFormat';
import { consultarIdentidadPorCedula } from '../../services/cedulaLookupService';

const EMPRESA_BASE: EmpresaConfig = {
  razon_social: 'Venezuela Explora · Calculadora Laboral',
  rif: 'Referencial',
  direccion_fiscal: 'República Bolivariana de Venezuela',
  nivel_riesgo_ivss: 'minimo',
  es_sector_privado: true,
  es_emprendimiento_rne: false,
  dias_utilidades_empresa: 60,
  moneda_base: 'USD',
  tasa_cambio_aplicable: 45,
  decimales_redondeo: 2,
  actualizado_en: '2026-06-01T00:00:00.000Z',
};

function crearTrabajadorBase(override: Partial<Trabajador> = {}): Trabajador {
  const base: Trabajador = {
    id: 't-test-1',
    nombres: 'Carlos',
    apellidos: 'Pérez',
    nacionalidad: 'V',
    cedula: '20123456',
    fecha_nacimiento: '1990-05-10',
    direccion: '',
    telefono: '',
    correo: '',
    estado_civil: 'soltero',
    contacto_emergencia_nombre: '',
    contacto_emergencia_telefono: '',
    codigo_interno: '',
    cargo: '',
    departamento: '',
    centro_trabajo: '',
    fecha_ingreso: '2023-01-01',
    fecha_egreso: null,
    tipo_contrato: 'tiempo_indeterminado',
    jornada: 'diurna',
    horario_trabajo: '',
    dias_descanso: 'Sábado y Domingo',
    modalidad_remuneracion: 'mensual',
    estado_laboral: 'activo',
    motivo_egreso: null,
    inamovilidad_especial: false,
    capitalizar_intereses_prestaciones: false,
    tipo_salario: 'fijo',
    salario_basico_mensual: 500,
    bonificaciones_salariales_mensuales: 100,
    comisiones_promedio_mensual: 0,
    otros_conceptos_salariales_mensuales: 0,
    beneficios_no_salariales_mensuales: 50,
    cestaticket_mensual: 40,
    moneda_pago: 'USD',
    historial_salarial: [
      {
        id: 'hs-1',
        fecha_vigencia: '2023-01-01',
        salario_basico_mensual: 500,
        bonificaciones_salariales_mensuales: 100,
        comisiones_promedio_mensual: 0,
        beneficios_no_salariales_mensuales: 50,
        cestaticket_mensual: 40,
        moneda: 'USD',
        motivo: 'Ingreso',
        registrado_por: 'test',
        registrado_en: '2023-01-01T00:00:00.000Z',
      },
    ],
    anticipos_prestaciones: [],
    depositos_prestaciones: [],
    pagos_intereses: [],
    vacaciones_registros: [],
    utilidades_registros: [],
    asistencias: [],
    permisos_reposos: [],
    creado_en: '2023-01-01T00:00:00.000Z',
    actualizado_en: '2026-06-01T00:00:00.000Z',
  };
  return { ...base, ...override };
}

let pasadas = 0;
let fallidas = 0;

function test(nombre: string, fn: () => void) {
  try {
    fn();
    pasadas++;
    console.log(`  [PASS] ${nombre}`);
  } catch (err) {
    fallidas++;
    console.error(`  [FAIL] ${nombre}`);
    console.error(`         ${err instanceof Error ? err.message : String(err)}`);
  }
}

console.log('=== SUITE INTEGRAL CALCULADORA LABORAL VENEZUELA (28 PRUEBAS) ===\n');

test('01. Salario integral diario Art. 104 LOTTT con alícuotas de utilidades y bono vacacional', () => {
  const t = crearTrabajadorBase();
  const s = calcularSalarios(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  assert.equal(s.salario_normal_mensual, 600);
  assert.equal(s.salario_normal_diario, 20);
  const alicuotaUtil = Number(((20 * 60) / 360).toFixed(2));
  const alicuotaBono = Number(((20 * 18) / 360).toFixed(2));
  assert.equal(s.alicuota_utilidades_diaria, alicuotaUtil);
  assert.equal(s.alicuota_bono_vacacional_diaria, alicuotaBono);
  assert.equal(s.salario_integral_diario, Number((20 + alicuotaUtil + alicuotaBono).toFixed(2)));
});

test('02. Prestaciones Art. 142: garantía trimestral, 2 días adicionales/año y retroactividad', () => {
  const t = crearTrabajadorBase();
  const p = calcularPrestacionesSociales(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  assert.equal(p.trimestres.length, 14);
  assert.equal(p.total_dias_garantia, 210);
  assert.equal(p.total_dias_adicionales, 6);
  assert.equal(p.calculo_retroactivo_dias, 90);
  assert.equal(p.metodo_aplicable, 'garantia_trimestral');
});

test('03. Intereses Art. 143 netos de anticipos otorgados hasta cada trimestre', () => {
  const tSin = crearTrabajadorBase();
  const tCon = crearTrabajadorBase({
    anticipos_prestaciones: [
      { id: 'ant-1', fecha: '2024-02-01', monto: 1000, motivo: 'Vivienda', registrado_por: 'test' },
    ],
  });
  const pSin = calcularPrestacionesSociales(tSin, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  const pCon = calcularPrestacionesSociales(tCon, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  assert.ok(pCon.intereses_generados_total < pSin.intereses_generados_total);
  const ult = pCon.trimestres[pCon.trimestres.length - 1];
  assert.equal(ult.anticipos_acumulados_fecha, 1000);
});

test('04. Tope legal de anticipo de prestaciones 75% (Art. 144 LOTTT)', () => {
  const t = crearTrabajadorBase();
  const p = calcularPrestacionesSociales(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  assert.equal(p.limite_anticipo_75_pct, Number((p.garantia_acumulada_total * 0.75).toFixed(2)));
});

test('05. Vacaciones progresivas (15 + 1/año máx. 30), bono vacacional y fracción', () => {
  const t = crearTrabajadorBase({ fecha_ingreso: '2021-01-01' });
  const v = calcularVacaciones(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-07-01');
  assert.equal(v.periodos.length, 5);
  assert.equal(v.periodos[4].dias_vacaciones_legales, 19);
  assert.equal(v.periodos[4].dias_bono_vacacional, 19);
  assert.ok(v.dias_vacaciones_fraccionadas > 0);
});

test('06. Utilidades Art. 131–140 (30–120 días) + retención INCES 0,5%', () => {
  const t = crearTrabajadorBase();
  const u = calcularUtilidades(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-12-31', 2026);
  assert.equal(u.meses_trabajados_ejercicio, 12);
  assert.equal(u.monto_bruto, 1200);
  assert.equal(u.retencion_inces_trabajador, 6);
  assert.equal(u.saldo_neto_a_pagar, 1194);
});

test('07. Liquidación por despido injustificado incluye indemnización Art. 92', () => {
  const t = crearTrabajadorBase();
  const liq = calcularLiquidacion(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, {
    fecha_egreso: '2026-06-01',
    motivo_terminacion: 'despido_injustificado',
  });
  assert.equal(liq.procede_indemnizacion_art_92, true);
  assert.equal(liq.rubros.indemnizaciones, liq.rubros.prestaciones_sociales);
});

test('08. Liquidación por renuncia voluntaria NO incluye Art. 92', () => {
  const t = crearTrabajadorBase();
  const liq = calcularLiquidacion(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, {
    fecha_egreso: '2026-06-01',
    motivo_terminacion: 'renuncia_voluntaria',
  });
  assert.equal(liq.procede_indemnizacion_art_92, false);
  assert.equal(liq.rubros.indemnizaciones, 0);
});

test('09. Seguridad social: FAOV sobre salario integral (Art. 30 LRPVH) y exoneración RNE 9%', () => {
  const t = crearTrabajadorBase();
  const s = calcularSalarios(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  const ss = calcularSeguridadSocial(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, 5, '2026-06-01');
  const ssRne = calcularSeguridadSocial(
    t,
    PARAMETROS_LEGALES_INICIALES,
    { ...EMPRESA_BASE, es_emprendimiento_rne: true },
    5,
    '2026-06-01'
  );
  const faov = ss.obligaciones.find((o) => o.id === 'faov');
  const pensRne = ssRne.obligaciones.find((o) => o.id === 'pensiones');
  assert.ok(faov);
  assert.equal(faov.retencion_trabajador, Number((s.salario_integral_mensual * 0.01).toFixed(2)));
  assert.equal(faov.aporte_patrono, Number((s.salario_integral_mensual * 0.02).toFixed(2)));
  assert.ok(pensRne && pensRne.aporte_patrono === 0);
});

test('10. Salario variable/mixto: promedio 3 meses (Art. 121) y 6 meses (Art. 122)', () => {
  const tVar = crearTrabajadorBase({
    tipo_salario: 'mixto',
    salario_basico_mensual: 400,
    bonificaciones_salariales_mensuales: 0,
    comisiones_promedio_mensual: 500,
    historial_salarial: [
      {
        id: 'hs-a',
        fecha_vigencia: '2025-12-01',
        salario_basico_mensual: 400,
        bonificaciones_salariales_mensuales: 0,
        comisiones_promedio_mensual: 200,
        beneficios_no_salariales_mensuales: 0,
        cestaticket_mensual: 40,
        moneda: 'USD',
        motivo: 'Dic 2025',
        registrado_por: 'test',
        registrado_en: '2025-12-01T00:00:00.000Z',
      },
      {
        id: 'hs-b',
        fecha_vigencia: '2026-03-01',
        salario_basico_mensual: 400,
        bonificaciones_salariales_mensuales: 0,
        comisiones_promedio_mensual: 500,
        beneficios_no_salariales_mensuales: 0,
        cestaticket_mensual: 40,
        moneda: 'USD',
        motivo: 'Mar 2026',
        registrado_por: 'test',
        registrado_en: '2026-03-01T00:00:00.000Z',
      },
    ],
  });
  const s = calcularSalarios(tVar, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2026-06-01');
  assert.equal(s.salario_base_vacaciones_diario, 30);
  assert.ok(s.salario_base_prestaciones_diario > 25);
});

test('11. Fechas invertidas (corte < ingreso) no generan NaN ni montos negativos', () => {
  const ant = calcularAntiguedad('2026-06-01', '2025-01-01');
  assert.equal(ant.dias_totales, 0);
  const t = crearTrabajadorBase({ fecha_ingreso: '2026-06-01' });
  const p = calcularPrestacionesSociales(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, '2025-01-01');
  assert.equal(p.saldo_neto_prestaciones, 0);
});

test('12. Comparador Independiente: 0,00 diferencia (salario fijo)', () => {
  const t = crearTrabajadorBase();
  const corte = '2026-06-01';
  const inputLiq = { fecha_egreso: corte, motivo_terminacion: 'renuncia_voluntaria' as const };
  const comp = ejecutarComparadorAuditoriaLegal({
    trabajador: t,
    parametros: PARAMETROS_LEGALES_INICIALES,
    empresa: EMPRESA_BASE,
    fechaCorteISO: corte,
    motivoEgreso: 'renuncia_voluntaria',
    inputLiquidacion: inputLiq,
    motorPrincipal: {
      prestaciones: calcularPrestacionesSociales(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte),
      vacaciones: calcularVacaciones(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte),
      utilidades: calcularUtilidades(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte, 2026),
      liquidacion: calcularLiquidacion(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, inputLiq),
    },
  });
  assert.equal(comp.total_diferencias, 0);
});

test('13. Comparador Independiente: 0,00 diferencia (salario mixto + anticipo + capitalización)', () => {
  const t = crearTrabajadorBase({
    tipo_salario: 'mixto',
    capitalizar_intereses_prestaciones: true,
    anticipos_prestaciones: [{ id: 'a1', fecha: '2024-06-15', monto: 500, motivo: 'Educación', registrado_por: 'test' }],
  });
  const corte = '2026-06-01';
  const inputLiq = { fecha_egreso: corte, motivo_terminacion: 'mutuo_acuerdo' as const };
  const comp = ejecutarComparadorAuditoriaLegal({
    trabajador: t,
    parametros: PARAMETROS_LEGALES_INICIALES,
    empresa: EMPRESA_BASE,
    fechaCorteISO: corte,
    motivoEgreso: 'mutuo_acuerdo',
    inputLiquidacion: inputLiq,
    motorPrincipal: {
      prestaciones: calcularPrestacionesSociales(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte),
      vacaciones: calcularVacaciones(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte),
      utilidades: calcularUtilidades(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte, 2026),
      liquidacion: calcularLiquidacion(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, inputLiq),
    },
  });
  assert.equal(comp.total_diferencias, 0);
});

test('14. Comparador Independiente: 0,00 diferencia (despido injustificado Art. 92)', () => {
  const t = crearTrabajadorBase({ fecha_ingreso: '2022-03-01' });
  const corte = '2026-06-01';
  const inputLiq = { fecha_egreso: corte, motivo_terminacion: 'despido_injustificado' as const };
  const comp = ejecutarComparadorAuditoriaLegal({
    trabajador: t,
    parametros: PARAMETROS_LEGALES_INICIALES,
    empresa: EMPRESA_BASE,
    fechaCorteISO: corte,
    motivoEgreso: 'despido_injustificado',
    inputLiquidacion: inputLiq,
    motorPrincipal: {
      prestaciones: calcularPrestacionesSociales(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte),
      vacaciones: calcularVacaciones(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte),
      utilidades: calcularUtilidades(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, corte, 2026),
      liquidacion: calcularLiquidacion(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, inputLiq),
    },
  });
  assert.equal(comp.total_diferencias, 0);
});

test('15. Horas extras diurnas (+50%), nocturnas (×1,95), bono nocturno (+30%) y feriado (+150%)', () => {
  const t = crearTrabajadorBase(); // Salario normal = 600 -> diario 20 -> hora 2.50 (diurna 8h)
  const r = calcularHorasExtrasYJornada(
    t,
    PARAMETROS_LEGALES_INICIALES,
    EMPRESA_BASE,
    {
      horas_extras_diurnas: 4,
      horas_extras_nocturnas: 2,
      horas_nocturnas_ordinarias: 4,
      dias_feriados_trabajados: 1,
      dias_descanso_trabajados: 0,
      dias_inasistencia_injustificada: 0,
    },
    '2026-06-01'
  );
  assert.equal(r.salario_por_hora, 2.5);
  assert.equal(r.valor_hora_extra_diurna, 3.75);
  assert.equal(r.valor_hora_extra_nocturna, 4.88);
  assert.equal(r.monto_horas_extras_diurnas, 15);
  assert.equal(r.monto_bono_nocturno, 3);
  assert.equal(r.monto_feriados_trabajados, 30);
});

test('16. Jornada mixta (7,5h/día · 37,5h/sem) y alerta de descanso compensatorio Art. 188', () => {
  const t = crearTrabajadorBase({ jornada: 'mixta' });
  const r = calcularHorasExtrasYJornada(
    t,
    PARAMETROS_LEGALES_INICIALES,
    EMPRESA_BASE,
    {
      horas_extras_diurnas: 0,
      horas_extras_nocturnas: 0,
      horas_nocturnas_ordinarias: 0,
      dias_feriados_trabajados: 0,
      dias_descanso_trabajados: 1,
      dias_inasistencia_injustificada: 0,
    },
    '2026-06-01'
  );
  assert.equal(r.horas_diarias_jornada, 7.5);
  assert.equal(r.limite_semanal_horas, 37.5);
  assert.ok(r.advertencias.some((a) => a.includes('188')));
});

test('17. Indemnización Art. 83 LOTTT por ruptura anticipada de contrato a tiempo determinado', () => {
  const t = crearTrabajadorBase();
  const ind = calcularIndemnizacionEspecial(
    t,
    PARAMETROS_LEGALES_INICIALES,
    EMPRESA_BASE,
    'contrato_tiempo_determinado_art_83',
    '2026-06-01',
    '2026-07-01'
  );
  assert.equal(ind.monto_total, 600); // 30 días × 20/día
});

test('18. Relación laboral menor a 3 meses (Art. 142 literal f: 5 días por mes o fracción)', () => {
  const t = crearTrabajadorBase({ fecha_ingreso: '2026-04-15' });
  const ind = calcularIndemnizacionEspecial(
    t,
    PARAMETROS_LEGALES_INICIALES,
    EMPRESA_BASE,
    'relacion_menor_tres_meses_art_142f',
    '2026-06-01'
  );
  assert.ok(ind.monto_total > 0);
  assert.ok(ind.dias_o_meses_considerados.includes('10 días')); // 48 días -> 2 meses/fracción -> 10 días
});

test('19. Maternidad (182 días + fuero 2 años), Paternidad (14 días) y Reposo común IVSS (3d + 66,67%)', () => {
  const t = crearTrabajadorBase();
  const mat = calcularPermisoOReposo(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, 'maternidad', '2026-06-01');
  assert.equal(mat.dias_totales, 182);
  assert.ok(mat.fecha_fin_inamovilidad);

  const pat = calcularPermisoOReposo(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, 'paternidad', '2026-06-01');
  assert.equal(pat.dias_totales, 14);
  assert.equal(pat.monto_estimado_patrono, 280);

  const rep = calcularPermisoOReposo(t, PARAMETROS_LEGALES_INICIALES, EMPRESA_BASE, 'reposo_enfermedad_comun', '2026-06-01', 10);
  assert.equal(rep.dias_cargo_patrono, 3);
  assert.equal(rep.dias_cargo_ivss, 7);
  assert.equal(rep.monto_estimado_patrono, 60);
});

test('20. Cestaticket Socialista y descuento proporcional por inasistencia injustificada', () => {
  const c = calcularCestaticketSocialista(1800, 'VES', 45, 3, 2);
  assert.equal(c.valor_diario, 60);
  assert.equal(c.descuento_inasistencias, 180);
  assert.equal(c.monto_neto_a_pagar, 1620);
});

test('21. Contexto temporal reutilizable (caso Juan Pérez · Bs. 325.000 · 01/01/2022 → 30/11/2026)', () => {
  const ctx = crearContextoEjemplo();
  const { trabajador, empresa, parametros, fechaCorteEfectiva, tieneDatosMinimos } = construirEntidadesCalculo(ctx);
  assert.equal(tieneDatosMinimos, true);
  assert.equal(trabajador.moneda_pago, 'VES');
  assert.equal(empresa.moneda_base, 'VES');
  assert.equal(fechaCorteEfectiva, '2026-11-30');
  const vac = calcularVacaciones(trabajador, parametros, empresa, fechaCorteEfectiva);
  const prest = calcularPrestacionesSociales(trabajador, parametros, empresa, fechaCorteEfectiva);
  const liq = calcularLiquidacion(trabajador, parametros, empresa, {
    fecha_egreso: fechaCorteEfectiva,
    motivo_terminacion: 'renuncia_voluntaria',
  });
  assert.ok(vac.total_vacaciones_y_bono > 0);
  assert.ok(prest.saldo_neto_prestaciones > 0);
  assert.ok(liq.total_neto_a_pagar > 0);
});

test('22. Protección CSV contra inyección de fórmulas (=, +, -, @)', () => {
  assert.equal(neutralizarCeldaCSV('=CMD()'), `"'=CMD()"`);
  assert.equal(neutralizarCeldaCSV('+SUM(A1:A2)'), `"'+SUM(A1:A2)"`);
  assert.equal(neutralizarCeldaCSV('-100'), `"'-100"`);
  assert.equal(neutralizarCeldaCSV('@evil'), `"'@evil"`);
});

test('23. Formato numérico venezolano: miles con punto, decimales con coma y moneda Bs./US$', () => {
  assert.equal(formatearNumeroVenezolano(325000, 0, false), '325.000');
  assert.equal(formatearNumeroVenezolano(1250000, 0, false), '1.250.000');
  assert.equal(formatearNumeroVenezolano(1250000.5, 2, false), '1.250.000,50');
  assert.equal(formatearNumeroVenezolano(9850.75, 2, false), '9.850,75');
  assert.equal(formatearMontoMonedaVE(325000, 'VES'), 'Bs. 325.000,00');
  assert.equal(formatearMontoMonedaVE(1250000.5, 'VES'), 'Bs. 1.250.000,50');
  assert.equal(formatearMontoMonedaVE(9850.75, 'USD'), 'US$ 9.850,75');
});

test('24. Parseo de montos pegados o escritos en formato venezolano, anglosajón o con prefijo', () => {
  assert.equal(parsearMontoVenezolano('325000'), 325000);
  assert.equal(parsearMontoVenezolano('325.000'), 325000);
  assert.equal(parsearMontoVenezolano('1.250.000'), 1250000);
  assert.equal(parsearMontoVenezolano('1.250.000,50'), 1250000.5);
  assert.equal(parsearMontoVenezolano('9.850,75'), 9850.75);
  assert.equal(parsearMontoVenezolano('1,250,000.50'), 1250000.5);
  assert.equal(parsearMontoVenezolano('Bs. 325.000,00'), 325000);
  assert.equal(parsearMontoVenezolano('US$ 9.850,75'), 9850.75);
});

test('25. Edición en vivo de montos venezolanos y conversión canónica limpia', () => {
  assert.equal(formatearEntradaVenezolana('325000'), '325.000');
  assert.equal(formatearEntradaVenezolana('1250000,5'), '1.250.000,5');
  assert.equal(formatearEntradaVenezolana('1250000,50'), '1.250.000,50');
  assert.equal(formatearEntradaVenezolana('1250000,'), '1.250.000,');
  assert.equal(visualVenezolanoACanonico('1.250.000,50'), '1250000.5');
  assert.equal(visualVenezolanoACanonico('9.850,75'), '9850.75');
  assert.equal(canonicoAVisualVenezolano('1250000.5'), '1.250.000,50');
  assert.equal(canonicoAVisualVenezolano('325000'), '325.000');
});

test('26. Integridad matemática con montos venezolanos y respeto estricto de moneda (sin convertir Bs. ↔ US$)', () => {
  const ctxBs = {
    ...crearContextoEjemplo(),
    moneda: 'VES' as const,
    salario_mensual: '1.250.000,50',
  };
  const entBs = construirEntidadesCalculo(ctxBs);
  assert.equal(entBs.trabajador.salario_basico_mensual, 1250000.5);
  assert.equal(entBs.trabajador.moneda_pago, 'VES');
  const salBs = calcularSalarios(entBs.trabajador, entBs.parametros, entBs.empresa, entBs.fechaCorteEfectiva);
  assert.equal(salBs.salario_normal_mensual, 1250000.5);
  assert.equal(salBs.moneda, 'VES');

  const ctxUsd = {
    ...crearContextoEjemplo(),
    moneda: 'USD' as const,
    salario_mensual: '9.850,75',
  };
  const entUsd = construirEntidadesCalculo(ctxUsd);
  assert.equal(entUsd.trabajador.salario_basico_mensual, 9850.75);
  assert.equal(entUsd.trabajador.moneda_pago, 'USD');
  const salUsd = calcularSalarios(entUsd.trabajador, entUsd.parametros, entUsd.empresa, entUsd.fechaCorteEfectiva);
  assert.equal(salUsd.salario_normal_mensual, 9850.75);
  assert.equal(salUsd.moneda, 'USD');
});

test('27. Generación de explicación sencilla de conceptos para presentación completa en la PWA', () => {
  const expAsig = generarExplicacionSencillaConcepto(
    {
      concepto: 'Bono vacacional',
      cantidad: '18 días',
      base_aplicada: 'Bs. 10.833,33/día',
      formula: '18 × 10.833,33',
      monto: 195000,
      fundamento_legal: 'Art. 192 LOTTT',
      naturaleza: 'asignacion',
    },
    'VES'
  );
  assert.ok(expAsig.includes('Bs. 195.000,00'));
  assert.ok(expAsig.includes('Art. 192 LOTTT'));

  const expDed = generarExplicacionSencillaConcepto(
    {
      concepto: 'Retención INCES (0,5%)',
      cantidad: '0,5%',
      formula: 'Utilidades × 0,005',
      monto: 3250,
      fundamento_legal: 'Art. 49 Ley del INCES',
      naturaleza: 'deduccion',
    },
    'VES'
  );
  assert.ok(expDed.includes('descuenta'));
  assert.ok(expDed.includes('Bs. 3.250,00'));
});

async function ejecutarPruebasAsincronas() {
  const fetchOriginal = globalThis.fetch;
  try {
    // 28. Integración con Consultar Cédula (4 escenarios obligatorios)
    try {
      // Escenario A: Registro real verificable encontrado
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            nacionalidad: 'V',
            cedula: '14567890',
            nombre_completo: 'MARIA ELENA GONZALEZ PEREZ',
            fuente: 'CedulaVE',
            es_modo_pruebas: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )) as typeof fetch;

      const rOk = await consultarIdentidadPorCedula('V', '14.567.890');
      assert.equal(rOk.estado, 'encontrado');
      assert.equal(rOk.cedula, '14567890');
      assert.equal(rOk.nombre_completo, 'Maria Elena Gonzalez Perez');

      // Escenario B: 404 RECORD_NOT_FOUND -> no inventa nombre, no bloquea
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ codigo: 'RECORD_NOT_FOUND', mensaje: 'No encontrado' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch;

      const r404 = await consultarIdentidadPorCedula('V', '99999999');
      assert.equal(r404.estado, 'no_encontrado');
      assert.equal(r404.nombre_completo, undefined);
      assert.equal(r404.cedula, '99999999');

      // Escenario C: Respuesta en modo pruebas con placeholder CIUDADANO/A -> nunca inventa nombre
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            nacionalidad: 'V',
            cedula: '12345678',
            nombre_completo: 'CIUDADANO/A VENEZOLANO/A (V-12345678)',
            es_modo_pruebas: true,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )) as typeof fetch;

      const rMock = await consultarIdentidadPorCedula('V', '12345678');
      assert.equal(rMock.estado, 'no_encontrado');
      assert.equal(rMock.nombre_completo, undefined);

      // Escenario D: Error de conexión / red -> devuelve estado error sin lanzar excepción
      globalThis.fetch = (async () => {
        throw new Error('Network unreachable');
      }) as typeof fetch;

      const rErr = await consultarIdentidadPorCedula('E', '82345678');
      assert.equal(rErr.estado, 'error');
      assert.equal(rErr.nombre_completo, undefined);
      assert.equal(rErr.cedula, '82345678');

      pasadas++;
      console.log(
        '  [PASS] 28. Integración Consultar Cédula (verificado, 404, rechazo placeholder y error de red sin bloqueo)'
      );
    } catch (err) {
      fallidas++;
      console.error('  [FAIL] 28. Integración Consultar Cédula');
      console.error(`         ${err instanceof Error ? err.message : String(err)}`);
    }
  } finally {
    globalThis.fetch = fetchOriginal;
  }

  console.log(`\nResultado: ${pasadas} aprobadas, ${fallidas} fallidas de ${pasadas + fallidas} pruebas.`);
  if (fallidas > 0) {
    process.exit(1);
  }
}

void ejecutarPruebasAsincronas();

