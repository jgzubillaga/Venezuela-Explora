import React from 'react';
import { UsuarioActual, RolUsuario } from '../types';
import {
  ShieldCheck,
  Shield,
  User,
  Key,
  Lock,
  Unlock,
  CheckCircle2,
  Server,
  Layers,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
import { JgzLogo } from '../components/brand/JgzLogo';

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
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Encabezado */}
      <PageHeader
        titulo="Mi Cuenta y Seguridad"
        descripcion="Administración de permisos, perfil de acceso y configuración de servicios."
      />

      {/* Tarjeta de Perfil de Usuario */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#00277A] text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
              {usuario.nombre[0]}
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-900">{usuario.nombre}</h2>
              <p className="text-xs text-slate-500">
                <span>{usuario.correo}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="capitalize font-semibold text-[#00277A]">
                  {usuario.rol.replace('_', ' ')}
                </span>
              </p>
            </div>
          </div>

          {/* Selector de Rol para Evaluación */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {(['visitante', 'usuario_autorizado', 'administrador'] as RolUsuario[]).map((rol) => {
              const isSelected = usuario.rol === rol;
              return (
                <button
                  key={rol}
                  onClick={() => onCambiarRol(rol)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                    isSelected
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
          <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">
            Matriz de Permisos del Rol Actual
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-700">Consulta de Cédulas (Personas Naturales)</span>
              {usuario.permisos.consultar_cedulas || modoPruebas ? (
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Habilitado
                </span>
              ) : (
                <span className="font-bold text-rose-600 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Restringido
                </span>
              )}
            </div>


            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-700">Exportación de Informes PDF</span>
              {usuario.permisos.exportar_pdf ? (
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Habilitado
                </span>
              ) : (
                <span className="font-bold text-rose-600 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Restringido
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-700">Administración Global del Sistema</span>
              {usuario.permisos.administrar_sistema ? (
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Superusuario
                </span>
              ) : (
                <span className="font-bold text-slate-400">No aplica</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Control de Modo de Pruebas (MODO_PRUEBAS_SIN_LOGIN) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">
                Modo de Pruebas sin Autenticación
              </h3>
              <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                MODO_PRUEBAS_SIN_LOGIN
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
              Permite evaluar la interfaz y las funciones de consulta sin requerir inicio de sesión obligatorio, protegiendo las credenciales privadas y evitando exponer datos personales no autorizados.
            </p>
          </div>

          <button
            onClick={onToggleModoPruebas}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
              modoPruebas
                ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                : 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200'
            }`}
          >
            {modoPruebas ? <Unlock className="w-4 h-4 text-amber-700" /> : <Lock className="w-4 h-4" />}
            <span>{modoPruebas ? 'Modo Pruebas: ACTIVO' : 'Modo Pruebas: INACTIVO'}</span>
          </button>
        </div>
      </div>

      {/* Estado de Secretos del Servidor */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 uppercase tracking-wider">
          <Server className="w-4 h-4 text-[#0050B8]" />
          <span>Arquitectura y Secretos Protegidos en Servidor</span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          En cumplimiento con la política de seguridad, ningún token, API Key ni secreto se expone en el código cliente. Las peticiones a proveedores externos se realizan exclusivamente a través de los adaptadores desacoplados en el backend.
        </p>

        <div className="space-y-2 text-xs font-mono">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span>CEDULAVE_API_URL / CEDULAVE_TOKEN</span>
            <span className="text-emerald-700 font-semibold font-sans">Aislado en Backend (Cédulas)</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span>COTIZAVE_API_KEY</span>
            <span className="text-amber-800 font-semibold font-sans">Opcional · Pendiente de conexión</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span>DATOSVE_API_KEY</span>
            <span className="text-amber-800 font-semibold font-sans">Opcional · Pendiente de conexión</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span>EL_RENGLON_API_URL / EL_RENGLON_API_KEY</span>
            <span className="text-amber-800 font-semibold font-sans">Opcional · Pendiente de conexión</span>
          </div>
        </div>
      </div>

      {/* Tarjeta del creador de A MANO */}
      <section
        aria-label="Sobre el creador de A MANO"
        className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-6 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
            <JgzLogo className="w-12 h-12" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Juan Gerardo Zubillaga
            </h3>
            <p className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
              Creador y desarrollador de A MANO
            </p>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
              A MANO reúne en una aplicación rápida, clara y funcional incluso sin conexión las herramientas de cálculo, finanzas, nutrición, territorio y utilidad diaria pensadas para tener todo lo esencial en un solo lugar.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
