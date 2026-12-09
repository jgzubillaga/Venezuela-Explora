import {
  BusquedaInteligenteResp,
  CategoriaConConteo,
  CercanosResp,
  EstablecimientoAPI,
  EstadisticasDirectorioResp,
  FuenteDirectorioAPI,
  ListadoEstablecimientosResp,
  MapaDirectorioResp,
} from '../types/directorio';

const BASE_API = '/api/servicios';

export async function obtenerCategoriasDirectorio(): Promise<CategoriaConConteo[]> {
  const res = await fetch(`${BASE_API}/categorias`);
  if (!res.ok) throw new Error('No se pudieron cargar las categorías del directorio.');
  const data = await res.json();
  return data.categorias || [];
}

export async function listarEstablecimientosAPI(params: {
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
}): Promise<ListadoEstablecimientosResp> {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== false) {
      sp.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE_API}/establecimientos?${sp.toString()}`);
  if (!res.ok) throw new Error('Error consultando establecimientos.');
  return res.json();
}

export async function buscarEstablecimientosInteligente(
  q: string,
  page = 1,
  limit = 24
): Promise<BusquedaInteligenteResp> {
  const sp = new URLSearchParams({ q, page: String(page), limit: String(limit) });
  const res = await fetch(`${BASE_API}/establecimientos/buscar?${sp.toString()}`);
  if (!res.ok) throw new Error('Error ejecutando búsqueda inteligente.');
  return res.json();
}

export async function obtenerEstablecimientoDetalle(id: string): Promise<EstablecimientoAPI> {
  const res = await fetch(`${BASE_API}/establecimientos/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('Establecimiento no encontrado.');
  return res.json();
}

export async function buscarEstablecimientosCercanos(params: {
  lat: number;
  lng: number;
  radio_km?: number;
  categoria?: string;
  subcategoria?: string;
  limit?: number;
}): Promise<CercanosResp> {
  const sp = new URLSearchParams({
    lat: String(params.lat),
    lng: String(params.lng),
  });
  if (params.radio_km) sp.set('radio_km', String(params.radio_km));
  if (params.categoria) sp.set('categoria', params.categoria);
  if (params.subcategoria) sp.set('subcategoria', params.subcategoria);
  if (params.limit) sp.set('limit', String(params.limit));

  const res = await fetch(`${BASE_API}/establecimientos/cercanos?${sp.toString()}`);
  if (!res.ok) throw new Error('No se pudo realizar la consulta por cercanía.');
  return res.json();
}

export async function obtenerMapaEstablecimientos(params: {
  estado?: string;
  municipio?: string;
  categoria?: string;
  subcategoria?: string;
  q?: string;
}): Promise<MapaDirectorioResp> {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) sp.set(k, v);
  });
  const res = await fetch(`${BASE_API}/establecimientos/mapa?${sp.toString()}`);
  if (!res.ok) throw new Error('Error cargando marcadores del mapa.');
  return res.json();
}

export async function obtenerEstadisticasDirectorioAPI(): Promise<EstadisticasDirectorioResp> {
  const res = await fetch(`${BASE_API}/establecimientos/estadisticas`);
  if (!res.ok) throw new Error('Error cargando estadísticas de cobertura.');
  return res.json();
}

export async function obtenerFuentesDirectorioAPI(): Promise<FuenteDirectorioAPI[]> {
  const res = await fetch(`${BASE_API}/establecimientos/fuentes`);
  if (!res.ok) throw new Error('Error cargando registro de fuentes.');
  const data = await res.json();
  return data.fuentes || [];
}

export async function reportarIncidenciaEstablecimiento(payload: {
  establecimiento_id: string;
  tipo_incidencia: string;
  detalle: string;
  sugerencia?: string;
}): Promise<{ mensaje: string; reporte: { id: string } }> {
  const res = await fetch(`${BASE_API}/establecimientos/reportar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'No se pudo enviar el reporte.');
  return data;
}
