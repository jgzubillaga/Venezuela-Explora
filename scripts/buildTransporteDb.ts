/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Script reproducible de construcción e ingesta de datos reales para la
 * Fase 13 — Sistema Nacional de Transporte, Infraestructura y Conectividad.
 *
 * Fuentes abiertas procesadas:
 * 1. OurAirports (Public Domain / CC0): airports.csv y runways.csv (ISO VE).
 * 2. HOTOSM / OpenStreetMap Venezuela vía HDX (ODbL 1.0):
 *    - airports.geojson (helipuertos y aeródromos con ADM1-ADM3)
 *    - sea_ports.geojson (puertos y terminales acuáticos)
 *    - railways.geojson (estaciones de metro y ferrocarril)
 *    - points_of_interest.geojson (terminales de autobuses, ferry, estaciones de combustible, GNV, carga eléctrica, estacionamientos públicos)
 * 3. Wikidata SPARQL (CC0): puentes, túneles, autopistas, troncales, puertos, estaciones de metro y ferrocarril.
 * 4. OSRM / OpenStreetMap (BSD / ODbL): geometrías reales y distancias por carretera de los principales corredores viales troncales de Venezuela.
 * 5. Vinculación cruzada con el Directorio Nacional de Servicios (Fase 12) para evitar duplicaciones.
 */

import fs from 'fs';
import path from 'path';
import { ESTADOS_VENEZUELA } from '../src/data/venezuelaData';
import {
  calcularDistanciaKm,
  limpiarCadena,
  normalizarTexto,
  resolverRelacionTerritorial,
  sanitizarUrl,
  validarCoordenadasVenezuela,
} from '../server/services/directorioImporter';
import { DirectorioDbFile } from '../server/services/directorioTipos';
import {
  Aeropuerto,
  ConexionTerritorial,
  CuencaAcuatica,
  EstacionMovilidad,
  InfraestructuraVial,
  PistaAeronautica,
  Puerto,
  RegistroInfraestructuraTransporte,
  RutaTransporte,
  TerminalTransporte,
  TransporteDbFile,
} from '../server/services/transporteTipos';

const SRC_DIR = '/tmp/ve_transporte_sources';
const DIRECTORIO_DB_PATH = path.resolve(process.cwd(), 'server/data/directorio_nacional_db.json');
const OUT_FILE = path.resolve(process.cwd(), 'server/data/transporte_nacional_db.json');

// Mapa exacto ISO 3166-2:VE -> IDs canónicos de ESTADOS_VENEZUELA
const ISO_REGION_VE: Record<string, string> = {
  'VE-A': 'distrito-capital',
  'VE-B': 'anzoategui',
  'VE-C': 'apure',
  'VE-D': 'aragua',
  'VE-E': 'barinas',
  'VE-F': 'bolivar',
  'VE-G': 'carabobo',
  'VE-H': 'cojedes',
  'VE-I': 'falcon',
  'VE-J': 'guarico',
  'VE-K': 'lara',
  'VE-L': 'merida',
  'VE-M': 'miranda',
  'VE-N': 'monagas',
  'VE-O': 'nueva-esparta',
  'VE-P': 'portuguesa',
  'VE-R': 'sucre',
  'VE-S': 'tachira',
  'VE-T': 'trujillo',
  'VE-U': 'yaracuy',
  'VE-V': 'zulia',
  'VE-W': 'dependencias-federales',
  'VE-X': 'vargas',
  'VE-Y': 'delta-amacuro',
  'VE-Z': 'amazonas',
};

// Aeropuertos internacionales reconocidos por código OACI
const OACI_INTERNACIONALES_VE = new Set([
  'SVMI', // Maiquetía
  'SVMC', // Maracaibo La Chinita
  'SVVA', // Valencia Arturo Michelena
  'SVMG', // Porlamar Santiago Mariño
  'SVBC', // Barcelona José Antonio Anzoátegui
  'SVBM', // Barquisimeto Jacinto Lara
  'SVPR', // Ciudad Guayana Manuel Carlos Piar
  'SVJC', // Punto Fijo Josefa Camejo
  'SVSA', // San Antonio del Táchira
  'SVSO', // Santo Domingo del Táchira
  'SVMT', // Maturín
  'SVMD', // Mérida Alberto Carnevalli
  'SVVG', // El Vigía Juan Pablo Pérez Alfonzo
]);

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function extractCenter(geom: any): { lat: number | null; lng: number | null } {
  if (!geom) return { lat: null, lng: null };
  if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
    return { lng: Number(geom.coordinates[0]), lat: Number(geom.coordinates[1]) };
  }
  const ring =
    geom.type === 'Polygon'
      ? geom.coordinates?.[0]
      : geom.type === 'MultiPolygon'
      ? geom.coordinates?.[0]?.[0]
      : geom.type === 'LineString'
      ? geom.coordinates
      : null;
  if (Array.isArray(ring) && ring.length > 0) {
    let sumLat = 0;
    let sumLng = 0;
    let cnt = 0;
    for (const pt of ring) {
      if (Array.isArray(pt) && pt.length >= 2) {
        sumLng += Number(pt[0]);
        sumLat += Number(pt[1]);
        cnt++;
      }
    }
    if (cnt > 0) return { lng: sumLng / cnt, lat: sumLat / cnt };
  }
  return { lat: null, lng: null };
}

function inferirCuencaAcuatica(estadoId: string | null, lat: number | null, lng: number | null, nombre: string): CuencaAcuatica {
  const n = normalizarTexto(nombre);
  if (estadoId === 'nueva-esparta' || estadoId === 'dependencias-federales' || /\b(margarita|coche|cubagua|los roques|punta de piedras|el guamache)\b/.test(n)) {
    return 'region_insular';
  }
  if (estadoId === 'delta-amacuro' || /\b(tucupita|pedernales|delta|macareo)\b/.test(n)) {
    return 'delta_orinoco';
  }
  if (
    estadoId === 'zulia' ||
    /\b(maracaibo|cabimas|la ceiba|altagracia|san carlos del zulia|bobures|lago de maracaibo)\b/.test(n) ||
    (lat !== null && lng !== null && lng <= -70.7 && lat >= 8.9 && lat <= 11.15)
  ) {
    return 'lago_maracaibo';
  }
  if (
    estadoId === 'bolivar' ||
    estadoId === 'amazonas' ||
    estadoId === 'apure' ||
    /\b(orinoco|ciudad bolivar|puerto ordaz|san felix|palua|matanzas|cabruta|caicara|puerto ayacucho|san fernando|apure|barrancas)\b/.test(n) ||
    (lat !== null && lat < 8.85)
  ) {
    return 'rio_orinoco';
  }
  if (
    ['vargas', 'carabobo', 'falcon', 'anzoategui', 'sucre', 'miranda', 'aragua'].includes(estadoId || '') ||
    /\b(la guaira|puerto cabello|guanta|cumana|carupano|guiria|puerto la cruz|chacopata|carenero|higuerote|paraguana|las piedras|guaranao|la vela)\b/.test(n)
  ) {
    return 'mar_caribe';
  }
  return 'otra';
}

// Índice rápido sobre el Directorio Nacional (Fase 12) para evitar duplicaciones y crear enlaces cruzados
interface IndiceDirectorio {
  buscarVinculo: (nombre: string, estadoId: string | null, lat: number | null, lng: number | null) => string | null;
}

