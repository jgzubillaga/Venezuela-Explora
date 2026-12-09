/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Generador Unificado de Documentos Laborales en PDF (jsPDF), Excel/CSV con neutralización
 * de fórmulas, respaldo JSON y Vista Previa estructurada antes de descargar.
 * Cubre todos los documentos legales laborales venezolanos + Comparador de Auditoría Legal.
 */

import { jsPDF } from 'jspdf';
import type {
  CalculoLiquidacionResult,
  CalculoPrestacionesResult,
  CalculoSalarialResult,
  CalculoSeguridadSocialResult,
  CalculoUtilidadesResult,
  CalculoVacacionesResult,
  ConceptoCalculoDetalle,
  EmpresaConfig,
  InformeAuditoriaLaboral,
  InformeComparadorLegal,
  ReciboNomina,
  RegistroVacaciones,
  Trabajador,
} from '../rrhh/types';
import {
  formatearMontoMonedaVE,
  formatearNumeroVenezolano,
} from '../rrhh/venezuelanNumberFormat';

export interface SeguridadSocialConsolidada {
  fecha_corte: string;
  lunes_mes: number;
  total_trabajadores_activos: number;
  detalles: Array<{
    trabajador_id: string;
    trabajador_nombre: string;
    trabajador_cedula: string;
    cargo: string;
    calculo: CalculoSeguridadSocialResult;
  }>;
}

export interface VistaPreviaDocumento {
  titulo: string;
  subtitulo: string;
  empresa: EmpresaConfig;
  trabajador?: {
    nombre: string;
    cedula: string;
    cargo: string;
    departamento: string;
    fecha_ingreso: string;
    contrato: string;
  };
  parrafos?: string[];
  filas?: Array<{
    concepto: string;
    detalle?: string;
    monto: string;
    naturaleza?: 'asignacion' | 'deduccion' | 'informativo' | 'aporte_patronal';
  }>;
  totales?: Array<{ etiqueta: string; valor: string; destacado?: boolean }>;
  advertencias?: string[];
  onDescargarPdf: () => void;
  onDescargarCsv?: () => void;
}

export function formatMonto(valor: number, moneda: 'VES' | 'USD' = 'USD'): string {
  return formatearMontoMonedaVE(Number(valor || 0), moneda);
}

/**
 * Neutraliza fórmulas potencialmente maliciosas (=, +, -, @, tab, CR) antes de exportar a CSV/Excel.
 */
export function neutralizarCeldaCSV(valor: unknown): string {
  let texto = valor === null || valor === undefined ? '' : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = `'${texto}`;
  }
  const escapado = texto.replace(/"/g, '""');
  return `"${escapado}"`;
}

export function descargarArchivoTexto(contenido: string, nombreArchivo: string, tipoMime: string): void {
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function crearPdfConMembrete(
  empresa: EmpresaConfig,
  tituloDocumento: string,
  subtitulo?: string
): { doc: jsPDF; y: number } {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(248, 216, 0);
  doc.rect(0, 0, pageWidth / 3, 2.5, 'F');
  doc.setFillColor(0, 39, 122);
  doc.rect(pageWidth / 3, 0, pageWidth / 3, 2.5, 'F');
  doc.setFillColor(200, 0, 16);
  doc.rect((pageWidth / 3) * 2, 0, pageWidth / 3, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(0, 39, 122);
  doc.text(empresa.razon_social, 15, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`RIF: ${empresa.rif}  |  ${empresa.direccion_fiscal}`, 15, 18);
  doc.text(`Emitido: ${new Date().toLocaleDateString('es-VE')} · Sistema Integral de RRHH Venezuela`, 15, 22.5);

  doc.setDrawColor(203, 213, 225);
  doc.line(15, 25, pageWidth - 15, 25);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(tituloDocumento.toUpperCase(), 15, 33);

  let y = 39;
  if (subtitulo) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(subtitulo, 15, y);
    y += 6;
  }

  return { doc, y };
}

function asegurarEspacio(doc: jsPDF, y: number, requerido = 18): number {
  if (y + requerido > 258) {
    doc.addPage();
    return 18;
  }
  return y;
}

function dibujarBloqueTrabajador(doc: jsPDF, y: number, t: Trabajador): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, y, pageWidth - 30, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${t.nombres} ${t.apellidos} (${t.nacionalidad}-${t.cedula})`, 19, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Código: ${t.codigo_interno}  |  Cargo: ${t.cargo}  |  Dpto.: ${t.departamento}`, 19, y + 12.5);
  doc.text(
    `Ingreso: ${t.fecha_ingreso}  |  Jornada: ${t.jornada}  |  Contrato: ${t.tipo_contrato.replace(/_/g, ' ')}`,
    19,
    y + 18
  );
  doc.text(`Centro de trabajo: ${t.centro_trabajo}  |  Estado: ${t.estado_laboral.toUpperCase()}`, 19, y + 22.5);
  return y + 29;
}

