import { EstadoServicioRenglon, RespuestaServicioRenglon } from './types';
import { InfoEstadoServicio } from '../../services/tiposServicio';

/**
 * Cliente base desacoplado para la API de El Renglón.
 * Controla credenciales, timeouts, aislamiento de fallos y estados oficiales.
 * No genera respuestas simuladas ni ficticias.
 */
export class ElRenglonClient {
  private static instance: ElRenglonClient;

  private constructor() {}

  public static getInstance(): ElRenglonClient {
    if (!ElRenglonClient.instance) {
      ElRenglonClient.instance = new ElRenglonClient();
    }
    return ElRenglonClient.instance;
  }

  public getApiUrl(): string {
    return process.env.EL_RENGLON_API_URL || 'https://elrenglonve.org';
  }

  public getApiKey(): string | undefined {
    const key = process.env.EL_RENGLON_API_KEY?.trim();
    if (!key || key === 'EL_RENGLON_API_KEY' || key === 'tu_api_key_aqui') {
      return undefined;
    }
    return key;
  }

  public tieneCredencialConfigurada(): boolean {
    const key = this.getApiKey();
    return typeof key === 'string' && key.trim().length > 0;
  }

  /**
   * Obtiene la ficha de estado estandarizada del servicio El Renglón.
   * Realiza una comprobación en vivo para nunca marcar como conectado un servicio
   * sin haber recibido un HTTP 200 válido del proveedor.
   */
  public async obtenerEstado(): Promise<InfoEstadoServicio> {
    const ahora = new Date().toISOString();
    const apiKey = this.getApiKey();

    if (!apiKey) {
      return {
        id: 'el-renglon',
        nombre: 'El Renglón (Servicios Económicos y Tributarios)',
        proveedor: 'El Renglón (elrenglonve.org)',
        estado: 'CREDENCIAL PENDIENTE',
        mensaje: 'La integración con El Renglón es opcional y se encuentra pendiente de conexión (EL_RENGLON_API_KEY no configurada en las variables de entorno). El Renglón ofrece una API key gratuita para desarrolladores y proyectos comunitarios.',
        descripcion: 'Plataforma unificada de datos económicos venezolanos: tasas oficiales BCV con histórico, alícuotas y exenciones de IVA, aranceles aduaneros, calendario tributario y RIF empresarial.',
        variableRequerida: 'EL_RENGLON_API_KEY',
        configurado: false,
        planesYPrecios: 'API key gratuita mediante solicitud en línea para desarrolladores y proyectos comunitarios.',
        enlaceOficial: 'https://elrenglonve.org/',
        enlaceRegistro: 'https://elrenglonve.org/solicitar-api-key',
        capacidades: [
          'Tasas oficiales de cambio del BCV e histórico desde 2025',
          'Cálculo de alícuota aplicable Art. 25 Ley de IVA',
          'Directorio arancelario de aduanas',
          'Calendario tributario SENIAT por terminal de RIF',
          'Consulta de RIF empresarial y comparador de rubros',
        ],
        detallesTecnicos: {
          'URL Base Oficial': 'https://elrenglonve.org',
          'Documentación OpenAPI / Swagger': 'https://elrenglonve.org/docs',
          'Header de Autenticación': 'X-API-Key: {token}',
          'Módulo de Noticias': 'Desactivado según especificación de proyecto',
        },
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    }

    // Si hay una API Key, comprobar validez real contra el endpoint de monedas del BCV
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const urlPrueba = `${this.getApiUrl().replace(/\/$/, '')}/api/v1/bcv/monedas`;

      const resp = await fetch(urlPrueba, {
        method: 'GET',
        headers: {
          'X-API-Key': apiKey,
          'Accept': 'application/json',
          'User-Agent': 'VenezuelaExplora-Platform/2.0',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (resp.status === 200) {
        return {
          id: 'el-renglon',
          nombre: 'El Renglón (Servicios Económicos y Tributarios)',
          proveedor: 'El Renglón (elrenglonve.org)',
          estado: 'CONECTADO',
          mensaje: 'Conexión activa y autenticada con éxito a la API oficial de El Renglón.',
          descripcion: 'Plataforma unificada de datos económicos venezolanos: tasas oficiales BCV con histórico, alícuotas de IVA, aranceles aduaneros y RIF.',
          variableRequerida: 'EL_RENGLON_API_KEY',
          configurado: true,
          planesYPrecios: 'API key gratuita activa.',
          enlaceOficial: 'https://elrenglonve.org/',
          enlaceRegistro: 'https://elrenglonve.org/solicitar-api-key',
          capacidades: [
            'Tasas oficiales de cambio del BCV e histórico',
            'Cálculo de alícuota aplicable Art. 25 Ley de IVA',
            'Directorio arancelario de aduanas',
            'Calendario tributario SENIAT',
          ],
          timestamp: ahora,
          ultimaVerificacion: ahora,
        };
      }

      if (resp.status === 401 || resp.status === 403) {
        return {
          id: 'el-renglon',
          nombre: 'El Renglón (Servicios Económicos y Tributarios)',
          proveedor: 'El Renglón (elrenglonve.org)',
          estado: 'ERROR DE CONFIGURACIÓN',
          mensaje: 'La variable EL_RENGLON_API_KEY está configurada en el servidor pero fue rechazada por el proveedor (HTTP 401/403 No Autorizado). Debe renovar o solicitar una clave gratuita válida en https://elrenglonve.org/solicitar-api-key.',
          descripcion: 'Plataforma unificada de datos económicos venezolanos: tasas oficiales BCV, IVA, aranceles, calendario y RIF.',
          variableRequerida: 'EL_RENGLON_API_KEY',
          configurado: false,
          planesYPrecios: 'API key gratuita para desarrolladores y proyectos comunitarios.',
          enlaceOficial: 'https://elrenglonve.org/',
          enlaceRegistro: 'https://elrenglonve.org/solicitar-api-key',
          capacidades: ['Tasas BCV', 'Aranceles', 'IVA', 'Calendario'],
          timestamp: ahora,
          ultimaVerificacion: ahora,
        };
      }

      if (resp.status === 429) {
        return {
          id: 'el-renglon',
          nombre: 'El Renglón (Servicios Económicos y Tributarios)',
          proveedor: 'El Renglón (elrenglonve.org)',
          estado: 'CUOTA AGOTADA',
          mensaje: 'Se ha alcanzado el límite de consultas por minuto u hora establecido para la clave de El Renglón.',
          descripcion: 'Plataforma unificada de datos económicos venezolanos.',
          variableRequerida: 'EL_RENGLON_API_KEY',
          configurado: true,
          planesYPrecios: 'Límite de tasa por minuto alcanzado.',
          enlaceOficial: 'https://elrenglonve.org/',
          enlaceRegistro: 'https://elrenglonve.org/solicitar-api-key',
          capacidades: ['Tasas BCV'],
          timestamp: ahora,
          ultimaVerificacion: ahora,
        };
      }

      return {
        id: 'el-renglon',
        nombre: 'El Renglón (Servicios Económicos y Tributarios)',
        proveedor: 'El Renglón (elrenglonve.org)',
        estado: 'SERVICIO NO DISPONIBLE',
        mensaje: `El proveedor El Renglón respondió con código HTTP ${resp.status}.`,
        descripcion: 'Plataforma unificada de datos económicos venezolanos.',
        variableRequerida: 'EL_RENGLON_API_KEY',
        configurado: true,
        planesYPrecios: 'API key gratuita.',
        enlaceOficial: 'https://elrenglonve.org/',
        capacidades: ['Tasas BCV'],
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    } catch (err: any) {
      return {
        id: 'el-renglon',
        nombre: 'El Renglón (Servicios Económicos y Tributarios)',
        proveedor: 'El Renglón (elrenglonve.org)',
        estado: 'SERVICIO NO DISPONIBLE',
        mensaje: `Error de red al conectar con El Renglón: ${err.message || 'Sin respuesta'}`,
        descripcion: 'Plataforma unificada de datos económicos venezolanos.',
        variableRequerida: 'EL_RENGLON_API_KEY',
        configurado: false,
        planesYPrecios: 'API key gratuita.',
        enlaceOficial: 'https://elrenglonve.org/',
        capacidades: ['Tasas BCV'],
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    }
  }

  /**
   * Ejecuta una consulta segura a un endpoint del proveedor El Renglón.
   * Si la API Key no está configurada, retorna de inmediato el estado oficial 'sin_configurar'
   * sin generar llamadas fantasma ni datos inventados.
   */
  public async consultarServicio<T>(
    servicio: RespuestaServicioRenglon['servicio'],
    endpointRelativo: string,
    params: Record<string, string> = {}
  ): Promise<RespuestaServicioRenglon<T>> {
    const timestamp = new Date().toISOString();

    // 1. Verificación estricta de credencial en el servidor
    if (!this.tieneCredencialConfigurada()) {
      return {
        servicio,
        estado: 'pendiente_de_conexion',
        mensaje: `Servicio preparado para conexión oficial. La integración con El Renglón es opcional y se encuentra pendiente de conexión (EL_RENGLON_API_KEY no configurada).`,
        proveedor: 'El Renglón (Oficial)',
        requiere_credenciales: true,
        timestamp,
      };
    }

    const apiKey = this.getApiKey()!;
    const baseUrl = this.getApiUrl().replace(/\/$/, '');
    const url = new URL(`${baseUrl}/${endpointRelativo.replace(/^\//, '')}`);

    Object.entries(params).forEach(([k, v]) => {
      if (v) url.searchParams.append(k, v);
    });

    try {
      // Control de tiempo de espera (timeout) de 6 segundos con AbortSignal
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'X-Api-Key': apiKey,
          Accept: 'application/json',
          'User-Agent': 'VenezuelaExplora-Platform/2.0',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.status === 401 || response.status === 403) {
        return {
          servicio,
          estado: 'requiere_api_key',
          mensaje: 'La credencial de El Renglón configurada en el servidor es inválida o no cuenta con permisos suficientes.',
          proveedor: 'El Renglón (Oficial)',
          requiere_credenciales: true,
          timestamp,
        };
      }

      if (response.status === 429) {
        return {
          servicio,
          estado: 'limite_alcanzado',
          mensaje: 'Se ha alcanzado la cuota de consultas contratada para el proveedor El Renglón.',
          proveedor: 'El Renglón (Oficial)',
          requiere_credenciales: false,
          timestamp,
        };
      }

      if (!response.ok) {
        return {
          servicio,
          estado: 'error_temporal',
          mensaje: `El proveedor El Renglón respondió con código HTTP ${response.status}.`,
          proveedor: 'El Renglón (Oficial)',
          requiere_credenciales: false,
          timestamp,
        };
      }

      const datos = (await response.json()) as T;
      return {
        servicio,
        estado: 'disponible',
        mensaje: 'Información recuperada exitosamente desde el proveedor oficial El Renglón.',
        proveedor: 'El Renglón (Oficial)',
        requiere_credenciales: false,
        datos,
        timestamp,
      };
    } catch (err: any) {
      const esAbortado = err.name === 'AbortError';
      return {
        servicio,
        estado: 'error_temporal',
        mensaje: esAbortado
          ? 'El proveedor El Renglón no respondió en el tiempo límite establecido (6s).'
          : `Error de red al conectar con El Renglón: ${err.message || 'Error de conexión'}`,
        proveedor: 'El Renglón (Oficial)',
        requiere_credenciales: false,
        timestamp,
      };
    }
  }
}
