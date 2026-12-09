/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Servicio Postal de Venezuela Explora
 * Conexión centralizada a la base de códigos postales IPOSTEL / MadGeoTools
 */

export interface ZonaMuestra {
  nombre: string;
  municipio: string;
  parroquia: string;
  ciudad: string;
  urbana: boolean;
}

export interface DetalleCodigoPostal {
  codigo_postal: string;
  estado_id: string;
  estado_nombre: string;
  municipios: string[];
  parroquias: string[];
  ciudades: string[];
  zonas_muestra: ZonaMuestra[];
  total_zonas: number;
  zonas_urbanas: number;
  zonas_rurales: number;
  tipo_zona: 'urbana' | 'rural';
  fuente: string;
  fecha_referencia: string;
  estado_validacion: string;
  nota_legal: string;
}

export interface ResultadoBusquedaPostal {
  codigo_postal: string;
  estado_id: string;
  estado_nombre: string;
  municipio_coincidente?: string;
  parroquia_coincidente?: string;
  ciudad?: string;
  zona_coincidente?: string;
  tipo_zona: 'urbana' | 'rural';
  total_zonas: number;
}

export interface EstadisticasPostales {
  total_zonas: number;
  zonas_urbanas: number;
  zonas_rurales: number;
  codigos_postales_unicos: number;
  estados_cubiertos: number;
  fuente_primaria: string;
  compilador_datos: string;
  nota_legal: string;
}

export const postalService = {
  /**
   * Obtiene los códigos postales asignados a un estado y opcionalmente a un municipio
   */
  async obtenerCodigosPorEstado(
    estadoId: string,
    municipioNombre?: string
  ): Promise<{ estado_id: string; total_codigos: number; codigos: string[] }> {
    try {
      const url = new URL('/api/territorio/codigos-postales', window.location.origin);
      url.searchParams.set('estadoId', estadoId);
      if (municipioNombre) {
        url.searchParams.set('municipio', municipioNombre);
      }

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error('Error al consultar códigos postales del estado');
      return await res.json();
    } catch {
      return { estado_id: estadoId, total_codigos: 0, codigos: [] };
    }
  },

  /**
   * Obtiene la ficha detallada de un código postal
   */
  async obtenerDetalle(codigo: string): Promise<DetalleCodigoPostal | null> {
    try {
      const clean = codigo.trim();
      const res = await fetch(`/api/territorio/codigo-postal/${encodeURIComponent(clean)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  /**
   * Busca zonas y códigos postales por número de 4 dígitos o por texto
   */
  async buscar(query: string, limite = 20): Promise<ResultadoBusquedaPostal[]> {
    try {
      const url = new URL('/api/territorio/codigos-postales/buscar', window.location.origin);
      url.searchParams.set('q', query);
      url.searchParams.set('limite', String(limite));

      const res = await fetch(url.toString());
      if (!res.ok) return [];
      const json = await res.json();
      return json.resultados || [];
    } catch {
      return [];
    }
  },

  /**
   * Retorna estadísticas globales de cobertura postal
   */
  async obtenerEstadisticas(): Promise<EstadisticasPostales | null> {
    try {
      const res = await fetch('/api/territorio/codigos-postales/estadisticas');
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};
