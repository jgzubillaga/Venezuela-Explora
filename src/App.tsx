/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * A MANO — SuperApp Modular Multiproposito (PWA).
 * "Todo lo que necesito, en un solo lugar."
 */

import React, { Component, ErrorInfo, ReactNode, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { IconCerrar, IconInstalar, IconOffline, IconReiniciar } from './components/brand/AManoIcons';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Navbar, VistaActiva } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer, mostrarToast } from './components/ui/ToastProvider';
import { ViewSkeletonFallback } from './components/ui/DesignSystem';
import { HomeView } from './views/HomeView';
import { ModuloHubView } from './views/amano/ModuloHubView';
import { ConsultaCedulaResultado, UsuarioActual } from './types';
import { ModuloAManoId } from './config/toolRegistry';
import { registrarUsoPorRuta } from './services/recientesService';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';

// Carga diferida (lazy loading) de vistas secundarias y especializadas
const DeportesView = React.lazy(() =>
  import('./views/amano/DeportesView').then((m) => ({ default: m.DeportesView }))
);
const ComidaView = React.lazy(() =>
  import('./views/amano/ComidaView').then((m) => ({ default: m.ComidaView }))
);
const CalculadoraView = React.lazy(() =>
  import('./views/amano/CalculadoraView').then((m) => ({ default: m.CalculadoraView }))
);
const UbicacionView = React.lazy(() =>
  import('./views/amano/UbicacionView').then((m) => ({ default: m.UbicacionView }))
);
const NotasTareasView = React.lazy(() =>
  import('./views/amano/NotasTareasView').then((m) => ({ default: m.NotasTareasView }))
);
const TerritoryView = React.lazy(() =>
  import('./views/TerritoryView').then((m) => ({ default: m.TerritoryView }))
);
const DirectorioView = React.lazy(() =>
  import('./views/DirectorioView').then((m) => ({ default: m.DirectorioView }))
);
const TransporteView = React.lazy(() =>
  import('./views/TransporteView').then((m) => ({ default: m.TransporteView }))
);
const PopulationView = React.lazy(() =>
  import('./views/PopulationView').then((m) => ({ default: m.PopulationView }))
);
const CedulaView = React.lazy(() =>
  import('./views/CedulaView').then((m) => ({ default: m.CedulaView }))
);
const PersonasHubView = React.lazy(() =>
  import('./views/personas/PersonasHubView').then((m) => ({ default: m.PersonasHubView }))
);
const EconomiaHubView = React.lazy(() =>
  import('./views/economia/EconomiaHubView').then((m) => ({ default: m.EconomiaHubView }))
);
const RrhhHubView = React.lazy(() =>
  import('./views/rrhh/RrhhHubView').then((m) => ({ default: m.RrhhHubView }))
);
const HotelesHubView = React.lazy(() =>
  import('./views/hoteles/HotelesHubView').then((m) => ({ default: m.HotelesHubView }))
);
const RutasPatrimonioView = React.lazy(() =>
  import('./views/RutasPatrimonioView').then((m) => ({ default: m.RutasPatrimonioView }))
);
const PulsoVeView = React.lazy(() =>
  import('./views/PulsoVeView').then((m) => ({ default: m.PulsoVeView }))
);
const DatosEnVivoView = React.lazy(() =>
  import('./views/DatosEnVivoView').then((m) => ({ default: m.DatosEnVivoView }))
);
const IndicatorsView = React.lazy(() =>
  import('./views/IndicatorsView').then((m) => ({ default: m.IndicatorsView }))
);
const ReportsView = React.lazy(() =>
  import('./views/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const AccountView = React.lazy(() =>
  import('./views/AccountView').then((m) => ({ default: m.AccountView }))
);
const EmergenciasView = React.lazy(() =>
  import('./views/EmergenciasView').then((m) => ({ default: m.EmergenciasView }))
);
const TramitesView = React.lazy(() =>
  import('./views/TramitesView').then((m) => ({ default: m.TramitesView }))
);
const CalendarioNacionalView = React.lazy(() =>
  import('./views/CalendarioNacionalView').then((m) => ({ default: m.CalendarioNacionalView }))
);
const FavoritosOfflineView = React.lazy(() =>
  import('./views/FavoritosOfflineView').then((m) => ({ default: m.FavoritosOfflineView }))
);
const PagoMovilView = React.lazy(() =>
  import('./views/PagoMovilView').then((m) => ({ default: m.PagoMovilView }))
);
const DocumentosView = React.lazy(() =>
  import('./views/DocumentosView').then((m) => ({ default: m.DocumentosView }))
);
const ConductorView = React.lazy(() =>
  import('./views/ConductorView').then((m) => ({ default: m.ConductorView }))
);
const ComunicacionesView = React.lazy(() =>
  import('./views/ComunicacionesView').then((m) => ({ default: m.ComunicacionesView }))
);
const EducacionView = React.lazy(() =>
  import('./views/EducacionView').then((m) => ({ default: m.EducacionView }))
);

const MODULOS_VALIDOS = new Set<ModuloAManoId>([
  'deportes',
  'finanzas',
  'comida',
  'calculadora',
  'ubicacion',
  'organizacion',
  'viajes',
]);

const ALIAS_RUTAS: Partial<Record<VistaActiva, { vista: VistaActiva; query: string }>> = {
  escaner: { vista: 'economia', query: 'tab=comparador&seccion=escaner' },
  vuelto: { vista: 'calculadora', query: 'tab=vuelto' },
};

const VISTAS_RENDERIZABLES = new Set<VistaActiva>([
  'inicio',
  'modulo',
  'deportes',
  'comida',
  'calculadora',
  'ubicacion',
  'notas',
  'territorio',
  'directorio',
  'transporte',
  'poblacion',
  'personas',
  'cedula',
  'economia',
  'rrhh',
  'hoteles',
  'patrimonio',
  'pulso',
  'live',
  'emergencias',
  'tramites',
  'calendario',
  'favoritos',
  'pagomovil',
  'documentos',
  'conductor',
  'comunicaciones',
  'educacion',
  'indicadores',
  'informes',
  'cuenta',
]);

interface DestinoRutaResuelto {
  vista: VistaActiva;
  query?: string;
  hash: string;
  esAlias: boolean;
}

function resolverDestinoRuta(rutaRaw: string, queryRaw?: string): DestinoRutaResuelto | null {
  const candidata = rutaRaw.trim() as VistaActiva;
  if (!candidata) {
    return { vista: 'inicio', hash: '#inicio', esAlias: false };
  }

  const alias = ALIAS_RUTAS[candidata];
  if (alias) {
    return {
      vista: alias.vista,
      query: alias.query,
      hash: `#${alias.vista}?${alias.query}`,
      esAlias: true,
    };
  }

  if (!VISTAS_RENDERIZABLES.has(candidata)) {
    return null;
  }

  const queryLimpia = queryRaw?.trim() || undefined;
  return {
    vista: candidata,
    query: queryLimpia,
    hash: queryLimpia ? `#${candidata}?${queryLimpia}` : `#${candidata}`,
    esAlias: false,
  };
}

interface LazyErrorBoundaryProps {
  resetKey: string;
  onVolverInicio: () => void;
  children: ReactNode;
}

interface LazyErrorBoundaryState {
  hasError: boolean;
}

class LazyErrorBoundary extends Component<LazyErrorBoundaryProps, LazyErrorBoundaryState> {
  state: LazyErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LazyErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error al cargar módulo diferido:', error, info);
  }

  componentDidUpdate(prevProps: LazyErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] p-6 sm:p-8 text-center space-y-3 shadow-sm">
          <h2 className="text-base sm:text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
            No se pudo cargar este módulo
          </h2>
          <p className="text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2] max-w-md mx-auto">
            Verifica tu conexión si es la primera vez que abres esta herramienta o intenta recargarla.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="min-h-[42px] px-4 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-92 transition"
            >
              <IconReiniciar className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
            <button
              type="button"
              onClick={this.props.onVolverInicio}
              className="min-h-[42px] px-4 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] transition"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('inicio');
  const [moduloActivoId, setModuloActivoId] = useState<ModuloAManoId>('finanzas');
  const [estadoSeleccionadoId, setEstadoSeleccionadoId] = useState<string | null>(null);
  const [municipioSeleccionadoId, setMunicipioSeleccionadoId] = useState<string | null>(null);
  const [parroquiaSeleccionadaId, setParroquiaSeleccionadaId] = useState<string | null>(null);
  const [modoPruebas, setModoPruebas] = useState<boolean>(false);
  const [cedulaResultadoTransferido, setCedulaResultadoTransferido] =
    useState<ConsultaCedulaResultado | null>(null);

  const ultimoUsoHashRef = useRef<string>('');
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isBannerDismissed, install, dismissBanner } = usePWAInstall();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        window.setInterval(() => {
          registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      }
    },
    onRegisterError(error) {
      console.warn('Error al registrar Service Worker:', error);
    },
  });

  const [usuario, setUsuario] = useState<UsuarioActual>({
    id: 'usr-001',
    nombre: 'Usuario A MANO',
    correo: 'acceso.libre@amano.app',
    rol: 'usuario_autorizado',
    permisos: {
      consultar_cedulas: true,
      exportar_pdf: true,
      administrar_sistema: false,
    },
  });

  // Sincronización bidireccional con hash y botón Atrás/Adelante del navegador
  useEffect(() => {
    const sincronizarDesdeHash = () => {
      const rawHash = window.location.hash;

      if (!rawHash || rawHash === '#') {
        setVistaActiva('inicio');
        setCedulaResultadoTransferido(null);
        ultimoUsoHashRef.current = '#inicio';
        return;
      }

      const [rutaRaw, queryRaw] = rawHash.slice(1).split('?');
      const destino = resolverDestinoRuta(rutaRaw, queryRaw);
      if (!destino) return;

      // Reemplazar alias en el historial sin añadir un paso extra ni disparar doble hashchange
      if (destino.esAlias && window.location.hash !== destino.hash) {
        window.history.replaceState(null, '', destino.hash);
      }

      if (destino.vista !== 'cedula') {
        setCedulaResultadoTransferido(null);
      }

      setVistaActiva(destino.vista);

      if (destino.vista === 'modulo') {
        const modId = new URLSearchParams(destino.query || '').get('id') as ModuloAManoId | null;
        if (modId && MODULOS_VALIDOS.has(modId)) {
          setModuloActivoId(modId);
        }
      }

      if (destino.vista === 'territorio') {
        const params = new URLSearchParams(destino.query || '');
        setEstadoSeleccionadoId(params.get('estado'));
        setMunicipioSeleccionadoId(params.get('municipio'));
        setParroquiaSeleccionadaId(params.get('parroquia'));
      }

      if (ultimoUsoHashRef.current !== destino.hash) {
        ultimoUsoHashRef.current = destino.hash;
        registrarUsoPorRuta(destino.vista, destino.query);
      }
    };

    sincronizarDesdeHash();
    window.addEventListener('hashchange', sincronizarDesdeHash);
    return () => window.removeEventListener('hashchange', sincronizarDesdeHash);
  }, []);

  const handleCambiarVista = useCallback(
    (vista: VistaActiva, paramsQuery?: string) => {
      const destino = resolverDestinoRuta(vista, paramsQuery);
      if (!destino) return;

      const currentHash = window.location.hash;
      const preservarSubTab =
        !paramsQuery && !destino.esAlias && currentHash.startsWith(`#${destino.vista}?`);

      const queryEfectiva = preservarSubTab
        ? currentHash.slice(1).split('?')[1]
        : destino.query;
      const hashObjetivo = queryEfectiva ? `#${destino.vista}?${queryEfectiva}` : `#${destino.vista}`;

      if (destino.vista !== 'cedula') {
        setCedulaResultadoTransferido(null);
      }

      if (destino.vista === 'modulo' && queryEfectiva) {
        const modId = new URLSearchParams(queryEfectiva).get('id') as ModuloAManoId | null;
        if (modId && MODULOS_VALIDOS.has(modId)) {
          setModuloActivoId(modId);
        }
      }

      if (destino.vista === 'territorio' && queryEfectiva) {
        const params = new URLSearchParams(queryEfectiva);
        setEstadoSeleccionadoId(params.get('estado'));
        setMunicipioSeleccionadoId(params.get('municipio'));
        setParroquiaSeleccionadaId(params.get('parroquia'));
      }

      setVistaActiva(destino.vista);

      if (ultimoUsoHashRef.current !== hashObjetivo) {
        ultimoUsoHashRef.current = hashObjetivo;
        registrarUsoPorRuta(destino.vista, queryEfectiva);
      }

      const esRootInicio = destino.vista === 'inicio' && !queryEfectiva && !currentHash;
      if (!esRootInicio && currentHash !== hashObjetivo) {
        window.location.hash = hashObjetivo;
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleAbrirCedulaCompleta = useCallback(
    (resultado: ConsultaCedulaResultado) => {
      setCedulaResultadoTransferido(resultado);
      setVistaActiva('cedula');
      ultimoUsoHashRef.current = '#cedula';
      if (window.location.hash !== '#cedula') {
        window.location.hash = '#cedula';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleSeleccionarEstado = useCallback(
    (estadoId: string, municipioId?: string, parroquiaId?: string) => {
      setEstadoSeleccionadoId(estadoId);
      setMunicipioSeleccionadoId(municipioId || null);
      setParroquiaSeleccionadaId(parroquiaId || null);

      const query = new URLSearchParams({ estado: estadoId });
      if (municipioId) query.set('municipio', municipioId);
      if (parroquiaId) query.set('parroquia', parroquiaId);

      handleCambiarVista('territorio', query.toString());
    },
    [handleCambiarVista]
  );

  const handleInstalarApp = async () => {
    const instalada = await install();
    if (instalada) {
      mostrarToast('A MANO se instaló correctamente en tu dispositivo');
    }
  };

  const mostrarBannerInstalar = isInstallable && !isInstalled && !isBannerDismissed;

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-[#263B2B] dark:bg-[#111B14] dark:text-[#F5F1E5] flex flex-col antialiased selection:bg-[#718653]/25 selection:text-[#263B2B] dark:selection:bg-[#B7C77A]/25 dark:selection:text-[#F5F1E5]">
      {/* Aviso sutil cuando no hay conexión */}
      {!isOnline && (
        <div className="bg-[#263B2B] dark:bg-[#1A291E] text-[#F5F1E5] border-b border-[#718653]/40 text-xs font-bold py-1.5 px-4 text-center flex items-center justify-center gap-1.5 sticky top-0 z-50 amano-icon-on-accent">
          <IconOffline className="w-4 h-4 shrink-0" />
          <span>Sin conexión · Las herramientas locales y datos en caché siguen funcionando.</span>
        </div>
      )}

      {/* Barra de Navegación A MANO */}
      <Navbar
        vistaActiva={vistaActiva}
        moduloActivoId={moduloActivoId}
        onCambiarVista={handleCambiarVista}
        onSeleccionarEstado={handleSeleccionarEstado}
        usuario={usuario}
        modoPruebas={modoPruebas}
      />

      {/* Aviso discreto de instalación PWA cuando el navegador lo permite */}
      {mostrarBannerInstalar && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3">
          <div className="rounded-2xl bg-[#F5F1E5] dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#213326] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] flex items-center justify-center shrink-0">
                <IconInstalar className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] truncate">
                  Instala A MANO en tu pantalla de inicio
                </p>
                <p className="text-[11px] text-[#3E5343] dark:text-[#D7D2C2] truncate">
                  Acceso directo y herramientas listas sin conexión.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstalarApp}
                className="min-h-[36px] px-3 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] hover:opacity-92 text-[#F5F1E5] dark:text-[#111B14] text-xs font-black transition"
              >
                Instalar app
              </button>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Ocultar aviso de instalación"
                className="min-h-[36px] min-w-[36px] rounded-xl text-[#5C6E5F] dark:text-[#A3B09A] hover:bg-white dark:hover:bg-[#213326] flex items-center justify-center transition"
              >
                <IconCerrar className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenedor Principal — fluye de forma natural sin estirar huecos antes del footer */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-4 md:pb-8">
        <div
          key={`${vistaActiva}-${vistaActiva === 'modulo' ? moduloActivoId : ''}`}
          className="vx-view-enter"
        >
          {vistaActiva === 'inicio' && (
            <HomeView
              usuario={usuario}
              modoPruebas={modoPruebas}
              onCambiarVista={handleCambiarVista}
              onSeleccionarEstado={handleSeleccionarEstado}
              onAbrirCedulaCompleta={handleAbrirCedulaCompleta}
            />
          )}

          {vistaActiva === 'modulo' && (
            <ModuloHubView moduloId={moduloActivoId} onCambiarVista={handleCambiarVista} />
          )}

          {vistaActiva !== 'inicio' && vistaActiva !== 'modulo' && (
            <LazyErrorBoundary
              resetKey={`${vistaActiva}-${moduloActivoId}`}
              onVolverInicio={() => handleCambiarVista('inicio')}
            >
              <Suspense fallback={<ViewSkeletonFallback />}>
                {vistaActiva === 'deportes' && <DeportesView />}

                {vistaActiva === 'comida' && <ComidaView onCambiarVista={handleCambiarVista} />}

                {vistaActiva === 'calculadora' && (
                  <CalculadoraView onCambiarVista={handleCambiarVista} />
                )}

                {vistaActiva === 'ubicacion' && (
                  <UbicacionView onCambiarVista={handleCambiarVista} />
                )}

                {vistaActiva === 'notas' && <NotasTareasView />}

                {vistaActiva === 'territorio' && (
                  <TerritoryView
                    estadoSeleccionadoId={estadoSeleccionadoId}
                    onSeleccionarEstado={(id) => setEstadoSeleccionadoId(id)}
                    municipioInicialId={municipioSeleccionadoId}
                    parroquiaInicialId={parroquiaSeleccionadaId}
                    onAbrirDirectorio={(estado) =>
                      handleCambiarVista('directorio', `estado=${encodeURIComponent(estado)}`)
                    }
                    onAbrirTransporte={(estado) =>
                      handleCambiarVista('transporte', `estado=${encodeURIComponent(estado)}`)
                    }
                  />
                )}

                {vistaActiva === 'directorio' && (
                  <DirectorioView onAbrirTerritorio={handleSeleccionarEstado} />
                )}

                {vistaActiva === 'transporte' && (
                  <TransporteView
                    onAbrirTerritorio={handleSeleccionarEstado}
                    onAbrirDirectorio={(params) => handleCambiarVista('directorio', params)}
                  />
                )}

                {vistaActiva === 'poblacion' && <PopulationView />}

                {vistaActiva === 'cedula' && (
                  <CedulaView
                    usuario={usuario}
                    modoPruebas={modoPruebas}
                    resultadoInicial={cedulaResultadoTransferido}
                  />
                )}

                {vistaActiva === 'personas' && (
                  <PersonasHubView usuario={usuario} modoPruebas={modoPruebas} />
                )}

                {vistaActiva === 'economia' && <EconomiaHubView />}

                {vistaActiva === 'rrhh' && <RrhhHubView />}

                {vistaActiva === 'hoteles' && (
                  <HotelesHubView onAbrirTerritorio={handleSeleccionarEstado} />
                )}

                {vistaActiva === 'patrimonio' && (
                  <RutasPatrimonioView
                    onAbrirTerritorio={handleSeleccionarEstado}
                    onAbrirHoteles={(estadoId) =>
                      handleCambiarVista('hoteles', `estado=${encodeURIComponent(estadoId)}`)
                    }
                  />
                )}

                {vistaActiva === 'pulso' && (
                  <PulsoVeView onAbrirTerritorio={handleSeleccionarEstado} />
                )}

                {vistaActiva === 'live' && <DatosEnVivoView />}

                {vistaActiva === 'emergencias' && (
                  <EmergenciasView
                    onAbrirDirectorio={(query) => handleCambiarVista('directorio', query)}
                  />
                )}

                {vistaActiva === 'tramites' && <TramitesView />}

                {vistaActiva === 'calendario' && <CalendarioNacionalView />}

                {vistaActiva === 'favoritos' && (
                  <FavoritosOfflineView onCambiarVista={handleCambiarVista} />
                )}

                {vistaActiva === 'pagomovil' && <PagoMovilView />}

                {vistaActiva === 'documentos' && <DocumentosView />}

                {vistaActiva === 'conductor' && <ConductorView />}

                {vistaActiva === 'comunicaciones' && <ComunicacionesView />}

                {vistaActiva === 'educacion' && <EducacionView />}

                {vistaActiva === 'indicadores' && <IndicatorsView />}

                {vistaActiva === 'informes' && <ReportsView />}

                {vistaActiva === 'cuenta' && (
                  <AccountView
                    usuario={usuario}
                    onCambiarRol={(nuevoRol) => setUsuario({ ...usuario, rol: nuevoRol })}
                    modoPruebas={modoPruebas}
                    onToggleModoPruebas={() => setModoPruebas((prev) => !prev)}
                  />
                )}
              </Suspense>
            </LazyErrorBoundary>
          )}
        </div>
      </main>

      {/* Aviso sutil cuando hay una nueva versión disponible del Service Worker */}
      {needRefresh && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto z-50 sm:max-w-sm rounded-2xl bg-[#263B2B] dark:bg-[#1A291E] text-[#F5F1E5] border border-[#718653]/45 shadow-xl p-3.5 flex items-center justify-between gap-3 vx-sheet-enter"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#718653]/30 text-[#F5F1E5] amano-icon-on-accent flex items-center justify-center shrink-0">
              <IconReiniciar className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black truncate">Nueva versión disponible</p>
              <p className="text-[11px] text-[#D7D2C2] truncate">
                Actualiza para aplicar las mejoras recientes.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="min-h-[34px] px-3 rounded-xl bg-[#B7C77A] hover:bg-[#C8D78F] text-[#111B14] text-xs font-black transition"
            >
              Actualizar
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="Cerrar aviso de actualización"
              className="min-h-[34px] min-w-[34px] rounded-xl text-[#D7D2C2] hover:text-[#F5F1E5] hover:bg-white/10 amano-icon-mono flex items-center justify-center transition"
            >
              <IconCerrar className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <Footer onCambiarVista={handleCambiarVista} />
      <ToastContainer />
    </div>
  );
}
