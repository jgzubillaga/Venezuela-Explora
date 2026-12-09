/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Proxy y motor de agregación para el módulo Hoteles de Venezuela
 * (Integración del repositorio hotelesdevenezuela77-pixel/hoteles-de-venezuela
 * vinculada al núcleo territorial canónico de Venezuela Explora).
 */

import { Router, Request, Response } from 'express';

export const hotelesRouter = Router();

const DEFAULT_HDV_SUPABASE_URL = 'https://ghgetcznlrilgocwigmj.supabase.co';
const DEFAULT_HDV_SUPABASE_ANON_KEY = 'sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR';

function getHdvConfig() {
  const rawUrl = (process.env.HDV_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const rawKey = (process.env.HDV_SUPABASE_ANON_KEY || '').trim();

  let url = DEFAULT_HDV_SUPABASE_URL;
  let usaUrlPersonalizada = false;

  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname && parsed.hostname.includes('.')) {
        url = rawUrl;
        usaUrlPersonalizada = url !== DEFAULT_HDV_SUPABASE_URL;
      }
    } catch {
      // Ignorar URL malformada en variable de entorno y usar catálogo por defecto
    }
  }

  const keyValida =
    rawKey &&
    rawKey !== 'HDV_SUPABASE_ANON_KEY' &&
    (rawKey.startsWith('sb_') || rawKey.startsWith('eyJ'));

  const key = usaUrlPersonalizada
    ? rawKey || DEFAULT_HDV_SUPABASE_ANON_KEY
    : keyValida
    ? rawKey
    : DEFAULT_HDV_SUPABASE_ANON_KEY;

  return { restBase: `${url}/rest/v1`, key };
}

function normalizarTexto(str?: string | null): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function limpiarUrlImagen(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}

/**
 * Mapea nombres de estados, regiones o destinos de Hoteles de Venezuela
 * al identificador canónico de las 25 entidades en ESTADOS_VENEZUELA.
 */
function resolverEstadoCanónicoId(
  state?: string | null,
  destinationName?: string | null,
  city?: string | null
): string | null {
  const combinado = normalizarTexto([state, destinationName, city].filter(Boolean).join(' '));
  if (!combinado) return null;

  const reglas: Array<[string, string[]]> = [
    ['distrito-capital', ['distrito capital', 'caracas', 'el avila', 'waraira repano']],
    ['nueva-esparta', ['nueva esparta', 'margarita', 'coche', 'cubagua', 'porlamar', 'pampatar', 'juan griego', 'el yaque', 'playa el agua']],
    ['dependencias-federales', ['dependencias federales', 'los roques', 'la tortuga', 'blanquilla', 'archipielago']],
    ['falcon', ['falcon', 'morrocoy', 'tucacas', 'chichiriviche', 'adcora', 'adicora', 'coro', 'punto fijo', 'paraguana', 'medanos']],
    ['bolivar', ['bolivar', 'canaima', 'gran sabana', 'salto angel', 'roraima', 'puerto ordaz', 'ciudad guayana', 'ciudad bolivar', 'santa elena']],
    ['merida', ['merida', 'mucuchies', 'sierra nevada', 'teleferico', 'paramo', 'el vigia']],
    ['vargas', ['la guaira', 'vargas', 'macuto', 'caraballeda', 'maiquetia', 'naiguata', 'chichiriviche de la costa']],
    ['aragua', ['aragua', 'choroni', 'ocumare', 'colonia tovar', 'maracay', 'cata', 'henri pittier']],
    ['anzoategui', ['anzoategui', 'lecheria', 'puerto la cruz', 'barcelona', 'el tigre', 'guanta']],
    ['sucre', ['sucre', 'mochima', 'cumana', 'carupano', 'paria', 'playa medina', 'playa colorada']],
    ['zulia', ['zulia', 'maracaibo', 'catatumbo', 'cabimas', 'cienagas']],
    ['carabobo', ['carabobo', 'valencia', 'puerto cabello', 'naguanagua', 'san diego', 'patano', 'patanemo']],
    ['miranda', ['miranda', 'higuerote', 'barlovento', 'el hatillo', 'chacao', 'baruta', 'altos mirandinos', 'guatopo']],
    ['lara', ['lara', 'barquisimeto', 'cabudare', 'quibor', 'cubiro', 'sanare']],
    ['tachira', ['tachira', 'san cristobal', 'la grita', 'rubio', 'el piñal']],
    ['trujillo', ['trujillo', 'valera', 'bocono', 'la puerta']],
    ['amazonas', ['amazonas', 'puerto ayacucho', 'autana', 'yapacana']],
    ['apure', ['apure', 'san fernando', 'el hato', 'cinaruco', 'capanaparo']],
    ['barinas', ['barinas', 'llanos', 'altamira de caceres']],
    ['cojedes', ['cojedes', 'san carlos']],
    ['delta-amacuro', ['delta amacuro', 'tucupita', 'delta del orinoco']],
    ['guarico', ['guarico', 'san juan de los morros', 'calabozo', 'aguaro']],
    ['monagas', ['monagas', 'maturin', 'caripe', 'cueva del guacharo']],
    ['portuguesa', ['portuguesa', 'guanare', 'acarigua', 'araure']],
    ['yaracuy', ['yaracuy', 'san felipe', 'yaritagua', 'sorte']],
  ];

  for (const [id, keywords] of reglas) {
    if (keywords.some((kw) => combinado.includes(kw))) {
      return id;
    }
  }
  return null;
}

