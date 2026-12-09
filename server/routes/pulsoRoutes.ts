/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * API REST del módulo Pulso VE — Monitor de Servicios y Fallas en Venezuela
 * Integración basada en la arquitectura, catálogo venezolano, bandas de estado
 * y sondas HTTPS endurecidas contra SSRF de medinacaj/pulso-ve.
 *
 * Principio de transparencia operativa:
 * - Nunca inventa fallas ni asume "normal" sin evidencia suficiente.
 * - Separa claramente la sonda técnica HTTPS (alcance limitado al portal web)
 *   de los reportes ciudadanos agregados por estado (sin PII ni IPs guardadas).
 */

import { Router, Request, Response } from 'express';
import { lookup as lookupDns } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

export const pulsoRouter = Router();

export type PulsoOperationalStatus =
  | 'normal'
  | 'slightly_elevated'
  | 'reports_elevated'
  | 'possible_outage'
  | 'outage_detected'
  | 'outage_high_confidence'
  | 'insufficient_data';

export interface PulsoEstado {
  code: string;
  name: string;
  estadoId: string;
}

export interface PulsoCategoria {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface PulsoTipoProblema {
  slug: string;
  name: string;
  categorySlug: string | null;
}

interface ServicioCatalogoInterno {
  slug: string;
  name: string;
  categorySlug: string;
  description: string;
  provider: string;
  probeUrl: string | null; // Lista blanca fija — jamás proviene de entrada de usuario
}

export interface TechnicalProbeResult {
  checkedAt: string;
  success: boolean;
  latencyMs: number | null;
  statusCode: number | null;
  errorCode: 'http_error' | 'timeout' | 'tls_error' | 'network_error' | 'dns_error' | null;
}

interface CitizenReportRecord {
  id: string;
  serviceSlug: string;
  issueTypeSlug: string;
  stateCode: string;
  createdAt: number;
  comment: string | null;
}

// ============================================================================
// 1. ESTADOS DE VENEZUELA (ISO 3166-2 VE -> estadoId canónico de Venezuela Explora)
// ============================================================================
export const PULSO_ESTADOS: PulsoEstado[] = [
  { code: 'VE-Z', name: 'Amazonas', estadoId: 'amazonas' },
  { code: 'VE-B', name: 'Anzoátegui', estadoId: 'anzoategui' },
  { code: 'VE-C', name: 'Apure', estadoId: 'apure' },
  { code: 'VE-D', name: 'Aragua', estadoId: 'aragua' },
  { code: 'VE-E', name: 'Barinas', estadoId: 'barinas' },
  { code: 'VE-F', name: 'Bolívar', estadoId: 'bolivar' },
  { code: 'VE-G', name: 'Carabobo', estadoId: 'carabobo' },
  { code: 'VE-H', name: 'Cojedes', estadoId: 'cojedes' },
  { code: 'VE-Y', name: 'Delta Amacuro', estadoId: 'delta-amacuro' },
  { code: 'VE-W', name: 'Dependencias Federales', estadoId: 'dependencias-federales' },
  { code: 'VE-A', name: 'Distrito Capital', estadoId: 'distrito-capital' },
  { code: 'VE-I', name: 'Falcón', estadoId: 'falcon' },
  { code: 'VE-J', name: 'Guárico', estadoId: 'guarico' },
  { code: 'VE-X', name: 'La Guaira', estadoId: 'vargas' },
  { code: 'VE-K', name: 'Lara', estadoId: 'lara' },
  { code: 'VE-L', name: 'Mérida', estadoId: 'merida' },
  { code: 'VE-M', name: 'Miranda', estadoId: 'miranda' },
  { code: 'VE-N', name: 'Monagas', estadoId: 'monagas' },
  { code: 'VE-O', name: 'Nueva Esparta', estadoId: 'nueva-esparta' },
  { code: 'VE-P', name: 'Portuguesa', estadoId: 'portuguesa' },
  { code: 'VE-R', name: 'Sucre', estadoId: 'sucre' },
  { code: 'VE-S', name: 'Táchira', estadoId: 'tachira' },
  { code: 'VE-T', name: 'Trujillo', estadoId: 'trujillo' },
  { code: 'VE-U', name: 'Yaracuy', estadoId: 'yaracuy' },
  { code: 'VE-V', name: 'Zulia', estadoId: 'zulia' },
];

const ESTADOS_BY_CODE = new Map(PULSO_ESTADOS.map((e) => [e.code, e]));

// ============================================================================
// 2. CATEGORÍAS Y TIPOS DE PROBLEMA (Seed oficial de Pulso VE)
// ============================================================================
export const PULSO_CATEGORIAS: PulsoCategoria[] = [
  { slug: 'telecomunicaciones', name: 'Telecomunicaciones e Internet', description: 'Telefonía móvil, internet fijo, fibra óptica y televisión.', sortOrder: 1 },
  { slug: 'banca-y-pagos', name: 'Banca y Pagos Digitales', description: 'Banca en línea, pago móvil, biopago y billeteras.', sortOrder: 2 },
  { slug: 'servicios-publicos', name: 'Servicios Públicos y Trámites', description: 'Electricidad, agua y portales públicos nacionales.', sortOrder: 3 },
  { slug: 'plataformas-digitales', name: 'Plataformas Digitales', description: 'Mensajería, redes sociales y servicios de uso masivo.', sortOrder: 4 },
  { slug: 'delivery-y-movilidad', name: 'Delivery, Comercio y Movilidad', description: 'Pedidos, transporte por aplicación y comercio electrónico.', sortOrder: 5 },
  { slug: 'salud-y-farmacias', name: 'Salud y Farmacias', description: 'Portales y aplicaciones de redes de farmacias.', sortOrder: 6 },
];

export const PULSO_TIPOS_PROBLEMA: PulsoTipoProblema[] = [
  // Telecomunicaciones
  { slug: 'sin-conexion', name: 'Sin conexión', categorySlug: 'telecomunicaciones' },
  { slug: 'lentitud', name: 'Lentitud extrema', categorySlug: 'telecomunicaciones' },
  { slug: 'senal-intermitente', name: 'Señal o servicio intermitente', categorySlug: 'telecomunicaciones' },
  // Banca y pagos
  { slug: 'pago-movil', name: 'Pago móvil no procesa', categorySlug: 'banca-y-pagos' },
  { slug: 'inicio-sesion-banca', name: 'Error al iniciar sesión', categorySlug: 'banca-y-pagos' },
  { slug: 'transaccion-fallida', name: 'Transferencia o tarjeta fallida', categorySlug: 'banca-y-pagos' },
  // Servicios públicos
  { slug: 'sin-suministro', name: 'Sin suministro / corte', categorySlug: 'servicios-publicos' },
  { slug: 'suministro-intermitente', name: 'Bajones o intermitencia', categorySlug: 'servicios-publicos' },
  { slug: 'portal-no-disponible', name: 'Portal web caído o sin respuesta', categorySlug: 'servicios-publicos' },
  // Plataformas digitales
  { slug: 'app-no-disponible', name: 'Aplicación no carga', categorySlug: 'plataformas-digitales' },
  { slug: 'envio-mensajes', name: 'Envío de mensajes o multimedia', categorySlug: 'plataformas-digitales' },
  { slug: 'inicio-sesion-app', name: 'Error de acceso / sesión', categorySlug: 'plataformas-digitales' },
  // Delivery y comercio
  { slug: 'pedido-no-procesa', name: 'Pedido o viaje no procesa', categorySlug: 'delivery-y-movilidad' },
  { slug: 'pago-en-aplicacion', name: 'Falla en pago dentro de la app', categorySlug: 'delivery-y-movilidad' },
  { slug: 'app-delivery-no-disponible', name: 'Aplicación no disponible', categorySlug: 'delivery-y-movilidad' },
  // Salud y farmacias
  { slug: 'farmacia-no-carga', name: 'Portal o aplicación sin acceso', categorySlug: 'salud-y-farmacias' },
  { slug: 'compra-farmacia-fallida', name: 'Problemas con pedidos o compras', categorySlug: 'salud-y-farmacias' },
  // Transversal
  { slug: 'otro', name: 'Otro incidente', categorySlug: null },
];

const ISSUE_BY_SLUG = new Map(PULSO_TIPOS_PROBLEMA.map((t) => [t.slug, t]));

// ============================================================================
// 3. CATÁLOGO VENEZOLANO DE SERVICIOS (Pulso VE + Lista blanca de sondas HTTPS)
// ============================================================================
const SERVICIOS_CATALOGO: ServicioCatalogoInterno[] = [
  // Telecomunicaciones
  { slug: 'cantv', name: 'CANTV / ABA', categorySlug: 'telecomunicaciones', description: 'Internet fijo ABA, fibra Aba Ultra y telefonía fija nacional.', provider: 'CANTV', probeUrl: 'https://www.cantv.com.ve/' },
  { slug: 'movistar', name: 'Movistar Venezuela', categorySlug: 'telecomunicaciones', description: 'Telefonía móvil 4G/LTE, datos móviles e internet.', provider: 'Telefónica Venezolana', probeUrl: 'https://www.movistar.com.ve/' },
  { slug: 'digitel', name: 'Digitel', categorySlug: 'telecomunicaciones', description: 'Telefonía móvil, datos móviles y eSIM.', provider: 'Corporación Digitel', probeUrl: 'https://www.digitel.com.ve/' },
  { slug: 'movilnet', name: 'Movilnet', categorySlug: 'telecomunicaciones', description: 'Telefonía móvil y datos móviles.', provider: 'Movilnet', probeUrl: 'https://www.movilnet.com.ve/' },
  { slug: 'inter', name: 'Inter', categorySlug: 'telecomunicaciones', description: 'Internet fibra óptica, cable y televisión por suscripción.', provider: 'Inter', probeUrl: 'https://www.inter.com.ve/' },
  { slug: 'netuno', name: 'NetUno', categorySlug: 'telecomunicaciones', description: 'Internet por fibra óptica y televisión por cable.', provider: 'NetUno', probeUrl: 'https://www.netuno.net/' },
  { slug: 'fibex', name: 'Fibex Telecom', categorySlug: 'telecomunicaciones', description: 'Internet residencial y empresarial por fibra óptica.', provider: 'Fibex Telecom', probeUrl: null },
  { slug: 'airtek', name: 'Airtek', categorySlug: 'telecomunicaciones', description: 'Proveedor de internet por fibra óptica e inalámbrico.', provider: 'Airtek', probeUrl: null },
  { slug: 'thundernet', name: 'Thundernet', categorySlug: 'telecomunicaciones', description: 'Internet por fibra óptica e inalámbrico.', provider: 'Thundernet', probeUrl: null },
  { slug: 'vnet', name: 'VNET', categorySlug: 'telecomunicaciones', description: 'Internet de alta velocidad por fibra óptica.', provider: 'VNET', probeUrl: null },
  { slug: 'simple-tv', name: 'SimpleTV', categorySlug: 'telecomunicaciones', description: 'Televisión satelital y portal de autogestión.', provider: 'SimpleTV', probeUrl: 'https://www.simple.com.ve/' },
  { slug: 'supercable', name: 'Supercable', categorySlug: 'telecomunicaciones', description: 'Internet y televisión por suscripción.', provider: 'Supercable', probeUrl: null },
  { slug: 'starlink', name: 'Starlink', categorySlug: 'telecomunicaciones', description: 'Internet satelital de órbita baja.', provider: 'SpaceX', probeUrl: 'https://www.starlink.com/' },

  // Banca y Pagos
  { slug: 'banco-de-venezuela', name: 'Banco de Venezuela (BDV)', categorySlug: 'banca-y-pagos', description: 'BDVenlínea, aplicación móvil, PagoMóvilBDV y BiopagoBDV.', provider: 'Banco de Venezuela', probeUrl: 'https://www.bancodevenezuela.com/' },
  { slug: 'banesco', name: 'Banesco', categorySlug: 'banca-y-pagos', description: 'BanescOnline, BanescoMóvil y Pago Móvil.', provider: 'Banesco Banco Universal', probeUrl: 'https://www.banesco.com/' },
  { slug: 'mercantil', name: 'Mercantil Banco', categorySlug: 'banca-y-pagos', description: 'Mercantil en Línea, Mercantil Móvil y Tpago.', provider: 'Mercantil Banco', probeUrl: 'https://www.mercantilbanco.com/' },
  { slug: 'bbva-provincial', name: 'BBVA Provincial', categorySlug: 'banca-y-pagos', description: 'Provinet, app BBVA Provincial y Dinero Rápido.', provider: 'BBVA Provincial', probeUrl: 'https://www.provincial.com/' },
  { slug: 'bnc', name: 'BNC (Banco Nacional de Crédito)', categorySlug: 'banca-y-pagos', description: 'BNCNET, BNC App y Pago Móvil.', provider: 'Banco Nacional de Crédito', probeUrl: 'https://www.bncenlinea.com/' },
  { slug: 'bancamiga', name: 'Bancamiga', categorySlug: 'banca-y-pagos', description: 'Bancamiga en Línea, Bancamiga Suite y tarjetas.', provider: 'Bancamiga Banco Universal', probeUrl: 'https://www.bancamiga.com/' },
  { slug: 'banco-del-tesoro', name: 'Banco del Tesoro', categorySlug: 'banca-y-pagos', description: 'Tesoro en Línea y Tesoro Pago Móvil.', provider: 'Banco del Tesoro', probeUrl: null },
  { slug: 'bancaribe', name: 'Bancaribe', categorySlug: 'banca-y-pagos', description: 'Mi Conexión Bancaribe y Mi Pago Bancaribe.', provider: 'Bancaribe', probeUrl: 'https://www.bancaribe.com.ve/' },
  { slug: 'banplus', name: 'Banplus', categorySlug: 'banca-y-pagos', description: 'Banplus On Line y Pago Móvil.', provider: 'Banplus', probeUrl: null },
  { slug: 'banco-digital-de-los-trabajadores', name: 'Banco Digital de los Trabajadores', categorySlug: 'banca-y-pagos', description: 'Banca en línea, aplicación móvil y pago móvil.', provider: 'BDT (antes Bicentenario)', probeUrl: null },
  { slug: 'pago-movil', name: 'Red Pago Móvil Interbancario', categorySlug: 'banca-y-pagos', description: 'Sistema interbancario de pagos inmediatos en bolívares.', provider: 'Red Interbancaria VE', probeUrl: null },
  { slug: 'cashea', name: 'Cashea', categorySlug: 'banca-y-pagos', description: 'Compras en cuotas sin interés en comercios afiliados.', provider: 'Cashea', probeUrl: 'https://www.cashea.app/' },
  { slug: 'zinli', name: 'Zinli', categorySlug: 'banca-y-pagos', description: 'Billetera digital en dólares y tarjeta prepagada Visa.', provider: 'Zinli', probeUrl: null },
  { slug: 'wally', name: 'Wally Tech', categorySlug: 'banca-y-pagos', description: 'Billetera digital con tarjeta Mastercard prepagada.', provider: 'Wally Tech', probeUrl: null },
  { slug: 'binance', name: 'Binance / P2P', categorySlug: 'banca-y-pagos', description: 'Plataforma de activos digitales y mercado P2P.', provider: 'Binance', probeUrl: 'https://www.binance.com/' },

  // Servicios Públicos y Trámites
  { slug: 'corpoelec', name: 'CORPOELEC', categorySlug: 'servicios-publicos', description: 'Servicio eléctrico nacional, cortes y fluctuaciones.', provider: 'CORPOELEC', probeUrl: null },
  { slug: 'hidroven', name: 'Hidroven / Hidrocapital', categorySlug: 'servicios-publicos', description: 'Suministro de agua potable e hidrológicas regionales.', provider: 'Hidroven', probeUrl: null },
  { slug: 'sistema-patria', name: 'Sistema Patria', categorySlug: 'servicios-publicos', description: 'Plataforma gubernamental de trámites y asignaciones.', provider: 'Sistema Patria', probeUrl: 'https://www.patria.org.ve/' },
  { slug: 'seniat', name: 'SENIAT', categorySlug: 'servicios-publicos', description: 'Portal fiscal de declaración ISLR, IVA y consulta RIF.', provider: 'SENIAT', probeUrl: 'https://declaraciones.seniat.gob.ve/' },
  { slug: 'saime', name: 'SAIME', categorySlug: 'servicios-publicos', description: 'Portal de citas para cédula de identidad y pasaporte.', provider: 'SAIME', probeUrl: 'https://www.saime.gob.ve/' },
  { slug: 'bcv', name: 'Banco Central de Venezuela (BCV)', categorySlug: 'servicios-publicos', description: 'Portal oficial del BCV y publicación de tipo de cambio.', provider: 'BCV', probeUrl: 'https://www.bcv.org.ve/' },
  { slug: 'ivss', name: 'IVSS', categorySlug: 'servicios-publicos', description: 'Portal de consulta de cotizaciones y pensiones.', provider: 'IVSS', probeUrl: null },
  { slug: 'intt', name: 'INTT', categorySlug: 'servicios-publicos', description: 'Trámites de licencias de conducir y registro vehicular.', provider: 'INTT', probeUrl: null },

  // Plataformas Digitales
  { slug: 'whatsapp', name: 'WhatsApp', categorySlug: 'plataformas-digitales', description: 'Mensajería instantánea y llamadas.', provider: 'Meta', probeUrl: 'https://www.whatsapp.com/' },
  { slug: 'instagram', name: 'Instagram', categorySlug: 'plataformas-digitales', description: 'Red social de fotos, historias y video.', provider: 'Meta', probeUrl: 'https://www.instagram.com/' },
  { slug: 'telegram', name: 'Telegram', categorySlug: 'plataformas-digitales', description: 'Mensajería en la nube y canales informativos.', provider: 'Telegram', probeUrl: 'https://telegram.org/' },
  { slug: 'youtube', name: 'YouTube', categorySlug: 'plataformas-digitales', description: 'Plataforma de video y transmisiones en vivo.', provider: 'Google', probeUrl: 'https://www.youtube.com/' },

  // Delivery, Comercio y Movilidad
  { slug: 'mercado-libre-venezuela', name: 'Mercado Libre Venezuela', categorySlug: 'delivery-y-movilidad', description: 'Comercio electrónico, publicaciones y envíos.', provider: 'Mercado Libre', probeUrl: 'https://www.mercadolibre.com.ve/' },
  { slug: 'yummy', name: 'Yummy / Yummy Rides', categorySlug: 'delivery-y-movilidad', description: 'Entregas a domicilio y transporte urbano por aplicación.', provider: 'Yummy', probeUrl: null },
  { slug: 'ridery', name: 'Ridery', categorySlug: 'delivery-y-movilidad', description: 'Transporte privado y traslados urbanos por aplicación.', provider: 'Ridery', probeUrl: null },
  { slug: 'pedidosya', name: 'PedidosYa Venezuela', categorySlug: 'delivery-y-movilidad', description: 'Pedidos de restaurantes, mercados y envíos.', provider: 'PedidosYa', probeUrl: null },

  // Salud y Farmacias
  { slug: 'farmatodo', name: 'Farmatodo', categorySlug: 'salud-y-farmacias', description: 'Portal web, aplicación y entregas de farmacia.', provider: 'Farmatodo', probeUrl: 'https://www.farmatodo.com.ve/' },
  { slug: 'locatel', name: 'Locatel', categorySlug: 'salud-y-farmacias', description: 'Portal de salud, farmacia y equipos médicos.', provider: 'Locatel', probeUrl: null },
];

const SERVICIOS_BY_SLUG = new Map(SERVICIOS_CATALOGO.map((s) => [s.slug, s]));

// ============================================================================
// 4. SONDA HTTPS ENDURECIDA CONTRA SSRF (Basada en Pulso VE https-probe.ts)
// ============================================================================
const blockedIpv4 = new BlockList();
const blockedIpv6 = new BlockList();
const blockedV4: Array<[string, number]> = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10],
  ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
];
const blockedV6: Array<[string, number]> = [
  ['::', 3], ['4000::', 2], ['8000::', 1],
  ['2001::', 32], ['2001:db8::', 32], ['2001:10::', 28],
  ['2001:20::', 28], ['2002::', 16],
];
for (const [ip, prefix] of blockedV4) blockedIpv4.addSubnet(ip, prefix, 'ipv4');
for (const [ip, prefix] of blockedV6) blockedIpv6.addSubnet(ip, prefix, 'ipv6');

