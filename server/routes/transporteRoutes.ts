/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rutas REST del Sistema Nacional de Transporte, Infraestructura y Conectividad (Fase 13).
 * Montadas bajo /api/transporte en server.ts.
 */

import { Router, Request, Response } from 'express';
import {
  buscarInfraestructuraCercana,
  buscarInfraestructuraInteligente,
  calcularRutaEntrePuntos,
  listarInfraestructura,
  obtenerCategoriasTransporteConConteo,
  obtenerEstadisticasTransporte,
  obtenerFuentesTransporte,
  obtenerInfraestructuraPorId,
  obtenerMapaTransporte,
  obtenerRutasCorredores,
} from '../services/transporteService';

export const transporteRouter = Router();

// 1. Categorías y subcategorías con conteos reales
transporteRouter.get('/categorias', (_req: Request, res: Response) => {
  return res.json({
    categorias: obtenerCategoriasTransporteConConteo(),
  });
});

// 2. Búsqueda inteligente de infraestructura de transporte
transporteRouter.get('/infraestructura/buscar', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'El parámetro de búsqueda q es obligatorio.' });
  }
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 24;
  return res.json(buscarInfraestructuraInteligente(q, page, limit));
});

// 3. Infraestructura cercana por coordenadas reales (Haversine)
transporteRouter.get('/infraestructura/cercana', (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ error: 'Los parámetros lat y lng deben ser coordenadas válidas.' });
  }
  return res.json(
    buscarInfraestructuraCercana({
      lat,
      lng,
      radio_km: req.query.radio_km ? Number(req.query.radio_km) : 25,
      categoria: req.query.categoria as string | undefined,
      limit: req.query.limit ? Number(req.query.limit) : 30,
    })
  );
});

// 4. Listado paginado y filtrado de infraestructura
transporteRouter.get('/infraestructura', (req: Request, res: Response) => {
  const orden = req.query.orden === 'nombre' ? 'nombre' : 'relevancia';
  return res.json(
    listarInfraestructura({
      categoria: req.query.categoria as string | undefined,
      subcategoria: req.query.subcategoria as string | undefined,
      estado: req.query.estado as string | undefined,
      municipio: req.query.municipio as string | undefined,
      parroquia: req.query.parroquia as string | undefined,
      cuenca: req.query.cuenca as string | undefined,
      con_iata: req.query.con_iata === 'true' || req.query.con_iata === '1',
      con_coordenadas: req.query.con_coordenadas === 'true' || req.query.con_coordenadas === '1',
      q: req.query.q as string | undefined,
      orden,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 24,
    })
  );
});

// 5. Detalle por ID (con servicios cercanos del Directorio Nacional)
transporteRouter.get('/infraestructura/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  const det = obtenerInfraestructuraPorId(id);
  if (!det) {
    return res.status(404).json({ error: `Infraestructura ${id} no encontrada.` });
  }
  return res.json(det);
});

// 6. Catálogo de corredores y rutas troncales nacionales
transporteRouter.get('/rutas', (req: Request, res: Response) => {
  return res.json(
    obtenerRutasCorredores({
      estado: req.query.estado as string | undefined,
      origen_estado: req.query.origen_estado as string | undefined,
      destino_estado: req.query.destino_estado as string | undefined,
      modalidad: req.query.modalidad as string | undefined,
      q: req.query.q as string | undefined,
    })
  );
});

// 7. Cálculo de distancias y rutas entre ciudades, municipios o estados (OSRM + Haversine)
transporteRouter.get('/rutas/calcular', async (req: Request, res: Response) => {
  try {
    const resultado = await calcularRutaEntrePuntos({
      origen_estado_id: req.query.origen_estado as string | undefined,
      origen_municipio_id: req.query.origen_municipio as string | undefined,
      origen_lat: req.query.origen_lat ? Number(req.query.origen_lat) : undefined,
      origen_lng: req.query.origen_lng ? Number(req.query.origen_lng) : undefined,
      origen_nombre: req.query.origen_nombre as string | undefined,
      destino_estado_id: req.query.destino_estado as string | undefined,
      destino_municipio_id: req.query.destino_municipio as string | undefined,
      destino_lat: req.query.destino_lat ? Number(req.query.destino_lat) : undefined,
      destino_lng: req.query.destino_lng ? Number(req.query.destino_lng) : undefined,
      destino_nombre: req.query.destino_nombre as string | undefined,
    });
    return res.json(resultado);
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'No fue posible calcular la ruta solicitada.' });
  }
});

// 8. Directorio especializado de aeropuertos y transporte aéreo
transporteRouter.get('/aeropuertos', (req: Request, res: Response) => {
  return res.json(
    listarInfraestructura({
      categoria: 'aeropuertos',
      subcategoria: req.query.subcategoria as string | undefined,
      estado: req.query.estado as string | undefined,
      municipio: req.query.municipio as string | undefined,
      con_iata: req.query.con_iata === 'true' || req.query.con_iata === '1',
      q: req.query.q as string | undefined,
      orden: req.query.orden === 'nombre' ? 'nombre' : 'relevancia',
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 24,
    })
  );
});

// 9. Directorio especializado de puertos y transporte acuático (Mar Caribe, Lago de Maracaibo, Orinoco, Delta, Insular)
transporteRouter.get('/puertos', (req: Request, res: Response) => {
  return res.json(
    listarInfraestructura({
      categoria: 'puertos',
      subcategoria: req.query.subcategoria as string | undefined,
      estado: req.query.estado as string | undefined,
      municipio: req.query.municipio as string | undefined,
      cuenca: req.query.cuenca as string | undefined,
      q: req.query.q as string | undefined,
      orden: req.query.orden === 'nombre' ? 'nombre' : 'relevancia',
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 24,
    })
  );
});

// 10. Capas cartográficas seleccionables para VenezuelaMap.tsx
transporteRouter.get('/mapa', (req: Request, res: Response) => {
  const capasStr = String(req.query.capas || '').trim();
  const capas = capasStr
    ? capasStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;
  return res.json(
    obtenerMapaTransporte({
      capas,
      estado: req.query.estado as string | undefined,
      q: req.query.q as string | undefined,
    })
  );
});

// 11. Estadísticas y cobertura territorial nacional (25 entidades + Guayana Esequiba)
transporteRouter.get('/estadisticas', (_req: Request, res: Response) => {
  return res.json(obtenerEstadisticasTransporte());
});

// 12. Registro transparente de fuentes, licencias y limitaciones
transporteRouter.get('/fuentes', (_req: Request, res: Response) => {
  return res.json({
    fuentes: obtenerFuentesTransporte(),
  });
});