function extraerEtiquetasInfraestructura(servicesText?: string | null, descText?: string | null): string[] {
  const texto = normalizarTexto(`${servicesText || ''} ${descText || ''}`);
  if (!texto) return [];
  const tags: string[] = [];
  if (texto.includes('planta electrica') || texto.includes('generador') || texto.includes('energia')) {
    tags.push('planta_electrica');
  }
  if (texto.includes('agua 24') || texto.includes('pozo profundo') || texto.includes('tanque')) {
    tags.push('agua_247');
  }
  if (texto.includes('starlink') || texto.includes('fibra') || texto.includes('wifi') || texto.includes('wi-fi')) {
    tags.push('wifi');
  }
  if (texto.includes('starlink')) {
    tags.push('starlink');
  }
  if (texto.includes('pet friendly') || texto.includes('mascota')) {
    tags.push('pet_friendly');
  }
  if (texto.includes('piscina') || texto.includes('jacuzzi')) {
    tags.push('piscina');
  }
  if (texto.includes('playa') || texto.includes('cayo') || texto.includes('muelle') || texto.includes('mar')) {
    tags.push('playa');
  }
  if (texto.includes('restaurante') || texto.includes('gastronomia') || texto.includes('desayuno') || texto.includes('all inclusive') || texto.includes('todo incluido')) {
    tags.push('gastronomia');
  }
  if (texto.includes('estacionamiento') || texto.includes('parking')) {
    tags.push('estacionamiento');
  }
  return tags;
}

