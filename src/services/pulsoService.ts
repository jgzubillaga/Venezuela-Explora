/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cliente API para Pulso VE — Monitor de Servicios y Fallas en Venezuela.
 */

export type PulsoOperationalStatus =
  | 'normal'
  | 'slightly_elevated'
  | 'reports_elevated'
  | 'possible_outage'
  | 'outage_detected'
  | 'outage_high_confidence'
  | 'insufficient_data';

export interface PulsoTechnicalProbe {
  checkedAt: string;
  success: boolean;
  latencyMs: number | null;
  statusCode: number | null;
  errorCode: 'http_error' | 'timeout' | 'tls_error' | 'network_error' | 'dns_error' | null;
}

export interface PulsoServicioResumen {
  slug: string;
  name: string;
  categorySlug: string;
  description: string;
  provider: string;
  hasTechnicalProbe: boolean;
  status: PulsoOperationalStatus;
  statusLabel: string;
  anomalyScore: number;
  reportsLast60m: number;
  reportsLast24h: number;
  topIssue: { slug: string; name: string; count: number } | null;
  topStates: Array<{ code: string; name: string; estadoId: string | null; count: number }>;
  latestProbe: PulsoTechnicalProbe | null;
}

export interface PulsoCategoria {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface PulsoEstado {
  code: string;
  name: string;
  estadoId: string;
}

export interface PulsoTipoProblema {
  slug: string;
  name: string;
  categorySlug: string | null;
}

export interface PulsoResumenRespuesta {
  generadoEn: string;
  ultimaVerificacionTecnica: string | null;
  verificacionEnCurso: boolean;
  estadisticas: {
    totalServicios: number;
    serviciosConSonda: number;
    probesRealizadas: number;
    probesExitosas: number;
    reportesUltimaHora: number;
    reportesUltimas24h: number;
    incidentesActivos: number;
  };
  categorias: PulsoCategoria[];
  estados: PulsoEstado[];
  tiposProblema: PulsoTipoProblema[];
  servicios: PulsoServicioResumen[];
  incidentesActivos: PulsoServicioResumen[];
  actividadEstados: Array<{
    code: string;
    name: string;
    estadoId: string;
    reports24h: number;
    reports60m: number;
  }>;
}

export interface PulsoServicioDetalleRespuesta {
  servicio: PulsoServicioResumen;
  tiposProblemaPermitidos: PulsoTipoProblema[];
  desgloseProblemas: Array<{ slug: string; name: string; count: number }>;
  desgloseEstados: Array<{ code: string; name: string; estadoId: string | null; count: number }>;
  historialTecnico: PulsoTechnicalProbe[];
  reportesRecientes: Array<{
    id: string;
    issueName: string;
    stateCode: string;
    stateName: string;
    createdAt: string;
    comment: string | null;
  }>;
}

export interface BusquedaPulsoRespuesta {
  query: string;
  total: number;
  servicios: PulsoServicioResumen[];
}

export async function obtenerResumenPulso(verificar = false): Promise<PulsoResumenRespuesta> {
  const resp = await fetch(`/api/pulso/resumen${verificar ? '?verificar=1' : ''}`, {
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return (await resp.json()) as PulsoResumenRespuesta;
}

export async function ejecutarVerificacionTecnicaPulso(): Promise<{
  ok: boolean;
  ultimaVerificacionTecnica: string | null;
  probesRealizadas: number;
  probesExitosas: number;
  servicios: PulsoServicioResumen[];
}> {
  const resp = await fetch('/api/pulso/verificar', {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.json();
}

export async function obtenerDetalleServicioPulso(
  slug: string,
  verificar = false
): Promise<PulsoServicioDetalleRespuesta> {
  const resp = await fetch(
    `/api/pulso/servicio/${encodeURIComponent(slug)}${verificar ? '?verificar=1' : ''}`,
    { headers: { Accept: 'application/json' } }
  );
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return (await resp.json()) as PulsoServicioDetalleRespuesta;
}

export async function enviarReporteFallaPulso(payload: {
  serviceSlug: string;
  issueTypeSlug: string;
  stateCode: string;
  comment?: string;
}): Promise<{
  ok: boolean;
  reporte: { id: string; serviceSlug: string; issueName: string; stateCode: string; stateName: string; createdAt: string };
  servicio: PulsoServicioResumen;
}> {
  const resp = await fetch('/api/pulso/reportes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await resp.json();
  if (!resp.ok) {
    throw new Error(json?.error || `No se pudo registrar el reporte (HTTP ${resp.status})`);
  }
  return json;
}

export async function buscarServiciosPulso(
  query: string,
  limite = 4,
  signal?: AbortSignal
): Promise<BusquedaPulsoRespuesta> {
  const q = query.trim();
  if (q.length < 2) return { query: q, total: 0, servicios: [] };
  const resp = await fetch(
    `/api/pulso/buscar?q=${encodeURIComponent(q)}&limite=${encodeURIComponent(String(limite))}`,
    { headers: { Accept: 'application/json' }, signal }
  );
  if (!resp.ok) return { query: q, total: 0, servicios: [] };
  return (await resp.json()) as BusquedaPulsoRespuesta;
}
