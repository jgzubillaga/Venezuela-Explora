/**
 * Generador local de documentos venezolanos listos para imprimir o compartir en PDF.
 * Todo se procesa 100% en el navegador con jsPDF sin enviar datos personales a servidores.
 */

import { jsPDF } from 'jspdf';

export type TipoDocumentoVE =
  | 'recibo_pago'
  | 'constancia_trabajo'
  | 'carta_renuncia'
  | 'carta_residencia'
  | 'autorizacion_viaje'
  | 'curriculum_vitae';

export interface DatosReciboPago {
  numeroRecibo: string;
  ciudad: string;
  fecha: string;
  recibiDe: string;
  cedulaPagador: string;
  aFavorDe: string;
  cedulaReceptor: string;
  concepto: string;
  montoUsd: string;
  montoVes: string;
  tasaBcv: string;
  metodoPago: string;
  referencia: string;
}

export interface DatosConstanciaTrabajo {
  empresa: string;
  rifEmpresa: string;
  direccionEmpresa: string;
  ciudad: string;
  fecha: string;
  trabajador: string;
  cedulaTrabajador: string;
  cargo: string;
  fechaIngreso: string;
  salarioMensual: string;
  monedaSalario: 'USD' | 'Bs.';
  firmanteNombre: string;
  firmanteCargo: string;
  telefonoContacto: string;
}

export interface DatosCartaRenuncia {
  ciudad: string;
  fecha: string;
  empresa: string;
  destinatario: string;
  trabajador: string;
  cedulaTrabajador: string;
  cargo: string;
  ultimoDia: string;
  motivoBreve: string;
}

export interface DatosCartaResidencia {
  ciudad: string;
  estado: string;
  municipio: string;
  parroquia: string;
  fecha: string;
  nombreResidente: string;
  cedulaResidente: string;
  direccionExacta: string;
  tiempoResidencia: string;
  consejoComunal: string;
}

export interface DatosAutorizacionViaje {
  ciudad: string;
  fecha: string;
  representanteNombre: string;
  representanteCedula: string;
  parentesco: 'Madre' | 'Padre' | 'Representante Legal';
  menorNombre: string;
  menorNacimiento: string;
  menorDocumento: string;
  acompananteNombre: string;
  acompananteCedula: string;
  destino: string;
  fechaSalida: string;
  fechaRetorno: string;
  observaciones: string;
}

export interface DatosCurriculum {
  nombreCompleto: string;
  tituloProfesional: string;
  ciudadEstado: string;
  telefono: string;
  correo: string;
  cedulaOpcional: string;
  resumenPerfil: string;
  experiencia: string;
  educacion: string;
  habilidades: string;
  idiomas: string;
}

function crearDocCarta(): jsPDF {
  return new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
}

function dibujarBarraSoberana(doc: jsPDF) {
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(248, 216, 0);
  doc.rect(0, 0, w / 3, 2.5, 'F');
  doc.setFillColor(0, 39, 122);
  doc.rect(w / 3, 0, w / 3, 2.5, 'F');
  doc.setFillColor(200, 0, 16);
  doc.rect((w * 2) / 3, 0, w / 3, 2.5, 'F');
}

function dibujarPieSutil(doc: jsPDF, nota: string) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.35);
  doc.line(20, h - 18, w - 20, h - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(nota, 20, h - 12);
  doc.text('Generado localmente en A mano', w - 20, h - 12, { align: 'right' });
}

