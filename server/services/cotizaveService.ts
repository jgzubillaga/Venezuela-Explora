import { EstadoConexionServicio, InfoEstadoServicio } from './tiposServicio';

interface CacheCotizaVE {
  datos: any;
  timestamp: number;
}

let cacheTasas: CacheCotizaVE | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora de caché en memoria para respetar la cuota de 1.500 req/mes

/**
 * Servicio de CotizaVE (Tasas de cambio y cotizaciones de divisas y criptomonedas en Venezuela)
 * URL Base: https://api.cotizave.com/v2
 * Autenticación: Header X-API-Key
 */
export class CotizaVEService {
  private static instance: CotizaVEService;

  private constructor() {}

  public static getInstance(): CotizaVEService {
    if (!CotizaVEService.instance) {
      CotizaVEService.instance = new CotizaVEService();
    }
    return CotizaVEService.instance;
  }

  public getApiUrl(): string {
    return (process.env.COTIZAVE_API_URL || 'https://api.cotizave.com/v2').replace(/\/+$/, '');
  }

  public getApiKey(): string | undefined {
    const key = process.env.COTIZAVE_API_KEY?.trim();
    if (!key || key === 'COTIZAVE_API_KEY' || key === 'tu_api_key_aqui') {
      return undefined;
    }
    return key;
  }

  public tieneCredencialConfigurada(): boolean {
    return !!this.getApiKey();
  }

