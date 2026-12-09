/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Navegación Principal y Móvil Ergonómica de A MANO — Sistema "Grafito & Cobalto".
 * - Escritorio (>= 768px): Barra superior limpia con logotipo, enlaces principales,
 *   buscador (Ctrl K), selector de tema claro/oscuro y botón de Módulos.
 * - Móvil (< 768px): Cabecera minimalista solo con logotipo (+ volver contextual),
 *   botón de búsqueda rápida y selector de tema; barra inferior fija de 4 accesos
 *   (Inicio, Buscar, Favoritos, Módulos) diseñada para usar con una sola mano.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Home,
  LayoutGrid,
  Moon,
  ScanBarcode,
  Search,
  Star,
  Sun,
} from 'lucide-react';
import { UsuarioActual } from '../types';
import {
  HERRAMIENTAS_AMANO,
  MODULOS_AMANO,
  ModuloAManoId,
  VistaActiva,
  obtenerHerramientasPorModulo,
  obtenerModuloMeta,
} from '../config/toolRegistry';
import { AManoLogo, MODULO_ESTILOS, ModuleRibbonIcon } from './brand/AManoIcons';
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

  // Estados activos claros para la barra inferior móvil (4 destinos: Inicio, Escanear, Buscar, Favoritos)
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
      {/* Barra superior limpia — móvil (<768px): logo + búsqueda rápida + tema; escritorio: navegación ligera */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#334155]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 md:h-16 gap-3 lg:gap-6">
            {/* Zona 1: Logotipo A MANO (en móvil muestra volver cuando estás en una sub-vista) */}
            <div className="flex items-center gap-2 min-w-0">
              {!enInicio && (
                <button
                  type="button"
                  onClick={() => navegarA('inicio')}
                  className="md:hidden min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] active:scale-95 transition shrink-0"
                  aria-label="Volver al inicio"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => navegarA('inicio')}
                className="flex items-center gap-2.5 min-w-0 text-left group"
                aria-label="A MANO - Ir al inicio"
              >
                <AManoLogo className="w-8 h-8 md:w-9 md:h-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
                <span className="md:hidden text-base font-black tracking-tight text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {enInicio ? 'A MANO' : tituloMovil}
                </span>
                <span className="hidden md:inline text-xl font-black tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0">
                  A MANO
                </span>
              </button>
            </div>

            {/* Zona 2: Navegación ligera en escritorio (los módulos se agrupan en el botón Módulos y en Inicio) */}
            <nav className="hidden md:flex items-center gap-1.5" aria-label="Navegación principal">
              <button
                type="button"
                onClick={() => navegarA('inicio')}
                aria-current={vistaActiva === 'inicio' ? 'page' : undefined}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap shrink-0 ${
                  vistaActiva === 'inicio'
                    ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                }`}
              >
                Inicio
              </button>

              <button
                type="button"
                onClick={() => navegarA('favoritos')}
                aria-current={vistaActiva === 'favoritos' ? 'page' : undefined}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  vistaActiva === 'favoritos'
                    ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                }`}
              >
                <span>Favoritos</span>
                {totalFavoritos > 0 && (
                  <span className="text-[11px] font-black text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    ({totalFavoritos})
                  </span>
                )}
              </button>
            </nav>

            {/* Zona 3: En móvil Búsqueda rápida (+ Módulos fuera de Inicio) + Tema; en escritorio suma PWA */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSheetModulosAbierto(false);
                  setBuscadorModalAbierto(true);
                }}
                className="min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-0 md:px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9] dark:bg-[#0F172A] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-bold transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                aria-label="Abrir buscador rápido (Ctrl+K)"
                title="Buscar en A MANO (Ctrl+K)"
              >
                <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span className="hidden md:inline text-[#475569] dark:text-[#CBD5E1]">Buscar</span>
                <kbd className="hidden lg:inline text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8] bg-white dark:bg-[#1E293B] px-1.5 py-0.5 rounded-md border border-[#E2E8F0] dark:border-[#334155]">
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
                  className={`md:order-last min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-0 md:px-3.5 md:py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 border active:scale-95 ${
                    sheetModulosAbierto
                      ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent shadow-sm'
                      : 'bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] md:text-[#0F172A] md:dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA]'
                  }`}
                  aria-label="Cambiar a otro módulo"
                  title="Módulos A MANO"
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="hidden md:inline">Módulos</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-[40px] rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] text-[#475569] dark:text-[#FACC15] hover:text-[#2563EB] dark:hover:text-[#FDE047] flex items-center justify-center transition-all duration-200 active:scale-95 shrink-0"
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                title={isDark ? 'Modo claro' : 'Modo oscuro'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="hidden md:block">
                <PWAInstallButton variant="nav" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Barra Inferior Fija para Móvil (< 768px): Inicio, Escanear (Cobalto), Buscar, Favoritos */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-[#334155] shadow-[0_-4px_20px_rgba(15,23,42,0.08)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] px-2 pt-1.5 pb-safe grid grid-cols-4"
        aria-label="Navegación principal móvil"
      >
        {[
          {
            id: 'inicio',
            label: 'Inicio',
            icono: Home,
            activo: tabInicioActiva,
            destacado: false,
            onClick: () => navegarA('inicio'),
            ariaCurrent: tabInicioActiva ? ('page' as const) : undefined,
          },
          {
            id: 'escanear',
            label: 'Escanear',
            icono: ScanBarcode,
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
            icono: Search,
            activo: tabBuscarActiva,
            destacado: false,
            onClick: enfocarBuscador,
          },
          {
            id: 'favoritos',
            label: 'Favoritos',
            icono: Star,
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
              className="relative min-h-[56px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-150 active:scale-95 select-none"
            >
              {/* Indicador superior Cobalto de estado activo */}
              <span
                aria-hidden="true"
                className={`absolute top-0 left-1/2 -translate-x-1/2 h-[3px] rounded-full transition-all duration-200 ${
                  item.activo
                    ? 'w-8 bg-[#2563EB] dark:bg-[#3B82F6] opacity-100'
                    : 'w-0 opacity-0'
                }`}
              />

              {/* Contenedor del icono (Escanear destacado con acento Cobalto) */}
              <span
                className={`relative w-12 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                  item.destacado
                    ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white shadow-sm shadow-[#2563EB]/30'
                    : item.activo
                    ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Icono
                  className={`w-[20px] h-[20px] ${
                    item.activo && item.id === 'favoritos' ? 'fill-current' : ''
                  }`}
                  strokeWidth={item.activo || item.destacado ? 2.3 : 1.9}
                />
                {typeof item.contador === 'number' && item.contador > 0 && (
                  <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-[9px] font-black leading-none flex items-center justify-center tabular-nums">
                    {item.contador > 9 ? '9+' : item.contador}
                  </span>
                )}
              </span>

              <span
                className={`text-[11px] leading-tight whitespace-nowrap transition-colors duration-200 ${
                  item.destacado || item.activo
                    ? 'font-black text-[#2563EB] dark:text-[#60A5FA]'
                    : 'font-bold text-[#64748B] dark:text-[#94A3B8]'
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
        subtitulo="Herramientas, recetas, deportes, finanzas, GPS, trámites o lugares"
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
                  className={`min-h-[112px] p-3.5 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center text-center gap-2 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${
                    activo
                      ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 border-[#2563EB] dark:border-[#60A5FA] shadow-xs'
                      : 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] hover:border-[#93C5FD] dark:hover:border-[#60A5FA]'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center ${estilo.badgeClass}`}
                  >
                    <ModuleRibbonIcon moduloId={mod.id} className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5">
                    <span className="block text-xs font-black text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                      {mod.nombreCorto}
                    </span>
                    <span className="block text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {mod.id === 'calculadora' ? `${cantidad} calc.` : `${cantidad} herr.`}
                    </span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => navegarA('favoritos')}
              className={`min-h-[112px] p-3.5 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center text-center gap-2 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${
                vistaActiva === 'favoritos'
                  ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 border-[#2563EB] dark:border-[#60A5FA] shadow-xs'
                  : 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] hover:border-[#93C5FD] dark:hover:border-[#60A5FA]'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center ${MODULO_ESTILOS.favoritos.badgeClass}`}
              >
                <Star
                  className={`w-5 h-5 ${
                    vistaActiva === 'favoritos' || totalFavoritos > 0 ? 'fill-current' : ''
                  }`}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                  Favoritos
                </span>
                <span className="block text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {totalFavoritos > 0 ? `${totalFavoritos} guardados` : 'Guardados'}
                </span>
              </div>
            </button>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#334155] md:hidden">
            <PWAInstallButton variant="card" />
          </div>
        </div>
      </BottomSheetModal>
    </>
  );
};
