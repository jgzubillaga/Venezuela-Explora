import React from 'react';
import { UsuarioActual, RolUsuario } from '../types';
import {
  AMANO_CARD_CLASS,
  AMANO_SUBCARD_CLASS,
  PageHeader,
} from '../components/ui/DesignSystem';
import { JgzLogo } from '../components/brand/JgzLogo';
import {
  IconAjustes,
  IconCandado,
  IconCheckCirculo,
  IconLlave,
  IconOnline,
  IconPerfil,
} from '../components/brand/AManoIcons';

interface AccountViewProps {
  usuario: UsuarioActual;
  onCambiarRol: (nuevoRol: RolUsuario) => void;
  modoPruebas: boolean;
  onToggleModoPruebas: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  usuario,
  onCambiarRol,
  modoPruebas,
  onToggleModoPruebas,
}) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        titulo="Mi Cuenta y Seguridad"
        descripcion="Administración de permisos, perfil de acceso libre y configuración de servicios."
      />

      {/* Tarjeta de Perfil de Usuario */}
      <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736]">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#263B2B] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] flex items-center justify-center font-black text-xl shadow-xs shrink-0">
              {usuario.nombre[0]}
            </div>
            <div>
              <h2 className="font-black text-lg text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-2">
                <span>{usuario.nombre}</span>
                <IconPerfil className="w-4 h-4 text-[#718653] dark:text-[#B7C77A]" />
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                <span>{usuario.correo}</span>
                <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                <span className="capitalize font-bold text-[#173F46] dark:text-[#B7C77A]">
                  {usuario.rol.replace('_', ' ')}
                </span>
              </p>
            </div>
          </div>

          {/* Selector de Rol para Evaluación */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl">
            {(['visitante', 'usuario_autorizado', 'administrador'] as RolUsuario[]).map((rol) => {
              const isSelected = usuario.rol === rol;
              return (
                <button
                  key={rol}
                  type="button"
                  onClick={() => onCambiarRol(rol)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                    isSelected
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                      : 'text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]'
                  }`}
                >
                  {rol.replace('_', ' ')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Permisos Efectivos del Rol */}
        <div>
          <h3 className="text-xs font-black text-[#5C6E5F] dark:text-[#A3B09A] uppercase tracking-wider mb-3">
            Matriz de Permisos del Rol Actual
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between p-3`}>
              <span className="text-[#263B2B] dark:text-[#F5F1E5] font-medium">
                Consulta de Cédulas (Personas Naturales)
              </span>
              {usuario.permisos.consultar_cedulas || modoPruebas ? (
                <span className="font-bold text-[#556B3A] dark:text-[#B7C77A] flex items-center gap-1 shrink-0">
                  <IconCheckCirculo className="w-3.5 h-3.5" /> Habilitado
                </span>
              ) : (
                <span className="font-bold text-[#9E3B33] dark:text-[#EB8B83] flex items-center gap-1 shrink-0">
                  <IconCandado className="w-3.5 h-3.5" /> Restringido
                </span>
              )}
            </div>

            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between p-3`}>
              <span className="text-[#263B2B] dark:text-[#F5F1E5] font-medium">
                Exportación de Informes PDF
              </span>
              {usuario.permisos.exportar_pdf ? (
                <span className="font-bold text-[#556B3A] dark:text-[#B7C77A] flex items-center gap-1 shrink-0">
                  <IconCheckCirculo className="w-3.5 h-3.5" /> Habilitado
                </span>
              ) : (
                <span className="font-bold text-[#9E3B33] dark:text-[#EB8B83] flex items-center gap-1 shrink-0">
                  <IconCandado className="w-3.5 h-3.5" /> Restringido
                </span>
              )}
            </div>

            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between p-3`}>
              <span className="text-[#263B2B] dark:text-[#F5F1E5] font-medium">
                Administración Global del Sistema
              </span>
              {usuario.permisos.administrar_sistema ? (
                <span className="font-bold text-[#556B3A] dark:text-[#B7C77A] flex items-center gap-1 shrink-0">
                  <IconCheckCirculo className="w-3.5 h-3.5" /> Superusuario
                </span>
              ) : (
                <span className="font-bold text-[#5C6E5F] dark:text-[#A3B09A] shrink-0">
                  No aplica
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Control de Modo de Pruebas (MODO_PRUEBAS_SIN_LOGIN) */}
      <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <IconAjustes className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
              <h3 className="font-black text-sm text-[#263B2B] dark:text-[#F5F1E5]">
                Modo de Pruebas sin Autenticación
              </h3>
              <span className="text-[11px] font-mono bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] px-2 py-0.5 rounded-lg text-[#3E5343] dark:text-[#D7D2C2]">
                MODO_PRUEBAS_SIN_LOGIN
              </span>
            </div>
            <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed max-w-xl">
              Permite evaluar la interfaz y las funciones de consulta sin requerir inicio de sesión obligatorio, protegiendo las credenciales privadas y evitando exponer datos personales no autorizados.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleModoPruebas}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition shrink-0 ${
              modoPruebas
                ? 'bg-[#9A6324]/15 dark:bg-[#9A6324]/28 text-[#7C4D16] dark:text-[#E5B875] border-[#9A6324]/35 hover:opacity-90'
                : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#263B2B] dark:text-[#F5F1E5] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653]'
            }`}
          >
            {modoPruebas ? <IconLlave className="w-4 h-4" /> : <IconCandado className="w-4 h-4" />}
            <span>{modoPruebas ? 'Modo Pruebas: ACTIVO' : 'Modo Pruebas: INACTIVO'}</span>
          </button>
        </div>
      </section>

      {/* Estado de Secretos del Servidor */}
      <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
        <div className="flex items-center gap-2 text-xs font-black text-[#173F46] dark:text-[#B7C77A] uppercase tracking-wider">
          <IconOnline className="w-4 h-4" />
          <span>Arquitectura y Secretos Protegidos en Servidor</span>
        </div>

        <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
          En cumplimiento con la política de seguridad, ningún token, API Key ni secreto se expone en el código cliente. Las peticiones a proveedores externos se realizan exclusivamente a través de los adaptadores desacoplados en el backend.
        </p>

        <div className="space-y-2 text-xs font-mono">
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#263B2B] dark:text-[#F5F1E5]">CEDULAVE_API_URL / CEDULAVE_TOKEN</span>
            <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold font-sans">
              Aislado en Backend (Cédulas)
            </span>
          </div>
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#263B2B] dark:text-[#F5F1E5]">COTIZAVE_API_KEY</span>
            <span className="text-[#87551B] dark:text-[#E5B875] font-bold font-sans">
              Opcional · Pendiente de conexión
            </span>
          </div>
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#263B2B] dark:text-[#F5F1E5]">DATOSVE_API_KEY</span>
            <span className="text-[#87551B] dark:text-[#E5B875] font-bold font-sans">
              Opcional · Pendiente de conexión
            </span>
          </div>
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#263B2B] dark:text-[#F5F1E5]">EL_RENGLON_API_URL / EL_RENGLON_API_KEY</span>
            <span className="text-[#87551B] dark:text-[#E5B875] font-bold font-sans">
              Opcional · Pendiente de conexión
            </span>
          </div>
        </div>
      </section>

      {/* Tarjeta del creador de A MANO */}
      <section
        aria-label="Sobre el creador de A MANO"
        className={`${AMANO_CARD_CLASS} p-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center shrink-0">
            <JgzLogo className="w-12 h-12" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5] tracking-tight">
              Juan Gerardo Zubillaga
            </h3>
            <p className="text-xs font-bold text-[#173F46] dark:text-[#B7C77A]">
              Creador y desarrollador de A MANO
            </p>
            <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed max-w-2xl">
              A MANO reúne en una aplicación rápida, clara y funcional incluso sin conexión las herramientas de cálculo, finanzas, nutrición, territorio y utilidad diaria pensadas para tener todo lo esencial en un solo lugar.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
