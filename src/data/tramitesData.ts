/**
 * Guía de Trámites Venezolanos paso a paso con recaudos, costos referenciales en divisas/petros
 * (convertidos dinámicamente a Bs. usando la tasa oficial BCV en vivo) y portales oficiales.
 */

export interface RecaudoTramite {
  id: string;
  texto: string;
  obligatorio: boolean;
}

export interface TramiteVenezolano {
  id: string;
  organismo: 'SAIME' | 'INTT' | 'MPPRE' | 'SAREN' | 'IVSS';
  titulo: string;
  resumen: string;
  modalidad: string;
  tiempoEstimado: string;
  costoReferencialUsd: number | null; // null = gratuito; >0 = referencia calculada a tasa BCV
  notaCosto: string;
  portalOficial: string;
  recaudos: RecaudoTramite[];
  pasos: string[];
  consejoPractico: string;
}

export const TRAMITES_VENEZUELA: TramiteVenezolano[] = [
  {
    id: 'saime-cedula',
    organismo: 'SAIME',
    titulo: 'Renovación de Cédula de Identidad',
    resumen: 'Cita programada en línea para emisión o renovación de cédula venezolana.',
    modalidad: 'Cita en línea + presencial',
    tiempoEstimado: 'Cita en 1 a 2 semanas · Entrega inmediata o pocos días según oficina',
    costoReferencialUsd: null,
    notaCosto: 'Trámite gratuito en oficinas oficiales del SAIME.',
    portalOficial: 'https://siic.saime.gob.ve/',
    recaudos: [
      { id: 'c1', texto: 'Usuario y contraseña activos en el portal SAIME (siic.saime.gob.ve)', obligatorio: true },
      { id: 'c2', texto: 'Planilla impresa de la cita asignada con código QR', obligatorio: true },
      { id: 'c3', texto: 'Cédula anterior (o copia / acta de nacimiento certificada en caso de extravío)', obligatorio: true },
      { id: 'c4', texto: 'Datos actualizados de domicilio, centro de votación y correo electrónico', obligatorio: false },
    ],
    pasos: [
      'Ingresa a siic.saime.gob.ve con tu número de cédula y clave.',
      'Selecciona "Cedulación" → "Renovar" y verifica tus datos de identidad y dirección.',
      'Elige el estado, la oficina SAIME más cercana y la fecha/hora disponible.',
      'Descarga e imprime el comprobante de cita y acude 20 minutos antes el día asignado.',
    ],
    consejoPractico: 'Lleva vestimenta formal sin lentes oscuros ni gorras para la captura fotográfica biométrica.',
  },
  {
    id: 'saime-pasaporte',
    organismo: 'SAIME',
    titulo: 'Pasaporte Ordinario Venezolano (10 años)',
    resumen: 'Solicitud de pasaporte biométrico para adultos (vigencia 10 años) o niños/adolescentes.',
    modalidad: 'Cita y pago en línea + captación presencial',
    tiempoEstimado: '15 a 30 días hábiles tras la cita de captación',
    costoReferencialUsd: 216,
    notaCosto: 'Referencia aproximada equivalente a USD 216 (adultos) cancelados en bolívares a tasa oficial BCV del día en el portal SAIME.',
    portalOficial: 'https://siic.saime.gob.ve/',
    recaudos: [
      { id: 'p1', texto: 'Cédula de identidad laminada y vigente (legible)', obligatorio: true },
      { id: 'p2', texto: 'Acta de nacimiento (obligatoria para menores de edad y primer pasaporte)', obligatorio: true },
      { id: 'p3', texto: 'Cuenta bancaria nacional o tarjeta habilitada para pagar en línea en Bs. (tasa BCV)', obligatorio: true },
      { id: 'p4', texto: 'Planilla de cita y comprobante de pago impresos', obligatorio: true },
      { id: 'p5', texto: 'Pasaporte anterior (si aplica renovación)', obligatorio: false },
    ],
    pasos: [
      'Inicia sesión en siic.saime.gob.ve y selecciona "Pasaporte" → "Nueva Solicitud".',
      'Completa datos de nacimiento, acta y dirección actual sin errores ortográficos.',
      'Escoge sede SAIME, día de cita y procesa el pago electrónico mediante banca nacional.',
      'Asiste a la captación biométrica y haz seguimiento del estado hasta recibir aviso de retiro.',
    ],
    consejoPractico: 'Revisa que tu nombre y apellidos coincidan exactamente con tu acta de nacimiento antes de pagar para evitar demoras de validación.',
  },
  {
    id: 'intt-licencia',
    organismo: 'INTT',
    titulo: 'Licencia de Conducir (Original o Renovación)',
    resumen: 'Obtención o renovación de licencia de 2do, 3er, 4to o 5to grado con emisión electrónica.',
    modalidad: '100% en línea (renovación) / presencial para examen (original)',
    tiempoEstimado: '24 a 72 horas (renovación en línea)',
    costoReferencialUsd: 16,
    notaCosto: 'Arancel calculado en bolívares a tasa BCV según grado de licencia (aprox. USD 12 a USD 22 equivalente).',
    portalOficial: 'https://www.intt.gob.ve/',
    recaudos: [
      { id: 'l1', texto: 'Certificado Médico Vial vigente (emitido por colegio médico o jornada autorizada)', obligatorio: true },
      { id: 'l2', texto: 'Cédula de identidad laminada vigente (foto digital clara para carga)', obligatorio: true },
      { id: 'l3', texto: 'Foto tipo carnet fondo blanco y selfie sosteniendo la cédula (para renovación digital)', obligatorio: true },
      { id: 'l4', texto: 'Pago electrónico de arancel INTT mediante banco habilitado (BDV, Mercantil, Banesco)', obligatorio: true },
    ],
    pasos: [
      'Tramita primero tu Certificado Médico Vial vigente y anota su número.',
      'Entra al portal oficial del INTT → "Planilla Única de Trámites" con tu usuario.',
      'Selecciona "Licencia para Conducir" (Original o Renovación), carga los recaudos y paga el arancel.',
      'Al aprobarse, descarga e imprime o guarda en tu teléfono tu licencia electrónica con QR.',
    ],
    consejoPractico: 'Para renovación digital no necesitas acudir a oficina: la licencia llega a tu correo en PDF con código QR verificable.',
  },
  {
    id: 'intt-traspaso',
    organismo: 'INTT',
    titulo: 'Traspaso y Certificado de Registro de Vehículo',
    resumen: 'Cambio de propietario y emisión de nuevo título de propiedad vehicular ante el INTT.',
    modalidad: 'Planilla en línea + consignación en oficina INTT',
    tiempoEstimado: '5 a 15 días hábiles',
    costoReferencialUsd: 25,
    notaCosto: 'Arancel en Bs. a tasa BCV según tipo de vehículo y año (referencia ~USD 20–35).',
    portalOficial: 'https://www.intt.gob.ve/',
    recaudos: [
      { id: 'v1', texto: 'Documento de compraventa notariado (original y copia)', obligatorio: true },
      { id: 'v2', texto: 'Certificado de Registro de Vehículo original (título anterior)', obligatorio: true },
      { id: 'v3', texto: 'Experticia de revisión vehicular emitida por la PNB / Tránsito Terrestre vigente', obligatorio: true },
      { id: 'v4', texto: 'Póliza de Seguro de Responsabilidad Civil (RCV) vigente a nombre del comprador', obligatorio: true },
      { id: 'v5', texto: 'Copias de cédula de comprador y vendedor + Planilla Única de Trámites pagada', obligatorio: true },
    ],
    pasos: [
      'Realiza la revisión de seriales (experticia vehicular) ante Tránsito Terrestre.',
      'Autentica el documento de compraventa en notaría pública (SAREN).',
      'Registra la Planilla Única de Trámites en intt.gob.ve y cancela los aranceles en línea.',
      'Consigna la carpeta completa en la oficina regional del INTT para recibir tu certificado digital.',
    ],
    consejoPractico: 'Verifica que la experticia de seriales no supere los 30 días de emitida al momento de consignar en el INTT.',
  },
  {
    id: 'mppre-apostilla',
    organismo: 'MPPRE',
    titulo: 'Apostilla Electrónica de La Haya',
    resumen: 'Certificación internacional de documentos públicos venezolanos (títulos, actas, antecedentes).',
    modalidad: 'Sistema en línea (según terminal de cédula) + cita presencial/electrónica',
    tiempoEstimado: '5 a 15 días hábiles según tipo de documento',
    costoReferencialUsd: 6,
    notaCosto: 'Tasa referencial por documento (~0,08615936 petros / equivalente aproximado en Bs. a tasa BCV; menores exonerados en actas).',
    portalOficial: 'https://legalizacionve.mppre.gob.ve/',
    recaudos: [
      { id: 'a1', texto: 'Documento previamente legalizado por el ente competente (SAREN, MPPE, MPPEU o GTU)', obligatorio: true },
      { id: 'a2', texto: 'Registro activo en el Sistema de Legalización y Apostilla Electrónica (SLAE)', obligatorio: true },
      { id: 'a3', texto: 'Timbres fiscales / tasa administrativa según oficina y tipo de documento', obligatorio: true },
      { id: 'a4', texto: 'Comprobante de cita impreso y cédula laminada (si requiere verificación presencial)', obligatorio: false },
    ],
    pasos: [
      'Verifica el día de acceso al portal según el último dígito de tu cédula.',
      'Registra el documento indicando país de destino, categoría y datos de legalización previa.',
      'Si el documento es 100% digital (ej. Antecedentes Penales), se apostilla vía electrónica sin cita.',
      'Para documentos físicos (actas o títulos), acude a la oficina asignada y descarga la apostilla desde tu correo.',
    ],
    consejoPractico: 'Los Antecedentes Penales se tramitan primero en mpprijp.gob.ve y luego se cargan directamente en el portal de apostilla electrónica.',
  },
  {
    id: 'saren-legalizacion',
    organismo: 'SAREN',
    titulo: 'Legalización de Partida de Nacimiento / Actas (SAREN)',
    resumen: 'Certificación en Registro Principal requerida antes de apostillar actas civiles.',
    modalidad: 'Solicitud en línea en Portal SAREN + cita de retiro/consignación',
    tiempoEstimado: '5 a 10 días hábiles',
    costoReferencialUsd: 12,
    notaCosto: 'Planilla Única Bancaria (PUB) calculada en Bs. a tasa BCV vigente.',
    portalOficial: 'https://tramites.saren.gob.ve/',
    recaudos: [
      { id: 's1', texto: 'Copia certificada del acta expedida por el Registro Civil municipal (legible y reciente)', obligatorio: true },
      { id: 's2', texto: 'Usuario registrado en tramites.saren.gob.ve', obligatorio: true },
      { id: 's3', texto: 'Planilla Única Bancaria (PUB) cancelada', obligatorio: true },
      { id: 's4', texto: 'Cédula de identidad laminada del titular o familiar autorizado', obligatorio: true },
    ],
    pasos: [
      'Solicita primero una copia certificada actualizada en el Registro Civil donde fue asentada el acta.',
      'Ingresa a tramites.saren.gob.ve → "Registro Principal" → "Legalizaciones".',
      'Adjunta el documento escaneado en PDF, espera la aprobación y paga la Planilla Única Bancaria.',
      'Asiste el día de la cita para estampar la legalización (o recibe el código QR digital).',
    ],
    consejoPractico: 'Escanea el acta por ambas caras con buena luz; si tiene notas marginales deben verse completas.',
  },
  {
    id: 'ivss-pension',
    organismo: 'IVSS',
    titulo: 'Constancia de Cotizaciones y Pensión por Vejez (IVSS)',
    resumen: 'Verificación de semanas cotizadas (mínimo 750) y solicitud de pensión ante el Seguro Social.',
    modalidad: 'Consulta en línea + consignación en oficina administrativa IVSS',
    tiempoEstimado: 'Consulta inmediata · Aprobación de pensión según evaluación administrativa',
    costoReferencialUsd: null,
    notaCosto: 'Trámite completamente gratuito.',
    portalOficial: 'https://www.ivss.gob.ve/',
    recaudos: [
      { id: 'i1', texto: 'Edad legal cumplida: 55 años (mujeres) o 60 años (hombres)', obligatorio: true },
      { id: 'i2', texto: 'Mínimo 750 cotizaciones registradas en Cuenta Individual del IVSS', obligatorio: true },
      { id: 'i3', texto: 'Cédula de identidad laminada (original y copia) + Forma 14-04 (Solicitud de Prestaciones)', obligatorio: true },
      { id: 'i4', texto: 'Constancia de trabajo (Forma 14-100) de los últimos 6 años trabajados', obligatorio: true },
    ],
    pasos: [
      'Consulta tu Cuenta Individual en ivss.gob.ve con tu cédula y fecha de nacimiento.',
      'Confirma que aparezcan tus cotizaciones actualizadas (mínimo 750 semanas).',
      'Descarga y llena por duplicado la Forma 14-04 junto con las constancias 14-100.',
      'Consigna los recaudos en la oficina administrativa del IVSS correspondiente a tu domicilio.',
    ],
    consejoPractico: 'Guarda en PDF tu Cuenta Individual periódicamente para respaldar tus cotizaciones históricas.',
  },
];
