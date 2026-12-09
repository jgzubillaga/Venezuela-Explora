import { EstadoConexionServicio, InfoEstadoServicio } from './tiposServicio';

/**
 * Servicio de DatosVE (Directorio Empresarial y Registros Mercantiles de Venezuela)
 * URL Base: https://datosve.com/
 * 
 * AUDITORÍA DE MODELO DE NEGOCIO Y PLANES:
 * - Plan Gratuito: $0/mes, otorga 5 fichas/mes únicamente a través de la plataforma web manual (https://datosve.com/).
 *   No incluye acceso a API REST para integración programática.
 * - Plan Empresas: $149/mes, incluye 50.000 consultas mediante API REST, acceso a actas constitutivas,
 *   juntas directivas, capital suscrito y estados financieros.
 */
export class DatosVEService {
  private static instance: DatosVEService;

  private constructor() {}

  public static getInstance(): DatosVEService {
    if (!DatosVEService.instance) {
      DatosVEService.instance = new DatosVEService();
    }
    return DatosVEService.instance;
  }

  public getApiUrl(): string {
    return (process.env.DATOSVE_API_URL || 'https://datosve.com/api/v1').replace(/\/+$/, '');
  }

  public getApiKey(): string | undefined {
    const key = process.env.DATOSVE_API_KEY?.trim();
    if (!key || key === 'DATOSVE_API_KEY' || key === 'tu_api_key_aqui') {
      return undefined;
    }
    return key;
  }

  public tieneCredencialConfigurada(): boolean {
    return !!this.getApiKey();
  }

