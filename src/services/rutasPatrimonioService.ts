/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cliente y persistencia local PWA para Rutas Culturales y Patrimonio de Venezuela
 * (Integración de RutasVenezuela-grupo4 + SBD_G9).
 */

export interface HitoPatrimonial {
  id: string;
  nombre: string;
  estado: string;
  estadoId: string | null;
  municipio: string;
  parroquia: string;
  latitud: number;
  longitud: number;
  elevacionM: number;
  estadoOperativo: string;
  libreAcceso: boolean;
  categorias: string[];
  tieneRA: boolean;
  recurso3dId: string | null;
  eventos: Array<{ nombre: string; inicio: string; fin: string }>;
}

export interface RutaCultural {
  id: string;
  nombre: string;
  estado: string;
  estadoId: string | null;
  municipio: string;
  tipo: string;
  duracionEstimada: string;
  mejorHorario: string;
  dificultad: string;
  modalidades: string[];
  categorias: string[];
  hitos: Array<{ orden: number; nombre: string; parroquia: string; municipio: string; estado: string }>;
  paradas: Array<{
    orden: number;
    codigo: string;
    nombre: string;
    modalidad: string;
    tarifaBasica: number;
    accesible: boolean;
    horario: string;
  }>;
  guiasRegistro: string[];
  calificacionPromedio: number | null;
  indiceSeguridadPromedio: number | null;
  totalEvaluaciones: number;
}

export interface GuiaTuristico {
  id: string;
  registro: string;
  licencia: string;
  acreditacion: string;
  aniosTrayectoria: number;
  tarifaHoraria: number;
  zonaAsignada: string;
  especialidades: string[];
  idiomas: string[];
  rutas: string[];
}

export interface ExperienciaCultural {
  id: string;
  titulo: string;
  descripcion: string;
  precioTotalBs: number;
  cupoMaximo: number;
  descuentoPct: number;
  codigoPromo: string | null;
  vigenciaHasta: string;
  estado: string;
  estadoId: string | null;
  municipio: string;
  rutaNombre: string;
  guiaRegistro: string;
  comercioNombre: string;
  comercioCategoria: string | null;
  hitosIncluidos: string[];
}

export interface IncidenciaCampo {
  id: string;
  narrativa: string;
  estado: string;
  severidad: string;
  ubicacionNombre: string;
  tipoElemento: string;
  entidad: string;
  estadoId: string | null;
  municipio: string;
  justificacion: string | null;
  verificada: boolean;
  localUsuario?: boolean;
}

export interface EvaluacionRuta {
  codigo: string;
  calificacion: number;
  indiceSeguridad: number;
  fecha: string;
  opinion: string;
  verificada: boolean;
  objetivoTipo: string;
  objetivoNombre: string;
  entidad: string;
  estadoId: string | null;
  localUsuario?: boolean;
}

export interface CatalogoRutasPatrimonioRespuesta {
  fuente: string;
  hitos: HitoPatrimonial[];
  rutas: RutaCultural[];
  guias: GuiaTuristico[];
  experiencias: ExperienciaCultural[];
  incidencias: IncidenciaCampo[];
  evaluaciones: EvaluacionRuta[];
  estadisticas: {
    totalHitos: number;
    totalRutas: number;
    totalGuias: number;
    totalExperiencias: number;
    incidenciasActivas: number;
    totalEvaluaciones: number;
    hitosConRA: number;
    estadosCubiertos: number;
  };
}

export interface BusquedaRutasPatrimonioRespuesta {
  query: string;
  total: number;
  rutas: RutaCultural[];
  hitos: HitoPatrimonial[];
  experiencias: ExperienciaCultural[];
}

