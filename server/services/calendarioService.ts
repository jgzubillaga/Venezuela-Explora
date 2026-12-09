/**
 * Motor de Reglas Tributarias y Calendario Fiscal Venezolano (2026)
 *
 * Fundamentos normativos:
 * - Providencia Administrativa del SENIAT sobre Calendario de Sujetos Pasivos Especiales
 * - Ley de Impuesto sobre la Renta (ISLR) y Reglamento
 * - Ley de Impuesto al Valor Agregado (IVA) y Reglamento
 * - Ley de Impuesto a las Grandes Transacciones Financieras (IGTF)
 * - Código Orgánico Tributario (COT) vigente
 */

export type TipoContribuyenteTributario =
  | 'especial' // Sujeto Pasivo Especial (SPE)
  | 'ordinario' // Contribuyente Ordinario
  | 'persona_natural'
  | 'persona_juridica';

export type TipoTributo =
  | 'IVA'
  | 'ISLR_DEFINITIVA'
  | 'ISLR_ANTICIPO'
  | 'IGTF'
  | 'RETENCIONES_IVA'
  | 'RETENCIONES_ISLR';

export interface ObligacionFiscal {
  id: string;
  tributo: TipoTributo;
  nombreTributo: string;
  descripcion: string;
  tipoContribuyente: TipoContribuyenteTributario[];
  terminalRifAplica: string; // "0 y 1", "2 y 3", "Todos", etc.
  terminalesNumericos: number[]; // [0, 1]
  periodoImpositivo: string;
  fechaLimite: string; // AAAA-MM-DD
  fechaLimiteFormateada: string; // DD/MM/AAAA
  baseLegal: string;
  gacetaOProvidencia: string;
  frecuencia: 'Quincenal' | 'Mensual' | 'Anual';
  estadoVerificacion: 'Oficial Confirmado 2026' | 'Normativa General Vigente';
  instruccionesPago?: string;
}

