/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Servicio Centralizado de Códigos Postales de Venezuela
 * Fuente: IPOSTEL (Instituto Postal Telegráfico de Venezuela) recopilado por MadGeoTools
 * 
 * Conforme a la Directriz Obligatoria de Arquitectura:
 * - NO crea un segundo explorador territorial ni base paralela.
 * - Conecta mediante adaptadores compatibles con la jerarquía territorial de Venezuela Explora.
 * - Modela el código postal como string de 4 dígitos preservando ceros iniciales.
 * - Registra la fuente oficial, licencia GPLv3 y advertencia legal de zonificación referencial.
 */

import fs from 'fs';
import path from 'path';

export interface ZonaMuestra {
  nombre: string;
  municipio: string;
  parroquia: string;
  ciudad: string;
  urbana: boolean;
}

export interface DetalleCodigoPostal {
  codigo_postal: string;
  estado_id: string;
  estado_nombre: string;
  municipios: string[];
  parroquias: string[];
  ciudades: string[];
  zonas_muestra: ZonaMuestra[];
  total_zonas: number;
  zonas_urbanas: number;
  zonas_rurales: number;
  tipo_zona: 'urbana' | 'rural';
  fuente: string;
  fecha_referencia: string;
  estado_validacion: string;
  nota_legal: string;
}

export interface ResultadoBusquedaPostal {
  codigo_postal: string;
  estado_id: string;
  estado_nombre: string;
  municipio_coincidente?: string;
  parroquia_coincidente?: string;
  ciudad?: string;
  zona_coincidente?: string;
  tipo_zona: 'urbana' | 'rural';
  total_zonas: number;
}

interface PostalDatabase {
  meta: {
    total_zonas: number;
    zonas_urbanas: number;
    zonas_rurales: number;
    codigos_postales_unicos: number;
    estados_cubiertos: number;
    fuente_primaria: string;
    compilador_datos: string;
    nota_legal: string;
  };
  codigos: Record<string, DetalleCodigoPostal>;
  por_estado: Record<
    string,
    {
      estado_id: string;
      codigos_postales: string[];
      municipios_map: Record<string, string[]>;
    }
  >;
}

let dbCache: PostalDatabase | null = null;

function loadDatabase(): PostalDatabase {
  if (dbCache) return dbCache;

  const dbPath = path.resolve(process.cwd(), 'server', 'data', 'zonas_postales_db.json');
  if (fs.existsSync(dbPath)) {
    const raw = fs.readFileSync(dbPath, 'utf8');
    dbCache = JSON.parse(raw);
    return dbCache!;
  }

  // Respaldo en caso de que no exista el archivo
  return {
    meta: {
      total_zonas: 0,
      zonas_urbanas: 0,
      zonas_rurales: 0,
      codigos_postales_unicos: 0,
      estados_cubiertos: 0,
      fuente_primaria: 'IPOSTEL',
      compilador_datos: 'MadGeoTools',
      nota_legal: 'Información postal referencial de zonificación de correspondencia.',
    },
    codigos: {},
    por_estado: {},
  };
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Consulta un código postal específico por su texto de 4 dígitos
 */
export function obtenerDetalleCodigoPostal(codigo: string): DetalleCodigoPostal | null {
  const db = loadDatabase();
  const cleanCode = codigo.trim();
  const entry = db.codigos[cleanCode];
  if (!entry) return null;

  return {
    ...entry,
    nota_legal:
      'Información postal referencial de zonificación de correspondencia conforme a la codificación de IPOSTEL. No certifica titularidad ni ubicación física exacta de predios.',
  };
}

/**
 * Obtiene los códigos postales asignados a un estado y opcionalmente a un municipio
 */
export function obtenerCodigosPorEstado(
  estadoId: string,
  municipioNombre?: string
): { estado_id: string; total_codigos: number; codigos: string[] } {
  const db = loadDatabase();
  const cleanEstId = estadoId.toLowerCase().trim();
  const estadoData = db.por_estado[cleanEstId];

  if (!estadoData) {
    return { estado_id: cleanEstId, total_codigos: 0, codigos: [] };
  }

  if (municipioNombre && municipioNombre.trim().length > 0) {
    const munNorm = normalize(municipioNombre);
    const codigosMun = estadoData.municipios_map[munNorm] || [];
    return {
      estado_id: cleanEstId,
      total_codigos: codigosMun.length,
      codigos: codigosMun,
    };
  }

  return {
    estado_id: cleanEstId,
    total_codigos: estadoData.codigos_postales.length,
    codigos: estadoData.codigos_postales,
  };
}

/**
 * Busca zonas postales por código, sector, barrio, ciudad o parroquia
 */
export function buscarZonasPostales(query: string, limite = 25): ResultadoBusquedaPostal[] {
  const db = loadDatabase();
  const q = normalize(query);
  if (!q) return [];

  const resultados: ResultadoBusquedaPostal[] = [];

  // 1. Si es numérico (código postal directo o parcial)
  if (/^\d+$/.test(q)) {
    for (const [cp, item] of Object.entries(db.codigos)) {
      if (cp.includes(q)) {
        resultados.push({
          codigo_postal: cp,
          estado_id: item.estado_id,
          estado_nombre: item.estado_nombre,
          ciudad: item.ciudades[0] || undefined,
          tipo_zona: item.tipo_zona,
          total_zonas: item.total_zonas,
        });
        if (resultados.length >= limite) break;
      }
    }
    return resultados;
  }

  // 2. Búsqueda por texto (nombre de sector, parroquia, municipio, ciudad)
  for (const [cp, item] of Object.entries(db.codigos)) {
    // Coincidencia en ciudades
    const ciudadCoincide = item.ciudades.find((c) => normalize(c).includes(q));
    // Coincidencia en parroquias
    const pqCoincide = item.parroquias.find((p) => normalize(p).includes(q));
    // Coincidencia en municipios
    const munCoincide = item.municipios.find((m) => normalize(m).includes(q));
    // Coincidencia en zonas muestra
    const zonaCoincide = item.zonas_muestra.find((z) => normalize(z.nombre).includes(q));

    if (ciudadCoincide || pqCoincide || munCoincide || zonaCoincide) {
      resultados.push({
        codigo_postal: cp,
        estado_id: item.estado_id,
        estado_nombre: item.estado_nombre,
        municipio_coincidente: munCoincide || item.municipios[0],
        parroquia_coincidente: pqCoincide || item.parroquias[0],
        ciudad: ciudadCoincide || item.ciudades[0],
        zona_coincidente: zonaCoincide?.nombre,
        tipo_zona: item.tipo_zona,
        total_zonas: item.total_zonas,
      });
      if (resultados.length >= limite) break;
    }
  }

  return resultados;
}

/**
 * Retorna las estadísticas y metadatos de cobertura postal
 */
export function obtenerEstadisticasPostales() {
  const db = loadDatabase();
  return db.meta;
}