function formatearFechaLargaVE(iso: string): string {
  if (!iso) return '';
  const partes = iso.split('-').map(Number);
  if (partes.length !== 3) return iso;
  const dt = new Date(partes[0], partes[1] - 1, partes[2]);
  return dt.toLocaleDateString('es-VE', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function generarPdfReciboPago(d: DatosReciboPago) {
  const doc = crearDocCarta();
  const w = doc.internal.pageSize.getWidth();
  dibujarBarraSoberana(doc);

  doc.setFillColor(246, 248, 251);
  doc.rect(20, 14, w - 40, 22, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(20, 14, w - 40, 22, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(0, 39, 122);
  doc.text('RECIBO DE PAGO', 26, 25);

  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.text(`${d.ciudad || 'Venezuela'}, ${formatearFechaLargaVE(d.fecha)}`, 26, 31.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(23, 36, 58);
  doc.text(`N° ${d.numeroRecibo || '0001'}`, w - 26, 23, { align: 'right' });

  const montoResumen = [
    d.montoUsd ? `USD ${d.montoUsd}` : '',
    d.montoVes ? `Bs. ${d.montoVes}` : '',
  ]
    .filter(Boolean)
    .join('  /  ');
  doc.setTextColor(0, 39, 122);
  doc.text(montoResumen || 'Monto por especificar', w - 26, 31, { align: 'right' });

  let y = 48;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(23, 36, 58);

  const cuerpo = `Yo, ${d.aFavorDe || '______________________'}, titular de la cédula/RIF ${d.cedulaReceptor || '___________'}, hago constar que he recibido de ${d.recibiDe || '______________________'}, titular de la cédula/RIF ${d.cedulaPagador || '___________'}, la cantidad de ${montoResumen || '________________'}${d.tasaBcv ? ` (tasa de referencia BCV: Bs. ${d.tasaBcv}/USD)` : ''}, por concepto de:`;

  const lineasCuerpo = doc.splitTextToSize(cuerpo, w - 40);
  doc.text(lineasCuerpo, 20, y);
  y += lineasCuerpo.length * 6 + 6;

  // Bloque concepto
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  const lineasConcepto = doc.splitTextToSize(d.concepto || 'Pago de servicios / canon de arrendamiento.', w - 52);
  const altoConcepto = Math.max(18, lineasConcepto.length * 6 + 10);
  doc.roundedRect(20, y, w - 40, altoConcepto, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(lineasConcepto, 26, y + 8);
  y += altoConcepto + 10;

  // Tabla de detalles de pago
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const filas: Array<[string, string]> = [
    ['Forma de pago:', d.metodoPago || 'Pago Móvil / Efectivo'],
    ['N° de referencia / comprobante:', d.referencia || 'No aplica (efectivo)'],
    ['Monto en USD:', d.montoUsd ? `$ ${d.montoUsd}` : '—'],
    ['Monto en Bolívares:', d.montoVes ? `Bs. ${d.montoVes}` : '—'],
  ];

  filas.forEach(([k, v]) => {
    doc.setTextColor(100, 116, 139);
    doc.text(k, 22, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(23, 36, 58);
    doc.text(v, 90, y);
    doc.setFont('helvetica', 'normal');
    doc.setDrawColor(241, 245, 249);
    doc.line(20, y + 2.5, w - 20, y + 2.5);
    y += 8.5;
  });

  // Firmas
  y = Math.max(y + 24, 175);
  doc.setDrawColor(100, 116, 139);
  doc.line(26, y, 92, y);
  doc.line(w - 92, y, w - 26, y);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(23, 36, 58);
  doc.text('Entregué conforme', 59, y + 6, { align: 'center' });
  doc.text('Recibí conforme', w - 59, y + 6, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`${d.recibiDe || ''}`, 59, y + 11, { align: 'center' });
  doc.text(`C.I./RIF: ${d.cedulaPagador || ''}`, 59, y + 15.5, { align: 'center' });
  doc.text(`${d.aFavorDe || ''}`, w - 59, y + 11, { align: 'center' });
  doc.text(`C.I./RIF: ${d.cedulaReceptor || ''}`, w - 59, y + 15.5, { align: 'center' });

  dibujarPieSutil(doc, 'Comprobante privado entre partes · Verifique firma y referencia bancaria.');
  doc.save(`recibo_pago_${(d.numeroRecibo || 've').replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`);
}

export function generarPdfConstanciaTrabajo(d: DatosConstanciaTrabajo) {
  const doc = crearDocCarta();
  const w = doc.internal.pageSize.getWidth();
  dibujarBarraSoberana(doc);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(0, 39, 122);
  doc.text((d.empresa || 'NOMBRE DE LA EMPRESA, C.A.').toUpperCase(), w / 2, 24, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`RIF: ${d.rifEmpresa || 'J-00000000-0'}`, w / 2, 30, { align: 'center' });
  if (d.direccionEmpresa) {
    doc.text(d.direccionEmpresa, w / 2, 35, { align: 'center' });
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(22, 41, w - 22, 41);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(23, 36, 58);
  doc.text('CONSTANCIA DE TRABAJO', w / 2, 56, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('A QUIEN PUEDA INTERESAR:', 24, 72);

  const parrafo1 = `Por medio de la presente hacemos constar que el(la) ciudadano(a) ${d.trabajador || '____________________'}, titular de la Cédula de Identidad N° ${d.cedulaTrabajador || 'V-___________'}, presta sus servicios en esta empresa desde el ${formatearFechaLargaVE(d.fechaIngreso) || '___________'}, desempeñando actualmente el cargo de ${d.cargo || '____________________'}.`;

  const parrafo2 = `Asimismo, se hace constar que percibe una remuneración mensual de ${d.monedaSalario} ${d.salarioMensual || '_______'}, cumpliendo cabalmente con las funciones asignadas a su puesto de trabajo.`;

  const parrafo3 = `Constancia que se expide a solicitud de la parte interesada, en la ciudad de ${d.ciudad || 'Caracas'}, a los ${formatearFechaLargaVE(d.fecha)}.`;

  let y = 84;
  [parrafo1, parrafo2, parrafo3].forEach((p) => {
    const lines = doc.splitTextToSize(p, w - 48);
    doc.text(lines, 24, y, { align: 'justify', maxWidth: w - 48 });
    y += lines.length * 6.2 + 7;
  });

  y = Math.max(y + 24, 180);
  doc.setFont('helvetica', 'normal');
  doc.text('Atentamente,', w / 2, y - 16, { align: 'center' });
  doc.setDrawColor(100, 116, 139);
  doc.line(w / 2 - 36, y, w / 2 + 36, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(d.firmanteNombre || 'Nombre del Firmante', w / 2, y + 6, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(d.firmanteCargo || 'Gerencia de Recursos Humanos', w / 2, y + 11.5, { align: 'center' });
  if (d.telefonoContacto) {
    doc.text(`Verificación telefónica: ${d.telefonoContacto}`, w / 2, y + 17, { align: 'center' });
  }

  dibujarPieSutil(doc, 'Requiere firma autógrafa y sello húmedo de la entidad empleadora para validez oficial.');
  doc.save('constancia_trabajo_ve.pdf');
}

export function generarPdfCartaRenuncia(d: DatosCartaRenuncia) {
  const doc = crearDocCarta();
  const w = doc.internal.pageSize.getWidth();
  dibujarBarraSoberana(doc);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(23, 36, 58);
  doc.text(`${d.ciudad || 'Caracas'}, ${formatearFechaLargaVE(d.fecha)}`, w - 24, 28, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text('Señores:', 24, 46);
  doc.text(d.empresa || 'Nombre de la Empresa, C.A.', 24, 52);
  doc.setFont('helvetica', 'normal');
  doc.text(`Atención: ${d.destinatario || 'Departamento de Recursos Humanos'}`, 24, 58);
  doc.text('Presente.-', 24, 64);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(0, 39, 122);
  doc.text('Asunto: Renuncia voluntaria al cargo', 24, 78);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(23, 36, 58);

  const p1 = `Por medio de la presente, yo ${d.trabajador || '____________________'}, titular de la Cédula de Identidad N° ${d.cedulaTrabajador || 'V-___________'}, me dirijo respetuosamente a ustedes para formalizar mi renuncia voluntaria e irrevocable al cargo de ${d.cargo || '____________________'}, de conformidad con lo establecido en los artículos 76 y 78 de la Ley Orgánica del Trabajo, los Trabajadores y las Trabajadoras (LOTTT).`;

  const p2 = `Mi último día de labores efectivas será el ${formatearFechaLargaVE(d.ultimoDia) || '___________'}.${d.motivoBreve ? ` ${d.motivoBreve}` : ''} Quedo a entera disposición para realizar la entrega ordenada de mis funciones, documentos y equipos asignados.`;

  const p3 = `Agradezco sinceramente la oportunidad, el aprendizaje y el apoyo brindado durante el tiempo que formé parte de esta organización. Asimismo, solicito cordialmente el cálculo y pago oportuno de mi liquidación de prestaciones sociales y demás conceptos laborales conforme a la ley vigente.`;

  let y = 90;
  [p1, p2, p3].forEach((p) => {
    const lines = doc.splitTextToSize(p, w - 48);
    doc.text(lines, 24, y, { align: 'justify', maxWidth: w - 48 });
    y += lines.length * 6.2 + 7;
  });

  y = Math.max(y + 22, 185);
  doc.text('Atentamente,', 24, y - 14);
  doc.setDrawColor(100, 116, 139);
  doc.line(24, y, 92, y);
  doc.line(w - 92, y, w - 24, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(d.trabajador || 'Firma del Trabajador', 24, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(`C.I.: ${d.cedulaTrabajador || ''}`, 24, y + 11);

  doc.setFont('helvetica', 'bold');
  doc.text('Recibido por la Empresa', w - 92, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text('Nombre, firma, fecha y sello', w - 92, y + 11);

  dibujarPieSutil(doc, 'Recomendación LOTTT: Entregue original y conserve copia firmada y fechada de recibido.');
  doc.save('carta_renuncia_lottt.pdf');
}

export function generarPdfCartaResidencia(d: DatosCartaResidencia) {
  const doc = crearDocCarta();
  const w = doc.internal.pageSize.getWidth();
  dibujarBarraSoberana(doc);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(0, 39, 122);
  doc.text('CONSTANCIA DE RESIDENCIA (BORRADOR)', w / 2, 26, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Estado ${d.estado || '________'} · Municipio ${d.municipio || '________'} · Parroquia ${d.parroquia || '________'}`,
    w / 2,
    33,
    { align: 'center' }
  );

  doc.setFontSize(11);
  doc.setTextColor(23, 36, 58);
  const p1 = `Quienes suscriben, voceros debidamente acreditados de ${d.consejoComunal || 'el Consejo Comunal / Junta de Condominio de la comunidad'}, hacen constar que el(la) ciudadano(a) ${d.nombreResidente || '____________________'}, titular de la Cédula de Identidad N° ${d.cedulaResidente || 'V-___________'}, reside de manera fija y comprobada en la siguiente dirección:`;

  let y = 50;
  const l1 = doc.splitTextToSize(p1, w - 48);
  doc.text(l1, 24, y, { align: 'justify', maxWidth: w - 48 });
  y += l1.length * 6.2 + 6;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  const lDir = doc.splitTextToSize(d.direccionExacta || 'Dirección exacta de residencia.', w - 58);
  const hDir = Math.max(16, lDir.length * 6 + 10);
  doc.roundedRect(24, y, w - 48, hDir, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.text(lDir, 29, y + 8);
  y += hDir + 10;

  doc.setFont('helvetica', 'normal');
  const p2 = `Manifestamos que habita en esta jurisdicción desde hace aproximadamente ${d.tiempoResidencia || '___ años'}, manteniendo una conducta intachable dentro de la comunidad. Constancia que se expide para fines administrativos en ${d.ciudad || '________'}, el ${formatearFechaLargaVE(d.fecha)}.`;
  const l2 = doc.splitTextToSize(p2, w - 48);
  doc.text(l2, 24, y, { align: 'justify', maxWidth: w - 48 });

  y = Math.max(y + l2.length * 6.2 + 34, 175);
  doc.setDrawColor(100, 116, 139);
  doc.line(24, y, 92, y);
  doc.line(w - 92, y, w - 24, y);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Vocero / Testigo 1', 58, y + 6, { align: 'center' });
  doc.text('Vocero / Testigo 2', w - 58, y + 6, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Nombre, C.I. y Firma', 58, y + 11, { align: 'center' });
  doc.text('Nombre, C.I. y Firma', w - 58, y + 11, { align: 'center' });

  dibujarPieSutil(doc, 'Borrador de apoyo · Para trámites oficiales suele requerir sello del Registro Civil o Consejo Comunal.');
  doc.save('carta_residencia_borrador.pdf');
}

export function generarPdfAutorizacionViaje(d: DatosAutorizacionViaje) {
  const doc = crearDocCarta();
  const w = doc.internal.pageSize.getWidth();
  dibujarBarraSoberana(doc);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(0, 39, 122);
  doc.text('AUTORIZACIÓN DE VIAJE PARA NIÑO, NIÑA O ADOLESCENTE', w / 2, 24, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(180, 83, 9);
  doc.text('(Borrador informativo · Requiere validación ante Consejo de Protección LOPNNA o Notaría Pública)', w / 2, 30.5, { align: 'center' });

  doc.setFontSize(11);
  doc.setTextColor(23, 36, 58);

  const p1 = `Yo, ${d.representanteNombre || '____________________'}, mayor de edad, titular de la Cédula de Identidad N° ${d.representanteCedula || 'V-___________'}, actuando en mi carácter de ${d.parentesco} del niño, niña o adolescente ${d.menorNombre || '____________________'}, nacido(a) el ${formatearFechaLargaVE(d.menorNacimiento) || '___________'}, identificado(a) con ${d.menorDocumento || 'Partida de Nacimiento / Cédula'}, por medio del presente documento AUTORIZO expresamente su traslado y viaje.`;

  const p2 = `El(la) menor viajará en compañía de ${d.acompananteNombre || '____________________'}, titular de la Cédula de Identidad N° ${d.acompananteCedula || 'V-___________'}, con destino a ${d.destino || '____________________'}, con fecha estimada de salida el ${formatearFechaLargaVE(d.fechaSalida) || '___________'} y retorno el ${formatearFechaLargaVE(d.fechaRetorno) || '___________'}.`;

  const p3 = d.observaciones
    ? `Observaciones adicionales: ${d.observaciones}`
    : 'Se expide la presente solicitud de autorización conforme a la Ley Orgánica para la Protección de Niños, Niñas y Adolescentes (LOPNNA).';

  let y = 46;
  [p1, p2, p3, `En ${d.ciudad || '________'}, el ${formatearFechaLargaVE(d.fecha)}.`].forEach((p) => {
    const lines = doc.splitTextToSize(p, w - 48);
    doc.text(lines, 24, y, { align: 'justify', maxWidth: w - 48 });
    y += lines.length * 6.2 + 7;
  });

  y = Math.max(y + 24, 180);
  doc.setDrawColor(100, 116, 139);
  doc.line(w / 2 - 40, y, w / 2 + 40, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(d.representanteNombre || 'Firma del Representante', w / 2, y + 6, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`C.I.: ${d.representanteCedula || ''} (${d.parentesco})`, w / 2, y + 11.5, { align: 'center' });

  dibujarPieSutil(doc, 'Aviso legal LOPNNA: Este borrador NO sustituye el permiso sellado por Consejo de Protección o Notaría.');
  doc.save('autorizacion_viaje_borrador.pdf');
}

export function generarPdfCurriculum(d: DatosCurriculum) {
  const doc = crearDocCarta();
  const w = doc.internal.pageSize.getWidth();

  // Encabezado moderno sobrio azul marino
  doc.setFillColor(0, 39, 122);
  doc.rect(0, 0, w, 38, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text(d.nombreCompleto || 'Tu Nombre Completo', 20, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(248, 216, 0);
  doc.text(d.tituloProfesional || 'Profesión o Cargo Objetivo', 20, 25.5);

  const contacto = [d.ciudadEstado, d.telefono, d.correo, d.cedulaOpcional ? `C.I. ${d.cedulaOpcional}` : '']
    .filter(Boolean)
    .join('  ·  ');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(contacto, 20, 32.5);

  let y = 50;

  const dibujarSeccion = (titulo: string, contenido: string) => {
    if (!contenido.trim()) return;
    if (y > 245) {
      doc.addPage();
      y = 22;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 39, 122);
    doc.text(titulo.toUpperCase(), 20, y);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(20, y + 2, w - 20, y + 2);
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const bloques = contenido.split('\n').filter((l) => l.trim().length > 0);
    bloques.forEach((linea) => {
      const wrapped = doc.splitTextToSize(linea.trim(), w - 40);
      if (y + wrapped.length * 5.2 > 258) {
        doc.addPage();
        y = 22;
      }
      doc.text(wrapped, 20, y);
      y += wrapped.length * 5.2 + 2.5;
    });
    y += 5;
  };

  dibujarSeccion('Perfil Profesional', d.resumenPerfil);
  dibujarSeccion('Experiencia Laboral', d.experiencia);
  dibujarSeccion('Formación Académica', d.educacion);
  dibujarSeccion('Habilidades y Herramientas', d.habilidades);
  dibujarSeccion('Idiomas', d.idiomas);

  dibujarPieSutil(doc, 'Currículum Vitae · Formato profesional limpio');
  doc.save(`CV_${(d.nombreCompleto || 'venezuela').replace(/\s+/g, '_')}.pdf`);
}
