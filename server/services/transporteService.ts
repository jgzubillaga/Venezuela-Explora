/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 13: Servicio Backend del Sistema Nacional de Transporte,
 * Infraestructura y Conectividad.
 * Reutiliza el núcleo territorial (ESTADOS_VENEZUELA), el motor de cercanía del Directorio Nacional
 * (Fase 12) y el enrutador abierto OSRM sobre OpenStreetMap con respaldo Haversine local.
 */

import fs from 'fs';
import path from 'path';
import { ESTADOS_VENEZUELA, GUAYANA_ESEQUIBA } from '../../src/data/venezuelaData';
import { calcularDistanciaKm, normalizarTexto } from './directorioImporter';
import { buscarCercanos as buscarServiciosDirectorioCercanos } from './directorioService';
import {
  CATEGORIAS_TRANSPORTE,
  CapaMapaTransporteId,
  CategoriaTransporteId,
  FUENTES_TRANSPORTE,
  MAPA_CATEGORIAS_TRANSPORTE,
  MAPA_FUENTES_TRANSPORTE,
  MAPA_SUBCATEGORIAS_TRANSPORTE,
  RegistroInfraestructuraTransporte,
  RutaTransporte,
  TransporteDbFile,
  TransporteRegistroAPI,
} from './transporteTipos';

const DB_PATH = path.resolve(process.cwd(), 'server/data/transporte_nacional_db.json');

// Índices territoriales desde el núcleo territorial central
const mapaEstadoNombre = new Map<string, string>();
const mapaMunicipioNombre = new Map<string, string>();
const mapaParroquiaNombre = new Map<string, string>();
const estadosLookup: Array<{ id: string; nombre: string; norm: string; capital: string; capitalNorm: string; lat: number; lng: number }> = [];

for (const est of ESTADOS_VENEZUELA) {
  mapaEstadoNombre.set(est.id, est.nombre);
  estadosLookup.push({
    id: est.id,
    nombre: est.nombre,
    norm: normalizarTexto(est.nombre),
    capital: est.capital,
    capitalNorm: normalizarTexto(est.capital),
    lat: est.latitud,
    lng: est.longitud,
  });
  for (const mun of est.municipios) {
    mapaMunicipioNombre.set(mun.id, mun.nombre);
    for (const pq of mun.parroquias) {
      mapaParroquiaNombre.set(pq.id, pq.nombre);
    }
  }
}
estadosLookup.sort((a, b) => b.norm.length - a.norm.length);

interface RegistroIndexado {
  raw: RegistroInfraestructuraTransporte;
  api: TransporteRegistroAPI;
  textoBusqueda: string;
  nombreNorm: string;
  scoreBase: number;
}

class TransporteCache {
  private cargado = false;
  private db: TransporteDbFile | null = null;
  private lista: RegistroIndexado[] = [];
  private porId = new Map<string, RegistroIndexado>();

  private extraerDetalles(raw: RegistroInfraestructuraTransporte): Record<string, unknown> {
    if (raw.categoria_id === 'aeropuertos') {
      return {
        codigo_iata: raw.codigo_iata,
        codigo_oaci: raw.codigo_oaci,
        elevacion_pies: raw.elevacion_pies,
        servicio_comercial_regular: raw.servicio_comercial_regular,
        pistas: raw.pistas,
      };
    }
    if (raw.categoria_id === 'puertos') {
      return {
        cuenca_sistema: raw.cuenca_sistema,
        codigo_unlocode: raw.codigo_unlocode,
        tipo_navegacion: raw.tipo_navegacion,
        caracteristicas_tecnicas: raw.caracteristicas_tecnicas,
      };
    }
    if (raw.categoria_id === 'infraestructura_vial') {
      return {
        codigo_via: raw.codigo_via,
        tipo_via: raw.tipo_via,
        longitud_km: raw.longitud_km,
        estados_conectados: raw.estados_conectados,
        municipios_atravesados: raw.municipios_atravesados,
        geometria_linea: raw.geometria_linea,
        superficie: raw.superficie,
        restricciones: raw.restricciones,
        estado_conservacion: raw.estado_conservacion,
        transitabilidad_confirmada: raw.transitabilidad_confirmada,
      };
    }
    if (raw.categoria_id === 'transporte_terrestre') {
      return {
        sistema_transporte: raw.sistema_transporte,
        red_linea: raw.red_linea,
        es_interurbano: raw.es_interurbano,
        es_ferroviario: raw.es_ferroviario,
        operadores_registrados: raw.operadores_registrados,
        horarios_verificados: raw.horarios_verificados,
        tarifas_verificadas: raw.tarifas_verificadas,
      };
    }
    return {
      marca_bandera: raw.marca_bandera,
      combustibles_reportados: raw.combustibles_reportados,
      disponibilidad_tiempo_real_confirmada: raw.disponibilidad_tiempo_real_confirmada,
    };
  }