  /**
   * Retorna el estado auditado y documentado de DatosVE.
   */
  public async obtenerEstado(): Promise<InfoEstadoServicio> {
    const ahora = new Date().toISOString();
    const apiKey = this.getApiKey();

    if (!apiKey) {
      return {
        id: 'datosve',
        nombre: 'DatosVE (Directorio Empresarial y Mercantil)',
        proveedor: 'DatosVE (datosve.com)',
        estado: 'PLAN NO DISPONIBLE',
        mensaje: 'El plan gratuito de DatosVE ($0/mes) ofrece 5 fichas mensuales exclusivamente mediante su interfaz web y no incluye acceso a API. La integración por software requiere el Plan Empresas ($149/mes con 50.000 consultas API).',
        descripcion: 'Plataforma de inteligencia empresarial y mercantil con información de empresas, juntas directivas, RIFs y balances de personas jurídicas en Venezuela.',
        variableRequerida: 'DATOSVE_API_KEY',
        configurado: false,
        planesYPrecios: 'Plan Gratuito: $0 (5 fichas/mes solo web). Plan Empresas: $149/mes (50.000 consultas API).',
        enlaceOficial: 'https://datosve.com/',
        enlaceRegistro: 'https://datosve.com/precios',
        capacidades: [
          'Directorio mercantil y empresarial venezolano',
          'Consulta de actas constitutivas y juntas directivas',
          'Rastreo de solvencias y balances',
          'Plan Gratuito disponible para consultas manuales en su portal web (5 fichas/mes)',
        ],
        detallesTecnicos: {
          'Acceso Web Gratuito': '5 fichas al mes directamente en datosve.com',
          'Acceso API Programático': 'Requiere Plan Empresas de pago',
          'Variable de Entorno': 'DATOSVE_API_KEY en servidor',
          'Política de Integridad': 'Cero scraping no autorizado y cero datos simulados',
        },
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    }

    // Si hay API Key configurada
    try {
      const res = await this.consultarEmpresa('J-000000000');
      if (res.estado === 'CONECTADO' || res.estado === 'ERROR DE CONFIGURACIÓN' || res.estado === 'CUOTA AGOTADA') {
        return {
          id: 'datosve',
          nombre: 'DatosVE (Directorio Empresarial y Mercantil)',
          proveedor: 'DatosVE (datosve.com)',
          estado: res.estado,
          mensaje: res.mensaje,
          descripcion: 'Plataforma de inteligencia empresarial y mercantil en Venezuela.',
          variableRequerida: 'DATOSVE_API_KEY',
          configurado: res.estado === 'CONECTADO',
          planesYPrecios: 'Plan Empresas activo.',
          enlaceOficial: 'https://datosve.com/',
          enlaceRegistro: 'https://datosve.com/precios',
          capacidades: ['Consulta de RIF empresarial y directivas'],
          timestamp: ahora,
          ultimaVerificacion: ahora,
        };
      }

      return {
        id: 'datosve',
        nombre: 'DatosVE (Directorio Empresarial y Mercantil)',
        proveedor: 'DatosVE (datosve.com)',
        estado: 'CONECTADO',
        mensaje: 'Credencial DATOSVE_API_KEY configurada y reconocida.',
        descripcion: 'Plataforma de inteligencia empresarial y mercantil en Venezuela.',
        variableRequerida: 'DATOSVE_API_KEY',
        configurado: true,
        planesYPrecios: 'Plan Empresas contratado.',
        enlaceOficial: 'https://datosve.com/',
        capacidades: ['Consulta mercantil programática'],
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    } catch (err: any) {
      return {
        id: 'datosve',
        nombre: 'DatosVE (Directorio Empresarial y Mercantil)',
        proveedor: 'DatosVE (datosve.com)',
        estado: 'SERVICIO NO DISPONIBLE',
        mensaje: `Error de red al conectar con DatosVE: ${err.message || 'Sin respuesta'}`,
        descripcion: 'Plataforma de inteligencia empresarial y mercantil en Venezuela.',
        variableRequerida: 'DATOSVE_API_KEY',
        configurado: true,
        planesYPrecios: 'Plan Empresas ($149/mes).',
        enlaceOficial: 'https://datosve.com/',
        capacidades: ['Consulta mercantil programática'],
        timestamp: ahora,
        ultimaVerificacion: ahora,
      };
    }
  }

  /**
   * Consulta una empresa o RIF en la API de DatosVE.
   * Si no hay credencial, retorna PLAN NO DISPONIBLE sin inventar datos.
   */
  public async consultarEmpresa(rifOIdentificador: string): Promise<{
    estado: EstadoConexionServicio;
    mensaje: string;
    datos?: any;
  }> {
    const apiKey = this.getApiKey();

    if (!apiKey) {
      return {
        estado: 'PLAN NO DISPONIBLE',
        mensaje: 'La consulta directa por API a DatosVE requiere una suscripción comercial activa (Plan Empresas $149/mes) con la clave DATOSVE_API_KEY configurada. Puede realizar hasta 5 consultas gratuitas al mes directamente en su sitio web datosve.com.',
      };
    }

    const clean = rifOIdentificador.trim().toUpperCase().replace(/[\s-]/g, '');
    const url = `${this.getApiUrl()}/empresas/${clean}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json',
          'User-Agent': 'VenezuelaExplora-Platform/2.0',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.status === 401 || res.status === 403) {
        return {
          estado: 'ERROR DE CONFIGURACIÓN',
          mensaje: 'La credencial DATOSVE_API_KEY no es válida o no cuenta con los permisos necesarios.',
        };
      }

      if (res.status === 429) {
        return {
          estado: 'CUOTA AGOTADA',
          mensaje: 'Se ha agotado la cuota mensual de consultas de la suscripción de DatosVE.',
        };
      }

      if (res.status === 404) {
        return {
          estado: 'CONECTADO',
          mensaje: `No se encontraron registros mercantiles para el identificador ${clean} en DatosVE.`,
        };
      }

      if (!res.ok) {
        return {
          estado: 'SERVICIO NO DISPONIBLE',
          mensaje: `DatosVE respondió con código HTTP ${res.status}.`,
        };
      }

      const datos = await res.json();
      return {
        estado: 'CONECTADO',
        mensaje: 'Información mercantil recuperada exitosamente desde DatosVE.',
        datos,
      };
    } catch (err: any) {
      return {
        estado: 'SERVICIO NO DISPONIBLE',
        mensaje: `Error de conexión con DatosVE: ${err.message || 'Sin respuesta'}`,
      };
    }
  }
}
