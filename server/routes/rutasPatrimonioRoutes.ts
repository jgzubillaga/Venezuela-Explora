/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * API REST del módulo Rutas Culturales y Patrimonio de Venezuela
 * (Integración del modelo y datos de RutasVenezuela-grupo4 y SBD_G9
 * vinculados a las 25 entidades canónicas de Venezuela Explora).
 */

import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

export const rutasPatrimonioRouter = Router();

interface DatasetRutasPatrimonio {
  fuente: string;
  hitos: any[];
  rutas: any[];
  guias: any[];
  experiencias: any[];
  incidencias: any[];
  evaluaciones: any[];
  paradasAccesibilidad?: Array<{
    codigo: string;
    nombre: string;
    modalidad: string;
    tarifaBasica: number;
    nivelAdecuacion: string;
    accesible: boolean;
    estadoOperativo: string;
    horario: string;
  }>;
}

let datasetCache: DatasetRutasPatrimonio | null = null;

function cargarDataset(): DatasetRutasPatrimonio {
  if (datasetCache) return datasetCache;
  const filePath = path.resolve(process.cwd(), 'server/data/rutasPatrimonio.json');
  const raw = fs.readFileSync(filePath, 'utf8');
  datasetCache = JSON.parse(raw) as DatasetRutasPatrimonio;
  return datasetCache;
}