  private enriquecer(raw: RegistroInfraestructuraTransporte): TransporteRegistroAPI {
    const cat = MAPA_CATEGORIAS_TRANSPORTE.get(raw.categoria_id);
    const sub = MAPA_SUBCATEGORIAS_TRANSPORTE.get(raw.subcategoria_id);
    const fuente = MAPA_FUENTES_TRANSPORTE.get(raw.fuente_id);

    return {
      id: raw.id,
      nombre: raw.nombre,
      nombre_alternativo: raw.nombre_alternativo,
      categoria_id: raw.categoria_id,
      categoria_nombre: cat?.nombre || raw.categoria_id,
      subcategoria_id: raw.subcategoria_id,
      subcategoria_nombre: sub?.nombre || raw.subcategoria_id,
      capa_mapa: raw.capa_mapa,
      descripcion: raw.descripcion,
      direccion: raw.direccion,
      estado_id: raw.estado_id,
      estado_nombre: raw.estado_id ? mapaEstadoNombre.get(raw.estado_id) || null : null,
      municipio_id: raw.municipio_id,
      municipio_nombre: raw.municipio_id ? mapaMunicipioNombre.get(raw.municipio_id) || null : null,
      parroquia_id: raw.parroquia_id,
      parroquia_nombre: raw.parroquia_id ? mapaParroquiaNombre.get(raw.parroquia_id) || null : null,
      ciudad_localidad: raw.ciudad_localidad,
      codigo_postal: raw.codigo_postal,
      ubicacion_revision: raw.ubicacion_revision,
      latitud: raw.latitud,
      longitud: raw.longitud,
      operador: raw.operador,
      pagina_web: raw.pagina_web,
      estado_operativo: raw.estado_operativo,
      fuente_id: raw.fuente_id,
      fuente_nombre: fuente?.nombre || raw.fuente_id,
      fuente_clasificacion: fuente?.clasificacion || 'abierta_colaborativa',
      url_procedencia: raw.url_procedencia,
      licencia: raw.licencia,
      fecha_actualizacion: raw.fecha_actualizacion,
      directorio_establecimiento_id: raw.directorio_establecimiento_id,
      detalles: this.extraerDetalles(raw),
    };
  }

  public asegurarCargado(): void {
    if (this.cargado) return;
    if (!fs.existsSync(DB_PATH)) {
      this.db = {
        meta: {
          version: '13.0.0',
          generado_en: new Date().toISOString(),
          total_registros: 0,
          total_georreferenciados: 0,
          total_rutas_corredores: 0,
          total_vinculados_directorio: 0,
          duplicados_detectados: 0,
          registros_descartados_sin_nombre: 0,
          entidades_con_datos: 0,
        },
        registros: [],
        rutas: [],
        conexiones: [],
      };
      this.cargado = true;
      return;
    }

    this.db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) as TransporteDbFile;
    this.lista = [];
    this.porId.clear();

    for (const raw of this.db.registros || []) {
      const api = this.enriquecer(raw);
      const extras: string[] = [];
      if (raw.categoria_id === 'aeropuertos') {
        if (raw.codigo_iata) extras.push(raw.codigo_iata);
        if (raw.codigo_oaci) extras.push(raw.codigo_oaci);
      } else if (raw.categoria_id === 'infraestructura_vial') {
        if (raw.codigo_via) extras.push(raw.codigo_via);
      } else if (raw.categoria_id === 'puertos') {
        extras.push(raw.cuenca_sistema.replace(/_/g, ' '));
      } else if (raw.categoria_id === 'transporte_terrestre') {
        if (raw.sistema_transporte) extras.push(raw.sistema_transporte);
      }

      let scoreBase = 0;
      if (raw.latitud !== null && raw.longitud !== null) scoreBase += 12;
      if (raw.categoria_id === 'aeropuertos' && raw.codigo_iata) scoreBase += 25;
      if (raw.categoria_id === 'aeropuertos' && raw.subcategoria_id === 'aeropuerto_internacional') scoreBase += 30;
      if (raw.categoria_id === 'aeropuertos' && raw.pistas.length > 0) scoreBase += 10;
      if (raw.categoria_id === 'infraestructura_vial' && raw.codigo_via) scoreBase += 20;
      if (raw.directorio_establecimiento_id) scoreBase += 8;
      if (raw.pagina_web) scoreBase += 8;
      if (raw.municipio_id) scoreBase += 5;

      const textoBusqueda = normalizarTexto(
        [
          raw.nombre,
          raw.nombre_alternativo,
          api.categoria_nombre,
          api.subcategoria_nombre,
          raw.ciudad_localidad,
          api.estado_nombre,
          api.municipio_nombre,
          api.parroquia_nombre,
          raw.operador,
          ...extras,
        ]
          .filter(Boolean)
          .join(' ')
      );

      const item: RegistroIndexado = {
        raw,
        api,
        textoBusqueda,
        nombreNorm: normalizarTexto(raw.nombre),
        scoreBase,
      };
      this.lista.push(item);
      this.porId.set(raw.id, item);
    }

    this.cargado = true;
  }

  public obtenerTodos(): RegistroIndexado[] {
    this.asegurarCargado();
    return this.lista;
  }

  public obtenerPorId(id: string): RegistroIndexado | null {
    this.asegurarCargado();
    return this.porId.get(id) || null;
  }

  public obtenerDb(): TransporteDbFile {
    this.asegurarCargado();
    return this.db!;
  }
}

const cache = new TransporteCache();

function normalizarEstadoParam(param?: string): string | null {
  if (!param) return null;
  const clean = param.trim().toLowerCase();
  if (clean === 'la-guaira' || clean === 'la guaira') return 'vargas';
  if (mapaEstadoNombre.has(clean)) return clean;
  const norm = normalizarTexto(param);
  const found = estadosLookup.find((e) => e.norm === norm || e.capitalNorm === norm);
  return found ? found.id : clean;
}

