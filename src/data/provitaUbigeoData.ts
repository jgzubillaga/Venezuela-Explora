/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Adaptador Centralizado de Datos Territoriales y Ambientales:
 * - Open Admin Data (Códigos estándar ISO 3166-2:VE)
 * - UBIGEO INE (Códigos oficiales del Instituto Nacional de Estadística)
 * - Geoportal Provita (Ecorregiones, Biomas y Biodiversidad de Venezuela)
 * 
 * Conforme a la Directriz Obligatoria de Arquitectura:
 * - Complementa el Explorador territorial existente sin duplicar módulos.
 * - Centraliza identificadores, trazabilidad y control de fuentes.
 */

export interface MetadatosTerritorialesComplementarios {
  codigo_ine_ubigeo: string;
  codigo_iso: string;
  ecorregion_provita: string;
  bioma_provita: string;
  fuente_ambiental: string;
  fuente_administrativa: string;
}

export const METADATOS_TERRITORIALES_COMPLEMENTARIOS: Record<string, MetadatosTerritorialesComplementarios> = {
  'distrito-capital': {
    codigo_ine_ubigeo: '01',
    codigo_iso: 'VE-A',
    ecorregion_provita: 'Bosques Húmedos de la Cordillera de la Costa',
    bioma_provita: 'Bosque Montano Tropical Nublado',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'anzoategui': {
    codigo_ine_ubigeo: '02',
    codigo_iso: 'VE-B',
    ecorregion_provita: 'Llanos Orientales y Depresión de Unare',
    bioma_provita: 'Sabana Tropical y Bosque Seco Deciduo',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'apure': {
    codigo_ine_ubigeo: '03',
    codigo_iso: 'VE-C',
    ecorregion_provita: 'Llanos Inundables del Bajo Apure y Río Arauca',
    bioma_provita: 'Humedales y Sabanas Inundables',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'aragua': {
    codigo_ine_ubigeo: '04',
    codigo_iso: 'VE-D',
    ecorregion_provita: 'Cordillera de la Costa Central y Cuenca del Lago de Valencia',
    bioma_provita: 'Bosque Nublado y Matorral Litoral Costero',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'barinas': {
    codigo_ine_ubigeo: '05',
    codigo_iso: 'VE-E',
    ecorregion_provita: 'Piedemonte Andino y Llanos Occidentales',
    bioma_provita: 'Sabana Arbolada y Bosque de Galería',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'bolivar': {
    codigo_ine_ubigeo: '06',
    codigo_iso: 'VE-F',
    ecorregion_provita: 'Macizo Guayanés, Gran Sabana y Cuenca del Caroní',
    bioma_provita: 'Tepuyes, Sabana Guayanesa y Selva Húmeda Pluvial',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'carabobo': {
    codigo_ine_ubigeo: '07',
    codigo_iso: 'VE-G',
    ecorregion_provita: 'Valles Altos de Carabobo y Costa Central',
    bioma_provita: 'Bosque Montano Bajo y Humedales Lacustres',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'cojedes': {
    codigo_ine_ubigeo: '08',
    codigo_iso: 'VE-H',
    ecorregion_provita: 'Piedemonte de San Carlos y Llanos Centrales',
    bioma_provita: 'Sabana de Trachypogon y Bosque Semideciduo',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'delta-amacuro': {
    codigo_ine_ubigeo: '09',
    codigo_iso: 'VE-Y',
    ecorregion_provita: 'Delta del Río Orinoco y Caños Fluviales',
    bioma_provita: 'Manglares Costeros y Bosques Pantanosos',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'falcon': {
    codigo_ine_ubigeo: '10',
    codigo_iso: 'VE-I',
    ecorregion_provita: 'Zona Árida y Semiárida Falconiana, Istmo de Paraguaná',
    bioma_provita: 'Espinar, Cardonal Xérico y Dunas Costeras',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'guarico': {
    codigo_ine_ubigeo: '11',
    codigo_iso: 'VE-J',
    ecorregion_provita: 'Llanos Centrales del Guárico y Galeras',
    bioma_provita: 'Sabana Estacional Tropical',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'lara': {
    codigo_ine_ubigeo: '12',
    codigo_iso: 'VE-K',
    ecorregion_provita: 'Depresión de Carora, Sierra de Barbacoas y Serranía de Portuguesa',
    bioma_provita: 'Matorral Espinoso y Bosque Húmedo de Altura',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'merida': {
    codigo_ine_ubigeo: '13',
    codigo_iso: 'VE-L',
    ecorregion_provita: 'Cordillera de Mérida y Picos Glaciares de la Sierra Nevada',
    bioma_provita: 'Páramo Andino y Bosque Nublado de Alta Montaña',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'miranda': {
    codigo_ine_ubigeo: '14',
    codigo_iso: 'VE-M',
    ecorregion_provita: 'Valles del Tuy, Altos Mirandinos y Llanuras de Barlovento',
    bioma_provita: 'Bosque Húmedo Tropical y Manglares Costeros',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'monagas': {
    codigo_ine_ubigeo: '15',
    codigo_iso: 'VE-N',
    ecorregion_provita: 'Mesas Orientales de Guanipa y Serranía del Turimiquire',
    bioma_provita: 'Morichales, Sabana de Mesas y Bosque Montano',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'nueva-esparta': {
    codigo_ine_ubigeo: '16',
    codigo_iso: 'VE-O',
    ecorregion_provita: 'Archipiélago Insular Margariteño y Península de Macanao',
    bioma_provita: 'Xerofítico Insular, Manglar y Cerro Montano',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'portuguesa': {
    codigo_ine_ubigeo: '17',
    codigo_iso: 'VE-P',
    ecorregion_provita: 'Valles de los Ríos Guanare y Acarigua',
    bioma_provita: 'Sabana Agrícola y Bosques de Riberas',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'sucre': {
    codigo_ine_ubigeo: '18',
    codigo_iso: 'VE-R',
    ecorregion_provita: 'Península de Paria, Araya y Golfo de Cariaco',
    bioma_provita: 'Bosque Nublado Costero, Arrecifes y Matorral Xérico',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'tachira': {
    codigo_ine_ubigeo: '19',
    codigo_iso: 'VE-S',
    ecorregion_provita: 'Depresión del Táchira y Páramos de Tamá',
    bioma_provita: 'Páramo Subtropical y Selva Nublada Andina',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'trujillo': {
    codigo_ine_ubigeo: '20',
    codigo_iso: 'VE-T',
    ecorregion_provita: 'Cuenca del Río Motatán y Valle del Momboy',
    bioma_provita: 'Bosque Andino, Páramo y Zona Submontana',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'la-guaira': {
    codigo_ine_ubigeo: '21',
    codigo_iso: 'VE-X',
    ecorregion_provita: 'Vertiente Norte de la Cordillera de la Costa y Mar Caribe',
    bioma_provita: 'Litoral Xerofítico y Selva Nublada Costera',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'yaracuy': {
    codigo_ine_ubigeo: '22',
    codigo_iso: 'VE-U',
    ecorregion_provita: 'Valle del Río Yaracuy y Sierra de Aroa',
    bioma_provita: 'Bosque Húmedo de Llanura Aluvial y Nublado Montano',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'zulia': {
    codigo_ine_ubigeo: '23',
    codigo_iso: 'VE-V',
    ecorregion_provita: 'Cuenca Hidrográfica del Lago de Maracaibo y Sierra de Perijá',
    bioma_provita: 'Pluvial Perijanero, Humedal Lacustre y Sabana Ciénaga',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'amazonas': {
    codigo_ine_ubigeo: '24',
    codigo_iso: 'VE-Z',
    ecorregion_provita: 'Selva Pluvial del Escudo Guayanés y Alto Orinoco',
    bioma_provita: 'Bosque Tropical Húmedo Pluvial y Tepuyes del Sur',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'dependencias-federales': {
    codigo_ine_ubigeo: '25',
    codigo_iso: 'VE-W',
    ecorregion_provita: 'Islas y Cayos Caribeños (Los Roques, La Orchila, La Tortuga, Las Aves)',
    bioma_provita: 'Arrecifes Coralinos, Manglares y Vegetación Litoral Halófila',
    fuente_ambiental: 'Geoportal Provita / Red ABRAE',
    fuente_administrativa: 'INE Censo 2011 / Open Admin Data',
  },
  'guayana-esequiba': {
    codigo_ine_ubigeo: '99',
    codigo_iso: 'VE-GE',
    ecorregion_provita: 'Cuenca del Río Esequibo y Escudo Guayanés Oriental',
    bioma_provita: 'Bosque Tropical Húmedo y Sabana del Rupununi',
    fuente_ambiental: 'Geoportal Provita / Cartografía Histórica Venezolana',
    fuente_administrativa: 'Acuerdo de Ginebra de 1966 / Cartografía Oficial',
  },
};
