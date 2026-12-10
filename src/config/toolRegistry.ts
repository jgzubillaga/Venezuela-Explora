/**
 * Registro Central Consolidado de A MANO (sin duplicados).
 * - Todas las calculadoras (Científica, Conversor Total y Cocina, Porcentajes, Vuelto Mixto,
 *   IVA, ISLR, Nómina LOTTT y Promedio) viven juntas en el módulo Calculadora A MANO.
 * - Módulos parecidos fusionados para una experiencia mucho más limpia y sencilla.
 */

import React from 'react';
import {
  IconCalcCientifica,
  IconCalendarioTributario,
  IconCedula,
  IconClimaSismos,
  IconComidaEscaner,
  IconComparadorPrecios,
  IconCompeticiones,
  IconComunicaciones,
  IconConversor,
  IconCronometro,
  IconDirectorio,
  IconDocumentos,
  IconEmergencias,
  IconGps,
  IconHoteles,
  IconIva,
  IconListaCompras,
  IconMapa,
  IconNomina,
  IconP2p,
  IconPagoMovil,
  IconPatrimonio,
  IconPorcentajes,
  IconPulso,
  IconRecetas,
  IconTareas,
  IconTasasBcv,
  IconTramites,
  IconTransporte,
  IconUniversidades,
  IconVehiculos,
  IconVuelto,
} from '../components/brand/AManoIcons';

export type ModuloAManoId =
  | 'deportes'
  | 'finanzas'
  | 'comida'
  | 'calculadora'
  | 'ubicacion'
  | 'organizacion'
  | 'viajes';

export type VistaActiva =
  | 'inicio'
  | 'modulo'
  | 'deportes'
  | 'comida'
  | 'calculadora'
  | 'ubicacion'
  | 'notas'
  | 'territorio'
  | 'directorio'
  | 'transporte'
  | 'hoteles'
  | 'patrimonio'
  | 'pulso'
  | 'live'
  | 'emergencias'
  | 'tramites'
  | 'calendario'
  | 'favoritos'
  | 'pagomovil'
  | 'documentos'
  | 'conductor'
  | 'comunicaciones'
  | 'educacion'
  | 'vuelto'
  | 'poblacion'
  | 'personas'
  | 'cedula'
  | 'economia'
  | 'indicadores'
  | 'informes'
  | 'cuenta'
  | 'escaner'
  | 'rrhh';

export interface ModuloAManoMeta {
  id: ModuloAManoId;
  nombre: string;
  nombreCorto: string;
  descripcion: string;
  vistaPrincipal: VistaActiva;
  queryPrincipal?: string;
}

export interface HerramientaAMano {
  id: string;
  moduloId: ModuloAManoId;
  titulo: string;
  tituloCorto: string;
  subtitulo: string;
  vista: VistaActiva;
  query?: string;
  icono: React.ComponentType<{ className?: string }>;
  offline: boolean;
  destacadaInicio?: boolean;
  keywords: string[];
}

