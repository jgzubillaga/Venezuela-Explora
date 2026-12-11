import React, { useEffect } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_SUBCARD_CLASS,
} from './ui/DesignSystem';
import {
  IconAlerta,
  IconCandado,
  IconCerrar,
  IconCheckCirculo,
  IconEnlaceExterno,
  IconEscudo,
  IconExplorar,
  IconInfo,
  IconLlave,
  IconReloj,
} from './brand/AManoIcons';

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
        bg: 'bg-[#1456A0]/12 dark:bg-[#3979C9]/25 text-[#1456A0] dark:text-[#63A4FF] border-[#1456A0]/30',
        dot: 'bg-[#1456A0] dark:bg-[#63A4FF]',
        icono: IconCheckCirculo,
        texto: 'CONECTADO',
        subtexto: 'Servicio en vivo y autenticado',
      };
    case 'CREDENCIAL PENDIENTE':
      return {
        bg: 'bg-[#F5C928]/18 dark:bg-[#F5C928]/18 text-[#8F6A00] dark:text-[#F5C928] border-[#F5C928]/40',
        dot: 'bg-[#F5C928]',
        icono: IconLlave,
        texto: 'CREDENCIAL PENDIENTE',
        subtexto: 'Variable de entorno opcional no configurada',
      };
    case 'PENDIENTE DE AUTORIZACIÓN':
      return {
        bg: 'bg-[#1456A0]/10 dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#63A4FF] border-[#1456A0]/25',
        dot: 'bg-[#1456A0] dark:bg-[#63A4FF]',
        icono: IconEscudo,
        texto: 'PENDIENTE DE AUTORIZACIÓN',
        subtexto: 'Esperando validación o aprobación del proveedor',
      };
    case 'PLAN NO DISPONIBLE':
      return {
        bg: 'bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854]',
        dot: 'bg-[#334E68] dark:bg-[#CBD5E1]',
        icono: IconCandado,
        texto: 'PLAN NO DISPONIBLE',
        subtexto: 'La API requiere plan comercial de pago',
      };
    case 'SERVICIO NO DISPONIBLE':
      return {
        bg: 'bg-[#F5C928]/18 dark:bg-[#F5C928]/18 text-[#8F6A00] dark:text-[#F5C928] border-[#F5C928]/40',
        dot: 'bg-[#F5C928]',
        icono: IconAlerta,
        texto: 'SERVICIO NO DISPONIBLE',
        subtexto: 'Servidor externo o red inaccesible',
      };
    case 'CUOTA AGOTADA':
      return {
        bg: 'bg-[#D7263D]/12 dark:bg-[#E34A59]/22 text-[#D7263D] dark:text-[#E34A59] border-[#D7263D]/30',
        dot: 'bg-[#D7263D] dark:bg-[#E34A59]',
        icono: IconAlerta,
        texto: 'CUOTA AGOTADA',
        subtexto: 'Límite mensual o diario de peticiones alcanzado',
      };
    case 'DESACTIVADO':
      return {
        bg: 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854]',
        dot: 'bg-[#627D98] dark:bg-[#8EA4BE]',
        icono: IconCandado,
        texto: 'DESACTIVADO',
        subtexto: 'Módulo desactivado por especificación',
      };
    case 'ERROR DE CONFIGURACIÓN':
    default:
      return {
        bg: 'bg-[#D7263D]/12 dark:bg-[#E34A59]/22 text-[#D7263D] dark:text-[#E34A59] border-[#D7263D]/30',
        dot: 'bg-[#D7263D] dark:bg-[#E34A59]',
        icono: IconAlerta,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0D1726]/65 backdrop-blur-xs amano-backdrop-enter"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={servicio.nombre}
    >
      <div
        className="bg-white dark:bg-[#14243A] w-full max-w-xl rounded-2xl shadow-2xl border border-[#E2E7EE] dark:border-[#233854] overflow-hidden flex flex-col max-h-[90vh] vx-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="p-4 sm:p-5 border-b border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726]/60 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${badge.bg}`}
              >
                <span className={`w-2 h-2 rounded-full ${badge.dot}`}></span>
                <IconoBadge className="w-3 h-3 amano-icon-mono" />
                <span>{badge.texto}</span>
              </span>
              <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] font-medium">
                {badge.subtexto}
              </span>
            </div>
            <h3 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA] leading-tight">
              {servicio.nombre}
            </h3>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Proveedor Oficial:{' '}
              <strong className="text-[#102A43] dark:text-[#F5F7FA]">{servicio.proveedor}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="min-h-[38px] min-w-[38px] rounded-xl text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] hover:bg-white dark:hover:bg-[#1B2F4A] flex items-center justify-center transition"
          >
            <IconCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Desplazable */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs text-[#334E68] dark:text-[#CBD5E1]">
          {/* Mensaje de Estado Actual */}
          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1.5`}>
            <div className="flex items-center gap-1.5 text-[#102A43] dark:text-[#F5F7FA] font-black text-xs uppercase tracking-wide">
              <IconInfo className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Diagnóstico de Estado en Servidor</span>
            </div>
            <p className="text-xs leading-relaxed font-medium">{servicio.mensaje}</p>
          </div>

          {/* Descripción del Servicio */}
          <div className="space-y-1">
            <h4 className="font-black text-[#102A43] dark:text-[#F5F7FA] uppercase tracking-wide text-[11px]">
              Descripción y Alcance
            </h4>
            <p className="leading-relaxed">{servicio.descripcion}</p>
          </div>

          {/* Planes y Precios Auditados */}
          {servicio.planesYPrecios && (
            <div className="p-3.5 rounded-xl bg-[#1456A0]/8 dark:bg-[#1B2F4A] border border-[#1456A0]/25 space-y-1">
              <div className="flex items-center gap-1.5 text-[#1456A0] dark:text-[#63A4FF] font-black text-xs">
                <IconExplorar className="w-3.5 h-3.5" />
                <span>Auditoría de Planes y Costos de la API</span>
              </div>
              <p className="text-xs leading-relaxed">{servicio.planesYPrecios}</p>
            </div>
          )}

          {/* Capacidades Técnicas */}
          {servicio.capacidades && servicio.capacidades.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="font-black text-[#102A43] dark:text-[#F5F7FA] uppercase tracking-wide text-[11px]">
                Capacidades Integradas en A MANO
              </h4>
              <ul className="grid grid-cols-1 gap-1.5">
                {servicio.capacidades.map((cap, i) => (
                  <li
                    key={i}
                    className={`${AMANO_SUBCARD_CLASS} flex items-start gap-2 p-2.5 text-[11px]`}
                  >
                    <IconCheckCirculo className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF] shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Detalles Técnicos y Variable de Entorno */}
          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-2`}>
            <h4 className="font-black text-[#102A43] dark:text-[#F5F7FA] uppercase tracking-wide text-[11px] flex items-center gap-1.5">
              <IconLlave className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Configuración Segura en Backend</span>
            </h4>
            {servicio.variableRequerida && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                <span className="text-[#627D98] dark:text-[#8EA4BE]">Variable en servidor:</span>
                <code className="font-mono bg-white dark:bg-[#14243A] px-2 py-0.5 rounded border border-[#E2E7EE] dark:border-[#233854] text-[#1456A0] dark:text-[#63A4FF] font-bold">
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
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">{k}:</span>
                  <span className="font-bold text-[#102A43] dark:text-[#F5F7FA] font-mono text-[11px] text-right">
                    {v}
                  </span>
                </div>
              ))}
          </div>

          {/* Timestamp de Verificación */}
          <div className="flex items-center gap-1.5 text-[11px] text-[#627D98] dark:text-[#8EA4BE] pt-1">
            <IconReloj className="w-3.5 h-3.5" />
            <span>
              Última verificación en servidor:{' '}
              {new Date(servicio.ultimaVerificacion || Date.now()).toLocaleString('es-VE')}
            </span>
          </div>
        </div>

        {/* Pie del Modal con Acciones */}
        <div className="p-4 bg-[#F1F3F6] dark:bg-[#0D1726]/60 border-t border-[#E2E7EE] dark:border-[#233854] flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {servicio.enlaceRegistro ? (
            <a
              href={servicio.enlaceRegistro}
              target="_blank"
              rel="noopener noreferrer"
              className={`${AMANO_BTN_PRIMARY} w-full sm:w-auto`}
            >
              <span>Solicitar Credencial / Ver Planes</span>
              <IconEnlaceExterno className="w-3.5 h-3.5" />
            </a>
          ) : servicio.enlaceOficial ? (
            <a
              href={servicio.enlaceOficial}
              target="_blank"
              rel="noopener noreferrer"
              className={`${AMANO_BTN_SECONDARY} w-full sm:w-auto`}
            >
              <span>Sitio Oficial del Proveedor</span>
              <IconEnlaceExterno className="w-3.5 h-3.5" />
            </a>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className={`${AMANO_BTN_SECONDARY} w-full sm:w-auto`}
          >
            Entendido / Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
