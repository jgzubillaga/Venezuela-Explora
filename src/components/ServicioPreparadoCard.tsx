import React, { useState } from 'react';
import {
  EstadoConexionServicio,
  InfoEstadoServicioModal,
  ServicioEstadoModal,
  getBadgeConfig,
} from './ServicioEstadoModal';
import { AMANO_CARD_CLASS, AMANO_SUBCARD_CLASS } from './ui/DesignSystem';
import { IconInfo, IconLlave } from './brand/AManoIcons';

interface ServicioPreparadoCardProps {
  nombreServicio: string;
  descripcion: string;
  proveedorOficial?: string;
  variableRequerida?: string;
  estado?: EstadoConexionServicio | string;
  especificaciones?: { etiqueta: string; valor: string }[];
  planesYPrecios?: string;
  enlaceOficial?: string;
  enlaceRegistro?: string;
  mensajeDetallado?: string;
}

export const ServicioPreparadoCard: React.FC<ServicioPreparadoCardProps> = ({
  nombreServicio,
  descripcion,
  proveedorOficial = 'El Renglón (Oficial)',
  variableRequerida = 'EL_RENGLON_API_KEY',
  estado = 'CREDENCIAL PENDIENTE',
  especificaciones = [],
  planesYPrecios,
  enlaceOficial,
  enlaceRegistro,
  mensajeDetallado,
}) => {
  const [modalAbierto, setModalAbierto] = useState(false);

  const normalizarEstado = (est: string): EstadoConexionServicio => {
    switch (est) {
      case 'disponible':
      case 'conectado':
      case 'CONECTADO':
        return 'CONECTADO';
      case 'requiere_api_key':
      case 'ERROR DE CONFIGURACIÓN':
        return 'ERROR DE CONFIGURACIÓN';
      case 'limite_alcanzado':
      case 'CUOTA AGOTADA':
        return 'CUOTA AGOTADA';
      case 'plan_no_disponible':
      case 'PLAN NO DISPONIBLE':
        return 'PLAN NO DISPONIBLE';
      case 'error_temporal':
      case 'SERVICIO NO DISPONIBLE':
        return 'SERVICIO NO DISPONIBLE';
      case 'desactivado':
      case 'DESACTIVADO':
        return 'DESACTIVADO';
      case 'pendiente_autorizacion':
      case 'PENDIENTE DE AUTORIZACIÓN':
        return 'PENDIENTE DE AUTORIZACIÓN';
      case 'sin_configurar':
      case 'pendiente_de_conexion':
      case 'CREDENCIAL PENDIENTE':
      default:
        return 'CREDENCIAL PENDIENTE';
    }
  };

  const estadoNormalizado = normalizarEstado(estado);
  const badgeConfig = getBadgeConfig(estadoNormalizado);
  const IconoBadge = badgeConfig.icono;

  const infoModal: InfoEstadoServicioModal = {
    id: nombreServicio.toLowerCase().replace(/\s+/g, '-'),
    nombre: nombreServicio,
    proveedor: proveedorOficial,
    estado: estadoNormalizado,
    mensaje:
      mensajeDetallado ||
      (estadoNormalizado === 'CONECTADO'
        ? `Servicio conectado exitosamente con el proveedor oficial ${proveedorOficial}.`
        : `La variable ${variableRequerida} no está configurada en el servidor. El servicio es opcional y se encuentra pendiente de conexión.`),
    descripcion,
    variableRequerida,
    planesYPrecios,
    enlaceOficial,
    enlaceRegistro,
    capacidades: especificaciones.map((e) => `${e.etiqueta}: ${e.valor}`),
    ultimaVerificacion: new Date().toISOString(),
  };

  return (
    <>
      <div
        onClick={() => setModalAbierto(true)}
        className={`group ${AMANO_CARD_CLASS} p-5 sm:p-6 hover:border-[#718653] dark:hover:border-[#B7C77A] hover:shadow-md transition cursor-pointer space-y-5`}
      >
        {/* Cabecera del Servicio */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${badgeConfig.bg}`}
              >
                <span className={`w-2 h-2 rounded-full ${badgeConfig.dot}`}></span>
                <IconoBadge className="w-3.5 h-3.5 amano-icon-mono" />
                <span>{badgeConfig.texto}</span>
              </span>
              <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] font-medium hidden sm:inline">
                {badgeConfig.subtexto}
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-[#263B2B] dark:text-[#F5F1E5] mt-2 group-hover:text-[#173F46] dark:group-hover:text-[#B7C77A] transition">
              {nombreServicio}
            </h3>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
              Proveedor Oficial:{' '}
              <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{proveedorOficial}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setModalAbierto(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173F46] dark:text-[#B7C77A] bg-[#F5F1E5] dark:bg-[#111B14] hover:border-[#718653] px-3 py-2 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] transition"
            >
              <IconInfo className="w-3.5 h-3.5" />
              <span>Ver ficha y planes</span>
            </button>
          </div>
        </div>

        {/* Descripción Funcional */}
        <div className={`${AMANO_SUBCARD_CLASS} p-3.5 text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed`}>
          <p>{descripcion}</p>
        </div>

        {/* Especificaciones Técnicas Preparadas */}
        {especificaciones.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-[11px] font-black text-[#5C6E5F] dark:text-[#A3B09A] uppercase tracking-wider">
              Capacidades y Parámetros del Adaptador
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {especificaciones.map((spec, i) => (
                <div
                  key={i}
                  className={`${AMANO_SUBCARD_CLASS} p-2.5 flex items-center justify-between gap-2`}
                >
                  <span className="text-[#5C6E5F] dark:text-[#A3B09A]">{spec.etiqueta}:</span>
                  <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5] font-mono text-[11px] truncate">
                    {spec.valor}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Garantía de Seguridad e Integridad */}
        <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
          <div className="flex items-center gap-2">
            <IconLlave className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A] shrink-0" />
            <span>
              Variable en servidor:{' '}
              <code className="font-mono text-[#263B2B] dark:text-[#F5F1E5] bg-[#F5F1E5] dark:bg-[#111B14] px-1.5 py-0.5 rounded text-[11px]">
                {variableRequerida}
              </code>
            </span>
          </div>
          <span className="text-[11px] text-[#173F46] dark:text-[#B7C77A] font-bold group-hover:underline">
            Tocar para ver diagnóstico y opciones de conexión →
          </span>
        </div>
      </div>

      {/* Modal Desplegable */}
      <ServicioEstadoModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        servicio={infoModal}
      />
    </>
  );
};
