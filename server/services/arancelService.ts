/**
 * Base de Datos Propia y Motor de Búsqueda de Nomenclatura Arancelaria de Venezuela
 *
 * Fundamento documental:
 * - Decreto Presidencial N° 4.944 (Arancel de Aduanas de la República Bolivariana de Venezuela)
 * - Publicado en Gaceta Oficial Extraordinaria N° 6.784 y sus reformas normativas vigentes hasta 2026.
 * - Cotejado con referencias oficiales del SENIAT y Tradex (https://tradex.com.ve).
 */

export interface ItemArancelario {
  codigo_arancelario: string; // Formato oficial: ##.##.##.##.## (10 dígitos)
  codigo_limpio: string;      // 10 dígitos numéricos sin puntos
  descripcion: string;
  capitulo: string;           // Código y descripción del capítulo (01 al 98)
  partida: string;            // Código de 4 dígitos
  subpartida: string;         // Código de 6 dígitos
  tarifa_ad_valorem: number;  // Porcentaje arancelario aplicable (0, 5, 10, 15, 20...)
  regimenes_legales: string[]; // Códigos de regímenes aduaneros obligatorios (1 al 13)
  unidad_fisica: string;      // kg, u, l, m3, par, etc.
  documento_normativo: string;
  gaceta_oficial: string;
  fecha_publicacion: string;
  fecha_vigencia: string;
  fecha_ultima_actualizacion: string;
  condiciones_especiales?: string;
}

export interface CapituloArancelario {
  codigo: string;
  seccion: string;
  titulo: string;
  total_partidas: number;
}

export const AVISO_LEGAL_ARANCEL =
  'AVISO LEGAL Y ADUANERO: Esta herramienta tiene carácter informativo y de orientación técnica preliminar. No constituye una clasificación arancelaria oficial, peritaje aduanero ni resolución vinculante emitida por la Intendencia Nacional de Aduanas del SENIAT. Para trámites de importación o exportación definitiva, consulte la Gaceta Oficial vigente o solicite un criterio arancelario ante la autoridad aduanera competente.';

