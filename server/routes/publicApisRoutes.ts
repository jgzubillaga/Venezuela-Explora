import { Router, Request, Response } from 'express';

export const publicApisRouter = Router();

// ============================================================================
// SEGURIDAD: LISTA BLANCA ESTRICTA DE HOSTS Y CACHÉ CON TTL EN MEMORIA
// ============================================================================

const ALLOWED_HOSTS = new Set([
  'api.open-meteo.com',
  'api.opentopodata.org',
  'earthquake.usgs.gov',
  'vpic.nhtsa.dot.gov',
  'api.nhtsa.gov',
  'www.fueleconomy.gov',
  'de1.api.radio-browser.info',
  'api.inaturalist.org',
  'date.nager.at',
  'cdn.jsdelivr.net',
  'api.coingecko.com',
  'api.worldbank.org',
]);

interface CacheEntry<T> {
  data: T;
  expiraEn: number;
}

const cacheMemoria = new Map<string, CacheEntry<unknown>>();
const MAX_CACHE_SIZE = 400;

function leerCache<T>(clave: string): T | null {
  const item = cacheMemoria.get(clave);
  if (!item) return null;
  if (Date.now() > item.expiraEn) {
    cacheMemoria.delete(clave);
    return null;
  }
  return item.data as T;
}

function guardarCache<T>(clave: string, data: T, ttlMs: number): void {
  if (cacheMemoria.size >= MAX_CACHE_SIZE) {
    const firstKey = cacheMemoria.keys().next().value;
    if (firstKey) cacheMemoria.delete(firstKey);
  }
  cacheMemoria.set(clave, { data, expiraEn: Date.now() + ttlMs });
}

async function fetchJsonSeguro<T = any>(urlString: string, timeoutMs = 10_000): Promise<T> {
  const parsed = new URL(urlString);
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error('Host externo no permitido');
  }

  const resp = await fetch(urlString, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'VenezuelaExplora-PWA/2.0',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }

  return (await resp.json()) as T;
}

// ============================================================================
// CATÁLOGO OFICIAL DE LOS 24 ESTADOS DE VENEZUELA (COORDENADAS DE CAPITALES)
// ============================================================================

export interface EstadoCoord {
  id: string;
  nombre: string;
  capital: string;
  lat: number;
  lon: number;
}

export const ESTADOS_VE_COORDS: readonly EstadoCoord[] = [
  { id: 'distrito-capital', nombre: 'Distrito Capital', capital: 'Caracas', lat: 10.4806, lon: -66.9036 },
  { id: 'amazonas', nombre: 'Amazonas', capital: 'Puerto Ayacucho', lat: 5.6639, lon: -67.6236 },
  { id: 'anzoategui', nombre: 'Anzoátegui', capital: 'Barcelona', lat: 10.1362, lon: -64.6862 },
  { id: 'apure', nombre: 'Apure', capital: 'San Fernando de Apure', lat: 7.8878, lon: -67.4724 },
  { id: 'aragua', nombre: 'Aragua', capital: 'Maracay', lat: 10.2469, lon: -67.5958 },
  { id: 'barinas', nombre: 'Barinas', capital: 'Barinas', lat: 8.6226, lon: -70.2075 },
  { id: 'bolivar', nombre: 'Bolívar', capital: 'Ciudad Bolívar', lat: 8.1292, lon: -63.5409 },
  { id: 'carabobo', nombre: 'Carabobo', capital: 'Valencia', lat: 10.162, lon: -68.0077 },
  { id: 'cojedes', nombre: 'Cojedes', capital: 'San Carlos', lat: 9.6612, lon: -68.5827 },
  { id: 'delta-amacuro', nombre: 'Delta Amacuro', capital: 'Tucupita', lat: 9.0581, lon: -62.05 },
  { id: 'falcon', nombre: 'Falcón', capital: 'Coro', lat: 11.4045, lon: -69.6734 },
  { id: 'guarico', nombre: 'Guárico', capital: 'San Juan de los Morros', lat: 9.9115, lon: -67.3538 },
  { id: 'la-guaira', nombre: 'La Guaira', capital: 'La Guaira', lat: 10.599, lon: -66.9332 },
  { id: 'lara', nombre: 'Lara', capital: 'Barquisimeto', lat: 10.0647, lon: -69.357 },
  { id: 'merida', nombre: 'Mérida', capital: 'Mérida', lat: 8.5897, lon: -71.1561 },
  { id: 'miranda', nombre: 'Miranda', capital: 'Los Teques', lat: 10.3445, lon: -67.0433 },
  { id: 'monagas', nombre: 'Monagas', capital: 'Maturín', lat: 9.7457, lon: -63.1832 },
  { id: 'nueva-esparta', nombre: 'Nueva Esparta', capital: 'La Asunción', lat: 11.0333, lon: -63.8628 },
  { id: 'portuguesa', nombre: 'Portuguesa', capital: 'Guanare', lat: 9.0418, lon: -69.7421 },
  { id: 'sucre', nombre: 'Sucre', capital: 'Cumaná', lat: 10.4539, lon: -64.1826 },
  { id: 'tachira', nombre: 'Táchira', capital: 'San Cristóbal', lat: 7.7669, lon: -72.225 },
  { id: 'trujillo', nombre: 'Trujillo', capital: 'Trujillo', lat: 9.3667, lon: -70.4331 },
  { id: 'yaracuy', nombre: 'Yaracuy', capital: 'San Felipe', lat: 10.3399, lon: -68.7425 },
  { id: 'zulia', nombre: 'Zulia', capital: 'Maracaibo', lat: 10.6545, lon: -71.6406 },
];

