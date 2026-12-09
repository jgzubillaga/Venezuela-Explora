/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cliente REST para el Sistema Nacional de Transporte, Infraestructura y Conectividad (Fase 13).
 */

import {
  BusquedaTransporteResponse,
  CapaMapaTransporteId,
  CategoriaTransporteConteo,
  CercanaTransporteResponse,
  EstadisticasTransporteResponse,
  FuenteTransporteAPI,
  ListadoInfraestructuraResponse,
  MapaTransporteResponse,
  ResultadoCalculoRuta,
  RutasCorredoresResponse,
  TransporteDetalleAPI,
} from '../types/transporte';

const BASE = '/api/transporte';

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const resp = await fetch(url, { signal });
  if (!resp.ok) {
    let msg = `Error de servidor (${resp.status})`;
    try {
      const data = await resp.json();
      if (data?.error) msg = data.error;
    } catch {
      // mantener mensaje por defecto
    }
    throw new Error(msg);
  }
  return resp.json() as Promise<T>;
}

export async function obtenerCategoriasTransporte(): Promise<CategoriaTransporteConteo[]> {
  const data = await fetchJson<{ categorias: CategoriaTransporteConteo[] }>(`${BASE}/categorias`);
  return data.categorias || [];
}

export interface ParametrosConsultaInfraestructura {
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

export async function listarInfraestructuraTransporte(
  params: ParametrosConsultaInfraestructura,
  signal?: AbortSignal
): Promise<ListadoInfraestructuraResponse> {
  const qs = new URLSearchParams();
  if (params.categoria) qs.set('categoria', params.categoria);
  if (params.subcategoria) qs.set('subcategoria', params.subcategoria);
  if (params.estado) qs.set('estado', params.estado);
  if (params.municipio) qs.set('municipio', params.municipio);
  if (params.parroquia) qs.set('parroquia', params.parroquia);
  if (params.cuenca) qs.set('cuenca', params.cuenca);
  if (params.con_iata) qs.set('con_iata', 'true');
  if (params.con_coordenadas) qs.set('con_coordenadas', 'true');
  if (params.q) qs.set('q', params.q);
  if (params.orden) qs.set('orden', params.orden);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  return fetchJson<ListadoInfraestructuraResponse>(`${BASE}/infraestructura?${qs.toString()}`, signal);
}

export async function buscarInfraestructuraTransporte(
  q: string,
  page = 1,
  limit = 20,
  signal?: AbortSignal
): Promise<BusquedaTransporteResponse> {
  const qs = new URLSearchParams({
    q,
    page: String(page),
    limit: String(limit),
  });
  return fetchJson<BusquedaTransporteResponse>(`${BASE}/infraestructura/buscar?${qs.toString()}`, signal);
}

export async function buscarInfraestructuraCercana(params: {
  lat: number;
  lng: number;
  radio_km?: number;
  categoria?: string;
  limit?: number;
}): Promise<CercanaTransporteResponse> {
  const qs = new URLSearchParams({
    lat: String(params.lat),
    lng: String(params.lng),
  });
  if (params.radio_km) qs.set('radio_km', String(params.radio_km));
  if (params.categoria) qs.set('categoria', params.categoria);
  if (params.limit) qs.set('limit', String(params.limit));
  return fetchJson<CercanaTransporteResponse>(`${BASE}/infraestructura/cercana?${qs.toString()}`);
}

export async function obtenerDetalleInfraestructura(id: string): Promise<TransporteDetalleAPI> {
  return fetchJson<TransporteDetalleAPI>(`${BASE}/infraestructura/${encodeURIComponent(id)}`);
}

export async function obtenerRutasCorredores(params?: {
  estado?: string;
  origen_estado?: string;
  destino_estado?: string;
  modalidad?: string;
  q?: string;
}): Promise<RutasCorredoresResponse> {
  const qs = new URLSearchParams();
  if (params?.estado) qs.set('estado', params.estado);
  if (params?.origen_estado) qs.set('origen_estado', params.origen_estado);
  if (params?.destino_estado) qs.set('destino_estado', params.destino_estado);
  if (params?.modalidad) qs.set('modalidad', params.modalidad);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return fetchJson<RutasCorredoresResponse>(`${BASE}/rutas${suffix}`);
}

export async function calcularRutaNacional(params: {
  origen_estado?: string;
  origen_municipio?: string;
  origen_lat?: number;
  origen_lng?: number;
  origen_nombre?: string;
  destino_estado?: string;
  destino_municipio?: string;
  destino_lat?: number;
  destino_lng?: number;
  destino_nombre?: string;
}): Promise<ResultadoCalculoRuta> {
  const qs = new URLSearchParams();
  if (params.origen_estado) qs.set('origen_estado', params.origen_estado);
  if (params.origen_municipio) qs.set('origen_municipio', params.origen_municipio);
  if (params.origen_lat !== undefined) qs.set('origen_lat', String(params.origen_lat));
  if (params.origen_lng !== undefined) qs.set('origen_lng', String(params.origen_lng));
  if (params.origen_nombre) qs.set('origen_nombre', params.origen_nombre);
  if (params.destino_estado) qs.set('destino_estado', params.destino_estado);
  if (params.destino_municipio) qs.set('destino_municipio', params.destino_municipio);
  if (params.destino_lat !== undefined) qs.set('destino_lat', String(params.destino_lat));
  if (params.destino_lng !== undefined) qs.set('destino_lng', String(params.destino_lng));
  if (params.destino_nombre) qs.set('destino_nombre', params.destino_nombre);
  return fetchJson<ResultadoCalculoRuta>(`${BASE}/rutas/calcular?${qs.toString()}`);
}

export async function obtenerCapasMapaTransporte(params: {
  capas?: CapaMapaTransporteId[];
  estado?: string;
  q?: string;
}): Promise<MapaTransporteResponse> {
  const qs = new URLSearchParams();
  if (params.capas && params.capas.length > 0) qs.set('capas', params.capas.join(','));
  if (params.estado) qs.set('estado', params.estado);
  if (params.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return fetchJson<MapaTransporteResponse>(`${BASE}/mapa${suffix}`);
}

export async function obtenerEstadisticasTransporte(): Promise<EstadisticasTransporteResponse> {
  return fetchJson<EstadisticasTransporteResponse>(`${BASE}/estadisticas`);
}

export async function obtenerFuentesTransporte(): Promise<FuenteTransporteAPI[]> {
  const data = await fetchJson<{ fuentes: FuenteTransporteAPI[] }>(`${BASE}/fuentes`);
  return data.fuentes || [];
}
