/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Gestión de Contexto Temporal de Cálculo y Guardado Opcional Local — Calculadora Laboral Venezuela.
 *
 * PRINCIPIOS:
 * - No existe administración empresarial ni base de datos permanente obligatoria de empleados.
 * - Los datos del trabajador viven como un contexto temporal de la operación en curso.
 * - El usuario puede opcionalmente guardar cálculos en su propio dispositivo (localStorage),
 *   reutilizarlos o borrarlos individualmente o por completo en cualquier momento.
 * - Ningún dato personal sale del navegador del usuario.
 */

import type {
  AnticipoPrestaciones,
  CambioSalarial,
  DepositoPrestaciones,
  EmpresaConfig,
  PagoInteresesPrestaciones,
  ParametroLegalItem,
  RegistroUtilidades,
  RegistroVacaciones,
  TipoJornada,
  TipoSalario,
  Trabajador,
} from '../rrhh/types';
import { PARAMETROS_LEGALES_INICIALES } from '../rrhh/legalFramework';
import { esFechaISOValida, formatearFechaISO } from '../rrhh/calculationEngine';
import { parsearMontoVenezolano } from '../rrhh/venezuelanNumberFormat';

const SAVED_KEY = 'vx_calculadora_laboral_guardados_v1';
const DRAFT_KEY = 'vx_calculadora_laboral_borrador_v1';
const MAX_GUARDADOS = 40;

export type TipoCalculadoraId =
  | 'liquidacion'
  | 'prestaciones'
  | 'vacaciones'
  | 'utilidades'
  | 'salario'
  | 'horas_extras'
  | 'anticipos'
  | 'otros';

/**
 * Contexto temporal único del trabajador para la operación de cálculo en curso.
 * Se introduce una sola vez y es reutilizado automáticamente por todos los calculadores.
 */
export interface ContextoTrabajadorCalculo {
  nombre: string;
  nacionalidad: 'V' | 'E';
  cedula: string;
  fecha_ingreso: string;
  fecha_egreso: string; // Opcional (vacío = relación vigente / corte hoy)
  salario_mensual: string; // String para edición fluida sin saltos de cursor
  moneda: 'VES' | 'USD';
  tipo_salario: TipoSalario;
  jornada: TipoJornada;

  // Información adicional opcional (solo cuando corresponda)
  bonificaciones_salariales_mensuales: string;
  comisiones_promedio_mensual: string;
  beneficios_no_salariales_mensuales: string;
  cestaticket_mensual: string;
  dias_utilidades_anuales: string; // Mín. legal 30 días LOTTT
  tasa_cambio_bcv: string;
  tasa_interes_prestaciones_pct: string;
  capitalizar_intereses: boolean;
  nivel_riesgo_ivss: 'minimo' | 'medio' | 'maximo';
  es_sector_privado: boolean;
  es_emprendimiento_rne: boolean;
  inamovilidad_especial: boolean;

  // Historial salarial opcional (solo si hubo aumentos o salario variable/mixto)
  historial_salarial: CambioSalarial[];

  // Anticipos y pagos acreditables registrados para la operación en curso
  anticipos_prestaciones: AnticipoPrestaciones[];
  depositos_prestaciones: DepositoPrestaciones[];
  pagos_intereses: PagoInteresesPrestaciones[];
  vacaciones_disfrutadas: RegistroVacaciones[];
  utilidades_pagadas: RegistroUtilidades[];
}

export interface CalculoGuardadoLocal {
  id: string;
  guardado_en: string;
  tipo_calculo: TipoCalculadoraId;
  etiqueta_calculo: string;
  trabajador_nombre: string;
  trabajador_cedula: string;
  moneda: 'VES' | 'USD';
  total_referencial: number;
  resumen_corto: string;
  contexto: ContextoTrabajadorCalculo;
}