const MAPA_ESTADOS = new Map(ESTADOS_VE_COORDS.map((e) => [e.id, e]));

function describirCodigoClimaWmo(code: number): string {
  const tabla: Record<number, string> = {
    0: 'Despejado',
    1: 'Mayormente despejado',
    2: 'Parcialmente nublado',
    3: 'Nublado',
    45: 'Neblina',
    48: 'Neblina densa',
    51: 'Llovizna ligera',
    53: 'Llovizna moderada',
    55: 'Llovizna intensa',
    61: 'Lluvia ligera',
    63: 'Lluvia moderada',
    65: 'Lluvia fuerte',
    80: 'Chubascos ligeros',
    81: 'Chubascos moderados',
    82: 'Chubascos fuertes',
    95: 'Tormenta eléctrica',
    96: 'Tormenta con granizo',
    99: 'Tormenta severa',
  };
  return tabla[code] || 'Condición variable';
}

// ============================================================================
// 1. CLIMA (Open-Meteo) + ALTITUD (Open Topo Data) + SISMOS (USGS)
// ============================================================================

publicApisRouter.get('/clima-sismos', async (req: Request, res: Response) => {
  const estadoId = typeof req.query.estado === 'string' ? req.query.estado.trim().toLowerCase() : 'distrito-capital';
  const estado = MAPA_ESTADOS.get(estadoId) || ESTADOS_VE_COORDS[0];

  const claveClima = `clima:${estado.id}`;
  const claveSismos = 'sismos:ve';

  try {
    // Clima + Altitud con caché de 10 min
    let climaPayload = leerCache<any>(claveClima);
    if (!climaPayload) {
      const urlMeteo =
        `https://api.open-meteo.com/v1/forecast?latitude=${estado.lat}&longitude=${estado.lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset` +
        `&timezone=America%2FCaracas&forecast_days=5`;

      const urlTopo = `https://api.opentopodata.org/v1/srtm90m?locations=${estado.lat},${estado.lon}`;

      const [meteoRes, topoRes] = await Promise.allSettled([
        fetchJsonSeguro<any>(urlMeteo),
        fetchJsonSeguro<any>(urlTopo, 6000),
      ]);

      if (meteoRes.status === 'fulfilled') {
        const m = meteoRes.value;
        const elevacion =
          topoRes.status === 'fulfilled'
            ? topoRes.value?.results?.[0]?.elevation ?? m.elevation ?? null
            : m.elevation ?? null;

        const cur = m.current || {};
        const daily = m.daily || {};
        const pronostico = (daily.time || []).map((fecha: string, idx: number) => ({
          fecha,
          codigoClima: daily.weather_code?.[idx] ?? 0,
          descripcion: describirCodigoClimaWmo(daily.weather_code?.[idx] ?? 0),
          tempMax: daily.temperature_2m_max?.[idx] ?? null,
          tempMin: daily.temperature_2m_min?.[idx] ?? null,
          probLluvia: daily.precipitation_probability_max?.[idx] ?? null,
          indiceUvMax: daily.uv_index_max?.[idx] ?? null,
          amanecer: daily.sunrise?.[idx] ?? null,
          atardecer: daily.sunset?.[idx] ?? null,
        }));

        climaPayload = {
          estado,
          elevacionMetros: typeof elevacion === 'number' ? Math.round(elevacion) : null,
          actual: {
            temperatura: cur.temperature_2m ?? null,
            sensacionTermica: cur.apparent_temperature ?? null,
            humedad: cur.relative_humidity_2m ?? null,
            precipitacionMm: cur.precipitation ?? 0,
            vientoKmh: cur.wind_speed_10m ?? null,
            codigoClima: cur.weather_code ?? 0,
            descripcion: describirCodigoClimaWmo(cur.weather_code ?? 0),
            horaObservacion: cur.time ?? null,
          },
          pronostico,
          fuenteClima: 'Open-Meteo (ECMWF/GFS)',
          fuenteAltitud: topoRes.status === 'fulfilled' ? 'Open Topo Data (SRTM 90m)' : 'Open-Meteo DEM',
        };
        guardarCache(claveClima, climaPayload, 10 * 60_000);
      }
    }

    // Sismos USGS Venezuela + Caribe (caché 5 min)
    let sismosPayload = leerCache<any[]>(claveSismos);
    if (!sismosPayload) {
      try {
        const urlUsgs =
          'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson' +
          '&minlatitude=0.5&maxlatitude=15.5&minlongitude=-74.0&maxlongitude=-59.0' +
          '&limit=15&orderby=time';
        const geo = await fetchJsonSeguro<any>(urlUsgs, 9000);
        sismosPayload = (geo?.features || []).map((f: any) => ({
          id: String(f.id || ''),
          magnitud: typeof f.properties?.mag === 'number' ? Number(f.properties.mag.toFixed(1)) : null,
          lugar: String(f.properties?.place || 'Región Venezuela / Caribe'),
          fechaIso: f.properties?.time ? new Date(f.properties.time).toISOString() : null,
          profundidadKm:
            typeof f.geometry?.coordinates?.[2] === 'number'
              ? Number(f.geometry.coordinates[2].toFixed(1))
              : null,
          lat: f.geometry?.coordinates?.[1] ?? null,
          lon: f.geometry?.coordinates?.[0] ?? null,
          tsunami: Boolean(f.properties?.tsunami),
          urlOficial: typeof f.properties?.url === 'string' && f.properties.url.startsWith('https://')
            ? f.properties.url
            : null,
        }));
        guardarCache(claveSismos, sismosPayload, 5 * 60_000);
      } catch {
        sismosPayload = [];
      }
    }

    return res.json({
      estados: ESTADOS_VE_COORDS,
      clima: climaPayload,
      sismos: sismosPayload,
      fuenteSismos: 'USGS Earthquake Hazards Program',
      actualizadoEn: new Date().toISOString(),
    });
  } catch {
    return res.status(503).json({
      error: 'No se pudo consultar el clima ni el monitor sísmico en este momento.',
    });
  }
});