export const OBLIGACIONES_CALENDARIO_2026: ObligacionFiscal[] = [
  // 1. ISLR Declaración Definitiva Anual (Ejercicio 2025 presentado en 2026)
  {
    id: 'islr-def-2026-gen',
    tributo: 'ISLR_DEFINITIVA',
    nombreTributo: 'Declaración Definitiva de ISLR (Ejercicio Fiscal 2025)',
    descripcion:
      'Presentación y pago de la declaración anual de rentas para personas naturales y jurídicas no calificadas como sujetos pasivos especiales con ejercicio fiscal del 01/01 al 31/12.',
    tipoContribuyente: ['ordinario', 'persona_natural', 'persona_juridica'],
    terminalRifAplica: 'Todos los terminales de RIF',
    terminalesNumericos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    periodoImpositivo: 'Ejercicio Anual 2025',
    fechaLimite: '2026-03-31',
    fechaLimiteFormateada: '31/03/2026',
    baseLegal: 'Artículo 146 del Reglamento de la Ley de Impuesto sobre la Renta',
    gacetaOProvidencia: 'Ley de ISLR (G.O. Extraordinaria N° 6.210)',
    frecuencia: 'Anual',
    estadoVerificacion: 'Normativa General Vigente',
    instruccionesPago:
      'Las personas naturales pueden fraccionar el pago en hasta tres (3) porciones: primera hasta el 31/03/2026, segunda a los 20 días continuos y tercera a los 40 días continuos.',
  },

  // 2. SPE: Declaración de IVA y Anticipos ISLR (Febrero 2026 - 1ra Quincena)
  {
    id: 'spe-iva-feb26-q1-01',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (1ra Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 0 y 1',
    terminalesNumericos: [0, 1],
    periodoImpositivo: '01/02/2026 al 15/02/2026',
    fechaLimite: '2026-02-18',
    fechaLimiteFormateada: '18/02/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q1-23',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (1ra Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 2 y 3',
    terminalesNumericos: [2, 3],
    periodoImpositivo: '01/02/2026 al 15/02/2026',
    fechaLimite: '2026-02-19',
    fechaLimiteFormateada: '19/02/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q1-45',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (1ra Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 4 y 5',
    terminalesNumericos: [4, 5],
    periodoImpositivo: '01/02/2026 al 15/02/2026',
    fechaLimite: '2026-02-20',
    fechaLimiteFormateada: '20/02/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q1-67',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (1ra Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 6 y 7',
    terminalesNumericos: [6, 7],
    periodoImpositivo: '01/02/2026 al 15/02/2026',
    fechaLimite: '2026-02-23',
    fechaLimiteFormateada: '23/02/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q1-89',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (1ra Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 8 y 9',
    terminalesNumericos: [8, 9],
    periodoImpositivo: '01/02/2026 al 15/02/2026',
    fechaLimite: '2026-02-24',
    fechaLimiteFormateada: '24/02/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },

  // 3. SPE: Segunda Quincena Febrero 2026 (Vence a inicios de Marzo)
  {
    id: 'spe-iva-feb26-q2-01',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (2da Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 0 y 1',
    terminalesNumericos: [0, 1],
    periodoImpositivo: '16/02/2026 al 28/02/2026',
    fechaLimite: '2026-03-05',
    fechaLimiteFormateada: '05/03/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q2-23',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (2da Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 2 y 3',
    terminalesNumericos: [2, 3],
    periodoImpositivo: '16/02/2026 al 28/02/2026',
    fechaLimite: '2026-03-06',
    fechaLimiteFormateada: '06/03/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q2-45',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (2da Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 4 y 5',
    terminalesNumericos: [4, 5],
    periodoImpositivo: '16/02/2026 al 28/02/2026',
    fechaLimite: '2026-03-09',
    fechaLimiteFormateada: '09/03/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q2-67',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (2da Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 6 y 7',
    terminalesNumericos: [6, 7],
    periodoImpositivo: '16/02/2026 al 28/02/2026',
    fechaLimite: '2026-03-10',
    fechaLimiteFormateada: '10/03/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },
  {
    id: 'spe-iva-feb26-q2-89',
    tributo: 'IVA',
    nombreTributo: 'IVA y Anticipos de ISLR - SPE (2da Quincena Febrero 2026)',
    descripcion:
      'Declaración y pago de retenciones de IVA, IVA quincenal y anticipos de ISLR para Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Terminales 8 y 9',
    terminalesNumericos: [8, 9],
    periodoImpositivo: '16/02/2026 al 28/02/2026',
    fechaLimite: '2026-03-11',
    fechaLimiteFormateada: '11/03/2026',
    baseLegal: 'Providencia Administrativa sobre Sujetos Pasivos Especiales SNAT/2025/000109',
    gacetaOProvidencia: 'G.O. N° 42.850',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Oficial Confirmado 2026',
  },

  // 4. Contribuyentes Ordinarios: Declaración Mensual de IVA (15 días continuos)
  {
    id: 'ord-iva-mensual-feb26',
    tributo: 'IVA',
    nombreTributo: 'Declaración Mensual de IVA - Contribuyentes Ordinarios',
    descripcion:
      'Declaración mensual de las operaciones gravadas, exentas y exoneradas realizadas en el mes anterior por contribuyentes ordinarios.',
    tipoContribuyente: ['ordinario', 'persona_juridica', 'persona_natural'],
    terminalRifAplica: 'Todos los terminales de RIF',
    terminalesNumericos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    periodoImpositivo: 'Mes de Enero 2026',
    fechaLimite: '2026-02-15',
    fechaLimiteFormateada: '15/02/2026',
    baseLegal: 'Artículo 60 del Reglamento General de la Ley de IVA',
    gacetaOProvidencia: 'Decreto N° 5.196 / G.O. Ext. N° 6.507',
    frecuencia: 'Mensual',
    estadoVerificacion: 'Normativa General Vigente',
  },

  // 5. IGTF (Impuesto a las Grandes Transacciones Financieras)
  {
    id: 'igtf-mensual-gen',
    tributo: 'IGTF',
    nombreTributo: 'Declaración y Enteramiento del IGTF (Moneda Extranjera / SPE)',
    descripcion:
      'Enteramiento del impuesto cobrado sobre pagos en divisas o criptomonedas no emitidas por la República realizados ante Sujetos Pasivos Especiales.',
    tipoContribuyente: ['especial'],
    terminalRifAplica: 'Según cronograma quincenal de SPE',
    terminalesNumericos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    periodoImpositivo: 'Quincenal concurrente con IVA',
    fechaLimite: '2026-02-18',
    fechaLimiteFormateada: '18/02/2026',
    baseLegal: 'Ley de Impuesto a las Grandes Transacciones Financieras (Reforma 2022/2026)',
    gacetaOProvidencia: 'G.O. Extraordinaria N° 6.687',
    frecuencia: 'Quincenal',
    estadoVerificacion: 'Normativa General Vigente',
  },

  // 6. Retenciones de ISLR Sueldos y Salarios / Honorarios Profesionales
  {
    id: 'ret-islr-mensual-ord',
    tributo: 'RETENCIONES_ISLR',
    nombreTributo: 'Enteramiento de Retenciones de ISLR (AR-I y Varios)',
    descripcion:
      'Enteramiento al Fisco Nacional del monto retenido a empleados bajo relación de dependencia y honorarios profesionales.',
    tipoContribuyente: ['ordinario', 'persona_juridica'],
    terminalRifAplica: 'Todos los terminales de RIF',
    terminalesNumericos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    periodoImpositivo: 'Dentro de los primeros 10 días continuos del mes',
    fechaLimite: '2026-02-10',
    fechaLimiteFormateada: '10/02/2026',
    baseLegal: 'Decreto N° 1.808 (Reglamento Parcial de la Ley de ISLR en materia de Retenciones)',
    gacetaOProvidencia: 'G.O. N° 36.203',
    frecuencia: 'Mensual',
    estadoVerificacion: 'Normativa General Vigente',
  },
];

/**
 * Consulta las obligaciones tributarias filtradas por tipo de contribuyente y terminal de RIF
 */
export function consultarCalendarioTributario(filtros?: {
  tipoContribuyente?: TipoContribuyenteTributario;
  terminalRif?: number;
  tributo?: TipoTributo;
}): {
  obligaciones: ObligacionFiscal[];
  total: number;
  fuentesOficiales: string[];
} {
  let resultado = OBLIGACIONES_CALENDARIO_2026;

  if (filtros?.tipoContribuyente) {
    resultado = resultado.filter((o) =>
      o.tipoContribuyente.includes(filtros.tipoContribuyente!)
    );
  }

  if (typeof filtros?.terminalRif === 'number' && !isNaN(filtros.terminalRif)) {
    resultado = resultado.filter((o) =>
      o.terminalesNumericos.includes(filtros.terminalRif!)
    );
  }

  if (filtros?.tributo) {
    resultado = resultado.filter((o) => o.tributo === filtros.tributo);
  }

  return {
    obligaciones: resultado,
    total: resultado.length,
    fuentesOficiales: [
      'SENIAT · Servicio Nacional Integrado de Administración Aduanera y Tributaria',
      'Providencia Administrativa SNAT/2025/000109 (Gaceta Oficial N° 42.850)',
      'Ley de Impuesto sobre la Renta (ISLR)',
      'Ley de Impuesto al Valor Agregado (IVA)',
    ],
  };
}