function dibujarTablaConceptos(
  doc: jsPDF,
  yInicial: number,
  conceptos: ConceptoCalculoDetalle[],
  moneda: 'VES' | 'USD'
): number {
  let y = yInicial;
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(0, 39, 122);
  doc.rect(15, y, pageWidth - 30, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('CONCEPTO Y FÓRMULA / FUNDAMENTO LEGAL', 18, y + 4.8);
  doc.text('MONTO', pageWidth - 18, y + 4.8, { align: 'right' });
  y += 9;

  for (const item of conceptos) {
    y = asegurarEspacio(doc, y, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const lineasTitulo = doc.splitTextToSize(item.concepto, 138);
    doc.text(lineasTitulo, 18, y);

    doc.setTextColor(item.naturaleza === 'deduccion' ? 185 : 15, item.naturaleza === 'deduccion' ? 28 : 23, 42);
    const signo = item.naturaleza === 'deduccion' ? '− ' : '';
    doc.text(`${signo}${formatMonto(item.monto, moneda)}`, pageWidth - 18, y, { align: 'right' });

    y += lineasTitulo.length * 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const meta = [item.cantidad, item.formula, item.fundamento_legal].filter(Boolean).join(' · ');
    const lineasMeta = doc.splitTextToSize(meta, 150);
    doc.text(lineasMeta, 18, y);
    y += lineasMeta.length * 3.5 + 2.5;

    doc.setDrawColor(241, 245, 249);
    doc.line(15, y - 1, pageWidth - 15, y - 1);
  }

  return y + 3;
}

function dibujarFirmas(doc: jsPDF, yInicial: number, nombreTrabajador: string, cedula: string): void {
  const y = asegurarEspacio(doc, yInicial + 14, 28);
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setDrawColor(100, 116, 139);
  doc.line(22, y + 12, 92, y + 12);
  doc.line(pageWidth - 92, y + 12, pageWidth - 22, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Por la Entidad de Trabajo', 57, y + 17, { align: 'center' });
  doc.text(nombreTrabajador, pageWidth - 57, y + 17, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Firma autorizada y sello', 57, y + 21, { align: 'center' });
  doc.text(`C.I.: ${cedula} · Firma y Huella`, pageWidth - 57, y + 21, { align: 'center' });
}

// 1. Expediente Laboral PDF
export function pdfExpedienteLaboral(empresa: EmpresaConfig, t: Trabajador, sal: CalculoSalarialResult) {
  const { doc, y: y0 } = crearPdfConMembrete(empresa, 'Expediente Laboral Individual', `Código ${t.codigo_interno}`);
  let y = dibujarBloqueTrabajador(doc, y0, t);

  const secciones: Array<[string, string[]]> = [
    [
      'Datos Personales y Contacto',
      [
        `Fecha de nacimiento: ${t.fecha_nacimiento}  |  Estado civil: ${t.estado_civil}`,
        `Dirección: ${t.direccion || 'No registrada'}`,
        `Teléfono: ${t.telefono || 'No registrado'}  |  Correo: ${t.correo || 'No registrado'}`,
        `Emergencia: ${t.contacto_emergencia_nombre || 'N/D'} (${t.contacto_emergencia_telefono || 'N/D'})`,
      ],
    ],
    [
      'Condiciones Laborales y Salariales Vigentes',
      [
        `Horario: ${t.horario_trabajo}  |  Descanso: ${t.dias_descanso}`,
        `Tipo salario: ${t.tipo_salario}  |  Modalidad de pago: ${t.modalidad_remuneracion}`,
        `Salario básico: ${formatMonto(sal.salario_basico_mensual, sal.moneda)}  |  Salario normal: ${formatMonto(sal.salario_normal_mensual, sal.moneda)}`,
        `Salario integral mensual: ${formatMonto(sal.salario_integral_mensual, sal.moneda)}  |  Integral diario: ${formatMonto(sal.salario_base_prestaciones_diario, sal.moneda)}`,
        `Beneficios no salariales: ${formatMonto(sal.beneficios_no_salariales_mensuales, sal.moneda)}  |  Cestaticket: ${formatMonto(sal.cestaticket_mensual, sal.moneda)}`,
      ],
    ],
  ];

  for (const [titulo, lineas] of secciones) {
    y = asegurarEspacio(doc, y, 25);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(0, 39, 122);
    doc.text(titulo, 15, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    for (const ln of lineas) {
      const split = doc.splitTextToSize(ln, 180);
      doc.text(split, 17, y);
      y += split.length * 4.5;
    }
    y += 4;
  }

  y = asegurarEspacio(doc, y, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 39, 122);
  doc.text(`Historial Salarial (${t.historial_salarial.length} registro(s))`, 15, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const h of t.historial_salarial) {
    y = asegurarEspacio(doc, y, 8);
    doc.text(
      `• ${h.fecha_vigencia}: Básico ${formatMonto(h.salario_basico_mensual, h.moneda)} + Bonos sal. ${formatMonto(h.bonificaciones_salariales_mensuales, h.moneda)} + Com. ${formatMonto(h.comisiones_promedio_mensual, h.moneda)} (${h.motivo})`,
      17,
      y
    );
    y += 4.8;
  }

  dibujarFirmas(doc, y, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Expediente_${t.codigo_interno}_${t.cedula}.pdf`);
}

// 2. Contrato de Trabajo PDF (Art. 58-59 LOTTT)
export function pdfContratoTrabajo(empresa: EmpresaConfig, t: Trabajador, sal: CalculoSalarialResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Contrato Individual de Trabajo',
    'Emitido conforme a los artículos 55 al 65 de la LOTTT (G.O. Ext. N.º 6.076)'
  );
  let y = y0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);

  const parrafos = [
    `Entre ${empresa.razon_social}, entidad de trabajo domiciliada en ${empresa.direccion_fiscal}, identificada con el RIF ${empresa.rif}, en lo adelante «EL PATRONO»; y por la otra parte ${t.nombres} ${t.apellidos}, titular de la cédula de identidad ${t.nacionalidad}-${t.cedula}, domiciliado(a) en ${t.direccion || 'Venezuela'}, en lo adelante «EL TRABAJADOR», se ha convenido celebrar el presente Contrato Individual de Trabajo regido por la Constitución de la República Bolivariana de Venezuela y la LOTTT:`,
    `PRIMERA (Objeto y Cargo): EL TRABAJADOR prestará sus servicios personales en el cargo de ${t.cargo}, adscrito al departamento de ${t.departamento}, en el centro de trabajo ${t.centro_trabajo}, bajo modalidad de contrato a ${t.tipo_contrato.replace(/_/g, ' ')}.`,
    `SEGUNDA (Fecha de Ingreso y Jornada): La relación laboral inició el ${t.fecha_ingreso}. La jornada convenida es ${t.jornada} (${sal.jornada_horas_diarias} horas diarias máximas conforme al Art. 173 LOTTT), en horario ${t.horario_trabajo}, con días de descanso semanales continuos y remunerados: ${t.dias_descanso}.`,
    `TERCERA (Remuneración y Beneficios): Se pacta un salario básico mensual de ${formatMonto(t.salario_basico_mensual, t.moneda_pago)}, bonificaciones salariales regulares de ${formatMonto(t.bonificaciones_salariales_mensuales, t.moneda_pago)}, remuneración variable estimada de ${formatMonto(t.comisiones_promedio_mensual, t.moneda_pago)} (Modalidad de pago: ${t.modalidad_remuneracion}), más el beneficio de alimentación no salarial Cestaticket Socialista por ${formatMonto(t.cestaticket_mensual, t.moneda_pago)} y otros beneficios no remunerativos por ${formatMonto(t.beneficios_no_salariales_mensuales, t.moneda_pago)} conforme al Art. 105 LOTTT.`,
    `CUARTA (Derechos Legales): EL TRABAJADOR gozará de prestaciones sociales (Art. 142 LOTTT), vacaciones y bono vacacional (Arts. 190–192 LOTTT), participación en los beneficios/utilidades (Art. 131 LOTTT) e inscripción obligatoria en IVSS, RPE y FAOV. Se firman dos (2) ejemplares de un mismo tenor conforme al Art. 59 LOTTT.`,
  ];

  for (const p of parrafos) {
    y = asegurarEspacio(doc, y, 22);
    const lines = doc.splitTextToSize(p, 182);
    doc.text(lines, 15, y);
    y += lines.length * 4.8 + 4;
  }

  dibujarFirmas(doc, y, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Contrato_Trabajo_${t.cedula}.pdf`);
}

// 3. Constancia de Trabajo PDF (Art. 84 LOTTT)
export function pdfConstanciaTrabajo(empresa: EmpresaConfig, t: Trabajador, sal: CalculoSalarialResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Constancia de Trabajo',
    'Expedida a solicitud de la parte interesada conforme al Art. 84 de la LOTTT'
  );
  let y = y0 + 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);

  const cuerpo = [
    `Por medio de la presente hacemos constar que el(la) ciudadano(a) ${t.nombres.toUpperCase()} ${t.apellidos.toUpperCase()}, titular de la cédula de identidad N.º ${t.nacionalidad}-${t.cedula}, presta servicios en esta entidad de trabajo (${empresa.razon_social}, RIF ${empresa.rif}) desde el ${t.fecha_ingreso}${t.fecha_egreso ? ` hasta el ${t.fecha_egreso}` : ' hasta la presente fecha'}.`,
    `Desempeña el cargo de ${t.cargo} en el departamento de ${t.departamento}, devengando un salario normal mensual de ${formatMonto(sal.salario_normal_mensual, sal.moneda)}, más un beneficio de alimentación Cestaticket Socialista (no salarial) de ${formatMonto(sal.cestaticket_mensual, sal.moneda)}.`,
    `Constancia que se expide a petición de la parte interesada el ${new Date().toLocaleDateString('es-VE')} para los fines legales y administrativos que estime pertinentes.`,
  ];

  for (const p of cuerpo) {
    const lines = doc.splitTextToSize(p, 180);
    doc.text(lines, 15, y);
    y += lines.length * 5.6 + 6;
  }

  dibujarFirmas(doc, y + 10, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Constancia_Trabajo_${t.cedula}.pdf`);
}

// 4. Recibo de Pago de Nómina PDF (Art. 106 LOTTT)
export function pdfReciboNomina(empresa: EmpresaConfig, recibo: ReciboNomina) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    `Recibo de Pago de Nómina (${recibo.tipo_periodo})`,
    `Período: ${recibo.fecha_inicio} al ${recibo.fecha_fin} · Recibo N.º ${recibo.id}`
  );
  let y = y0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Trabajador: ${recibo.trabajador_nombre} (${recibo.trabajador_cedula})`, 15, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Cargo: ${recibo.cargo} · Departamento: ${recibo.departamento}`, 15, y);
  y += 7;

  y = dibujarTablaConceptos(doc, y, [...recibo.asignaciones, ...recibo.deducciones], recibo.moneda);

  y = asegurarEspacio(doc, y, 24);
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(15, y, 185, 20, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Asignaciones Brutas: ${formatMonto(recibo.salario_bruto, recibo.moneda)}`, 20, y + 7);
  doc.text(`Total Deducciones: ${formatMonto(recibo.total_deducciones, recibo.moneda)}`, 20, y + 13);
  doc.setTextColor(0, 39, 122);
  doc.setFontSize(11);
  doc.text(`NETO A PAGAR: ${formatMonto(recibo.salario_neto, recibo.moneda)}`, 195, y + 11, { align: 'right' });

  dibujarFirmas(doc, y + 22, recibo.trabajador_nombre, recibo.trabajador_cedula);
  doc.save(`Recibo_Nomina_${recibo.trabajador_cedula}_${recibo.fecha_fin}.pdf`);
}

// 5. Recibo de Vacaciones y Bono Vacacional PDF (Arts. 190–192 LOTTT)
export function pdfReciboVacaciones(empresa: EmpresaConfig, t: Trabajador, calc: CalculoVacacionesResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Estado y Recibo de Vacaciones y Bono Vacacional',
    `Fecha de corte: ${calc.fecha_corte} · Antigüedad: ${calc.antiguedad.texto}`
  );
  let y = dibujarBloqueTrabajador(doc, y0, t);
  y = dibujarTablaConceptos(doc, y, calc.desglose, calc.moneda);

  y = asegurarEspacio(doc, y, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 39, 122);
  doc.text(
    `TOTAL VACACIONES + BONO VACACIONAL: ${formatMonto(calc.total_vacaciones_y_bono, calc.moneda)}`,
    15,
    y + 4
  );

  dibujarFirmas(doc, y + 12, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Recibo_Vacaciones_${t.cedula}_${calc.fecha_corte}.pdf`);
}

// 6. Constancia de Disfrute de Vacaciones PDF (Art. 203 LOTTT)
export function pdfConstanciaDisfruteVacaciones(
  empresa: EmpresaConfig,
  t: Trabajador,
  reg: RegistroVacaciones
) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Constancia de Disfrute Efectivo de Vacaciones',
    'Registro obligatorio conforme al Art. 203 de la LOTTT'
  );
  let y = dibujarBloqueTrabajador(doc, y0, t);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const texto = `Se deja constancia formal de que el(la) trabajador(a) ${t.nombres} ${t.apellidos} (${t.nacionalidad}-${t.cedula}) disfrutó sus vacaciones correspondientes al año de servicio N.º ${reg.anio_servicio} (modalidad: ${reg.tipo}), por un total de ${reg.dias_habiles_disfrutados} días hábiles comprendidos entre el ${reg.fecha_inicio} y el ${reg.fecha_fin}, recibiendo por separado el salario de vacaciones (${formatMonto(reg.salario_vacaciones_pagado, t.moneda_pago)}) y el bono vacacional (${formatMonto(reg.bono_vacacional_pagado, t.moneda_pago)}).`;
  const lines = doc.splitTextToSize(texto, 180);
  doc.text(lines, 15, y + 4);
  dibujarFirmas(doc, y + lines.length * 5 + 14, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Constancia_Disfrute_Vacaciones_${t.cedula}_Anio${reg.anio_servicio}.pdf`);
}

// 7. Recibo de Utilidades PDF (Arts. 131–140 LOTTT)
export function pdfReciboUtilidades(empresa: EmpresaConfig, t: Trabajador, calc: CalculoUtilidadesResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    `Recibo de Utilidades / Aguinaldos — Ejercicio ${calc.anio_fiscal}`,
    `Fecha de corte: ${calc.fecha_corte} · ${calc.meses_trabajados_ejercicio}/12 meses computados`
  );
  let y = dibujarBloqueTrabajador(doc, y0, t);
  y = dibujarTablaConceptos(doc, y, calc.desglose, calc.moneda);

  y = asegurarEspacio(doc, y, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 39, 122);
  doc.text(`SALDO NETO A PAGAR DE UTILIDADES: ${formatMonto(calc.saldo_neto_a_pagar, calc.moneda)}`, 15, y + 4);
  dibujarFirmas(doc, y + 12, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Recibo_Utilidades_${t.cedula}_${calc.anio_fiscal}.pdf`);
}

// 8. Estado de Prestaciones Sociales PDF (Art. 142 LOTTT)
export function pdfEstadoPrestaciones(empresa: EmpresaConfig, t: Trabajador, calc: CalculoPrestacionesResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Estado de Cuenta de Prestaciones Sociales (Art. 142 LOTTT)',
    `Corte al ${calc.fecha_corte} · Antigüedad: ${calc.antiguedad.texto}`
  );
  let y = dibujarBloqueTrabajador(doc, y0, t);
  y = dibujarTablaConceptos(doc, y, calc.desglose, calc.moneda);

  y = asegurarEspacio(doc, y, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 39, 122);
  doc.text(`SALDO NETO PRESTACIONES + INTERESES: ${formatMonto(calc.saldo_neto_prestaciones, calc.moneda)}`, 15, y + 4);
  y += 10;

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Detalle trimestral histórico (${calc.trimestres.length} trimestres):`, 15, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  for (const tr of calc.trimestres) {
    y = asegurarEspacio(doc, y, 6);
    doc.text(
      `${tr.etiqueta} (${tr.fecha_inicio}→${tr.fecha_fin}) | ${tr.dias_garantia}+${tr.dias_adicionales}d | Sal.Int: ${formatMonto(tr.salario_integral_diario, calc.moneda)} | Trim: ${formatMonto(tr.monto_total_trimestre, calc.moneda)} | Acum: ${formatMonto(tr.acumulado_garantia, calc.moneda)}`,
      16,
      y
    );
    y += 4.2;
  }

  dibujarFirmas(doc, y + 6, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Estado_Prestaciones_${t.cedula}_${calc.fecha_corte}.pdf`);
}

// 9. Estado de Intereses sobre Prestaciones PDF (Art. 143 LOTTT)
export function pdfEstadoIntereses(empresa: EmpresaConfig, t: Trabajador, calc: CalculoPrestacionesResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Estado de Intereses sobre Prestaciones Sociales (Art. 143 LOTTT)',
    `Corte al ${calc.fecha_corte} · Capitalización: ${t.capitalizar_intereses_prestaciones ? 'Autorizada' : 'Pago anual'}`
  );
  let y = dibujarBloqueTrabajador(doc, y0, t);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Intereses generados acumulados: ${formatMonto(calc.intereses_generados_total, calc.moneda)}`, 15, y);
  y += 5.5;
  doc.text(`Intereses pagados registrados: ${formatMonto(calc.intereses_pagados_total, calc.moneda)}`, 15, y);
  y += 5.5;
  doc.setTextColor(0, 39, 122);
  doc.text(`Intereses pendientes por pagar: ${formatMonto(calc.intereses_pendientes, calc.moneda)}`, 15, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(51, 65, 85);
  for (const tr of calc.trimestres) {
    y = asegurarEspacio(doc, y, 6);
    doc.text(
      `• ${tr.etiqueta}: Acum. ${formatMonto(tr.acumulado_garantia, calc.moneda)} − Ant. ${formatMonto(tr.anticipos_acumulados_fecha, calc.moneda)} = Base ${formatMonto(tr.capital_base_intereses, calc.moneda)} · Tasa ${tr.tasa_interes_anual_pct}% → Int. ${formatMonto(tr.interes_generado, calc.moneda)}`,
      16,
      y
    );
    y += 4.4;
  }

  dibujarFirmas(doc, y + 8, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Estado_Intereses_Prestaciones_${t.cedula}_${calc.fecha_corte}.pdf`);
}

// 10. Liquidación Final Laboral PDF (11 rubros obligatorios)
export function pdfLiquidacionFinal(empresa: EmpresaConfig, t: Trabajador, liq: CalculoLiquidacionResult) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Liquidación Final de Prestaciones Sociales y Beneficios Laborales',
    `Egreso: ${liq.fecha_egreso} · Antigüedad: ${liq.antiguedad.texto} · ${liq.etiqueta_motivo}`
  );
  let y = dibujarBloqueTrabajador(doc, y0, t);
  y = dibujarTablaConceptos(doc, y, liq.desglose, liq.moneda);

  y = asegurarEspacio(doc, y, 28);
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(15, y, 185, 24, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Bruto Asignaciones: ${formatMonto(liq.total_bruto, liq.moneda)}`, 20, y + 6.5);
  doc.text(`Pagos Anteriores / Anticipos: ${formatMonto(liq.total_pagos_anteriores, liq.moneda)}`, 20, y + 12.5);
  doc.text(`Otras Deducciones Autorizadas: ${formatMonto(liq.total_deducciones, liq.moneda)}`, 20, y + 18.5);
  doc.setTextColor(0, 39, 122);
  doc.setFontSize(11.5);
  doc.text(`TOTAL NETO A PAGAR: ${formatMonto(liq.total_neto_a_pagar, liq.moneda)}`, 195, y + 13, { align: 'right' });
  y += 28;

  if (liq.advertencias.length > 0) {
    y = asegurarEspacio(doc, y, 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(180, 83, 9);
    doc.text('Observaciones y Advertencias Legales:', 15, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    for (const adv of liq.advertencias) {
      y = asegurarEspacio(doc, y, 8);
      const lines = doc.splitTextToSize(`• ${adv}`, 182);
      doc.text(lines, 16, y);
      y += lines.length * 3.8 + 1;
    }
  }

  dibujarFirmas(doc, y + 6, `${t.nombres} ${t.apellidos}`, `${t.nacionalidad}-${t.cedula}`);
  doc.save(`Liquidacion_Final_${t.cedula}_${liq.fecha_egreso}.pdf`);
}

// 11. Reporte Consolidado de Nómina (PDF + Excel/CSV)
export function pdfReporteNomina(empresa: EmpresaConfig, nominas: ReciboNomina[]) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Reporte Consolidado de Nómina',
    `Total de recibos emitidos: ${nominas.length}`
  );
  let y = y0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  for (const n of nominas) {
    y = asegurarEspacio(doc, y, 10);
    doc.text(
      `${n.fecha_inicio}→${n.fecha_fin} (${n.tipo_periodo}) | ${n.trabajador_nombre} (${n.trabajador_cedula}) | Bruto: ${formatMonto(n.salario_bruto, n.moneda)} | Ded: ${formatMonto(n.total_deducciones, n.moneda)} | Neto: ${formatMonto(n.salario_neto, n.moneda)}`,
      15,
      y
    );
    y += 5.5;
  }
  doc.save(`Reporte_Nomina_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function csvReporteNomina(nominas: ReciboNomina[]) {
  const headers = [
    'ID Recibo',
    'Período',
    'Inicio',
    'Fin',
    'Trabajador',
    'Cédula',
    'Cargo',
    'Departamento',
    'Moneda',
    'Asignaciones Salariales',
    'Beneficios No Salariales',
    'Total Bruto',
    'Deducciones',
    'Neto a Pagar',
    'Aportes Patronales Est.',
  ];
  const filas = nominas.map((n) => [
    n.id,
    n.tipo_periodo,
    n.fecha_inicio,
    n.fecha_fin,
    n.trabajador_nombre,
    n.trabajador_cedula,
    n.cargo,
    n.departamento,
    n.moneda,
    n.total_asignaciones_salariales,
    n.total_beneficios_no_salariales,
    n.salario_bruto,
    n.total_deducciones,
    n.salario_neto,
    n.aportes_patronales_estimados,
  ]);
  const csv = '\uFEFF' + [headers, ...filas].map((row) => row.map(neutralizarCeldaCSV).join(',')).join('\n');
  descargarArchivoTexto(csv, `Reporte_Nomina_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
}

// 12. Reporte de Obligaciones Patronales y Seguridad Social (PDF + Excel/CSV)
export function pdfObligacionesPatronales(empresa: EmpresaConfig, ss: SeguridadSocialConsolidada) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Reporte de Seguridad Social y Obligaciones Patronales',
    `Corte: ${ss.fecha_corte} · ${ss.lunes_mes} lunes · ${ss.total_trabajadores_activos} trabajador(es) activo(s)`
  );
  let y = y0;
  for (const det of ss.detalles) {
    y = asegurarEspacio(doc, y, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 39, 122);
    doc.text(`${det.trabajador_nombre} (${det.trabajador_cedula}) — ${det.cargo}`, 15, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    for (const ob of det.calculo.obligaciones) {
      y = asegurarEspacio(doc, y, 5.5);
      doc.text(
        `• ${ob.organismo}: Base ${formatMonto(ob.base_monto, det.calculo.moneda)} | Patrono (${ob.alicuota_patrono_pct}%): ${formatMonto(ob.aporte_patrono, det.calculo.moneda)} | Trabajador (${ob.alicuota_trabajador_pct}%): ${formatMonto(ob.retencion_trabajador, det.calculo.moneda)}`,
        17,
        y
      );
      y += 4.3;
    }
    y += 3;
  }
  doc.save(`Obligaciones_Patronales_${ss.fecha_corte}.pdf`);
}

export function csvObligacionesPatronales(ss: SeguridadSocialConsolidada) {
  const headers = [
    'Trabajador',
    'Cédula',
    'Organismo',
    'Concepto',
    'Base',
    'Moneda',
    'Alícuota Patrono %',
    'Aporte Patrono',
    'Alícuota Trabajador %',
    'Retención Trabajador',
    'Periodicidad',
    'Fundamento Legal',
  ];
  const filas: unknown[][] = [];
  for (const det of ss.detalles) {
    for (const ob of det.calculo.obligaciones) {
      filas.push([
        det.trabajador_nombre,
        det.trabajador_cedula,
        ob.organismo,
        ob.concepto,
        ob.base_monto,
        det.calculo.moneda,
        ob.alicuota_patrono_pct,
        ob.aporte_patrono,
        ob.alicuota_trabajador_pct,
        ob.retencion_trabajador,
        ob.periodicidad,
        ob.fundamento_legal,
      ]);
    }
  }
  const csv = '\uFEFF' + [headers, ...filas].map((row) => row.map(neutralizarCeldaCSV).join(',')).join('\n');
  descargarArchivoTexto(csv, `Obligaciones_Patronales_${ss.fecha_corte}.csv`, 'text/csv;charset=utf-8;');
}

// 13. Informe de Auditoría Laboral (PDF + Excel/CSV)
export function pdfInformeAuditoria(empresa: EmpresaConfig, informe: InformeAuditoriaLaboral) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Informe de Auditoría de Cumplimiento Laboral',
    `Ejecución: ${informe.fecha_ejecucion} · Trabajadores evaluados: ${informe.total_trabajadores_evaluados}`
  );
  let y = y0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Resumen: ${informe.resumen_severidad.critico} Crítico(s) · ${informe.resumen_severidad.alto} Alto(s) · ${informe.resumen_severidad.medio} Medio(s) · ${informe.resumen_severidad.bajo} Bajo(s)`,
    15,
    y
  );
  y += 8;

  for (const h of informe.hallazgos) {
    y = asegurarEspacio(doc, y, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(h.severidad === 'critico' ? 185 : h.severidad === 'alto' ? 180 : 15, 28, 28);
    doc.text(`[${h.severidad.toUpperCase()}] ${h.modulo} — ${h.titulo}`, 15, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    const body = `${h.trabajador_nombre ? `Trabajador: ${h.trabajador_nombre}. ` : ''}${h.descripcion} Base legal: ${h.fundamento_legal}. Recomendación: ${h.recomendacion}`;
    const lines = doc.splitTextToSize(body, 180);
    doc.text(lines, 17, y);
    y += lines.length * 4 + 3.5;
  }

  doc.save(`Informe_Auditoria_Laboral_${informe.fecha_ejecucion}.pdf`);
}

export function csvInformeAuditoria(informe: InformeAuditoriaLaboral) {
  const headers = [
    'Severidad',
    'Módulo',
    'Trabajador',
    'Hallazgo',
    'Descripción',
    'Impacto Estimado',
    'Moneda',
    'Fundamento Legal',
    'Recomendación',
  ];
  const filas = informe.hallazgos.map((h) => [
    h.severidad,
    h.modulo,
    h.trabajador_nombre || 'General',
    h.titulo,
    h.descripcion,
    h.impacto_economico_estimado ?? '',
    h.moneda ?? '',
    h.fundamento_legal,
    h.recomendacion,
  ]);
  const csv = '\uFEFF' + [headers, ...filas].map((row) => row.map(neutralizarCeldaCSV).join(',')).join('\n');
  descargarArchivoTexto(csv, `Auditoria_Laboral_${informe.fecha_ejecucion}.csv`, 'text/csv;charset=utf-8;');
}

// 14. Informe Comparador de Auditoría Legal Independiente (PDF + Excel/CSV)
export function pdfInformeComparadorLegal(empresa: EmpresaConfig, comp: InformeComparadorLegal) {
  const { doc, y: y0 } = crearPdfConMembrete(
    empresa,
    'Informe Comparador de Auditoría Legal Independiente',
    `Trabajador: ${comp.trabajador_nombre} · Corte: ${comp.fecha_corte} · Coincidencias: ${comp.total_coincidencias}/${comp.total_conceptos}`
  );
  let y = y0;

  for (const item of comp.items) {
    y = asegurarEspacio(doc, y, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(item.coincide ? 15 : 185, item.coincide ? 23 : 28, item.coincide ? 42 : 28);
    doc.text(
      `[${item.coincide ? 'COINCIDE' : 'DIFERENCIA'}] ${item.concepto}`,
      15,
      y
    );
    y += 4.3;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(51, 65, 85);
    const lineaMontos = `Motor Principal: ${formatMonto(item.resultado_principal, item.moneda)}  |  Verificación Independiente: ${formatMonto(item.resultado_independiente, item.moneda)}  |  Diferencia: ${formatMonto(item.diferencia, item.moneda)}`;
    doc.text(lineaMontos, 17, y);
    y += 4;
    const meta = doc.splitTextToSize(
      `Fórmula: ${item.formula_aplicada} · Base: ${item.base_salarial_utilizada} · Períodos: ${item.dias_y_periodos} · ${item.articulo_legal} (${item.norma_y_version}, vig. ${item.fecha_vigencia_parametros})`,
      178
    );
    doc.text(meta, 17, y);
    y += meta.length * 3.6 + 3;
  }

  doc.save(`Comparador_Auditoria_Legal_${comp.fecha_corte}.pdf`);
}

export function csvInformeComparadorLegal(comp: InformeComparadorLegal) {
  const headers = [
    'Categoría',
    'Concepto',
    'Motor Principal',
    'Cálculo Independiente',
    'Diferencia',
    'Estado',
    'Moneda',
    'Fórmula',
    'Base Salarial',
    'Días y Períodos',
    'Anticipos y Pagos',
    'Artículo Legal',
    'Norma y Versión',
    'Vigencia Parámetros',
    'Origen Diferencia',
  ];
  const filas = comp.items.map((i) => [
    i.categoria,
    i.concepto,
    formatearNumeroVenezolano(i.resultado_principal, 2, false),
    formatearNumeroVenezolano(i.resultado_independiente, 2, false),
    formatearNumeroVenezolano(i.diferencia, 2, false),
    i.coincide ? 'COINCIDE' : 'DIFERENCIA',
    i.moneda,
    i.formula_aplicada,
    i.base_salarial_utilizada,
    i.dias_y_periodos,
    i.anticipos_y_pagos_acreditados,
    i.articulo_legal,
    i.norma_y_version,
    i.fecha_vigencia_parametros,
    i.origen_diferencia || '',
  ]);
  const csv = '\uFEFF' + [headers, ...filas].map((row) => row.map(neutralizarCeldaCSV).join(',')).join('\n');
  descargarArchivoTexto(csv, `Comparador_Auditoria_Legal_${comp.fecha_corte}.csv`, 'text/csv;charset=utf-8;');
}

// ============================================================================
// EXPORTADOR UNIVERSAL PARA CALCULADORA LABORAL VENEZUELA (PDF + EXCEL/CSV)
// ============================================================================

export interface ResultadoCalculoUniversal {
  titulo: string;
  subtitulo: string;
  nombre_archivo_base: string;
  moneda: 'VES' | 'USD';
  trabajador_nombre: string;
  trabajador_cedula: string;
  fecha_ingreso: string;
  fecha_egreso?: string | null;
  fecha_corte?: string;
  fecha_corte_o_egreso: string;
  es_egreso: boolean;
  antiguedad: string;
  salario_utilizado: string;
  base_salarial_utilizada: string;
  periodo_calculado: string;
  dias_considerados: string;
  total_etiqueta: string;
  total_general: number;
  subtotales?: Array<{ etiqueta: string; valor: string }>;
  desglose: ConceptoCalculoDetalle[];
  observaciones?: string[];
  advertencias?: string[];
  fecha_elaboracion?: string;
}

export function generarExplicacionSencillaConcepto(
  item: ConceptoCalculoDetalle,
  moneda: 'VES' | 'USD'
): string {
  const montoTxt = formatMonto(item.monto, moneda);
  const baseTxt = item.base_aplicada ? ` tomando como referencia ${item.base_aplicada}` : '';
  const cantTxt = item.cantidad ? ` sobre ${item.cantidad}` : '';

  if (item.naturaleza === 'deduccion') {
    return `Se descuenta ${montoTxt}${cantTxt}${baseTxt} conforme a lo previsto en ${item.fundamento_legal}.`;
  }
  if (item.naturaleza === 'informativo') {
    return `Valor referencial de ${montoTxt}${cantTxt}${baseTxt}, mostrado como respaldo técnico según ${item.fundamento_legal}.`;
  }
  return `Corresponde un abono de ${montoTxt}${cantTxt}${baseTxt}, determinado mediante la fórmula legal establecida en ${item.fundamento_legal}.`;
}

export function pdfResultadoUniversal(res: ResultadoCalculoUniversal): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const fechaElaboracion =
    res.fecha_elaboracion ||
    new Date().toLocaleString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  const fechaCorte = res.fecha_corte || res.fecha_corte_o_egreso;
  const fechaEgresoTexto = res.fecha_egreso || (res.es_egreso ? res.fecha_corte_o_egreso : 'No aplica (vigente)');

  // Detalle tricolor institucional sutil
  doc.setFillColor(248, 216, 0);
  doc.rect(0, 0, pageWidth / 3, 2.5, 'F');
  doc.setFillColor(0, 39, 122);
  doc.rect(pageWidth / 3, 0, pageWidth / 3, 2.5, 'F');
  doc.setFillColor(200, 0, 16);
  doc.rect((pageWidth / 3) * 2, 0, pageWidth / 3, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 39, 122);
  doc.text('A mano — RRHH Calculadora Laboral Venezuela', 15, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Elaborado: ${fechaElaboracion} · Legislación Laboral Venezolana (LOTTT)`, 15, 16.5);

  doc.setDrawColor(226, 232, 240);
  doc.line(15, 19.5, pageWidth - 15, 19.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(res.titulo, 15, 26.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(res.subtitulo, 15, 31.5);

  // Bloque de datos del trabajador y parámetros aplicados
  let y = 37;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, y, pageWidth - 30, 36.5, 2, 2, 'FD');

  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  const col1X = 18;
  const col2X = pageWidth / 2 + 2;

  const escribirPar = (x: number, py: number, k: string, v: string) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${k}: `, x, py);
    const w = doc.getTextWidth(`${k}: `);
    doc.setFont('helvetica', 'normal');
    doc.text(String(v || '—').slice(0, 48), x + w, py);
  };

  escribirPar(col1X, y + 6, 'Trabajador', res.trabajador_nombre);
  escribirPar(col2X, y + 6, 'Cédula', res.trabajador_cedula || 'No indicada');
  escribirPar(col1X, y + 11.5, 'Fecha de ingreso', res.fecha_ingreso);
  escribirPar(col2X, y + 11.5, 'Fecha de egreso', fechaEgresoTexto);
  escribirPar(col1X, y + 17, 'Fecha de corte', fechaCorte);
  escribirPar(col2X, y + 17, 'Antigüedad', res.antiguedad);
  escribirPar(col1X, y + 22.5, 'Salario informado', res.salario_utilizado);
  escribirPar(col2X, y + 22.5, 'Base salarial', res.base_salarial_utilizada);
  escribirPar(col1X, y + 28, 'Período computado', res.periodo_calculado);
  escribirPar(col2X, y + 28, 'Días considerados', res.dias_considerados);
  escribirPar(col1X, y + 33.5, 'Fecha elaboración', fechaElaboracion);

  y += 42.5;

  // Desglose por concepto
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 39, 122);
  doc.text('Desglose detallado de conceptos', 15, y);
  y += 5;

  for (const item of res.desglose) {
    y = asegurarEspacio(doc, y, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    const esDeduccion = item.naturaleza === 'deduccion';
    doc.setTextColor(esDeduccion ? 185 : 15, esDeduccion ? 28 : 23, esDeduccion ? 28 : 42);
    doc.text(item.concepto, 15, y);
    const montoTxt = `${esDeduccion ? '- ' : ''}${formatMonto(item.monto, res.moneda)}`;
    doc.text(montoTxt, pageWidth - 15, y, { align: 'right' });
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    const lineaFormula = `Cantidad: ${item.cantidad || '—'}  |  Fórmula: ${item.formula}`;
    const envF = doc.splitTextToSize(lineaFormula, pageWidth - 34);
    doc.text(envF, 17, y);
    y += envF.length * 3.5;

    doc.setTextColor(51, 65, 85);
    const explicacion = generarExplicacionSencillaConcepto(item, res.moneda);
    const envE = doc.splitTextToSize(`Explicación: ${explicacion}`, pageWidth - 34);
    doc.text(envE, 17, y);
    y += envE.length * 3.4;

    doc.setTextColor(100, 116, 139);
    const envL = doc.splitTextToSize(`Fundamento legal: ${item.fundamento_legal}`, pageWidth - 34);
    doc.text(envL, 17, y);
    y += envL.length * 3.4 + 2.5;
  }

  // Subtotales
  if (res.subtotales && res.subtotales.length > 0) {
    y = asegurarEspacio(doc, y + 1, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(30, 41, 59);
    doc.text('Subtotales:', 15, y);
    y += 4.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    for (const sub of res.subtotales) {
      y = asegurarEspacio(doc, y, 5);
      doc.text(`• ${sub.etiqueta}: ${sub.valor}`, 17, y);
      y += 4;
    }
    y += 1.5;
  }

  // Total general destacado
  y = asegurarEspacio(doc, y + 2, 18);
  doc.setFillColor(0, 39, 122);
  doc.roundedRect(15, y, pageWidth - 30, 11, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(res.total_etiqueta.toUpperCase(), 19, y + 7);
  doc.setTextColor(248, 216, 0);
  doc.text(formatMonto(res.total_general, res.moneda), pageWidth - 19, y + 7, { align: 'right' });
  y += 16;

  // Observaciones y advertencias
  const notas = [...(res.observaciones || []), ...(res.advertencias || [])];
  if (notas.length > 0) {
    y = asegurarEspacio(doc, y, 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Observaciones, alertas y condiciones legales', 15, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    for (const nota of notas) {
      const lineas = doc.splitTextToSize(`• ${nota}`, pageWidth - 32);
      y = asegurarEspacio(doc, y, lineas.length * 3.8 + 2);
      doc.text(lineas, 16, y);
      y += lineas.length * 3.6 + 1.5;
    }
  }

  doc.save(`${res.nombre_archivo_base}_${res.fecha_corte_o_egreso}.pdf`);
}

export function csvResultadoUniversal(res: ResultadoCalculoUniversal): void {
  const fechaElaboracion =
    res.fecha_elaboracion ||
    new Date().toLocaleString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  const fechaCorte = res.fecha_corte || res.fecha_corte_o_egreso;
  const fechaEgresoTexto = res.fecha_egreso || (res.es_egreso ? res.fecha_corte_o_egreso : 'No aplica (vigente)');

  const metaRows = [
    ['Título del cálculo', res.titulo],
    ['Trabajador', res.trabajador_nombre],
    ['Cédula', res.trabajador_cedula || 'No indicada'],
    ['Fecha de ingreso', res.fecha_ingreso],
    ['Fecha de egreso', fechaEgresoTexto],
    ['Fecha de corte', fechaCorte],
    ['Salario informado', res.salario_utilizado],
    ['Base salarial utilizada', res.base_salarial_utilizada],
    ['Período computado', res.periodo_calculado],
    ['Días y años considerados', `${res.antiguedad} · ${res.dias_considerados}`],
    ['Moneda', res.moneda],
    ['Fecha de elaboración', fechaElaboracion],
    [],
    [
      'Concepto',
      'Cantidad / Días',
      'Base aplicada',
      'Fórmula aplicada',
      'Explicación sencilla',
      'Fundamento legal',
      'Naturaleza',
      'Monto',
    ],
  ];

  const rows = res.desglose.map((d) => [
    d.concepto,
    d.cantidad || '',
    d.base_aplicada || '',
    d.formula,
    generarExplicacionSencillaConcepto(d, res.moneda),
    d.fundamento_legal,
    d.naturaleza || 'asignacion',
    formatearNumeroVenezolano(d.naturaleza === 'deduccion' ? -Math.abs(d.monto) : d.monto, 2, false),
  ]);

  const subtotalRows = (res.subtotales || []).map((s) => [
    s.etiqueta,
    '',
    '',
    '',
    '',
    '',
    'SUBTOTAL',
    s.valor,
  ]);

  const totalRow = [
    res.total_etiqueta,
    '',
    '',
    '',
    '',
    '',
    'TOTAL FINAL',
    formatearNumeroVenezolano(res.total_general, 2, false),
  ];

  const csv =
    '\uFEFF' +
    [...metaRows, ...rows, [], ...subtotalRows, totalRow]
      .map((r) => r.map(neutralizarCeldaCSV).join(','))
      .join('\n');

  descargarArchivoTexto(
    csv,
    `${res.nombre_archivo_base}_${res.fecha_corte_o_egreso}.csv`,
    'text/csv;charset=utf-8;'
  );
}