// ============================================================================
// 2. CONSULTA VEHICULAR: NHTSA VIN + NHTSA RECALLS + FUELECONOMY EPA
// ============================================================================

publicApisRouter.get('/vehiculos/vin/:vin', async (req: Request, res: Response) => {
  const vinLimpio = (req.params.vin || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vinLimpio)) {
    return res.status(400).json({
      error: 'El VIN debe tener exactamente 17 caracteres alfanuméricos válidos (sin letras I, O ni Q).',
    });
  }

  const clave = `vin:${vinLimpio}`;
  const cacheado = leerCache<any>(clave);
  if (cacheado) {
    return res.json(cacheado);
  }

  try {
    const nhtsaUrl = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vinLimpio)}?format=json`;
    const data = await fetchJsonSeguro<any>(nhtsaUrl);
    const r = data?.Results?.[0];

    if (!r || (!r.Make && !r.Model && !r.ModelYear)) {
      return res.status(404).json({
        error: 'No se encontraron especificaciones oficiales para ese VIN en el catálogo NHTSA vPIC.',
      });
    }

    const marca = String(r.Make || '').trim();
    const modelo = String(r.Model || '').trim();
    const anio = String(r.ModelYear || '').trim();

    // Consultar Recalls oficiales NHTSA si tenemos marca, modelo y año
    let recalls: Array<{
      campana: string;
      componente: string;
      resumen: string;
      consecuencia: string;
      remedio: string;
      fechaReporte: string;
    }> = [];

    if (marca && modelo && /^\d{4}$/.test(anio)) {
      try {
        const recallUrl =
          `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(marca)}` +
          `&model=${encodeURIComponent(modelo)}&modelYear=${encodeURIComponent(anio)}`;
        const recallJson = await fetchJsonSeguro<any>(recallUrl, 7000);
        recalls = (recallJson?.results || []).slice(0, 12).map((item: any) => ({
          campana: String(item.NHTSACampaignNumber || 'Sin código'),
          componente: String(item.Component || 'No especificado'),
          resumen: String(item.Summary || ''),
          consecuencia: String(item.Consequence || ''),
          remedio: String(item.Remedy || ''),
          fechaReporte: String(item.ReportReceivedDate || ''),
        }));
      } catch {
        recalls = [];
      }
    }

    const payload = {
      vin: vinLimpio,
      vehiculo: {
        marca: marca || 'No especificada',
        modelo: modelo || 'No especificado',
        anio: anio || 'No especificado',
        fabricante: String(r.Manufacturer || '').trim() || 'No especificado',
        tipoVehiculo: String(r.VehicleType || '').trim() || 'No especificado',
        carroceria: String(r.BodyClass || '').trim() || 'No especificada',
        puertas: String(r.Doors || '').trim() || null,
        cilindros: String(r.EngineCylinders || '').trim() || null,
        cilindradaLitros: String(r.DisplacementL || '').trim() || null,
        combustible: String(r.FuelTypePrimary || '').trim() || 'No especificado',
        traccion: String(r.DriveType || '').trim() || 'No especificada',
        transmision: String(r.TransmissionStyle || '').trim() || 'No especificada',
        paisPlanta: String(r.PlantCountry || '').trim() || 'No especificado',
        ciudadPlanta: String(r.PlantCity || '').trim() || null,
        bolsasAire: String(r.AirBagLocFront || '').trim() || null,
        abs: String(r.ABS || '').trim() || null,
        codigoErrorNhtsa: String(r.ErrorCode || '0'),
        notaNhtsa: String(r.ErrorText || ''),
      },
      recalls,
      fuente: 'NHTSA vPIC & Recalls API (EE. UU.)',
    };

    guardarCache(clave, payload, 24 * 60 * 60_000);
    return res.json(payload);
  } catch {
    return res.status(503).json({
      error: 'El servicio NHTSA vPIC no respondió en este momento. Intenta de nuevo.',
    });
  }
});

function normalizarMenuFuelEconomy(json: any): Array<{ text: string; value: string }> {
  const items = json?.menuItem;
  if (!items) return [];
  const arr = Array.isArray(items) ? items : [items];
  return arr
    .filter((i) => i && i.text && i.value)
    .map((i) => ({ text: String(i.text), value: String(i.value) }));
}

publicApisRouter.get('/vehiculos/combustible/marcas', async (req: Request, res: Response) => {
  const year = Number(req.query.year) || 2022;
  if (!Number.isInteger(year) || year < 1984 || year > 2027) {
    return res.status(400).json({ error: 'Año fuera del rango admitido (1984–2027).' });
  }
  const clave = `fuel:makes:${year}`;
  const cached = leerCache<any>(clave);
  if (cached) return res.json(cached);

  try {
    const json = await fetchJsonSeguro<any>(
      `https://www.fueleconomy.gov/ws/rest/vehicle/menu/make?year=${year}`
    );
    const marcas = normalizarMenuFuelEconomy(json);
    const payload = { year, marcas, fuente: 'FuelEconomy.gov (EPA)' };
    guardarCache(clave, payload, 24 * 60 * 60_000);
    return res.json(payload);
  } catch {
    return res.status(503).json({ error: 'No se pudo cargar el listado de marcas desde FuelEconomy.gov.' });
  }
});