function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (!family) return false;
  if (family === 6 && /^::ffff:/i.test(address)) return false;
  return family === 4
    ? !blockedIpv4.check(address, 'ipv4')
    : !blockedIpv6.check(address, 'ipv6');
}

function classifyError(error: NodeJS.ErrnoException): TechnicalProbeResult['errorCode'] {
  if (error.code === 'ETIMEDOUT' || error.code === 'ESOCKETTIMEDOUT') return 'timeout';
  if (
    error.code?.startsWith('ERR_TLS') ||
    error.code?.startsWith('CERT_') ||
    error.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
    error.code === 'DEPTH_ZERO_SELF_SIGNED_CERT'
  ) {
    return 'tls_error';
  }
  return 'network_error';
}

async function probeHttpsAllowlisted(rawTarget: string, timeoutMs = 4500): Promise<TechnicalProbeResult> {
  const checkedAt = new Date().toISOString();
  let url: URL;
  try {
    url = new URL(rawTarget);
  } catch {
    return { checkedAt, success: false, latencyMs: null, statusCode: null, errorCode: 'network_error' };
  }
  if (url.protocol !== 'https:' || (url.port !== '' && url.port !== '443')) {
    return { checkedAt, success: false, latencyMs: null, statusCode: null, errorCode: 'network_error' };
  }

  // En entornos sin proxy corporativo, validar DNS público antes de conectar (defensa SSRF adicional)
  const hasProxy = Boolean(process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY);
  if (!hasProxy) {
    try {
      const addresses = await lookupDns(url.hostname, { all: true, verbatim: true });
      if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address))) {
        return { checkedAt, success: false, latencyMs: null, statusCode: null, errorCode: 'network_error' };
      }
    } catch {
      return { checkedAt, success: false, latencyMs: null, statusCode: null, errorCode: 'dns_error' };
    }
  }

  const startedAt = Date.now();
  try {
    const response = await fetch(url.toString(), {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'user-agent': 'VenezuelaExplora-PulsoVE/1.0',
        accept: '*/*',
      },
    });
    const code = response.status;
    // 2xx, 3xx y 401/403/405 en HEAD indican que el servidor HTTPS respondió activamente
    const reachable = (code >= 200 && code < 400) || code === 401 || code === 403 || code === 405;
    return {
      checkedAt,
      success: reachable,
      latencyMs: Math.max(1, Date.now() - startedAt),
      statusCode: code,
      errorCode: reachable ? null : 'http_error',
    };
  } catch (err: any) {
    const cause = (err?.cause || err) as NodeJS.ErrnoException;
    const isTimeout =
      err?.name === 'TimeoutError' ||
      err?.name === 'AbortError' ||
      cause?.code === 'ETIMEDOUT' ||
      cause?.code === 'UND_ERR_CONNECT_TIMEOUT';
    return {
      checkedAt,
      success: false,
      latencyMs: Math.max(1, Date.now() - startedAt),
      statusCode: null,
      errorCode: isTimeout ? 'timeout' : classifyError(cause || {}),
    };
  }
}

