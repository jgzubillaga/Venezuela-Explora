/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 12: Motor Centralizado de Importación, Normalización,
 * Vinculación Territorial y Deduplicación del Directorio Nacional de Servicios.
 */

import { ESTADOS_VENEZUELA } from '../../src/data/venezuelaData';
import {
  CategoriaDirectorioId,
  EstablecimientoRegistro,
  EstadoOperativo,
  TipoGestion,
  MAPA_CATEGORIAS,
  MAPA_SUBCATEGORIAS,
} from './directorioTipos';

export interface RegistroEntradaCrudo {
  id_externo?: string | null;
  nombre: string;
  nombre_alternativo?: string | null;
  categoria_id: CategoriaDirectorioId;
  subcategoria_id: string;
  descripcion?: string | null;
  direccion?: string | null;
  estado_texto?: string | null;
  municipio_texto?: string | null;
  parroquia_texto?: string | null;
  estado_id?: string | null;
  municipio_id?: string | null;
  parroquia_id?: string | null;
  ciudad_localidad?: string | null;
  codigo_postal?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  telefono?: string | null;
  telefono_verificado?: boolean;
  correo_institucional?: string | null;
  pagina_web?: string | null;
  horario_atencion?: string | null;
  tipo_gestion?: TipoGestion;
  estado_operativo?: EstadoOperativo;
  fuente_id: string;
  url_procedencia?: string | null;
  fecha_obtencion?: string;
  fecha_ultima_verificacion?: string | null;
}

export interface ResultadoImportacionLote {
  procesados: number;
  incorporados: number;
  actualizados_por_duplicado: number;
  duplicados_omitidos: number;
  descartados_invalidos: number;
  errores: string[];
}

// Límites geográficos de la República Bolivariana de Venezuela (incluyendo territorio insular y Esequibo)
const VE_LAT_MIN = 0.5;
const VE_LAT_MAX = 12.7;
const VE_LNG_MIN = -73.7;
const VE_LNG_MAX = -57.7;

export function normalizarTexto(texto: string | null | undefined): string {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function limpiarCadena(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const trimmed = valor.replace(/\s+/g, ' ').trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'N/A') {
    return null;
  }
  return trimmed;
}

/**
 * Valida URLs para prevenir esquemas inseguros (javascript:, data:, etc.)
 */