publicApisRouter.get('/vehiculos/combustible/modelos', async (req: Request, res: Response) => {
  const year = Number(req.query.year) || 2022;
  const make = typeof req.query.make === 'string' ? req.query.make.trim().slice(0, 60) : '';
  if (!Number.isInteger(year) || year < 1984 || year > 2027 || !make) {
    return res.status(400).json({ error: 'Año y marca válidos son obligatorios.' });
  }
  const clave = `fuel:models:${year}:${make.toLowerCase()}`;
  const cached = leerCache<any>(clave);
  if (cached) return res.json(cached);

  try {
    const json = await fetchJsonSeguro<any>(
      `https://www.fueleconomy.gov/ws/rest/vehicle/menu/model?year=${year}&make=${encodeURIComponent(make)}`
    );
    const modelos = normalizarMenuFuelEconomy(json);
    const payload = { year, make, modelos, fuente: 'FuelEconomy.gov (EPA)' };
    guardarCache(clave, payload, 24 * 60 * 60_000);
    return res.json(payload);
  } catch {
    return res.status(503).json({ error: 'No se pudo cargar los modelos desde FuelEconomy.gov.' });
  }
});

publicApisRouter.get('/vehiculos/combustible/opciones', async (req: Request, res: Response) => {
  const year = Number(req.query.year) || 2022;
  const make = typeof req.query.make === 'string' ? req.query.make.trim().slice(0, 60) : '';
  const model = typeof req.query.model === 'string' ? req.query.model.trim().slice(0, 80) : '';
  if (!Number.isInteger(year) || year < 1984 || year > 2027 || !make || !model) {
    return res.status(400).json({ error: 'Año, marca y modelo son obligatorios.' });
  }
  const clave = `fuel:options:${year}:${make.toLowerCase()}:${model.toLowerCase()}`;
  const cached = leerCache<any>(clave);
  if (cached) return res.json(cached);

  try {
    const json = await fetchJsonSeguro<any>(
      `https://www.fueleconomy.gov/ws/rest/vehicle/menu/options?year=${year}&make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`
    );
    const opciones = normalizarMenuFuelEconomy(json);
    const payload = { year, make, model, opciones, fuente: 'FuelEconomy.gov (EPA)' };
    guardarCache(clave, payload, 24 * 60 * 60_000);
    return res.json(payload);
  } catch {
    return res.status(503).json({ error: 'No se pudieron cargar las versiones desde FuelEconomy.gov.' });
  }
});

