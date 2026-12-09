/**
 * Rutas Backend A MANO:
 * - GET /api/amano/deportes/marcadores?liga=<id>&fecha=<YYYYMMDD> (Proxy ESPN público con caché 60s)
 * - GET /api/amano/comida/buscar?q=<termino> (Proxy Open Food Facts con caché 15m)
 */

import { Router, Request, Response } from 'express';

export const amanoRouter = Router();

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const deportesCache = new Map<string, CacheEntry<any>>();
const comidaCache = new Map<string, CacheEntry<any>>();

interface LigaConfig {
  id: string;
  nombre: string;
  disciplina: 'futbol' | 'beisbol' | 'baloncesto';
  proveedor: 'mlb_stats' | 'espn';
  espnPath?: string;
}

const LIGAS_SOPORTADAS: Record<string, LigaConfig> = {
  lvbp: {
    id: 'lvbp',
    nombre: 'LVBP · Béisbol Venezolano',
    disciplina: 'beisbol',
    proveedor: 'mlb_stats',
  },
  nba: {
    id: 'nba',
    nombre: 'NBA',
    disciplina: 'baloncesto',
    proveedor: 'espn',
    espnPath: 'basketball/nba',
  },
  laliga: {
    id: 'laliga',
    nombre: 'LaLiga (España)',
    disciplina: 'futbol',
    proveedor: 'espn',
    espnPath: 'soccer/esp.1',
  },
  premier: {
    id: 'premier',
    nombre: 'Premier League',
    disciplina: 'futbol',
    proveedor: 'espn',
    espnPath: 'soccer/eng.1',
  },
  champions: {
    id: 'champions',
    nombre: 'UEFA Champions League',
    disciplina: 'futbol',
    proveedor: 'espn',
    espnPath: 'soccer/uefa.champions',
  },
  seriea: {
    id: 'seriea',
    nombre: 'Serie A (Italia)',
    disciplina: 'futbol',
    proveedor: 'espn',
    espnPath: 'soccer/ita.1',
  },
  mls: {
    id: 'mls',
    nombre: 'MLS',
    disciplina: 'futbol',
    proveedor: 'espn',
    espnPath: 'soccer/usa.1',
  },
  mlb: {
    id: 'mlb',
    nombre: 'MLB Béisbol',
    disciplina: 'beisbol',
    proveedor: 'espn',
    espnPath: 'baseball/mlb',
  },
};

function normalizarEstado(state?: string): 'en_vivo' | 'finalizado' | 'programado' {
  if (state === 'in') return 'en_vivo';
  if (state === 'post') return 'finalizado';
  return 'programado';
}

function formatearHoraVenezuela(iso?: string | null): string {
  if (!iso) return 'Programado';
  try {
    return new Date(iso).toLocaleTimeString('es-VE', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'America/Caracas',
    });
  } catch {
    return 'Programado';
  }
}

function traducirEstadoLvbp(game: any): {
  estado: 'en_vivo' | 'finalizado' | 'programado';
  estadoTexto: string;
} {
  const abstract = String(game?.status?.abstractGameState || '');
  const detailed = String(game?.status?.detailedState || '');
  const linescore = game?.linescore || {};

  if (abstract === 'Live') {
    const mitadRaw = String(linescore?.inningState || '').toLowerCase();
    const mitad =
      mitadRaw === 'top'
        ? 'Alta'
        : mitadRaw === 'bottom'
        ? 'Baja'
        : mitadRaw === 'middle'
        ? 'Mitad'
        : mitadRaw === 'end'
        ? 'Fin'
        : '';
    const inn = linescore?.currentInningOrdinal || linescore?.currentInning || '';
    const outs = typeof linescore?.outs === 'number' ? ` · ${linescore.outs} out${linescore.outs === 1 ? '' : 's'}` : '';
    const texto = mitad && inn ? `${mitad} ${inn}${outs}` : detailed || 'En vivo';
    return { estado: 'en_vivo', estadoTexto: texto };
  }

  if (abstract === 'Final') {
    if (detailed.toLowerCase().includes('postponed')) {
      return { estado: 'programado', estadoTexto: 'Pospuesto' };
    }
    const inn = typeof linescore?.currentInning === 'number' ? linescore.currentInning : 9;
    return {
      estado: 'finalizado',
      estadoTexto: inn > 9 ? `Final (${inn} inn)` : 'Final',
    };
  }

  return {
    estado: 'programado',
    estadoTexto: formatearHoraVenezuela(game?.gameDate),
  };
}

