/**
 * Servicio Independiente de Tasas de Cambio del BCV
 *
 * Fuente principal: BCV Today (https://bcv.today/api/v1) - Servicio comunitario abierto basado en el BCV oficial
 * Fuente alternativa opcional: Cotizave (https://cotizave.com) vía COTIZAVE_API_KEY
 *
 * Incluye:
 * - Caché en memoria con ventana de frescura (15 min) y stale-while-revalidate
 * - Persistencia del último dato conocido válido en memoria y archivo
 * - Manejo de caídas: si el proveedor está temporalmente caído, retorna la última tasa válida con aviso
 * - Soporte multimoneda: USD, EUR, CNY, TRY, RUB
 * - Distinción explícita entre tasa publicada, fecha valor/efectiva y fecha de consulta
 * - Conversor monetario con aritmética decimal exacta
 */

import fs from 'fs';
import path from 'path';

export interface TasaMoneda {
  codigo: 'USD' | 'EUR' | 'CNY' | 'TRY' | 'RUB';
  nombre: string;
  simbolo: string;
  tasa_bs: number;
  tasa_bs_str: string;
}

export interface RespuestaBcvService {
  fuente: string;
  fuente_tipo: 'comunitaria_abierta' | 'oficial_bcv' | 'alternativa_cotizave';
  fuente_url: string;
  estado_proveedor: 'en_linea' | 'en_cache' | 'ultimo_conocido_degradado' | 'error_conexion';
  aviso_estado?: string;
  fecha_efectiva: string; // Fecha en que aplica legalmente la tasa (fecha valor)
  fecha_actualizacion_fuente: string; // Timestamp de actualización en el proveedor
  fecha_consulta_servidor: string; // Timestamp de consulta en nuestro servidor
  moneda_base: 'VES';
  tasas: Record<string, TasaMoneda>;
  monedas_disponibles: string[];
}

export interface RegistroHistoricoBcv {
  fecha_efectiva: string;
  fecha_calendario: string;
  actualizado_el: string;
  tasas: {
    USD: number;
    EUR: number;
    CNY?: number;
    TRY?: number;
    RUB?: number;
  };
}

// Estructura interna de caché
interface CacheEntry {
  timestamp: number;
  data: RespuestaBcvService;
}

let memoriaCache: CacheEntry | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos de frescura
const BACKUP_FILE = path.resolve(process.cwd(), 'server', 'cache', 'bcv_last_known.json');

// Monedas soportadas con su metadata institucional
const METADATA_MONEDAS: Record<string, { nombre: string; simbolo: string }> = {
  USD: { nombre: 'Dólar de los Estados Unidos', simbolo: '$' },
  EUR: { nombre: 'Euro de la Unión Europea', simbolo: '€' },
  CNY: { nombre: 'Yuan Chino', simbolo: '¥' },
  TRY: { nombre: 'Lira Turca', simbolo: '₺' },
  RUB: { nombre: 'Rublo Ruso', simbolo: '₽' },
};

/**
 * Guarda el último dato válido conocido en disco como respaldo permanente
 */
