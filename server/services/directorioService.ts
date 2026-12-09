/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 12: Servicio Centralizado del Directorio Nacional de Servicios.
 * Proporciona búsqueda indexada, interpretación inteligente de consultas, búsqueda por cercanía
 * real (Haversine), estadísticas territoriales sobre las 25 entidades + Guayana Esequiba,
 * agrupación cartográfica para VenezuelaMap, registro de reportes de incidencia e importación por lotes.
 */

import fs from 'fs';
import path from 'path';
import { ESTADOS_VENEZUELA, GUAYANA_ESEQUIBA } from '../../src/data/venezuelaData';
import {
  CATEGORIAS_DIRECTORIO,
  CategoriaDirectorioId,
  DirectorioDbFile,
  EstablecimientoAPI,
  EstablecimientoRegistro,
  EstadoOperativo,
  FUENTES_DIRECTORIO,
  MAPA_CATEGORIAS,
  MAPA_FUENTES,
  MAPA_SUBCATEGORIAS,
  TipoGestion,
} from './directorioTipos';
import {
  ImportadorDirectorio,
  RegistroEntradaCrudo,
  calcularDistanciaKm,
  limpiarCadena,
  normalizarTexto,
  parsearCsvEstablecimientos,
  parsearGeoJsonEstablecimientos,
} from './directorioImporter';

const DB_PATH = path.resolve(process.cwd(), 'server/data/directorio_nacional_db.json');
const REPORTES_PATH = path.resolve(process.cwd(), 'server/cache/directorio_reportes.json');

interface IndiceTerritorialNombre {
  estadoNombre: Map<string, string>;
  municipioNombre: Map<string, string>;
  parroquiaNombre: Map<string, string>;
  estadosLookup: Array<{ id: string; nombre: string; norm: string; capitalNorm: string }>;
  municipiosLookup: Array<{
    id: string;
    estado_id: string;
    nombre: string;
    norm: string;
    capitalNorm: string;
  }>;
}

const indiceTerritorio: IndiceTerritorialNombre = (() => {
  const estadoNombre = new Map<string, string>();
  const municipioNombre = new Map<string, string>();
  const parroquiaNombre = new Map<string, string>();
  const estadosLookup: IndiceTerritorialNombre['estadosLookup'] = [];
  const municipiosLookup: IndiceTerritorialNombre['municipiosLookup'] = [];

  for (const est of ESTADOS_VENEZUELA) {
    estadoNombre.set(est.id, est.nombre);
    estadosLookup.push({
      id: est.id,
      nombre: est.nombre,
      norm: normalizarTexto(est.nombre),
      capitalNorm: normalizarTexto(est.capital),
    });

    for (const mun of est.municipios) {
      municipioNombre.set(mun.id, mun.nombre);
      municipiosLookup.push({
        id: mun.id,
        estado_id: est.id,
        nombre: mun.nombre,
        norm: normalizarTexto(mun.nombre),
        capitalNorm: normalizarTexto(mun.capital),
      });

      for (const pq of mun.parroquias) {
        parroquiaNombre.set(pq.id, pq.nombre);
      }
    }
  }

  // Ordenar por longitud descendente para priorizar coincidencias más específicas (ej. "el hatillo", "ciudad bolivar")
  estadosLookup.sort((a, b) => b.norm.length - a.norm.length);
  municipiosLookup.sort((a, b) => Math.max(b.norm.length, b.capitalNorm.length) - Math.max(a.norm.length, a.capitalNorm.length));

  return {
    estadoNombre,
    municipioNombre,
    parroquiaNombre,
    estadosLookup,
    municipiosLookup,
  };
})();

// Alias frecuentes de ciudades venezolanas vinculadas a su estado y municipio canónico
const ALIAS_CIUDADES_VE: Array<{
  patron: string;
  estado_id: string;
  municipio_id?: string;
  ciudad: string;
}> = [
  { patron: 'caracas', estado_id: 'distrito-capital', ciudad: 'Caracas' },
  { patron: 'barquisimeto', estado_id: 'lara', municipio_id: 'la-iribarren', ciudad: 'Barquisimeto' },
  { patron: 'maracaibo', estado_id: 'zulia', municipio_id: 'zu-maracaibo', ciudad: 'Maracaibo' },
  { patron: 'valencia', estado_id: 'carabobo', ciudad: 'Valencia' },
  { patron: 'maracay', estado_id: 'aragua', ciudad: 'Maracay' },
  { patron: 'puerto ordaz', estado_id: 'bolivar', ciudad: 'Puerto Ordaz' },
  { patron: 'ciudad guayana', estado_id: 'bolivar', ciudad: 'Ciudad Guayana' },
  { patron: 'san felix', estado_id: 'bolivar', ciudad: 'San Félix' },
  { patron: 'ciudad bolivar', estado_id: 'bolivar', ciudad: 'Ciudad Bolívar' },
  { patron: 'puerto la cruz', estado_id: 'anzoategui', ciudad: 'Puerto La Cruz' },
  { patron: 'barcelona', estado_id: 'anzoategui', ciudad: 'Barcelona' },
  { patron: 'lecheria', estado_id: 'anzoategui', ciudad: 'Lechería' },
  { patron: 'maturin', estado_id: 'monagas', ciudad: 'Maturín' },
  { patron: 'cumana', estado_id: 'sucre', ciudad: 'Cumaná' },
  { patron: 'san cristobal', estado_id: 'tachira', ciudad: 'San Cristóbal' },
  { patron: 'porlamar', estado_id: 'nueva-esparta', ciudad: 'Porlamar' },
  { patron: 'punto fijo', estado_id: 'falcon', ciudad: 'Punto Fijo' },
  { patron: 'coro', estado_id: 'falcon', ciudad: 'Coro' },
  { patron: 'guanare', estado_id: 'portuguesa', ciudad: 'Guanare' },
  { patron: 'acarigua', estado_id: 'portuguesa', ciudad: 'Acarigua' },
  { patron: 'araure', estado_id: 'portuguesa', ciudad: 'Araure' },
  { patron: 'valera', estado_id: 'trujillo', ciudad: 'Valera' },
  { patron: 'los teques', estado_id: 'miranda', ciudad: 'Los Teques' },
  { patron: 'guarenas', estado_id: 'miranda', ciudad: 'Guarenas' },
  { patron: 'guatire', estado_id: 'miranda', ciudad: 'Guatire' },
  { patron: 'petare', estado_id: 'miranda', ciudad: 'Petare' },
  { patron: 'el hatillo', estado_id: 'miranda', ciudad: 'El Hatillo' },
  { patron: 'chacao', estado_id: 'miranda', ciudad: 'Chacao' },
  { patron: 'baruta', estado_id: 'miranda', ciudad: 'Baruta' },
  { patron: 'la guaira', estado_id: 'vargas', ciudad: 'La Guaira' },
  { patron: 'maiquetia', estado_id: 'vargas', ciudad: 'Maiquetía' },
  { patron: 'catia la mar', estado_id: 'vargas', ciudad: 'Catia La Mar' },
  { patron: 'cabimas', estado_id: 'zulia', ciudad: 'Cabimas' },
  { patron: 'ciudad ojeda', estado_id: 'zulia', ciudad: 'Ciudad Ojeda' },
  { patron: 'el tigre', estado_id: 'anzoategui', ciudad: 'El Tigre' },
  { patron: 'puerto cabello', estado_id: 'carabobo', ciudad: 'Puerto Cabello' },
  { patron: 'san juan de los morros', estado_id: 'guarico', ciudad: 'San Juan de los Morros' },
  { patron: 'calabozo', estado_id: 'guarico', ciudad: 'Calabozo' },
  { patron: 'valle de la pascua', estado_id: 'guarico', ciudad: 'Valle de la Pascua' },
  { patron: 'san fernando de apure', estado_id: 'apure', ciudad: 'San Fernando de Apure' },
  { patron: 'san felipe', estado_id: 'yaracuy', ciudad: 'San Felipe' },
  { patron: 'san carlos', estado_id: 'cojedes', ciudad: 'San Carlos' },
  { patron: 'tucupita', estado_id: 'delta-amacuro', ciudad: 'Tucupita' },
  { patron: 'puerto ayacucho', estado_id: 'amazonas', ciudad: 'Puerto Ayacucho' },
];