export const MODULOS_AMANO: ModuloAManoMeta[] = [
  {
    id: 'calculadora',
    nombre: 'Calculadora A MANO',
    nombreCorto: 'Calculadoras',
    descripcion: 'Todas las calculadoras en un solo lugar: científica, conversor total y cocina, porcentajes, vuelto mixto, IVA, ISLR, nómina LOTTT y promedio.',
    vistaPrincipal: 'calculadora',
  },
  {
    id: 'finanzas',
    nombre: 'Finanzas y Economía',
    nombreCorto: 'Finanzas',
    descripcion: 'Tasas BCV en vivo, P2P USDT y remesas, billetera Pago Móvil/QR, escáner de precios y calendario bancario.',
    vistaPrincipal: 'modulo',
    queryPrincipal: 'id=finanzas',
  },
  {
    id: 'deportes',
    nombre: 'Deportes A MANO',
    nombreCorto: 'Deportes',
    descripcion: 'LVBP (Béisbol Venezolano), marcadores en vivo según temporada activa y centro de entrenamiento (cronómetro, HIIT y ritmo).',
    vistaPrincipal: 'deportes',
  },
  {
    id: 'comida',
    nombre: 'Comida A MANO',
    nombreCorto: 'Comida',
    descripcion: 'Escáner de productos (ingredientes y nutrición Open Food Facts), recetas interactivas por ingredientes y lista de compras.',
    vistaPrincipal: 'comida',
  },
  {
    id: 'ubicacion',
    nombre: 'Ubicación y Coordenadas',
    nombreCorto: 'Ubicación',
    descripcion: 'Radar GPS, DMS y distancias, mapa territorial con códigos postales, directorio de servicios, clima/sismos y 911.',
    vistaPrincipal: 'ubicacion',
  },
  {
    id: 'organizacion',
    nombre: 'Organización y Herramientas',
    nombreCorto: 'Organización',
    descripcion: 'Notas y tareas rápidas, documentos PDF, guía de trámites, cédula, códigos de área, universidades y Pulso VE.',
    vistaPrincipal: 'modulo',
    queryPrincipal: 'id=organizacion',
  },
  {
    id: 'viajes',
    nombre: 'Viajes y Transporte',
    nombreCorto: 'Viajes',
    descripcion: 'Asistente del conductor, transporte y rutas, hoteles y destinos turísticos y rutas culturales.',
    vistaPrincipal: 'modulo',
    queryPrincipal: 'id=viajes',
  },
];