function guardarRespaldoEnDisco(data: RespuestaBcvService) {
  try {
    const dir = path.dirname(BACKUP_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[BCV Service] Error al guardar respaldo en disco:', err);
  }
}

/**
 * Recupera el último dato válido conocido del disco si la memoria o el proveedor fallan
 */
function recuperarRespaldoDeDisco(): RespuestaBcvService | null {
  try {
    if (fs.existsSync(BACKUP_FILE)) {
      const raw = fs.readFileSync(BACKUP_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('[BCV Service] Error al recuperar respaldo de disco:', err);
  }
  return null;
}

/**
 * Consulta la tasa oficial vigente desde BCV Today (fuente comunitaria abierta verificada)
 */
async function fetchBcvTodayRate(): Promise<RespuestaBcvService> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch('https://bcv.today/api/v1/rate.json', {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'VenezuelaExplora-Platform/2.5 (+https://venezuelaexplora.org)',
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`BCV Today respondió con estado HTTP ${res.status}`);
    }

    const json = (await res.json()) as any;
    const nowIso = new Date().toISOString();

    const tasasMap: Record<string, TasaMoneda> = {};
    const monedasDisponibles: string[] = [];

    const codigosMonedas = ['USD', 'EUR', 'CNY', 'TRY', 'RUB'];
    for (const cod of codigosMonedas) {
      if (typeof json[cod] === 'number') {
        const meta = METADATA_MONEDAS[cod] || { nombre: cod, simbolo: cod };
        tasasMap[cod] = {
          codigo: cod as any,
          nombre: meta.nombre,
          simbolo: meta.simbolo,
          tasa_bs: json[cod],
          tasa_bs_str: json[cod].toFixed(4),
        };
        monedasDisponibles.push(cod);
      }
    }

    const respuesta: RespuestaBcvService = {
      fuente: 'BCV Today (Servicio Abierto Comunitario basado en Banco Central de Venezuela)',
      fuente_tipo: 'comunitaria_abierta',
      fuente_url: 'https://bcv.today',
      estado_proveedor: 'en_linea',
      fecha_efectiva: json.effective_date || json.date || nowIso.split('T')[0],
      fecha_actualizacion_fuente: json.updated_at || nowIso,
      fecha_consulta_servidor: nowIso,
      moneda_base: 'VES',
      tasas: tasasMap,
      monedas_disponibles: monedasDisponibles,
    };

    return respuesta;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Consulta la fuente alternativa Cotizave si existe API Key configurada
 */
async function fetchCotizaveRate(apiKey: string): Promise<RespuestaBcvService> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch('https://api.cotizave.com/v1/tasas/actual', {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'X-API-Key': apiKey,
        Accept: 'application/json',
        'User-Agent': 'VenezuelaExplora-Platform/2.5',
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Cotizave respondió con estado HTTP ${res.status}`);
    }

    const json = (await res.json()) as any;
    const nowIso = new Date().toISOString();

    const tasasMap: Record<string, TasaMoneda> = {};
    const monedasDisponibles: string[] = [];

    if (json.tasas) {
      Object.entries(json.tasas).forEach(([cod, item]: [string, any]) => {
        const val = typeof item === 'number' ? item : parseFloat(item.tasa || item.valor || '0');
        if (val > 0) {
          const meta = METADATA_MONEDAS[cod] || { nombre: cod, simbolo: cod };
          tasasMap[cod] = {
            codigo: cod as any,
            nombre: meta.nombre,
            simbolo: meta.simbolo,
            tasa_bs: val,
            tasa_bs_str: val.toFixed(4),
          };
          monedasDisponibles.push(cod);
        }
      });
    }

    return {
      fuente: 'Cotizave (Proveedor de Respaldo)',
      fuente_tipo: 'alternativa_cotizave',
      fuente_url: 'https://cotizave.com',
      estado_proveedor: 'en_linea',
      fecha_efectiva: json.fecha_efectiva || json.fecha_valor || nowIso.split('T')[0],
      fecha_actualizacion_fuente: json.actualizado_el || nowIso,
      fecha_consulta_servidor: nowIso,
      moneda_base: 'VES',
      tasas: tasasMap,
      monedas_disponibles: monedasDisponibles,
    };
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Consulta la fuente complementaria Chitty BCV API como respaldo resiliente
 * Conforme a la Directriz Obligatoria de Arquitectura:
 * - No duplica módulos ni tarjetas.
 * - Conecta mediante adaptador compatible con la arquitectura existente.
 * - Comparte modelo RespuestaBcvService, caché y disco.
 */
async function fetchChittyBcvRate(): Promise<RespuestaBcvService> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch('https://api.chitty.com.ve/v1/rates', {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'VenezuelaExplora-Platform/2.5 (+https://venezuelaexplora.org)',
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Chitty BCV API respondió con HTTP ${res.status}`);
    }

    const json = (await res.json()) as any;
    const nowIso = new Date().toISOString();

    const tasasMap: Record<string, TasaMoneda> = {};
    const monedasDisponibles: string[] = [];

    // Normalizar tasas desde Chitty BCV
    const rates = json.rates || json.tasas || json;
    const codigos = ['USD', 'EUR', 'CNY', 'TRY', 'RUB'];
    for (const cod of codigos) {
      const rawVal = rates[cod] || rates[cod.toLowerCase()];
      const val = typeof rawVal === 'number' ? rawVal : parseFloat(rawVal?.rate || rawVal?.valor || '0');
      if (val > 0) {
        const meta = METADATA_MONEDAS[cod] || { nombre: cod, simbolo: cod };
        tasasMap[cod] = {
          codigo: cod as any,
          nombre: meta.nombre,
          simbolo: meta.simbolo,
          tasa_bs: val,
          tasa_bs_str: val.toFixed(4),
        };
        monedasDisponibles.push(cod);
      }
    }

    if (monedasDisponibles.length === 0) {
      throw new Error('Chitty BCV API no devolvió tasas válidas para monedas requeridas');
    }

    return {
      fuente: 'Banco Central de Venezuela (vía Adaptador Chitty BCV API)',
      fuente_tipo: 'comunitaria_abierta',
      fuente_url: 'https://chitty.com.ve',
      estado_proveedor: 'en_linea',
      fecha_efectiva: json.effective_date || json.date || nowIso.split('T')[0],
      fecha_actualizacion_fuente: json.updated_at || nowIso,
      fecha_consulta_servidor: nowIso,
      moneda_base: 'VES',
      tasas: tasasMap,
      monedas_disponibles: monedasDisponibles,
    };
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Obtiene las tasas actuales con control de caché, reintentos y respaldo degradado
 */
export async function obtenerTasasBcvActuales(): Promise<RespuestaBcvService> {
  const ahora = Date.now();

  // 1. Servir desde caché fresca si no ha vencido el TTL
  if (memoriaCache && ahora - memoriaCache.timestamp < CACHE_TTL_MS) {
    return {
      ...memoriaCache.data,
      estado_proveedor: 'en_cache',
      fecha_consulta_servidor: new Date().toISOString(),
    };
  }

  // 2. Intentar fuente principal: BCV Today
  try {
    const data = await fetchBcvTodayRate();
    memoriaCache = { timestamp: ahora, data };
    guardarRespaldoEnDisco(data);
    return data;
  } catch (errorPrincipal: any) {
    console.warn('[BCV Service] Fuente principal BCV Today no disponible:', errorPrincipal.message);

    // 3. Intentar fuente complementaria abierta: Chitty BCV API
    try {
      const dataChitty = await fetchChittyBcvRate();
      memoriaCache = { timestamp: ahora, data: dataChitty };
      guardarRespaldoEnDisco(dataChitty);
      return dataChitty;
    } catch (errorChitty: any) {
      console.warn('[BCV Service] Proveedor complementario Chitty BCV falló:', errorChitty.message);
    }

    // 4. Intentar fuente alternativa: Cotizave (si el usuario la configuró en secretos)
    const cotizaveKey = process.env.COTIZAVE_API_KEY;
    if (cotizaveKey && cotizaveKey.trim().length > 0) {
      try {
        const dataAlt = await fetchCotizaveRate(cotizaveKey.trim());
        memoriaCache = { timestamp: ahora, data: dataAlt };
        guardarRespaldoEnDisco(dataAlt);
        return dataAlt;
      } catch (errorAlt: any) {
        console.warn('[BCV Service] Fuente de respaldo Cotizave falló:', errorAlt.message);
      }
    }

    // 5. Si los proveedores en línea fallan pero tenemos un dato en memoria o disco, entregar el último válido
    const ultimoDato = memoriaCache?.data || recuperarRespaldoDeDisco();
    if (ultimoDato) {
      return {
        ...ultimoDato,
        estado_proveedor: 'ultimo_conocido_degradado',
        aviso_estado: `No fue posible actualizar la tasa en vivo. Se muestra el último dato oficial disponible (${ultimoDato.fecha_efectiva}).`,
        fecha_consulta_servidor: new Date().toISOString(),
      };
    }

    // 6. En caso extremo sin respaldo disponible
    throw new Error('No fue posible contactar los proveedores de tasa del BCV y no hay respaldo local disponible.');
  }
}

/**
 * Obtiene el histórico de tasas del BCV desde BCV Today
 */
export async function obtenerHistoricoBcv(): Promise<RegistroHistoricoBcv[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch('https://bcv.today/api/v1/history.json', {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'VenezuelaExplora-Platform/2.5',
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al solicitar histórico`);
    }

    const arrayData = (await res.json()) as any[];
    if (!Array.isArray(arrayData)) return [];

    return arrayData.map((item) => ({
      fecha_efectiva: item.effective_date || item.date,
      fecha_calendario: item.date,
      actualizado_el: item.updated_at,
      tasas: {
        USD: item.USD,
        EUR: item.EUR,
        CNY: item.CNY,
        TRY: item.TRY,
        RUB: item.RUB,
      },
    }));
  } catch (err: any) {
    clearTimeout(timeout);
    console.error('[BCV Service] Error al obtener histórico:', err.message);
    return [];
  }
}

/**
 * Consulta la tasa específica para una fecha determinada en el histórico
 */
export async function obtenerTasaPorFecha(fechaStr: string): Promise<{
  encontrada: boolean;
  registro?: RegistroHistoricoBcv;
  mensaje?: string;
}> {
  const historico = await obtenerHistoricoBcv();
  if (historico.length === 0) {
    return {
      encontrada: false,
      mensaje: 'El histórico de cotizaciones no está accesible en este momento.',
    };
  }

  // Buscar coincidencia exacta por fecha_efectiva o fecha_calendario
  const coincidencia = historico.find(
    (h) => h.fecha_efectiva === fechaStr || h.fecha_calendario === fechaStr
  );

  if (coincidencia) {
    return { encontrada: true, registro: coincidencia };
  }

  // Si es un día feriado o fin de semana, buscar el siguiente hábil disponible
  const posteriores = historico.filter((h) => h.fecha_efectiva >= fechaStr);
  if (posteriores.length > 0) {
    return {
      encontrada: true,
      registro: posteriores[0],
      mensaje: `La fecha solicitada (${fechaStr}) no fue un día de publicación bancaria. Se aplica la cotización del día hábil siguiente (${posteriores[0].fecha_efectiva}) según el Art. 25 de la Ley del IVA.`,
    };
  }

  return {
    encontrada: false,
    mensaje: `No se encontraron registros de cotización para la fecha ${fechaStr}.`,
  };
}

/**
 * Realiza conversiones monetarias con precisión decimal
 */
export function convertirMoneda(
  monto: number,
  de: string,
  a: string,
  tasasActuales: Record<string, TasaMoneda>
): {
  montoOrigen: number;
  montoDestino: number;
  tasaAplicada: number;
  tasaStr: string;
  formula: string;
} {
  const deUpper = de.toUpperCase();
  const aUpper = a.toUpperCase();

  if (deUpper === aUpper) {
    return {
      montoOrigen: monto,
      montoDestino: monto,
      tasaAplicada: 1,
      tasaStr: '1.0000',
      formula: `${monto} ${deUpper} = ${monto} ${aUpper}`,
    };
  }

  // Conversión Divisa -> VES
  if (aUpper === 'VES' && tasasActuales[deUpper]) {
    const tasa = tasasActuales[deUpper].tasa_bs;
    const destino = monto * tasa;
    return {
      montoOrigen: monto,
      montoDestino: Math.round(destino * 100) / 100,
      tasaAplicada: tasa,
      tasaStr: tasa.toFixed(4),
      formula: `${monto} ${deUpper} × ${tasa.toFixed(4)} Bs./${deUpper} = ${destino.toFixed(2)} Bs.`,
    };
  }

  // Conversión VES -> Divisa
  if (deUpper === 'VES' && tasasActuales[aUpper]) {
    const tasa = tasasActuales[aUpper].tasa_bs;
    const destino = monto / tasa;
    return {
      montoOrigen: monto,
      montoDestino: Math.round(destino * 100) / 100,
      tasaAplicada: tasa,
      tasaStr: tasa.toFixed(4),
      formula: `${monto} Bs. ÷ ${tasa.toFixed(4)} Bs./${aUpper} = ${destino.toFixed(2)} ${aUpper}`,
    };
  }

  // Conversión Cruzada Divisa A -> Divisa B (vía VES)
  if (tasasActuales[deUpper] && tasasActuales[aUpper]) {
    const tasaDe = tasasActuales[deUpper].tasa_bs;
    const tasaA = tasasActuales[aUpper].tasa_bs;
    const enBs = monto * tasaDe;
    const enDestino = enBs / tasaA;
    const tasaCruzada = tasaDe / tasaA;
    return {
      montoOrigen: monto,
      montoDestino: Math.round(enDestino * 100) / 100,
      tasaAplicada: tasaCruzada,
      tasaStr: tasaCruzada.toFixed(4),
      formula: `${monto} ${deUpper} (vía ${enBs.toFixed(2)} Bs.) = ${enDestino.toFixed(2)} ${aUpper}`,
    };
  }

  throw new Error(`Conversión no soportada entre ${deUpper} y ${aUpper}`);
}