function cargarIndiceDirectorio(): IndiceDirectorio {
  if (!fs.existsSync(DIRECTORIO_DB_PATH)) {
    return { buscarVinculo: () => null };
  }
  const db = JSON.parse(fs.readFileSync(DIRECTORIO_DB_PATH, 'utf8')) as DirectorioDbFile;
  const porNombreEstado = new Map<string, Array<{ id: string; lat: number | null; lng: number | null }>>();
  const transporteDir: Array<{ id: string; norm: string; estado_id: string | null; lat: number | null; lng: number | null }> = [];

  for (const e of db.establecimientos || []) {
    const norm = normalizarTexto(e.nombre);
    const key = `${norm}|${e.estado_id || 've'}`;
    const arr = porNombreEstado.get(key) || [];
    arr.push({ id: e.id, lat: e.latitud, lng: e.longitud });
    porNombreEstado.set(key, arr);

    if (e.subcategoria_id === 'transporte_publico') {
      transporteDir.push({ id: e.id, norm, estado_id: e.estado_id, lat: e.latitud, lng: e.longitud });
    }
  }

  return {
    buscarVinculo(nombre, estadoId, lat, lng) {
      const norm = normalizarTexto(nombre);
      const exactos = porNombreEstado.get(`${norm}|${estadoId || 've'}`);
      if (exactos && exactos.length > 0) {
        if (lat !== null && lng !== null) {
          const cercano = exactos.find(
            (x) => x.lat !== null && x.lng !== null && calcularDistanciaKm(lat, lng, x.lat, x.lng) <= 0.6
          );
          if (cercano) return cercano.id;
        }
        return exactos[0].id;
      }
      if (lat !== null && lng !== null) {
        for (const t of transporteDir) {
          if (t.lat !== null && t.lng !== null && calcularDistanciaKm(lat, lng, t.lat, t.lng) <= 0.15) {
            return t.id;
          }
        }
      }
      return null;
    },
  };
}

// Corredores viales troncales reales de Venezuela cuyas geometrías y distancias por carretera se consultan en OSRM (OSM)
const DEFINICION_CORREDORES: Array<{
  codigo: string;
  nombre: string;
  modalidad: RutaTransporte['modalidad'];
  origen_nombre: string;
  origen_estado_id: string;
  destino_nombre: string;
  destino_estado_id: string;
  estados_recorridos: string[];
  waypoints: Array<[number, number]>; // [lng, lat]
  descripcion: string;
}> = [
  {
    codigo: 'T001-ARC',
    nombre: 'Troncal 1 / Autopista Regional del Centro (Caracas – Maracay – Valencia)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Caracas',
    origen_estado_id: 'distrito-capital',
    destino_nombre: 'Valencia',
    destino_estado_id: 'carabobo',
    estados_recorridos: ['distrito-capital', 'miranda', 'aragua', 'carabobo'],
    waypoints: [[-66.9146, 10.5061], [-67.5958, 10.2469], [-68.0077, 10.1620]],
    descripcion: 'Principal eje vial del centro-norte de Venezuela; conecta Distrito Capital, Miranda, Aragua y Carabobo.',
  },
  {
    codigo: 'T001-OCC',
    nombre: 'Troncal 1 / Eje Centro-Occidental y Panamericana (Valencia – Barquisimeto – San Cristóbal)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Valencia',
    origen_estado_id: 'carabobo',
    destino_nombre: 'San Cristóbal',
    destino_estado_id: 'tachira',
    estados_recorridos: ['carabobo', 'yaracuy', 'lara', 'trujillo', 'merida', 'tachira'],
    waypoints: [[-68.0077, 10.1620], [-68.7425, 10.3399], [-69.3570, 10.0647], [-70.6036, 9.3178], [-71.6528, 8.6137], [-72.2250, 7.7669]],
    descripcion: 'Corredor vial que enlaza la Región Central, Centro-Occidente y los Andes hasta la frontera colombo-venezolana.',
  },
  {
    codigo: 'T003',
    nombre: 'Troncal 3 / Carretera Morón – Coro – Maracaibo',
    modalidad: 'vial_troncal',
    origen_nombre: 'Morón / Puerto Cabello',
    origen_estado_id: 'carabobo',
    destino_nombre: 'Maracaibo',
    destino_estado_id: 'zulia',
    estados_recorridos: ['carabobo', 'falcon', 'zulia'],
    waypoints: [[-68.2000, 10.4880], [-69.6734, 11.4045], [-71.6125, 10.6427]],
    descripcion: 'Eje costero occidental que vincula Carabobo, Falcón y Zulia a través del Puente General Rafael Urdaneta.',
  },
  {
    codigo: 'T005',
    nombre: 'Troncal 5 / Autopista José Antonio Páez y Llanos Occidentales (Valencia – Acarigua – Barinas – San Cristóbal)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Valencia',
    origen_estado_id: 'carabobo',
    destino_nombre: 'San Cristóbal',
    destino_estado_id: 'tachira',
    estados_recorridos: ['carabobo', 'cojedes', 'portuguesa', 'barinas', 'tachira'],
    waypoints: [[-68.0077, 10.1620], [-68.5827, 9.6612], [-69.2086, 9.5545], [-69.7489, 9.0418], [-70.2075, 8.6226], [-72.2250, 7.7669]],
    descripcion: 'Corredor de pie de monte y llanos occidentales que une Cojedes, Portuguesa, Barinas y Táchira.',
  },
  {
    codigo: 'T007',
    nombre: 'Troncal 7 / Carretera Trasandina (Barquisimeto – Trujillo – Mérida – San Cristóbal)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Barquisimeto',
    origen_estado_id: 'lara',
    destino_nombre: 'San Cristóbal',
    destino_estado_id: 'tachira',
    estados_recorridos: ['lara', 'trujillo', 'merida', 'tachira'],
    waypoints: [[-69.3570, 10.0647], [-70.4369, 9.3669], [-71.1450, 8.5983], [-72.2250, 7.7669]],
    descripcion: 'Histórica carretera de montaña de la Cordillera de los Andes venezolanos.',
  },
  {
    codigo: 'T009',
    nombre: 'Troncal 9 / Autopista Gran Mariscal de Ayacucho y Eje Oriental (Caracas – Barcelona – Cumaná – Carúpano)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Caracas',
    origen_estado_id: 'distrito-capital',
    destino_nombre: 'Carúpano / Güiria',
    destino_estado_id: 'sucre',
    estados_recorridos: ['distrito-capital', 'miranda', 'anzoategui', 'sucre'],
    waypoints: [[-66.9146, 10.5061], [-65.4170, 10.0680], [-64.6862, 10.1362], [-64.1826, 10.4540], [-63.2485, 10.6678]],
    descripcion: 'Principal eje vial hacia el oriente del país conectando Miranda, Anzoátegui y Sucre.',
  },
  {
    codigo: 'T010',
    nombre: 'Troncal 10 / Eje Guayana – Gran Sabana – Frontera Brasil (Maturín – Ciudad Guayana – Santa Elena de Uairén)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Maturín',
    origen_estado_id: 'monagas',
    destino_nombre: 'Santa Elena de Uairén',
    destino_estado_id: 'bolivar',
    estados_recorridos: ['monagas', 'bolivar'],
    waypoints: [[-63.1767, 9.7457], [-62.6410, 8.2971], [-61.8833, 7.2500], [-61.1102, 4.6023]],
    descripcion: 'Corredor estratégico suroriental que conecta Monagas y Bolívar con el paso fronterizo hacia Brasil.',
  },
  {
    codigo: 'T013',
    nombre: 'Troncal 13 / Eje Llanos Centrales (San Carlos – El Sombrero – Valle de la Pascua – El Tigre)',
    modalidad: 'vial_troncal',
    origen_nombre: 'San Carlos',
    origen_estado_id: 'cojedes',
    destino_nombre: 'El Tigre',
    destino_estado_id: 'anzoategui',
    estados_recorridos: ['cojedes', 'guarico', 'anzoategui'],
    waypoints: [[-68.5827, 9.6612], [-67.0580, 9.3860], [-66.0073, 9.2155], [-64.2524, 8.8890]],
    descripcion: 'Eje transversal llanero que enlaza Cojedes, Guárico y el sur de Anzoátegui.',
  },
  {
    codigo: 'T016',
    nombre: 'Troncal 16 / Corredor Barcelona – El Tigre – Ciudad Bolívar',
    modalidad: 'vial_troncal',
    origen_nombre: 'Barcelona',
    origen_estado_id: 'anzoategui',
    destino_nombre: 'Ciudad Bolívar',
    destino_estado_id: 'bolivar',
    estados_recorridos: ['anzoategui', 'bolivar'],
    waypoints: [[-64.6862, 10.1362], [-64.2524, 8.8890], [-63.5497, 8.1292]],
    descripcion: 'Enlace vial directo entre el oriente costero y el Puente de Angostura sobre el río Orinoco.',
  },
  {
    codigo: 'T019',
    nombre: 'Troncal 19 / Eje Apure – Orinoco (San Fernando de Apure – Caicara – Ciudad Bolívar)',
    modalidad: 'vial_troncal',
    origen_nombre: 'San Fernando de Apure',
    origen_estado_id: 'apure',
    destino_nombre: 'Ciudad Bolívar',
    destino_estado_id: 'bolivar',
    estados_recorridos: ['apure', 'bolivar'],
    waypoints: [[-67.4724, 7.8878], [-66.1667, 7.6333], [-63.5497, 8.1292]],
    descripcion: 'Conexión terrestre del sur llanero con el margen derecho del río Orinoco.',
  },
  {
    codigo: 'T002',
    nombre: 'Troncal 2 / Corredor Central Llanero (Caracas – San Juan de los Morros – Calabozo – San Fernando de Apure)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Caracas',
    origen_estado_id: 'distrito-capital',
    destino_nombre: 'San Fernando de Apure',
    destino_estado_id: 'apure',
    estados_recorridos: ['distrito-capital', 'miranda', 'aragua', 'guarico', 'apure'],
    waypoints: [[-66.9146, 10.5061], [-67.3538, 9.9115], [-67.4293, 8.9242], [-67.4724, 7.8878]],
    descripcion: 'Eje norte-sur que comunica la Región Capital con Guárico y Apure.',
  },
  {
    codigo: 'ACLG',
    nombre: 'Autopista Caracas – La Guaira (Enlace Puerto y Aeropuerto de Maiquetía)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Caracas',
    origen_estado_id: 'distrito-capital',
    destino_nombre: 'La Guaira / Maiquetía',
    destino_estado_id: 'vargas',
    estados_recorridos: ['distrito-capital', 'vargas'],
    waypoints: [[-66.9146, 10.5061], [-66.9906, 10.6031], [-66.9331, 10.5990]],
    descripcion: 'Enlace estratégico entre la capital de la República, el Puerto de La Guaira y el Aeropuerto Internacional de Maiquetía.',
  },
  {
    codigo: 'T015-DELTA',
    nombre: 'Corredor Monagas – Delta Amacuro (Maturín – Temblador – Tucupita)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Maturín',
    origen_estado_id: 'monagas',
    destino_nombre: 'Tucupita',
    destino_estado_id: 'delta-amacuro',
    estados_recorridos: ['monagas', 'delta-amacuro'],
    waypoints: [[-63.1767, 9.7457], [-62.6410, 9.0056], [-62.0500, 9.0622]],
    descripcion: 'Principal acceso terrestre hacia el estado Delta Amacuro y la red fluvial del Delta del Orinoco.',
  },
  {
    codigo: 'T012-AMZ',
    nombre: 'Corredor Orinoco Occidental (Caicara del Orinoco – Puerto Ayacucho)',
    modalidad: 'vial_troncal',
    origen_nombre: 'Caicara del Orinoco',
    origen_estado_id: 'bolivar',
    destino_nombre: 'Puerto Ayacucho',
    destino_estado_id: 'amazonas',
    estados_recorridos: ['bolivar', 'amazonas'],
    waypoints: [[-66.1667, 7.6333], [-67.6236, 5.6639]],
    descripcion: 'Enlace vial entre el oeste de Bolívar y la capital del estado Amazonas (incluye cruce fluvial por chalanas cuando corresponde).',
  },
];