// Patrones de reconocimiento semántico de categorías y subcategorías
const PATRONES_SERVICIO: Array<{
  regex: RegExp;
  categoria_id: CategoriaDirectorioId;
  subcategoria_id?: string;
}> = [
  // Salud
  { regex: /\b(hospitales?\s+especializados?|maternidad|pediatrico|oncologico|cardiologico)\b/, categoria_id: 'salud', subcategoria_id: 'hospital_especializado' },
  { regex: /\b(hospitales?|hospital)\b/, categoria_id: 'salud', subcategoria_id: 'hospital' },
  { regex: /\b(ambulatorios?|cpt|consultorios?\s+populares?|medicaturas?|dispensarios?)\b/, categoria_id: 'salud', subcategoria_id: 'ambulatorio' },
  { regex: /\b(cdis?|centros?\s+de\s+diagnostico)\b/, categoria_id: 'salud', subcategoria_id: 'centro_diagnostico' },
  { regex: /\b(clinicas?|policlinicas?|centros?\s+medicos?)\b/, categoria_id: 'salud', subcategoria_id: 'clinica' },
  { regex: /\b(consultorios?)\b/, categoria_id: 'salud', subcategoria_id: 'consultorio' },
  { regex: /\b(odontolog\w*|dentistas?|centros?\s+odontologicos?)\b/, categoria_id: 'salud', subcategoria_id: 'centro_odontologico' },
  { regex: /\b(laboratorios?|bioanalisis)\b/, categoria_id: 'salud', subcategoria_id: 'laboratorio' },
  { regex: /\b(rehabilitacion|sri|fisioterapia)\b/, categoria_id: 'salud', subcategoria_id: 'rehabilitacion' },
  { regex: /\b(farmacias?|farmatodo|locatel|farmahorro|droguerias?|boticas?)\b/, categoria_id: 'salud', subcategoria_id: 'farmacia' },
  { regex: /\b(bancos?\s+de\s+sangre)\b/, categoria_id: 'salud', subcategoria_id: 'banco_sangre' },
  { regex: /\b(vacunacion|centros?\s+de\s+vacunacion)\b/, categoria_id: 'salud', subcategoria_id: 'centro_vacunacion' },
  { regex: /\b(salud)\b/, categoria_id: 'salud' },

  // Educación
  { regex: /\b(universidades?|universidad)\b/, categoria_id: 'educacion', subcategoria_id: 'universidad' },
  { regex: /\b(institutos?\s+universitarios?)\b/, categoria_id: 'educacion', subcategoria_id: 'instituto_universitario' },
  { regex: /\b(institutos?\s+tecnologicos?|politecnicos?|iut)\b/, categoria_id: 'educacion', subcategoria_id: 'instituto_tecnologico' },
  { regex: /\b(escuelas?\s+tecnicas?)\b/, categoria_id: 'educacion', subcategoria_id: 'escuela_tecnica' },
  { regex: /\b(escuelas?|colegios?)\b/, categoria_id: 'educacion', subcategoria_id: 'escuela' },
  { regex: /\b(liceos?|bachillerato)\b/, categoria_id: 'educacion', subcategoria_id: 'liceo' },
  { regex: /\b(preescolares?|educacion\s+inicial|maternales?|simoncitos?|jardines?\s+de\s+infancia)\b/, categoria_id: 'educacion', subcategoria_id: 'educacion_inicial' },
  { regex: /\b(formacion\s+profesional|inces|academias?)\b/, categoria_id: 'educacion', subcategoria_id: 'formacion_profesional' },
  { regex: /\b(bibliotecas?)\b/, categoria_id: 'educacion', subcategoria_id: 'biblioteca' },
  { regex: /\b(educacion)\b/, categoria_id: 'educacion' },

  // Seguridad y emergencias
  { regex: /\b(bomberos?)\b/, categoria_id: 'seguridad', subcategoria_id: 'bomberos' },
  { regex: /\b(proteccion\s+civil)\b/, categoria_id: 'seguridad', subcategoria_id: 'proteccion_civil' },
  { regex: /\b(defensa\s+civil)\b/, categoria_id: 'seguridad', subcategoria_id: 'defensa_civil' },
  { regex: /\b(policias?|estaciones?\s+policiales?|comisarias?|cicpc|pnb)\b/, categoria_id: 'seguridad', subcategoria_id: 'policia' },
  { regex: /\b(emergencias?|ven\s*911|911)\b/, categoria_id: 'seguridad', subcategoria_id: 'emergencias' },
  { regex: /\b(gestion\s+de\s+riesgos?|funvisis|inameh)\b/, categoria_id: 'seguridad', subcategoria_id: 'gestion_riesgos' },
  { regex: /\b(seguridad)\b/, categoria_id: 'seguridad' },

  // Organismos públicos
  { regex: /\b(alcaldias?)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'alcaldia' },
  { regex: /\b(gobernaciones?|gobernacion)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'gobernacion' },
  { regex: /\b(registros?\s+principal(?:es)?|registros?\s+publicos?|registros?\s+civil(?:es)?|registros?\s+mercantil(?:es)?|saren)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'registro_publico' },
  { regex: /\b(notarias?)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'notaria' },
  { regex: /\b(saime)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'saime' },
  { regex: /\b(seniat)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'seniat' },
  { regex: /\b(ivss|seguro\s+social)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'ivss' },
  { regex: /\b(intt|transito\s+terrestre)\b/, categoria_id: 'organismos_publicos', subcategoria_id: 'intt' },
  { regex: /\b(ministerios?|tribunales?|organismos?\s+publicos?)\b/, categoria_id: 'organismos_publicos' },

  // Servicios públicos
  { regex: /\b(corpoelec|electricidad|energia\s+electrica|oficinas?\s+electricas?)\b/, categoria_id: 'servicios_publicos', subcategoria_id: 'energia_electrica' },
  { regex: /\b(hidrocapital|hidrocentro|hidrolago|hidrocaribe|hidroandes|hidrolara|agua\s+potable|oficinas?\s+de\s+agua)\b/, categoria_id: 'servicios_publicos', subcategoria_id: 'agua_potable' },
  { regex: /\b(pdvsa\s+gas|gas\s+comunal|oficinas?\s+de\s+gas)\b/, categoria_id: 'servicios_publicos', subcategoria_id: 'gas' },
  { regex: /\b(cantv|movilnet|movistar|digitel|telecomunicaciones|conatel)\b/, categoria_id: 'servicios_publicos', subcategoria_id: 'telecomunicaciones' },
  { regex: /\b(atencion\s+al\s+ciudadano|defensoria)\b/, categoria_id: 'servicios_publicos', subcategoria_id: 'atencion_ciudadano' },
  { regex: /\b(servicios?\s+publicos?)\b/, categoria_id: 'servicios_publicos' },

  // Otros servicios de utilidad pública
  { regex: /\b(terminales?|transporte\s+publico|estaciones?\s+de\s+autobus|ferry)\b/, categoria_id: 'otros_utilidad_publica', subcategoria_id: 'transporte_publico' },
  { regex: /\b(correos?|ipostel|oficinas?\s+postales?|mrw|zoom|tealca)\b/, categoria_id: 'otros_utilidad_publica', subcategoria_id: 'correos_postal' },
  { regex: /\b(centros?\s+comunitarios?|casas?\s+comunales?|asistencia\s+social)\b/, categoria_id: 'otros_utilidad_publica', subcategoria_id: 'centro_comunitario' },
];

