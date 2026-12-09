/**
 * Motor de Reglas Tributarias del Impuesto al Valor Agregado (IVA) en Venezuela
 *
 * Fundamentos normativos:
 * - Decreto con Rango, Valor y Fuerza de Ley que establece el Impuesto al Valor Agregado
 * - Publicado en Gaceta Oficial Extraordinaria N° 6.507 y reformas vigentes 2026.
 *
 * Categorías jurídicas obligatorias:
 * - Gravado (Alícuota General 16%, Alícuota Reducida 8%, Alícuota Adicional Suntuaria 15% -> 31% efectiva)
 * - Exento (Dispensa legal originaria por mandato de la Ley: Arts. 17, 18 y 19)
 * - Exonerado (Dispensa concedida por Decreto del Ejecutivo Nacional)
 * - No Sujeto (Supuestos excluidos del hecho imponible según el Art. 16)
 */

export type TratamientoIva = 'GRAVADO' | 'EXENTO' | 'EXONERADO' | 'NO_SUJETO';
export type TipoAlicuotaIva = 'GENERAL' | 'REDUCIDA' | 'ADICIONAL_SUNTUARIA' | 'NO_APLICA';

export interface ReglaIvaItem {
  id: string;
  productoOServicio: string;
  categoria: string;
  tipo: 'Bien' | 'Servicio';
  tratamiento: TratamientoIva;
  alicuotaTipo: TipoAlicuotaIva;
  porcentaje: number;
  porcentajeEfectivoStr: string;
  fundamentoLegal: string;
  articuloLey: string;
  literalONumeral?: string;
  condicionesAplicacion: string;
  diferenciacionJuridica: string;
  gacetaOficial: string;
  estadoVerificacion: 'Normativa Legal Vigente 2026';
}

export const AVISO_LEGAL_IVA =
  'AVISO LEGAL TRIBUTARIO: Esta herramienta es estrictamente orientativa y de divulgación técnica. No constituye una consulta tributaria formal con efecto vinculante ante el SENIAT ni sustituye el asesoramiento contable o fiscal profesional. En caso de duda o situaciones específicas, verifique la Gaceta Oficial vigente o formule una consulta formal según los artículos 247 y siguientes del Código Orgánico Tributario (COT).';