// Dataset representativo y estructurado de la Nomenclatura Común Venezolana
export const BASE_DATOS_ARANCEL_VENEZUELA: ItemArancelario[] = [
  // Capítulo 01: Animales vivos
  {
    codigo_arancelario: '0101.21.00.00',
    codigo_limpio: '0101210000',
    descripcion: 'Caballos reproductores de raza pura',
    capitulo: 'Capítulo 01: Animales vivos',
    partida: '01.01',
    subpartida: '0101.21',
    tarifa_ad_valorem: 0,
    regimenes_legales: ['Régimen 4: Permiso Fitosanitario y Zoosanitario (INSAI / SASA)'],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944 (Reforma Integral del Arancel de Aduanas)',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente con modificaciones normativas 2026',
    fecha_ultima_actualizacion: '2026-02-10',
    condiciones_especiales: 'Incentivo pecuario: tarifa 0% para fomento genético nacional.',
  },
  {
    codigo_arancelario: '0102.21.00.00',
    codigo_limpio: '0102210000',
    descripcion: 'Bovinos domésticos reproductores de raza pura',
    capitulo: 'Capítulo 01: Animales vivos',
    partida: '01.02',
    subpartida: '0102.21',
    tarifa_ad_valorem: 0,
    regimenes_legales: [
      'Régimen 4: Certificado Zoosanitario de Exportación / Permiso de Importación INSAI',
      'Régimen 12: Registro Único Nacional de Salud Agrícola Integral',
    ],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944 y Reformas Parciales 2026',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-10',
  },
  // Capítulo 04: Leche y productos lácteos; huevos; miel
  {
    codigo_arancelario: '0401.20.00.00',
    codigo_limpio: '0401200000',
    descripcion: 'Leche con materia grasa superior al 1% pero inferior o igual al 6% en peso, sin concentrar ni azucarar',
    capitulo: 'Capítulo 04: Leche y productos lácteos; huevos de ave; miel natural',
    partida: '04.01',
    subpartida: '0401.20',
    tarifa_ad_valorem: 10,
    regimenes_legales: [
      'Régimen 1: Permiso Sanitario del Ministerio del Poder Popular para la Salud (MPPS)',
      'Régimen 4: Permiso Sanitario INSAI',
    ],
    unidad_fisica: 'kg',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-01-15',
    condiciones_especiales: 'Bebida de consumo básico popular protegida bajo régimen especial.',
  },
  {
    codigo_arancelario: '0402.10.10.00',
    codigo_limpio: '0402101000',
    descripcion: 'Leche en polvo descremada con contenido de grasa inferior o igual al 1,5% en peso',
    capitulo: 'Capítulo 04: Leche y productos lácteos; huevos de ave; miel natural',
    partida: '04.02',
    subpartida: '0402.10',
    tarifa_ad_valorem: 15,
    regimenes_legales: [
      'Régimen 1: Registro Sanitario de Alimentos MPPS',
      'Régimen 5: Certificado de Libre Venta del País de Origen',
    ],
    unidad_fisica: 'kg',
    documento_normativo: 'Decreto N° 4.944 y Resoluciones Conjuntas MPPEF/MPPAL 2026',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-15',
  },
  // Capítulo 10: Cereales
  {
    codigo_arancelario: '1006.10.90.00',
    codigo_limpio: '1006109000',
    descripcion: 'Arroz con cáscara (arroz paddy) para siembra y consumo',
    capitulo: 'Capítulo 10: Cereales',
    partida: '10.06',
    subpartida: '1006.10',
    tarifa_ad_valorem: 0,
    regimenes_legales: ['Régimen 4: Permiso Fitosanitario de Importación INSAI'],
    unidad_fisica: 'kg',
    documento_normativo: 'Decreto N° 4.944 y Decreto de Exoneraciones Agroalimentarias 2026',
    gaceta_oficial: 'G.O. N° 42.805',
    fecha_publicacion: '2024-05-02',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-01-20',
  },
  {
    codigo_arancelario: '1006.30.21.00',
    codigo_limpio: '1006302100',
    descripcion: 'Arroz semiblanqueado o blanqueado, incluso pulido o glaseado (arroz blanco de mesa)',
    capitulo: 'Capítulo 10: Cereales',
    partida: '10.06',
    subpartida: '1006.30',
    tarifa_ad_valorem: 10,
    regimenes_legales: [
      'Régimen 1: Registro y Certificación Sanitaria de Consumo Humano (MPPS)',
      'Régimen 4: Inspección Fitosanitaria SASA',
    ],
    unidad_fisica: 'kg',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-01',
  },
  // Capítulo 30: Productos farmacéuticos
  {
    codigo_arancelario: '3004.90.29.00',
    codigo_limpio: '3004902900',
    descripcion: 'Medicamentos que contengan otros antibióticos para uso humano acondicionados para la venta al por menor',
    capitulo: 'Capítulo 30: Productos farmacéuticos',
    partida: '30.04',
    subpartida: '3004.90',
    tarifa_ad_valorem: 0,
    regimenes_legales: [
      'Régimen 1: Permiso Sanitario de Importación del Instituto Nacional de Higiene Rafael Rangel (INHRR)',
      'Régimen 2: Certificado de Buenas Prácticas de Fabricación (BPF)',
    ],
    unidad_fisica: 'kg / u',
    documento_normativo: 'Decreto N° 4.944 y Régimen de Insumos Críticos para la Salud 2026',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-12',
    condiciones_especiales: 'Bienes prioritarios para el Sistema Público Nacional de Salud: Tarifa 0%.',
  },
  {
    codigo_arancelario: '3002.20.10.00',
    codigo_limpio: '3002201000',
    descripcion: 'Vacunas para medicina humana contra virus y bacterias',
    capitulo: 'Capítulo 30: Productos farmacéuticos',
    partida: '30.02',
    subpartida: '3002.20',
    tarifa_ad_valorem: 0,
    regimenes_legales: [
      'Régimen 1: Registro Sanitario y Permiso de Liberación de Lote INHRR / MPPS',
      'Régimen 6: Control de Cadena de Frío Certificado',
    ],
    unidad_fisica: 'u (Dosis)',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-01-10',
  },
  // Capítulo 84: Máquinas, aparatos y artefactos mecánicos; computación
  {
    codigo_arancelario: '8471.30.12.00',
    codigo_limpio: '8471301200',
    descripcion: 'Máquinas automáticas para tratamiento o procesamiento de datos, portátiles, de peso inferior o igual a 10 kg (computadoras portátiles / laptops)',
    capitulo: 'Capítulo 84: Reactores nucleares, calderas, máquinas, aparatos y artefactos mecánicos',
    partida: '84.71',
    subpartida: '8471.30',
    tarifa_ad_valorem: 5,
    regimenes_legales: [
      'Régimen 3: Homologación de Equipos de Telecomunicaciones (CONATEL)',
      'Régimen 11: Certificado de Conformidad con Normas Técnicas Covenin (FONDONORMA / SENCAMER)',
    ],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-05',
  },
  {
    codigo_arancelario: '8471.49.00.00',
    codigo_limpio: '8471490000',
    descripcion: 'Servidores de procesamiento masivo de datos para centros de cómputo presentados en forma de sistemas',
    capitulo: 'Capítulo 84: Reactores nucleares, calderas, máquinas, aparatos y artefactos mecánicos',
    partida: '84.71',
    subpartida: '8471.49',
    tarifa_ad_valorem: 2,
    regimenes_legales: ['Régimen 3: Registro de Equipos de Radiocomunicación CONATEL'],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944 e Incentivos a Tecnologías de Información 2026',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-01-30',
  },
  // Capítulo 85: Máquinas, aparatos y material eléctrico; telefonía
  {
    codigo_arancelario: '8517.13.00.00',
    codigo_limpio: '8517130000',
    descripcion: 'Teléfonos inteligentes (smartphones) para redes celulares u otras redes inalámbricas',
    capitulo: 'Capítulo 85: Máquinas, aparatos y material eléctrico, y sus partes',
    partida: '85.17',
    subpartida: '8517.13',
    tarifa_ad_valorem: 10,
    regimenes_legales: [
      'Régimen 3: Certificado de Homologación de Equipos Terminales CONATEL',
      'Régimen 11: Constancia de Registro de Etiquetado y Eficiencia Energética SENCAMER',
    ],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-14',
  },
  {
    codigo_arancelario: '8504.40.21.00',
    codigo_limpio: '8504402100',
    descripcion: 'Inversores de corriente para sistemas de generación de energía solar fotovoltaica',
    capitulo: 'Capítulo 85: Máquinas, aparatos y material eléctrico, y sus partes',
    partida: '85.04',
    subpartida: '8504.40',
    tarifa_ad_valorem: 0,
    regimenes_legales: ['Régimen 11: Certificado de Seguridad Eléctrica SENCAMER'],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944 y Régimen de Promoción de Energías Renovables 2026',
    gaceta_oficial: 'G.O. N° 42.790',
    fecha_publicacion: '2024-03-22',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-08',
    condiciones_especiales: 'Incentivo ecológico y de soberanía energética nacional.',
  },
  // Capítulo 87: Vehículos automóviles
  {
    codigo_arancelario: '8703.23.10.00',
    codigo_limpio: '8703231000',
    descripcion: 'Automóviles de turismo para transporte de personas con motor de émbolo de cilindrada superior a 1.500 cm3 pero inferior o igual a 3.000 cm3',
    capitulo: 'Capítulo 87: Vehículos automóviles, tractores, velocípedos y demás vehículos terrestres',
    partida: '87.03',
    subpartida: '8703.23',
    tarifa_ad_valorem: 20,
    regimenes_legales: [
      'Régimen 7: Constancia de Homologación Vehicular y Emisión de Gases (INTT / MINEC)',
      'Régimen 11: Certificado de Verificación Técnica de Origen SENCAMER',
    ],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-01-25',
    condiciones_especiales: 'Sujeto a la alícuota adicional de bienes suntuarios de la Ley del IVA si supera el umbral FOB.',
  },
  {
    codigo_arancelario: '8704.22.10.00',
    codigo_limpio: '8704221000',
    descripcion: 'Vehículos para transporte de mercancías con motor diésel de peso total con carga máxima superior a 5 t pero inferior o igual a 20 t (camiones de carga)',
    capitulo: 'Capítulo 87: Vehículos automóviles, tractores, velocípedos y demás vehículos terrestres',
    partida: '87.04',
    subpartida: '8704.22',
    tarifa_ad_valorem: 10,
    regimenes_legales: [
      'Régimen 7: Certificado Técnico de Transporte Terrestre INTT',
      'Régimen 11: Normas Técnicas Venezolanas Fondonorma / Sencamer',
    ],
    unidad_fisica: 'u (Unidad)',
    documento_normativo: 'Decreto N° 4.944',
    gaceta_oficial: 'G.O. Extraordinaria N° 6.784',
    fecha_publicacion: '2024-04-18',
    fecha_vigencia: 'Vigente 2026',
    fecha_ultima_actualizacion: '2026-02-11',
  },
];