export function obtenerCategoriasTransporteConConteo() {
  const todos = cache.obtenerTodos();
  const catCnt = new Map<string, number>();
  const subCnt = new Map<string, number>();
  for (const item of todos) {
    catCnt.set(item.raw.categoria_id, (catCnt.get(item.raw.categoria_id) || 0) + 1);
    subCnt.set(item.raw.subcategoria_id, (subCnt.get(item.raw.subcategoria_id) || 0) + 1);
  }
  return CATEGORIAS_TRANSPORTE.map((c) => ({
    ...c,
    total: catCnt.get(c.id) || 0,
    subcategorias: c.subcategorias.map((s) => ({
      ...s,
      total: subCnt.get(s.id) || 0,
    })),
  }));
}

export interface FiltrosTransporte {
  categoria?: string;
  subcategoria?: string;
  estado?: string;
  municipio?: string;
  parroquia?: string;
  cuenca?: string;
  con_iata?: boolean;
  con_coordenadas?: boolean;
  q?: string;
  orden?: 'relevancia' | 'nombre';
  page?: number;
  limit?: number;
}

export function listarInfraestructura(filtros: FiltrosTransporte) {
  const todos = cache.obtenerTodos();
  const page = Math.max(1, Number(filtros.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filtros.limit) || 24));

  const cat = filtros.categoria?.trim().toLowerCase() || null;
  const sub = filtros.subcategoria?.trim().toLowerCase() || null;
  const estadoId = normalizarEstadoParam(filtros.estado);
  const munId = filtros.municipio?.trim().toLowerCase() || null;
  const pqId = filtros.parroquia?.trim().toLowerCase() || null;
  const cuenca = filtros.cuenca?.trim().toLowerCase() || null;
  const qNorm = filtros.q ? normalizarTexto(filtros.q) : '';
  const qTokens = qNorm ? qNorm.split(' ').filter((t) => t.length >= 2) : [];

  const matches: Array<{ item: RegistroIndexado; score: number }> = [];

  for (const item of todos) {
    const r = item.raw;
    if (cat && r.categoria_id !== cat) continue;
    if (sub && r.subcategoria_id !== sub) continue;
    if (estadoId) {
      if (estadoId === 'pendiente_revision') {
        if (r.estado_id !== null) continue;
      } else if (
        r.estado_id !== estadoId &&
        !(r.categoria_id === 'infraestructura_vial' && r.estados_conectados.includes(estadoId))
      ) {
        continue;
      }
    }
    if (munId && r.municipio_id !== munId) continue;
    if (pqId && r.parroquia_id !== pqId) continue;
    if (cuenca) {
      if (r.categoria_id !== 'puertos' || r.cuenca_sistema !== cuenca) continue;
    }
    if (filtros.con_iata) {
      if (r.categoria_id !== 'aeropuertos' || !r.codigo_iata) continue;
    }
    if (filtros.con_coordenadas && (r.latitud === null || r.longitud === null)) continue;

    let score = item.scoreBase;
    if (qTokens.length > 0) {
      let ok = true;
      for (const tok of qTokens) {
        if (!item.textoBusqueda.includes(tok)) {
          ok = false;
          break;
        }
        if (item.nombreNorm.startsWith(tok)) score += 35;
        else if (item.nombreNorm.includes(tok)) score += 20;
        else score += 6;
      }
      if (!ok) continue;
      if (item.nombreNorm.includes(qNorm)) score += 45;
    }

    matches.push({ item, score });
  }

  if (filtros.orden === 'nombre') {
    matches.sort((a, b) => a.item.raw.nombre.localeCompare(b.item.raw.nombre, 'es'));
  } else {
    matches.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.raw.nombre.localeCompare(b.item.raw.nombre, 'es');
    });
  }

  const total = matches.length;
  const totalPaginas = Math.max(1, Math.ceil(total / limit));
  const paginaActual = Math.min(page, totalPaginas);
  const start = (paginaActual - 1) * limit;

  return {
    total,
    page: paginaActual,
    limit,
    total_paginas: totalPaginas,
    resultados: matches.slice(start, start + limit).map((m) => m.item.api),
  };
}

export function obtenerInfraestructuraPorId(id: string) {
  const item = cache.obtenerPorId(id);
  if (!item) return null;

  // Integración directa con el Directorio Nacional de Servicios (Fase 12):
  // Mostrar hasta 4 servicios públicos cercanos (salud, seguridad, etc.) si el nodo posee coordenadas
  let serviciosCercanos: Array<{
    id: string;
    nombre: string;
    categoria_nombre: string;
    subcategoria_nombre: string;
    distancia_km?: number;
  }> = [];

  if (item.raw.latitud !== null && item.raw.longitud !== null) {
    try {
      const resCercanos = buscarServiciosDirectorioCercanos({
        lat: item.raw.latitud,
        lng: item.raw.longitud,
        radio_km: 5,
        limit: 4,
      });
      serviciosCercanos = resCercanos.resultados.map((s) => ({
        id: s.id,
        nombre: s.nombre,
        categoria_nombre: s.categoria_nombre,
        subcategoria_nombre: s.subcategoria_nombre,
        distancia_km: s.distancia_km,
      }));
    } catch {
      serviciosCercanos = [];
    }
  }

  return {
    ...item.api,
    servicios_cercanos_directorio: serviciosCercanos,
  };
}