export const BASE_DATOS_REGLAS_IVA: ReglaIvaItem[] = [
  // EXENCIONES ARTÍCULO 18 - ALIMENTOS BÁSICOS
  {
    id: 'iva-leche-cruda',
    productoOServicio: 'Leche cruda, pasteurizada, en polvo, maternizada o enriquecida',
    categoria: 'Alimentos y Bebidas Básicas',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Aplica a la leche para consumo humano en presentaciones cruda, pasteurizada, polvo y fórmula materna.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: La dispensa nace directamente de la Ley de IVA por considerarse bien de primera necesidad para la población.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-queso-blanco',
    productoOServicio: 'Quesos blancos nacionales (duro, semiduro, llanero, de mano, guayanés)',
    categoria: 'Alimentos y Bebidas Básicas',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Aplica a quesos blancos de producción pecuaria nacional no madurados con hongos especiales.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Dispensa de pleno derecho para rubros alimenticios esenciales.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-arroz-mesa',
    productoOServicio: 'Arroz de mesa para consumo humano',
    categoria: 'Alimentos y Bebidas Básicas',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Arroz blanco o precocido para alimentación humana.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Exoneración de la obligación de cobro y entero del IVA.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-harina-maiz',
    productoOServicio: 'Harina de maíz precocida para consumo doméstico',
    categoria: 'Alimentos y Bebidas Básicas',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Harina precocida destinada a la elaboración de arepas y masa de consumo tradicional.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Alimento estratégico protegido por el Estado.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-pan-sal-pastas',
    productoOServicio: 'Pan común, pastas alimenticias secas y sal comestible',
    categoria: 'Alimentos y Bebidas Básicas',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Pan blanco, campesino y canilla; pastas de sémola seca no rellenas ni condimentadas listas.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: No gravado con IVA en ninguna fase de comercialización.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-medicamentos',
    productoOServicio: 'Medicamentos, vacunas y principios activos para uso humano',
    categoria: 'Salud y Farmacia',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 3',
    condicionesAplicacion: 'Medicinas registradas ante el MPPS o Instituto Nacional de Higiene Rafael Rangel para tratamiento de patologías humanas.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Protección al derecho a la salud contemplado en la Constitución.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-libros-periodicos',
    productoOServicio: 'Libros, periódicos, revistas científicas y papel para su impresión',
    categoria: 'Cultura y Educación',
    tipo: 'Bien',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 18',
    literalONumeral: 'Numeral 4',
    condicionesAplicacion: 'Publicaciones de carácter cultural, informativo o educativo. No incluye cuadernos ni papelería mercantil.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Fomento de la educación y libre circulación de las ideas.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },

  // EXENCIONES ARTÍCULO 19 - SERVICIOS VITALES
  {
    id: 'iva-serv-transporte',
    productoOServicio: 'Servicio de transporte terrestre y acuático nacional de pasajeros',
    categoria: 'Transporte y Movilidad',
    tipo: 'Servicio',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 19',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Transporte urbano, suburbano e interurbano por carretera y ferrovías. No incluye transporte aéreo ni fletes de carga.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Servicio público de movilidad ciudadana protegido.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-serv-educacion',
    productoOServicio: 'Servicios educativos prestados por instituciones reconocidas por el Estado',
    categoria: 'Educación y Formación',
    tipo: 'Servicio',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 19',
    literalONumeral: 'Numeral 2',
    condicionesAplicacion: 'Educación preescolar, básica, media diversificada y universitaria impartida por planteles oficiales o privados registrados en el MPPE.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Derecho humano a la educación exento de gravamen impositivo.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-serv-medicos',
    productoOServicio: 'Servicios médico-asistenciales y odontológicos prestados por clínicas y consultorios',
    categoria: 'Salud y Farmacia',
    tipo: 'Servicio',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 19',
    literalONumeral: 'Numeral 3',
    condicionesAplicacion: 'Consultas médicas, hospitalización, cirugía y diagnóstico prestados a pacientes humanos. No incluye cirugías con fines estrictamente estéticos suntuarios.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Cobertura de salud humana protegida.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-serv-electricidad-agua',
    productoOServicio: 'Suministro de electricidad residencial, agua potable por tubería y aseo domiciliario',
    categoria: 'Servicios Públicos Básicos',
    tipo: 'Servicio',
    tratamiento: 'EXENTO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exento por Ley)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 19',
    literalONumeral: 'Numeral 4',
    condicionesAplicacion: 'Consumo para uso residencial doméstico. El uso comercial o industrial se rige por disposiciones ordinarias.',
    diferenciacionJuridica: 'EXENCIÓN LEGAL: Garantía de acceso a servicios vitales sin carga de IVA.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },

  // ALÍCUOTA REDUCIDA ARTÍCULO 63 - 8%
  {
    id: 'iva-alicuota-reducida-carnes',
    productoOServicio: 'Carnes de ganado bovino, porcino, caprino y ovino para consumo humano',
    categoria: 'Alimentos y Pecuario',
    tipo: 'Bien',
    tratamiento: 'GRAVADO',
    alicuotaTipo: 'REDUCIDA',
    porcentaje: 8,
    porcentajeEfectivoStr: '8% (Alícuota Reducida)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 63',
    literalONumeral: 'Literal a',
    condicionesAplicacion: 'Carnes en canal, despostadas o cortes refrigerados no procesados industrialmente con aditivos o embutidos.',
    diferenciacionJuridica: 'GRAVADO CON TASA REDUCIDA: Tasa preferencial del 8% para facilitar el acceso a proteínas de origen animal.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-alicuota-transp-ganado',
    productoOServicio: 'Servicio de transporte terrestre de ganado bovino, caprino, ovino y porcino',
    categoria: 'Transporte y Movilidad',
    tipo: 'Servicio',
    tratamiento: 'GRAVADO',
    alicuotaTipo: 'REDUCIDA',
    porcentaje: 8,
    porcentajeEfectivoStr: '8% (Alícuota Reducida)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 63',
    literalONumeral: 'Literal c',
    condicionesAplicacion: 'Fletes pecuarios desde fincas o hatos hasta centros de beneficio o mataderos industriales.',
    diferenciacionJuridica: 'GRAVADO CON TASA REDUCIDA: Beneficio al eslabón logístico de la cadena de carne nacional.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },

  // ALÍCUOTA GENERAL ARTÍCULO 27 - 16%
  {
    id: 'iva-alicuota-general-comercio',
    productoOServicio: 'Bienes muebles corporales no exentos (ropa, calzado, electrodomésticos, repuestos)',
    categoria: 'Bienes de Consumo General',
    tipo: 'Bien',
    tratamiento: 'GRAVADO',
    alicuotaTipo: 'GENERAL',
    porcentaje: 16,
    porcentajeEfectivoStr: '16% (Alícuota General)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 27',
    literalONumeral: 'Encabezamiento',
    condicionesAplicacion: 'Aplica a todo bien mueble cuya venta o importación definitiva no esté amparada en una exención o tasa reducida.',
    diferenciacionJuridica: 'GRAVADO ORDINARIO: Tasa general estándar del impuesto sobre el valor agregado en Venezuela.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-alicuota-general-servicios',
    productoOServicio: 'Servicios profesionales, mantenimiento, hotelería general, telefonía y telecomunicaciones',
    categoria: 'Servicios Comerciales y Profesionales',
    tipo: 'Servicio',
    tratamiento: 'GRAVADO',
    alicuotaTipo: 'GENERAL',
    porcentaje: 16,
    porcentajeEfectivoStr: '16% (Alícuota General)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 27',
    literalONumeral: 'Encabezamiento',
    condicionesAplicacion: 'Servicios independientes prestados a título oneroso dentro del territorio nacional.',
    diferenciacionJuridica: 'GRAVADO ORDINARIO: Hecho imponible regular de prestación de servicios.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },

  // ALÍCUOTA ADICIONAL PARA BIENES SUNTUARIOS ARTÍCULO 61 - 15% (TOTAL 31%)
  {
    id: 'iva-suntuario-vehiculos-lujo',
    productoOServicio: 'Automóviles y vehículos de turismo cuyo valor FOB en aduana sea superior a USD 40.000',
    categoria: 'Bienes y Servicios Suntuarios (Lujo)',
    tipo: 'Bien',
    tratamiento: 'GRAVADO',
    alicuotaTipo: 'ADICIONAL_SUNTUARIA',
    porcentaje: 31,
    porcentajeEfectivoStr: '31% (16% General + 15% Alícuota Adicional)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 61 y 62',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'Vehículos de alta gama particulares que superen el límite legal establecido.',
    diferenciacionJuridica: 'GRAVADO CON ALÍCUOTA ADICIONAL: Impuesto de recargo del 15% que se suma a la alícuota general del 16% (Total: 31%).',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-suntuario-joyas-aeronaves',
    productoOServicio: 'Joyas con piedras preciosas, metales finos, aeronaves civiles y embarcaciones de recreo',
    categoria: 'Bienes y Servicios Suntuarios (Lujo)',
    tipo: 'Bien',
    tratamiento: 'GRAVADO',
    alicuotaTipo: 'ADICIONAL_SUNTUARIA',
    porcentaje: 31,
    porcentajeEfectivoStr: '31% (16% General + 15% Alícuota Adicional)',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 61 y 62',
    literalONumeral: 'Numerales 2 y 3',
    condicionesAplicacion: 'Adquisición o importación de alhajas, yates y aviones privados no dedicados al transporte comercial público.',
    diferenciacionJuridica: 'GRAVADO CON ALÍCUOTA ADICIONAL: Tributación especial de consumo suntuario.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },

  // NO SUJETOS ARTÍCULO 16
  {
    id: 'iva-no-sujeto-inmuebles',
    productoOServicio: 'Venta o arrendamiento de bienes inmuebles (apartamentos, casas, terrenos)',
    categoria: 'Bienes Raíces e Inmuebles',
    tipo: 'Bien',
    tratamiento: 'NO_SUJETO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: 'No Sujeto a IVA',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 16',
    literalONumeral: 'Numeral 1',
    condicionesAplicacion: 'La enajenación de bienes inmuebles no constituye venta de bienes muebles corporales según la definición del hecho imponible.',
    diferenciacionJuridica: 'NO SUJECIÓN: El acto jurídico queda fuera del campo de aplicación del IVA (tributa por aranceles de registro inmobiliario, no por IVA).',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-no-sujeto-salarios',
    productoOServicio: 'Remuneraciones y sueldos percibidos por trabajadores bajo relación de dependencia laboral',
    categoria: 'Servicios Laborales',
    tipo: 'Servicio',
    tratamiento: 'NO_SUJETO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: 'No Sujeto a IVA',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 16',
    literalONumeral: 'Numeral 2',
    condicionesAplicacion: 'Trabajo subordinado amparado en la Ley Orgánica del Trabajo (LOTTT). Está sujeto a ISLR, no a IVA.',
    diferenciacionJuridica: 'NO SUJECIÓN: Exclusión estructural del concepto de servicio independiente mercantil.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-no-sujeto-no-comerciante',
    productoOServicio: 'Venta ocasional de bienes personales usados por personas naturales no comerciantes habituales',
    categoria: 'Operaciones Civiles No Mercantiles',
    tipo: 'Bien',
    tratamiento: 'NO_SUJETO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: 'No Sujeto a IVA',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 16',
    literalONumeral: 'Numeral 3',
    condicionesAplicacion: 'Enajenación aislada de enseres personales o vehículos de uso particular por quien no ejerce el comercio como actividad económica habitual.',
    diferenciacionJuridica: 'NO SUJECIÓN: Ausencia de cualidad subjetiva de comerciante u operador económico habitual en el hecho generador.',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-no-sujeto-herencias-seguros',
    productoOServicio: 'Indemnizaciones de pólizas de seguros, herencias, legados y donaciones a título gratuito',
    categoria: 'Operaciones Gratuitas e Indemnizatorias',
    tipo: 'Bien',
    tratamiento: 'NO_SUJETO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: 'No Sujeto a IVA',
    fundamentoLegal: 'Ley que establece el Impuesto al Valor Agregado',
    articuloLey: 'Artículo 16',
    literalONumeral: 'Numeral 4 y 5',
    condicionesAplicacion: 'Las indemnizaciones resarcitorias de daños y los incrementos patrimoniales por sucesión hereditaria no configuran venta onerosa mercantil.',
    diferenciacionJuridica: 'NO SUJECIÓN: No hay contraprestación pecuniaria de naturaleza comercial (las herencias tributan por Ley de Sucesiones).',
    gacetaOficial: 'G.O. Extraordinaria N° 6.507',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },

  // OPERACIONES EXONERADAS (DECRETOS DEL PODER EJECUTIVO NACIONAL)
  {
    id: 'iva-exonerado-decreto-importaciones',
    productoOServicio: 'Materias primas y bienes de capital industrial exonerados por Decreto Ejecutivo del Presidente de la República',
    categoria: 'Incentivos y Dispensas Extraordinarias',
    tipo: 'Bien',
    tratamiento: 'EXONERADO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exonerado por Decreto)',
    fundamentoLegal: 'Código Orgánico Tributario y Decreto Presidencial de Exoneración Aduanera-Tributaria',
    articuloLey: 'Arts. 73 y sigs. COT / Decretos Presidenciales',
    literalONumeral: 'Decreto Anual de Exoneraciones',
    condicionesAplicacion: 'Sujeto a certificado de no producción nacional (CNPN), vigencia del decreto (usualmente 1 año prorrogable) y cumplimiento de formalidades aduaneras.',
    diferenciacionJuridica: 'EXONERACIÓN POR DECRETO: A diferencia de la exención (que nace directamente de la Ley), la exoneración es una gracia temporal otorgada por el Poder Ejecutivo mediante Decreto, con plazo de caducidad fijado en el COT.',
    gacetaOficial: 'G.O. Ordinaria vigente',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
  {
    id: 'iva-exonerado-insumos-salud-emergencia',
    productoOServicio: 'Insumos hospitalarios y reactivos para diagnósticos epidemiológicos amparados en Decretos de Emergencia Sanitaria',
    categoria: 'Incentivos y Dispensas Extraordinarias',
    tipo: 'Bien',
    tratamiento: 'EXONERADO',
    alicuotaTipo: 'NO_APLICA',
    porcentaje: 0,
    porcentajeEfectivoStr: '0% (Exonerado por Decreto)',
    fundamentoLegal: 'Decreto Presidencial de Emergencia y Protección Sanitaria Nacional',
    articuloLey: 'Decreto Ejecutivo de Exoneración Sanitaria',
    literalONumeral: 'Disposición Ejecutiva Temporal',
    condicionesAplicacion: 'Adquisición e importación por entes públicos del Sistema Nacional Público de Salud o importadores autorizados por el MPPS.',
    diferenciacionJuridica: 'EXONERACIÓN POR DECRETO: Medida coyuntural de alivio fiscal transitorio fundamentada en potestades ejecutivas del Presidente de la República.',
    gacetaOficial: 'Gaceta Oficial de la República',
    estadoVerificacion: 'Normativa Legal Vigente 2026',
  },
];

/**
 * Motor de búsqueda y orientación sobre el IVA venezolano
 */
export function buscarReglasIva(
  termino: string,
  tratamientoFiltro?: TratamientoIva
): {
  resultados: ReglaIvaItem[];
  total: number;
  avisoLegal: string;
} {
  const q = termino.trim().toLowerCase();

  let filtrados = BASE_DATOS_REGLAS_IVA;

  if (tratamientoFiltro) {
    filtrados = filtrados.filter((r) => r.tratamiento === tratamientoFiltro);
  }

  if (q.length > 0) {
    filtrados = filtrados.filter((r) => {
      const matchNombre = r.productoOServicio.toLowerCase().includes(q);
      const matchCat = r.categoria.toLowerCase().includes(q);
      const matchArt = r.articuloLey.toLowerCase().includes(q);
      const matchDesc = r.condicionesAplicacion.toLowerCase().includes(q);
      return matchNombre || matchCat || matchArt || matchDesc;
    });
  }

  return {
    resultados: filtrados,
    total: filtrados.length,
    avisoLegal: AVISO_LEGAL_IVA,
  };
}