publicApisRouter.get('/vehiculos/combustible/detalle/:id', async (req: Request, res: Response) => {
  const id = (req.params.id || '').trim();
  if (!/^\d{1,7}$/.test(id)) {
    return res.status(400).json({ error: 'Identificador de vehículo inválido.' });
  }
  const clave = `fuel:detail:${id}`;
  const cached = leerCache<any>(clave);
  if (cached) return res.json(cached);

  try {
    const v = await fetchJsonSeguro<any>(`https://www.fueleconomy.gov/ws/rest/vehicle/${id}`);
    const mpgCiudad = Number(v.city08) || 0;
    const mpgAutopista = Number(v.highway08) || 0;
    const mpgCombinado = Number(v.comb08) || 0;
    const factorMpgAKmL = 0.425144;

    const kmLCiudad = Number((mpgCiudad * factorMpgAKmL).toFixed(2));
    const kmLAutopista = Number((mpgAutopista * factorMpgAKmL).toFixed(2));
    const kmLCombinado = Number((mpgCombinado * factorMpgAKmL).toFixed(2));
    const litrosPor100Km = kmLCombinado > 0 ? Number((100 / kmLCombinado).toFixed(2)) : null;

    const payload = {
      id,
      anio: v.year,
      marca: v.make,
      modelo: v.model,
      clase: v.VClass || 'Vehículo',
      combustible: v.fuelType1 || v.fuelType || 'Gasolina',
      transmision: v.trany || 'No especificada',
      traccion: v.drive || 'No especificada',
      cilindros: v.cylinders || null,
      motorLitros: v.displ || null,
      rendimiento: {
        mpgCiudad,
        mpgAutopista,
        mpgCombinado,
        kmLCiudad,
        kmLAutopista,
        kmLCombinado,
        litrosPor100Km,
      },
      co2GramosPorKm: typeof v.co2TailpipeGpm === 'number' ? Math.round(v.co2TailpipeGpm / 1.60934) : null,
      fuente: 'FuelEconomy.gov (EPA)',
    };

    guardarCache(clave, payload, 24 * 60 * 60_000);
    return res.json(payload);
  } catch {
    return res.status(503).json({ error: 'No se pudo obtener la ficha de consumo desde FuelEconomy.gov.' });
  }
});

