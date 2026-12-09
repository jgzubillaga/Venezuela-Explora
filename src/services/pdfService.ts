import { jsPDF } from 'jspdf';
import { Estado, ConsultaCedulaResultado, IndicadorNacional } from '../types';

export function formatearFechaDDMMAAAA(fecha: Date = new Date()): string {
  const d = String(fecha.getDate()).padStart(2, '0');
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const y = fecha.getFullYear();
  return `${d}/${m}/${y}`;
}

/**
 * Agrega el membrete institucional tricolor de Venezuela Explora
 */
function dibujarEncabezadoMarca(doc: jsPDF, tituloInforme: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Barra Tricolor de Venezuela en la parte superior
  // Amarillo
  doc.setFillColor(248, 216, 0); // #F8D800
  doc.rect(0, 0, pageWidth, 4, 'F');
  // Azul
  doc.setFillColor(0, 39, 122); // #00277A
  doc.rect(0, 4, pageWidth, 4, 'F');
  // Rojo
  doc.setFillColor(200, 0, 16); // #C80010
  doc.rect(0, 8, pageWidth, 4, 'F');

  // Fondo de cabecera sutil
  doc.setFillColor(245, 248, 252);
  doc.rect(0, 12, pageWidth, 28, 'F');

  // Título institucional
  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('A MANO', 18, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('SuperApp de Herramientas · Todo lo que necesitas, en un solo lugar', 18, 33);

  // Fecha y país a la derecha
  doc.setFontSize(9);
  doc.text(`Fecha: ${formatearFechaDDMMAAAA()}`, pageWidth - 18, 26, { align: 'right' });
  doc.text('República Bolivariana de Venezuela', pageWidth - 18, 33, { align: 'right' });

  // Título específico del informe
  doc.setTextColor(23, 36, 58);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(tituloInforme, 18, 52);

  // Línea divisora fina
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(18, 56, pageWidth - 18, 56);
}

function dibujarPieDePagina(doc: jsPDF, fuenteDatos: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(18, pageHeight - 22, pageWidth - 18, pageHeight - 22);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fuente de información: ${fuenteDatos}`, 18, pageHeight - 14);
  doc.text('A mano · Todo en un solo lugar', pageWidth - 18, pageHeight - 14, { align: 'right' });
}

export const PARRAFOS_DESCARGO_OFICIAL = [
  'La información contenida en este documento se proporciona con fines informativos, de consulta y orientación. Los datos proceden de fuentes externas, registros disponibles y servicios de terceros, por lo que A mano no garantiza su exactitud absoluta, integridad, actualización permanente ni disponibilidad.',
  'El usuario es responsable de verificar la información ante los organismos y fuentes oficiales correspondientes antes de utilizarla para trámites, decisiones administrativas, comerciales, legales o personales.',
  'La consulta de datos no constituye certificación oficial, asesoría jurídica, fiscal ni administrativa. A mano no sustituye los documentos, constancias o certificaciones emitidos por las autoridades competentes.',
  'El usuario debe utilizar la información de manera lícita, responsable y respetando los derechos de las personas. Queda prohibido utilizar los datos para acoso, discriminación, suplantación, fraude o cualquier finalidad ilícita.',
  'La generación de este documento no implica autorización para divulgar, comercializar o redistribuir datos personales.',
];

/**
 * Agrega el bloque normativo oficial y descargo de responsabilidad en los documentos PDF
 */
export function dibujarDescargoResponsabilidadLegal(
  doc: jsPDF,
  startY: number,
  fuenteDatos: string,
  tituloAnexo = 'DESCARGO DE RESPONSABILIDAD Y CONDICIONES'
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxAncho = pageWidth - 36;
  const bottomLimit = pageHeight - 28;

  let y = startY;

  // Si no hay suficiente espacio para el descargo completo, abrimos una nueva página
  if (y + 55 > bottomLimit) {
    dibujarPieDePagina(doc, fuenteDatos);
    doc.addPage();
    dibujarEncabezadoMarca(doc, tituloAnexo);
    y = 66;
  }

  // Contenedor del descargo legal
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);

  // Estimamos altura necesaria para el cuadro
  const altoEstimado = 52;
  doc.roundedRect(18, y, maxAncho, altoEstimado, 2, 2, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('AVISO IMPORTANTE Y DESCARGO DE RESPONSABILIDAD', 22, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(51, 65, 85);

  let py = y + 11;
  PARRAFOS_DESCARGO_OFICIAL.forEach((parrafo) => {
    const lineas = doc.splitTextToSize(parrafo, maxAncho - 8);
    doc.text(lineas, 22, py);
    py += lineas.length * 2.8 + 1.2;
  });

  return py;
}

/**
 * Genera PDF de consulta de Cédula de Identidad con datos verificados y descargo de responsabilidad
 */
export function generarPdfCedula(resultado: ConsultaCedulaResultado) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  dibujarEncabezadoMarca(doc, 'INFORME DE CONSULTA DE CÉDULA DE IDENTIDAD');

  let y = 66;

  // Cuadro identificatorio principal
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(0, 80, 184);
  doc.setLineWidth(0.8);
  doc.roundedRect(18, y, 179, 28, 3, 3, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('DOCUMENTO DE IDENTIFICACIÓN CIVIL', 24, y + 9);

  doc.setTextColor(23, 36, 58);
  doc.setFontSize(15);
  doc.text(`${resultado.nacionalidad}-${resultado.cedula}`, 24, y + 20);

  // Estado del registro a la derecha
  doc.setFontSize(8.5);
  doc.setTextColor(16, 185, 129);
  doc.text('• Registro Identificado en Servicio Oficial', 190, y + 14, { align: 'right' });
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(`Proveedor: ${resultado.fuente}`, 190, y + 20, { align: 'right' });

  y += 35;

  // Sección 1: Datos de Identidad Civil
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 39, 122);
  doc.text('1. DATOS DE IDENTIDAD CIVIL', 20, y);
  y += 5;

  const rifValor = resultado.rif && resultado.rif.trim() !== ''
    ? resultado.rif
    : 'RIF no disponible en esta consulta';

  const fechaNacValor = resultado.fecha_nacimiento && resultado.fecha_nacimiento.trim() !== ''
    ? resultado.fecha_nacimiento
    : 'No provista por el proveedor oficial';

  const camposIdentidad = [
    { label: 'Nacionalidad:', valor: resultado.nacionalidad === 'V' ? 'Venezolano (V)' : 'Extranjero (E)' },
    { label: 'Número de Cédula:', valor: resultado.cedula },
    { label: 'Nombre Completo:', valor: resultado.nombre_completo || `${resultado.primer_nombre || ''} ${resultado.primer_apellido || ''}`.trim() || 'No especificado' },
    { label: 'RIF Asociado:', valor: rifValor },
    { label: 'Fecha de Nacimiento:', valor: fechaNacValor },
  ];

  doc.setFontSize(8.5);
  camposIdentidad.forEach((c) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 39, 122);
    doc.text(c.label, 22, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 36, 58);
    doc.text(c.valor, 75, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(22, y + 2, 195, y + 2);
    y += 7.5;
  });

  y += 4;

  // Sección 2: Ubicación Territorial y Circunscripción Electoral Referencial
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 39, 122);
  doc.text('2. UBICACIÓN TERRITORIAL Y ELECTORAL REFERENCIAL', 20, y);
  y += 5;

  const camposTerritorio = [
    { label: 'Estado:', valor: resultado.estado || 'No especificado' },
    { label: 'Municipio:', valor: resultado.municipio || 'No especificado' },
    { label: 'Parroquia:', valor: resultado.parroquia || 'No especificado' },
    { label: 'Centro Electoral / Localidad:', valor: resultado.centro_electoral || resultado.localidad || 'Ubicación referencial' },
  ];

  camposTerritorio.forEach((c) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 39, 122);
    doc.text(c.label, 22, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 36, 58);
    doc.text(c.valor, 75, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(22, y + 2, 195, y + 2);
    y += 7.5;
  });

  y += 4;

  // Bloque de descargo de responsabilidad oficial obligatorio
  dibujarDescargoResponsabilidadLegal(doc, y, resultado.fuente);

  dibujarPieDePagina(doc, resultado.fuente);
  doc.save(`A_mano_Cedula_${resultado.nacionalidad}-${resultado.cedula}.pdf`);
}

/**
 * Genera PDF de Ficha Territorial de un Estado
 */
export function generarPdfEstado(estado: Estado) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  dibujarEncabezadoMarca(doc, `FICHA TÉCNICA TERRITORIAL: ESTADO ${estado.nombre.toUpperCase()}`);

  let y = 66;

  // Cuadro resumen del estado
  doc.setFillColor(245, 248, 252);
  doc.setDrawColor(0, 39, 122);
  doc.setLineWidth(0.6);
  doc.roundedRect(18, y, 179, 32, 3, 3, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`Estado ${estado.nombre}`, 24, y + 10);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(23, 36, 58);
  doc.text(`Capital: ${estado.capital}  ·  Gentilicio: ${estado.gentilicio}`, 24, y + 18);
  doc.text(
    `Población Censo 2011: ${estado.poblacion_censo_2011.toLocaleString('es-VE')} habitantes (${estado.poblacion_tipo})`,
    24,
    y + 25
  );

  y += 40;

  // Métricas
  const metricas = [
    { label: 'Superficie Territorial:', valor: `${estado.superficie_km2.toLocaleString('es-VE')} km²` },
    { label: 'Total de Municipios:', valor: `${estado.total_municipios}` },
    { label: 'Total de Parroquias:', valor: `${estado.total_parroquias}` },
    { label: 'Coordenadas de Referencia:', valor: `${estado.latitud}° N, ${estado.longitud}° O` },
    { label: 'Fuente Demográfica:', valor: `${estado.poblacion_fuente} (${estado.poblacion_año})` },
  ];

  doc.setFontSize(8.5);
  metricas.forEach((m) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 39, 122);
    doc.text(m.label, 20, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 36, 58);
    doc.text(m.valor, 80, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(20, y + 2, 195, y + 2);
    y += 7.5;
  });

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 39, 122);
  doc.setFontSize(8.5);
  doc.text('Municipios Principales Registrados:', 20, y);
  y += 6;

  estado.municipios.slice(0, 5).forEach((mun) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 36, 58);
    doc.setFontSize(8);
    doc.text(`• ${mun.nombre} (Capital: ${mun.capital}) - ${mun.poblacion.toLocaleString('es-VE')} habs.`, 24, y);
    y += 6;
  });

  y += 4;
  // Bloque de descargo de responsabilidad obligatorio
  dibujarDescargoResponsabilidadLegal(doc, y, 'Instituto Nacional de Estadística (INE) - Censo 2011');

  dibujarPieDePagina(doc, 'Instituto Nacional de Estadística (INE) - Censo 2011');
  doc.save(`A_mano_Estado_${estado.nombre}.pdf`);
}

/**
 * Genera PDF de Indicadores Nacionales
 */
export function generarPdfIndicadores(indicadores: IndicadorNacional[]) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  dibujarEncabezadoMarca(doc, 'COMPENDIO OFICIAL DE INDICADORES NACIONALES');

  let y = 66;
  doc.setFontSize(8.5);

  indicadores.slice(0, 10).forEach((ind) => {
    if (y > 185) {
      dibujarPieDePagina(doc, 'INE / BCV / Organismos Oficiales de Venezuela');
      doc.addPage();
      dibujarEncabezadoMarca(doc, 'COMPENDIO OFICIAL DE INDICADORES NACIONALES (Cont.)');
      y = 66;
    }

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 39, 122);
    doc.text(`[${ind.categoria}] ${ind.nombre}`, 20, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(23, 36, 58);
    const valorStr = typeof ind.valor === 'number' ? ind.valor.toLocaleString('es-VE') : ind.valor;
    doc.text(`${valorStr} ${ind.unidad}`, 190, y, { align: 'right' });

    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(7.5);
    doc.text(`Fuente: ${ind.fuente} · Período: ${ind.periodo} · Tipo: ${ind.tipo_dato}`, 20, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(20, y + 2.5, 195, y + 2.5);
    y += 7.5;
    doc.setFontSize(8.5);
  });

  y += 4;
  // Descargo de responsabilidad oficial
  dibujarDescargoResponsabilidadLegal(doc, y, 'INE / BCV / Organismos Oficiales de Venezuela');

  dibujarPieDePagina(doc, 'INE / BCV / Organismos Oficiales de Venezuela');
  doc.save(`A_mano_Indicadores_Nacionales.pdf`);
}

export interface DatosReporteBcvPdf {
  fecha_consultada: string;
  fecha_valor: string;
  tasas: Array<{
    codigo: string;
    nombre: string;
    tasa_bs: string;
  }>;
  fuente_oficial: string;
  estado_servicio: string;
}

/**
 * Genera el Boletín Oficial de Tasas Cambiarias del BCV en formato PDF
 * con la identidad visual institucional de Venezuela Explora y descargo legal mandatorio.
 */
export function generarPdfReporteBcv(datos: DatosReporteBcvPdf) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  dibujarEncabezadoMarca(doc, 'BOLETÍN OFICIAL DE TASAS CAMBIARIAS · BCV');

  let y = 64;

  // Banner informativo del Banco Central de Venezuela
  doc.setFillColor(245, 248, 252);
  doc.setDrawColor(0, 39, 122);
  doc.setLineWidth(0.6);
  doc.roundedRect(18, y, pageWidth - 36, 26, 2.5, 2.5, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('SISTEMA OFICIAL DE MESAS DE CAMBIO (BCV)', 24, y + 8);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(23, 36, 58);
  doc.text(
    `Fecha Valor Oficial Aplicable: ${datos.fecha_valor || 'Fecha vigente'}`,
    24,
    y + 15
  );
  doc.text(
    `Fecha de Consulta / Emisión: ${datos.fecha_consultada || formatearFechaDDMMAAAA()}`,
    24,
    y + 21
  );

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Estatus: ${datos.estado_servicio === 'disponible' ? 'En línea (Certificado)' : 'Servicio preparado para conexión oficial'}`,
    pageWidth - 24,
    y + 21,
    { align: 'right' }
  );

  y += 32;

  // Tarjetas principales para USD y EUR
  const tasaUsd = datos.tasas.find((t) => t.codigo === 'USD');
  const tasaEur = datos.tasas.find((t) => t.codigo === 'EUR');

  // Tarjeta USD
  const cardWidth = (pageWidth - 42) / 2;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(0, 80, 184);
  doc.setLineWidth(0.8);
  doc.roundedRect(18, y, cardWidth, 36, 2.5, 2.5, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('DÓLAR DE LOS ESTADOS UNIDOS (USD)', 23, y + 9);

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text('Cotización ponderada de cierre oficial', 23, y + 15);

  doc.setTextColor(23, 36, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(tasaUsd ? `${tasaUsd.tasa_bs} Bs.` : 'Pendiente conexión', 23, y + 25);

  doc.setFontSize(7);
  doc.setTextColor(0, 39, 122);
  doc.text('1 USD = Bs. (Tipo de Cambio de Referencia)', 23, y + 32);

  // Tarjeta EUR
  const eurX = 18 + cardWidth + 6;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(0, 80, 184);
  doc.setLineWidth(0.8);
  doc.roundedRect(eurX, y, cardWidth, 36, 2.5, 2.5, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('EURO DE LA UNIÓN EUROPEA (EUR)', eurX + 5, y + 9);

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text('Cotización ponderada de cierre oficial', eurX + 5, y + 15);

  doc.setTextColor(23, 36, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(tasaEur ? `${tasaEur.tasa_bs} Bs.` : 'Pendiente conexión', eurX + 5, y + 25);

  doc.setFontSize(7);
  doc.setTextColor(0, 39, 122);
  doc.text('1 EUR = Bs. (Tipo de Cambio de Referencia)', eurX + 5, y + 32);

  y += 42;

  // Cuadro de Otras Divisas Publicadas por el BCV
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.roundedRect(18, y, pageWidth - 36, 24, 2, 2, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('OTRAS MONEDAS PUBLICADAS POR EL BANCO CENTRAL DE VENEZUELA', 24, y + 7);

  const otrasMonedas = datos.tasas.filter((t) => t.codigo !== 'USD' && t.codigo !== 'EUR');
  if (otrasMonedas.length > 0) {
    let subY = y + 14;
    otrasMonedas.slice(0, 2).forEach((m) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(23, 36, 58);
      doc.text(`${m.codigo} · ${m.nombre}:`, 24, subY);
      doc.setFont('helvetica', 'normal');
      doc.text(`${m.tasa_bs} Bs.`, 110, subY);
      subY += 5.5;
    });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Yuan Chino (CNY), Lira Turca (TRY) y Rublo Ruso (RUB) se procesan directamente desde las mesas del BCV.',
      24,
      y + 14
    );
    doc.text(
      'Montos calculados como texto decimal de alta precisión conforme al marco cambiario vigente.',
      24,
      y + 19
    );
  }

  y += 30;

  // Bloque normativo de descargo de responsabilidad oficial
  dibujarDescargoResponsabilidadLegal(doc, y, datos.fuente_oficial || 'Banco Central de Venezuela (BCV)');

  dibujarPieDePagina(doc, datos.fuente_oficial || 'Banco Central de Venezuela (BCV)');
  const nombreArchivo = `A_mano_Tasas_BCV_${datos.fecha_valor.replace(/[^0-9-]/g, '') || 'Oficial'}.pdf`;
  doc.save(nombreArchivo);
}

export interface DatosReporteRifPdf {
  rifIngresado: string;
  rifNormalizado: string;
  formatoValido: boolean;
  tipoContribuyente?: string;
  descripcionTipo?: string;
  numeroBase?: string;
  digitoVerificadorCalculado?: number;
  digitoVerificadorIngresado?: number;
  digitoCoincide?: boolean;
  erroresDetectados?: string[];
  sugerenciasCorreccion?: string[];
  fechaConsulta?: string;
}

/**
 * Genera el comprobante oficial en PDF de validación estructural de RIF
 * con descargo legal explícito y advertencia de verificación ante el SENIAT.
 */
export function generarPdfValidacionRif(datos: DatosReporteRifPdf) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  dibujarEncabezadoMarca(doc, 'COMPROBANTE DE VALIDACIÓN ESTRUCTURAL DE RIF');

  let y = 64;

  // Tarjeta principal con el RIF
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(datos.formatoValido ? 16 : 225, datos.formatoValido ? 185 : 29, datos.formatoValido ? 129 : 72);
  doc.setLineWidth(0.8);
  doc.roundedRect(18, y, pageWidth - 36, 30, 3, 3, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('REGISTRO DE INFORMACIÓN FISCAL (RIF)', 24, y + 9);

  doc.setTextColor(23, 36, 58);
  doc.setFontSize(16);
  doc.text(datos.rifNormalizado || datos.rifIngresado, 24, y + 21);

  // Estatus de la validación
  doc.setFontSize(9);
  if (datos.formatoValido) {
    doc.setTextColor(16, 185, 129);
    doc.text('• Formato Matemático Válido (Módulo 11)', pageWidth - 24, y + 14, { align: 'right' });
  } else {
    doc.setTextColor(225, 29, 72);
    doc.text('• Estructura Inválida', pageWidth - 24, y + 14, { align: 'right' });
  }

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(`Fecha de verificación: ${datos.fechaConsulta || formatearFechaDDMMAAAA()}`, pageWidth - 24, y + 21, { align: 'right' });

  y += 38;

  // Sección de desglose de campos
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 39, 122);
  doc.text('DESGLOSE DE ESTRUCTURA Y CÁLCULO ALGORÍTMICO', 20, y);
  y += 5;

  const campos = [
    { label: 'RIF Original Ingresado:', valor: datos.rifIngresado },
    { label: 'RIF Normalizado:', valor: datos.rifNormalizado || 'No normalizado' },
    { label: 'Tipo de Contribuyente:', valor: datos.descripcionTipo || datos.tipoContribuyente || 'No identificado' },
    { label: 'Número Base Identificador:', valor: datos.numeroBase || 'No determinado' },
    { label: 'Dígito Verificador Ingresado:', valor: String(datos.digitoVerificadorIngresado ?? 'No ingresado') },
    {
      label: 'Dígito Verificador Calculado:',
      valor: `${datos.digitoVerificadorCalculado ?? 'N/D'} ${
        datos.digitoCoincide ? '(Coincide plenamente)' : '(Discrepancia algorítmica)'
      }`,
    },
    {
      label: 'Algoritmo de Validación:',
      valor: 'Módulo 11 Venezolano (Coeficientes [3,2,7,6,5,4,3,2], factores tipo V:4, E:8, J:12, P:16, G:20, C:24)',
    },
  ];

  doc.setFontSize(8);
  campos.forEach((c) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 39, 122);
    doc.text(c.label, 22, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 36, 58);
    doc.text(c.valor, 82, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(22, y + 2, pageWidth - 18, y + 2);
    y += 6.5;
  });

  y += 4;

  // Cuadro de advertencia obligatoria de integridad SENIAT
  doc.setFillColor(254, 242, 242);
  doc.setDrawColor(254, 202, 202);
  doc.setLineWidth(0.5);
  doc.roundedRect(18, y, pageWidth - 36, 32, 2, 2, 'FD');

  doc.setTextColor(153, 27, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ADVERTENCIA OBLIGATORIA DE INTEGRIDAD LEGAL', 24, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(127, 29, 29);
  const textoAdvertencia =
    'La validación realizada por este sistema es de carácter estrictamente sintáctico y matemático. NO demuestra ni certifica que el RIF exista legalmente, que esté activo o habilitado comercialmente, ni que pertenezca a la entidad indicada. La única fuente autorizada con fe pública en la República Bolivariana de Venezuela es el Servicio Nacional Integrado de Administración Aduanera y Tributaria (SENIAT). Para verificar el estado tributario activo de este contribuyente, consulte: https://contribuyente.seniat.gob.ve/BuscaRif/BuscaRif.jsp';
  const lineasAdv = doc.splitTextToSize(textoAdvertencia, pageWidth - 48);
  doc.text(lineasAdv, 24, y + 13);

  y += 38;

  // Descargo general institucional
  dibujarDescargoResponsabilidadLegal(doc, y, 'Algoritmo Módulo 11 RIF / Portal Oficial SENIAT');

  dibujarPieDePagina(doc, 'SENIAT / A mano');
  const cleanId = (datos.rifNormalizado || datos.rifIngresado).replace(/[^a-zA-Z0-9]/g, '');
  doc.save(`A_mano_Validacion_RIF_${cleanId || 'Resultado'}.pdf`);
}

export interface DatosEstablecimientoPdf {
  id: string;
  nombre: string;
  categoria_nombre: string;
  subcategoria_nombre: string;
  direccion: string | null;
  estado_nombre: string | null;
  municipio_nombre: string | null;
  parroquia_nombre: string | null;
  ciudad_localidad: string | null;
  codigo_postal: string | null;
  latitud: number | null;
  longitud: number | null;
  telefono: string | null;
  pagina_web: string | null;
  horario_atencion: string | null;
  tipo_gestion: string;
  estado_operativo: string;
  fuente_nombre: string;
  fuente_clasificacion: string;
  fecha_obtencion: string;
  fecha_ultima_verificacion: string | null;
}

/**
 * Genera ficha informativa en PDF de un establecimiento del Directorio Nacional de Servicios.
 */
export function generarPdfEstablecimiento(est: DatosEstablecimientoPdf) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  dibujarEncabezadoMarca(doc, 'FICHA DE ESTABLECIMIENTO · DIRECTORIO NACIONAL DE SERVICIOS');

  let y = 64;

  // Cabecera del establecimiento
  doc.setFillColor(245, 248, 252);
  doc.setDrawColor(0, 39, 122);
  doc.setLineWidth(0.6);
  doc.roundedRect(18, y, pageWidth - 36, 28, 3, 3, 'FD');

  doc.setTextColor(0, 39, 122);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const nombreLineas = doc.splitTextToSize(est.nombre, pageWidth - 50);
  doc.text(nombreLineas[0] || est.nombre, 24, y + 10);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`${est.categoria_nombre}  ·  ${est.subcategoria_nombre}  ·  ID: ${est.id}`, 24, y + 18);

  const ubicResumen = [est.municipio_nombre, est.estado_nombre].filter(Boolean).join(', ') || 'Ubicación territorial pendiente de revisión';
  doc.text(ubicResumen, 24, y + 24);

  y += 36;

  const campos = [
    { label: 'Categoría / Subcategoría:', valor: `${est.categoria_nombre} · ${est.subcategoria_nombre}` },
    { label: 'Estado:', valor: est.estado_nombre || 'Pendiente de revisión territorial' },
    { label: 'Municipio:', valor: est.municipio_nombre || 'No especificado en la fuente' },
    { label: 'Parroquia:', valor: est.parroquia_nombre || 'No especificada en la fuente' },
    { label: 'Ciudad / Localidad:', valor: est.ciudad_localidad || 'No especificada' },
    { label: 'Código Postal:', valor: est.codigo_postal || 'No disponible' },
    { label: 'Dirección:', valor: est.direccion || 'No disponible en la fuente de origen' },
    {
      label: 'Coordenadas WGS84:',
      valor:
        est.latitud !== null && est.longitud !== null
          ? `${est.latitud.toFixed(5)}° N, ${est.longitud.toFixed(5)}° O`
          : 'Sin georreferenciación confirmada',
    },
    { label: 'Teléfono:', valor: est.telefono || 'No registrado' },
    { label: 'Página Web:', valor: est.pagina_web || 'No registrada' },
    { label: 'Horario de Atención:', valor: est.horario_atencion || 'No reportado' },
    { label: 'Tipo de Gestión:', valor: est.tipo_gestion },
    { label: 'Estado Operativo:', valor: est.estado_operativo.replace(/_/g, ' ') },
    { label: 'Fuente y Clasificación:', valor: `${est.fuente_nombre} (${est.fuente_clasificacion})` },
    {
      label: 'Fecha de Obtención / Verif.:',
      valor: `${est.fecha_obtencion}${est.fecha_ultima_verificacion ? ` · Verificado: ${est.fecha_ultima_verificacion}` : ''}`,
    },
  ];

  doc.setFontSize(8);
  campos.forEach((c) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 39, 122);
    doc.text(c.label, 20, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 36, 58);
    const valLineas = doc.splitTextToSize(c.valor, pageWidth - 95);
    doc.text(valLineas[0] || c.valor, 74, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(20, y + 2, pageWidth - 18, y + 2);
    y += 6.2;
  });

  y += 4;
  dibujarDescargoResponsabilidadLegal(doc, y, est.fuente_nombre);
  dibujarPieDePagina(doc, est.fuente_nombre);
  const slug = est.nombre.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 36);
  doc.save(`A_mano_Servicio_${slug || est.id}.pdf`);
}