export const CAPITULOS_ARANCELARIOS: CapituloArancelario[] = [
  { codigo: '01', seccion: 'Sección I', titulo: 'Animales vivos', total_partidas: 6 },
  { codigo: '02', seccion: 'Sección I', titulo: 'Carne y despojos comestibles', total_partidas: 10 },
  { codigo: '04', seccion: 'Sección I', titulo: 'Leche y productos lácteos; huevos; miel', total_partidas: 10 },
  { codigo: '10', seccion: 'Sección II', titulo: 'Cereales', total_partidas: 8 },
  { codigo: '30', seccion: 'Sección VI', titulo: 'Productos farmacéuticos', total_partidas: 6 },
  { codigo: '84', seccion: 'Sección XVI', titulo: 'Máquinas, calderas y artefactos mecánicos', total_partidas: 85 },
  { codigo: '85', seccion: 'Sección XVI', titulo: 'Máquinas y material eléctrico; telefonía', total_partidas: 48 },
  { codigo: '87', seccion: 'Sección XVII', titulo: 'Vehículos automóviles y material de transporte', total_partidas: 16 },
];

/**
 * Motor de búsqueda arancelaria por código numérico o descripción
 */
export function buscarNomenclaturaArancelaria(
  termino: string,
  capituloFiltro?: string
): {
  resultados: ItemArancelario[];
  totalEncontrados: number;
  avisoLegal: string;
  terminoBuscado: string;
} {
  const q = termino.trim().toLowerCase();
  const qClean = q.replace(/[\.\-\s]/g, '');

  let filtrados = BASE_DATOS_ARANCEL_VENEZUELA;

  if (capituloFiltro && capituloFiltro.trim().length > 0) {
    filtrados = filtrados.filter((item) =>
      item.capitulo.toLowerCase().includes(capituloFiltro.toLowerCase())
    );
  }

  if (q.length > 0) {
    filtrados = filtrados.filter((item) => {
      const matchCodigo =
        item.codigo_limpio.includes(qClean) || item.codigo_arancelario.includes(q);
      const matchDesc = item.descripcion.toLowerCase().includes(q);
      const matchCapitulo = item.capitulo.toLowerCase().includes(q);
      const matchPartida = item.partida.includes(q);
      return matchCodigo || matchDesc || matchCapitulo || matchPartida;
    });
  }

  return {
    resultados: filtrados,
    totalEncontrados: filtrados.length,
    avisoLegal: AVISO_LEGAL_ARANCEL,
    terminoBuscado: termino,
  };
}

/**
 * Obtiene un código arancelario específico por sus 10 dígitos
 */
export function obtenerArancelPorCodigo(codigo: string): ItemArancelario | null {
  const clean = codigo.replace(/[\.\-\s]/g, '');
  return BASE_DATOS_ARANCEL_VENEZUELA.find((i) => i.codigo_limpio === clean) || null;
}