// ============================================================================
// 5. ESTADO EN MEMORIA (Sondas + Reportes Ciudadanos Anónimos + Rate Limit)
// ============================================================================
const probeHistoryBySlug = new Map<string, TechnicalProbeResult[]>();
const citizenReports: CitizenReportRecord[] = [];
const rateLimitBuckets = new Map<string, number[]>();
let lastGlobalProbeAt = 0;
let probeSweepPromise: Promise<void> | null = null;

const PROBE_COOLDOWN_MS = 45_000;
const PROBE_STALE_MS = 5 * 60_000;
const REPORT_WINDOW_60M_MS = 60 * 60_000;
const REPORT_WINDOW_24H_MS = 24 * 60 * 60_000;

const STATUS_LABELS_ES: Record<PulsoOperationalStatus, string> = {
  normal: 'Sin anomalías detectadas',
  slightly_elevated: 'Actividad ligeramente elevada',
  reports_elevated: 'Reportes elevados',
  possible_outage: 'Posible interrupción',
  outage_detected: 'Interrupción detectada',
  outage_high_confidence: 'Interrupción de alta confianza',
  insufficient_data: 'Sin datos suficientes todavía',
};

function normText(s?: string | null): string {
  if (!s) return '';
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function deriveServiceStatus(
  reports60m: number,
  latestProbe: TechnicalProbeResult | null
): { status: PulsoOperationalStatus; label: string; score: number } {
  // Bandas oficiales de Pulso VE (status-bands.ts): nunca afirmar "normal" ni fabricar fallas sin evidencia real
  let score = 0;
  if (reports60m >= 12) score = 90;
  else if (reports60m >= 7) score = 74;
  else if (reports60m >= 4) score = 58;
  else if (reports60m >= 2) score = 44;
  else if (reports60m === 1) score = 28;

  // Evidencia técnica HTTPS:
  // - 5xx real del servidor eleva la alerta a posible interrupción.
  // - Errores TLS/red aislados sin reportes ciudadanos se mantienen como "sin datos suficientes" para no crear falsos positivos.
  if (latestProbe) {
    if (!latestProbe.success) {
      if (latestProbe.statusCode !== null && latestProbe.statusCode >= 500) {
        score = Math.max(score, 58);
      } else if (reports60m === 0) {
        return { status: 'insufficient_data', label: STATUS_LABELS_ES.insufficient_data, score: 0 };
      }
    } else if (latestProbe.latencyMs && latestProbe.latencyMs > 3200) {
      score = Math.max(score, 30);
    }
  }

  if (reports60m === 0 && !latestProbe) {
    return { status: 'insufficient_data', label: STATUS_LABELS_ES.insufficient_data, score: 0 };
  }

  let status: PulsoOperationalStatus;
  if (score <= 24) status = 'normal';
  else if (score <= 39) status = 'slightly_elevated';
  else if (score <= 54) status = 'reports_elevated';
  else if (score <= 69) status = 'possible_outage';
  else if (score <= 84) status = 'outage_detected';
  else status = 'outage_high_confidence';

  return { status, label: STATUS_LABELS_ES[status], score };
}

function pruneOldReports(now: number) {
  const cutoff = now - REPORT_WINDOW_24H_MS;
  while (citizenReports.length > 0 && citizenReports[0].createdAt < cutoff) {
    citizenReports.shift();
  }
}

async function runProbeSweep(force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastGlobalProbeAt < PROBE_STALE_MS) return;
  if (force && now - lastGlobalProbeAt < PROBE_COOLDOWN_MS) return;
  if (probeSweepPromise) return probeSweepPromise;

  const targets = SERVICIOS_CATALOGO.filter((s) => Boolean(s.probeUrl));
  probeSweepPromise = (async () => {
    // Ejecutar en lotes de 6 para no saturar sockets
    const batchSize = 6;
    for (let i = 0; i < targets.length; i += batchSize) {
      const batch = targets.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (svc) => {
          const result = await probeHttpsAllowlisted(svc.probeUrl!, 4200);
          return { slug: svc.slug, result };
        })
      );
      for (const { slug, result } of results) {
        const list = probeHistoryBySlug.get(slug) || [];
        list.unshift(result);
        if (list.length > 12) list.length = 12;
        probeHistoryBySlug.set(slug, list);
      }
    }
    lastGlobalProbeAt = Date.now();
  })().finally(() => {
    probeSweepPromise = null;
  });

  return probeSweepPromise;
}

