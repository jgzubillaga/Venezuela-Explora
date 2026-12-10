/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Navegación Principal y Móvil Ergonómica de A MANO — Sistema Bosque, Marfil & Petróleo.
 * - Escritorio (>= 768px): Barra superior limpia de 3 zonas con logotipo oficial, enlaces
 *   principales, buscador (Ctrl/Cmd K), selector de tema y acceso a Módulos.
 * - Móvil (< 768px): Cabecera minimalista (+ volver contextual y Módulos fuera de Inicio),
 *   y barra inferior fija ergonómica de 4 accesos (Inicio, Escanear, Buscar, Favoritos).
 */

import React, { useEffect, useRef, useState } from 'react';
import { UsuarioActual } from '../types';
import {
  HERRAMIENTAS_AMANO,
  MODULOS_AMANO,
  ModuloAManoId,
  VistaActiva,
  obtenerHerramientasPorModulo,
  obtenerModuloMeta,
} from '../config/toolRegistry';
import {
  AManoLogo,
  IconBuscar,
  IconEscaner,
  IconExplorar,
  IconFavoritos,
  IconInicio,
  IconTemaClaro,
  IconTemaOscuro,
  IconVolver,
  MODULO_ESTILOS,
  ModuleRibbonIcon,
} from './brand/AManoIcons';
import { PWAInstallButton } from './PWAInstallButton';
import { BottomSheetModal } from './ui/DesignSystem';
import { UnifiedSearchBar } from './UnifiedSearchBar';
import { useTheme } from '../hooks/useTheme';
import { obtenerFavoritos, suscribirFavoritos } from '../services/favoritosService';
import { registrarUsoHerramientaPorId } from '../services/recientesService';

export type { VistaActiva };

interface NavbarProps {
  vistaActiva: VistaActiva;
  moduloActivoId?: ModuloAManoId | null;
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
  onSeleccionarEstado: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
  usuario: UsuarioActual;
  modoPruebas: boolean;
}

function obtenerModuloDeVista(
  vista: VistaActiva,
  moduloActivoId?: ModuloAManoId | null
): ModuloAManoId | null {
  if (vista === 'modulo' && moduloActivoId) return moduloActivoId;
  const encontrada = HERRAMIENTAS_AMANO.find((h) => h.vista === vista);
  return encontrada ? encontrada.moduloId : null;
}

function obtenerTituloContextual(
  vista: VistaActiva,
  moduloActivoId?: ModuloAManoId | null
): string {
  if (vista === 'inicio') return 'A MANO';
  if (vista === 'favoritos') return 'Favoritos';
  if (vista === 'modulo' && moduloActivoId) {
    return obtenerModuloMeta(moduloActivoId).nombreCorto;
  }
  const herramienta = HERRAMIENTAS_AMANO.find((h) => h.vista === vista);
  if (herramienta) return herramienta.tituloCorto;
  const etiquetasExtra: Partial<Record<VistaActiva, string>> = {
    territorio: 'Mapa VE',
    poblacion: 'Población',
    cedula: 'Cédula',
    indicadores: 'Indicadores',
    informes: 'Informes',
    cuenta: 'Ajustes',
  };
  return etiquetasExtra[vista] || 'A MANO';
}