export const HERRAMIENTAS_AMANO: HerramientaAMano[] = [
  // 1. TODAS LAS CALCULADORAS UNIFICADAS EN UN SOLO MÓDULO
  {
    id: 'calc-cientifica',
    moduloId: 'calculadora',
    titulo: 'Calculadora Científica',
    tituloCorto: 'Científica',
    subtitulo: 'Cálculo instantáneo en vivo, modo científico e historial',
    vista: 'calculadora',
    query: 'tab=cientifica',
    icono: IconCalcCientifica,
    offline: true,
    destacadaInicio: true,
    keywords: ['calculadora', 'cientifica', 'sumar', 'raiz', 'seno', 'coseno', 'matematicas', 'calculadoras'],
  },
  {
    id: 'calc-unidades',
    moduloId: 'calculadora',
    titulo: 'Conversor Total y Cocina',
    tituloCorto: 'Conversor Total',
    subtitulo: 'Longitud, peso, temperatura, tazas/gramos, horno, área y datos',
    vista: 'calculadora',
    query: 'tab=unidades',
    icono: IconConversor,
    offline: true,
    destacadaInicio: true,
    keywords: ['conversor', 'unidades', 'medidas', 'cocina', 'tazas', 'gramos', 'horno', 'celsius', 'fahrenheit', 'km', 'libras', 'gb'],
  },
  {
    id: 'calc-porcentajes',
    moduloId: 'calculadora',
    titulo: 'Porcentajes y Propinas',
    tituloCorto: 'Porcentajes',
    subtitulo: 'Descuentos, variaciones y dividir cuenta con propina',
    vista: 'calculadora',
    query: 'tab=porcentajes',
    icono: IconPorcentajes,
    offline: true,
    keywords: ['porcentaje', 'descuento', 'propina', 'dividir cuenta', 'ahorro'],
  },
  {
    id: 'calc-vuelto',
    moduloId: 'calculadora',
    titulo: 'Vuelto Mixto y Cobros',
    tituloCorto: 'Vuelto Mixto',
    subtitulo: 'Pagos combinados VES/USD/EUR/USDT con IGTF 3%',
    vista: 'calculadora',
    query: 'tab=vuelto',
    icono: IconVuelto,
    offline: true,
    destacadaInicio: true,
    keywords: ['vuelto', 'vuelto mixto', 'cobro', 'caja', 'igtf', 'efectivo', 'cambio'],
  },
  {
    id: 'calc-impuestos',
    moduloId: 'calculadora',
    titulo: 'Impuestos (IVA e ISLR)',
    tituloCorto: 'IVA e ISLR',
    subtitulo: 'Alícuotas IVA 16%/8%/31% y Tarifa N° 1 ISLR SENIAT',
    vista: 'calculadora',
    query: 'tab=iva',
    icono: IconIva,
    offline: true,
    keywords: ['iva', 'islr', 'impuesto', 'impuestos', 'seniat', 'alicuota', 'desgravamen', 'tarifa 1'],
  },
  {
    id: 'calc-laboral-promedio',
    moduloId: 'calculadora',
    titulo: 'Nómina LOTTT y Promedio',
    tituloCorto: 'Nómina y Notas',
    subtitulo: 'Prestaciones/vacaciones LOTTT e índice académico ponderado',
    vista: 'calculadora',
    query: 'tab=promedio',
    icono: IconNomina,
    offline: true,
    keywords: ['rrhh', 'nomina', 'prestaciones', 'vacaciones', 'utilidades', 'liquidacion', 'lottt', 'promedio', 'notas', 'indice academico', 'gpa'],
  },

  // 2. FINANZAS Y ECONOMÍA (DIVISAS, PAGOS Y PRECIOS — SIN DUPLICAR CALCULADORAS)
  {
    id: 'fin-bcv',
    moduloId: 'finanzas',
    titulo: 'Tasas Oficiales BCV',
    tituloCorto: 'Tasas BCV',
    subtitulo: 'USD, EUR y divisas oficiales del Banco Central en vivo',
    vista: 'economia',
    query: 'tab=bcv',
    icono: IconTasasBcv,
    offline: true,
    destacadaInicio: true,
    keywords: ['bcv', 'dolar', 'euro', 'tasa', 'divisas', 'cambio', 'bolivares'],
  },
  {
    id: 'fin-pagomovil',
    moduloId: 'finanzas',
    titulo: 'Billetera Pago Móvil y QR',
    tituloCorto: 'Pago Móvil',
    subtitulo: 'Cuentas guardadas, QR, WhatsApp y bancos SUDEBAN',
    vista: 'pagomovil',
    icono: IconPagoMovil,
    offline: true,
    destacadaInicio: true,
    keywords: ['pago movil', 'pagomovil', 'qr', 'banco', 'bancos', 'sudeban', 'banesco', 'bdv', 'mercantil'],
  },
  {
    id: 'fin-p2p',
    moduloId: 'finanzas',
    titulo: 'P2P Decisor y Remesas',
    tituloCorto: 'P2P y Remesas',
    subtitulo: 'USDT/VES en vivo, brecha BCV y comparador de envíos',
    vista: 'economia',
    query: 'tab=p2p',
    icono: IconP2p,
    offline: false,
    keywords: ['p2p', 'usdt', 'binance', 'remesas', 'brecha', 'spread', 'zelle'],
  },
  {
    id: 'fin-escaner',
    moduloId: 'finanzas',
    titulo: 'Escáner y Comparador',
    tituloCorto: 'Escáner',
    subtitulo: 'Códigos de barras y precios comunitarios de productos',
    vista: 'economia',
    query: 'tab=comparador&seccion=escaner',
    icono: IconComparadorPrecios,
    offline: false,
    keywords: ['escaner', 'codigo de barras', 'comparador', 'precios', 'ean', 'supermercado'],
  },
  {
    id: 'fin-calendario',
    moduloId: 'finanzas',
    titulo: 'Calendario SUDEBAN / SENIAT',
    tituloCorto: 'Feriados Bancos',
    subtitulo: 'Lunes bancarios, feriados regionales y vencimientos',
    vista: 'calendario',
    icono: IconCalendarioTributario,
    offline: true,
    keywords: ['calendario', 'sudeban', 'feriado', 'lunes bancario', 'bancos', 'seniat'],
  },

  // 3. DEPORTES A MANO (CONSOLIDADO EN 2 ESPACIOS INTERACTIVOS)
  {
    id: 'dep-marcadores',
    moduloId: 'deportes',
    titulo: 'Marcadores en Vivo (LVBP, NBA, Fútbol)',
    tituloCorto: 'Marcadores',
    subtitulo: 'Béisbol Venezolano LVBP primero y ligas activas en tiempo real',
    vista: 'deportes',
    query: 'tab=marcadores',
    icono: IconCompeticiones,
    offline: false,
    destacadaInicio: true,
    keywords: ['lvbp', 'beisbol venezolano', 'leones', 'magallanes', 'tiburones', 'cardenales', 'aguilas', 'caribes', 'tigres', 'bravos', 'deportes', 'marcadores', 'resultados', 'futbol', 'nba', 'mlb', 'beisbol', 'laliga', 'premier', 'champions', 'partidos'],
  },
  {
    id: 'dep-entrenamiento',
    moduloId: 'deportes',
    titulo: 'Entrenamiento (Crono, HIIT y Ritmo)',
    tituloCorto: 'Crono y HIIT',
    subtitulo: 'Cronómetro con vueltas, Tabata sonoro y ritmo running',
    vista: 'deportes',
    query: 'tab=cronometro',
    icono: IconCronometro,
    offline: true,
    keywords: ['cronometro', 'vueltas', 'hiit', 'tabata', 'temporizador', 'intervalos', 'ritmo', 'running', 'pace', 'gym'],
  },

  // 4. COMIDA A MANO (CONSOLIDADO EN 3 ESPACIOS SIN DUPLICAR CONVERSOR)
  {
    id: 'com-recetas',
    moduloId: 'comida',
    titulo: 'Recetas por Ingredientes',
    tituloCorto: 'Recetas',
    subtitulo: 'Filtra con lo que tienes, escala porciones y cocina paso a paso',
    vista: 'comida',
    query: 'tab=recetas',
    icono: IconRecetas,
    offline: true,
    destacadaInicio: true,
    keywords: ['comida', 'recetas', 'recetario', 'cocina', 'ingredientes', 'almuerzo', 'cena', 'desayuno', 'arepa', 'pasta'],
  },
  {
    id: 'com-nutricion',
    moduloId: 'comida',
    titulo: 'Escáner de Productos y Nutrición',
    tituloCorto: 'Escáner Nutricional',
    subtitulo: 'Escanea códigos de barras para ver ingredientes, calorías y Nutri-Score',
    vista: 'comida',
    query: 'tab=nutricion',
    icono: IconComidaEscaner,
    offline: false,
    destacadaInicio: true,
    keywords: ['escaner', 'escanear', 'producto', 'ingredientes', 'codigo de barras', 'camara', 'open food facts', 'nutricion', 'calorias', 'nutriscore', 'etiqueta', 'macros', 'proteinas', 'alergenos'],
  },
  {
    id: 'com-lista',
    moduloId: 'comida',
    titulo: 'Lista de Compras',
    tituloCorto: 'Compras',
    subtitulo: 'Checklist interactivo con botones rápidos y copia WhatsApp',
    vista: 'comida',
    query: 'tab=lista',
    icono: IconListaCompras,
    offline: true,
    keywords: ['lista de compras', 'mercado', 'supermercado', 'compras', 'despensa'],
  },

  // 5. UBICACIÓN Y COORDENADAS (CONSOLIDADO)
  {
    id: 'ubi-gps',
    moduloId: 'ubicacion',
    titulo: 'GPS, Coordenadas y Distancias',
    tituloCorto: 'GPS y Distancias',
    subtitulo: 'Lat/Lng decimal, DMS, rumbo y distancia entre 2 puntos',
    vista: 'ubicacion',
    query: 'tab=gps',
    icono: IconGps,
    offline: true,
    destacadaInicio: true,
    keywords: ['gps', 'coordenadas', 'ubicacion', 'latitud', 'longitud', 'dms', 'distancia', 'rumbo', 'haversine'],
  },
  {
    id: 'ubi-territorio',
    moduloId: 'ubicacion',
    titulo: 'Mapa VE y Códigos Postales',
    tituloCorto: 'Mapa y Postales',
    subtitulo: '25 entidades, 336 capitales municipales y guía IPOSTEL',
    vista: 'territorio',
    icono: IconMapa,
    offline: true,
    keywords: ['mapa', 'territorio', 'estados', 'municipios', 'parroquias', 'codigo postal', 'ipostel', 'postal'],
  },
  {
    id: 'ubi-directorio',
    moduloId: 'ubicacion',
    titulo: 'Directorio de Servicios',
    tituloCorto: 'Directorio',
    subtitulo: 'Hospitales, farmacias, colegios y organismos públicos',
    vista: 'directorio',
    icono: IconDirectorio,
    offline: false,
    keywords: ['directorio', 'hospitales', 'farmacias', 'escuelas', 'servicios', 'organismos'],
  },
  {
    id: 'ubi-emergencias',
    moduloId: 'ubicacion',
    titulo: 'Emergencias 911',
    tituloCorto: 'Emergencias',
    subtitulo: 'Líneas 24h con marcación directa y auxilio cercano',
    vista: 'emergencias',
    icono: IconEmergencias,
    offline: true,
    keywords: ['emergencias', '911', 'bomberos', 'ambulancia', 'policia', 'auxilio', 'urgencia'],
  },
  {
    id: 'ubi-live',
    moduloId: 'ubicacion',
    titulo: 'Clima, Sismos y Radio VE',
    tituloCorto: 'Clima y Sismos',
    subtitulo: 'Pronóstico actual, actividad sísmica USGS y emisoras',
    vista: 'live',
    icono: IconClimaSismos,
    offline: false,
    keywords: ['clima', 'lluvia', 'temperatura', 'sismos', 'terremoto', 'usgs', 'radio', 'feriados'],
  },

  // 6. ORGANIZACIÓN Y HERRAMIENTAS PERSONALES
  {
    id: 'org-notas',
    moduloId: 'organizacion',
    titulo: 'Notas y Tareas Rápidas',
    tituloCorto: 'Notas y Tareas',
    subtitulo: 'Bloc personal y checklist con guardado automático local',
    vista: 'notas',
    icono: IconTareas,
    offline: true,
    destacadaInicio: true,
    keywords: ['notas', 'tareas', 'todo', 'checklist', 'apuntes', 'recordatorio', 'organizacion'],
  },
  {
    id: 'org-documentos',
    moduloId: 'organizacion',
    titulo: 'Generador de Documentos PDF',
    tituloCorto: 'Docs PDF',
    subtitulo: 'Recibos, constancias, cartas y CV listos para imprimir',
    vista: 'documentos',
    icono: IconDocumentos,
    offline: true,
    keywords: ['documentos', 'pdf', 'recibo', 'alquiler', 'constancia', 'carta', 'renuncia', 'curriculum', 'cv'],
  },
  {
    id: 'org-tramites',
    moduloId: 'organizacion',
    titulo: 'Guía de Trámites VE',
    tituloCorto: 'Trámites',
    subtitulo: 'Requisitos y checklist para SAIME, INTT, SAREN y Apostilla',
    vista: 'tramites',
    icono: IconTramites,
    offline: true,
    keywords: ['tramites', 'saime', 'pasaporte', 'intt', 'licencia', 'apostilla', 'saren', 'ivss'],
  },
  {
    id: 'org-cedula',
    moduloId: 'organizacion',
    titulo: 'Consulta de Cédula',
    tituloCorto: 'Cédula',
    subtitulo: 'Verificación de identidad y ficha territorial',
    vista: 'personas',
    query: 'tab=cedula',
    icono: IconCedula,
    offline: false,
    keywords: ['cedula', 'identidad', 'cedulave', 'persona', 'cne'],
  },
  {
    id: 'org-comunicaciones',
    moduloId: 'organizacion',
    titulo: 'Códigos de Área y Envíos',
    tituloCorto: 'Códigos / Envíos',
    subtitulo: 'Prefijos 02XX, operadoras y couriers MRW/ZOOM/Tealca',
    vista: 'comunicaciones',
    icono: IconComunicaciones,
    offline: true,
    keywords: ['codigos de area', '0212', 'prefijos', 'encomiendas', 'mrw', 'zoom', 'tealca', 'cantv', 'digitel', 'movistar'],
  },
  {
    id: 'org-educacion',
    moduloId: 'organizacion',
    titulo: 'Universidades VE',
    tituloCorto: 'Universidades',
    subtitulo: 'Directorio universitario público/privado y guía OPSU',
    vista: 'educacion',
    icono: IconUniversidades,
    offline: true,
    keywords: ['universidades', 'ucv', 'usb', 'ula', 'luz', 'ucab', 'opsu', 'educacion'],
  },
  {
    id: 'org-pulso',
    moduloId: 'organizacion',
    titulo: 'Pulso VE · Fallas',
    tituloCorto: 'Pulso VE',
    subtitulo: 'Estado en vivo de internet, banca y servicios',
    vista: 'pulso',
    icono: IconPulso,
    offline: false,
    keywords: ['pulso', 'fallas', 'cantv', 'corpoelec', 'internet', 'banca', 'caido'],
  },

  // 7. VIAJES Y TRANSPORTE
  {
    id: 'via-conductor',
    moduloId: 'viajes',
    titulo: 'Asistente del Conductor',
    tituloCorto: 'Conductor',
    subtitulo: 'Gasolina, peajes, vencimiento de papeles e INTT',
    vista: 'conductor',
    icono: IconVehiculos,
    offline: true,
    destacadaInicio: true,
    keywords: ['conductor', 'gasolina', 'peajes', 'viaje', 'carro', 'licencia', 'rcv', 'multas', 'intt'],
  },
  {
    id: 'via-transporte',
    moduloId: 'viajes',
    titulo: 'Transporte y Rutas',
    tituloCorto: 'Transporte',
    subtitulo: 'Carreteras, aeropuertos IATA, puertos y distancias',
    vista: 'transporte',
    icono: IconTransporte,
    offline: true,
    keywords: ['transporte', 'aeropuertos', 'puertos', 'terminales', 'carreteras', 'rutas', 'distancias', 'metro'],
  },
  {
    id: 'via-hoteles',
    moduloId: 'viajes',
    titulo: 'Hoteles y Destinos VE',
    tituloCorto: 'Hoteles',
    subtitulo: 'Alojamientos, playas, montañas y parques nacionales',
    vista: 'hoteles',
    icono: IconHoteles,
    offline: false,
    keywords: ['hoteles', 'posadas', 'turismo', 'playas', 'destinos', 'margarita', 'canaima', 'morrocoy'],
  },
  {
    id: 'via-patrimonio',
    moduloId: 'viajes',
    titulo: 'Rutas Culturales y Patrimonio',
    tituloCorto: 'Patrimonio',
    subtitulo: '30 rutas patrimoniales, hitos históricos y guías RNT',
    vista: 'patrimonio',
    icono: IconPatrimonio,
    offline: false,
    keywords: ['patrimonio', 'rutas culturales', 'monumentos', 'casco historico', 'turismo', 'hitos'],
  },
];

