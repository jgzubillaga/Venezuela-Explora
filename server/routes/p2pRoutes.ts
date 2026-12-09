/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Proxy de mercado en vivo para el módulo P2P Decisor (USDT/VES, BCV y Brecha Cambiaria)
 * inspirado en hommel862-a11y/proyecto-p2p.
 *
 * Regla de integridad: nunca inventar tasas si el proveedor externo no responde.
 */

import { Router, Request, Response } from 'express';

export const p2pRouter = Router();

const BINANCE_P2P_URL = 'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search';
const DOLARAPI_USD_URL = 'https://ve.dolarapi.com/v1/dolares';
const DOLARAPI_EUR_URL = 'https://ve.dolarapi.com/v1/euros';

const METODOS_PERMITIDOS = new Set([
  'PagoMovil',
  'Banesco',
  'Mercantil',
  'BancoDeVenezuela',
  'Provincial',
  'Bancamiga',
]);

interface OfertaP2P {
  id: string;
  anunciante: string;
  verificado: boolean;
  precio: number;
  disponibleUsdt: number;
  minBs: number;
  maxBs: number;
  tasaCompletacionPct: number;
  ordenesMes: number;
  tiempoLimiteMin: number;
  metodosPago: string[];
}

interface CacheEntry {
  data: any;
  timestamp: number;
}

const cacheMercado = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 45 * 1000;