const PATRONES_TRANSPORTE: Array<{
  regex: RegExp;
  categoria_id: CategoriaTransporteId;
  subcategoria_id?: string;
}> = [
  { regex: /\b(aeropuertos?\s+internacional(?:es)?)\b/, categoria_id: 'aeropuertos', subcategoria_id: 'aeropuerto_internacional' },
  { regex: /\b(aeropuertos?|aerodromos?|pistas?\s+aereas?)\b/, categoria_id: 'aeropuertos' },
  { regex: /\b(helipuertos?)\b/, categoria_id: 'aeropuertos', subcategoria_id: 'helipuerto' },
  { regex: /\b(puertos?\s+fluvial(?:es)?)\b/, categoria_id: 'puertos', subcategoria_id: 'puerto_fluvial' },
  { regex: /\b(puertos?\s+maritimos?|puertos?|muelles?|ferrys?|ferries|embarcaderos?)\b/, categoria_id: 'puertos' },
  { regex: /\b(estaciones?\s+de\s+metro|metro)\b/, categoria_id: 'transporte_terrestre', subcategoria_id: 'estacion_metro' },
  { regex: /\b(ferrocarril(?:es)?|estaciones?\s+ferroviarias?|tren(?:es)?)\b/, categoria_id: 'transporte_terrestre', subcategoria_id: 'estacion_ferroviaria' },
  { regex: /\b(terminales?\s+de\s+pasajeros?|terminales?)\b/, categoria_id: 'transporte_terrestre' },
  { regex: /\b(gasolineras?|estaciones?\s+de\s+servicio|combustible|bomba\s+de\s+gasolina)\b/, categoria_id: 'estaciones_movilidad', subcategoria_id: 'estacion_combustible' },
  { regex: /\b(carga\s+electrica|electrolineras?)\b/, categoria_id: 'estaciones_movilidad', subcategoria_id: 'carga_electrica' },
  { regex: /\b(estacionamientos?)\b/, categoria_id: 'estaciones_movilidad', subcategoria_id: 'estacionamiento_publico' },
  { regex: /\b(puentes?|viaductos?)\b/, categoria_id: 'infraestructura_vial', subcategoria_id: 'puente' },
  { regex: /\b(tunel(?:es)?)\b/, categoria_id: 'infraestructura_vial', subcategoria_id: 'tunel' },
  { regex: /\b(autopistas?|troncal(?:es)?|carreteras?)\b/, categoria_id: 'infraestructura_vial' },
];

const STOPWORDS = new Set(['en', 'de', 'del', 'la', 'el', 'los', 'las', 'estado', 'municipio', 'ciudad', 'y', 'o']);

export function buscarInfraestructuraInteligente(q: string, page = 1, limit = 24) {
  const norm = normalizarTexto(q);
  let restante = ` ${norm} `;

  let categoria_id: CategoriaTransporteId | null = null;
  let subcategoria_id: string | null = null;
  let estado_id: string | null = null;

  // Código OACI (SVxx) o IATA directo (3 letras) -> buscar directo en aeropuertos
  const esCodigoAereo = /^(sv[a-z0-9]{2}|ccs|mar|vln|pmv|bla|brm|pzo|lsp|svz|std|mun|mrd|vig|cbl|cum|sfd|pyh|lrv|agv|bns|som|tuv)$/i.test(
    q.trim()
  );

  if (!esCodigoAereo) {
    for (const pat of PATRONES_TRANSPORTE) {
      if (pat.regex.test(restante)) {
        categoria_id = pat.categoria_id;
        subcategoria_id = pat.subcategoria_id || null;
        restante = restante.replace(pat.regex, ' ');
        break;
      }
    }

    if (/\b(la guaira|vargas)\b/.test(restante)) {
      estado_id = 'vargas';
      restante = restante.replace(/\b(la guaira|vargas)\b/, ' ');
    } else if (/\b(caracas|distrito capital)\b/.test(restante)) {
      estado_id = 'distrito-capital';
      restante = restante.replace(/\b(caracas|distrito capital)\b/, ' ');
    } else {
      for (const est of estadosLookup) {
        const re = new RegExp(`\\b(${est.norm}|${est.capitalNorm})\\b`);
        if (re.test(restante)) {
          estado_id = est.id;
          restante = restante.replace(re, ' ');
          break;
        }
      }
    }
  }

  const residual = restante
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
    .join(' ');

  let resp = listarInfraestructura({
    categoria: categoria_id || undefined,
    subcategoria: subcategoria_id || undefined,
    estado: estado_id || undefined,
    q: esCodigoAereo ? q.trim() : residual || undefined,
    page,
    limit,
  });

  if (resp.total === 0) {
    resp = listarInfraestructura({
      estado: estado_id || undefined,
      q,
      page,
      limit,
    });
  }

  return {
    consulta_original: q,
    interpretacion: {
      categoria_id,
      subcategoria_id,
      estado_id,
      estado_nombre: estado_id ? mapaEstadoNombre.get(estado_id) || null : null,
      texto_residual: residual,
    },
    ...resp,
  };
}

export function buscarInfraestructuraCercana(params: {
  lat: number;
  lng: number;
  radio_km?: number;
  categoria?: string;
  limit?: number;
}) {
  const todos = cache.obtenerTodos();
  const radioKm = Math.min(300, Math.max(0.5, Number(params.radio_km) || 25));
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 30));
  const cat = params.categoria?.trim().toLowerCase() || null;

  const fueraDeVenezuela =
    params.lat < 0.5 || params.lat > 12.7 || params.lng < -73.7 || params.lng > -57.7;

  const encontrados: Array<TransporteRegistroAPI & { distancia_km: number }> = [];
  for (const item of todos) {
    const r = item.raw;
    if (r.latitud === null || r.longitud === null) continue;
    if (cat && r.categoria_id !== cat) continue;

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
    total: encontrados.length,
    resultados: encontrados.slice(0, limit),
  };
}