export function sanitizarUrl(url: string | null | undefined): string | null {
  const clean = limpiarCadena(url);
  if (!clean) return null;
  const withProto = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validarCoordenadasVenezuela(
  lat: unknown,
  lng: unknown
): { latitud: number | null; longitud: number | null } {
  const latNum = typeof lat === 'number' ? lat : typeof lat === 'string' ? Number(lat) : NaN;
  const lngNum = typeof lng === 'number' ? lng : typeof lng === 'string' ? Number(lng) : NaN;
  if (
    !Number.isFinite(latNum) ||
    !Number.isFinite(lngNum) ||
    latNum < VE_LAT_MIN ||
    latNum > VE_LAT_MAX ||
    lngNum < VE_LNG_MIN ||
    lngNum > VE_LNG_MAX
  ) {
    return { latitud: null, longitud: null };
  }
  return {
    latitud: Math.round(latNum * 100000) / 100000,
    longitud: Math.round(lngNum * 100000) / 100000,
  };
}

export function calcularDistanciaKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Índices territoriales construidos directamente desde el núcleo territorial existente (ESTADOS_VENEZUELA)
const aliasEstado = new Map<string, string>();
const municipiosPorEstado = new Map<string, Array<{ id: string; norm: string; capitalNorm: string }>>();
const parroquiasPorMunicipio = new Map<string, Array<{ id: string; norm: string }>>();

for (const est of ESTADOS_VENEZUELA) {
  aliasEstado.set(normalizarTexto(est.nombre), est.id);
  aliasEstado.set(est.id, est.id);
  if (est.id === 'vargas') {
    aliasEstado.set('vargas', 'vargas');
    aliasEstado.set('estado vargas', 'vargas');
    aliasEstado.set('la guaira', 'vargas');
    aliasEstado.set('la-guaira', 'vargas');
    aliasEstado.set('estado la guaira', 'vargas');
  }
  if (est.id === 'distrito-capital') {
    aliasEstado.set('caracas', 'distrito-capital');
    aliasEstado.set('distrito federal', 'distrito-capital');
    aliasEstado.set('dtto capital', 'distrito-capital');
    aliasEstado.set('capital district', 'distrito-capital');
  }
  if (est.id === 'dependencias-federales') {
    aliasEstado.set('dependencias federales', 'dependencias-federales');
    aliasEstado.set('federal dependencies', 'dependencias-federales');
    aliasEstado.set('los roques', 'dependencias-federales');
  }
  if (est.id === 'anzoategui') {
    aliasEstado.set('anzotegui', 'anzoategui');
  }

  const mList: Array<{ id: string; norm: string; capitalNorm: string }> = [];
  for (const mun of est.municipios) {
    mList.push({
      id: mun.id,
      norm: normalizarTexto(mun.nombre),
      capitalNorm: normalizarTexto(mun.capital),
    });

    const pList: Array<{ id: string; norm: string }> = [];
    for (const pq of mun.parroquias) {
      pList.push({
        id: pq.id,
        norm: normalizarTexto(pq.nombre),
      });
    }
    parroquiasPorMunicipio.set(mun.id, pList);
  }
  municipiosPorEstado.set(est.id, mList);
}

/**
 * Asocia texto administrativo (estado, municipio, parroquia) a los identificadores canónicos
 * de ESTADOS_VENEZUELA sin inventar ni forzar ubicaciones imprecisas.
 */
export function resolverRelacionTerritorial(entrada: {
  estado_id?: string | null;
  municipio_id?: string | null;
  parroquia_id?: string | null;
  estado_texto?: string | null;
  municipio_texto?: string | null;
  parroquia_texto?: string | null;
}): {
  estado_id: string | null;
  municipio_id: string | null;
  parroquia_id: string | null;
  ubicacion_revision: boolean;
} {
  let estado_id: string | null = null;
  if (entrada.estado_id && aliasEstado.has(entrada.estado_id)) {
    estado_id = aliasEstado.get(entrada.estado_id)!;
  } else if (entrada.estado_texto) {
    const normEst = normalizarTexto(entrada.estado_texto).replace(/^estado\s+/, '');
    estado_id = aliasEstado.get(normEst) || null;
  }

  let municipio_id: string | null = null;
  if (estado_id) {
    const muns = municipiosPorEstado.get(estado_id) || [];
    if (entrada.municipio_id && muns.some((m) => m.id === entrada.municipio_id)) {
      municipio_id = entrada.municipio_id;
    } else if (entrada.municipio_texto) {
      const normMun = normalizarTexto(entrada.municipio_texto)
        .replace(/^municipio\s+/, '')
        .replace(/^autonomo\s+/, '')
        .trim();
      const exacto = muns.find((m) => m.norm === normMun || m.capitalNorm === normMun);
      if (exacto) {
        municipio_id = exacto.id;
      } else if (normMun.length >= 4) {
        const parcial = muns.find(
          (m) =>
            m.norm.includes(normMun) ||
            normMun.includes(m.norm) ||
            (m.capitalNorm.length >= 4 && m.capitalNorm.includes(normMun))
        );
        if (parcial) municipio_id = parcial.id;
      }
    }
  }

  let parroquia_id: string | null = null;
  if (municipio_id) {
    const pqs = parroquiasPorMunicipio.get(municipio_id) || [];
    if (entrada.parroquia_id && pqs.some((p) => p.id === entrada.parroquia_id)) {
      parroquia_id = entrada.parroquia_id;
    } else if (entrada.parroquia_texto) {
      const normPq = normalizarTexto(entrada.parroquia_texto)
        .replace(/^parroquia\s+/, '')
        .replace(/^capital\s+/, '')
        .trim();
      const exacto = pqs.find((p) => p.norm === normPq);
      if (exacto) {
        parroquia_id = exacto.id;
      } else if (normPq.length >= 4) {
        const parcial = pqs.find((p) => p.norm.includes(normPq) || normPq.includes(p.norm));
        if (parcial) parroquia_id = parcial.id;
      }
    }
  }

  // Si falta estado o municipio, se marca para revisión en lugar de asignar arbitrariamente
  const ubicacion_revision = !estado_id || !municipio_id;
  return { estado_id, municipio_id, parroquia_id, ubicacion_revision };
}

export function evaluarCamposIncompletos(reg: EstablecimientoRegistro): string[] {
  const faltantes: string[] = [];
  if (!reg.direccion) faltantes.push('direccion');
  if (reg.latitud === null || reg.longitud === null) faltantes.push('coordenadas');
  if (!reg.telefono) faltantes.push('telefono');
  if (!reg.municipio_id) faltantes.push('municipio');
  if (!reg.horario_atencion) faltantes.push('horario_atencion');
  return faltantes;
}

function puntuacionCalidad(reg: EstablecimientoRegistro): number {
  let pts = 0;
  if (reg.latitud !== null && reg.longitud !== null) pts += 3;
  if (reg.direccion) pts += 2;
  if (reg.estado_id) pts += 2;
  if (reg.municipio_id) pts += 2;
  if (reg.parroquia_id) pts += 1;
  if (reg.telefono) pts += 2;
  if (reg.telefono_verificado) pts += 2;
  if (reg.pagina_web) pts += 2;
  if (reg.horario_atencion) pts += 1;
  if (reg.descripcion) pts += 1;
  if (reg.estado_operativo === 'confirmado') pts += 3;
  return pts;
}

/**
 * Fusiona un duplicado sin sobrescribir campos de mayor calidad con datos vacíos/incompletos.
 */
function fusionarRegistros(
  existente: EstablecimientoRegistro,
  entrante: EstablecimientoRegistro,
  idExternoEntrante?: string | null
): EstablecimientoRegistro {
  const ganadorBase = puntuacionCalidad(entrante) > puntuacionCalidad(existente) ? entrante : existente;
  const complemento = ganadorBase === entrante ? existente : entrante;

  const fusionado: EstablecimientoRegistro = {
    ...ganadorBase,
    id: existente.id, // Preservar ID estable
    nombre_alternativo:
      ganadorBase.nombre_alternativo ||
      (normalizarTexto(complemento.nombre) !== normalizarTexto(ganadorBase.nombre)
        ? complemento.nombre
        : null),
    descripcion: ganadorBase.descripcion || complemento.descripcion,
    direccion: ganadorBase.direccion || complemento.direccion,
    estado_id: ganadorBase.estado_id || complemento.estado_id,
    municipio_id: ganadorBase.municipio_id || complemento.municipio_id,
    parroquia_id: ganadorBase.parroquia_id || complemento.parroquia_id,
    ciudad_localidad: ganadorBase.ciudad_localidad || complemento.ciudad_localidad,
    codigo_postal: ganadorBase.codigo_postal || complemento.codigo_postal,
    latitud: ganadorBase.latitud ?? complemento.latitud,
    longitud: ganadorBase.longitud ?? complemento.longitud,
    telefono: ganadorBase.telefono || complemento.telefono,
    telefono_verificado: ganadorBase.telefono_verificado || complemento.telefono_verificado,
    correo_institucional: ganadorBase.correo_institucional || complemento.correo_institucional,
    pagina_web: ganadorBase.pagina_web || complemento.pagina_web,
    horario_atencion: ganadorBase.horario_atencion || complemento.horario_atencion,
    tipo_gestion:
      ganadorBase.tipo_gestion !== 'desconocido'
        ? ganadorBase.tipo_gestion
        : complemento.tipo_gestion,
    estado_operativo:
      ganadorBase.estado_operativo === 'confirmado' || complemento.estado_operativo === 'confirmado'
        ? 'confirmado'
        : ganadorBase.estado_operativo,
    fecha_ultima_verificacion:
      ganadorBase.fecha_ultima_verificacion || complemento.fecha_ultima_verificacion,
  };

  fusionado.ubicacion_revision = !fusionado.estado_id || !fusionado.municipio_id;

  const adicionales = [...(existente.fuentes_adicionales || [])];
  if (
    entrante.fuente_id !== fusionado.fuente_id ||
    entrante.url_procedencia !== fusionado.url_procedencia
  ) {
    const yaExiste = adicionales.some(
      (f) => f.fuente_id === entrante.fuente_id && f.url_procedencia === entrante.url_procedencia
    );
    if (!yaExiste) {
      adicionales.push({
        fuente_id: entrante.fuente_id,
        url_procedencia: entrante.url_procedencia,
        id_externo: idExternoEntrante || null,
      });
    }
  }
  if (adicionales.length > 0) {
    fusionado.fuentes_adicionales = adicionales;
  }
  fusionado.campos_incompletos = evaluarCamposIncompletos(fusionado);
  return fusionado;
}

/**
 * Índice en memoria para deduplicación rápida durante importaciones por lotes.
 * Evita fusionar establecimientos distintos con nombres similares en municipios o coordenadas distantes.
 */
export class ImportadorDirectorio {
  private registros: EstablecimientoRegistro[] = [];
  private indiceClave = new Map<string, number[]>();
  private secuenciaId = 1;

  constructor(existentes: EstablecimientoRegistro[] = []) {
    for (const reg of existentes) {
      this.registrarEnIndice(reg);
    }
    this.secuenciaId = existentes.length + 1;
  }

  private construirClaves(reg: EstablecimientoRegistro): string[] {
    const normNombre = normalizarTexto(reg.nombre);
    const claves: string[] = [];
    if (normNombre) {
      claves.push(`${normNombre}|${reg.categoria_id}|${reg.municipio_id || reg.estado_id || 've'}`);
      // También clave por categoría + nombre exacto si uno de los dos no tiene municipio
      claves.push(`${normNombre}|${reg.categoria_id}|${reg.estado_id || 've'}`);
    }
    return claves;
  }

  private registrarEnIndice(reg: EstablecimientoRegistro): number {
    const idx = this.registros.length;
    this.registros.push(reg);
    for (const key of this.construirClaves(reg)) {
      const arr = this.indiceClave.get(key) || [];
      arr.push(idx);
      this.indiceClave.set(key, arr);
    }
    return idx;
  }

  private buscarDuplicado(candidato: EstablecimientoRegistro): number {
    const normCand = normalizarTexto(candidato.nombre);
    const normAddrCand = normalizarTexto(candidato.direccion);

    for (const key of this.construirClaves(candidato)) {
      const indices = this.indiceClave.get(key);
      if (!indices) continue;

      for (const idx of indices) {
        const ex = this.registros[idx];
        if (ex.categoria_id !== candidato.categoria_id) continue;
        if (normalizarTexto(ex.nombre) !== normCand) continue;

        // Si ambos tienen coordenadas, verificar proximidad física (<= 250 m) para evitar fusionar sucursales distintas
        if (
          ex.latitud !== null &&
          ex.longitud !== null &&
          candidato.latitud !== null &&
          candidato.longitud !== null
        ) {
          const distKm = calcularDistanciaKm(
            ex.latitud,
            ex.longitud,
            candidato.latitud,
            candidato.longitud
          );
          if (distKm <= 0.25) {
            return idx;
          }
          // Si están a más de 250m con el mismo nombre (ej. dos Farmatodo o dos escuelas), son sedes distintas
          continue;
        }

        // Si al menos uno no tiene coordenadas, verificar coincidencia de municipio o dirección o sitio web
        if (ex.municipio_id && candidato.municipio_id && ex.municipio_id === candidato.municipio_id) {
          if (normAddrCand && normalizarTexto(ex.direccion) && normAddrCand !== normalizarTexto(ex.direccion)) {
            continue;
          }
          return idx;
        }

        if (ex.pagina_web && candidato.pagina_web && ex.pagina_web === candidato.pagina_web) {
          return idx;
        }

        // Si provienen de distinta fuente y coinciden en nombre + estado, y uno carece de coordenadas
        if (ex.fuente_id !== candidato.fuente_id && ex.estado_id && ex.estado_id === candidato.estado_id) {
          return idx;
        }
      }
    }
    return -1;
  }

  public importarLote(entradas: RegistroEntradaCrudo[]): ResultadoImportacionLote {
    const res: ResultadoImportacionLote = {
      procesados: 0,
      incorporados: 0,
      actualizados_por_duplicado: 0,
      duplicados_omitidos: 0,
      descartados_invalidos: 0,
      errores: [],
    };

    const hoy = new Date().toISOString().slice(0, 10);

    for (const item of entradas) {
      res.procesados++;
      try {
        const nombreLimpio = limpiarCadena(item.nombre);
        if (!nombreLimpio || nombreLimpio.length < 2) {
          res.descartados_invalidos++;
          continue;
        }

        if (!MAPA_CATEGORIAS.has(item.categoria_id)) {
          res.descartados_invalidos++;
          res.errores.push(`Categoría inválida en registro "${nombreLimpio}": ${item.categoria_id}`);
          continue;
        }

        const subcatValida = MAPA_SUBCATEGORIAS.has(item.subcategoria_id)
          ? item.subcategoria_id
          : MAPA_CATEGORIAS.get(item.categoria_id)!.subcategorias[0].id;

        const coords = validarCoordenadasVenezuela(item.latitud, item.longitud);
        const rel = resolverRelacionTerritorial({
          estado_id: item.estado_id,
          municipio_id: item.municipio_id,
          parroquia_id: item.parroquia_id,
          estado_texto: item.estado_texto,
          municipio_texto: item.municipio_texto,
          parroquia_texto: item.parroquia_texto,
        });

        const codigoPostalLimpio =
          item.codigo_postal && /^\d{4}$/.test(String(item.codigo_postal).trim())
            ? String(item.codigo_postal).trim()
            : null;

        const candidato: EstablecimientoRegistro = {
          id: `est-${String(this.secuenciaId).padStart(6, '0')}`,
          nombre: nombreLimpio,
          nombre_alternativo: limpiarCadena(item.nombre_alternativo),
          categoria_id: item.categoria_id,
          subcategoria_id: subcatValida,
          descripcion: limpiarCadena(item.descripcion),
          direccion: limpiarCadena(item.direccion),
          estado_id: rel.estado_id,
          municipio_id: rel.municipio_id,
          parroquia_id: rel.parroquia_id,
          ciudad_localidad: limpiarCadena(item.ciudad_localidad),
          codigo_postal: codigoPostalLimpio,
          ubicacion_revision: rel.ubicacion_revision,
          latitud: coords.latitud,
          longitud: coords.longitud,
          telefono: limpiarCadena(item.telefono),
          telefono_verificado: Boolean(item.telefono && item.telefono_verificado),
          correo_institucional: limpiarCadena(item.correo_institucional),
          pagina_web: sanitizarUrl(item.pagina_web),
          horario_atencion: limpiarCadena(item.horario_atencion),
          tipo_gestion: item.tipo_gestion || 'desconocido',
          estado_operativo: item.estado_operativo || 'no_verificado',
          fuente_id: item.fuente_id,
          url_procedencia: sanitizarUrl(item.url_procedencia),
          fecha_obtencion: item.fecha_obtencion || hoy,
          fecha_ultima_verificacion: item.fecha_ultima_verificacion || null,
        };

        candidato.campos_incompletos = evaluarCamposIncompletos(candidato);

        const idxDup = this.buscarDuplicado(candidato);
        if (idxDup !== -1) {
          const antes = this.registros[idxDup];
          const despues = fusionarRegistros(antes, candidato, item.id_externo);
          this.registros[idxDup] = despues;
          if (JSON.stringify(antes) !== JSON.stringify(despues)) {
            res.actualizados_por_duplicado++;
          } else {
            res.duplicados_omitidos++;
          }
        } else {
          this.secuenciaId++;
          this.registrarEnIndice(candidato);
          res.incorporados++;
        }
      } catch (err: any) {
        res.descartados_invalidos++;
        res.errores.push(err?.message || 'Error desconocido al procesar registro');
      }
    }

    return res;
  }

  public obtenerRegistros(): EstablecimientoRegistro[] {
    return this.registros;
  }
}

/**
 * Parser genérico de CSV simple (soporta campos entre comillas) para importación por lotes.
 */
export function parsearCsvEstablecimientos(csvTexto: string, fuenteIdDefault: string): RegistroEntradaCrudo[] {
  const lineas = csvTexto.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lineas.length < 2) return [];

  const splitCsvLine = (line: string): string[] => {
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
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitCsvLine(lineas[0]).map((h) => normalizarTexto(h).replace(/\s+/g, '_'));
  const resultados: RegistroEntradaCrudo[] = [];

  for (let i = 1; i < lineas.length; i++) {
    const cols = splitCsvLine(lineas[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] || '';
    });

    const cat = (row.categoria_id || row.categoria || 'otros_utilidad_publica') as CategoriaDirectorioId;
    resultados.push({
      nombre: row.nombre || row.name || '',
      nombre_alternativo: row.nombre_alternativo || null,
      categoria_id: MAPA_CATEGORIAS.has(cat) ? cat : 'otros_utilidad_publica',
      subcategoria_id: row.subcategoria_id || row.subcategoria || 'centro_comunitario',
      descripcion: row.descripcion || null,
      direccion: row.direccion || row.addr_full || null,
      estado_texto: row.estado || row.adm1_name || null,
      municipio_texto: row.municipio || row.adm2_name || null,
      parroquia_texto: row.parroquia || row.adm3_name || null,
      ciudad_localidad: row.ciudad || row.localidad || row.addr_city || null,
      codigo_postal: row.codigo_postal || null,
      latitud: row.latitud || row.lat ? Number(row.latitud || row.lat) : null,
      longitud: row.longitud || row.lng || row.lon ? Number(row.longitud || row.lng || row.lon) : null,
      telefono: row.telefono || row.phone || null,
      telefono_verificado: row.telefono_verificado === 'true',
      correo_institucional: row.correo_institucional || row.email || null,
      pagina_web: row.pagina_web || row.website || null,
      horario_atencion: row.horario_atencion || row.opening_hours || null,
      tipo_gestion: (row.tipo_gestion as TipoGestion) || 'desconocido',
      estado_operativo: (row.estado_operativo as EstadoOperativo) || 'no_verificado',
      fuente_id: row.fuente_id || fuenteIdDefault,
      url_procedencia: row.url_procedencia || null,
    });
  }

  return resultados;
}