async function fetchBinanceSide(
  tradeType: 'BUY' | 'SELL',
  payTypes: string[],
  rows = 10
): Promise<OfertaP2P[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const resp = await fetch(BINANCE_P2P_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; VenezuelaExplora/2.0)',
      },
      body: JSON.stringify({
        asset: 'USDT',
        fiat: 'VES',
        merchantCheck: false,
        page: 1,
        payTypes,
        publisherType: null,
        rows,
        tradeType,
      }),
      signal: controller.signal,
    });

    if (!resp.ok) {
      throw new Error(`Binance P2P HTTP ${resp.status}`);
    }

    const json = (await resp.json()) as any;
    const items = Array.isArray(json?.data) ? json.data : [];

    return items
      .map((entry: any): OfertaP2P | null => {
        const adv = entry?.adv;
        const user = entry?.advertiser;
        const precio = Number(adv?.price);
        if (!Number.isFinite(precio) || precio <= 0) return null;

        const methods: string[] = Array.isArray(adv?.tradeMethods)
          ? adv.tradeMethods
              .map((m: any) => String(m?.tradeMethodShortName || m?.tradeMethodName || m?.identifier || '').trim())
              .filter((s: string) => Boolean(s))
          : [];

        return {
          id: String(adv?.advNo || `${tradeType}-${precio}`),
          anunciante: String(user?.nickName || 'Comerciante').trim(),
          verificado: user?.userType === 'merchant' || Boolean(user?.userGrade),
          precio,
          disponibleUsdt: Number(adv?.surplusAmount || adv?.tradableQuantity || 0) || 0,
          minBs: Number(adv?.minSingleTransAmount || 0) || 0,
          maxBs: Number(adv?.dynamicMaxSingleTransAmount || adv?.maxSingleTransAmount || 0) || 0,
          tasaCompletacionPct: Number(((Number(user?.monthFinishRate || 0)) * 100).toFixed(1)),
          ordenesMes: Number(user?.monthOrderCount || 0) || 0,
          tiempoLimiteMin: Number(adv?.payTimeLimit || 15) || 15,
          metodosPago: Array.from(new Set<string>(methods)).slice(0, 4),
        };
      })
      .filter((x: OfertaP2P | null): x is OfertaP2P => Boolean(x));
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchReferenciasBcv(): Promise<{
  bcvUsd: number | null;
  bcvEur: number | null;
  paraleloUsd: number | null;
  fechaActualizacion: string | null;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const [usdRes, eurRes] = await Promise.allSettled([
      fetch(DOLARAPI_USD_URL, { headers: { Accept: 'application/json' }, signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch(DOLARAPI_EUR_URL, { headers: { Accept: 'application/json' }, signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null
      ),
    ]);

    let bcvUsd: number | null = null;
    let paraleloUsd: number | null = null;
    let fechaActualizacion: string | null = null;
    let bcvEur: number | null = null;

    if (usdRes.status === 'fulfilled' && Array.isArray(usdRes.value)) {
      const oficial = usdRes.value.find((x: any) => x?.fuente === 'oficial');
      const paralelo = usdRes.value.find((x: any) => x?.fuente === 'paralelo');
      if (oficial && Number(oficial.promedio) > 0) {
        bcvUsd = Number(oficial.promedio);
        fechaActualizacion = oficial.fechaActualizacion || null;
      }
      if (paralelo && Number(paralelo.promedio) > 0) {
        paraleloUsd = Number(paralelo.promedio);
      }
    }

    if (eurRes.status === 'fulfilled' && Array.isArray(eurRes.value)) {
      const oficialEur = eurRes.value.find((x: any) => x?.fuente === 'oficial');
      if (oficialEur && Number(oficialEur.promedio) > 0) {
        bcvEur = Number(oficialEur.promedio);
      }
    }

    return { bcvUsd, bcvEur, paraleloUsd, fechaActualizacion };
  } catch {
    return { bcvUsd: null, bcvEur: null, paraleloUsd: null, fechaActualizacion: null };
  } finally {
    clearTimeout(timeout);
  }
}

p2pRouter.get('/mercado', async (req: Request, res: Response) => {
  const metodoRaw = String(req.query.metodo || '').trim();
  const payTypes = metodoRaw && METODOS_PERMITIDOS.has(metodoRaw) ? [metodoRaw] : [];
  const cacheKey = payTypes.join(',') || 'todos';
  const forzar = req.query.recargar === 'true';

  const cached = cacheMercado.get(cacheKey);
  if (!forzar && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const [buyRes, sellRes, bcv] = await Promise.all([
      fetchBinanceSide('BUY', payTypes, 10).catch(() => [] as OfertaP2P[]),
      fetchBinanceSide('SELL', payTypes, 10).catch(() => [] as OfertaP2P[]),
      fetchReferenciasBcv(),
    ]);

    // En Binance P2P:
    // tradeType="BUY" = anuncios donde un usuario COMPRA USDT (tasa ask más baja primero)
    // tradeType="SELL" = anuncios donde un usuario VENDE USDT (tasa bid más alta primero)
    const mejorCompraUsdt = buyRes.length > 0 ? buyRes[0].precio : null;
    const mejorVentaUsdt = sellRes.length > 0 ? sellRes[0].precio : null;

    const precioMedioP2P =
      mejorCompraUsdt && mejorVentaUsdt
        ? Number(((mejorCompraUsdt + mejorVentaUsdt) / 2).toFixed(2))
        : mejorCompraUsdt || mejorVentaUsdt || null;

    const spreadBs =
      mejorCompraUsdt && mejorVentaUsdt
        ? Number((mejorCompraUsdt - mejorVentaUsdt).toFixed(2))
        : null;

    const spreadPct =
      mejorCompraUsdt && mejorVentaUsdt && mejorVentaUsdt > 0
        ? Number((((mejorCompraUsdt - mejorVentaUsdt) / mejorVentaUsdt) * 100).toFixed(2))
        : null;

    const brechaBcvP2pPct =
      precioMedioP2P && bcv.bcvUsd && bcv.bcvUsd > 0
        ? Number((((precioMedioP2P - bcv.bcvUsd) / bcv.bcvUsd) * 100).toFixed(2))
        : null;

    const respuesta = {
      par: 'USDT/VES',
      metodoFiltro: payTypes[0] || 'todos',
      disponibleP2P: buyRes.length > 0 || sellRes.length > 0,
      mejorCompraUsdt,
      mejorVentaUsdt,
      precioMedioP2P,
      spreadBs,
      spreadPct,
      ofertasCompra: buyRes,
      ofertasVenta: sellRes,
      bcvUsd: bcv.bcvUsd,
      bcvEur: bcv.bcvEur,
      paraleloUsd: bcv.paraleloUsd,
      brechaBcvP2pPct,
      fechaBcv: bcv.fechaActualizacion,
      actualizadoEn: new Date().toISOString(),
      fuentes: ['Binance P2P (USDT/VES en vivo)', 'DolarAPI / BCV Oficial'],
    };

    cacheMercado.set(cacheKey, { data: respuesta, timestamp: Date.now() });
    return res.json(respuesta);
  } catch (err: any) {
    if (cached) {
      return res.json({ ...cached.data, desdeCacheRespaldo: true });
    }
    return res.status(502).json({
      error: 'No se pudo consultar el libro de órdenes P2P ni las tasas de referencia en este momento.',
    });
  }
});