interface RegistroIndexado {
  raw: EstablecimientoRegistro;
  api: EstablecimientoAPI;
  textoBusqueda: string;
  nombreNorm: string;
  ciudadNorm: string;
  calidadScore: number;
}

class DirectorioCache {
  private cargado = false;
  private meta: DirectorioDbFile['meta'] | null = null;
  private lista: RegistroIndexado[] = [];
  private porId = new Map<string, RegistroIndexado>();

  private enriquecer(raw: EstablecimientoRegistro): EstablecimientoAPI {
    const cat = MAPA_CATEGORIAS.get(raw.categoria_id);
    const sub = MAPA_SUBCATEGORIAS.get(raw.subcategoria_id);
    const fuente = MAPA_FUENTES.get(raw.fuente_id);

    return {
      ...raw,
      categoria_nombre: cat?.nombre || raw.categoria_id,
      subcategoria_nombre: sub?.nombre || raw.subcategoria_id,
      estado_nombre: raw.estado_id ? indiceTerritorio.estadoNombre.get(raw.estado_id) || null : null,
      municipio_nombre: raw.municipio_id
        ? indiceTerritorio.municipioNombre.get(raw.municipio_id) || null
        : null,
      parroquia_nombre: raw.parroquia_id
        ? indiceTerritorio.parroquiaNombre.get(raw.parroquia_id) || null
        : null,
      fuente_nombre: fuente?.nombre || raw.fuente_id,
      fuente_clasificacion: fuente?.clasificacion || 'pendiente_verificacion',
    };
  }

  private calcularCalidad(raw: EstablecimientoRegistro): number {
    let score = 0;
    if (raw.estado_operativo === 'confirmado') score += 30;
    if (raw.latitud !== null && raw.longitud !== null) score += 15;
    if (raw.direccion) score += 10;
    if (raw.telefono) score += 10;
    if (raw.pagina_web) score += 10;
    if (raw.municipio_id) score += 8;
    if (raw.parroquia_id) score += 4;
    if (raw.horario_atencion) score += 5;
    if (raw.descripcion) score += 4;
    return score;
  }

  public asegurarCargado(): void {
    if (this.cargado) return;
    if (!fs.existsSync(DB_PATH)) {
      this.meta = {
        version: '12.0.0',
        generado_en: new Date().toISOString(),
        total_registros: 0,
        total_georreferenciados: 0,
        total_incompletos: 0,
        duplicados_detectados: 0,
        duplicados_fusionados: 0,
        registros_descartados_sin_nombre: 0,
        entidades_con_datos: 0,
      };
      this.lista = [];
      this.porId.clear();
      this.cargado = true;
      return;
    }

    const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) as DirectorioDbFile;
    this.meta = parsed.meta;
    this.lista = [];
    this.porId.clear();