async function obtenerGeometriaOsrm(waypoints: Array<[number, number]>): Promise<{ km: number | null; coords: Array<[number, number]> }> {
  try {
    const coordStr = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=simplified&geometries=geojson`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return { km: null, coords: waypoints };
    const json = (await resp.json()) as any;
    const route = json?.routes?.[0];
    if (!route?.geometry?.coordinates) return { km: null, coords: waypoints };

    const rawCoords = route.geometry.coordinates as Array<[number, number]>;
    // Muestrear a máximo 48 puntos para mantener el SVG fluido en móviles
    const step = Math.max(1, Math.floor(rawCoords.length / 46));
    const sampled: Array<[number, number]> = [];
    for (let i = 0; i < rawCoords.length; i += step) {
      sampled.push([
        Math.round(rawCoords[i][0] * 10000) / 10000,
        Math.round(rawCoords[i][1] * 10000) / 10000,
      ]);
    }
    const last = rawCoords[rawCoords.length - 1];
    if (sampled[sampled.length - 1][0] !== Math.round(last[0] * 10000) / 10000) {
      sampled.push([Math.round(last[0] * 10000) / 10000, Math.round(last[1] * 10000) / 10000]);
    }
    return {
      km: Math.round((route.distance / 1000) * 10) / 10,
      coords: sampled,
    };
  } catch {
    return { km: null, coords: waypoints };
  }
}

async function main() {
  console.log('=== Construyendo Base Nacional de Transporte e Infraestructura (Fase 13) ===');
  const idxDir = cargarIndiceDirectorio();

  const registros: RegistroInfraestructuraTransporte[] = [];
  let seq = 1;
  let duplicadosDetectados = 0;
  let descartadosSinNombre = 0;
  let vinculadosDirectorio = 0;

  // Deduplicador espacial + semántico por categoría
  const existeDuplicado = (
    categoria: string,
    nombre: string,
    lat: number | null,
    lng: number | null,
    radioKm = 0.4
  ): boolean => {
    const norm = normalizarTexto(nombre);
    for (const r of registros) {
      if (r.categoria_id !== categoria) continue;
      if (lat !== null && lng !== null && r.latitud !== null && r.longitud !== null) {
        const d = calcularDistanciaKm(lat, lng, r.latitud, r.longitud);
        if (d <= radioKm && (normalizarTexto(r.nombre) === norm || d <= 0.12)) {
          return true;
        }
      } else if (normalizarTexto(r.nombre) === norm && norm.length >= 6) {
        return true;
      }
    }
    return false;
  };

  const agregarRegistro = (reg: Omit<RegistroInfraestructuraTransporte, 'id'>): boolean => {
    if (existeDuplicado(reg.categoria_id, reg.nombre, reg.latitud, reg.longitud, reg.categoria_id === 'aeropuertos' ? 1.5 : 0.35)) {
      duplicadosDetectados++;
      return false;
    }
    if (reg.directorio_establecimiento_id) vinculadosDirectorio++;
    registros.push({
      ...(reg as any),
      id: `trn-${String(seq++).padStart(6, '0')}`,
    });
    return true;
  };

  // =========================================================================
  // 1. AEROPUERTOS — OurAirports (Public Domain) + Pistas Técnicas
  // =========================================================================
  const runwaysByAirportRef = new Map<string, PistaAeronautica[]>();
  const rwLines = fs.readFileSync(path.join(SRC_DIR, 'ourairports_runways.csv'), 'utf8').split(/\r?\n/);
  for (let i = 1; i < rwLines.length; i++) {
    if (!rwLines[i].trim()) continue;
    const cols = parseCsvLine(rwLines[i]);
    const airportRef = cols[1];
    if (!airportRef) continue;
    const lenFt = Number(cols[3]);
    const widFt = Number(cols[4]);
    const pista: PistaAeronautica = {
      identificador: [limpiarCadena(cols[8]), limpiarCadena(cols[14])].filter(Boolean).join('/') || null,
      longitud_m: Number.isFinite(lenFt) && lenFt > 0 ? Math.round(lenFt * 0.3048) : null,
      ancho_m: Number.isFinite(widFt) && widFt > 0 ? Math.round(widFt * 0.3048) : null,
      superficie: limpiarCadena(cols[5]),
      iluminada: cols[6] === '1' ? true : cols[6] === '0' ? false : null,
      cerrada: cols[7] === '1',
    };
    const arr = runwaysByAirportRef.get(airportRef) || [];
    arr.push(pista);
    runwaysByAirportRef.set(airportRef, arr);
  }

  const oaLines = fs.readFileSync(path.join(SRC_DIR, 'ourairports_airports.csv'), 'utf8').split(/\r?\n/);
  let countOurAirports = 0;
  for (let i = 1; i < oaLines.length; i++) {
    const line = oaLines[i];
    if (!line.includes(',"VE",')) continue;
    const c = parseCsvLine(line);
    const oaId = c[0];
    const type = c[2];
    const nombre = limpiarCadena(c[3]);
    if (!nombre) {
      descartadosSinNombre++;
      continue;
    }

    const coords = validarCoordenadasVenezuela(c[4], c[5]);
    const elevFt = Number(c[6]);
    const isoRegion = c[9];
    const munTexto = limpiarCadena(c[10]);
    const scheduled = c[11] === 'yes' ? true : c[11] === 'no' ? false : null;
    const oaci = limpiarCadena(c[12]) || (c[1]?.startsWith('SV') && c[1].length === 4 ? c[1] : null);
    const iata = limpiarCadena(c[13]);
    const web = sanitizarUrl(c[16]);

    const estadoCanId = ISO_REGION_VE[isoRegion] || null;
    const rel = resolverRelacionTerritorial({
      estado_id: estadoCanId,
      municipio_texto: munTexto,
    });

    let subcategoria = 'aerodromo';
    if (type === 'heliport') subcategoria = 'helipuerto';
    else if (type === 'large_airport' || (oaci && OACI_INTERNACIONALES_VE.has(oaci))) subcategoria = 'aeropuerto_internacional';
    else if (type === 'medium_airport' || iata) subcategoria = 'aeropuerto_nacional';
    else if (type === 'closed') subcategoria = 'instalacion_aeronautica';

    const pistas = runwaysByAirportRef.get(oaId) || [];
    const dirLink = idxDir.buscarVinculo(nombre, rel.estado_id, coords.latitud, coords.longitud);

    const aero: Omit<Aeropuerto, 'id'> = {
      nombre,
      nombre_alternativo: limpiarCadena(c[18]),
      categoria_id: 'aeropuertos',
      subcategoria_id: subcategoria,
      capa_mapa: 'aeropuertos',
      descripcion:
        pistas.length > 0
          ? `Instalación aeronáutica con ${pistas.length} pista(s) documentada(s) en catálogo técnico abierto.`
          : 'Instalación aeronáutica registrada en catálogo geográfico abierto (operatividad sujeta a verificación oficial INAC/NOTAM).',
      direccion: null,
      estado_id: rel.estado_id,
      municipio_id: rel.municipio_id,
      parroquia_id: rel.parroquia_id,
      ciudad_localidad: munTexto,
      codigo_postal: null,
      ubicacion_revision: !rel.estado_id,
      latitud: coords.latitud,
      longitud: coords.longitud,
      operador: null,
      pagina_web: web,
      estado_operativo: type === 'closed' ? 'cerrado_inactivo' : 'cartografiado_no_verificado',
      fuente_id: 'ourairports_public_domain',
      url_procedencia: `https://ourairports.com/airports/${encodeURIComponent(c[1])}/`,
      licencia: 'Public Domain (CC0)',
      fecha_actualizacion: '2026-11-24',
      directorio_establecimiento_id: dirLink,
      codigo_iata: iata,
      codigo_oaci: oaci,
      elevacion_pies: Number.isFinite(elevFt) ? Math.round(elevFt) : null,
      servicio_comercial_regular: scheduled,
      pistas,
    };

    if (agregarRegistro(aero)) countOurAirports++;
  }
  console.log('1. OurAirports VE incorporados:', countOurAirports);

  // =========================================================================
  // 2. HOTOSM AEROPUERTOS Y HELIPUERTOS (Complemento deduplicado ODbL)
  // =========================================================================
  const hotAir = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'airports.geojson'), 'utf8'));
  let countHotAir = 0;
  for (const f of hotAir.features || []) {
    const p = f.properties || {};
    const nombre = limpiarCadena(p.name_es) || limpiarCadena(p.name) || limpiarCadena(p.name_en);
    if (!nombre) {
      descartadosSinNombre++;
      continue;
    }
    const aeroway = String(p.aeroway || '').toLowerCase();
    if (!['aerodrome', 'helipad', 'heliport', 'terminal', 'airstrip'].includes(aeroway)) continue;

    const center = extractCenter(f.geometry);
    const coords = validarCoordenadasVenezuela(center.lat, center.lng);
    const rel = resolverRelacionTerritorial({
      estado_texto: limpiarCadena(p.adm1_name),
      municipio_texto: limpiarCadena(p.adm2_name),
      parroquia_texto: limpiarCadena(p.adm3_name),
    });

    const sub = aeroway === 'helipad' || aeroway === 'heliport' || /\bhelipuerto\b/i.test(nombre)
      ? 'helipuerto'
      : /\binternacional\b/i.test(nombre)
      ? 'aeropuerto_internacional'
      : /\baeropuerto\b/i.test(nombre)
      ? 'aeropuerto_nacional'
      : 'aerodromo';

    const idExt = limpiarCadena(p.id);
    const aero: Omit<Aeropuerto, 'id'> = {
      nombre,
      nombre_alternativo: null,
      categoria_id: 'aeropuertos',
      subcategoria_id: sub,
      capa_mapa: 'aeropuertos',
      descripcion: 'Instalación aeronáutica cartografiada en OpenStreetMap (operatividad no confirmada por autoridad aeronáutica).',
      direccion: limpiarCadena(p.addr_full),
      estado_id: rel.estado_id,
      municipio_id: rel.municipio_id,
      parroquia_id: rel.parroquia_id,
      ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
      codigo_postal: null,
      ubicacion_revision: rel.ubicacion_revision,
      latitud: coords.latitud,
      longitud: coords.longitud,
      operador: null,
      pagina_web: null,
      estado_operativo: 'cartografiado_no_verificado',
      fuente_id: 'hotosm_ven_transport',
      url_procedencia: idExt ? `https://www.openstreetmap.org/${idExt}` : null,
      licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
      fecha_actualizacion: '2026-11-03',
      directorio_establecimiento_id: idxDir.buscarVinculo(nombre, rel.estado_id, coords.latitud, coords.longitud),
      codigo_iata: null,
      codigo_oaci: null,
      elevacion_pies: null,
      servicio_comercial_regular: null,
      pistas: [],
    };
    if (agregarRegistro(aero)) countHotAir++;
  }
  console.log('2. HOTOSM Aeropuertos/Helipuertos complementarios:', countHotAir);

  // =========================================================================
  // 3. PUERTOS Y TRANSPORTE ACUÁTICO (HOTOSM sea_ports + POI ferry_terminal + Wikidata)
  // =========================================================================
  const seaPorts = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'sea_ports.geojson'), 'utf8'));
  let countPuertos = 0;
  for (const f of seaPorts.features || []) {
    const p = f.properties || {};
    const nombre = limpiarCadena(p.name_es) || limpiarCadena(p.name) || limpiarCadena(p.name_en);
    if (!nombre) {
      descartadosSinNombre++;
      continue;
    }
    const center = extractCenter(f.geometry);
    const coords = validarCoordenadasVenezuela(center.lat, center.lng);
    const rel = resolverRelacionTerritorial({
      estado_texto: limpiarCadena(p.adm1_name),
      municipio_texto: limpiarCadena(p.adm2_name),
      parroquia_texto: limpiarCadena(p.adm3_name),
    });

    const cuenca = inferirCuencaAcuatica(rel.estado_id, coords.latitud, coords.longitud, nombre);
    const n = normalizarTexto(nombre);
    const amenity = String(p.amenity || '').toLowerCase();
    let sub = 'puerto_maritimo';
    let tipoNav: Puerto['tipo_navegacion'] = 'maritimo';
    if (amenity === 'ferry_terminal' || /\b(ferry|terminal maritimo|terminal acuatico|embarcadero|chalana|lancha)\b/.test(n)) {
      sub = 'terminal_acuatico_pasajeros';
      tipoNav = cuenca === 'region_insular' ? 'insular' : cuenca === 'rio_orinoco' || cuenca === 'delta_orinoco' ? 'fluvial' : 'maritimo';
    } else if (cuenca === 'lago_maracaibo') {
      sub = 'puerto_lacustre';
      tipoNav = 'lacustre';
    } else if (cuenca === 'rio_orinoco' || cuenca === 'delta_orinoco') {
      sub = 'puerto_fluvial';
      tipoNav = 'fluvial';
    } else if (/\b(pesquer|marina|club nautico)\b/.test(n)) {
      sub = 'instalacion_pesquera';
    } else if (/\bmuelle\b/.test(n)) {
      sub = 'muelle_embarcadero';
    }

    const idExt = limpiarCadena(p.id);
    const puerto: Omit<Puerto, 'id'> = {
      nombre,
      nombre_alternativo: null,
      categoria_id: 'puertos',
      subcategoria_id: sub,
      capa_mapa: 'puertos',
      descripcion: `Instalación acuática en la cuenca ${cuenca.replace(/_/g, ' ')}.`,
      direccion: limpiarCadena(p.addr_full),
      estado_id: rel.estado_id,
      municipio_id: rel.municipio_id,
      parroquia_id: rel.parroquia_id,
      ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
      codigo_postal: null,
      ubicacion_revision: rel.ubicacion_revision,
      latitud: coords.latitud,
      longitud: coords.longitud,
      operador: /\bbolipuertos\b/.test(n) ? 'Bolivariana de Puertos (Bolipuertos)' : null,
      pagina_web: null,
      estado_operativo: 'cartografiado_no_verificado',
      fuente_id: 'hotosm_ven_transport',
      url_procedencia: idExt ? `https://www.openstreetmap.org/${idExt}` : null,
      licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
      fecha_actualizacion: '2026-11-03',
      directorio_establecimiento_id: idxDir.buscarVinculo(nombre, rel.estado_id, coords.latitud, coords.longitud),
      cuenca_sistema: cuenca,
      codigo_unlocode: null,
      tipo_navegacion: tipoNav,
      caracteristicas_tecnicas: null,
    };
    if (agregarRegistro(puerto)) countPuertos++;
  }

  // =========================================================================
  // 4. TRANSPORTE TERRESTRE — HOTOSM Railways (Metro, IFE, Teleféricos)
  // =========================================================================
  const railGeo = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'railways.geojson'), 'utf8'));
  let countRail = 0;
  for (const f of railGeo.features || []) {
    const p = f.properties || {};
    const nombre = limpiarCadena(p.name_es) || limpiarCadena(p.name) || limpiarCadena(p.name_en);
    if (!nombre) {
      descartadosSinNombre++;
      continue;
    }
    const railwayTag = String(p.railway || '').toLowerCase();
    if (!['station', 'halt', 'subway_entrance', 'tram_stop', 'stop'].includes(railwayTag)) continue;

    const center = extractCenter(f.geometry);
    const coords = validarCoordenadasVenezuela(center.lat, center.lng);
    const rel = resolverRelacionTerritorial({
      estado_texto: limpiarCadena(p.adm1_name),
      municipio_texto: limpiarCadena(p.adm2_name),
      parroquia_texto: limpiarCadena(p.adm3_name),
    });

    const n = normalizarTexto(nombre);
    const esMetro =
      ['distrito-capital', 'miranda', 'carabobo', 'zulia'].includes(rel.estado_id || '') &&
      !/\b(ife|ferrocarril|charallave|cua|barquisimeto|yaritagua|acarigua|chivacoa|san felipe)\b/.test(n);

    const sistema = esMetro
      ? rel.estado_id === 'zulia'
        ? 'Metro de Maracaibo'
        : rel.estado_id === 'carabobo'
        ? 'Metro de Valencia'
        : rel.municipio_id === 'mi-guaicaipuro'
        ? 'Metro Los Teques'
        : 'Metro de Caracas'
      : 'Sistema Ferroviario Nacional (IFE)';

    const idExt = limpiarCadena(p.id);
    const term: Omit<TerminalTransporte, 'id'> = {
      nombre,
      nombre_alternativo: null,
      categoria_id: 'transporte_terrestre',
      subcategoria_id: esMetro ? 'estacion_metro' : 'estacion_ferroviaria',
      capa_mapa: 'terminales',
      descripcion: `Estación cartografiada perteneciente a ${sistema}.`,
      direccion: limpiarCadena(p.addr_full),
      estado_id: rel.estado_id,
      municipio_id: rel.municipio_id,
      parroquia_id: rel.parroquia_id,
      ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
      codigo_postal: null,
      ubicacion_revision: rel.ubicacion_revision,
      latitud: coords.latitud,
      longitud: coords.longitud,
      operador: sistema,
      pagina_web: null,
      estado_operativo: 'cartografiado_no_verificado',
      fuente_id: 'hotosm_ven_transport',
      url_procedencia: idExt ? `https://www.openstreetmap.org/${idExt}` : null,
      licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
      fecha_actualizacion: '2026-11-03',
      directorio_establecimiento_id: idxDir.buscarVinculo(nombre, rel.estado_id, coords.latitud, coords.longitud),
      sistema_transporte: sistema,
      red_linea: null,
      es_interurbano: !esMetro,
      es_ferroviario: true,
      operadores_registrados: [],
      horarios_verificados: null,
      tarifas_verificadas: null,
    };
    if (agregarRegistro(term)) countRail++;
  }
  console.log('3. HOTOSM Estaciones Metro / Ferroviarias:', countRail);

  // =========================================================================
  // 5. HOTOSM POI — Terminales de Autobuses, Ferry, Combustible, GNV, Carga Eléctrica, Estacionamientos
  // =========================================================================
  const poiGeo = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'points_of_interest.geojson'), 'utf8'));
  let countBus = 0;
  let countFuel = 0;
  let countCharging = 0;
  let countParking = 0;
  let countFerryPoi = 0;

  for (const f of poiGeo.features || []) {
    const p = f.properties || {};
    const amenity = String(p.amenity || '').toLowerCase().trim();
    if (!['bus_station', 'ferry_terminal', 'fuel', 'charging_station', 'parking'].includes(amenity)) continue;

    const nombre = limpiarCadena(p.name_es) || limpiarCadena(p.name) || limpiarCadena(p.name_en);
    if (!nombre) {
      descartadosSinNombre++;
      continue;
    }

    const center = extractCenter(f.geometry);
    const coords = validarCoordenadasVenezuela(center.lat, center.lng);
    const rel = resolverRelacionTerritorial({
      estado_texto: limpiarCadena(p.adm1_name),
      municipio_texto: limpiarCadena(p.adm2_name),
      parroquia_texto: limpiarCadena(p.adm3_name),
    });
    const idExt = limpiarCadena(p.id);
    const urlOsm = idExt ? `https://www.openstreetmap.org/${idExt}` : null;
    const dirLink = idxDir.buscarVinculo(nombre, rel.estado_id, coords.latitud, coords.longitud);
    const n = normalizarTexto(nombre);

    if (amenity === 'bus_station') {
      const esInterurbano = /\b(terminal|bandera|oriente|big low|pasajeros|interurbano|central)\b/.test(n);
      const esBrt = /\b(trolmerida|transbarca|transmiranda|busccs|buscaracas|metrobus|trolebus|transbolivar|transaragua)\b/.test(n);
      const term: Omit<TerminalTransporte, 'id'> = {
        nombre,
        nombre_alternativo: null,
        categoria_id: 'transporte_terrestre',
        subcategoria_id: esBrt
          ? 'transporte_masivo'
          : esInterurbano
          ? 'terminal_interurbano'
          : 'terminal_suburbano',
        capa_mapa: 'terminales',
        descripcion: 'Terminal o estación de transporte terrestre cartografiada en OpenStreetMap.',
        direccion: limpiarCadena(p.addr_full),
        estado_id: rel.estado_id,
        municipio_id: rel.municipio_id,
        parroquia_id: rel.parroquia_id,
        ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
        codigo_postal: null,
        ubicacion_revision: rel.ubicacion_revision,
        latitud: coords.latitud,
        longitud: coords.longitud,
        operador: null,
        pagina_web: null,
        estado_operativo: 'cartografiado_no_verificado',
        fuente_id: 'hotosm_ven_transport',
        url_procedencia: urlOsm,
        licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
        fecha_actualizacion: '2026-11-03',
        directorio_establecimiento_id: dirLink,
        sistema_transporte: esBrt ? 'Sistema de Transporte Masivo Superficial' : 'Red de Terminales Terrestres',
        red_linea: null,
        es_interurbano: esInterurbano,
        es_ferroviario: false,
        operadores_registrados: [],
        horarios_verificados: null,
        tarifas_verificadas: null,
      };
      if (agregarRegistro(term)) countBus++;
    } else if (amenity === 'ferry_terminal') {
      const cuenca = inferirCuencaAcuatica(rel.estado_id, coords.latitud, coords.longitud, nombre);
      const puerto: Omit<Puerto, 'id'> = {
        nombre,
        nombre_alternativo: null,
        categoria_id: 'puertos',
        subcategoria_id: 'terminal_acuatico_pasajeros',
        capa_mapa: 'puertos',
        descripcion: `Terminal acuático / embarcadero de pasajeros en cuenca ${cuenca.replace(/_/g, ' ')}.`,
        direccion: limpiarCadena(p.addr_full),
        estado_id: rel.estado_id,
        municipio_id: rel.municipio_id,
        parroquia_id: rel.parroquia_id,
        ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
        codigo_postal: null,
        ubicacion_revision: rel.ubicacion_revision,
        latitud: coords.latitud,
        longitud: coords.longitud,
        operador: null,
        pagina_web: null,
        estado_operativo: 'cartografiado_no_verificado',
        fuente_id: 'hotosm_ven_transport',
        url_procedencia: urlOsm,
        licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
        fecha_actualizacion: '2026-11-03',
        directorio_establecimiento_id: dirLink,
        cuenca_sistema: cuenca,
        codigo_unlocode: null,
        tipo_navegacion: cuenca === 'region_insular' ? 'insular' : cuenca === 'rio_orinoco' || cuenca === 'delta_orinoco' ? 'fluvial' : 'maritimo',
        caracteristicas_tecnicas: null,
      };
      if (agregarRegistro(puerto)) countFerryPoi++;
    } else if (amenity === 'fuel' || amenity === 'charging_station') {
      const esGnv = /\b(gnv|gas vehicular|autogas|gas natural)\b/.test(n);
      const sub = amenity === 'charging_station' ? 'carga_electrica' : esGnv ? 'gas_vehicular' : 'estacion_combustible';
      const est: Omit<EstacionMovilidad, 'id'> = {
        nombre,
        nombre_alternativo: null,
        categoria_id: 'estaciones_movilidad',
        subcategoria_id: sub,
        capa_mapa: 'estaciones_servicio',
        descripcion:
          'Punto de movilidad cartografiado en OpenStreetMap. No incluye confirmación de disponibilidad de combustible ni despacho en tiempo real.',
        direccion: limpiarCadena(p.addr_full),
        estado_id: rel.estado_id,
        municipio_id: rel.municipio_id,
        parroquia_id: rel.parroquia_id,
        ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
        codigo_postal: null,
        ubicacion_revision: rel.ubicacion_revision,
        latitud: coords.latitud,
        longitud: coords.longitud,
        operador: /\bpdv\b/.test(n) ? 'PDV' : /\btexaco\b/.test(n) ? 'Texaco' : null,
        pagina_web: null,
        estado_operativo: 'cartografiado_no_verificado',
        fuente_id: 'hotosm_ven_transport',
        url_procedencia: urlOsm,
        licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
        fecha_actualizacion: '2026-11-03',
        directorio_establecimiento_id: dirLink,
        marca_bandera: /\bpdv\b/.test(n) ? 'PDV' : null,
        combustibles_reportados: amenity === 'charging_station' ? ['Carga eléctrica'] : esGnv ? ['GNV'] : [],
        disponibilidad_tiempo_real_confirmada: false,
      };
      if (agregarRegistro(est)) {
        if (amenity === 'charging_station') countCharging++;
        else countFuel++;
      }
    } else if (amenity === 'parking') {
      // Incorporar solo estacionamientos públicos con nombre descriptivo claro (evitar ruido "Parking" genérico)
      if (nombre.length < 6 || /^(parking|estacionamiento)$/i.test(nombre)) continue;
      if (!/\b(publico|estacionamiento|terminal|aeropuerto|centro|plaza|parque|mercado)\b/.test(n)) continue;
      const est: Omit<EstacionMovilidad, 'id'> = {
        nombre,
        nombre_alternativo: null,
        categoria_id: 'estaciones_movilidad',
        subcategoria_id: 'estacionamiento_publico',
        capa_mapa: 'estaciones_servicio',
        descripcion: 'Estacionamiento público cartografiado en OpenStreetMap.',
        direccion: limpiarCadena(p.addr_full),
        estado_id: rel.estado_id,
        municipio_id: rel.municipio_id,
        parroquia_id: rel.parroquia_id,
        ciudad_localidad: limpiarCadena(p.addr_city) || limpiarCadena(p.adm3_name),
        codigo_postal: null,
        ubicacion_revision: rel.ubicacion_revision,
        latitud: coords.latitud,
        longitud: coords.longitud,
        operador: null,
        pagina_web: null,
        estado_operativo: 'cartografiado_no_verificado',
        fuente_id: 'hotosm_ven_transport',
        url_procedencia: urlOsm,
        licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
        fecha_actualizacion: '2026-11-03',
        directorio_establecimiento_id: dirLink,
        marca_bandera: null,
        combustibles_reportados: [],
        disponibilidad_tiempo_real_confirmada: false,
      };
      if (agregarRegistro(est)) countParking++;
    }
  }
  console.log('4. HOTOSM POI Movilidad:', { countBus, countFerryPoi, countPuertos, countFuel, countCharging, countParking });

  // =========================================================================
  // 6. WIKIDATA CC0 — Puentes, Túneles, Autopistas, Carreteras, Puertos y Estaciones
  // =========================================================================
  const wikiFile = path.join(SRC_DIR, 'wikidata_transporte.json');
  let countWiki = 0;
  if (fs.existsSync(wikiFile)) {
    const wikiRaw = JSON.parse(fs.readFileSync(wikiFile, 'utf8'));
    for (const row of wikiRaw?.results?.bindings || []) {
      const nombre = limpiarCadena(row.itemLabel?.value);
      if (!nombre || /^Q\d+$/.test(nombre)) continue;
      const tipo = String(row.tipoLabel?.value || '');
      const adminTxt = limpiarCadena(row.adminLabel?.value);
      const web = sanitizarUrl(row.website?.value);

      let lat: number | null = null;
      let lng: number | null = null;
      const m = (row.coord?.value || '').match(/Point\(([-\d.]+)\s+([-\d.]+)\)/);
      if (m) {
        const v = validarCoordenadasVenezuela(Number(m[2]), Number(m[1]));
        lat = v.latitud;
        lng = v.longitud;
      }

      const rel = resolverRelacionTerritorial({
        estado_texto: adminTxt,
        municipio_texto: adminTxt,
      });

      if (['puente', 'tunel', 'autopista', 'carretera', 'paso_fronterizo'].includes(tipo)) {
        const subMap: Record<string, string> = {
          puente: 'puente',
          tunel: 'tunel',
          autopista: 'autopista',
          carretera: 'troncal_nacional',
          paso_fronterizo: 'paso_fronterizo',
        };
        const vial: Omit<InfraestructuraVial, 'id'> = {
          nombre,
          nombre_alternativo: null,
          categoria_id: 'infraestructura_vial',
          subcategoria_id: subMap[tipo] || 'troncal_nacional',
          capa_mapa: tipo === 'puente' || tipo === 'tunel' ? 'puentes_tuneles' : 'carreteras',
          descripcion: 'Infraestructura vial registrada en Wikidata (la transitabilidad actual debe confirmarse con autoridades viales).',
          direccion: null,
          estado_id: rel.estado_id,
          municipio_id: rel.municipio_id,
          parroquia_id: rel.parroquia_id,
          ciudad_localidad: adminTxt,
          codigo_postal: null,
          ubicacion_revision: !rel.estado_id,
          latitud: lat,
          longitud: lng,
          operador: null,
          pagina_web: web,
          estado_operativo: 'cartografiado_no_verificado',
          fuente_id: 'wikidata_transporte_cc0',
          url_procedencia: row.item?.value || 'https://www.wikidata.org/',
          licencia: 'Creative Commons CC0 1.0',
          fecha_actualizacion: '2026-11-24',
          directorio_establecimiento_id: null,
          codigo_via: null,
          tipo_via: subMap[tipo] || 'troncal_nacional',
          longitud_km: null,
          estados_conectados: rel.estado_id ? [rel.estado_id] : [],
          municipios_atravesados: rel.municipio_id ? [rel.municipio_id] : [],
          superficie: null,
          restricciones: null,
          estado_conservacion: null,
          transitabilidad_confirmada: false,
        };
        if (agregarRegistro(vial)) countWiki++;
      } else if (tipo === 'puerto') {
        const cuenca = inferirCuencaAcuatica(rel.estado_id, lat, lng, nombre);
        const puerto: Omit<Puerto, 'id'> = {
          nombre,
          nombre_alternativo: null,
          categoria_id: 'puertos',
          subcategoria_id:
            cuenca === 'lago_maracaibo'
              ? 'puerto_lacustre'
              : cuenca === 'rio_orinoco' || cuenca === 'delta_orinoco'
              ? 'puerto_fluvial'
              : 'puerto_maritimo',
          capa_mapa: 'puertos',
          descripcion: `Instalación portuaria documentada en Wikidata (${cuenca.replace(/_/g, ' ')}).`,
          direccion: null,
          estado_id: rel.estado_id,
          municipio_id: rel.municipio_id,
          parroquia_id: rel.parroquia_id,
          ciudad_localidad: adminTxt,
          codigo_postal: null,
          ubicacion_revision: !rel.estado_id,
          latitud: lat,
          longitud: lng,
          operador: null,
          pagina_web: web,
          estado_operativo: 'cartografiado_no_verificado',
          fuente_id: 'wikidata_transporte_cc0',
          url_procedencia: row.item?.value || 'https://www.wikidata.org/',
          licencia: 'Creative Commons CC0 1.0',
          fecha_actualizacion: '2026-11-24',
          directorio_establecimiento_id: idxDir.buscarVinculo(nombre, rel.estado_id, lat, lng),
          cuenca_sistema: cuenca,
          codigo_unlocode: null,
          tipo_navegacion:
            cuenca === 'lago_maracaibo'
              ? 'lacustre'
              : cuenca === 'rio_orinoco' || cuenca === 'delta_orinoco'
              ? 'fluvial'
              : cuenca === 'region_insular'
              ? 'insular'
              : 'maritimo',
          caracteristicas_tecnicas: null,
        };
        if (agregarRegistro(puerto)) countWiki++;
      } else if (tipo === 'estacion_metro' || tipo === 'estacion_ferroviaria') {
        const term: Omit<TerminalTransporte, 'id'> = {
          nombre,
          nombre_alternativo: null,
          categoria_id: 'transporte_terrestre',
          subcategoria_id: tipo,
          capa_mapa: 'terminales',
          descripcion: 'Estación de transporte ferroviario o metropolitano documentada en Wikidata.',
          direccion: null,
          estado_id: rel.estado_id,
          municipio_id: rel.municipio_id,
          parroquia_id: rel.parroquia_id,
          ciudad_localidad: adminTxt,
          codigo_postal: null,
          ubicacion_revision: !rel.estado_id,
          latitud: lat,
          longitud: lng,
          operador: null,
          pagina_web: web,
          estado_operativo: 'cartografiado_no_verificado',
          fuente_id: 'wikidata_transporte_cc0',
          url_procedencia: row.item?.value || 'https://www.wikidata.org/',
          licencia: 'Creative Commons CC0 1.0',
          fecha_actualizacion: '2026-11-24',
          directorio_establecimiento_id: idxDir.buscarVinculo(nombre, rel.estado_id, lat, lng),
          sistema_transporte: tipo === 'estacion_metro' ? 'Sistema Metro' : 'Sistema Ferroviario',
          red_linea: null,
          es_interurbano: tipo === 'estacion_ferroviaria',
          es_ferroviario: true,
          operadores_registrados: [],
          horarios_verificados: null,
          tarifas_verificadas: null,
        };
        if (agregarRegistro(term)) countWiki++;
      }
    }
  }
  console.log('5. Wikidata CC0 complementarios:', countWiki);

  // =========================================================================
  // 7. CORREDORES VIALES NACIONALES CON GEOMETRÍA REAL OSRM / OSM
  // =========================================================================
  const rutas: RutaTransporte[] = [];
  for (let i = 0; i < DEFINICION_CORREDORES.length; i++) {
    const def = DEFINICION_CORREDORES[i];
    const osrmGeom = await obtenerGeometriaOsrm(def.waypoints);
    const mid = osrmGeom.coords[Math.floor(osrmGeom.coords.length / 2)] || def.waypoints[0];

    rutas.push({
      id: `ruta-${String(i + 1).padStart(3, '0')}`,
      codigo: def.codigo,
      nombre: def.nombre,
      modalidad: def.modalidad,
      origen_nombre: def.origen_nombre,
      origen_estado_id: def.origen_estado_id,
      destino_nombre: def.destino_nombre,
      destino_estado_id: def.destino_estado_id,
      estados_recorridos: def.estados_recorridos,
      longitud_referencial_km: osrmGeom.km,
      geometria_linea: osrmGeom.coords,
      descripcion: def.descripcion,
      estado_operativo: 'cartografiado_no_verificado',
      fuente_id: 'osrm_public_router',
      licencia: 'ODbL 1.0 — OpenStreetMap / OSRM',
      fecha_actualizacion: '2026-11-24',
      horarios_verificados: null,
      frecuencias_verificadas: null,
      tarifas_verificadas: null,
    });

    // También registrar el corredor como entidad InfraestructuraVial consultable en filtros y mapa
    const vialCorr: Omit<InfraestructuraVial, 'id'> = {
      nombre: def.nombre,
      nombre_alternativo: def.codigo,
      categoria_id: 'infraestructura_vial',
      subcategoria_id: def.codigo.startsWith('A') ? 'autopista' : 'troncal_nacional',
      capa_mapa: 'carreteras',
      descripcion: `${def.descripcion} Geometría y longitud calculadas sobre la red vial abierta OpenStreetMap (la transitabilidad actual debe confirmarse localmente).`,
      direccion: null,
      estado_id: def.origen_estado_id,
      municipio_id: null,
      parroquia_id: null,
      ciudad_localidad: `${def.origen_nombre} – ${def.destino_nombre}`,
      codigo_postal: null,
      ubicacion_revision: false,
      latitud: mid[1],
      longitud: mid[0],
      operador: null,
      pagina_web: null,
      estado_operativo: 'cartografiado_no_verificado',
      fuente_id: 'hotosm_ven_roads',
      url_procedencia: 'https://www.openstreetmap.org/',
      licencia: 'ODbL 1.0 — © Colaboradores de OpenStreetMap',
      fecha_actualizacion: '2026-11-24',
      directorio_establecimiento_id: null,
      codigo_via: def.codigo,
      tipo_via: def.codigo.startsWith('A') ? 'autopista' : 'troncal_nacional',
      longitud_km: osrmGeom.km,
      estados_conectados: def.estados_recorridos,
      municipios_atravesados: [],
      geometria_linea: osrmGeom.coords,
      superficie: null,
      restricciones: null,
      estado_conservacion: null,
      transitabilidad_confirmada: false,
    };
    agregarRegistro(vialCorr);
  }
  console.log('6. Corredores viales nacionales con geometría OSRM/OSM:', rutas.length);

  // =========================================================================
  // 8. CONEXIONES TERRITORIALES ENTRE LAS 25 ENTIDADES (Derivadas de datos reales)
  // =========================================================================
  const conexiones: ConexionTerritorial[] = [];
  let conSeq = 1;
  for (const r of rutas) {
    const estOri = ESTADOS_VENEZUELA.find((e) => e.id === r.origen_estado_id);
    const estDes = ESTADOS_VENEZUELA.find((e) => e.id === r.destino_estado_id);
    if (!estOri || !estDes) continue;
    const distRecta = Math.round(calcularDistanciaKm(estOri.latitud, estOri.longitud, estDes.latitud, estDes.longitud) * 10) / 10;

    const tieneAeroOri = registros.some((x) => x.categoria_id === 'aeropuertos' && x.estado_id === estOri.id);
    const tieneAeroDes = registros.some((x) => x.categoria_id === 'aeropuertos' && x.estado_id === estDes.id);
    const tienePuertoOri = registros.some((x) => x.categoria_id === 'puertos' && x.estado_id === estOri.id);
    const tienePuertoDes = registros.some((x) => x.categoria_id === 'puertos' && x.estado_id === estDes.id);

    const mods: ConexionTerritorial['modalidades_disponibles'] = ['vial'];
    if (tieneAeroOri && tieneAeroDes) mods.push('aerea');
    if (tienePuertoOri && tienePuertoDes) {
      mods.push(estDes.id === 'bolivar' || estDes.id === 'amazonas' || estDes.id === 'delta-amacuro' ? 'fluvial' : 'maritima');
    }

    conexiones.push({
      id: `con-${String(conSeq++).padStart(3, '0')}`,
      origen_estado_id: r.origen_estado_id,
      destino_estado_id: r.destino_estado_id,
      distancia_recta_km: distRecta,
      corredores_asociados: [r.codigo],
      modalidades_disponibles: mods,
    });
  }

  const totalGeorref = registros.filter((r) => r.latitud !== null && r.longitud !== null).length;
  const entidadesConDatos = new Set(registros.map((r) => r.estado_id).filter(Boolean)).size;

  const dbFile: TransporteDbFile = {
    meta: {
      version: '13.0.0',
      generado_en: new Date().toISOString(),
      total_registros: registros.length,
      total_georreferenciados: totalGeorref,
      total_rutas_corredores: rutas.length,
      total_vinculados_directorio: vinculadosDirectorio,
      duplicados_detectados: duplicadosDetectados,
      registros_descartados_sin_nombre: descartadosSinNombre,
      entidades_con_datos: entidadesConDatos,
    },
    registros,
    rutas,
    conexiones,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(dbFile), 'utf8');

  const sizeMb = (fs.statSync(OUT_FILE).size / (1024 * 1024)).toFixed(2);
  console.log('=== Base Nacional de Transporte generada exitosamente ===');
  console.log('Archivo:', OUT_FILE, `(${sizeMb} MB)`);
  console.log('Meta:', dbFile.meta);

  const porCat: Record<string, number> = {};
  const porEst: Record<string, number> = {};
  for (const r of registros) {
    porCat[r.categoria_id] = (porCat[r.categoria_id] || 0) + 1;
    const ek = r.estado_id || 'pendiente_revision';
    porEst[ek] = (porEst[ek] || 0) + 1;
  }
  console.log('Por categoría:', porCat);
  console.log('Por estado:', Object.entries(porEst).sort((a, b) => b[1] - a[1]));
}

main().catch((err) => {
  console.error('Error construyendo base de transporte:', err);
  process.exit(1);
});