function obtenerFechaIsoCaracas(fechaYYYYMMDD?: string): string {
  if (fechaYYYYMMDD && /^\d{8}$/.test(fechaYYYYMMDD)) {
    return `${fechaYYYYMMDD.slice(0, 4)}-${fechaYYYYMMDD.slice(4, 6)}-${fechaYYYYMMDD.slice(6, 8)}`;
  }
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(now);
}

amanoRouter.get('/deportes/marcadores', async (req: Request, res: Response) => {
  const ligaParam = String(req.query.liga || 'lvbp').toLowerCase().trim();
  const liga = LIGAS_SOPORTADAS[ligaParam];

  if (!liga) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Liga no soportada. Usa: lvbp, nba, laliga, premier, champions, seriea, mls o mlb.',
      eventos: [],
    });
  }

  const fechaRaw = String(req.query.fecha || '').replace(/\D/g, '');
  const fechaValida = /^\d{8}$/.test(fechaRaw) ? fechaRaw : '';
  const cacheKey = `${liga.id}:${fechaValida || 'hoy'}`;

  const cached = deportesCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ ...cached.data, desdeCache: true });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8500);

  try {
    // --- PROVEEDOR OFICIAL LVBP (MLB Stats API Winter Leagues: sportId=17, leagueId=135) ---
    if (liga.proveedor === 'mlb_stats') {
      const fechaIso = obtenerFechaIsoCaracas(fechaValida);
      const urlLvbp = `https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=135&date=${fechaIso}&hydrate=linescore,team`;
      const resp = await fetch(urlLvbp, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
      });
      clearTimeout(timeout);

      if (!resp.ok) {
        return res.status(502).json({
          ok: false,
          liga: liga.id,
          ligaNombre: liga.nombre,
          mensaje: `El servicio oficial de la LVBP respondió con estado ${resp.status}.`,
          eventos: [],
        });
      }

      const json = (await resp.json()) as any;
      const rawGames: any[] = Array.isArray(json?.dates?.[0]?.games) ? json.dates[0].games : [];

      const eventos = rawGames.slice(0, 20).map((g: any) => {
        const home = g?.teams?.home || {};
        const away = g?.teams?.away || {};
        const homeTeam = home?.team || {};
        const awayTeam = away?.team || {};
        const { estado, estadoTexto } = traducirEstadoLvbp(g);

        const recordStr = (rec: any) =>
          rec && typeof rec.wins === 'number' && typeof rec.losses === 'number'
            ? `${rec.wins}-${rec.losses}`
            : null;

        return {
          id: `lvbp-${g?.gamePk || Math.random()}`,
          liga: liga.id,
          ligaNombre: liga.nombre,
          disciplina: liga.disciplina,
          nombre: `${awayTeam.name || 'Visitante'} @ ${homeTeam.name || 'Local'}`,
          fechaIso: g?.gameDate || null,
          estado,
          estadoTexto,
          reloj: '',
          estadio: g?.venue?.name || homeTeam?.venue?.name || 'Estadio LVBP',
          local: {
            nombre: homeTeam?.name || 'Local',
            sigla: homeTeam?.abbreviation || 'LOC',
            marcador: typeof home?.score === 'number' ? String(home.score) : '-',
            logo: homeTeam?.id ? `https://www.mlbstatic.com/team-logos/${homeTeam.id}.svg` : null,
            ganador: Boolean(home?.isWinner),
            record: recordStr(home?.leagueRecord),
          },
          visitante: {
            nombre: awayTeam?.name || 'Visitante',
            sigla: awayTeam?.abbreviation || 'VIS',
            marcador: typeof away?.score === 'number' ? String(away.score) : '-',
            logo: awayTeam?.id ? `https://www.mlbstatic.com/team-logos/${awayTeam.id}.svg` : null,
            ganador: Boolean(away?.isWinner),
            record: recordStr(away?.leagueRecord),
          },
        };
      });

      const payload = {
        ok: true,
        liga: liga.id,
        ligaNombre: liga.nombre,
        disciplina: liga.disciplina,
        actualizadoEn: new Date().toISOString(),
        fuente: 'LVBP / MLB Stats API Oficial',
        total: eventos.length,
        eventos,
      };

      deportesCache.set(cacheKey, {
        data: payload,
        expiresAt: Date.now() + 60_000,
      });

      return res.json({ ...payload, desdeCache: false });
    }

    // --- PROVEEDOR ESPN (Fútbol, NBA, MLB) ---
    const url = `https://site.api.espn.com/apis/site/v2/sports/${liga.espnPath}/scoreboard${
      fechaValida ? `?dates=${fechaValida}` : ''
    }`;

    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      return res.status(502).json({
        ok: false,
        liga: liga.id,
        ligaNombre: liga.nombre,
        mensaje: `El proveedor de marcadores respondió con estado ${resp.status}.`,
        eventos: [],
      });
    }

    const json = (await resp.json()) as any;
    const rawEvents = Array.isArray(json?.events) ? json.events : [];

    const eventos = rawEvents.slice(0, 20).map((ev: any) => {
      const comp = ev?.competitions?.[0] || {};
      const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
      const home = competitors.find((c: any) => c.homeAway === 'home') || competitors[0] || {};
      const away = competitors.find((c: any) => c.homeAway === 'away') || competitors[1] || {};
      const statusType = ev?.status?.type || comp?.status?.type || {};

      return {
        id: String(ev?.id || Math.random()),
        liga: liga.id,
        ligaNombre: liga.nombre,
        disciplina: liga.disciplina,
        nombre: ev?.shortName || ev?.name || '',
        fechaIso: ev?.date || null,
        estado: normalizarEstado(statusType?.state),
        estadoTexto: statusType?.shortDetail || statusType?.description || 'Programado',
        reloj: ev?.status?.displayClock || comp?.status?.displayClock || '',
        estadio: comp?.venue?.fullName || null,
        local: {
          nombre: home?.team?.shortDisplayName || home?.team?.displayName || 'Local',
          sigla: home?.team?.abbreviation || 'LOC',
          marcador: home?.score ?? '-',
          logo: home?.team?.logo || null,
          ganador: Boolean(home?.winner),
          record: home?.records?.[0]?.summary || null,
        },
        visitante: {
          nombre: away?.team?.shortDisplayName || away?.team?.displayName || 'Visitante',
          sigla: away?.team?.abbreviation || 'VIS',
          marcador: away?.score ?? '-',
          logo: away?.team?.logo || null,
          ganador: Boolean(away?.winner),
          record: away?.records?.[0]?.summary || null,
        },
      };
    });

    const payload = {
      ok: true,
      liga: liga.id,
      ligaNombre: liga.nombre,
      disciplina: liga.disciplina,
      actualizadoEn: new Date().toISOString(),
      fuente: 'ESPN Scoreboard API',
      total: eventos.length,
      eventos,
    };

    deportesCache.set(cacheKey, {
      data: payload,
      expiresAt: Date.now() + 60_000,
    });

    return res.json({ ...payload, desdeCache: false });
  } catch (err: any) {
    clearTimeout(timeout);
    return res.status(503).json({
      ok: false,
      liga: liga.id,
      ligaNombre: liga.nombre,
      mensaje:
        err?.name === 'AbortError'
          ? 'Tiempo de espera agotado consultando marcadores deportivos.'
          : 'No se pudo conectar con la fuente de marcadores en este momento.',
      eventos: [],
    });
  }
});