// ============================================================================
// 3. RADIO VENEZUELA EN VIVO (Radio Browser)
// ============================================================================

publicApisRouter.get('/radio', async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 60) : '';
  const clave = 'radio:ve:top';

  try {
    let estaciones = leerCache<any[]>(clave);
    if (!estaciones) {
      const raw = await fetchJsonSeguro<any[]>(
        'https://de1.api.radio-browser.info/json/stations/bycountrycodeexact/VE?limit=80&order=votes&reverse=true&hidebroken=true',
        10_000
      );

      estaciones = (Array.isArray(raw) ? raw : [])
        .filter((s) => {
          const url = String(s.url_resolved || s.url || '').trim();
          return (url.startsWith('https://') || url.startsWith('http://')) && Boolean(s.name?.trim());
        })
        .map((s) => ({
          id: String(s.stationuuid || ''),
          nombre: String(s.name || '').trim(),
          streamUrl: String(s.url_resolved || s.url || '').trim(),
          web: typeof s.homepage === 'string' && s.homepage.startsWith('http') ? s.homepage : null,
          estado: String(s.state || 'Venezuela').trim() || 'Venezuela',
          etiquetas: String(s.tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 4),
          codec: String(s.codec || 'MP3'),
          bitrate: Number(s.bitrate) || 0,
          votos: Number(s.votes) || 0,
        }));

      guardarCache(clave, estaciones, 30 * 60_000);
    }

    const filtradas = q
      ? estaciones.filter(
          (e) =>
            e.nombre.toLowerCase().includes(q) ||
            e.estado.toLowerCase().includes(q) ||
            e.etiquetas.some((t: string) => t.toLowerCase().includes(q))
        )
      : estaciones;

    return res.json({
      total: filtradas.length,
      estaciones: filtradas.slice(0, 40),
      fuente: 'Radio Browser (Directorio abierto comunitario)',
    });
  } catch {
    return res.status(503).json({
      error: 'No se pudo cargar el directorio de emisoras venezolanas en este momento.',
    });
  }
});

// ============================================================================
// 4. BIODIVERSIDAD DE VENEZUELA (iNaturalist)
// ============================================================================

const GRUPOS_INAT_PERMITIDOS = new Set([
  'all',
  'Aves',
  'Mammalia',
  'Plantae',
  'Reptilia',
  'Amphibia',
  'Insecta',
]);