export interface ReportesPatrimonioRespuesta {
  fuente: string;
  generadoEn: string;
  conservacionPorEstado: Array<{
    estado: string;
    estadoId: string | null;
    total: number;
    operativos: number;
    enRestauracion: number;
    restringidos: number;
    conRA: number;
  }>;
  resumenIncidencias: {
    total: number;
    activas: number;
    resueltas: number;
    criticas: number;
    medias: number;
    bajas: number;
  };
  rankingRutas: Array<{
    id: string;
    nombre: string;
    estado: string;
    estadoId: string | null;
    municipio: string;
    calificacionPromedio: number;
    indiceSeguridadPromedio: number | null;
    totalEvaluaciones: number;
    hitosCount: number;
  }>;
  accesibilidadTransporte: {
    totalParadas: number;
    adecuacionTotal: number;
    adecuacionParcial: number;
    sinAdecuacion: number;
    enMantenimientoOFuera: number;
    paradas: Array<{
      codigo: string;
      nombre: string;
      modalidad: string;
      tarifaBasica: number;
      nivelAdecuacion: string;
      accesible: boolean;
      estadoOperativo: string;
      horario: string;
    }>;
  };
  coberturaRA: {
    totalHitosRA: number;
    totalBytes3D: number;
    hitos: Array<{
      id: string;
      nombre: string;
      estado: string;
      estadoId: string | null;
      recurso3dId: string;
      anclajes: number;
      formatos: string[];
      bytesTotal: number;
    }>;
  };
}

const CACHE_KEY = 'vzla_explora_rutas_patrimonio_v2';
const INCIDENCIAS_LOCALES_KEY = 'vzla_explora_rutas_incidencias_locales_v1';
const EVALUACIONES_LOCALES_KEY = 'vzla_explora_rutas_evaluaciones_locales_v1';

export async function obtenerCatalogoRutasPatrimonio(): Promise<CatalogoRutasPatrimonioRespuesta> {
  try {
    const resp = await fetch('/api/rutas-patrimonio/catalogo', {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = (await resp.json()) as CatalogoRutasPatrimonioRespuesta;
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {}
    return data;
  } catch (err) {
    try {
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (raw) return JSON.parse(raw) as CatalogoRutasPatrimonioRespuesta;
    } catch {}
    throw err;
  }
}

export async function obtenerReportesPatrimonio(): Promise<ReportesPatrimonioRespuesta> {
  const resp = await fetch('/api/rutas-patrimonio/reportes', {
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return (await resp.json()) as ReportesPatrimonioRespuesta;
}

export async function buscarRutasPatrimonio(
  query: string,
  limite = 4,
  signal?: AbortSignal
): Promise<BusquedaRutasPatrimonioRespuesta> {
  const q = query.trim();
  if (q.length < 2) return { query: q, total: 0, rutas: [], hitos: [], experiencias: [] };
  const resp = await fetch(
    `/api/rutas-patrimonio/buscar?q=${encodeURIComponent(q)}&limite=${encodeURIComponent(String(limite))}`,
    { headers: { Accept: 'application/json' }, signal }
  );
  if (!resp.ok) return { query: q, total: 0, rutas: [], hitos: [], experiencias: [] };
  return (await resp.json()) as BusquedaRutasPatrimonioRespuesta;
}

export function leerIncidenciasLocales(): IncidenciaCampo[] {
  try {
    const raw = window.localStorage.getItem(INCIDENCIAS_LOCALES_KEY);
    return raw ? (JSON.parse(raw) as IncidenciaCampo[]) : [];
  } catch {
    return [];
  }
}

export function guardarIncidenciaLocal(nueva: IncidenciaCampo): IncidenciaCampo[] {
  const lista = [nueva, ...leerIncidenciasLocales()].slice(0, 30);
  try {
    window.localStorage.setItem(INCIDENCIAS_LOCALES_KEY, JSON.stringify(lista));
  } catch {}
  return lista;
}

export function leerEvaluacionesLocales(): EvaluacionRuta[] {
  try {
    const raw = window.localStorage.getItem(EVALUACIONES_LOCALES_KEY);
    return raw ? (JSON.parse(raw) as EvaluacionRuta[]) : [];
  } catch {
    return [];
  }
}

export function guardarEvaluacionLocal(nueva: EvaluacionRuta): EvaluacionRuta[] {
  const lista = [nueva, ...leerEvaluacionesLocales()].slice(0, 30);
  try {
    window.localStorage.setItem(EVALUACIONES_LOCALES_KEY, JSON.stringify(lista));
  } catch {}
  return lista;
}