export const Navbar: React.FC<NavbarProps> = ({
  vistaActiva,
  moduloActivoId,
  onCambiarVista,
  onSeleccionarEstado,
}) => {
  const [sheetModulosAbierto, setSheetModulosAbierto] = useState(false);
  const [buscadorModalAbierto, setBuscadorModalAbierto] = useState(false);
  const [totalFavoritos, setTotalFavoritos] = useState<number>(() => obtenerFavoritos().length);
  const { isDark, toggleTheme } = useTheme();

  const focusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = suscribirFavoritos(() => setTotalFavoritos(obtenerFavoritos().length));
    return () => {
      unsub();
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSheetModulosAbierto(false);
        setBuscadorModalAbierto((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navegarA = (vista: VistaActiva, query?: string) => {
    onCambiarVista(vista, query);
    setSheetModulosAbierto(false);
    setBuscadorModalAbierto(false);
  };

  const moduloActual = obtenerModuloDeVista(vistaActiva, moduloActivoId);
  const tituloMovil = obtenerTituloContextual(vistaActiva, moduloActivoId);
  const enInicio = vistaActiva === 'inicio';

  const tabInicioActiva = enInicio && !sheetModulosAbierto && !buscadorModalAbierto;
  const tabEscanearActiva =
    vistaActiva === 'comida' && !sheetModulosAbierto && !buscadorModalAbierto;
  const tabBuscarActiva = buscadorModalAbierto;
  const tabFavoritosActiva =
    vistaActiva === 'favoritos' && !sheetModulosAbierto && !buscadorModalAbierto;

  const enfocarBuscador = () => {
    setSheetModulosAbierto(false);
    if (enInicio) {
      const inputInicio = document.getElementById('amano-home-search-input') as HTMLInputElement | null;
      if (inputInicio) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (focusTimerRef.current !== null) {
          window.clearTimeout(focusTimerRef.current);
        }
        focusTimerRef.current = window.setTimeout(() => {
          inputInicio.focus();
          focusTimerRef.current = null;
        }, 180);
        return;
      }
    }
    setBuscadorModalAbierto(true);
  };

  return (
    <>
      {/* Barra superior compacta de 3 zonas */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#111B14]/95 backdrop-blur-md border-b border-[#E2DDD0] dark:border-[#2F4736]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 md:h-15 gap-3 lg:gap-8">
            {/* Zona 1: Logotipo oficial A MANO */}
            <div className="flex items-center gap-2 min-w-0">
              {!enInicio && (
                <button
                  type="button"
                  onClick={() => navegarA('inicio')}
                  className="md:hidden min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#263B2B] dark:text-[#F5F1E5] hover:bg-[#F5F1E5] dark:hover:bg-[#1A291E] transition shrink-0"
                  aria-label="Volver al inicio"
                >
                  <IconVolver className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => navegarA('inicio')}
                className="flex items-center gap-2.5 min-w-0 text-left group"
                aria-label="A MANO - Ir al inicio"
              >
                <AManoLogo className="w-8 h-8 md:w-9 md:h-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
                <span className="md:hidden text-base font-black tracking-tight text-[#263B2B] dark:text-[#F5F1E5] truncate">
                  {enInicio ? 'A MANO' : tituloMovil}
                </span>
                <span className="hidden md:inline text-xl font-black tracking-tight text-[#263B2B] dark:text-[#F5F1E5] whitespace-nowrap shrink-0">
                  A MANO
                </span>
              </button>
            </div>

            {/* Zona 2: Enlaces limpios en escritorio */}
            <nav className="hidden md:flex items-center gap-5" aria-label="Navegación principal">
              <button
                type="button"
                onClick={() => navegarA('inicio')}
                aria-current={vistaActiva === 'inicio' ? 'page' : undefined}
                className={`min-h-[38px] px-2 py-1 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  vistaActiva === 'inicio'
                    ? 'border-[#173F46] dark:border-[#B7C77A] text-[#173F46] dark:text-[#B7C77A]'
                    : 'border-transparent text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]'
                }`}
              >
                Inicio
              </button>

              <button
                type="button"
                onClick={() => navegarA('favoritos')}
                aria-current={vistaActiva === 'favoritos' ? 'page' : undefined}
                className={`min-h-[38px] px-2 py-1 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  vistaActiva === 'favoritos'
                    ? 'border-[#173F46] dark:border-[#B7C77A] text-[#173F46] dark:text-[#B7C77A]'
                    : 'border-transparent text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]'
                }`}
              >
                <span>Favoritos</span>
                {totalFavoritos > 0 && (
                  <span className="text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                    ({totalFavoritos})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setBuscadorModalAbierto(false);
                  setSheetModulosAbierto(true);
                }}
                className={`min-h-[38px] px-2 py-1 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  sheetModulosAbierto || vistaActiva === 'modulo'
                    ? 'border-[#173F46] dark:border-[#B7C77A] text-[#173F46] dark:text-[#B7C77A]'
                    : 'border-transparent text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]'
                }`}
              >
                Módulos
              </button>

              <button
                type="button"
                onClick={() => navegarA('cuenta')}
                aria-current={vistaActiva === 'cuenta' ? 'page' : undefined}
                className={`min-h-[38px] px-2 py-1 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  vistaActiva === 'cuenta'
                    ? 'border-[#173F46] dark:border-[#B7C77A] text-[#173F46] dark:text-[#B7C77A]'
                    : 'border-transparent text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]'
                }`}
              >
                Ajustes
              </button>
            </nav>

            {/* Zona 3: Buscador rápido, Módulos en móvil (fuera de Inicio), Tema y PWA */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSheetModulosAbierto(false);
                  setBuscadorModalAbierto(true);
                }}
                className="min-h-[44px] min-w-[44px] md:min-h-[38px] md:min-w-0 md:px-3 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#1A291E] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5] text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                aria-label="Abrir buscador rápido (Ctrl+K)"
                title="Buscar en A MANO (Ctrl+K)"
              >
                <IconBuscar className="w-4 h-4 text-[#263B2B] dark:text-[#F5F1E5]" />
                <span className="hidden md:inline text-[#3E5343] dark:text-[#D7D2C2]">Buscar</span>
                <kbd className="hidden lg:inline text-[10px] font-bold text-[#5C6E5F] dark:text-[#A3B09A] bg-white dark:bg-[#111B14] px-1.5 py-0.5 rounded-md border border-[#E2DDD0] dark:border-[#2F4736]">
                  Ctrl K
                </kbd>
              </button>

              {!enInicio && (
                <button
                  type="button"
                  onClick={() => {
                    setBuscadorModalAbierto(false);
                    setSheetModulosAbierto(true);
                  }}
                  className={`md:hidden min-h-[44px] min-w-[44px] rounded-xl text-xs font-bold transition flex items-center justify-center shrink-0 border ${
                    sheetModulosAbierto
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent border-transparent'
                      : 'bg-white dark:bg-[#1A291E] text-[#263B2B] dark:text-[#F5F1E5] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                  }`}
                  aria-label="Cambiar a otro módulo"
                  title="Módulos A MANO"
                >
                  <IconExplorar className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[44px] min-w-[44px] md:min-h-[38px] md:min-w-[38px] rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-white dark:bg-[#1A291E] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5] flex items-center justify-center transition shrink-0"
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                title={isDark ? 'Modo claro' : 'Modo oscuro'}
              >
                {isDark ? <IconTemaClaro className="w-4 h-4" /> : <IconTemaOscuro className="w-4 h-4" />}
              </button>

              <div className="hidden md:block">
                <PWAInstallButton variant="nav" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Barra Inferior Fija para Móvil (< 768px): Inicio, Escanear, Buscar, Favoritos */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111B14]/95 backdrop-blur-md border-t border-[#E2DDD0] dark:border-[#2F4736] shadow-[0_-4px_20px_rgba(38,59,43,0.08)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] px-2 pt-1.5 pb-safe grid grid-cols-4"
        aria-label="Navegación principal móvil"
      >
        {[
          {
            id: 'inicio',
            label: 'Inicio',
            icono: IconInicio,
            activo: tabInicioActiva,
            destacado: false,
            onClick: () => navegarA('inicio'),
            ariaCurrent: tabInicioActiva ? ('page' as const) : undefined,
          },
          {
            id: 'escanear',
            label: 'Escanear',
            icono: IconEscaner,
            activo: tabEscanearActiva,
            destacado: true,
            onClick: () => {
              registrarUsoHerramientaPorId('com-nutricion');
              navegarA('comida', 'tab=nutricion&escaner=1');
            },
            ariaCurrent: tabEscanearActiva ? ('page' as const) : undefined,
          },
          {
            id: 'buscar',
            label: 'Buscar',
            icono: IconBuscar,
            activo: tabBuscarActiva,
            destacado: false,
            onClick: enfocarBuscador,
          },
          {
            id: 'favoritos',
            label: 'Favoritos',
            icono: IconFavoritos,
            activo: tabFavoritosActiva,
            destacado: false,
            onClick: () => navegarA('favoritos'),
            ariaCurrent: tabFavoritosActiva ? ('page' as const) : undefined,
            contador: totalFavoritos,
          },
        ].map((item) => {
          const Icono = item.icono;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.ariaCurrent}
              className="relative min-h-[56px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-150 select-none"
            >
              {/* Indicador superior de estado activo */}
              <span
                aria-hidden="true"
                className={`absolute top-0 left-1/2 -translate-x-1/2 h-[3px] rounded-full transition-all duration-200 ${
                  item.activo
                    ? 'w-8 bg-[#173F46] dark:bg-[#B7C77A] opacity-100'
                    : 'w-0 opacity-0'
                }`}
              />

              {/* Contenedor del icono */}
              <span
                className={`relative w-12 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                  item.destacado
                    ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent shadow-xs'
                    : item.activo
                    ? 'bg-[#F5F1E5] dark:bg-[#B7C77A]/18 text-[#263B2B] dark:text-[#F5F1E5]'
                    : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                }`}
              >
                <Icono className="w-[21px] h-[21px]" />
                {typeof item.contador === 'number' && item.contador > 0 && (
                  <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] text-[9px] font-black leading-none flex items-center justify-center tabular-nums">
                    {item.contador > 9 ? '9+' : item.contador}
                  </span>
                )}
              </span>

              <span
                className={`text-[11px] leading-tight whitespace-nowrap transition-colors duration-200 ${
                  item.destacado || item.activo
                    ? 'font-black text-[#173F46] dark:text-[#B7C77A]'
                    : 'font-bold text-[#5C6E5F] dark:text-[#A3B09A]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modal de Buscador Rápido Global */}
      <BottomSheetModal
        abierto={buscadorModalAbierto}
        onCerrar={() => setBuscadorModalAbierto(false)}
        titulo="Buscar en A MANO"
        subtitulo="Herramientas, módulos, acciones, recetas, finanzas, GPS o lugares"
        maxWidthClass="sm:max-w-2xl"
      >
        <UnifiedSearchBar
          onCambiarVista={onCambiarVista}
          onSeleccionarEstado={onSeleccionarEstado}
          onNavegar={() => setBuscadorModalAbierto(false)}
          autoFocus
          tamano="modal"
        />
      </BottomSheetModal>

      {/* Hoja Deslizable de Todos los Módulos */}
      <BottomSheetModal
        abierto={sheetModulosAbierto}
        onCerrar={() => setSheetModulosAbierto(false)}
        titulo="Módulos A MANO"
        subtitulo="Elige un módulo para abrir sus herramientas"
        maxWidthClass="sm:max-w-2xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {MODULOS_AMANO.map((mod) => {
              const cantidad = obtenerHerramientasPorModulo(mod.id).length;
              const activo = moduloActual === mod.id && vistaActiva !== 'inicio';
              const estilo = MODULO_ESTILOS[mod.id];
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => navegarA(mod.vistaPrincipal, mod.queryPrincipal)}
                  className={`min-h-[104px] p-3.5 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center text-center gap-2 hover:-translate-y-0.5 hover:shadow-sm ${
                    activo
                      ? 'bg-[#F5F1E5] dark:bg-[#B7C77A]/16 border-[#173F46] dark:border-[#B7C77A]'
                      : 'bg-white dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${estilo.badgeClass}`}
                  >
                    <ModuleRibbonIcon moduloId={mod.id} className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5">
                    <span className="block text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] leading-tight">
                      {mod.nombreCorto}
                    </span>
                    <span className="block text-[10px] font-bold text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                      {mod.id === 'calculadora' ? `${cantidad} calc.` : `${cantidad} herr.`}
                    </span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => navegarA('favoritos')}
              className={`min-h-[104px] p-3.5 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center text-center gap-2 hover:-translate-y-0.5 hover:shadow-sm ${
                vistaActiva === 'favoritos'
                  ? 'bg-[#F5F1E5] dark:bg-[#B7C77A]/16 border-[#173F46] dark:border-[#B7C77A]'
                  : 'bg-white dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${MODULO_ESTILOS.favoritos.badgeClass}`}
              >
                <IconFavoritos
                  className="w-5 h-5"
                  filled={vistaActiva === 'favoritos' || totalFavoritos > 0}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] leading-tight">
                  Favoritos
                </span>
                <span className="block text-[10px] font-bold text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                  {totalFavoritos > 0 ? `${totalFavoritos} guardados` : 'Guardados'}
                </span>
              </div>
            </button>
          </div>

          <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] md:hidden">
            <PWAInstallButton variant="card" />
          </div>
        </div>
      </BottomSheetModal>
    </>
  );
};