publicApisRouter.get('/biodiversidad', async (req: Request, res: Response) => {
  const grupoRaw = typeof req.query.grupo === 'string' ? req.query.grupo.trim() : 'all';
  const grupo = GRUPOS_INAT_PERMITIDOS.has(grupoRaw) ? grupoRaw : 'all';
  const clave = `inat:ve:${grupo}`;

  const cached = leerCache<any>(clave);
  if (cached) return res.json(cached);

  try {
    const paramGrupo = grupo !== 'all' ? `&iconic_taxa=${encodeURIComponent(grupo)}` : '';
    const url =
      `https://api.inaturalist.org/v1/observations/species_counts?place_id=1303&per_page=18&locale=es${paramGrupo}`;
    const data = await fetchJsonSeguro<any>(url, 10_000);

    const especies = (data?.results || []).map((item: any) => {
      const t = item.taxon || {};
      const foto = t.default_photo?.medium_url || t.default_photo?.square_url || null;
      return {
        id: t.id,
        nombreComun: t.preferred_common_name || t.name || 'Especie registrada',
        nombreCientifico: t.name || '',
        grupo: t.iconic_taxon_name || 'Biodiversidad',
        observaciones: Number(item.count) || 0,
        fotoUrl: typeof foto === 'string' && foto.startsWith('https://') ? foto : null,
        atribucionFoto: t.default_photo?.attribution || null,
        wikipediaUrl:
          typeof t.wikipedia_url === 'string' && t.wikipedia_url.startsWith('https://')
            ? t.wikipedia_url
            : null,
        amenazada: Boolean(t.threatened),
        endemica: Boolean(t.endemic),
      };
    });

    const payload = {
      grupo,
      totalEspeciesRegistradas: Number(data?.total_results) || especies.length,
      especies,
      fuente: 'iNaturalist (Observaciones verificadas en Venezuela)',
    };

    guardarCache(clave, payload, 60 * 60_000);
    return res.json(payload);
  } catch {
    return res.status(503).json({
      error: 'No se pudo consultar el catálogo de biodiversidad en iNaturalist.',
    });
  }
});

// ============================================================================
// 5. PANORAMA: DIVISAS (Currency-API) + CRIPTO (CoinGecko) + FERIADOS (Nager)
//    + BANCO MUNDIAL (World Bank)
// ============================================================================

