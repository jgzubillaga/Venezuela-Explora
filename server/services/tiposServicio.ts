/**
 * Sistema Unificado de Estados de Conexión de Servicios Externos
 * Venezuela Explora — Plataforma Integral
 */

export type EstadoConexionServicio =
  | 'CONECTADO'
  | 'CREDENCIAL PENDIENTE'
  | 'PENDIENTE DE AUTORIZACIÓN'
  | 'PLAN NO DISPONIBLE'
  | 'SERVICIO NO DISPONIBLE'
  | 'CUOTA AGOTADA'
  | 'DESACTIVADO'
  | 'ERROR DE CONFIGURACIÓN';

export interface InfoEstadoServicio {
  id: string;
  nombre: string;
  proveedor: string;
  estado: EstadoConexionServicio;
  mensaje: string;
  descripcion: string;
  variableRequerida: string;
  configurado: boolean;
  planesYPrecios: string;
  enlaceOficial: string;
  enlaceRegistro?: string;
  capacidades: string[];
  detallesTecnicos?: Record<string, string>;
  timestamp: string;
  ultimaVerificacion: string;
}
