import React, { useState } from 'react';
import {
  ShieldCheck,
  Server,
  Key,
  AlertCircle,
  CheckCircle2,
  Lock,
  ExternalLink,
  Info,
} from 'lucide-react';
import {
  EstadoConexionServicio,
  InfoEstadoServicioModal,
  ServicioEstadoModal,
  getBadgeConfig,
} from './ServicioEstadoModal';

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

  // Mapear compatibilidad de estados legados a los 8 estados oficiales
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
        className="group bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:border-[#0050B8]/40 hover:shadow-md transition cursor-pointer space-y-5"
      >
        {/* Cabecera del Servicio */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${badgeConfig.bg}`}
              >
                <span className={`w-2 h-2 rounded-full ${badgeConfig.dot}`}></span>
                <IconoBadge className="w-3.5 h-3.5" />
                <span>{badgeConfig.texto}</span>
              </span>
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                {badgeConfig.subtexto}
              </span>
            </div>

            <h3 className="font-marmelad text-xl sm:text-2xl font-bold text-[#00277A] mt-2 group-hover:text-[#0050B8] transition">
              {nombreServicio}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Proveedor Oficial: <strong className="text-slate-700">{proveedorOficial}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setModalAbierto(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0050B8] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl border border-blue-200 transition"
            >
              <Info className="w-3.5 h-3.5" />
              <span>Ver ficha y planes</span>
            </button>
          </div>
        </div>

        {/* Descripción Funcional */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 leading-relaxed">
          <p>{descripcion}</p>
        </div>

        {/* Especificaciones Técnicas Preparadas */}
        {especificaciones.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Capacidades y Parámetros del Adaptador
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {especificaciones.map((spec, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between"
                >
                  <span className="text-slate-500">{spec.etiqueta}:</span>
                  <span className="font-semibold text-slate-900 font-mono text-[11px]">
                    {spec.valor}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Garantía de Seguridad e Integridad */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-[#0050B8] shrink-0" />
            <span>
              Variable en servidor:{' '}
              <code className="font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                {variableRequerida}
              </code>
            </span>
          </div>
          <span className="text-[11px] text-[#0050B8] font-medium group-hover:underline">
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