    for (const raw of parsed.establecimientos || []) {
      const api = this.enriquecer(raw);
      const textoBusqueda = normalizarTexto(
        [
          raw.nombre,
          raw.nombre_alternativo,
          api.categoria_nombre,
          api.subcategoria_nombre,
          raw.direccion,
          raw.ciudad_localidad,
          api.estado_nombre,
          api.municipio_nombre,
          api.parroquia_nombre,
          raw.codigo_postal,
        ]
          .filter(Boolean)
          .join(' ')
      );
      const item: RegistroIndexado = {
        raw,
        api,
        textoBusqueda,
        nombreNorm: normalizarTexto(raw.nombre),
        ciudadNorm: normalizarTexto(raw.ciudad_localidad),
        calidadScore: this.calcularCalidad(raw),
      };
      this.lista.push(item);
      this.porId.set(raw.id, item);
    }

    this.cargado = true;
  }

  public recargar(): void {
    this.cargado = false;
    this.asegurarCargado();
  }

  public obtenerTodos(): RegistroIndexado[] {
    this.asegurarCargado();
    return this.lista;
  }

  public obtenerPorId(id: string): EstablecimientoAPI | null {
    this.asegurarCargado();
    return this.porId.get(id)?.api || null;
  }

  public obtenerMeta(): DirectorioDbFile['meta'] {
    this.asegurarCargado();
    return this.meta!;
  }
}

const cache = new DirectorioCache();

export interface FiltrosEstablecimientos {
  estado?: string;
  municipio?: string;
  parroquia?: string;
  ciudad?: string;
  categoria?: string;
  subcategoria?: string;
  gestion?: string;
  estado_operativo?: string;
  con_coordenadas?: boolean;
  con_telefono?: boolean;
  q?: string;
  orden?: 'relevancia' | 'nombre' | 'verificacion';
  page?: number;
  limit?: number;
}

function normalizarEstadoParam(estadoParam?: string): string | null {
  if (!estadoParam) return null;
  const clean = estadoParam.trim().toLowerCase();
  if (clean === 'la-guaira' || clean === 'la guaira') return 'vargas';
  if (indiceTerritorio.estadoNombre.has(clean)) return clean;
  const norm = normalizarTexto(estadoParam);
  const found = indiceTerritorio.estadosLookup.find((e) => e.norm === norm || e.capitalNorm === norm);
  return found ? found.id : clean;
}

export function listarEstablecimientos(filtros: FiltrosEstablecimientos) {
  const todos = cache.obtenerTodos();
  const page = Math.max(1, Number(filtros.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filtros.limit) || 24));

  const estadoId = normalizarEstadoParam(filtros.estado);
  const municipioId = filtros.municipio?.trim().toLowerCase() || null;
  const parroquiaId = filtros.parroquia?.trim().toLowerCase() || null;
  const ciudadNorm = filtros.ciudad ? normalizarTexto(filtros.ciudad) : null;
  const categoriaId = filtros.categoria?.trim().toLowerCase() || null;
  const subcategoriaId = filtros.subcategoria?.trim().toLowerCase() || null;
  const gestion = filtros.gestion?.trim().toLowerCase() || null;
  const estadoOp = filtros.estado_operativo?.trim().toLowerCase() || null;
  const qNorm = filtros.q ? normalizarTexto(filtros.q) : '';
  const qTokens = qNorm ? qNorm.split(' ').filter((t) => t.length >= 2) : [];

  const filtrados: Array<{ item: RegistroIndexado; score: number }> = [];

  for (const item of todos) {
    const r = item.raw;
    if (estadoId) {
      if (estadoId === 'pendiente_revision') {
        if (r.estado_id !== null) continue;
      } else if (r.estado_id !== estadoId) {
        continue;
      }
    }
    if (municipioId && r.municipio_id !== municipioId) continue;
    if (parroquiaId && r.parroquia_id !== parroquiaId) continue;
    if (ciudadNorm) {
      const matchCiudad =
        item.ciudadNorm.includes(ciudadNorm) ||
        item.textoBusqueda.includes(ciudadNorm);
      if (!matchCiudad) continue;
    }
    if (categoriaId && r.categoria_id !== categoriaId) continue;
    if (subcategoriaId && r.subcategoria_id !== subcategoriaId) continue;
    if (gestion && r.tipo_gestion !== gestion) continue;
    if (estadoOp && r.estado_operativo !== estadoOp) continue;
    if (filtros.con_coordenadas && (r.latitud === null || r.longitud === null)) continue;
    if (filtros.con_telefono && !r.telefono) continue;

    let score = item.calidadScore;
    if (qTokens.length > 0) {
      let ok = true;
      for (const tok of qTokens) {
        if (!item.textoBusqueda.includes(tok)) {
          ok = false;
          break;
        }
        if (item.nombreNorm.startsWith(tok)) score += 35;
        else if (item.nombreNorm.includes(tok)) score += 20;
        else score += 5;
      }
      if (!ok) continue;
      if (item.nombreNorm.includes(qNorm)) score += 50;
    }

    filtrados.push({ item, score });
  }

  const orden = filtros.orden || 'relevancia';
  if (orden === 'nombre') {
    filtrados.sort((a, b) => a.item.raw.nombre.localeCompare(b.item.raw.nombre, 'es'));
  } else if (orden === 'verificacion') {
    filtrados.sort((a, b) => {
      const opRank = (op: EstadoOperativo) =>
        op === 'confirmado' ? 3 : op === 'reportado' ? 2 : op === 'no_verificado' ? 1 : 0;
      const diff = opRank(b.item.raw.estado_operativo) - opRank(a.item.raw.estado_operativo);
      if (diff !== 0) return diff;
      return b.item.calidadScore - a.item.calidadScore;
    });
  } else {
    filtrados.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.raw.nombre.localeCompare(b.item.raw.nombre, 'es');
    });
  }

  const total = filtrados.length;
  const totalPaginas = Math.max(1, Math.ceil(total / limit));
  const paginaActual = Math.min(page, totalPaginas);
  const start = (paginaActual - 1) * limit;
  const resultados = filtrados.slice(start, start + limit).map((x) => x.item.api);

  return {
    total,
    page: paginaActual,
    limit,
    total_paginas: totalPaginas,
    resultados,
  };
}

export interface InterpretacionBusqueda {
  categoria_id: CategoriaDirectorioId | null;
  subcategoria_id: string | null;
  estado_id: string | null;
  estado_nombre: string | null;
  municipio_id: string | null;
  municipio_nombre: string | null;
  ciudad_detectada: string | null;
  texto_residual: string;
}