export function obtenerRutasCorredores(filtros: {
  estado?: string;
  origen_estado?: string;
  destino_estado?: string;
  modalidad?: string;
  q?: string;
}) {
  const db = cache.obtenerDb();
  const est = normalizarEstadoParam(filtros.estado);
  const ori = normalizarEstadoParam(filtros.origen_estado);
  const des = normalizarEstadoParam(filtros.destino_estado);
  const mod = filtros.modalidad?.trim().toLowerCase() || null;
  const qNorm = filtros.q ? normalizarTexto(filtros.q) : '';

  const rutas = (db.rutas || []).filter((r) => {
    if (est && !r.estados_recorridos.includes(est)) return false;
    if (ori && r.origen_estado_id !== ori && !r.estados_recorridos.includes(ori)) return false;
    if (des && r.destino_estado_id !== des && !r.estados_recorridos.includes(des)) return false;
    if (mod && r.modalidad !== mod) return false;
    if (qNorm && !normalizarTexto(`${r.codigo} ${r.nombre} ${r.descripcion}`).includes(qNorm)) return false;
    return true;
  });

  return {
    total: rutas.length,
    rutas: rutas.map((r) => ({
      ...r,
      origen_estado_nombre: mapaEstadoNombre.get(r.origen_estado_id) || r.origen_estado_id,
      destino_estado_nombre: mapaEstadoNombre.get(r.destino_estado_id) || r.destino_estado_id,
      estados_recorridos_nombres: r.estados_recorridos.map((id) => mapaEstadoNombre.get(id) || id),
    })),
    conexiones: db.conexiones || [],
  };
}

// =========================================================================
// MOTOR DE CÁLCULO DE RUTAS Y DISTANCIAS (OSRM / OSM + Haversine)
// =========================================================================
export interface SolicitudCalculoRuta {
  origen_estado_id?: string;
  origen_municipio_id?: string;
  origen_lat?: number;
  origen_lng?: number;
  origen_nombre?: string;
  destino_estado_id?: string;
  destino_municipio_id?: string;
  destino_lat?: number;
  destino_lng?: number;
  destino_nombre?: string;
}

function resolverPuntoRuta(params: {
  estado_id?: string;
  municipio_id?: string;
  lat?: number;
  lng?: number;
  nombre?: string;
}): {
  nombre: string;
  estado_id: string | null;
  estado_nombre: string | null;
  lat: number;
  lng: number;
  es_insular: boolean;
} | null {
  if (
    typeof params.lat === 'number' &&
    typeof params.lng === 'number' &&
    Number.isFinite(params.lat) &&
    Number.isFinite(params.lng) &&
    params.lat >= 0.5 &&
    params.lat <= 12.7 &&
    params.lng >= -73.7 &&
    params.lng <= -57.7
  ) {
    const estId = normalizarEstadoParam(params.estado_id);
    return {
      nombre: params.nombre || 'Punto georreferenciado',
      estado_id: estId,
      estado_nombre: estId ? mapaEstadoNombre.get(estId) || null : null,
      lat: params.lat,
      lng: params.lng,
      es_insular: estId === 'nueva-esparta' || estId === 'dependencias-federales',
    };
  }

  const estId = normalizarEstadoParam(params.estado_id);
  if (!estId) return null;
  const est = ESTADOS_VENEZUELA.find((e) => e.id === estId);
  if (!est) return null;

  let lat = est.latitud;
  let lng = est.longitud;
  let nombre = `${est.capital}, ${est.nombre}`;

  if (params.municipio_id) {
    const mun = est.municipios.find((m) => m.id === params.municipio_id);
    if (mun) {
      nombre = `${mun.capital || mun.nombre} (Mnp. ${mun.nombre}, ${est.nombre})`;
      // Si existe un nodo de transporte o establecimiento en ese municipio, usar su centroide geográfico real
      const nodoMun = cache
        .obtenerTodos()
        .find((x) => x.raw.municipio_id === mun.id && x.raw.latitud !== null && x.raw.longitud !== null);
      if (nodoMun && nodoMun.raw.latitud !== null && nodoMun.raw.longitud !== null) {
        lat = nodoMun.raw.latitud;
        lng = nodoMun.raw.longitud;
      }
    }
  }

  return {
    nombre,
    estado_id: est.id,
    estado_nombre: est.nombre,
    lat,
    lng,
    es_insular: est.id === 'nueva-esparta' || est.id === 'dependencias-federales',
  };
}

function muestrearLinea(coords: Array<[number, number]>, maxPts = 64): Array<[number, number]> {
  if (coords.length <= maxPts) return coords;
  const step = Math.max(1, Math.floor(coords.length / (maxPts - 2)));
  const out: Array<[number, number]> = [];
  for (let i = 0; i < coords.length; i += step) {
    out.push([
      Math.round(coords[i][0] * 10000) / 10000,
      Math.round(coords[i][1] * 10000) / 10000,
    ]);
  }
  const last = coords[coords.length - 1];
  out.push([Math.round(last[0] * 10000) / 10000, Math.round(last[1] * 10000) / 10000]);
  return out;
}