function parsearServicios(servicesText?: string | null): string[] {
  if (!servicesText || typeof servicesText !== 'string') return [];
  return servicesText
    .split(/[,•\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 80)
    .slice(0, 16);
}

async function supabaseGet<T = any[]>(pathAndQuery: string): Promise<T> {
  const { restBase, key } = getHdvConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(`${restBase}/${pathAndQuery}`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`Supabase REST ${resp.status} en ${pathAndQuery}`);
    }
    return (await resp.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

interface CatalogoCache {
  data: any;
  timestamp: number;
}

let catalogoCache: CatalogoCache | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

async function obtenerCatalogoConsolidado(forzarRecarga = false) {
  const ahora = Date.now();
  if (!forzarRecarga && catalogoCache && ahora - catalogoCache.timestamp < CACHE_TTL_MS) {
    return catalogoCache.data;
  }

  try {
    const [
      rawEstablishments,
      rawImages,
      rawCategories,
      rawDestinations,
      rawParks,
      rawSites,
      rawRooms,
    ] = await Promise.all([
      supabaseGet<any[]>('establishments?status=eq.approved&order=is_featured.desc,homepage_priority.asc.nullslast,rating_avg.desc.nullslast,id.asc'),
      supabaseGet<any[]>('establishment_images?select=id,establishment_id,image_url,is_primary,sort_order&order=is_primary.desc,sort_order.asc,id.asc').catch(() => []),
      supabaseGet<any[]>('categories?select=id,name,slug,icon&order=id.asc').catch(() => []),
      supabaseGet<any[]>('destinations?status=eq.approved&order=is_featured.desc,name.asc').catch(() => []),
      supabaseGet<any[]>('national_parks?status=eq.approved&order=is_featured.desc,name.asc').catch(() => []),
      supabaseGet<any[]>('tourist_sites?status=eq.approved&order=is_featured.desc,sort_order.asc,name.asc').catch(() => []),
      supabaseGet<any[]>('rooms?select=id,establishment_id,price_per_night,is_active,capacity').catch(() => []),
    ]);

    const catMap = new Map<number, any>();
    const categorias = (rawCategories || []).map((c) => {
      const cat = {
        id: c.id,
        nombre: String(c.name || '').trim(),
        slug: String(c.slug || '').trim(),
        icono: c.icon || null,
        descripcion: c.description || null,
      };
      catMap.set(c.id, cat);
      return cat;
    });

    const destMap = new Map<number, any>();
    const destinos = (rawDestinations || []).map((d) => {
      const estadoId = resolverEstadoCanónicoId(d.state, d.name, null);
      const dest = {
        id: d.id,
        slug: String(d.slug || '').trim(),
        nombre: String(d.name || '').trim(),
        estado: String(d.state || '').trim(),
        estadoId,
        imagenUrl: limpiarUrlImagen(d.image_url),
        descripcion: String(d.description || '').trim(),
        descripcionLarga: String(d.long_description || '').trim(),
        clima: String(d.climate || '').trim(),
        comoLlegar: String(d.how_to_get_there || '').trim(),
        mejorEpoca: String(d.best_time_to_visit || '').trim(),
        atractivos: String(d.attractions || '').trim(),
        gastronomia: String(d.gastronomy || '').trim(),
        latitud: typeof d.latitude === 'number' ? d.latitude : d.latitude ? Number(d.latitude) : null,
        longitud: typeof d.longitude === 'number' ? d.longitude : d.longitude ? Number(d.longitude) : null,
        destacado: Boolean(d.is_featured),
      };
      destMap.set(d.id, dest);
      return dest;
    });

    // Agrupar fotos reales por establecimiento
    const imagenesPorEst = new Map<number, string[]>();
    for (const img of rawImages || []) {
      const url = limpiarUrlImagen(img.image_url);
      if (!url || !img.establishment_id) continue;
      const arr = imagenesPorEst.get(img.establishment_id) || [];
      if (!arr.includes(url)) arr.push(url);
      imagenesPorEst.set(img.establishment_id, arr);
    }

    // Agrupar conteo real de habitaciones y tarifa mínima real (sin inventar precios)
    const roomsInfoPorEst = new Map<number, { totalHabitaciones: number; tarifaMinima: number | null }>();
    for (const r of rawRooms || []) {
      if (r.is_active === false || !r.establishment_id) continue;
      const actual = roomsInfoPorEst.get(r.establishment_id) || { totalHabitaciones: 0, tarifaMinima: null };
      actual.totalHabitaciones += 1;
      const p = Number(r.price_per_night);
      if (Number.isFinite(p) && p > 0) {
        actual.tarifaMinima = actual.tarifaMinima === null ? p : Math.min(actual.tarifaMinima, p);
      }
      roomsInfoPorEst.set(r.establishment_id, actual);
    }

    const establecimientos = (rawEstablishments || []).map((e) => {
      const cat = catMap.get(e.category_id);
      const dest = destMap.get(e.destination_id);
      const fotos = imagenesPorEst.get(e.id) || [];
      const roomStats = roomsInfoPorEst.get(e.id) || { totalHabitaciones: 0, tarifaMinima: null };
      const estadoTexto = String(e.state || dest?.estado || '').trim();
      const ciudadTexto = String(e.city || '').trim();
      const estadoId = resolverEstadoCanónicoId(estadoTexto, dest?.nombre, ciudadTexto);

      return {
        id: e.id,
        slug: String(e.slug || `est-${e.id}`).trim(),
        nombre: String(e.name || '').trim(),
        categoriaId: e.category_id || null,
        categoriaNombre: cat?.nombre || 'Alojamiento y Turismo',
        categoriaSlug: cat?.slug || 'general',
        destinoId: e.destination_id || null,
        destinoNombre: dest?.nombre || ciudadTexto || estadoTexto || 'Venezuela',
        destinoSlug: dest?.slug || null,
        estado: estadoTexto || 'Venezuela',
        ciudad: ciudadTexto,
        estadoId,
        direccion: String(e.address || '').trim(),
        descripcion: String(e.description || '').trim(),
        telefono: e.phone ? String(e.phone).trim() : null,
        whatsapp: e.whatsapp ? String(e.whatsapp).trim() : null,
        email: e.email ? String(e.email).trim() : null,
        sitioWeb: e.website ? String(e.website).trim() : null,
        instagram: e.instagram ? String(e.instagram).trim() : null,
        facebook: e.facebook ? String(e.facebook).trim() : null,
        horario: e.hours ? String(e.hours).trim() : null,
        nivelPrecio: e.price_level ? String(e.price_level).trim() : null,
        latitud: typeof e.latitude === 'number' ? e.latitude : e.latitude ? Number(e.latitude) : null,
        longitud: typeof e.longitude === 'number' ? e.longitude : e.longitude ? Number(e.longitude) : null,
        servicios: parsearServicios(e.services),
        serviciosTexto: String(e.services || '').trim(),
        infraestructura: extraerEtiquetasInfraestructura(e.services, e.description),
        destacado: Boolean(e.is_featured),
        calificacion: typeof e.rating_avg === 'number' ? Number(e.rating_avg.toFixed(1)) : Number(e.rating_avg) || 0,
        totalResenas: Number(e.review_count) || 0,
        tieneSelloHDV: Boolean(e.has_hdv_seal),
        esCircuitoExcelencia: Boolean(e.is_circuito_excelencia),
        reservasHabilitadas: Boolean(e.has_reservations_enabled || e.whatsapp),
        imagenPrincipal: fotos[0] || dest?.imagenUrl || null,
        imagenes: fotos.slice(0, 12),
        totalFotos: fotos.length,
        totalHabitaciones: roomStats.totalHabitaciones,
        tarifaDesde: roomStats.tarifaMinima,
      };
    });

    const parquesNacionales = (rawParks || []).map((p) => {
      const estadoId = resolverEstadoCanónicoId(p.destination_name, p.name, null);
      return {
        id: p.id,
        slug: String(p.slug || `parque-${p.id}`).trim(),
        nombre: String(p.name || '').trim(),
        ubicacion: String(p.destination_name || 'Venezuela').trim(),
        estadoId,
        imagenUrl: limpiarUrlImagen(p.image_url),
        descripcionCorta: String(p.short_description || '').trim(),
        descripcionLarga: String(p.long_description || '').trim(),
        destacados: parsearServicios(p.highlights),
        superficie: p.area ? String(p.area).trim() : null,
        clima: p.climate ? String(p.climate).trim() : null,
        comoLlegar: p.how_to_get_there ? String(p.how_to_get_there).trim() : null,
        mejorEpoca: p.best_time_to_visit ? String(p.best_time_to_visit).trim() : null,
        gastronomia: p.gastronomy ? String(p.gastronomy).trim() : null,
        latitud: p.latitude ? Number(p.latitude) : null,
        longitud: p.longitude ? Number(p.longitude) : null,
        destacado: Boolean(p.is_featured),
      };
    });

    const sitiosTuristicos = (rawSites || []).map((s) => {
      const dest = s.destination_id ? destMap.get(s.destination_id) : null;
      const estadoId = dest?.estadoId || resolverEstadoCanónicoId(s.name, s.short_description, null);
      return {
        id: s.id,
        slug: String(s.slug || `sitio-${s.id}`).trim(),
        nombre: String(s.name || '').trim(),
        categoria: String(s.category || 'Turismo').trim(),
        destinoNombre: dest?.nombre || 'Venezuela',
        estadoId,
        imagenUrl: limpiarUrlImagen(s.image_url),
        descripcionCorta: String(s.short_description || '').trim(),
        descripcionLarga: String(s.long_description || '').trim(),
        destacados: parsearServicios(s.highlights),
        destacado: Boolean(s.is_featured),
      };
    });

    // Contar establecimientos por destino para enriquecer tarjetas de destinos
    const conteoPorDestino = new Map<number, number>();
    for (const est of establecimientos) {
      if (est.destinoId) {
        conteoPorDestino.set(est.destinoId, (conteoPorDestino.get(est.destinoId) || 0) + 1);
      }
    }

    const destinosEnriquecidos = destinos.map((d) => ({
      ...d,
      totalEstablecimientos: conteoPorDestino.get(d.id) || 0,
    }));

    const resultado = {
      establecimientos,
      categorias,
      destinos: destinosEnriquecidos,
      parquesNacionales,
      sitiosTuristicos,
      estadisticas: {
        totalEstablecimientos: establecimientos.length,
        totalDestinos: destinosEnriquecidos.length,
        totalParques: parquesNacionales.length,
        totalSitios: sitiosTuristicos.length,
        totalSelloHDV: establecimientos.filter((e) => e.tieneSelloHDV).length,
        totalCircuitoExcelencia: establecimientos.filter((e) => e.esCircuitoExcelencia).length,
        estadosCubiertos: new Set(establecimientos.map((e) => e.estadoId).filter(Boolean)).size,
      },
      actualizadoEn: new Date().toISOString(),
      fuente: 'Hoteles de Venezuela (Catálogo Turístico Verificado)',
    };

    catalogoCache = { data: resultado, timestamp: ahora };
    return resultado;
  } catch (err) {
    if (catalogoCache) {
      return { ...catalogoCache.data, desdeCacheRespaldo: true };
    }
    throw err;
  }
}

// 1. Catálogo consolidado (Establecimientos, Categorías, Destinos, Parques Nacionales, Sitios)
hotelesRouter.get('/catalogo', async (req: Request, res: Response) => {
  try {
    const recargar = req.query.recargar === 'true';
    const data = await obtenerCatalogoConsolidado(recargar);
    return res.json(data);
  } catch (err: any) {
    console.error('[Hoteles] Error cargando catálogo:', err?.message || err);
    return res.status(502).json({
      error: 'No se pudo conectar en este momento con el catálogo de Hoteles de Venezuela.',
    });
  }
});

// 2. Detalle completo de un establecimiento por slug o ID (incluye galería completa y habitaciones reales)
hotelesRouter.get('/establecimiento/:identificador', async (req: Request, res: Response) => {
  const { identificador } = req.params;
  if (!identificador || identificador.length > 160) {
    return res.status(400).json({ error: 'Identificador de establecimiento inválido.' });
  }

  try {
    const catalogo = await obtenerCatalogoConsolidado();
    const esNumerico = /^\d+$/.test(identificador);
    const est = catalogo.establecimientos.find((e: any) =>
      esNumerico ? e.id === Number(identificador) : e.slug === identificador
    );

    if (!est) {
      return res.status(404).json({ error: 'Establecimiento no encontrado en el catálogo.' });
    }

    // Consultar habitaciones reales e imágenes ordenadas para este establecimiento
    const [rawRooms, rawImages] = await Promise.all([
      supabaseGet<any[]>(`rooms?establishment_id=eq.${est.id}&is_active=neq.false&order=price_per_night.asc.nullslast,id.asc`).catch(() => []),
      supabaseGet<any[]>(`establishment_images?establishment_id=eq.${est.id}&order=is_primary.desc,sort_order.asc,id.asc`).catch(() => []),
    ]);

    const imagenes = (rawImages || [])
      .map((img) => limpiarUrlImagen(img.image_url))
      .filter((u): u is string => Boolean(u));

    const habitaciones = (rawRooms || [])
      .filter((r) => r && r.name && String(r.name).trim().length > 0)
      .map((r) => {
        const precio = Number(r.price_per_night);
        const cap = Number(r.capacity);
        const cant = Number(r.quantity);
        let amenities: string[] = [];
        if (Array.isArray(r.amenities)) {
          amenities = r.amenities.map((a: any) => String(a).trim()).filter(Boolean);
        } else if (typeof r.amenities === 'string' && r.amenities.trim()) {
          amenities = r.amenities.split(/[,•\n;]+/).map((s: string) => s.trim()).filter(Boolean);
        }

        const fotosHab: string[] = [];
        const addFoto = (f?: string | null) => {
          const clean = limpiarUrlImagen(f);
          if (clean && !fotosHab.includes(clean)) fotosHab.push(clean);
        };
        addFoto(r.primary_image);
        addFoto(r.cover_image);
        if (Array.isArray(r.photos)) {
          r.photos.forEach((p: any) => addFoto(typeof p === 'string' ? p : p?.url));
        }

        return {
          id: r.id,
          nombre: String(r.name).trim(),
          codigoONumero: r.room_number ? String(r.room_number).trim() : null,
          categoria: r.category ? String(r.category).trim() : null,
          capacidad: Number.isFinite(cap) && cap > 0 ? Math.round(cap) : null,
          unidadesDisponibles: Number.isFinite(cant) && cant > 0 ? Math.round(cant) : null,
          precioPorNoche: Number.isFinite(precio) && precio > 0 ? precio : null,
          moneda: 'USD',
          descripcion: r.description ? String(r.description).trim() : null,
          amenidades: amenities.slice(0, 10),
          imagenPrincipal: fotosHab[0] || null,
          fotos: fotosHab,
        };
      });

    const destino = est.destinoId
      ? catalogo.destinos.find((d: any) => d.id === est.destinoId) || null
      : null;

    const relacionados = catalogo.establecimientos
      .filter((o: any) => o.id !== est.id && (o.destinoId === est.destinoId || o.estadoId === est.estadoId))
      .slice(0, 3);

    return res.json({
      establecimiento: {
        ...est,
        imagenes: imagenes.length > 0 ? imagenes : est.imagenes,
        imagenPrincipal: imagenes[0] || est.imagenPrincipal,
      },
      habitaciones,
      destino,
      relacionados,
    });
  } catch (err: any) {
    console.error('[Hoteles] Error cargando detalle:', err?.message || err);
    return res.status(502).json({
      error: 'No se pudo obtener el detalle del establecimiento en este momento.',
    });
  }
});

// 3. Buscador rápido unificado (para UnifiedSearchBar de Venezuela Explora)
hotelesRouter.get('/buscar', async (req: Request, res: Response) => {
  const q = normalizarTexto(String(req.query.q || ''));
  const limite = Math.min(20, Math.max(1, parseInt(String(req.query.limite || '6'), 10) || 6));

  if (q.length < 2) {
    return res.json({ query: q, total: 0, establecimientos: [], destinos: [], parques: [] });
  }

  try {
    const catalogo = await obtenerCatalogoConsolidado();

    const establecimientos = catalogo.establecimientos
      .filter((e: any) => {
        const hay = normalizarTexto(
          `${e.nombre} ${e.categoriaNombre} ${e.destinoNombre} ${e.ciudad} ${e.estado} ${e.serviciosTexto}`
        );
        return hay.includes(q);
      })
      .slice(0, limite);

    const destinos = catalogo.destinos
      .filter((d: any) => normalizarTexto(`${d.nombre} ${d.estado} ${d.descripcion}`).includes(q))
      .slice(0, Math.min(4, limite));

    const parques = catalogo.parquesNacionales
      .filter((p: any) => normalizarTexto(`${p.nombre} ${p.ubicacion} ${p.descripcionCorta}`).includes(q))
      .slice(0, Math.min(3, limite));

    return res.json({
      query: q,
      total: establecimientos.length + destinos.length + parques.length,
      establecimientos,
      destinos,
      parques,
    });
  } catch (err: any) {
    return res.json({ query: q, total: 0, establecimientos: [], destinos: [], parques: [] });
  }
});

// 4. Registro opcional de solicitud de reserva directa (estrictamente pendiente de confirmación)
hotelesRouter.post('/solicitud', async (req: Request, res: Response) => {
  const body = req.body || {};
  const establishmentId = Number(body.establishmentId);
  const reservationCode = String(body.reservationCode || '').trim().slice(0, 40);
  const establishmentName = String(body.establishmentName || '').trim().slice(0, 140);
  const guestName = String(body.touristName || 'Huésped (A mano)').trim().slice(0, 120);
  const guestPhone = String(body.touristPhone || 'Vía WhatsApp Directo').trim().slice(0, 60);
  const message = String(body.message || '').trim().slice(0, 2000);

  if (!Number.isFinite(establishmentId) || establishmentId <= 0 || !reservationCode || !establishmentName) {
    return res.status(400).json({ ok: false, error: 'Datos incompletos para registrar la solicitud.' });
  }

  // Registrar lead no bloqueante en el backend de Hoteles de Venezuela si la tabla admite inserción pública
  try {
    const { restBase, key } = getHdvConfig();
    await fetch(`${restBase}/establishment_whatsapp_leads`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        establishment_id: establishmentId,
        establishment_name: establishmentName,
        visitor_name: `${guestName} [${reservationCode}]`,
        visitor_phone: guestPhone,
        message,
        source_page: 'A mano PWA — Hoteles de Venezuela',
      }),
    }).catch(() => {});
  } catch {
    // No bloquear nunca al usuario si la escritura remota no está permitida
  }

  return res.json({
    ok: true,
    reservationCode,
    status: 'solicitud_recibida',
  });
});