export function obtenerModuloMeta(id: ModuloAManoId): ModuloAManoMeta {
  return MODULOS_AMANO.find((m) => m.id === id) || MODULOS_AMANO[0];
}

export function obtenerHerramientasPorModulo(moduloId: ModuloAManoId): HerramientaAMano[] {
  return HERRAMIENTAS_AMANO.filter((h) => h.moduloId === moduloId);
}

export function obtenerHerramientaPorId(id: string): HerramientaAMano | undefined {
  return HERRAMIENTAS_AMANO.find((h) => h.id === id);
}

export function buscarHerramientas(query: string): HerramientaAMano[] {
  const q = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!q) return [];
  return HERRAMIENTAS_AMANO.filter((h) => {
    const titulo = h.titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const subtitulo = h.subtitulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return (
      titulo.includes(q) ||
      subtitulo.includes(q) ||
      h.keywords.some((k) => k.includes(q))
    );
  });
}

export function encontrarHerramientaPorRuta(
  vista: VistaActiva,
  query?: string
): HerramientaAMano | undefined {
  if (query) {
    const exacta = HERRAMIENTAS_AMANO.find((h) => h.vista === vista && h.query === query);
    if (exacta) return exacta;
  }
  return HERRAMIENTAS_AMANO.find((h) => h.vista === vista);
}