export async function calcularRutaEntrePuntos(req: SolicitudCalculoRuta) {
  const origen = resolverPuntoRuta({
    estado_id: req.origen_estado_id,
    municipio_id: req.origen_municipio_id,
    lat: req.origen_lat,
    lng: req.origen_lng,
    nombre: req.origen_nombre,
  });
  const destino = resolverPuntoRuta({
    estado_id: req.destino_estado_id,
    municipio_id: req.destino_municipio_id,
    lat: req.destino_lat,
    lng: req.destino_lng,
    nombre: req.destino_nombre,
  });

  if (!origen || !destino) {
    throw new Error('Debe indicar un origen y un destino válidos dentro del territorio venezolano.');
  }

  const distanciaLineaRectaKm =
    Math.round(calcularDistanciaKm(origen.lat, origen.lng, destino.lat, destino.lng) * 10) / 10;

  // Consultar OSRM (host fijo permitido: router.project-osrm.org) solo si origen y destino no son el mismo punto
  let distanciaCarreteraKm: number | null = null;
  let tiempoEstimadoTeoricoMin: number | null = null;
  let geometriaLinea: Array<[number, number]> = [
    [origen.lng, origen.lat],
    [destino.lng, destino.lat],
  ];
  let fuenteRuta = 'Cálculo geodésico Haversine (línea recta)';
  let motorCarreteraDisponible = false;
  let alternativas: Array<{
    indice: number;
    distancia_carretera_km: number;
    tiempo_estimado_teorico_min: number;
    geometria_linea: Array<[number, number]>;
  }> = [];
  let notaRuta: string | null = null;

  if (origen.es_insular || destino.es_insular) {
    notaRuta =
      'Uno de los extremos corresponde a territorio insular (Nueva Esparta o Dependencias Federales). El desplazamiento requiere conexión marítima (ferry/embarcación) o transporte aéreo; la distancia mostrada corresponde a la distancia geodésica en línea recta.';
  } else if (distanciaLineaRectaKm > 0.2) {
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origen.lng.toFixed(5)},${origen.lat.toFixed(5)};${destino.lng.toFixed(5)},${destino.lat.toFixed(5)}?overview=simplified&geometries=geojson&alternatives=true`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const resp = await fetch(osrmUrl, { signal: controller.signal });
      clearTimeout(timer);

      if (resp.ok) {
        const data = (await resp.json()) as any;
        if (data?.code === 'Ok' && Array.isArray(data.routes) && data.routes.length > 0) {
          const primary = data.routes[0];
          distanciaCarreteraKm = Math.round((primary.distance / 1000) * 10) / 10;
          tiempoEstimadoTeoricoMin = Math.round(primary.duration / 60);
          geometriaLinea = muestrearLinea(primary.geometry.coordinates);
          motorCarreteraDisponible = true;
          fuenteRuta = 'OSRM sobre red vial abierta OpenStreetMap (ODbL)';
          alternativas = data.routes.slice(0, 3).map((rt: any, idx: number) => ({
            indice: idx + 1,
            distancia_carretera_km: Math.round((rt.distance / 1000) * 10) / 10,
            tiempo_estimado_teorico_min: Math.round(rt.duration / 60),
            geometria_linea: muestrearLinea(rt.geometry.coordinates),
          }));
        }
      }
    } catch {
      notaRuta =
        'El motor de enrutamiento vial externo (OSRM) no respondió a tiempo. Se presenta la distancia geodésica exacta en línea recta como referencia.';
    }
  }

  // Identificar corredores troncales relevantes y nodos aéreos/portuarios en ambos extremos
  const db = cache.obtenerDb();
  const corredoresSugeridos = (db.rutas || [])
    .filter(
      (r) =>
        (origen.estado_id && r.estados_recorridos.includes(origen.estado_id)) ||
        (destino.estado_id && r.estados_recorridos.includes(destino.estado_id))
    )
    .slice(0, 5)
    .map((r) => ({
      id: r.id,
      codigo: r.codigo,
      nombre: r.nombre,
      longitud_referencial_km: r.longitud_referencial_km,
    }));

  const todos = cache.obtenerTodos();
  const aeropuertosOrigen = origen.estado_id
    ? todos
        .filter((x) => x.raw.categoria_id === 'aeropuertos' && x.raw.estado_id === origen.estado_id && (x.raw.codigo_iata || x.raw.codigo_oaci))
        .slice(0, 3)
        .map((x) => ({ id: x.raw.id, nombre: x.raw.nombre, iata: (x.raw as any).codigo_iata, oaci: (x.raw as any).codigo_oaci }))
    : [];
  const aeropuertosDestino = destino.estado_id
    ? todos
        .filter((x) => x.raw.categoria_id === 'aeropuertos' && x.raw.estado_id === destino.estado_id && (x.raw.codigo_iata || x.raw.codigo_oaci))
        .slice(0, 3)
        .map((x) => ({ id: x.raw.id, nombre: x.raw.nombre, iata: (x.raw as any).codigo_iata, oaci: (x.raw as any).codigo_oaci }))
    : [];
  const puertosDestino = destino.estado_id
    ? todos
        .filter((x) => x.raw.categoria_id === 'puertos' && x.raw.estado_id === destino.estado_id)
        .slice(0, 3)
        .map((x) => ({ id: x.raw.id, nombre: x.raw.nombre, subcategoria: x.api.subcategoria_nombre }))
    : [];

  return {
    origen,
    destino,
    metricas: {
      distancia_linea_recta_km: distanciaLineaRectaKm,
      distancia_carretera_km: distanciaCarreteraKm,
      tiempo_estimado_teorico_min: tiempoEstimadoTeoricoMin,
      tiempo_real_trafico_min: null,
      aviso_tiempo_real:
        'Tiempo real de viaje no disponible: el sistema no cuenta con un proveedor de tráfico en vivo. El tiempo estimado (cuando aplica) es un cálculo teórico basado en la geometría vial de OpenStreetMap.',
    },
    motor_carretera_disponible: motorCarreteraDisponible,
    fuente_calculo: fuenteRuta,
    nota: notaRuta,
    geometria_linea: geometriaLinea,
    alternativas,
    corredores_relacionados: corredoresSugeridos,
    conectividad_modal: {
      aeropuertos_origen: aeropuertosOrigen,
      aeropuertos_destino: aeropuertosDestino,
      puertos_destino: puertosDestino,
    },
  };
}

// =========================================================================
// CAPAS CARTOGRÁFICAS SELECCIONABLES PARA VenezuelaMap.tsx
// =========================================================================
export function obtenerMapaTransporte(params: {
  capas?: string[];
  estado?: string;
  q?: string;
}) {
  const todos = cache.obtenerTodos();
  const db = cache.obtenerDb();
  const estadoId = normalizarEstadoParam(params.estado);
  const qNorm = params.q ? normalizarTexto(params.q) : '';
  const capasActivas = new Set<CapaMapaTransporteId>(
    (params.capas && params.capas.length > 0
      ? params.capas
      : ['carreteras', 'puentes_tuneles', 'terminales', 'aeropuertos', 'puertos', 'estaciones_servicio']) as CapaMapaTransporteId[]
  );

  // 1. Líneas de corredores viales si la capa "carreteras" está activa
  const lineasViales = capasActivas.has('carreteras')
    ? (db.rutas || [])
        .filter((r) => !estadoId || r.estados_recorridos.includes(estadoId))
        .map((r) => ({
          id: r.id,
          codigo: r.codigo,
          nombre: r.nombre,
          color_hex: '#00277A',
          coordenadas: r.geometria_linea,
        }))
    : [];

  // 2. Puntos de las capas puntuales activas
  const puntos: RegistroIndexado[] = [];
  for (const item of todos) {
    const r = item.raw;
    if (r.latitud === null || r.longitud === null) continue;
    if (!capasActivas.has(r.capa_mapa)) continue;
    // Evitar redundar las líneas troncales como puntos si ya están en lineasViales
    if (r.capa_mapa === 'carreteras' && r.categoria_id === 'infraestructura_vial' && r.geometria_linea) continue;
    if (estadoId && r.estado_id !== estadoId) continue;
    if (qNorm && !item.textoBusqueda.includes(qNorm)) continue;
    puntos.push(item);
  }

  const COLOR_CAPA: Record<CapaMapaTransporteId, string> = {
    carreteras: '#00277A',
    puentes_tuneles: '#7C3AED',
    terminales: '#0050B8',
    aeropuertos: '#0284C7',
    puertos: '#0F766E',
    estaciones_servicio: '#D97706',
  };

  if (puntos.length <= 95) {
    return {
      total_puntos: puntos.length,
      total_lineas: lineasViales.length,
      agrupado: false,
      lineas: lineasViales,
      marcadores: puntos.map((p) => ({
        id: p.raw.id,
        es_cluster: false,
        cantidad: 1,
        latitud: p.raw.latitud!,
        longitud: p.raw.longitud!,
        color_hex: COLOR_CAPA[p.raw.capa_mapa] || '#0050B8',
        titulo: p.raw.nombre,
        subtitulo: [p.api.subcategoria_nombre, p.api.estado_nombre].filter(Boolean).join(' · '),
        estado_id: p.raw.estado_id,
        establecimiento_id: p.raw.id,
      })),
    };
  }

  // Agrupación por celda geográfica para rendimiento móvil
  const cellSize = estadoId ? 0.16 : 0.45;
  const buckets = new Map<string, { sumLat: number; sumLng: number; items: RegistroIndexado[] }>();
  for (const p of puntos) {
    const key = `${Math.floor(p.raw.longitud! / cellSize)}:${Math.floor(p.raw.latitud! / cellSize)}:${p.raw.capa_mapa}`;
    let b = buckets.get(key);
    if (!b) {
      b = { sumLat: 0, sumLng: 0, items: [] };
      buckets.set(key, b);
    }
    b.sumLat += p.raw.latitud!;
    b.sumLng += p.raw.longitud!;
    b.items.push(p);
  }

  const marcadores: Array<{
    id: string;
    es_cluster: boolean;
    cantidad: number;
    latitud: number;
    longitud: number;
    color_hex: string;
    titulo: string;
    subtitulo: string;
    estado_id: string | null;
    establecimiento_id?: string;
  }> = [];

  let cSeq = 1;
  for (const b of buckets.values()) {
    const n = b.items.length;
    const first = b.items[0];
    if (n === 1) {
      marcadores.push({
        id: first.raw.id,
        es_cluster: false,
        cantidad: 1,
        latitud: first.raw.latitud!,
        longitud: first.raw.longitud!,
        color_hex: COLOR_CAPA[first.raw.capa_mapa] || '#0050B8',
        titulo: first.raw.nombre,
        subtitulo: [first.api.subcategoria_nombre, first.api.estado_nombre].filter(Boolean).join(' · '),
        estado_id: first.raw.estado_id,
        establecimiento_id: first.raw.id,
      });
    } else {
      marcadores.push({
        id: `trn-cluster-${cSeq++}`,
        es_cluster: true,
        cantidad: n,
        latitud: Math.round((b.sumLat / n) * 10000) / 10000,
        longitud: Math.round((b.sumLng / n) * 10000) / 10000,
        color_hex: COLOR_CAPA[first.raw.capa_mapa] || '#00277A',
        titulo: `${n} nodos (${first.api.categoria_nombre})`,
        subtitulo: first.api.estado_nombre || 'Venezuela',
        estado_id: first.raw.estado_id,
      });
    }
  }

  marcadores.sort((a, b) => b.cantidad - a.cantidad);
  return {
    total_puntos: puntos.length,
    total_lineas: lineasViales.length,
    agrupado: true,
    lineas: lineasViales,
    marcadores: marcadores.slice(0, 110),
  };
}

export function obtenerEstadisticasTransporte() {
  const todos = cache.obtenerTodos();
  const db = cache.obtenerDb();
  const porCategoria: Record<string, number> = {};
  const porCuenca: Record<string, number> = {};
  const porEstado = new Map<
    string,
    {
      total: number;
      georref: number;
      aeropuertos: number;
      puertos: number;
      terrestre: number;
      vial: number;
      estaciones: number;
    }
  >();

  let aeropuertosConIata = 0;
  let aeropuertosConOaci = 0;
  let aeropuertosConPistas = 0;

  for (const item of todos) {
    const r = item.raw;
    porCategoria[r.categoria_id] = (porCategoria[r.categoria_id] || 0) + 1;
    if (r.categoria_id === 'puertos') {
      porCuenca[r.cuenca_sistema] = (porCuenca[r.cuenca_sistema] || 0) + 1;
    }
    if (r.categoria_id === 'aeropuertos') {
      if (r.codigo_iata) aeropuertosConIata++;
      if (r.codigo_oaci) aeropuertosConOaci++;
      if (r.pistas.length > 0) aeropuertosConPistas++;
    }

    const key = r.estado_id || 'pendiente_revision';
    let ent = porEstado.get(key);
    if (!ent) {
      ent = { total: 0, georref: 0, aeropuertos: 0, puertos: 0, terrestre: 0, vial: 0, estaciones: 0 };
      porEstado.set(key, ent);
    }
    ent.total++;
    if (r.latitud !== null && r.longitud !== null) ent.georref++;
    if (r.categoria_id === 'aeropuertos') ent.aeropuertos++;
    else if (r.categoria_id === 'puertos') ent.puertos++;
    else if (r.categoria_id === 'transporte_terrestre') ent.terrestre++;
    else if (r.categoria_id === 'infraestructura_vial') ent.vial++;
    else if (r.categoria_id === 'estaciones_movilidad') ent.estaciones++;
  }

  const coberturaEntidades = ESTADOS_VENEZUELA.map((est) => {
    const d = porEstado.get(est.id);
    return {
      estado_id: est.id,
      estado_nombre: est.nombre,
      capital: est.capital,
      total_registros: d?.total || 0,
      georreferenciados: d?.georref || 0,
      aeropuertos: d?.aeropuertos || 0,
      puertos: d?.puertos || 0,
      transporte_terrestre: d?.terrestre || 0,
      infraestructura_vial: d?.vial || 0,
      estaciones_movilidad: d?.estaciones || 0,
      estado_cobertura: d && d.total > 0 ? 'con_datos' : 'sin_registros_verificados',
    };
  });

  coberturaEntidades.push({
    estado_id: 'guayana-esequiba',
    estado_nombre: GUAYANA_ESEQUIBA.nombre,
    capital: 'Territorio en reclamación (Acuerdo de Ginebra de 1966)',
    total_registros: 0,
    georreferenciados: 0,
    aeropuertos: 0,
    puertos: 0,
    transporte_terrestre: 0,
    infraestructura_vial: 0,
    estaciones_movilidad: 0,
    estado_cobertura: 'sin_registros_verificados',
  });

  coberturaEntidades.sort((a, b) => b.total_registros - a.total_registros);

  return {
    resumen: {
      total_registros: todos.length,
      total_georreferenciados: db.meta.total_georreferenciados,
      porcentaje_georreferenciados:
        todos.length > 0 ? Math.round((db.meta.total_georreferenciados / todos.length) * 1000) / 10 : 0,
      total_rutas_corredores: db.rutas.length,
      total_vinculados_directorio: db.meta.total_vinculados_directorio,
      duplicados_detectados: db.meta.duplicados_detectados,
      registros_descartados_sin_nombre: db.meta.registros_descartados_sin_nombre,
      registros_sin_estado_asignado: porEstado.get('pendiente_revision')?.total || 0,
      entidades_con_datos: coberturaEntidades.filter((e) => e.total_registros > 0).length,
      total_entidades_canonicas: ESTADOS_VENEZUELA.length,
      aeropuertos_con_iata: aeropuertosConIata,
      aeropuertos_con_oaci: aeropuertosConOaci,
      aeropuertos_con_pistas: aeropuertosConPistas,
      ultima_actualizacion: db.meta.generado_en,
    },
    por_categoria: CATEGORIAS_TRANSPORTE.map((c) => ({
      categoria_id: c.id,
      nombre: c.nombre,
      color_hex: c.color_hex,
      total: porCategoria[c.id] || 0,
    })),
    por_cuenca_acuatica: porCuenca,
    cobertura_entidades: coberturaEntidades,
  };
}

export function obtenerFuentesTransporte() {
  const todos = cache.obtenerTodos();
  const cnt = new Map<string, number>();
  for (const x of todos) {
    cnt.set(x.raw.fuente_id, (cnt.get(x.raw.fuente_id) || 0) + 1);
  }
  return FUENTES_TRANSPORTE.map((f) => ({
    ...f,
    registros_incorporados: f.id === 'osrm_public_router' ? cache.obtenerDb().rutas.length : cnt.get(f.id) || 0,
  }));
}
