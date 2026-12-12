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
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
      <PageHeader
        titulo="Mi Cuenta y Seguridad"
        descripcion="Administración de permisos, perfil de acceso libre y configuración de servicios."
      />

      {/* Tarjeta de Perfil de Usuario */}
      <section className={`${AMANO_CARD_CLASS} p-4 sm:p-6 space-y-4 sm:space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#1456A0] dark:bg-[#3979C9] text-white flex items-center justify-center font-black text-xl shadow-xs shrink-0">
              {usuario.nombre[0]}
            </div>
            <div>
              <h2 className="font-black text-lg text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                <span>{usuario.nombre}</span>
                <IconPerfil className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              </h2>
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                <span>{usuario.correo}</span>
                <span className="mx-1.5 text-[#CBD5E1] dark:text-[#233854]">·</span>
                <span className="capitalize font-bold text-[#1456A0] dark:text-[#63A4FF]">
                  {usuario.rol.replace('_', ' ')}
                </span>
              </p>
            </div>
          </div>

          {/* Selector de Rol para Evaluación */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] rounded-xl">
            {(['visitante', 'usuario_autorizado', 'administrador'] as RolUsuario[]).map((rol) => {
              const isSelected = usuario.rol === rol;
              return (
                <button
                  key={rol}
                  type="button"
                  onClick={() => onCambiarRol(rol)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                    isSelected
                      ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                      : 'text-[#334E68] dark:text-[#CBD5E1] hover:text-[#102A43] dark:hover:text-[#F5F7FA]'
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
          <h3 className="text-xs font-black text-[#627D98] dark:text-[#8EA4BE] uppercase tracking-wider mb-3">
            Matriz de Permisos del Rol Actual
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between p-3`}>
              <span className="text-[#102A43] dark:text-[#F5F7FA] font-medium">
                Consulta de Cédulas (Personas Naturales)
              </span>
              {usuario.permisos.consultar_cedulas || modoPruebas ? (
                <span className="font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center gap-1 shrink-0">
                  <IconCheckCirculo className="w-3.5 h-3.5" /> Habilitado
                </span>
              ) : (
                <span className="font-bold text-[#B91C2E] dark:text-[#E34A59] flex items-center gap-1 shrink-0">
                  <IconCandado className="w-3.5 h-3.5" /> Restringido
                </span>
              )}
            </div>

            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between p-3`}>
              <span className="text-[#102A43] dark:text-[#F5F7FA] font-medium">
                Exportación de Informes PDF
              </span>
              {usuario.permisos.exportar_pdf ? (
                <span className="font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center gap-1 shrink-0">
                  <IconCheckCirculo className="w-3.5 h-3.5" /> Habilitado
                </span>
              ) : (
                <span className="font-bold text-[#B91C2E] dark:text-[#E34A59] flex items-center gap-1 shrink-0">
                  <IconCandado className="w-3.5 h-3.5" /> Restringido
                </span>
              )}
            </div>

            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between p-3`}>
              <span className="text-[#102A43] dark:text-[#F5F7FA] font-medium">
                Administración Global del Sistema
              </span>
              {usuario.permisos.administrar_sistema ? (
                <span className="font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center gap-1 shrink-0">
                  <IconCheckCirculo className="w-3.5 h-3.5" /> Superusuario
                </span>
              ) : (
                <span className="font-bold text-[#627D98] dark:text-[#8EA4BE] shrink-0">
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
              <IconAjustes className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              <h3 className="font-black text-sm text-[#102A43] dark:text-[#F5F7FA]">
                Modo de Pruebas sin Autenticación
              </h3>
              <span className="text-[11px] font-mono bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] px-2 py-0.5 rounded-lg text-[#334E68] dark:text-[#CBD5E1]">
                MODO_PRUEBAS_SIN_LOGIN
              </span>
            </div>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed max-w-xl">
              Permite evaluar la interfaz y las funciones de consulta sin requerir inicio de sesión obligatorio, protegiendo las credenciales privadas y evitando exponer datos personales no autorizados.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleModoPruebas}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition shrink-0 ${
              modoPruebas
                ? 'bg-[#F5C928]/16 dark:bg-[#F5C928]/15 text-[#102A43] dark:text-[#F5C928] border-[#F5C928]/45 hover:opacity-90'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0]'
            }`}
          >
            {modoPruebas ? <IconLlave className="w-4 h-4" /> : <IconCandado className="w-4 h-4" />}
            <span>{modoPruebas ? 'Modo Pruebas: ACTIVO' : 'Modo Pruebas: INACTIVO'}</span>
          </button>
        </div>
      </section>

      {/* Estado de Secretos del Servidor */}
      <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
        <div className="flex items-center gap-2 text-xs font-black text-[#1456A0] dark:text-[#63A4FF] uppercase tracking-wider">
          <IconOnline className="w-4 h-4" />
          <span>Arquitectura y Secretos Protegidos en Servidor</span>
        </div>

        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
          En cumplimiento con la política de seguridad, ningún token, API Key ni secreto se expone en el código cliente. Las peticiones a proveedores externos se realizan exclusivamente a través de los adaptadores desacoplados en el backend.
        </p>

        <div className="space-y-2 text-xs font-mono">
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#102A43] dark:text-[#F5F7FA]">CEDULAVE_API_URL / CEDULAVE_TOKEN</span>
            <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold font-sans">
              Aislado en Backend (Cédulas)
            </span>
          </div>
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#102A43] dark:text-[#F5F7FA]">COTIZAVE_API_KEY</span>
            <span className="text-[#102A43] dark:text-[#F5C928] font-bold font-sans">
              Opcional · Pendiente de conexión
            </span>
          </div>
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#102A43] dark:text-[#F5F7FA]">DATOSVE_API_KEY</span>
            <span className="text-[#102A43] dark:text-[#F5C928] font-bold font-sans">
              Opcional · Pendiente de conexión
            </span>
          </div>
          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <span className="text-[#102A43] dark:text-[#F5F7FA]">EL_RENGLON_API_URL / EL_RENGLON_API_KEY</span>
            <span className="text-[#102A43] dark:text-[#F5C928] font-bold font-sans">
              Opcional · Pendiente de conexión
            </span>
          </div>
        </div>
      </section>

      {/* Tarjeta del creador de A MANO */}
      <section
        aria-label="Sobre el creador de A MANO"
        className={`${AMANO_CARD_CLASS} p-4 sm:p-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-center shrink-0 text-[#102A43] dark:text-[#F5F7FA]">
            <JgzLogo className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] tracking-tight">
              Juan Gerardo Zubillaga
            </h3>
            <p className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF]">
              Creador y desarrollador de A MANO
            </p>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
              A MANO reúne en una aplicación rápida, clara y funcional incluso sin conexión las herramientas de cálculo, finanzas, nutrición, territorio y utilidad diaria pensadas para tener todo lo esencial en un solo lugar.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
