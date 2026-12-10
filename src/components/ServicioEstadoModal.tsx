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
        bg: 'bg-[#718653]/16 dark:bg-[#718653]/28 text-[#46592E] dark:text-[#B7C77A] border-[#718653]/35',
        dot: 'bg-[#718653] dark:bg-[#B7C77A]',
        icono: IconCheckCirculo,
        texto: 'CONECTADO',
        subtexto: 'Servicio en vivo y autenticado',
      };
    case 'CREDENCIAL PENDIENTE':
      return {
        bg: 'bg-[#9A6324]/14 dark:bg-[#9A6324]/28 text-[#7C4D16] dark:text-[#E5B875] border-[#9A6324]/30',
        dot: 'bg-[#9A6324] dark:bg-[#E5B875]',
        icono: IconLlave,
        texto: 'CREDENCIAL PENDIENTE',
        subtexto: 'Variable de entorno opcional no configurada',
      };
    case 'PENDIENTE DE AUTORIZACIÓN':
      return {
        bg: 'bg-[#173F46]/12 dark:bg-[#173F46]/40 text-[#173F46] dark:text-[#9FD0D6] border-[#173F46]/25',
        dot: 'bg-[#173F46] dark:bg-[#9FD0D6]',
        icono: IconEscudo,
        texto: 'PENDIENTE DE AUTORIZACIÓN',
        subtexto: 'Esperando validación o aprobación del proveedor',
      };
    case 'PLAN NO DISPONIBLE':
      return {
        bg: 'bg-[#244E66]/14 dark:bg-[#244E66]/38 text-[#1C4257] dark:text-[#8DC0DE] border-[#244E66]/25',
        dot: 'bg-[#244E66] dark:bg-[#8DC0DE]',
        icono: IconCandado,
        texto: 'PLAN NO DISPONIBLE',
        subtexto: 'La API requiere plan comercial de pago',
      };
    case 'SERVICIO NO DISPONIBLE':
      return {
        bg: 'bg-[#9A6324]/14 dark:bg-[#9A6324]/28 text-[#7C4D16] dark:text-[#E5B875] border-[#9A6324]/30',
        dot: 'bg-[#9A6324] dark:bg-[#E5B875]',
        icono: IconAlerta,
        texto: 'SERVICIO NO DISPONIBLE',
        subtexto: 'Servidor externo o red inaccesible',
      };
    case 'CUOTA AGOTADA':
      return {
        bg: 'bg-[#9E3B33]/14 dark:bg-[#9E3B33]/28 text-[#8A2F28] dark:text-[#EB8B83] border-[#9E3B33]/30',
        dot: 'bg-[#9E3B33] dark:bg-[#EB8B83]',
        icono: IconAlerta,
        texto: 'CUOTA AGOTADA',
        subtexto: 'Límite mensual o diario de peticiones alcanzado',
      };
    case 'DESACTIVADO':
      return {
        bg: 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736]',
        dot: 'bg-[#5C6E5F] dark:bg-[#A3B09A]',
        icono: IconCandado,
        texto: 'DESACTIVADO',
        subtexto: 'Módulo desactivado por especificación',
      };
    case 'ERROR DE CONFIGURACIÓN':
    default:
      return {
        bg: 'bg-[#9E3B33]/14 dark:bg-[#9E3B33]/28 text-[#8A2F28] dark:text-[#EB8B83] border-[#9E3B33]/30',
        dot: 'bg-[#9E3B33] dark:bg-[#EB8B83]',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#111B14]/65 backdrop-blur-xs amano-backdrop-enter"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={servicio.nombre}
    >
      <div
        className="bg-white dark:bg-[#1A291E] w-full max-w-xl rounded-2xl shadow-2xl border border-[#E2DDD0] dark:border-[#2F4736] overflow-hidden flex flex-col max-h-[90vh] vx-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="p-4 sm:p-5 border-b border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14]/60 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${badge.bg}`}
              >
                <span className={`w-2 h-2 rounded-full ${badge.dot}`}></span>
                <IconoBadge className="w-3 h-3 amano-icon-mono" />
                <span>{badge.texto}</span>
              </span>
              <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] font-medium">
                {badge.subtexto}
              </span>
            </div>
            <h3 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5] leading-tight">
              {servicio.nombre}
            </h3>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Proveedor Oficial:{' '}
              <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{servicio.proveedor}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="min-h-[38px] min-w-[38px] rounded-xl text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#263B2B] dark:hover:text-[#F5F1E5] hover:bg-white dark:hover:bg-[#213326] flex items-center justify-center transition"
          >
            <IconCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Desplazable */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs text-[#3E5343] dark:text-[#D7D2C2]">
          {/* Mensaje de Estado Actual */}
          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1.5`}>
            <div className="flex items-center gap-1.5 text-[#263B2B] dark:text-[#F5F1E5] font-black text-xs uppercase tracking-wide">
              <IconInfo className="w-3.5 h-3.5 text-[#173F46] dark:text-[#B7C77A]" />
              <span>Diagnóstico de Estado en Servidor</span>
            </div>
            <p className="text-xs leading-relaxed font-medium">{servicio.mensaje}</p>
          </div>

          {/* Descripción del Servicio */}
          <div className="space-y-1">
            <h4 className="font-black text-[#263B2B] dark:text-[#F5F1E5] uppercase tracking-wide text-[11px]">
              Descripción y Alcance
            </h4>
            <p className="leading-relaxed">{servicio.descripcion}</p>
          </div>

          {/* Planes y Precios Auditados */}
          {servicio.planesYPrecios && (
            <div className="p-3.5 rounded-xl bg-[#173F46]/10 dark:bg-[#173F46]/35 border border-[#173F46]/25 space-y-1">
              <div className="flex items-center gap-1.5 text-[#173F46] dark:text-[#9FD0D6] font-black text-xs">
                <IconExplorar className="w-3.5 h-3.5" />
                <span>Auditoría de Planes y Costos de la API</span>
              </div>
              <p className="text-xs leading-relaxed">{servicio.planesYPrecios}</p>
            </div>
          )}

          {/* Capacidades Técnicas */}
          {servicio.capacidades && servicio.capacidades.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="font-black text-[#263B2B] dark:text-[#F5F1E5] uppercase tracking-wide text-[11px]">
                Capacidades Integradas en A MANO
              </h4>
              <ul className="grid grid-cols-1 gap-1.5">
                {servicio.capacidades.map((cap, i) => (
                  <li
                    key={i}
                    className={`${AMANO_SUBCARD_CLASS} flex items-start gap-2 p-2.5 text-[11px]`}
                  >
                    <IconCheckCirculo className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A] shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Detalles Técnicos y Variable de Entorno */}
          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-2`}>
            <h4 className="font-black text-[#263B2B] dark:text-[#F5F1E5] uppercase tracking-wide text-[11px] flex items-center gap-1.5">
              <IconLlave className="w-3.5 h-3.5 text-[#173F46] dark:text-[#B7C77A]" />
              <span>Configuración Segura en Backend</span>
            </h4>
            {servicio.variableRequerida && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Variable en servidor:</span>
                <code className="font-mono bg-white dark:bg-[#1A291E] px-2 py-0.5 rounded border border-[#E2DDD0] dark:border-[#2F4736] text-[#173F46] dark:text-[#B7C77A] font-bold">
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
                  <span className="text-[#5C6E5F] dark:text-[#A3B09A]">{k}:</span>
                  <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5] font-mono text-[11px] text-right">
                    {v}
                  </span>
                </div>
              ))}
          </div>

          {/* Timestamp de Verificación */}
          <div className="flex items-center gap-1.5 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] pt-1">
            <IconReloj className="w-3.5 h-3.5" />
            <span>
              Última verificación en servidor:{' '}
              {new Date(servicio.ultimaVerificacion || Date.now()).toLocaleString('es-VE')}
            </span>
          </div>
        </div>

        {/* Pie del Modal con Acciones */}
        <div className="p-4 bg-[#F5F1E5] dark:bg-[#111B14]/60 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-col sm:flex-row items-center justify-between gap-2.5">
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