  /**
   * Obtiene la ficha de estado estandarizada del servicio CotizaVE.
   */
  public async obtenerEstado(): Promise<InfoEstadoServicio> {
    const ahora = new Date().toISOString();
    const apiKey = this.getApiKey();

    if (!apiKey) {
      return {
        id: 'cotizave',
        nombre: 'CotizaVE (Cotizaciones y Divisas)',
        proveedor: 'CotizaVE API v2',
        estado: 'CREDENCIAL PENDIENTE',
        mensaje: 'La integración con CotizaVE es opcional. La clave COTIZAVE_API_KEY no se encuentra configurada en las variables de entorno del servidor.',
        descripcion: 'Servicio especializado en cotizaciones de divisas (USD, EUR) y criptoactivos en los mercados oficial y paralelo de Venezuela.',
        variableRequerida: 'COTIZAVE_API_KEY',
        configurado: false,
        planesYPrecios: 'Plan Gratuito disponible con 1.500 peticiones mensuales. Planes Pro para mayor volumen.',
        enlaceOficial: 'https://cotizave.com/',
        enlaceRegistro: 'https://cotizave.com/#precios',
        capacidades: [
          'Tasas promedio ponderadas en tiempo real',
          'Histórico de cotizaciones por divisa',
          'Endpoints REST v2 con autenticación por encabezado X-API-Key',
          'Caché de 1 hora integrada en A mano',
        ],
        detallesTecnicos: {
          'URL Base Documentada': 'https://api.cotizave.com/v2',
          'Autenticación': 'Header X-API-Key: {token}',
          'Endpoint de tasas': 'GET /v2/fx/VE/rates',
          'Manejo de cuota': '1.500 consultas/mes en plan gratuito',
        },
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    }

    // Si hay API Key, verificar conexión en vivo (con caché)
    try {
      const tasas = await this.obtenerTasas();
      if (tasas.estado === 'CONECTADO') {
        return {
          id: 'cotizave',
          nombre: 'CotizaVE (Cotizaciones y Divisas)',
          proveedor: 'CotizaVE API v2',
          estado: 'CONECTADO',
          mensaje: 'Conexión activa y autenticada con el servicio oficial CotizaVE API v2.',
          descripcion: 'Servicio especializado en cotizaciones de divisas y criptoactivos en Venezuela.',
          variableRequerida: 'COTIZAVE_API_KEY',
          configurado: true,
          planesYPrecios: 'Plan Gratuito (1.500 req/mes) o Plan Pro activo.',
          enlaceOficial: 'https://cotizave.com/',
          enlaceRegistro: 'https://cotizave.com/#precios',
          capacidades: [
            'Tasas en tiempo real',
            'Histórico de cotizaciones',
            'Caché de 1 hora activa para optimizar consumo',
          ],
          timestamp: ahora,
          ultimaVerificacion: ahora,
        };
      } else {
        return {
          id: 'cotizave',
          nombre: 'CotizaVE (Cotizaciones y Divisas)',
          proveedor: 'CotizaVE API v2',
          estado: tasas.estado,
          mensaje: tasas.mensaje,
          descripcion: 'Servicio especializado en cotizaciones de divisas y criptoactivos en Venezuela.',
          variableRequerida: 'COTIZAVE_API_KEY',
          configurado: false,
          planesYPrecios: 'Plan Gratuito disponible con 1.500 consultas/mes.',
          enlaceOficial: 'https://cotizave.com/',
          enlaceRegistro: 'https://cotizave.com/#precios',
          capacidades: ['Tasas en tiempo real'],
          timestamp: ahora,
          ultimaVerificacion: ahora,
        };
      }
    } catch (err: any) {
      return {
        id: 'cotizave',
        nombre: 'CotizaVE (Cotizaciones y Divisas)',
        proveedor: 'CotizaVE API v2',
        estado: 'SERVICIO NO DISPONIBLE',
        mensaje: `Error de red al conectar con CotizaVE: ${err.message || 'Sin respuesta'}`,
        descripcion: 'Servicio especializado en cotizaciones de divisas y criptoactivos en Venezuela.',
        variableRequerida: 'COTIZAVE_API_KEY',
        configurado: false,
        planesYPrecios: 'Plan Gratuito (1.500 req/mes).',
        enlaceOficial: 'https://cotizave.com/',
        enlaceRegistro: 'https://cotizave.com/#precios',
        capacidades: ['Tasas en tiempo real'],
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    }
  }

  /**
   * Consulta las tasas de CotizaVE (GET /v2/fx/VE/rates).
   */
  public async obtenerTasas(): Promise<{
    estado: EstadoConexionServicio;
    mensaje: string;
    datos?: any;
    desdeCache?: boolean;
  }> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return {
        estado: 'CREDENCIAL PENDIENTE',
        mensaje: 'La variable de entorno COTIZAVE_API_KEY no está configurada.',
      };
    }

    // Verificar caché
    const ahora = Date.now();
    if (cacheTasas && ahora - cacheTasas.timestamp < CACHE_TTL_MS) {
      return {
        estado: 'CONECTADO',
        mensaje: 'Tasas obtenidas desde caché de servidor (TTL: 1 hora)',
        datos: cacheTasas.datos,
        desdeCache: true,
      };
    }

    const url = `${this.getApiUrl()}/fx/VE/rates`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'X-API-Key': apiKey,
          'Accept': 'application/json',
          'User-Agent': 'VenezuelaExplora-Platform/2.0',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.status === 401 || res.status === 403) {
        return {
          estado: 'ERROR DE CONFIGURACIÓN',
          mensaje: 'La clave COTIZAVE_API_KEY configurada fue rechazada por el proveedor (credencial inválida o no autorizada).',
        };
      }

      if (res.status === 429) {
        return {
          estado: 'CUOTA AGOTADA',
          mensaje: 'Se ha agotado la cuota de peticiones contratada para CotizaVE (límite de 1.500 req/mes alcanzado).',
        };
      }

      if (!res.ok) {
        return {
          estado: 'SERVICIO NO DISPONIBLE',
          mensaje: `CotizaVE respondió con código HTTP ${res.status}.`,
        };
      }

      const datos = await res.json();
      cacheTasas = {
        datos,
        timestamp: ahora,
      };

      return {
        estado: 'CONECTADO',
        mensaje: 'Consulta en vivo exitosa a CotizaVE v2',
        datos,
        desdeCache: false,
      };
    } catch (err: any) {
      const esAbortado = err.name === 'AbortError';
      return {
        estado: 'SERVICIO NO DISPONIBLE',
        mensaje: esAbortado
          ? 'Tiempo de espera agotado al conectar con CotizaVE (6s).'
          : `Error de conexión con CotizaVE: ${err.message || 'Fallo de red'}`,
      };
    }
  }
}
