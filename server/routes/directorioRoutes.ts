/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rutas REST del Directorio Nacional de Servicios (Fase 12).
 * Montadas bajo /api/servicios/* dentro de serviciosRoutes.ts.
 */

import crypto from 'crypto';
import { Router, Request, Response } from 'express';
import {
  buscarCercanos,
  buscarInteligente,
  importarLoteProtegido,
  listarEstablecimientos,
  obtenerCategoriasConConteo,
  obtenerEstablecimientoPorId,
  obtenerEstadisticasDirectorio,
  obtenerFuentesDirectorio,
  obtenerMapaClusterizado,
  registrarReporteIncidencia,
} from '../services/directorioService';

export const directorioRouter = Router();

function verificarTokenImportacion(req: Request): { ok: boolean; status: number; mensaje: string } {
  const tokenEsperado = process.env.DIRECTORIO_IMPORT_TOKEN?.trim();
  if (!tokenEsperado) {
    return {
      ok: false,
      status: 503,
      mensaje: 'Importación administrativa deshabilitada: DIRECTORIO_IMPORT_TOKEN no está configurado en el servidor.',
    };
  }
  const authHeader = req.headers.authorization || '';
  const tokenRecibido = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!tokenRecibido) {
    return {
      ok: false,
      status: 401,
      mensaje: 'Autorización requerida (Bearer token) para importar lotes al directorio.',
    };
  }

  const bufA = Buffer.from(tokenEsperado, 'utf8');
  const bufB = Buffer.from(tokenRecibido, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return {
      ok: false,
      status: 403,
      mensaje: 'Token de importación inválido.',
    };
  }
  return { ok: true, status: 200, mensaje: 'OK' };
}

// 1. Catálogo de categorías y subcategorías con conteos en vivo
directorioRouter.get('/categorias', (_req: Request, res: Response) => {
  return res.json({
    categorias: obtenerCategoriasConConteo(),
  });
});

// 2. Búsqueda inteligente (reconoce categoría + ubicación natural en español)
directorioRouter.get('/establecimientos/buscar', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'El parámetro de búsqueda q es obligatorio.' });
  }
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 24;
  return res.json(buscarInteligente(q, page, limit));
});

// 3. Búsqueda por cercanía geográfica real (Haversine)
directorioRouter.get('/establecimientos/cercanos', (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({
      error: 'Los parámetros lat y lng deben ser coordenadas geográficas válidas.',
    });
  }
  const radioKm = req.query.radio_km ? Number(req.query.radio_km) : 10;
  const limit = req.query.limit ? Number(req.query.limit) : 30;
  return res.json(
    buscarCercanos({
      lat,
      lng,
      radio_km: radioKm,
      categoria: req.query.categoria as string | undefined,
      subcategoria: req.query.subcategoria as string | undefined,
      limit,
    })
  );
});

// 4. Estadísticas y cobertura nacional por entidad federal (25 entidades + Guayana Esequiba)
directorioRouter.get('/establecimientos/estadisticas', (_req: Request, res: Response) => {
  return res.json(obtenerEstadisticasDirectorio());
});

// 5. Fuentes de datos, licencias, clasificación y limitaciones
directorioRouter.get('/establecimientos/fuentes', (_req: Request, res: Response) => {
  return res.json({
    fuentes: obtenerFuentesDirectorio(),
  });
});

// 6. Marcadores filtrados y agrupados para VenezuelaMap.tsx
directorioRouter.get('/establecimientos/mapa', (req: Request, res: Response) => {
  return res.json(
    obtenerMapaClusterizado({
      estado: req.query.estado as string | undefined,
      municipio: req.query.municipio as string | undefined,
      categoria: req.query.categoria as string | undefined,
      subcategoria: req.query.subcategoria as string | undefined,
      q: req.query.q as string | undefined,
    })
  );
});

// 7. Reporte ciudadano de incidencias (almacenado aparte, nunca sobrescribe la base directamente)
directorioRouter.post('/establecimientos/reportar', (req: Request, res: Response) => {
  try {
    const { establecimiento_id, tipo_incidencia, detalle, sugerencia } = req.body || {};
    if (!establecimiento_id || !tipo_incidencia || !detalle) {
      return res.status(400).json({
        error: 'Los campos establecimiento_id, tipo_incidencia y detalle son obligatorios.',
      });
    }
    const reporte = registrarReporteIncidencia({
      establecimiento_id: String(establecimiento_id),
      tipo_incidencia,
      detalle: String(detalle),
      sugerencia: sugerencia ? String(sugerencia) : undefined,
    });
    return res.status(201).json({
      mensaje: 'Reporte registrado para revisión editorial. No modifica el registro directamente hasta ser validado.',
      reporte,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'No fue posible registrar el reporte.' });
  }
});

// 8. Importación administrativa por lotes (protegida con token Bearer en servidor)
directorioRouter.post('/establecimientos/importar', (req: Request, res: Response) => {
  const auth = verificarTokenImportacion(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.mensaje });
  }
  try {
    const { formato, datos, fuente_id } = req.body || {};
    if (!formato || datos === undefined) {
      return res.status(400).json({
        error: 'Se requieren los campos formato (json | geojson | csv) y datos.',
      });
    }
    const resultado = importarLoteProtegido({
      formato,
      datos,
      fuente_id: fuente_id || 'importacion_administrativa',
    });
    return res.status(200).json(resultado);
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Error al procesar lote de importación.' });
  }
});

// 9. Listado paginado con filtros combinados
directorioRouter.get('/establecimientos', (req: Request, res: Response) => {
  const ordenRaw = String(req.query.orden || 'relevancia');
  const orden =
    ordenRaw === 'nombre' || ordenRaw === 'verificacion' ? ordenRaw : 'relevancia';

  return res.json(
    listarEstablecimientos({
      estado: req.query.estado as string | undefined,
      municipio: req.query.municipio as string | undefined,
      parroquia: req.query.parroquia as string | undefined,
      ciudad: req.query.ciudad as string | undefined,
      categoria: req.query.categoria as string | undefined,
      subcategoria: req.query.subcategoria as string | undefined,
      gestion: req.query.gestion as string | undefined,
      estado_operativo: req.query.estado_operativo as string | undefined,
      con_coordenadas: req.query.con_coordenadas === 'true' || req.query.con_coordenadas === '1',
      con_telefono: req.query.con_telefono === 'true' || req.query.con_telefono === '1',
      q: req.query.q as string | undefined,
      orden,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 24,
    })
  );
});

// 10. Detalle completo por ID (siempre al final para no interceptar rutas estáticas)
directorioRouter.get('/establecimientos/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  const est = obtenerEstablecimientoPorId(id);
  if (!est) {
    return res.status(404).json({ error: `Establecimiento ${id} no encontrado.` });
  }
  return res.json(est);
});
