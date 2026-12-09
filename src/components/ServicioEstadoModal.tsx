import React, { useEffect } from 'react';
import {
  X,
  ExternalLink,
  ShieldCheck,
  Key,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Lock,
  Layers,
  HelpCircle,
} from 'lucide-react';

export type EstadoConexionServicio =
  | 'CONECTADO'
  | 'CREDENCIAL PENDIENTE'
  | 'PENDIENTE DE AUTORIZACIÓN'
  | 'PLAN NO DISPONIBLE'
  | 'SERVICIO NO DISPONIBLE'
  | 'CUOTA AGOTADA'
  | 'DESACTIVADO'
  | 'ERROR DE CONFIGURACIÓN';

export interface InfoEstadoServicioModal {
  id: string;
  nombre: string;
  proveedor: string;
  estado: EstadoConexionServicio;
  mensaje: string;
  descripcion: string;
  variableRequerida?: string;
  configurado?: boolean;
  planesYPrecios?: string;
  enlaceOficial?: string;
  enlaceRegistro?: string;
  capacidades?: string[];
  detallesTecnicos?: Record<string, string>;
  timestamp?: string;
  ultimaVerificacion?: string;
}

interface ServicioEstadoModalProps {
  isOpen: boolean;
  onClose: () => void;
  servicio: InfoEstadoServicioModal | null;
}

export const getBadgeConfig = (estado: EstadoConexionServicio) => {
  switch (estado) {
    case 'CONECTADO':
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        dot: 'bg-emerald-500',
        icono: CheckCircle2,
        texto: 'CONECTADO',
        subtexto: 'Servicio en vivo y autenticado',
      };
    case 'CREDENCIAL PENDIENTE':
      return {
        bg: 'bg-amber-50 text-amber-800 border-amber-300',
        dot: 'bg-amber-500',
        icono: Key,
        texto: 'CREDENCIAL PENDIENTE',
        subtexto: 'Variable de entorno opcional no configurada',
      };
    case 'PENDIENTE DE AUTORIZACIÓN':
      return {
        bg: 'bg-blue-50 text-blue-800 border-blue-300',
        dot: 'bg-blue-500',
        icono: ShieldCheck,
        texto: 'PENDIENTE DE AUTORIZACIÓN',
        subtexto: 'Esperando validación o aprobación del proveedor',
      };
    case 'PLAN NO DISPONIBLE':
      return {
        bg: 'bg-purple-50 text-purple-800 border-purple-300',
        dot: 'bg-purple-500',
        icono: Lock,
        texto: 'PLAN NO DISPONIBLE',
        subtexto: 'La API requiere plan comercial de pago',
      };
    case 'SERVICIO NO DISPONIBLE':
      return {
        bg: 'bg-orange-50 text-orange-800 border-orange-300',
        dot: 'bg-orange-500',
        icono: AlertTriangle,
        texto: 'SERVICIO NO DISPONIBLE',
        subtexto: 'Servidor externo o red inaccesible',
      };
    case 'CUOTA AGOTADA':
      return {
        bg: 'bg-rose-50 text-rose-800 border-rose-300',
        dot: 'bg-rose-500',
        icono: AlertTriangle,
        texto: 'CUOTA AGOTADA',
        subtexto: 'Límite mensual o diario de peticiones alcanzado',
      };
    case 'DESACTIVADO':
      return {
        bg: 'bg-slate-100 text-slate-700 border-slate-300',
        dot: 'bg-slate-400',
        icono: Lock,
        texto: 'DESACTIVADO',
        subtexto: 'Módulo desactivado por especificación',
      };
    case 'ERROR DE CONFIGURACIÓN':
    default:
      return {
        bg: 'bg-red-50 text-red-800 border-red-300',
        dot: 'bg-red-500',
        icono: AlertTriangle,
        texto: 'ERROR DE CONFIGURACIÓN',
        subtexto: 'Credencial inválida o parámetros incorrectos',
      };
  }
};

export const ServicioEstadoModal: React.FC<ServicioEstadoModalProps> = ({
  isOpen,
  onClose,
  servicio,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !servicio) return null;

  const badge = getBadgeConfig(servicio.estado);
  const IconoBadge = badge.icono;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-[#F5F8FC] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg}`}
              >
                <span className={`w-2 h-2 rounded-full ${badge.dot}`}></span>
                <IconoBadge className="w-3 h-3" />
                <span>{badge.texto}</span>
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {badge.subtexto}
              </span>
            </div>
            <h3 className="font-marmelad text-xl font-bold text-[#00277A] leading-tight">
              {servicio.nombre}
            </h3>
            <p className="text-xs text-slate-500">
              Proveedor Oficial: <strong className="text-slate-700">{servicio.proveedor}</strong>
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Desplazable */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs text-slate-700">
          {/* Mensaje de Estado Actual */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs uppercase tracking-wide">
              <HelpCircle className="w-3.5 h-3.5 text-[#0050B8]" />
              <span>Diagnóstico de Estado en Servidor</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {servicio.mensaje}
            </p>
          </div>

          {/* Descripción del Servicio */}
          <div className="space-y-1">
            <h4 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
              Descripción y Alcance
            </h4>
            <p className="text-slate-600 leading-relaxed">
              {servicio.descripcion}
            </p>
          </div>

          {/* Planes y Precios Auditados */}
          {servicio.planesYPrecios && (
            <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
              <div className="flex items-center gap-1.5 text-[#00277A] font-bold text-xs">
                <Layers className="w-3.5 h-3.5 text-[#0050B8]" />
                <span>Auditoría de Planes y Costos de la API</span>
              </div>
              <p className="text-slate-700 text-xs leading-relaxed">
                {servicio.planesYPrecios}
              </p>
            </div>
          )}

          {/* Capacidades Técnicas */}
          {servicio.capacidades && servicio.capacidades.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                Capacidades Integradas en A mano
              </h4>
              <ul className="grid grid-cols-1 gap-1.5">
                {servicio.capacidades.map((cap, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-slate-700">{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Detalles Técnicos y Variable de Entorno */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 uppercase tracking-wide text-[11px] flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-[#0050B8]" />
              <span>Configuración Segura en Backend</span>
            </h4>
            {servicio.variableRequerida && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                <span className="text-slate-500">Variable en servidor:</span>
                <code className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-[#00277A] font-bold">
                  {servicio.variableRequerida}
                </code>
              </div>
            )}
            {servicio.detallesTecnicos &&
              Object.entries(servicio.detallesTecnicos).map(([k, v]) => (
                <div
                  key={k}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]"
                >
                  <span className="text-slate-500">{k}:</span>
                  <span className="font-semibold text-slate-800 font-mono text-[11px] text-right">
                    {v}
                  </span>
                </div>
              ))}
          </div>

          {/* Timestamp de Verificación */}
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Última verificación en servidor: {new Date(servicio.ultimaVerificacion || Date.now()).toLocaleString('es-VE')}</span>
          </div>
        </div>

        {/* Pie del Modal con Acciones */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {servicio.enlaceRegistro ? (
            <a
              href={servicio.enlaceRegistro}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00277A] hover:bg-[#001D5C] transition shadow-xs"
            >
              <span>Solicitar Credencial / Ver Planes</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : servicio.enlaceOficial ? (
            <a
              href={servicio.enlaceOficial}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#00277A] bg-white border border-slate-300 hover:bg-slate-100 transition shadow-xs"
            >
              <span>Sitio Oficial del Proveedor</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <div></div>
          )}

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition"
          >
            Entendido / Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