export function crearIdLocal(prefijo: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefijo}-${Date.now().toString(36)}-${rand}`;
}

export function crearContextoVacio(): ContextoTrabajadorCalculo {
  return {
    nombre: '',
    nacionalidad: 'V',
    cedula: '',
    fecha_ingreso: '',
    fecha_egreso: '',
    salario_mensual: '',
    moneda: 'VES',
    tipo_salario: 'fijo',
    jornada: 'diurna',
    bonificaciones_salariales_mensuales: '',
    comisiones_promedio_mensual: '',
    beneficios_no_salariales_mensuales: '',
    cestaticket_mensual: '',
    dias_utilidades_anuales: '30',
    tasa_cambio_bcv: '45',
    tasa_interes_prestaciones_pct: '',
    capitalizar_intereses: false,
    nivel_riesgo_ivss: 'minimo',
    es_sector_privado: true,
    es_emprendimiento_rne: false,
    inamovilidad_especial: false,
    historial_salarial: [],
    anticipos_prestaciones: [],
    depositos_prestaciones: [],
    pagos_intereses: [],
    vacaciones_disfrutadas: [],
    utilidades_pagadas: [],
  };
}

export function crearContextoEjemplo(): ContextoTrabajadorCalculo {
  return {
    ...crearContextoVacio(),
    nombre: 'Juan Pérez',
    nacionalidad: 'V',
    cedula: '12345678',
    fecha_ingreso: '2022-01-01',
    fecha_egreso: '2026-11-30',
    salario_mensual: '325000',
    moneda: 'VES',
    tipo_salario: 'fijo',
    jornada: 'diurna',
    dias_utilidades_anuales: '30',
    cestaticket_mensual: '1800',
    tasa_cambio_bcv: '45',
  };
}

/**
 * Convierte el contexto temporal del formulario en los contratos auditados
 * (Trabajador, EmpresaConfig y ParametroLegalItem[]) que consumen los motores legales.
 */
export function construirEntidadesCalculo(ctx: ContextoTrabajadorCalculo): {
  trabajador: Trabajador;
  empresa: EmpresaConfig;
  parametros: ParametroLegalItem[];
  fechaCorteEfectiva: string;
  tieneDatosMinimos: boolean;
  erroresBasicos: string[];
} {
  const erroresBasicos: string[] = [];
  const salarioNum = Math.max(0, parsearMontoVenezolano(ctx.salario_mensual));
  const bonosNum = Math.max(0, parsearMontoVenezolano(ctx.bonificaciones_salariales_mensuales));
  const comisionesNum = Math.max(0, parsearMontoVenezolano(ctx.comisiones_promedio_mensual));
  const noSalNum = Math.max(0, parsearMontoVenezolano(ctx.beneficios_no_salariales_mensuales));
  const cestaNum = Math.max(0, parsearMontoVenezolano(ctx.cestaticket_mensual));
  const diasUtil = Math.min(120, Math.max(30, Number(ctx.dias_utilidades_anuales) || 30));
  const tasaBcv = Math.max(0.01, parsearMontoVenezolano(ctx.tasa_cambio_bcv) || 45);

  if (!esFechaISOValida(ctx.fecha_ingreso)) {
    erroresBasicos.push('Indique una fecha de ingreso válida.');
  }
  if (salarioNum <= 0 && bonosNum <= 0 && comisionesNum <= 0) {
    erroresBasicos.push('Indique el salario mensual actual (mayor a 0).');
  }
  if (ctx.fecha_egreso && !esFechaISOValida(ctx.fecha_egreso)) {
    erroresBasicos.push('La fecha de egreso no tiene un formato válido.');
  }
  if (
    esFechaISOValida(ctx.fecha_ingreso) &&
    esFechaISOValida(ctx.fecha_egreso) &&
    ctx.fecha_egreso < ctx.fecha_ingreso
  ) {
    erroresBasicos.push('La fecha de egreso no puede ser anterior a la fecha de ingreso.');
  }

  const hoy = formatearFechaISO(new Date());
  const fechaIngresoSegura = esFechaISOValida(ctx.fecha_ingreso) ? ctx.fecha_ingreso : hoy;
  const fechaCorteEfectiva = esFechaISOValida(ctx.fecha_egreso) ? ctx.fecha_egreso : hoy;

  const nombreCompleto = (ctx.nombre || '').trim() || 'Trabajador';
  const partes = nombreCompleto.split(/\s+/);
  const nombres = partes.length > 1 ? partes.slice(0, -1).join(' ') : nombreCompleto;
  const apellidos = partes.length > 1 ? partes[partes.length - 1] : '';

  const historialOrdenado = [...(ctx.historial_salarial || [])].sort((a, b) =>
    a.fecha_vigencia.localeCompare(b.fecha_vigencia)
  );

  // Si el usuario no cargó historial manual, el motor usa el salario actual desde el ingreso
  const historialEfectivo: CambioSalarial[] =
    historialOrdenado.length > 0
      ? historialOrdenado
      : [
          {
            id: 'hs-actual',
            fecha_vigencia: fechaIngresoSegura,
            salario_basico_mensual: salarioNum,
            bonificaciones_salariales_mensuales: bonosNum,
            comisiones_promedio_mensual: comisionesNum,
            beneficios_no_salariales_mensuales: noSalNum,
            cestaticket_mensual: cestaNum,
            moneda: ctx.moneda,
            motivo: 'Salario de referencia ingresado',
            registrado_por: 'Cálculo temporal',
            registrado_en: new Date().toISOString(),
          },
        ];

  const trabajador: Trabajador = {
    id: 'calc-temp',
    nombres,
    apellidos,
    nacionalidad: ctx.nacionalidad,
    cedula: (ctx.cedula || '').replace(/\D/g, ''),
    fecha_nacimiento: '1990-01-01',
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
    fecha_ingreso: fechaIngresoSegura,
    fecha_egreso: esFechaISOValida(ctx.fecha_egreso) ? ctx.fecha_egreso : null,
    tipo_contrato: 'tiempo_indeterminado',
    jornada: ctx.jornada,
    horario_trabajo: '',
    dias_descanso: 'Sábado y Domingo',
    modalidad_remuneracion: 'mensual',
    estado_laboral: esFechaISOValida(ctx.fecha_egreso) ? 'retirado' : 'activo',
    motivo_egreso: null,
    inamovilidad_especial: ctx.inamovilidad_especial,
    capitalizar_intereses_prestaciones: ctx.capitalizar_intereses,
    tipo_salario: ctx.tipo_salario,
    salario_basico_mensual: salarioNum,
    bonificaciones_salariales_mensuales: bonosNum,
    comisiones_promedio_mensual: comisionesNum,
    otros_conceptos_salariales_mensuales: 0,
    beneficios_no_salariales_mensuales: noSalNum,
    cestaticket_mensual: cestaNum,
    moneda_pago: ctx.moneda,
    historial_salarial: historialEfectivo,
    anticipos_prestaciones: ctx.anticipos_prestaciones || [],
    depositos_prestaciones: ctx.depositos_prestaciones || [],
    pagos_intereses: ctx.pagos_intereses || [],
    vacaciones_registros: ctx.vacaciones_disfrutadas || [],
    utilidades_registros: ctx.utilidades_pagadas || [],
    asistencias: [],
    permisos_reposos: [],
    creado_en: new Date().toISOString(),
    actualizado_en: new Date().toISOString(),
  };

  const empresa: EmpresaConfig = {
    razon_social: 'A mano · Calculadora Laboral',
    rif: 'Referencial',
    direccion_fiscal: 'República Bolivariana de Venezuela',
    nivel_riesgo_ivss: ctx.nivel_riesgo_ivss,
    es_sector_privado: ctx.es_sector_privado,
    es_emprendimiento_rne: ctx.es_emprendimiento_rne,
    dias_utilidades_empresa: diasUtil,
    moneda_base: ctx.moneda,
    tasa_cambio_aplicable: tasaBcv,
    decimales_redondeo: 2,
    actualizado_en: new Date().toISOString(),
  };

  // Permitir ajuste opcional de tasa de interés BCV de prestaciones en la operación en curso
  const tasaIntManual = Number(String(ctx.tasa_interes_prestaciones_pct).replace(',', '.'));
  const parametros: ParametroLegalItem[] =
    ctx.tasa_interes_prestaciones_pct.trim() !== '' && Number.isFinite(tasaIntManual) && tasaIntManual >= 0
      ? PARAMETROS_LEGALES_INICIALES.map((p) =>
          p.clave === 'tasa_interes_prestaciones_anual' && !p.fecha_vigencia_fin
            ? { ...p, valor: tasaIntManual, fuente_legal: `${p.fuente_legal} (tasa ajustada por el usuario)` }
            : p
        )
      : PARAMETROS_LEGALES_INICIALES;

  return {
    trabajador,
    empresa,
    parametros,
    fechaCorteEfectiva,
    tieneDatosMinimos: erroresBasicos.length === 0,
    erroresBasicos,
  };
}

// ============================================================================
// PERSISTENCIA TEMPORAL DE SESIÓN Y GUARDADO OPCIONAL PRIVADO EN DISPOSITIVO
// ============================================================================

export function cargarBorradorSesion(): ContextoTrabajadorCalculo {
  try {
    if (typeof sessionStorage === 'undefined') return crearContextoVacio();
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return crearContextoVacio();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return crearContextoVacio();
    return { ...crearContextoVacio(), ...parsed };
  } catch {
    return crearContextoVacio();
  }
}

export function guardarBorradorSesion(ctx: ContextoTrabajadorCalculo): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(ctx));
  } catch {
    // Ignorar en entornos sin sessionStorage
  }
}

export function limpiarBorradorSesion(): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // noop
  }
}

export function listarCalculosGuardados(): CalculoGuardadoLocal[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function guardarCalculoEnDispositivo(item: Omit<CalculoGuardadoLocal, 'id' | 'guardado_en'>): CalculoGuardadoLocal[] {
  const actuales = listarCalculosGuardados();
  const nuevo: CalculoGuardadoLocal = {
    ...item,
    id: crearIdLocal('calc'),
    guardado_en: new Date().toISOString(),
  };
  const lista = [nuevo, ...actuales].slice(0, MAX_GUARDADOS);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SAVED_KEY, JSON.stringify(lista));
    }
  } catch {
    // noop
  }
  return lista;
}

export function eliminarCalculoGuardado(id: string): CalculoGuardadoLocal[] {
  const lista = listarCalculosGuardados().filter((c) => c.id !== id);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SAVED_KEY, JSON.stringify(lista));
    }
  } catch {
    // noop
  }
  return lista;
}

export function borrarTodosCalculosGuardados(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SAVED_KEY);
    }
  } catch {
    // noop
  }
}
