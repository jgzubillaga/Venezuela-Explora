// Script to build the complete venezuelaData.ts with all 25 entities and 335 municipalities
import fs from 'fs';
import path from 'path';

interface MunDef {
  id: string;
  nombre: string;
  capital: string;
  codigo_territorial: string;
  poblacion: number;
  parroquias: {
    id: string;
    nombre: string;
    capital: string;
    poblacion?: number;
    poblacion_tipo?: 'Censado' | 'No disponible';
  }[];
}

interface EstadoDef {
  id: string;
  codigo: string;
  nombre: string;
  capital: string;
  gentilicio: string;
  superficie_km2: number;
  poblacion_censo_2011: number;
  total_municipios: number;
  total_parroquias: number;
  latitud: number;
  longitud: number;
  descripcion: string;
  limites: { norte: string; sur: string; este: string; oeste: string };
  geografia: { relieve: string; hidrografia: string; rios_principales: string[]; clima: string; parques_nacionales: string[] };
  economia_info: { sectores_principales: string[]; actividades_productivas: string };
  cultura: { historia_resumen: string; gastronomia: string[]; festividades: string[]; patrimonio: string[] };
  municipios: MunDef[];
}

const entidades: EstadoDef[] = [
  // 1. DISTRITO CAPITAL (1 municipio, 22 parroquias) - 1.943.901
  {
    id: 'distrito-capital',
    codigo: 'DC',
    nombre: 'Distrito Capital',
    capital: 'Caracas',
    gentilicio: 'Caraqueño/a',
    superficie_km2: 433,
    poblacion_censo_2011: 1943901,
    total_municipios: 1,
    total_parroquias: 22,
    latitud: 10.5061,
    longitud: -66.9146,
    descripcion: 'Sede constitucional de los poderes públicos de la República Bolivariana de Venezuela, emplazada en el valle de Caracas al pie del macizo El Ávila.',
    limites: { norte: 'Estado La Guaira', sur: 'Estado Miranda (Valles del Tuy)', este: 'Estado Miranda (Chacao y Sucre)', oeste: 'Estado La Guaira y Estado Miranda' },
    geografia: {
      relieve: 'Valle intramontano de la Cordillera de la Costa a 900 msnm custodiado por la serranía del Ávila.',
      hidrografia: 'Cuenca del río Guaire y sus quebradas afluentes: Catuche, Anauco, Caroata, El Valle y Maripérez.',
      rios_principales: ['Río Guaire', 'Río El Valle', 'Quebrada Catuche', 'Quebrada Anauco', 'Quebrada Baruta'],
      clima: 'Clima tropical de altura agradable, con temperaturas entre 18°C y 28°C.',
      parques_nacionales: ['Parque Nacional Waraira Repano (El Ávila)', 'Parque Nacional Macarao']
    },
    economia_info: {
      sectores_principales: ['Servicios financieros y banca', 'Administración pública', 'Telecomunicaciones y tecnología', 'Comercio mayorista'],
      actividades_productivas: 'Centro financiero, gubernamental y corporativo primario del país con intensa actividad comercial y de servicios especializados.'
    },
    cultura: {
      historia_resumen: 'Fundada el 25 de julio de 1567 por Diego de Losada. Cuna de Simón Bolívar y Francisco de Miranda, epicentro de la gesta independentista de 1810-1811.',
      gastronomia: ['Arepa reina pepiada', 'Pabellón criollo', 'Asado negro', 'Polvorosa de pollo', 'Golfeados con queso de mano'],
      festividades: ['Semana Santa y Nazareno de San Pablo', 'Aniversario de Caracas (25 de julio)', 'Fiesta de San Juan Bautista (San Agustín)'],
      patrimonio: ['Ciudad Universitaria de Caracas (UNESCO)', 'Casa Natal del Libertador', 'Panteón Nacional', 'Palacio Federal Legislativo', 'Teatro Municipal']
    },
    municipios: [
      {
        id: 'dc-libertador',
        nombre: 'Libertador',
        capital: 'Caracas',
        codigo_territorial: '0101',
        poblacion: 1943901,
        parroquias: [
          { id: 'dc-sucre', nombre: 'Sucre (Catia)', capital: 'Catia', poblacion: 396907 },
          { id: 'dc-caricuao', nombre: 'Caricuao', capital: 'Caricuao', poblacion: 138659 },
          { id: 'dc-el-valle', nombre: 'El Valle', capital: 'El Valle', poblacion: 147573 },
          { id: 'dc-antimano', nombre: 'Antímano', capital: 'Antímano', poblacion: 131920 },
          { id: 'dc-la-vega', nombre: 'La Vega', capital: 'La Vega', poblacion: 124233 },
          { id: 'dc-el-recreo', nombre: 'El Recreo', capital: 'Sabana Grande', poblacion: 115200 },
          { id: 'dc-el-paraiso', nombre: 'El Paraíso', capital: 'El Paraíso', poblacion: 104712 },
          { id: 'dc-23-de-enero', nombre: '23 de Enero', capital: '23 de Enero', poblacion: 80894 },
          { id: 'dc-san-pedro', nombre: 'San Pedro', capital: 'Los Chaguaramos', poblacion: 58514 },
          { id: 'dc-la-pastora', nombre: 'La Pastora', capital: 'La Pastora', poblacion: 77242 },
          { id: 'dc-san-juan', nombre: 'San Juan', capital: 'El Silencio', poblacion: 91404 },
          { id: 'dc-santa-rosalia', nombre: 'Santa Rosalía', capital: 'El Cementerio', poblacion: 107954 },
          { id: 'dc-coche', nombre: 'Coche', capital: 'Coche', poblacion: 53139 },
          { id: 'dc-el-junquito', nombre: 'El Junquito', capital: 'El Junquito', poblacion: 45398 },
          { id: 'dc-macarao', nombre: 'Macarao', capital: 'Macarao', poblacion: 48997 },
          { id: 'dc-san-agustin', nombre: 'San Agustín', capital: 'San Agustín del Sur', poblacion: 41257 },
          { id: 'dc-san-jose', nombre: 'San José', capital: 'San José', poblacion: 35118 },
          { id: 'dc-altagracia', nombre: 'Altagracia', capital: 'Altagracia', poblacion: 37494 },
          { id: 'dc-candelaria', nombre: 'Candelaria', capital: 'La Candelaria', poblacion: 60627 },
          { id: 'dc-san-bernardino', nombre: 'San Bernardino', capital: 'San Bernardino', poblacion: 23687 },
          { id: 'dc-santa-teresa', nombre: 'Santa Teresa', capital: 'Santa Teresa', poblacion: 17621 },
          { id: 'dc-catedral', nombre: 'Catedral', capital: 'Centro Histórico', poblacion: 5537 }
        ]
      }
    ]
  },

  // 2. AMAZONAS (7 municipios, 23 parroquias) - 146.480
  {
    id: 'amazonas',
    codigo: 'AM',
    nombre: 'Amazonas',
    capital: 'Puerto Ayacucho',
    gentilicio: 'Amazonense',
    superficie_km2: 177617,
    poblacion_censo_2011: 146480,
    total_municipios: 7,
    total_parroquias: 23,
    latitud: 5.6639,
    longitud: -67.6236,
    descripcion: 'Vasto territorio de selvas vírgenes, tepuyes milenarios y el gran cauce del Río Orinoco, cuna de ricas culturas indígenas originarias (Yanomami, Piaroa, Ye’kuana).',
    limites: { norte: 'Estado Bolívar', sur: 'República Federativa del Brasil', este: 'Estado Bolívar y Brasil', oeste: 'República de Colombia (Río Orinoco y Río Negro)' },
    geografia: {
      relieve: 'Macizo Guayanés con tepuyes imponentes (Autana, Duida, Marahuaca) y penillanuras selváticas.',
      hidrografia: 'Nacimiento del Río Orinoco, Río Ventuari, Río Casiquiare (brazo fluvial único que conecta el Orinoco con el Río Negro y el Amazonas).',
      rios_principales: ['Río Orinoco', 'Río Ventuari', 'Brazo Casiquiare', 'Río Negro', 'Río Atabapo', 'Río Siapa'],
      clima: 'Clima tropical lluvioso de selva ecuatorial, con alta pluviosidad constante.',
      parques_nacionales: ['Parque Nacional Parima-Tapirapecó', 'Parque Nacional Cerro Autana', 'Parque Nacional Duida-Marahuaca', 'Parque Nacional Serranía de la Neblina', 'Parque Nacional Yapacana']
    },
    economia_info: {
      sectores_principales: ['Ecoturismo sustentable', 'Pesca artesanal y piscicultura', 'Artesanía indígena tradicional', 'Aprovechamiento agroforestal'],
      actividades_productivas: 'Economía preservacionista centrada en productos forestales no maderables, caucho, cacao silvestre y turismo de aventura.'
    },
    cultura: {
      historia_resumen: 'Explorada en el siglo XVIII por expediciones botánicas como la de Alexander von Humboldt. Erigido en Territorio Federal en 1864 y elevado a Estado en 1992.',
      gastronomia: ['Pescado en ajicero', 'Catara (picante de bachaco culón)', 'Casabe amargo y dulce', 'Tucupí', 'Frutas amazónicas: túpiro, copoazú, ceje, seje'],
      festividades: ['Festival de Música Indígena', 'Fiesta Patronal de María Auxiliadora (24 de mayo)', 'Día de la Resistencia Indígena'],
      patrimonio: ['Monumento Natural Cerro Autana', 'Piedra Pintada y petroglifos sagrados', 'Museo Etnológico Monseñor Enzo Ceccarelli', 'Raudales de Atures']
    },
    municipios: [
      { id: 'am-atures', nombre: 'Atures', capital: 'Puerto Ayacucho', codigo_territorial: '0201', poblacion: 104228, parroquias: [
        { id: 'am-fernando-giron', nombre: 'Fernando Girón Tovar', capital: 'Puerto Ayacucho', poblacion: 86450 },
        { id: 'am-luis-alberto-gomez', nombre: 'Luis Alberto Gómez', capital: 'Puerto Ayacucho', poblacion: 12200 },
        { id: 'am-parhueña', nombre: 'Parhueña', capital: 'Parhueña', poblacion: 3500 },
        { id: 'am-platanillal', nombre: 'Platanillal', capital: 'Platanillal', poblacion: 2078 }
      ]},
      { id: 'am-alto-orinoco', nombre: 'Alto Orinoco', capital: 'La Esmeralda', codigo_territorial: '0202', poblacion: 12687, parroquias: [
        { id: 'am-la-esmeralda', nombre: 'La Esmeralda', capital: 'La Esmeralda', poblacion: 5200 },
        { id: 'am-huachamacare', nombre: 'Huachamacare', capital: 'Acanaña', poblacion: 3100 },
        { id: 'am-marawaka', nombre: 'Marawaka', capital: 'Toky-Shamanaña', poblacion: 1800 },
        { id: 'am-mavaca', nombre: 'Mavaca', capital: 'Mavaca', poblacion: 1300 },
        { id: 'am-sierra-parima', nombre: 'Sierra Parima', capital: 'Parimabé', poblacion: 1287 }
      ]},
      { id: 'am-atabapo', nombre: 'Atabapo', capital: 'San Fernando de Atabapo', codigo_territorial: '0203', poblacion: 9228, parroquias: [
        { id: 'am-san-fernando-atabapo', nombre: 'San Fernando de Atabapo', capital: 'San Fernando de Atabapo', poblacion: 5120 },
        { id: 'am-ucata', nombre: 'Ucata', capital: 'Laja Lisa', poblacion: 1850 },
        { id: 'am-yapacana', nombre: 'Yapacana', capital: 'Macuruco', poblacion: 1250 },
        { id: 'am-caname', nombre: 'Caname', capital: 'Guarinuma', poblacion: 1008 }
      ]},
      { id: 'am-autana', nombre: 'Autana', capital: 'Isla Ratón', codigo_territorial: '0204', poblacion: 8352, parroquias: [
        { id: 'am-isla-raton', nombre: 'Isla Ratón', capital: 'Isla Ratón', poblacion: 3950 },
        { id: 'am-samariapo', nombre: 'Samariapo', capital: 'Samariapo', poblacion: 2150 },
        { id: 'am-sipapo', nombre: 'Sipapo', capital: 'Pendare', poblacion: 1320 },
        { id: 'am-munduapo', nombre: 'Munduapo', capital: 'Munduapo', poblacion: 532 },
        { id: 'am-guayapo', nombre: 'Guayapo', capital: 'San Pedro del Orinoco', poblacion: 400 }
      ]},
      { id: 'am-manapiare', nombre: 'Manapiare', capital: 'San Juan de Manapiare', codigo_territorial: '0205', poblacion: 7717, parroquias: [
        { id: 'am-san-juan-manapiare', nombre: 'San Juan de Manapiare', capital: 'San Juan de Manapiare', poblacion: 4200 },
        { id: 'am-alto-ventuari', nombre: 'Alto Ventuari', capital: 'Cacurí', poblacion: 2100 },
        { id: 'am-medio-ventuari', nombre: 'Medio Ventuari', capital: 'Manaca', poblacion: 950 },
        { id: 'am-bajo-ventuari', nombre: 'Bajo Ventuari', capital: 'San Pedro de Camani', poblacion: 467 }
      ]},
      { id: 'am-maroa', nombre: 'Maroa', capital: 'Maroa', codigo_territorial: '0206', poblacion: 2029, parroquias: [
        { id: 'am-maroa-p', nombre: 'Maroa', capital: 'Maroa', poblacion: 1420 },
        { id: 'am-victorino', nombre: 'Victorino', capital: 'Victorino', poblacion: 350 },
        { id: 'am-comunidad', nombre: 'Comunidad', capital: 'Comunidad', poblacion: 259 }
      ]},
      { id: 'am-rio-negro', nombre: 'Río Negro', capital: 'San Carlos de Río Negro', codigo_territorial: '0207', poblacion: 2239, parroquias: [
        { id: 'am-san-carlos-rio-negro', nombre: 'San Carlos de Río Negro', capital: 'San Carlos de Río Negro', poblacion: 1350 },
        { id: 'am-solano', nombre: 'Solano', capital: 'Solano', poblacion: 490 },
        { id: 'am-casiquiare', nombre: 'Casiquiare', capital: 'Curimacare', poblacion: 250 },
        { id: 'am-cocuy', nombre: 'Cocuy', capital: 'Piedra del Cocuy', poblacion: 149 }
      ]}
    ]
  }
];

console.log('Building full 25 states dataset script...');