publicApisRouter.get('/panorama', async (req: Request, res: Response) => {
  const anioActual = new Date().getFullYear();
  const clave = `panorama:ve:${anioActual}`;
  const cached = leerCache<any>(clave);
  if (cached) return res.json(cached);

  const [fxRes, cryptoRes, feriadosRes, wbPopRes, wbLifeRes, wbUrbanRes] =
    await Promise.allSettled([
      fetchJsonSeguro<any>(
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
        8000
      ),
      fetchJsonSeguro<any>(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether,tron,solana&vs_currencies=usd&include_24hr_change=true',
        8000
      ),
      fetchJsonSeguro<any[]>(
        `https://date.nager.at/api/v3/PublicHolidays/${anioActual}/VE`,
        8000
      ),
      fetchJsonSeguro<any>(
        'https://api.worldbank.org/v2/country/VEN/indicator/SP.POP.TOTL?format=json&per_page=5',
        8000
      ),
      fetchJsonSeguro<any>(
        'https://api.worldbank.org/v2/country/VEN/indicator/SP.DYN.LE00.IN?format=json&per_page=5',
        8000
      ),
      fetchJsonSeguro<any>(
        'https://api.worldbank.org/v2/country/VEN/indicator/SP.URB.TOTL.IN.ZS?format=json&per_page=5',
        8000
      ),
    ]);

  // Divisas regionales para remesas (base USD)
  const divisasObjetivo = [
    { codigo: 'VES', clave: 'ves', nombre: 'Bolívar venezolano (ref. global)', simbolo: 'Bs.' },
    { codigo: 'COP', clave: 'cop', nombre: 'Peso colombiano', simbolo: 'COP' },
    { codigo: 'BRL', clave: 'brl', nombre: 'Real brasileño', simbolo: 'R$' },
    { codigo: 'EUR', clave: 'eur', nombre: 'Euro', simbolo: '€' },
    { codigo: 'CLP', clave: 'clp', nombre: 'Peso chileno', simbolo: 'CLP' },
    { codigo: 'PEN', clave: 'pen', nombre: 'Sol peruano', simbolo: 'S/' },
    { codigo: 'MXN', clave: 'mxn', nombre: 'Peso mexicano', simbolo: 'MX$' },
    { codigo: 'ARS', clave: 'ars', nombre: 'Peso argentino', simbolo: 'AR$' },
    { codigo: 'DOP', clave: 'dop', nombre: 'Peso dominicano', simbolo: 'RD$' },
  ];

  const divisasFecha = fxRes.status === 'fulfilled' ? fxRes.value?.date || null : null;
  const usdMap = fxRes.status === 'fulfilled' ? fxRes.value?.usd || {} : {};
  const divisas = divisasObjetivo
    .map((d) => ({
      codigo: d.codigo,
      nombre: d.nombre,
      simbolo: d.simbolo,
      porUnUsd: typeof usdMap[d.clave] === 'number' ? Number(usdMap[d.clave].toFixed(4)) : null,
    }))
    .filter((d) => d.porUnUsd !== null);

  // Cripto CoinGecko
  const criptoMapa = [
    { id: 'bitcoin', simbolo: 'BTC', nombre: 'Bitcoin' },
    { id: 'ethereum', simbolo: 'ETH', nombre: 'Ethereum' },
    { id: 'tether', simbolo: 'USDT', nombre: 'Tether (TRC-20 / ERC-20)' },
    { id: 'tron', simbolo: 'TRX', nombre: 'TRON' },
    { id: 'solana', simbolo: 'SOL', nombre: 'Solana' },
  ];
  const cg = cryptoRes.status === 'fulfilled' ? cryptoRes.value || {} : {};
  const cripto = criptoMapa
    .map((c) => ({
      simbolo: c.simbolo,
      nombre: c.nombre,
      precioUsd: typeof cg[c.id]?.usd === 'number' ? cg[c.id].usd : null,
      cambio24h:
        typeof cg[c.id]?.usd_24h_change === 'number'
          ? Number(cg[c.id].usd_24h_change.toFixed(2))
          : null,
    }))
    .filter((c) => c.precioUsd !== null);

  // Feriados Nager.Date
  const feriados =
    feriadosRes.status === 'fulfilled' && Array.isArray(feriadosRes.value)
      ? feriadosRes.value.map((h: any) => ({
          fecha: String(h.date || ''),
          nombreLocal: String(h.localName || h.name || ''),
          nombreEn: String(h.name || ''),
          fijo: Boolean(h.fixed),
        }))
      : [];

  // Banco Mundial (último valor no nulo)
  const extraerUltimoWb = (resItem: PromiseSettledResult<any>) => {
    if (resItem.status !== 'fulfilled' || !Array.isArray(resItem.value?.[1])) return null;
    const valido = resItem.value[1].find((r: any) => r && r.value !== null && r.value !== undefined);
    if (!valido) return null;
    return {
      valor: Number(valido.value),
      anio: String(valido.date || ''),
    };
  };

  const wbPoblacion = extraerUltimoWb(wbPopRes);
  const wbEsperanzaVida = extraerUltimoWb(wbLifeRes);
  const wbPoblacionUrbana = extraerUltimoWb(wbUrbanRes);

  const indicadoresBancoMundial = [
    wbPoblacion
      ? {
          id: 'poblacion',
          etiqueta: 'Población total (Venezuela)',
          valorFormateado: Math.round(wbPoblacion.valor).toLocaleString('es-VE'),
          anio: wbPoblacion.anio,
        }
      : null,
    wbEsperanzaVida
      ? {
          id: 'esperanza_vida',
          etiqueta: 'Esperanza de vida al nacer',
          valorFormateado: `${wbEsperanzaVida.valor.toFixed(1).replace('.', ',')} años`,
          anio: wbEsperanzaVida.anio,
        }
      : null,
    wbPoblacionUrbana
      ? {
          id: 'poblacion_urbana',
          etiqueta: 'Población urbana',
          valorFormateado: `${wbPoblacionUrbana.valor.toFixed(1).replace('.', ',')}%`,
          anio: wbPoblacionUrbana.anio,
        }
      : null,
  ].filter(Boolean);

  const payload = {
    anioFeriados: anioActual,
    divisasFecha,
    divisas,
    cripto,
    feriados,
    indicadoresBancoMundial,
    fuentes: {
      divisas: 'Currency-API (fawazahmed0)',
      cripto: 'CoinGecko',
      feriados: 'Nager.Date',
      macro: 'Banco Mundial (World Bank Open Data)',
    },
    actualizadoEn: new Date().toISOString(),
  };

  guardarCache(clave, payload, 15 * 60_000);
  return res.json(payload);
});