const STOPWORDS_ES = new Set([
  'en',
  'de',
  'del',
  'la',
  'el',
  'los',
  'las',
  'un',
  'una',
  'y',
  'o',
  'para',
  'por',
  'cerca',
  'estado',
  'municipio',
  'parroquia',
  'ciudad',
]);

export function interpretarConsultaInteligente(q: string): InterpretacionBusqueda {
  const norm = normalizarTexto(q);
  let restante = ` ${norm} `;

  let categoria_id: CategoriaDirectorioId | null = null;
  let subcategoria_id: string | null = null;
  let estado_id: string | null = null;
  let municipio_id: string | null = null;
  let ciudad_detectada: string | null = null;

  // 1. Detectar servicio / categoría / subcategoría
  for (const pat of PATRONES_SERVICIO) {
    const match = restante.match(pat.regex);
    if (match) {
      categoria_id = pat.categoria_id;
      subcategoria_id = pat.subcategoria_id || null;
      restante = restante.replace(pat.regex, ' ');
      break;
    }
  }

  // 2. Detectar ciudad venezolana reconocida (antes que estado/municipio para casos como "Barquisimeto" o "El Hatillo")
  for (const alias of ALIAS_CIUDADES_VE) {
    const re = new RegExp(`\\b${alias.patron}\\b`);
    if (re.test(restante)) {
      estado_id = alias.estado_id;
      if (alias.municipio_id) municipio_id = alias.municipio_id;
      ciudad_detectada = alias.ciudad;
      restante = restante.replace(re, ' ');
      break;
    }
  }

  // 3. Detectar municipio si aún no hay municipio
  if (!municipio_id) {
    for (const mun of indiceTerritorio.municipiosLookup) {
      if (mun.norm.length < 4) continue;
      // Evitar falsos positivos con palabras genéricas como "libertador" o "bolivar" salvo si precedidas de "en/municipio" o si coincide el estado
      if (
        (mun.norm === 'bolivar' || mun.norm === 'sucre' || mun.norm === 'miranda' || mun.norm === 'aragua' || mun.norm === 'carabobo' || mun.norm === 'trujillo' || mun.norm === 'barinas' || mun.norm === 'merida') &&
        !estado_id
      ) {
        continue;
      }
      const reMun = new RegExp(`\\b${mun.norm}\\b`);
      if (reMun.test(restante) && (!estado_id || mun.estado_id === estado_id)) {
        municipio_id = mun.id;
        estado_id = mun.estado_id;
        restante = restante.replace(reMun, ' ');
        break;
      }
    }
  }

  // 4. Detectar estado si aún no se detectó
  if (!estado_id) {
    // Alias especiales
    if (/\b(la guaira|vargas)\b/.test(restante)) {
      estado_id = 'vargas';
      restante = restante.replace(/\b(la guaira|vargas)\b/, ' ');
    } else if (/\bdistrito capital\b/.test(restante)) {
      estado_id = 'distrito-capital';
      restante = restante.replace(/\bdistrito capital\b/, ' ');
    } else {
      for (const est of indiceTerritorio.estadosLookup) {
        const reEst = new RegExp(`\\b${est.norm}\\b`);
        if (reEst.test(restante)) {
          estado_id = est.id;
          restante = restante.replace(reEst, ' ');
          break;
        }
      }
    }
  }

  // 5. Limpiar stopwords del texto residual
  const residualTokens = restante
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS_ES.has(t));

  return {
    categoria_id,
    subcategoria_id,
    estado_id,
    estado_nombre: estado_id ? indiceTerritorio.estadoNombre.get(estado_id) || null : null,
    municipio_id,
    municipio_nombre: municipio_id ? indiceTerritorio.municipioNombre.get(municipio_id) || null : null,
    ciudad_detectada,
    texto_residual: residualTokens.join(' '),
  };
}

export function buscarInteligente(q: string, page = 1, limit = 24) {
  const interp = interpretarConsultaInteligente(q);

  // Construir búsqueda estructurada aprovechando la interpretación
  let respuesta = listarEstablecimientos({
    categoria: interp.categoria_id || undefined,
    subcategoria: interp.subcategoria_id || undefined,
    estado: interp.estado_id || undefined,
    municipio: interp.municipio_id || undefined,
    ciudad: !interp.municipio_id && interp.ciudad_detectada && interp.ciudad_detectada !== 'Caracas'
      ? interp.ciudad_detectada
      : undefined,
    q: interp.texto_residual || undefined,
    page,
    limit,
  });

  // Si la combinación estricta (ej. subcategoría + ciudad específica) devolvió 0 resultados,
  // relajar progresivamente manteniendo la honestidad de ubicación (estado) antes de caer a texto libre
  if (respuesta.total === 0 && interp.ciudad_detectada && interp.estado_id) {
    respuesta = listarEstablecimientos({
      categoria: interp.categoria_id || undefined,
      subcategoria: interp.subcategoria_id || undefined,
      estado: interp.estado_id,
      q: interp.texto_residual || undefined,
      page,
      limit,
    });
  }

  if (respuesta.total === 0 && interp.subcategoria_id && interp.categoria_id) {
    respuesta = listarEstablecimientos({
      categoria: interp.categoria_id,
      estado: interp.estado_id || undefined,
      municipio: interp.municipio_id || undefined,
      q: interp.texto_residual || undefined,
      page,
      limit,
    });
  }

  // Caso especial: "Registro principal en Caracas" -> buscar también en nombre aunque subcategoria sea registro_publico
  if (respuesta.total === 0) {
    respuesta = listarEstablecimientos({
      estado: interp.estado_id || undefined,
      q,
      page,
      limit,
    });
  }

  return {
    consulta_original: q,
    interpretacion: interp,
    ...respuesta,
  };
}