function buildServiceSummary(svc: ServicioCatalogoInterno, now: number) {
  const reports24h = citizenReports.filter((r) => r.serviceSlug === svc.slug && now - r.createdAt <= REPORT_WINDOW_24H_MS);
  const reports60m = reports24h.filter((r) => now - r.createdAt <= REPORT_WINDOW_60M_MS);
  const probes = probeHistoryBySlug.get(svc.slug) || [];
  const latestProbe = probes[0] || null;
  const derived = deriveServiceStatus(reports60m.length, latestProbe);

  // Top issue & top states in last 24h
  const issueCounts = new Map<string, number>();
  const stateCounts = new Map<string, number>();
  for (const r of reports24h) {
    issueCounts.set(r.issueTypeSlug, (issueCounts.get(r.issueTypeSlug) || 0) + 1);
    stateCounts.set(r.stateCode, (stateCounts.get(r.stateCode) || 0) + 1);
  }
  const topIssueEntry = Array.from(issueCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const topStates = Array.from(stateCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([code, count]) => ({
      code,
      name: ESTADOS_BY_CODE.get(code)?.name || code,
      estadoId: ESTADOS_BY_CODE.get(code)?.estadoId || null,
      count,
    }));

  return {
    slug: svc.slug,
    name: svc.name,
    categorySlug: svc.categorySlug,
    description: svc.description,
    provider: svc.provider,
    hasTechnicalProbe: Boolean(svc.probeUrl),
    status: derived.status,
    statusLabel: derived.label,
    anomalyScore: derived.score,
    reportsLast60m: reports60m.length,
    reportsLast24h: reports24h.length,
    topIssue: topIssueEntry
      ? { slug: topIssueEntry[0], name: ISSUE_BY_SLUG.get(topIssueEntry[0])?.name || topIssueEntry[0], count: topIssueEntry[1] }
      : null,
    topStates,
    latestProbe,
  };
}

// ============================================================================
// 6. RUTAS REST
// ============================================================================

pulsoRouter.get('/resumen', async (req: Request, res: Response) => {
  const now = Date.now();
  pruneOldReports(now);

  // Si nunca se ha corrido una sonda técnica, lanzarla en background o esperarla si se solicita explícitamente
  const verificar = req.query.verificar === '1' || req.query.verificar === 'true';
  if (verificar) {
    await runProbeSweep(true);
  } else if (lastGlobalProbeAt === 0) {
    // Disparar una sonda inicial no bloqueante para que la primera respuesta sea instantánea
    void runProbeSweep(false);
  }

  const servicios = SERVICIOS_CATALOGO.map((svc) => buildServiceSummary(svc, now));

  // Agregación por estado venezolano
  const stateMap = new Map<string, { code: string; name: string; estadoId: string; reports24h: number; reports60m: number }>();
  for (const e of PULSO_ESTADOS) {
    stateMap.set(e.code, { code: e.code, name: e.name, estadoId: e.estadoId, reports24h: 0, reports60m: 0 });
  }
  for (const r of citizenReports) {
    const entry = stateMap.get(r.stateCode);
    if (!entry) continue;
    entry.reports24h += 1;
    if (now - r.createdAt <= REPORT_WINDOW_60M_MS) entry.reports60m += 1;
  }

  // Incidentes activos derivados (servicios con estado elevado o interrupción)
  const incidentesActivos = servicios
    .filter((s) => s.status !== 'normal' && s.status !== 'insufficient_data')
    .sort((a, b) => b.anomalyScore - a.anomalyScore || b.reportsLast60m - a.reportsLast60m);

  const probesRealizadas = servicios.filter((s) => s.latestProbe !== null).length;
  const probesExitosas = servicios.filter((s) => s.latestProbe?.success).length;

  return res.json({
    generadoEn: new Date(now).toISOString(),
    ultimaVerificacionTecnica: lastGlobalProbeAt ? new Date(lastGlobalProbeAt).toISOString() : null,
    verificacionEnCurso: Boolean(probeSweepPromise),
    estadisticas: {
      totalServicios: servicios.length,
      serviciosConSonda: SERVICIOS_CATALOGO.filter((s) => Boolean(s.probeUrl)).length,
      probesRealizadas,
      probesExitosas,
      reportesUltimaHora: citizenReports.filter((r) => now - r.createdAt <= REPORT_WINDOW_60M_MS).length,
      reportesUltimas24h: citizenReports.length,
      incidentesActivos: incidentesActivos.length,
    },
    categorias: PULSO_CATEGORIAS,
    estados: PULSO_ESTADOS,
    tiposProblema: PULSO_TIPOS_PROBLEMA,
    servicios,
    incidentesActivos,
    actividadEstados: Array.from(stateMap.values()).sort((a, b) => b.reports24h - a.reports24h || a.name.localeCompare(b.name, 'es')),
  });
});

pulsoRouter.post('/verificar', async (_req: Request, res: Response) => {
  await runProbeSweep(true);
  const now = Date.now();
  const servicios = SERVICIOS_CATALOGO.map((svc) => buildServiceSummary(svc, now));
  const probesRealizadas = servicios.filter((s) => s.latestProbe !== null).length;
  const probesExitosas = servicios.filter((s) => s.latestProbe?.success).length;
  return res.json({
    ok: true,
    ultimaVerificacionTecnica: lastGlobalProbeAt ? new Date(lastGlobalProbeAt).toISOString() : null,
    probesRealizadas,
    probesExitosas,
    servicios,
  });
});

pulsoRouter.get('/servicio/:slug', async (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const svc = SERVICIOS_BY_SLUG.get(slug);
  if (!svc) {
    return res.status(404).json({ error: 'Servicio no encontrado en Pulso VE.' });
  }

  const now = Date.now();
  pruneOldReports(now);

  // Si el usuario solicita chequeo puntual del servicio y tiene URL en lista blanca
  if (req.query.verificar === '1' && svc.probeUrl) {
    const history = probeHistoryBySlug.get(svc.slug) || [];
    const lastTs = history[0] ? Date.parse(history[0].checkedAt) : 0;
    if (now - lastTs >= 25_000) {
      const result = await probeHttpsAllowlisted(svc.probeUrl, 4500);
      history.unshift(result);
      if (history.length > 12) history.length = 12;
      probeHistoryBySlug.set(svc.slug, history);
    }
  }

  const summary = buildServiceSummary(svc, now);
  const reports24h = citizenReports
    .filter((r) => r.serviceSlug === svc.slug && now - r.createdAt <= REPORT_WINDOW_24H_MS)
    .sort((a, b) => b.createdAt - a.createdAt);

  const issueBreakdownMap = new Map<string, number>();
  const stateBreakdownMap = new Map<string, number>();
  for (const r of reports24h) {
    issueBreakdownMap.set(r.issueTypeSlug, (issueBreakdownMap.get(r.issueTypeSlug) || 0) + 1);
    stateBreakdownMap.set(r.stateCode, (stateBreakdownMap.get(r.stateCode) || 0) + 1);
  }

  const issueTypesAllowed = PULSO_TIPOS_PROBLEMA.filter(
    (t) => t.categorySlug === svc.categorySlug || t.categorySlug === null
  );

  return res.json({
    servicio: summary,
    tiposProblemaPermitidos: issueTypesAllowed,
    desgloseProblemas: Array.from(issueBreakdownMap.entries())
      .map(([issueSlug, count]) => ({
        slug: issueSlug,
        name: ISSUE_BY_SLUG.get(issueSlug)?.name || issueSlug,
        count,
      }))
      .sort((a, b) => b.count - a.count),
    desgloseEstados: Array.from(stateBreakdownMap.entries())
      .map(([code, count]) => ({
        code,
        name: ESTADOS_BY_CODE.get(code)?.name || code,
        estadoId: ESTADOS_BY_CODE.get(code)?.estadoId || null,
        count,
      }))
      .sort((a, b) => b.count - a.count),
    historialTecnico: probeHistoryBySlug.get(svc.slug) || [],
    reportesRecientes: reports24h.slice(0, 15).map((r) => ({
      id: r.id,
      issueName: ISSUE_BY_SLUG.get(r.issueTypeSlug)?.name || r.issueTypeSlug,
      stateCode: r.stateCode,
      stateName: ESTADOS_BY_CODE.get(r.stateCode)?.name || r.stateCode,
      createdAt: new Date(r.createdAt).toISOString(),
      comment: r.comment,
    })),
  });
});

pulsoRouter.post('/reportes', (req: Request, res: Response) => {
  const now = Date.now();
  pruneOldReports(now);

  // Rate limit simple en memoria sin almacenar IPs en los reportes (máx 10 reportes / 5 min)
  const bucketKey = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
  const timestamps = (rateLimitBuckets.get(bucketKey) || []).filter((t) => now - t < 5 * 60_000);
  if (timestamps.length >= 10) {
    return res.status(429).json({
      error: 'Has enviado varios reportes en pocos minutos. Espera un momento antes de registrar otro.',
    });
  }

  const serviceSlug = String(req.body?.serviceSlug || '').trim().toLowerCase();
  const issueTypeSlug = String(req.body?.issueTypeSlug || '').trim().toLowerCase();
  const stateCode = String(req.body?.stateCode || '').trim().toUpperCase();
  const rawComment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';

  const svc = SERVICIOS_BY_SLUG.get(serviceSlug);
  if (!svc) {
    return res.status(400).json({ error: 'Debes seleccionar un servicio válido del catálogo.' });
  }
  const issue = ISSUE_BY_SLUG.get(issueTypeSlug);
  if (!issue || (issue.categorySlug !== null && issue.categorySlug !== svc.categorySlug)) {
    return res.status(400).json({ error: 'Tipo de problema no válido para esta categoría.' });
  }
  if (!ESTADOS_BY_CODE.has(stateCode)) {
    return res.status(400).json({ error: 'Selecciona un estado válido de Venezuela.' });
  }

  // Sanitización básica del comentario opcional (sin HTML ni datos extensos)
  const sanitizedComment = rawComment
    ? rawComment.replace(/[<>]/g, '').replace(/\s+/g, ' ').slice(0, 140)
    : null;

  timestamps.push(now);
  rateLimitBuckets.set(bucketKey, timestamps);

  const record: CitizenReportRecord = {
    id: `rep-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    serviceSlug: svc.slug,
    issueTypeSlug: issue.slug,
    stateCode,
    createdAt: now,
    comment: sanitizedComment,
  };

  citizenReports.push(record);
  if (citizenReports.length > 2000) {
    citizenReports.shift();
  }

  const updated = buildServiceSummary(svc, now);

  return res.status(201).json({
    ok: true,
    reporte: {
      id: record.id,
      serviceSlug: record.serviceSlug,
      issueName: issue.name,
      stateCode: record.stateCode,
      stateName: ESTADOS_BY_CODE.get(record.stateCode)?.name || record.stateCode,
      createdAt: new Date(record.createdAt).toISOString(),
    },
    servicio: updated,
  });
});

pulsoRouter.get('/buscar', (req: Request, res: Response) => {
  const q = normText(String(req.query.q || ''));
  const limite = Math.min(12, Math.max(1, parseInt(String(req.query.limite || '5'), 10) || 5));

  if (q.length < 2) {
    return res.json({ query: q, total: 0, servicios: [] });
  }

  const now = Date.now();
  pruneOldReports(now);

  const matches = SERVICIOS_CATALOGO.filter((svc) =>
    normText(`${svc.name} ${svc.provider} ${svc.categorySlug} ${svc.description}`).includes(q)
  )
    .slice(0, limite)
    .map((svc) => buildServiceSummary(svc, now));

  return res.json({
    query: q,
    total: matches.length,
    servicios: matches,
  });
});