/**
 * Parser genérico de GeoJSON FeatureCollection para importación estandarizada.
 */
export function parsearGeoJsonEstablecimientos(
  geojson: { type?: string; features?: any[] },
  fuenteIdDefault: string,
  clasificador: (props: Record<string, any>) => {
    categoria_id: CategoriaDirectorioId;
    subcategoria_id: string;
    tipo_gestion?: TipoGestion;
  } | null
): RegistroEntradaCrudo[] {
  if (!geojson || !Array.isArray(geojson.features)) return [];
  const resultados: RegistroEntradaCrudo[] = [];

  for (const feat of geojson.features) {
    const props = feat?.properties || {};
    const nombre = limpiarCadena(props.name_es) || limpiarCadena(props.name) || limpiarCadena(props.name_en);
    if (!nombre) continue;

    const clasif = clasificador(props);
    if (!clasif) continue;

    let lng: number | null = null;
    let lat: number | null = null;
    const geom = feat?.geometry;
    if (geom?.type === 'Point' && Array.isArray(geom.coordinates)) {
      lng = Number(geom.coordinates[0]);
      lat = Number(geom.coordinates[1]);
    } else if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      const ring = geom.coordinates[0];
      let sumLng = 0;
      let sumLat = 0;
      let cnt = 0;
      for (const pt of ring) {
        if (Array.isArray(pt) && pt.length >= 2) {
          sumLng += Number(pt[0]);
          sumLat += Number(pt[1]);
          cnt++;
        }
      }
      if (cnt > 0) {
        lng = sumLng / cnt;
        lat = sumLat / cnt;
      }
    } else if (geom?.type === 'MultiPolygon' && Array.isArray(geom.coordinates?.[0]?.[0])) {
      const ring = geom.coordinates[0][0];
      let sumLng = 0;
      let sumLat = 0;
      let cnt = 0;
      for (const pt of ring) {
        if (Array.isArray(pt) && pt.length >= 2) {
          sumLng += Number(pt[0]);
          sumLat += Number(pt[1]);
          cnt++;
        }
      }
      if (cnt > 0) {
        lng = sumLng / cnt;
        lat = sumLat / cnt;
      }
    }

    const direccion =
      limpiarCadena(props.addr_full) ||
      [limpiarCadena(props.addr_street), limpiarCadena(props.addr_housenumber)]
        .filter(Boolean)
        .join(' ') ||
      null;

    const idExt = limpiarCadena(props.id);
    const urlOsm = idExt && /^(node|way|relation)\/\d+$/.test(idExt)
      ? `https://www.openstreetmap.org/${idExt}`
      : null;

    resultados.push({
      id_externo: idExt,
      nombre,
      nombre_alternativo:
        limpiarCadena(props.name_en) && limpiarCadena(props.name_en) !== nombre
          ? limpiarCadena(props.name_en)
          : null,
      categoria_id: clasif.categoria_id,
      subcategoria_id: clasif.subcategoria_id,
      direccion,
      estado_texto: limpiarCadena(props.adm1_name),
      municipio_texto: limpiarCadena(props.adm2_name),
      parroquia_texto: limpiarCadena(props.adm3_name),
      ciudad_localidad: limpiarCadena(props.addr_city) || limpiarCadena(props.adm3_name),
      latitud: lat,
      longitud: lng,
      horario_atencion: limpiarCadena(props.opening_hours),
      tipo_gestion: clasif.tipo_gestion || 'desconocido',
      estado_operativo: 'no_verificado',
      fuente_id: fuenteIdDefault,
      url_procedencia: urlOsm,
      fecha_obtencion: '2026-11-24',
    });
  }

  return resultados;
}