export function buscarCercanos(params: {
  lat: number;
  lng: number;
  radio_km?: number;
  categoria?: string;
  subcategoria?: string;
  limit?: number;
}) {
  const todos = cache.obtenerTodos();
  const radioKm = Math.min(250, Math.max(0.5, Number(params.radio_km) || 10));
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 30));
  const cat = params.categoria?.trim().toLowerCase() || null;
  const sub = params.subcategoria?.trim().toLowerCase() || null;

  const fueraDeVenezuela =
    params.lat < 0.5 || params.lat > 12.7 || params.lng < -73.7 || params.lng > -57.7;

  const encontrados: Array<EstablecimientoAPI & { distancia_km: number }> = [];

  for (const item of todos) {
    const r = item.raw;
    if (r.latitud === null || r.longitud === null) continue;
    if (cat && r.categoria_id !== cat) continue;
    if (sub && r.subcategoria_id !== sub) continue;

    // Pre-filtro rápido de caja antes de trigonometría Haversine
    const degDelta = radioKm / 100;
    if (
      Math.abs(r.latitud - params.lat) > degDelta ||
      Math.abs(r.longitud - params.lng) > degDelta * 1.15
    ) {
      continue;
    }

    const dist = calcularDistanciaKm(params.lat, params.lng, r.latitud, r.longitud);
    if (dist <= radioKm) {
      encontrados.push({
        ...item.api,
        distancia_km: Math.round(dist * 100) / 100,
      });
    }
  }

  encontrados.sort((a, b) => a.distancia_km - b.distancia_km);

  return {
    centro: { lat: params.lat, lng: params.lng },
    radio_km: radioKm,
    fuera_de_venezuela: fueraDeVenezuela,
    aviso: fueraDeVenezuela
      ? 'Las coordenadas consultadas se encuentran fuera del territorio venezolano. Puede seleccionar un estado y municipio manualmente.'
      : null,
    total: encontrados.length,
    resultados: encontrados.slice(0, limit),
  };
}

export interface MarcadorMapaDirectorio {
  id: string;
  es_cluster: boolean;
  cantidad: number;
  latitud: number;
  longitud: number;
  categoria_id: CategoriaDirectorioId;
  color_hex: string;
  titulo: string;
  subtitulo: string;
  estado_id: string | null;
  establecimiento_id?: string;
}

export function obtenerMapaClusterizado(filtros: {
  estado?: string;
  municipio?: string;
  categoria?: string;
  subcategoria?: string;
  q?: string;
}) {
  const todos = cache.obtenerTodos();
  const estadoId = normalizarEstadoParam(filtros.estado);
  const municipioId = filtros.municipio?.trim().toLowerCase() || null;
  const cat = filtros.categoria?.trim().toLowerCase() || null;
  const sub = filtros.subcategoria?.trim().toLowerCase() || null;
  const qNorm = filtros.q ? normalizarTexto(filtros.q) : '';
  const qTokens = qNorm ? qNorm.split(' ').filter((t) => t.length >= 2) : [];

  const puntos: RegistroIndexado[] = [];
  for (const item of todos) {
    const r = item.raw;
    if (r.latitud === null || r.longitud === null) continue;
    if (estadoId && r.estado_id !== estadoId) continue;
    if (municipioId && r.municipio_id !== municipioId) continue;
    if (cat && r.categoria_id !== cat) continue;
    if (sub && r.subcategoria_id !== sub) continue;
    if (qTokens.length > 0 && !qTokens.every((t) => item.textoBusqueda.includes(t))) continue;
    puntos.push(item);
  }

  // Si hay pocos puntos (<= 95), devolver marcadores individuales directos
  if (puntos.length <= 95) {
    const marcadores: MarcadorMapaDirectorio[] = puntos.map((p) => ({
      id: p.raw.id,
      es_cluster: false,
      cantidad: 1,
      latitud: p.raw.latitud!,
      longitud: p.raw.longitud!,
      categoria_id: p.raw.categoria_id,
      color_hex: MAPA_CATEGORIAS.get(p.raw.categoria_id)?.color_hex || '#0050B8',
      titulo: p.raw.nombre,
      subtitulo: [p.api.subcategoria_nombre, p.api.municipio_nombre || p.api.estado_nombre]
        .filter(Boolean)
        .join(' · '),
      estado_id: p.raw.estado_id,
      establecimiento_id: p.raw.id,
    }));

    return {
      total_puntos: puntos.length,
      total_marcadores: marcadores.length,
      agrupado: false,
      marcadores,
    };
  }

  // Agrupación espacial por celda geográfica para mantener el SVG fluido en móviles
  const cellSize = municipioId ? 0.04 : estadoId ? 0.14 : 0.45;
  const buckets = new Map<
    string,
    {
      sumLat: number;
      sumLng: number;
      items: RegistroIndexado[];
      catCount: Map<CategoriaDirectorioId, number>;
    }
  >();

  for (const p of puntos) {
    const gx = Math.floor(p.raw.longitud! / cellSize);
    const gy = Math.floor(p.raw.latitud! / cellSize);
    const key = `${gx}:${gy}`;
    let b = buckets.get(key);
    if (!b) {
      b = { sumLat: 0, sumLng: 0, items: [], catCount: new Map() };
      buckets.set(key, b);
    }
    b.sumLat += p.raw.latitud!;
    b.sumLng += p.raw.longitud!;
    b.items.push(p);
    b.catCount.set(p.raw.categoria_id, (b.catCount.get(p.raw.categoria_id) || 0) + 1);
  }

  const marcadores: MarcadorMapaDirectorio[] = [];
  let clusterSeq = 1;
  for (const b of buckets.values()) {
    const count = b.items.length;
    if (count === 1) {
      const p = b.items[0];
      marcadores.push({
        id: p.raw.id,
        es_cluster: false,
        cantidad: 1,
        latitud: p.raw.latitud!,
        longitud: p.raw.longitud!,
        categoria_id: p.raw.categoria_id,
        color_hex: MAPA_CATEGORIAS.get(p.raw.categoria_id)?.color_hex || '#0050B8',
        titulo: p.raw.nombre,
        subtitulo: [p.api.subcategoria_nombre, p.api.municipio_nombre || p.api.estado_nombre]
          .filter(Boolean)
          .join(' · '),
        estado_id: p.raw.estado_id,
        establecimiento_id: p.raw.id,
      });
    } else {
      let domCat: CategoriaDirectorioId = 'salud';
      let maxCnt = -1;
      for (const [cid, cnt] of b.catCount.entries()) {
        if (cnt > maxCnt) {
          maxCnt = cnt;
          domCat = cid;
        }
      }
      const ejemplo = b.items[0];
      marcadores.push({
        id: `cluster-${clusterSeq++}`,
        es_cluster: true,
        cantidad: count,
        latitud: Math.round((b.sumLat / count) * 10000) / 10000,
        longitud: Math.round((b.sumLng / count) * 10000) / 10000,
        categoria_id: domCat,
        color_hex: MAPA_CATEGORIAS.get(domCat)?.color_hex || '#00277A',
        titulo: `${count} establecimientos`,
        subtitulo: ejemplo.api.estado_nombre || 'Venezuela',
        estado_id: ejemplo.raw.estado_id,
      });
    }
  }

  // Priorizar los clústeres de mayor densidad y limitar a 110 marcadores en pantalla
  marcadores.sort((a, b) => b.cantidad - a.cantidad);
  const capped = marcadores.slice(0, 110);

  return {
    total_puntos: puntos.length,
    total_marcadores: capped.length,
    agrupado: true,
    marcadores: capped,
  };
}