amanoRouter.get('/comida/buscar', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().slice(0, 80);

  if (q.length < 2) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Escribe al menos 2 caracteres para buscar alimentos en Open Food Facts.',
      productos: [],
    });
  }

  const cacheKey = q.toLowerCase();
  const cached = comidaCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ ...cached.data, desdeCache: true });
  }

  const params = new URLSearchParams({
    q,
    page_size: '12',
    fields:
      'code,product_name,product_name_es,brands,nutriscore_grade,nova_group,nutriments,quantity,image_small_url,image_front_small_url,serving_size,ingredients_text_es,ingredients_text,allergens_from_ingredients',
  });

  const url = `https://search.openfoodfacts.org/search?${params.toString()}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AManoSuperApp/1.0 (contacto: guagozubillaga@gmail.com)',
      },
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      return res.status(502).json({
        ok: false,
        mensaje: `Open Food Facts respondió con estado ${resp.status}.`,
        productos: [],
      });
    }

    const json = (await resp.json()) as any;
    const rawProducts = Array.isArray(json?.hits)
      ? json.hits
      : Array.isArray(json?.products)
      ? json.products
      : [];

    const productos = rawProducts
      .map((p: any) => {
        const nombre = (p?.product_name_es || p?.product_name || '').trim();
        if (!nombre) return null;
        const marca = Array.isArray(p?.brands)
          ? p.brands.filter(Boolean).join(', ')
          : typeof p?.brands === 'string' && p.brands.trim()
          ? p.brands.trim()
          : 'Marca no especificada';
        const n = p?.nutriments || {};
        const kcal =
          typeof n['energy-kcal_100g'] === 'number'
            ? Math.round(n['energy-kcal_100g'])
            : typeof n['energy-kcal'] === 'number'
            ? Math.round(n['energy-kcal'])
            : null;
        const ingredientesRaw = (p?.ingredients_text_es || p?.ingredients_text || '').trim();
        const alergenosRaw = typeof p?.allergens_from_ingredients === 'string'
          ? p.allergens_from_ingredients.replace(/\ben:|es:/gi, '').trim()
          : '';
        return {
          codigo: String(p?.code || ''),
          nombre,
          marca,
          cantidad: p?.quantity || p?.serving_size || null,
          imagen: p?.image_front_small_url || p?.image_small_url || null,
          ingredientes: ingredientesRaw || null,
          alergenos: alergenosRaw || null,
          nutriscore:
            typeof p?.nutriscore_grade === 'string' && /^[a-e]$/i.test(p.nutriscore_grade)
              ? p.nutriscore_grade.toUpperCase()
              : null,
          nova: typeof p?.nova_group === 'number' ? p.nova_group : null,
          por100g: {
            kcal,
            proteinas: typeof n.proteins_100g === 'number' ? Number(n.proteins_100g.toFixed(1)) : null,
            carbohidratos:
              typeof n.carbohydrates_100g === 'number' ? Number(n.carbohydrates_100g.toFixed(1)) : null,
            azucares: typeof n.sugars_100g === 'number' ? Number(n.sugars_100g.toFixed(1)) : null,
            grasas: typeof n.fat_100g === 'number' ? Number(n.fat_100g.toFixed(1)) : null,
            sal: typeof n.salt_100g === 'number' ? Number(n.salt_100g.toFixed(2)) : null,
          },
        };
      })
      .filter(Boolean);

    const payload = {
      ok: true,
      query: q,
      total: productos.length,
      fuente: 'Open Food Facts (ODbL)',
      productos,
    };

    comidaCache.set(cacheKey, {
      data: payload,
      expiresAt: Date.now() + 15 * 60_000,
    });

    return res.json({ ...payload, desdeCache: false });
  } catch (err: any) {
    clearTimeout(timeout);
    return res.status(503).json({
      ok: false,
      mensaje:
        err?.name === 'AbortError'
          ? 'Tiempo de espera agotado al consultar Open Food Facts.'
          : 'No se pudo consultar Open Food Facts en este momento.',
      productos: [],
    });
  }
});

amanoRouter.get('/comida/producto/:codigo', async (req: Request, res: Response) => {
  const codigo = String(req.params.codigo || '').replace(/\D/g, '').slice(0, 20);

  if (codigo.length < 6) {
    return res.status(400).json({
      ok: false,
      encontrado: false,
      mensaje: 'Código de barras inválido. Debe tener al menos 6 dígitos.',
    });
  }

  const cacheKey = `barcode:${codigo}`;
  const cached = comidaCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ ...cached.data, desdeCache: true });
  }

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AManoSuperApp/1.0 (contacto: guagozubillaga@gmail.com)',
      },
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      return res.json({
        ok: true,
        encontrado: false,
        mensaje: 'Producto no encontrado en Open Food Facts.',
      });
    }

    const json = (await resp.json()) as any;
    if (json?.status !== 1 || !json?.product) {
      return res.json({
        ok: true,
        encontrado: false,
        mensaje: 'No encontramos ese código de barras en Open Food Facts.',
      });
    }

    const p = json.product;
    const nombre = (
      p?.product_name_es ||
      p?.product_name ||
      p?.generic_name_es ||
      p?.generic_name ||
      'Producto sin nombre'
    ).trim();
    const marca =
      typeof p?.brands === 'string' && p.brands.trim()
        ? p.brands.trim()
        : p?.brand_owner || 'Marca no especificada';
    const n = p?.nutriments || {};
    const kcal =
      typeof n['energy-kcal_100g'] === 'number'
        ? Math.round(n['energy-kcal_100g'])
        : typeof n['energy-kcal'] === 'number'
        ? Math.round(n['energy-kcal'])
        : null;
    const ingredientesRaw = (p?.ingredients_text_es || p?.ingredients_text || '').trim();
    const alergenosRaw =
      typeof p?.allergens_from_ingredients === 'string' && p.allergens_from_ingredients.trim()
        ? p.allergens_from_ingredients.replace(/\b(?:en|es|fr):/gi, '').trim()
        : '';

    const producto = {
      codigo,
      nombre,
      marca,
      cantidad: p?.quantity || p?.serving_size || null,
      imagen: p?.image_front_small_url || p?.image_small_url || p?.image_url || null,
      ingredientes: ingredientesRaw || null,
      alergenos: alergenosRaw || null,
      nutriscore:
        typeof p?.nutriscore_grade === 'string' && /^[a-e]$/i.test(p.nutriscore_grade)
          ? p.nutriscore_grade.toUpperCase()
          : null,
      nova: typeof p?.nova_group === 'number' ? p.nova_group : null,
      por100g: {
        kcal,
        proteinas: typeof n.proteins_100g === 'number' ? Number(n.proteins_100g.toFixed(1)) : null,
        carbohidratos:
          typeof n.carbohydrates_100g === 'number' ? Number(n.carbohydrates_100g.toFixed(1)) : null,
        azucares: typeof n.sugars_100g === 'number' ? Number(n.sugars_100g.toFixed(1)) : null,
        grasas: typeof n.fat_100g === 'number' ? Number(n.fat_100g.toFixed(1)) : null,
        sal: typeof n.salt_100g === 'number' ? Number(n.salt_100g.toFixed(2)) : null,
      },
    };

    const payload = {
      ok: true,
      encontrado: true,
      fuente: 'Open Food Facts (ODbL)',
      producto,
    };

    comidaCache.set(cacheKey, {
      data: payload,
      expiresAt: Date.now() + 15 * 60_000,
    });

    return res.json({ ...payload, desdeCache: false });
  } catch (err: any) {
    clearTimeout(timeout);
    return res.status(503).json({
      ok: false,
      encontrado: false,
      mensaje:
        err?.name === 'AbortError'
          ? 'Tiempo de espera agotado al consultar Open Food Facts.'
          : 'No se pudo consultar el producto en este momento.',
    });
  }
});