function norm(str?: string | null): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Health check compatible con la convención SBD_G9 / Proyecto BD
rutasPatrimonioRouter.get('/health', (_req: Request, res: Response) => {
  try {
    const data = cargarDataset();
    return res.json({
      status: 'ok',
      modulo: 'Rutas Culturales y Patrimonio de Venezuela (Grupo 4 + SBD_G9 + Proyecto BD)',
      server_time: new Date().toISOString(),
      totales: {
        hitos: data.hitos.length,
        rutas: data.rutas.length,
        guias: data.guias.length,
        experiencias: data.experiencias.length,
        incidencias: data.incidencias.length,
        evaluaciones: data.evaluaciones.length,
        paradasAccesibilidad: data.paradasAccesibilidad?.length ?? 0,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ status: 'error', mensaje: err?.message || 'Error cargando dataset' });
  }
});

// Catálogo completo
rutasPatrimonioRouter.get('/catalogo', (_req: Request, res: Response) => {
  try {
    const data = cargarDataset();
    const estadosUnicos = new Set(data.hitos.map((h) => h.estadoId).filter(Boolean));
    return res.json({
      ...data,
      estadisticas: {
        totalHitos: data.hitos.length,
        totalRutas: data.rutas.length,
        totalGuias: data.guias.length,
        totalExperiencias: data.experiencias.length,
        incidenciasActivas: data.incidencias.filter((i) => i.estado !== 'resuelto').length,
        totalEvaluaciones: data.evaluaciones.length,
        hitosConRA: data.hitos.filter((h) => h.tieneRA).length,
        estadosCubiertos: estadosUnicos.size,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'No se pudo cargar el catálogo de Rutas y Patrimonio.' });
  }
});

// Reportes analíticos integrados desde proyecto-base-datos (Agudelo/Alburjas)
rutasPatrimonioRouter.get('/reportes', (_req: Request, res: Response) => {
  try {
    const data = cargarDataset();

    // Rep-02: Estado de conservación y disponibilidad de hitos por entidad
    const conservacionPorEstado = new Map<
      string,
      { estado: string; estadoId: string | null; total: number; operativos: number; enRestauracion: number; restringidos: number; conRA: number }
    >();
    for (const h of data.hitos) {
      const key = h.estado || 'Sin especificar';
      const cur = conservacionPorEstado.get(key) || {
        estado: key,
        estadoId: h.estadoId || null,
        total: 0,
        operativos: 0,
        enRestauracion: 0,
        restringidos: 0,
        conRA: 0,
      };
      cur.total += 1;
      const op = norm(h.estadoOperativo);
      if (op.includes('operativo') || op.includes('disponible')) cur.operativos += 1;
      else if (op.includes('restaur')) cur.enRestauracion += 1;
      else cur.restringidos += 1;
      if (h.tieneRA) cur.conRA += 1;
      conservacionPorEstado.set(key, cur);
    }

    // Rep-03: Incidencias por severidad y estado
    const resumenIncidencias = {
      total: data.incidencias.length,
      activas: data.incidencias.filter((i) => i.estado !== 'resuelto').length,
      resueltas: data.incidencias.filter((i) => i.estado === 'resuelto').length,
      criticas: data.incidencias.filter((i) => norm(i.severidad).includes('critic')).length,
      medias: data.incidencias.filter((i) => norm(i.severidad).includes('medi')).length,
      bajas: data.incidencias.filter((i) => norm(i.severidad).includes('baj')).length,
    };

    // Rep-04: Ranking de rutas por calificación y seguridad percibida
    const rankingRutas = data.rutas
      .filter((r) => typeof r.calificacionPromedio === 'number')
      .map((r) => ({
        id: r.id,
        nombre: r.nombre,
        estado: r.estado,
        estadoId: r.estadoId || null,
        municipio: r.municipio,
        calificacionPromedio: r.calificacionPromedio,
        indiceSeguridadPromedio: r.indiceSeguridadPromedio,
        totalEvaluaciones: r.totalEvaluaciones || 0,
        hitosCount: Array.isArray(r.hitos) ? r.hitos.length : 0,
      }))
      .sort((a, b) => (b.calificacionPromedio || 0) - (a.calificacionPromedio || 0) || (b.indiceSeguridadPromedio || 0) - (a.indiceSeguridadPromedio || 0));

    // Rep-07: Accesibilidad del transporte turístico
    const paradas = data.paradasAccesibilidad || [];
    const accesibilidadTransporte = {
      totalParadas: paradas.length,
      adecuacionTotal: paradas.filter((p) => p.nivelAdecuacion === 'total').length,
      adecuacionParcial: paradas.filter((p) => p.nivelAdecuacion === 'parcial').length,
      sinAdecuacion: paradas.filter((p) => p.nivelAdecuacion === 'ninguna').length,
      enMantenimientoOFuera: paradas.filter((p) => p.estadoOperativo !== 'activa').length,
      paradas,
    };

    // Rep-08: Cobertura de realidad aumentada 3D
    const hitosRA = data.hitos
      .filter((h) => h.tieneRA)
      .map((h) => {
        const recursos = Array.isArray(h.recursosRA) ? h.recursosRA : [];
        const bytesTotal = recursos.reduce((acc: number, r: any) => acc + (Number(r.bytes) || 0), 0);
        const formatos = Array.from(new Set(recursos.map((r: any) => String(r.formato || '').toUpperCase()).filter(Boolean)));
        return {
          id: h.id,
          nombre: h.nombre,
          estado: h.estado,
          estadoId: h.estadoId || null,
          recurso3dId: h.recurso3dId || 'Modelo 3D',
          anclajes: recursos.length || 1,
          formatos: formatos.length ? formatos : ['GLB'],
          bytesTotal,
        };
      })
      .sort((a, b) => b.bytesTotal - a.bytesTotal || a.nombre.localeCompare(b.nombre, 'es'));

    return res.json({
      fuente: data.fuente,
      generadoEn: new Date().toISOString(),
      conservacionPorEstado: Array.from(conservacionPorEstado.values()).sort((a, b) => b.total - a.total),
      resumenIncidencias,
      rankingRutas,
      accesibilidadTransporte,
      coberturaRA: {
        totalHitosRA: hitosRA.length,
        totalBytes3D: hitosRA.reduce((s, x) => s + x.bytesTotal, 0),
        hitos: hitosRA,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'No se pudieron generar los reportes analíticos de patrimonio.' });
  }
});

// Buscador rápido unificado (para UnifiedSearchBar de Venezuela Explora)
rutasPatrimonioRouter.get('/buscar', (req: Request, res: Response) => {
  const q = norm(String(req.query.q || ''));
  const limite = Math.min(15, Math.max(1, parseInt(String(req.query.limite || '5'), 10) || 5));

  if (q.length < 2) {
    return res.json({ query: q, total: 0, rutas: [], hitos: [], experiencias: [] });
  }

  try {
    const data = cargarDataset();

    const rutas = data.rutas
      .filter((r) =>
        norm(`${r.nombre} ${r.estado} ${r.municipio} ${(r.categorias || []).join(' ')} ${(r.modalidades || []).join(' ')}`).includes(q)
      )
      .slice(0, limite);

    const hitos = data.hitos
      .filter((h) =>
        norm(`${h.nombre} ${h.estado} ${h.municipio} ${h.parroquia} ${(h.categorias || []).join(' ')}`).includes(q)
      )
      .slice(0, limite);

    const experiencias = data.experiencias
      .filter((e) => norm(`${e.titulo} ${e.descripcion} ${e.estado} ${e.rutaNombre}`).includes(q))
      .slice(0, Math.min(3, limite));

    return res.json({
      query: q,
      total: rutas.length + hitos.length + experiencias.length,
      rutas,
      hitos,
      experiencias,
    });
  } catch {
    return res.json({ query: q, total: 0, rutas: [], hitos: [], experiencias: [] });
  }
});