export function obtenerCategoriasConConteo() {
  const todos = cache.obtenerTodos();
  const catCount = new Map<string, number>();
  const subCount = new Map<string, number>();

  for (const item of todos) {
    catCount.set(item.raw.categoria_id, (catCount.get(item.raw.categoria_id) || 0) + 1);
    subCount.set(item.raw.subcategoria_id, (subCount.get(item.raw.subcategoria_id) || 0) + 1);
  }

  return CATEGORIAS_DIRECTORIO.map((cat) => ({
    ...cat,
    total: catCount.get(cat.id) || 0,
    subcategorias: cat.subcategorias.map((sub) => ({
      ...sub,
      total: subCount.get(sub.id) || 0,
    })),
  }));
}

export function obtenerEstadisticasDirectorio() {
  const todos = cache.obtenerTodos();
  const meta = cache.obtenerMeta();

  const porCategoria: Record<string, number> = {};
  const porFuente: Record<string, number> = {};
  const porEstadoMap = new Map<
    string,
    {
      total: number;
      georreferenciados: number;
      con_telefono: number;
      con_web: number;
      municipios_cubiertos: Set<string>;
      categorias: Record<string, number>;
    }
  >();

  let totalConTelefono = 0;
  let totalConWeb = 0;
  let totalConDireccion = 0;
  let totalConfirmados = 0;
  let totalPendientesUbicacion = 0;

  for (const item of todos) {
    const r = item.raw;
    porCategoria[r.categoria_id] = (porCategoria[r.categoria_id] || 0) + 1;
    porFuente[r.fuente_id] = (porFuente[r.fuente_id] || 0) + 1;

    if (r.telefono) totalConTelefono++;
    if (r.pagina_web) totalConWeb++;
    if (r.direccion) totalConDireccion++;
    if (r.estado_operativo === 'confirmado') totalConfirmados++;
    if (r.ubicacion_revision) totalPendientesUbicacion++;

    const estKey = r.estado_id || 'pendiente_revision';
    let entry = porEstadoMap.get(estKey);
    if (!entry) {
      entry = {
        total: 0,
        georreferenciados: 0,
        con_telefono: 0,
        con_web: 0,
        municipios_cubiertos: new Set(),
        categorias: {},
      };
      porEstadoMap.set(estKey, entry);
    }
    entry.total++;
    if (r.latitud !== null && r.longitud !== null) entry.georreferenciados++;
    if (r.telefono) entry.con_telefono++;
    if (r.pagina_web) entry.con_web++;
    if (r.municipio_id) entry.municipios_cubiertos.add(r.municipio_id);
    entry.categorias[r.categoria_id] = (entry.categorias[r.categoria_id] || 0) + 1;
  }

  const coberturaEntidades = ESTADOS_VENEZUELA.map((est) => {
    const datos = porEstadoMap.get(est.id);
    return {
      estado_id: est.id,
      estado_nombre: est.nombre,
      capital: est.capital,
      total_municipios_oficiales: est.total_municipios,
      municipios_con_datos: datos ? datos.municipios_cubiertos.size : 0,
      total_registros: datos ? datos.total : 0,
      georreferenciados: datos ? datos.georreferenciados : 0,
      con_telefono: datos ? datos.con_telefono : 0,
      con_web: datos ? datos.con_web : 0,
      por_categoria: datos ? datos.categorias : {},
      estado_cobertura: datos && datos.total > 0 ? 'con_datos' : 'sin_registros_verificados',
    };
  });

  // Incluir mención explícita y honesta de la Guayana Esequiba
  coberturaEntidades.push({
    estado_id: 'guayana-esequiba',
    estado_nombre: GUAYANA_ESEQUIBA.nombre,
    capital: 'Territorio en reclamación (Acuerdo de Ginebra de 1966)',
    total_municipios_oficiales: 0,
    municipios_con_datos: 0,
    total_registros: 0,
    georreferenciados: 0,
    con_telefono: 0,
    con_web: 0,
    por_categoria: {},
    estado_cobertura: 'sin_registros_verificados',
  });

  coberturaEntidades.sort((a, b) => b.total_registros - a.total_registros);

  const sinEstado = porEstadoMap.get('pendiente_revision')?.total || 0;

  return {
    resumen: {
      total_establecimientos: todos.length,
      total_georreferenciados: meta.total_georreferenciados,
      porcentaje_georreferenciados:
        todos.length > 0 ? Math.round((meta.total_georreferenciados / todos.length) * 1000) / 10 : 0,
      total_con_direccion: totalConDireccion,
      total_con_telefono: totalConTelefono,
      total_con_web: totalConWeb,
      total_operativos_confirmados: totalConfirmados,
      total_con_campos_incompletos: meta.total_incompletos,
      total_pendientes_revision_ubicacion: totalPendientesUbicacion,
      registros_sin_estado_asignado: sinEstado,
      duplicados_detectados: meta.duplicados_detectados,
      duplicados_fusionados: meta.duplicados_fusionados,
      registros_descartados_sin_nombre: meta.registros_descartados_sin_nombre,
      entidades_con_datos: coberturaEntidades.filter((e) => e.total_registros > 0).length,
      total_entidades_referencia: coberturaEntidades.length,
      ultima_actualizacion: meta.generado_en,
    },
    por_categoria: CATEGORIAS_DIRECTORIO.map((c) => ({
      categoria_id: c.id,
      nombre: c.nombre,
      color_hex: c.color_hex,
      total: porCategoria[c.id] || 0,
    })),
    por_fuente: FUENTES_DIRECTORIO.map((f) => ({
      fuente_id: f.id,
      nombre: f.nombre,
      clasificacion: f.clasificacion,
      estado_integracion: f.estado_integracion,
      total: porFuente[f.id] || 0,
    })),
    cobertura_entidades: coberturaEntidades,
  };
}

export function obtenerFuentesDirectorio() {
  const todos = cache.obtenerTodos();
  const porFuente = new Map<string, number>();
  for (const item of todos) {
    porFuente.set(item.raw.fuente_id, (porFuente.get(item.raw.fuente_id) || 0) + 1);
  }
  return FUENTES_DIRECTORIO.map((f) => ({
    ...f,
    registros_incorporados: porFuente.get(f.id) || 0,
  }));
}

export function obtenerEstablecimientoPorId(id: string): EstablecimientoAPI | null {
  return cache.obtenerPorId(id);
}

export interface ReporteIncidenciaEntrada {
  establecimiento_id: string;
  tipo_incidencia:
    | 'direccion_incorrecta'
    | 'ubicacion_mapa_incorrecta'
    | 'telefono_invalido'
    | 'establecimiento_cerrado'
    | 'nombre_o_categoria_incorrecta'
    | 'datos_faltantes'
    | 'duplicado';
  detalle: string;
  sugerencia?: string;
}

const TIPOS_INCIDENCIA_VALIDOS = new Set([
  'direccion_incorrecta',
  'ubicacion_mapa_incorrecta',
  'telefono_invalido',
  'establecimiento_cerrado',
  'nombre_o_categoria_incorrecta',
  'datos_faltantes',
  'duplicado',
]);

export function registrarReporteIncidencia(entrada: ReporteIncidenciaEntrada) {
  const est = cache.obtenerPorId(entrada.establecimiento_id);
  if (!est) {
    throw new Error('El establecimiento indicado no existe en el directorio.');
  }
  if (!TIPOS_INCIDENCIA_VALIDOS.has(entrada.tipo_incidencia)) {
    throw new Error('Tipo de incidencia no válido.');
  }
  const detalle = limpiarCadena(entrada.detalle);
  if (!detalle || detalle.length < 8 || detalle.length > 600) {
    throw new Error('El detalle del reporte debe contener entre 8 y 600 caracteres.');
  }
  const sugerencia = limpiarCadena(entrada.sugerencia)?.slice(0, 300) || null;

  fs.mkdirSync(path.dirname(REPORTES_PATH), { recursive: true });
  let existentes: any[] = [];
  if (fs.existsSync(REPORTES_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(REPORTES_PATH, 'utf8'));
      if (Array.isArray(parsed)) existentes = parsed;
    } catch {
      existentes = [];
    }
  }

  const nuevoReporte = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    establecimiento_id: est.id,
    establecimiento_nombre: est.nombre,
    tipo_incidencia: entrada.tipo_incidencia,
    detalle,
    sugerencia,
    estado_revision: 'pendiente_verificacion',
    creado_en: new Date().toISOString(),
  };

  existentes.push(nuevoReporte);
  // Conservar un límite razonable de reportes en archivo local
  const recorte = existentes.slice(-2000);
  const tmpPath = `${REPORTES_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(recorte, null, 2), 'utf8');
  fs.renameSync(tmpPath, REPORTES_PATH);

  return nuevoReporte;
}

export function importarLoteProtegido(params: {
  formato: 'json' | 'geojson' | 'csv';
  datos: unknown;
  fuente_id: string;
}) {
  const fuenteId = limpiarCadena(params.fuente_id) || 'importacion_administrativa';
  const existentes = cache.obtenerTodos().map((i) => i.raw);
  const importador = new ImportadorDirectorio(existentes);

  let entradas: RegistroEntradaCrudo[] = [];
  if (params.formato === 'json') {
    if (!Array.isArray(params.datos)) {
      throw new Error('Para formato json, el campo datos debe ser un arreglo de registros.');
    }
    entradas = (params.datos as any[]).map((r) => ({
      ...r,
      fuente_id: r?.fuente_id || fuenteId,
    }));
  } else if (params.formato === 'csv') {
    if (typeof params.datos !== 'string') {
      throw new Error('Para formato csv, el campo datos debe ser una cadena de texto CSV.');
    }
    entradas = parsearCsvEstablecimientos(params.datos, fuenteId);
  } else if (params.formato === 'geojson') {
    if (!params.datos || typeof params.datos !== 'object') {
      throw new Error('Para formato geojson, el campo datos debe ser un objeto FeatureCollection.');
    }
    entradas = parsearGeoJsonEstablecimientos(params.datos as any, fuenteId, (props) => {
      const cat = (props.categoria_id || 'otros_utilidad_publica') as CategoriaDirectorioId;
      return {
        categoria_id: MAPA_CATEGORIAS.has(cat) ? cat : 'otros_utilidad_publica',
        subcategoria_id: props.subcategoria_id || 'centro_comunitario',
        tipo_gestion: (props.tipo_gestion as TipoGestion) || 'desconocido',
      };
    });
  } else {
    throw new Error('Formato no soportado. Use json, geojson o csv.');
  }

  const resultado = importador.importarLote(entradas);
  const todos = importador.obtenerRegistros();
  const metaActual = cache.obtenerMeta();

  const nuevoDb: DirectorioDbFile = {
    meta: {
      ...metaActual,
      generado_en: new Date().toISOString(),
      total_registros: todos.length,
      total_georreferenciados: todos.filter((e) => e.latitud !== null && e.longitud !== null).length,
      total_incompletos: todos.filter((e) => (e.campos_incompletos?.length || 0) > 0).length,
      duplicados_detectados:
        metaActual.duplicados_detectados +
        resultado.actualizados_por_duplicado +
        resultado.duplicados_omitidos,
      duplicados_fusionados: metaActual.duplicados_fusionados + resultado.actualizados_por_duplicado,
      entidades_con_datos: new Set(todos.map((e) => e.estado_id).filter(Boolean)).size,
    },
    establecimientos: todos,
  };

  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(nuevoDb), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  cache.recargar();

  return {
    resultado_lote: resultado,
    total_directorio_actual: todos.length,
  };
}
