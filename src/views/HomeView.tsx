/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Inicio A MANO — Experiencia Editorial Tecnológica Venezolana.
 * - Composición desktop-first espaciosa con jerarquía clara (~70% Blanco/Neutro, ~20% Azul, ~7% Amarillo, ~3% Rojo).
 * - Preserva intactas todas las integraciones: Tasa BCV en vivo con copia 1-toque, buscador unificado,
 *   accesos rápidos personalizables, favoritos, más utilizadas y exploración directa de los 7 módulos.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ConsultaCedulaResultado, UsuarioActual } from '../types';
import {
  HERRAMIENTAS_AMANO,
  HerramientaAMano,
  MODULOS_AMANO,
  ModuloAManoId,
  VistaActiva,
  obtenerHerramientaPorId,
  obtenerHerramientasPorModulo,
  obtenerModuloMeta,
} from '../config/toolRegistry';
import {
  ClaveCromaticaModulo,
  IconAjustes,
  IconCerrar,
  IconCheck,
  IconCopiar,
  IconEmergencias,
  IconEscaner,
  IconFavoritos,
  IconFlechaAbajo,
  IconFlechaArriba,
  IconFlechaDerecha,
  IconMas,
  IconReiniciar,
  IconTasasBcv,
  MODULO_ESTILOS,
  ModuleRibbonIcon,
} from '../components/brand/AManoIcons';
import { UnifiedSearchBar } from '../components/UnifiedSearchBar';
import { BottomSheetModal, OfflineStatusPill } from '../components/ui/DesignSystem';
import { mostrarToast } from '../components/ui/ToastProvider';
import {
  ItemFavorito,
  alternarFavorito,
  guardarTasasOffline,
  obtenerFavoritos,
  obtenerTasasOffline,
  suscribirFavoritos,
} from '../services/favoritosService';
import {
  ACCESOS_RAPIDOS_POR_DEFECTO,
  guardarAccesosRapidosIds,
  moverAccesoRapido,
  obtenerAccesosRapidosIds,
  obtenerHerramientasMasUsadas,
  obtenerSugeridasPorDefecto,
  registrarUsoHerramientaPorId,
  restablecerAccesosRapidos,
  suscribirAccesosRapidos,
  suscribirRecientes,
} from '../services/recientesService';

interface HomeViewProps {
  usuario: UsuarioActual;
  modoPruebas: boolean;
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
  onSeleccionarEstado: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
  onAbrirCedulaCompleta?: (resultado: ConsultaCedulaResultado) => void;
}

const DESCRIPCION_BREVE_MODULO: Record<ModuloAManoId, string> = {
  calculadora: 'Científica, conversor total, vuelto mixto, IVA, ISLR y nómina LOTTT.',
  finanzas: 'Tasas BCV en vivo, Pago Móvil QR, P2P USDT y calendario bancario.',
  comida: 'Escáner de códigos, nutrición, recetas por ingredientes y lista de compras.',
  deportes: 'LVBP, marcadores en vivo, cronómetro deportivo, HIIT y ritmo.',
  ubicacion: 'Radar GPS, distancias, mapa territorial VE, directorio y 911.',
  organizacion: 'Notas rápidas, documentos PDF, trámites, cédula y Pulso VE.',
  viajes: 'Asistente del conductor, transporte, hoteles y rutas patrimoniales.',
};

const DESCRIPCION_MOVIL_MODULO: Record<ModuloAManoId, string> = {
  calculadora: 'Vuelto, IVA, conversor',
  finanzas: 'BCV, Pago Móvil, P2P',
  deportes: 'LVBP, fútbol, HIIT',
  comida: 'Escáner, recetas, lista',
  ubicacion: 'GPS, mapa VE y 911',
  organizacion: 'Notas, PDF y trámites',
  viajes: 'Rutas, transporte, hoteles y asistente',
};

const SUGERENCIAS_PIN_INICIAL = ['fin-bcv', 'calc-vuelto', 'com-recetas', 'org-notas'];

function formatearTasaCorta(valor: number): string {
  return valor.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function resolverHerramientaDesdeFavorito(fav: ItemFavorito): HerramientaAMano | null {
  if (fav.id.startsWith('tool-')) {
    const idLimpio = fav.id.slice(5);
    const match = HERRAMIENTAS_AMANO.find((h) => h.id === idLimpio);
    if (match) return match;
  }
  if (fav.id === 'herr:pagomovil') {
    return HERRAMIENTAS_AMANO.find((h) => h.id === 'fin-pagomovil') || null;
  }
  if (fav.id === 'herramienta-vuelto-mixto') {
    return HERRAMIENTAS_AMANO.find((h) => h.id === 'calc-vuelto') || null;
  }
  const rutaLimpia = fav.rutaHash.replace(/^#/, '');
  const [vista, query] = rutaLimpia.split('?');
  return (
    HERRAMIENTAS_AMANO.find((h) => h.vista === vista && (query ? h.query === query : !h.query)) ||
    HERRAMIENTAS_AMANO.find((h) => h.vista === vista) ||
    null
  );
}

function obtenerModuloColorDeFavorito(fav: ItemFavorito): ClaveCromaticaModulo {
  const herr = resolverHerramientaDesdeFavorito(fav);
  if (herr) return herr.moduloId;
  if (fav.tipo === 'estado' || fav.tipo === 'municipio' || fav.tipo === 'emergencia') {
    return 'ubicacion';
  }
  if (fav.tipo === 'calendario') return 'finanzas';
  if (fav.tipo === 'vuelto') return 'calculadora';
  if (fav.tipo === 'tramite') return 'organizacion';
  return 'favoritos';
}

function obtenerEtiquetaTipoFavorito(fav: ItemFavorito): string {
  const herr = resolverHerramientaDesdeFavorito(fav);
  if (herr) return obtenerModuloMeta(herr.moduloId).nombreCorto;
  const etiquetas: Record<ItemFavorito['tipo'], string> = {
    estado: 'Territorio',
    municipio: 'Municipio',
    tramite: 'Trámite',
    emergencia: 'Auxilio',
    calendario: 'Bancos',
    vuelto: 'Cálculo',
    herramienta: 'Herramienta',
  };
  return etiquetas[fav.tipo] || 'Guardado';
}

export const HomeView: React.FC<HomeViewProps> = ({
  onCambiarVista,
  onSeleccionarEstado,
}) => {
  const [favoritos, setFavoritos] = useState<ItemFavorito[]>(() => obtenerFavoritos());
  const [masUsadas, setMasUsadas] = useState<HerramientaAMano[]>(() =>
    obtenerHerramientasMasUsadas(6)
  );
  const [accesosIds, setAccesosIds] = useState<string[]>(() => obtenerAccesosRapidosIds());
  const [modalPersonalizarAbierto, setModalPersonalizarAbierto] = useState(false);

  const [tasasBcv, setTasasBcv] = useState<{ usd: number; eur: number; fecha: string }>(() => {
    const cache = obtenerTasasOffline();
    return {
      usd: cache?.usdBcv || 0,
      eur: cache?.eurBcv || 0,
      fecha: cache?.fechaActualizacion || '',
    };
  });
  const [copiadoBcv, setCopiadoBcv] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubFav = suscribirFavoritos(() => setFavoritos(obtenerFavoritos()));
    const unsubRec = suscribirRecientes(() => setMasUsadas(obtenerHerramientasMasUsadas(6)));
    const unsubAcc = suscribirAccesosRapidos(() => setAccesosIds(obtenerAccesosRapidosIds()));
    return () => {
      unsubFav();
      unsubRec();
      unsubAcc();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Cargar tasas oficiales BCV USD y EUR en vivo (manteniendo caché offline instantánea)
  useEffect(() => {
    let activo = true;
    fetch('/api/servicios/bcv')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!activo || !data?.tasas) return;
        const usd = Number(data.tasas.USD?.tasa_bs ?? data.tasas.USD ?? 0);
        const eur = Number(data.tasas.EUR?.tasa_bs ?? data.tasas.EUR ?? 0);
        const fecha = data.fecha_efectiva || new Date().toLocaleDateString('es-VE');
        if (usd > 0) {
          setTasasBcv({ usd, eur, fecha });
          const prev = obtenerTasasOffline();
          guardarTasasOffline({
            usdBcv: usd,
            eurBcv: eur || prev?.eurBcv || 0,
            usdtP2p: prev?.usdtP2p || 0,
            fechaActualizacion: fecha,
            fuenteBcv: data.fuente || 'BCV Oficial',
          });
        }
      })
      .catch(() => {
        // Conserva valores cacheados offline
      });
    return () => {
      activo = false;
    };
  }, []);

  const copiarTasaBcv = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (tasasBcv.usd <= 0) {
      onCambiarVista('economia', 'tab=bcv');
      return;
    }
    const texto =
      tasasBcv.eur > 0
        ? `Tasa BCV: USD Bs. ${formatearTasaCorta(tasasBcv.usd)} | EUR Bs. ${formatearTasaCorta(tasasBcv.eur)}`
        : `Tasa BCV: USD Bs. ${formatearTasaCorta(tasasBcv.usd)}`;
    try {
      await navigator.clipboard.writeText(texto);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiadoBcv(true);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiadoBcv(false);
        copyTimerRef.current = null;
      }, 1800);
      mostrarToast('Copiado al portapapeles');
    } catch {
      mostrarToast({ mensaje: 'No se pudo copiar automáticamente', tipo: 'alerta' });
    }
  };

  // Accesos rápidos resueltos desde el registro
  const accesosRapidos = useMemo<HerramientaAMano[]>(() => {
    return accesosIds
      .map((id) => obtenerHerramientaPorId(id))
      .filter((h): h is HerramientaAMano => Boolean(h));
  }, [accesosIds]);

  const idsFavoritosSet = useMemo(() => new Set(favoritos.map((f) => f.id)), [favoritos]);

  // Herramientas más utilizadas en formato compacto (sin duplicar las ya fijadas arriba en Favoritos)
  const herramientasFrecuentes = useMemo<HerramientaAMano[]>(() => {
    const favoritasToolIds = new Set(
      favoritos
        .map(resolverHerramientaDesdeFavorito)
        .filter((h): h is HerramientaAMano => Boolean(h))
        .map((h) => h.id)
    );
    const accesosIdsSet = new Set(accesosIds);

    const resultado: HerramientaAMano[] = [];
    const incluidas = new Set<string>();
    const rutasIncluidas = new Set<string>();

    const intentarAgregar = (
      h: HerramientaAMano,
      evitarFavoritas: boolean,
      evitarAccesos = false
    ) => {
      const rutaClave = `${h.vista}:${h.query || ''}`;
      if (incluidas.has(h.id) || rutasIncluidas.has(rutaClave)) return;
      if (evitarFavoritas && favoritasToolIds.has(h.id)) return;
      if (evitarAccesos && accesosIdsSet.has(h.id)) return;
      incluidas.add(h.id);
      rutasIncluidas.add(rutaClave);
      resultado.push(h);
    };

    for (const h of masUsadas) {
      if (resultado.length >= 4) break;
      intentarAgregar(h, true, false);
    }

    for (const h of obtenerSugeridasPorDefecto()) {
      if (resultado.length >= 4) break;
      intentarAgregar(h, true, true);
    }

    for (const h of obtenerSugeridasPorDefecto()) {
      if (resultado.length >= 4) break;
      intentarAgregar(h, true, false);
    }

    if (resultado.length < 4) {
      for (const h of HERRAMIENTAS_AMANO) {
        if (resultado.length >= 4) break;
        intentarAgregar(h, false, false);
      }
    }

    return resultado;
  }, [masUsadas, favoritos, accesosIds]);

  const abrirHerramienta = (h: HerramientaAMano) => {
    registrarUsoHerramientaPorId(h.id);
    if (h.id === 'com-nutricion') {
      onCambiarVista('comida', 'tab=nutricion&escaner=1');
      return;
    }
    onCambiarVista(h.vista, h.query);
  };

  const abrirFavorito = (fav: ItemFavorito) => {
    const herr = resolverHerramientaDesdeFavorito(fav);
    if (herr) registrarUsoHerramientaPorId(herr.id);
    const limpio = fav.rutaHash.replace(/^#/, '');
    const [vista, query] = limpio.split('?');
    if (vista) {
      onCambiarVista(vista as VistaActiva, query);
    }
  };

  const togglePinHerramienta = (h: HerramientaAMano) => {
    const favId = `tool-${h.id}`;
    const payload = {
      id: favId,
      tipo: 'herramienta' as const,
      titulo: h.titulo,
      subtitulo: h.subtitulo,
      rutaHash: h.query ? `#${h.vista}?${h.query}` : `#${h.vista}`,
    };
    const guardado = alternarFavorito(payload);
    if (guardado) {
      mostrarToast(`«${h.tituloCorto}» fijado en Favoritos`);
    } else {
      mostrarToast({
        mensaje: `«${h.tituloCorto}» quitado de Favoritos`,
        tipo: 'alerta',
        deshacer: () => {
          alternarFavorito(payload);
          mostrarToast('Herramienta fijada nuevamente');
        },
      });
    }
  };

  const toggleAccesoPersonalizado = (toolId: string) => {
    const existe = accesosIds.includes(toolId);
    let siguientes: string[];
    if (existe) {
      if (accesosIds.length <= 1) {
        mostrarToast({ mensaje: 'Mantén al menos un acceso rápido activo', tipo: 'alerta' });
        return;
      }
      siguientes = accesosIds.filter((id) => id !== toolId);
    } else {
      if (accesosIds.length >= 8) {
        mostrarToast({ mensaje: 'Máximo 8 accesos rápidos en la barra', tipo: 'alerta' });
        return;
      }
      siguientes = [...accesosIds, toolId];
    }
    const guardados = guardarAccesosRapidosIds(siguientes);
    setAccesosIds(guardados);
  };

  // Orden editorial: primeros 3 módulos insignia arriba (Calculadoras, Finanzas, Comida) y 4 abajo (Deportes, Ubicación, Organización, Viajes)
  const modulosInsignia: ModuloAManoId[] = ['calculadora', 'finanzas', 'comida'];
  const modulosExploracion: ModuloAManoId[] = ['deportes', 'ubicacion', 'organizacion', 'viajes'];
  const modulosParesMovil: ModuloAManoId[] = [
    'calculadora',
    'finanzas',
    'deportes',
    'comida',
    'ubicacion',
    'organizacion',
  ];

  return (
    <div className="space-y-4 md:space-y-7">
      {/* A + B + C: Escenario Superior (Compacto en móvil · Editorial espacioso en escritorio) */}
      <section aria-label="Centro de comandos A MANO" className="space-y-2.5 md:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 md:gap-4">
          <div className="space-y-1 md:space-y-1.5 min-w-0 max-w-2xl">
            <h1 className="text-[21px] sm:text-2xl md:text-3xl lg:text-[34px] font-black text-[#102A43] dark:text-[#F5F7FA] tracking-tight leading-[1.12]">
              Todo lo que necesitas, en un solo lugar.
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 md:gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs md:text-sm text-[#627D98] dark:text-[#8EA4BE]">
              <span>Acceso libre</span>
              <span aria-hidden="true">·</span>
              <span>Sin registro</span>
              <span aria-hidden="true">·</span>
              <OfflineStatusPill compacto />
            </div>
          </div>

          {/* Tasa BCV compacta en móvil (1 barra limpia) y destacada en escritorio */}
          <div className="w-full lg:w-auto inline-flex items-stretch self-start lg:self-auto rounded-xl md:rounded-2xl bg-[#F1F3F6] dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] overflow-hidden shrink-0 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                registrarUsoHerramientaPorId('fin-bcv');
                onCambiarVista('economia', 'tab=bcv');
              }}
              className="flex-1 min-w-0 min-h-[40px] md:min-h-[44px] px-2.5 md:px-3.5 py-1.5 md:py-2 text-left flex items-center gap-2 md:gap-2.5 hover:bg-white/70 dark:hover:bg-[#1B2F4A] transition"
            >
              <span className="w-7 h-7 md:w-8 md:h-8 rounded-lg md:rounded-xl bg-[#F5C928] text-[#102A43] flex items-center justify-center shrink-0">
                <IconTasasBcv className="w-3.5 h-3.5 md:w-4 md:h-4 amano-icon-mono" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] md:text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] leading-none truncate">
                  {tasasBcv.fecha ? `Referencia BCV · ${tasasBcv.fecha}` : 'Banco Central de Venezuela'}
                </div>
                <div className="text-xs md:text-sm font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums whitespace-nowrap truncate mt-0.5">
                  {tasasBcv.usd > 0 ? (
                    <>
                      USD Bs. {formatearTasaCorta(tasasBcv.usd)}
                      {tasasBcv.eur > 0 ? ` · EUR Bs. ${formatearTasaCorta(tasasBcv.eur)}` : ''}
                    </>
                  ) : (
                    'Consultar Tasas BCV en vivo'
                  )}
                </div>
              </div>
            </button>
            {tasasBcv.usd > 0 && (
              <button
                type="button"
                onClick={copiarTasaBcv}
                title="Copiar tasa BCV"
                aria-label="Copiar tasas USD y EUR BCV al portapapeles"
                className="min-h-[40px] min-w-[40px] md:min-h-[44px] md:min-w-[42px] px-2 md:px-2.5 border-l border-[#E2E7EE] dark:border-[#233854] text-[#1456A0] dark:text-[#63A4FF] hover:bg-white dark:hover:bg-[#1B2F4A] flex items-center justify-center transition shrink-0"
              >
                {copiadoBcv ? (
                  <IconCheck className="w-4 h-4 text-[#1456A0] dark:text-[#F5C928]" />
                ) : (
                  <IconCopiar className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Buscador Inteligente Protagonista */}
        <UnifiedSearchBar
          inputId="amano-home-search-input"
          onCambiarVista={onCambiarVista}
          onSeleccionarEstado={onSeleccionarEstado}
          tamano="hero"
          mostrarBotonEscaner
        />

        {/* Accesos Rápidos Personalizables: fila horizontal limpia en móvil + barra completa en escritorio */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div
            className="flex-1 min-w-0 flex items-center gap-1.5 md:gap-2 overflow-x-auto md:flex-wrap scrollbar-none pb-0.5"
            role="group"
            aria-label="Accesos rápidos personalizables"
          >
            {accesosRapidos.map((h) => {
              const esEscaner = h.id === 'com-nutricion';
              const esEmergencias = h.id === 'ubi-emergencias';
              const Icono = h.icono;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => abrirHerramienta(h)}
                  className={`min-h-[34px] md:min-h-[38px] px-2.5 md:px-3.5 py-1 md:py-1.5 rounded-xl border text-[11px] md:text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 ${
                    esEscaner
                      ? 'bg-[#1456A0] dark:bg-[#3979C9] border-transparent text-white amano-icon-on-accent shadow-2xs hover:bg-[#104684] dark:hover:bg-[#4C8CE0]'
                      : esEmergencias
                      ? 'bg-white dark:bg-[#14243A] border-[#D7263D]/30 dark:border-[#E34A59]/35 text-[#D7263D] dark:text-[#E34A59] hover:border-[#D7263D]'
                      : 'bg-white dark:bg-[#14243A] border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#3979C9]'
                  }`}
                >
                  <span
                    className={
                      esEscaner
                        ? ''
                        : esEmergencias
                        ? 'text-[#D7263D] dark:text-[#E34A59]'
                        : 'text-[#1456A0] dark:text-[#63A4FF]'
                    }
                  >
                    {esEscaner ? (
                      <IconEscaner className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                    ) : (
                      <Icono className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                    )}
                  </span>
                  <span>
                    {esEscaner ? (
                      <>
                        <span className="md:hidden">Escanear</span>
                        <span className="hidden md:inline">Escanear producto</span>
                      </>
                    ) : (
                      h.tituloCorto
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setModalPersonalizarAbierto(true)}
            aria-label="Personalizar accesos rápidos"
            title="Personalizar barra"
            className="min-h-[34px] min-w-[34px] md:min-h-0 md:min-w-0 px-2 md:px-0 rounded-xl md:rounded-none bg-[#F1F3F6] md:bg-transparent dark:bg-[#14243A] md:dark:bg-transparent border border-[#E2E7EE] md:border-transparent dark:border-[#233854] md:dark:border-transparent text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] md:hover:underline inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <IconAjustes className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Personalizar barra</span>
          </button>
        </div>
      </section>

      {/* D + E: Favoritos y Más Utilizadas (compacto horizontal en móvil · abierto en escritorio) */}
      <div className="pt-3.5 md:pt-5 border-t border-[#E2E7EE] dark:border-[#233854] space-y-3.5 md:space-y-5">
        <section aria-label="Favoritos de acceso inmediato" className="space-y-2 md:space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[13px] sm:text-sm md:text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
              Favoritos
            </h2>
            <button
              type="button"
              onClick={() => onCambiarVista('favoritos')}
              className="text-[11px] md:text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>{favoritos.length > 0 ? `Ver todos (${favoritos.length})` : 'Gestionar'}</span>
              <IconFlechaDerecha className="w-3 h-3 md:w-3.5 md:h-3.5" />
            </button>
          </div>

          {favoritos.length > 0 ? (
            <>
              {/* Móvil: carrusel compacto en una sola fila limpia */}
              <div className="flex md:hidden items-center gap-1.5 overflow-x-auto scrollbar-none snap-x pb-0.5">
                {favoritos.map((fav) => {
                  const colorKey = obtenerModuloColorDeFavorito(fav);
                  const estilo = MODULO_ESTILOS[colorKey];
                  const herr = resolverHerramientaDesdeFavorito(fav);
                  const IconoHerr = herr?.icono;
                  return (
                    <button
                      key={`mob-fav-${fav.id}`}
                      type="button"
                      onClick={() => abrirFavorito(fav)}
                      className="min-h-[36px] max-w-[170px] shrink-0 snap-start px-2.5 py-1.5 rounded-xl bg-[#F1F3F6]/85 dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] active:scale-[0.98] transition text-left inline-flex items-center gap-1.5"
                    >
                      <span className={`shrink-0 ${estilo.openIconClass}`}>
                        {IconoHerr ? (
                          <IconoHerr className="w-4 h-4" />
                        ) : colorKey !== 'favoritos' ? (
                          <ModuleRibbonIcon moduloId={colorKey} className="w-4 h-4" />
                        ) : (
                          <IconFavoritos className="w-4 h-4" filled />
                        )}
                      </span>
                      <span className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] truncate">
                        {herr ? herr.tituloCorto : fav.titulo}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Escritorio: tarjetas originales */}
              <div className="hidden md:flex items-stretch gap-2.5 overflow-x-auto scrollbar-none snap-x pb-1">
                {favoritos.map((fav) => {
                  const colorKey = obtenerModuloColorDeFavorito(fav);
                  const estilo = MODULO_ESTILOS[colorKey];
                  const herr = resolverHerramientaDesdeFavorito(fav);
                  const IconoHerr = herr?.icono;
                  return (
                    <button
                      key={fav.id}
                      type="button"
                      onClick={() => abrirFavorito(fav)}
                      className="min-w-[175px] max-w-[235px] shrink-0 snap-start px-3.5 py-2.5 rounded-2xl bg-[#F1F3F6]/70 dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#3979C9] transition-all duration-150 text-left flex items-center gap-2.5 group"
                    >
                      <span className={`shrink-0 ${estilo.openIconClass}`}>
                        {IconoHerr ? (
                          <IconoHerr className="w-5 h-5" />
                        ) : colorKey !== 'favoritos' ? (
                          <ModuleRibbonIcon moduloId={colorKey} className="w-5 h-5" />
                        ) : (
                          <IconFavoritos className="w-5 h-5" filled />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-black text-[#102A43] dark:text-[#F5F7FA] truncate leading-tight">
                          {herr ? herr.tituloCorto : fav.titulo}
                        </div>
                        <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] truncate">
                          {obtenerEtiquetaTipoFavorito(fav)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 md:gap-2 overflow-x-auto scrollbar-none pb-0.5">
              {SUGERENCIAS_PIN_INICIAL.map((id) => {
                const h = obtenerHerramientaPorId(id);
                if (!h) return null;
                return (
                  <button
                    key={`pin-sug-${h.id}`}
                    type="button"
                    onClick={() => togglePinHerramienta(h)}
                    className="min-h-[34px] md:min-h-[38px] px-2.5 md:px-3 py-1 md:py-1.5 rounded-xl bg-white dark:bg-[#14243A] border border-dashed border-[#CBD5E1] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#3979C9] text-[11px] md:text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                  >
                    <IconMas className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                    <span>Fijar {h.tituloCorto}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* E. Más Utilizadas: horizontal deslizable en móvil · fila editorial de 4 columnas en escritorio */}
        <section aria-label="Herramientas más utilizadas" className="space-y-2 md:space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[13px] sm:text-sm md:text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
              Más utilizadas
            </h2>
            <span className="text-[11px] md:text-xs text-[#627D98] dark:text-[#8EA4BE] shrink-0">
              Acceso directo
            </span>
          </div>

          {/* Móvil: fila horizontal deslizable de tarjetas compactas */}
          <div className="flex md:hidden items-stretch gap-2 overflow-x-auto scrollbar-none snap-x pb-0.5">
            {herramientasFrecuentes.map((h) => {
              const Icono = h.icono;
              const esFav = idsFavoritosSet.has(`tool-${h.id}`);
              const nombreModulo = obtenerModuloMeta(h.moduloId).nombreCorto;
              return (
                <div
                  key={`mob-freq-${h.id}`}
                  className="min-w-[156px] max-w-[178px] shrink-0 snap-start rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between gap-1 pl-2.5 pr-1 py-2"
                >
                  <button
                    type="button"
                    onClick={() => abrirHerramienta(h)}
                    className="min-w-0 flex-1 text-left flex items-center gap-2"
                  >
                    <Icono className="w-5 h-5 shrink-0 text-[#1456A0] dark:text-[#63A4FF]" />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] truncate leading-tight">
                        {h.tituloCorto}
                      </div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] truncate">
                        {nombreModulo}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePinHerramienta(h)}
                    aria-pressed={esFav}
                    aria-label={
                      esFav
                        ? `Quitar ${h.tituloCorto} de favoritos`
                        : `Fijar ${h.tituloCorto} en favoritos`
                    }
                    className={`min-h-[32px] min-w-[28px] rounded-lg flex items-center justify-center transition shrink-0 ${
                      esFav
                        ? 'text-[#1456A0] dark:text-[#F5C928]'
                        : 'text-[#8EA4BE] hover:text-[#1456A0] dark:hover:text-[#F5C928]'
                    }`}
                  >
                    <IconFavoritos className="w-3.5 h-3.5" filled={esFav} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Escritorio: composición abierta intacta */}
          <div className="hidden md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] divide-y sm:divide-y-0 sm:grid-flow-row overflow-hidden">
            {herramientasFrecuentes.map((h, idx) => {
              const Icono = h.icono;
              const esFav = idsFavoritosSet.has(`tool-${h.id}`);
              const nombreModulo = obtenerModuloMeta(h.moduloId).nombreCorto;

              return (
                <div
                  key={`freq-${h.id}`}
                  className={`min-w-0 flex items-center justify-between hover:bg-[#F1F3F6]/65 dark:hover:bg-[#1B2F4A]/55 transition-colors group ${
                    idx > 0 ? 'lg:border-l lg:border-[#E2E7EE] dark:lg:border-[#233854]' : ''
                  } ${idx >= 2 ? 'sm:border-t sm:border-[#E2E7EE] dark:sm:border-[#233854] lg:border-t-0' : ''} ${
                    idx % 2 === 1 ? 'sm:border-l sm:border-[#E2E7EE] dark:sm:border-[#233854]' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => abrirHerramienta(h)}
                    className="min-w-0 flex-1 px-4 py-3.5 text-left flex items-center gap-3"
                  >
                    <Icono className="w-6 h-6 shrink-0 text-[#1456A0] dark:text-[#63A4FF] transition-transform duration-150 group-hover:scale-105" />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] truncate leading-tight">
                        {h.tituloCorto}
                      </div>
                      <div className="text-xs text-[#627D98] dark:text-[#8EA4BE] truncate">
                        {nombreModulo} · {h.offline ? 'Offline' : 'En vivo'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePinHerramienta(h)}
                    aria-pressed={esFav}
                    aria-label={
                      esFav
                        ? `Quitar ${h.tituloCorto} de favoritos`
                        : `Fijar ${h.tituloCorto} en favoritos`
                    }
                    title={esFav ? 'Quitar de favoritos' : 'Fijar en favoritos'}
                    className={`min-h-[40px] min-w-[40px] mr-1.5 rounded-xl flex items-center justify-center transition shrink-0 ${
                      esFav
                        ? 'text-[#1456A0] dark:text-[#F5C928]'
                        : 'text-[#8EA4BE] hover:text-[#1456A0] dark:hover:text-[#F5C928]'
                    }`}
                  >
                    <IconFavoritos className="w-4 h-4" filled={esFav} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* F. Exploración de los 7 Módulos: 2 columnas compactas en móvil · Galería editorial intacta en escritorio */}
      <section aria-label="Explorar los 7 módulos de A MANO" className="space-y-2.5 md:space-y-3 pt-0.5 md:pt-1">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm md:text-lg font-black text-[#102A43] dark:text-[#F5F7FA]">
              <span className="md:hidden">Módulos A MANO</span>
              <span className="hidden md:inline">Siete módulos, un solo sistema</span>
            </h2>
            <p className="hidden md:block text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Entra al módulo completo o salta directo a la herramienta que necesitas.
            </p>
          </div>
          <span className="text-[11px] md:text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] tabular-nums shrink-0">
            {MODULOS_AMANO.length} módulos
          </span>
        </div>

        {/* MÓVIL (< 768px): Cuadrícula limpia de 2 columnas (6 módulos en pares + 7º Viajes a ancho completo) */}
        <div className="grid grid-cols-2 gap-2 md:hidden">
          {modulosParesMovil.map((modId) => {
            const mod = obtenerModuloMeta(modId);
            const tools = obtenerHerramientasPorModulo(modId);
            const esCalculadoras = modId === 'calculadora';
            const esFinanzas = modId === 'finanzas';

            return (
              <button
                key={`mob-mod-${mod.id}`}
                type="button"
                onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                className={`min-h-[84px] p-3 rounded-xl text-left flex flex-col justify-between gap-2 transition active:scale-[0.98] min-w-0 ${
                  esCalculadoras
                    ? 'bg-[#102A43] dark:bg-[#14243A] border border-[#102A43] dark:border-[#3979C9]/45 text-white shadow-2xs'
                    : esFinanzas
                    ? 'bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] border-t-[2.5px] border-t-[#F5C928] text-[#102A43] dark:text-[#F5F7FA]'
                    : 'bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <span
                    className={`shrink-0 ${
                      esCalculadoras
                        ? 'text-[#63A4FF] amano-icon-on-accent'
                        : 'text-[#1456A0] dark:text-[#63A4FF]'
                    }`}
                  >
                    <ModuleRibbonIcon moduloId={mod.id} className="w-6 h-6" />
                  </span>
                  <span
                    className={`text-[10px] font-bold tabular-nums shrink-0 ${
                      esCalculadoras
                        ? 'text-[#F5C928]'
                        : 'text-[#627D98] dark:text-[#8EA4BE]'
                    }`}
                  >
                    {tools.length} herr.
                  </span>
                </div>

                <div className="min-w-0 w-full">
                  <div
                    className={`text-[13px] font-black leading-tight truncate ${
                      esCalculadoras ? 'text-white' : 'text-[#102A43] dark:text-[#F5F7FA]'
                    }`}
                  >
                    {mod.nombreCorto}
                  </div>
                  <div
                    className={`text-[11px] leading-snug truncate mt-0.5 ${
                      esCalculadoras ? 'text-[#CBD5E1]' : 'text-[#627D98] dark:text-[#8EA4BE]'
                    }`}
                  >
                    {DESCRIPCION_MOVIL_MODULO[mod.id]}
                  </div>
                </div>
              </button>
            );
          })}

          {(() => {
            const viajesMod = obtenerModuloMeta('viajes');
            const viajesTools = obtenerHerramientasPorModulo('viajes');
            return (
              <button
                type="button"
                onClick={() => onCambiarVista(viajesMod.vistaPrincipal, viajesMod.queryPrincipal)}
                className="col-span-2 min-h-[60px] px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#F5C928]/[0.11] via-white to-white dark:from-[#F5C928]/[0.08] dark:via-[#14243A] dark:to-[#14243A] border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between gap-3 text-left transition active:scale-[0.99] min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[#1456A0] dark:text-[#63A4FF] shrink-0">
                    <ModuleRibbonIcon moduloId="viajes" className="w-6 h-6" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-black text-[#102A43] dark:text-[#F5F7FA] leading-tight truncate">
                      {viajesMod.nombreCorto}
                    </div>
                    <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] truncate">
                      {DESCRIPCION_MOVIL_MODULO.viajes}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-bold text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                  <span>{viajesTools.length} herr.</span>
                  <IconFlechaDerecha className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })()}
        </div>

        {/* ESCRITORIO (>= 768px): Galería Editorial completa preservada 100% */}
        <div className="hidden md:block space-y-3.5">
          {/* Nivel 1: 3 Módulos Insignia en 12 columnas (Calculadoras en Azul Profundo, Finanzas con acento Amarillo, Comida en Blanco limpio) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {modulosInsignia.map((modId) => {
              const mod = obtenerModuloMeta(modId);
              const tools = obtenerHerramientasPorModulo(modId);
              const esCalculadoras = modId === 'calculadora';
              const esFinanzas = modId === 'finanzas';

              return (
                <div
                  key={mod.id}
                  className={`lg:col-span-4 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-150 ${
                    esCalculadoras
                      ? 'bg-[#102A43] dark:bg-[#14243A] border border-[#102A43] dark:border-[#3979C9]/40 text-white shadow-sm'
                      : esFinanzas
                      ? 'bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] border-t-[3px] border-t-[#F5C928] dark:border-t-[#F5C928] text-[#102A43] dark:text-[#F5F7FA] shadow-2xs'
                      : 'bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] border-t-[3px] border-t-[#1456A0] dark:border-t-[#3979C9] text-[#102A43] dark:text-[#F5F7FA] shadow-2xs'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                        className="text-left group flex items-center gap-3 min-w-0"
                      >
                        <span
                          className={`shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                            esCalculadoras
                              ? 'text-[#63A4FF] amano-icon-on-accent'
                              : 'text-[#1456A0] dark:text-[#63A4FF]'
                          }`}
                        >
                          <ModuleRibbonIcon moduloId={mod.id} className="w-10 h-10" />
                        </span>
                        <div className="min-w-0">
                          <h3
                            className={`text-base sm:text-lg font-black leading-tight ${
                              esCalculadoras ? 'text-white' : 'text-[#102A43] dark:text-[#F5F7FA]'
                            }`}
                          >
                            {mod.nombreCorto}
                          </h3>
                          <span
                            className={`text-[11px] font-bold tabular-nums ${
                              esCalculadoras
                                ? 'text-[#F5C928]'
                                : 'text-[#627D98] dark:text-[#8EA4BE]'
                            }`}
                          >
                            {tools.length} herramientas
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                        aria-label={`Abrir módulo ${mod.nombreCorto}`}
                        className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 shrink-0 transition ${
                          esCalculadoras
                            ? 'bg-[#F5C928] text-[#102A43] hover:bg-[#fbd446] amano-icon-mono'
                            : 'text-[#1456A0] dark:text-[#63A4FF] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A]'
                        }`}
                      >
                        <span>Abrir</span>
                        <IconFlechaDerecha className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p
                      className={`text-xs leading-relaxed ${
                        esCalculadoras
                          ? 'text-[#CBD5E1]'
                          : 'text-[#334E68] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {DESCRIPCION_BREVE_MODULO[mod.id]}
                    </p>
                  </div>

                  {/* Accesos directos a herramientas clave sin pantalla intermedia */}
                  <div
                    className={`pt-3 border-t flex flex-wrap gap-1.5 ${
                      esCalculadoras
                        ? 'border-white/15'
                        : 'border-[#E2E7EE] dark:border-[#233854]'
                    }`}
                  >
                    {tools.slice(0, 4).map((t) => {
                      const ToolIcon = t.icono;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => abrirHerramienta(t)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                            esCalculadoras
                              ? 'bg-white/10 hover:bg-white/18 text-white amano-icon-on-accent'
                              : 'bg-[#F1F3F6] dark:bg-[#0D1726] hover:border-[#1456A0] border border-transparent text-[#102A43] dark:text-[#CBD5E1] hover:text-[#1456A0] dark:hover:text-[#63A4FF]'
                          }`}
                        >
                          <ToolIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.tituloCorto}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Nivel 2: Los otros 4 módulos en fila editorial arquitectónica con personalidad diferenciada */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
            {modulosExploracion.map((modId) => {
              const mod = obtenerModuloMeta(modId);
              const tools = obtenerHerramientasPorModulo(modId);
              const esUbicacion = modId === 'ubicacion';
              const esViajes = modId === 'viajes';

              return (
                <div
                  key={mod.id}
                  className={`lg:col-span-3 rounded-2xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] p-4 flex flex-col justify-between gap-3.5 shadow-2xs hover:border-[#1456A0] dark:hover:border-[#3979C9] transition-all duration-150 ${
                    esViajes
                      ? 'bg-gradient-to-b from-[#F5C928]/[0.07] to-transparent dark:from-[#F5C928]/[0.06]'
                      : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                        className="text-left group flex items-center gap-2.5 min-w-0"
                      >
                        <span className="text-[#1456A0] dark:text-[#63A4FF] shrink-0 transition-transform duration-150 group-hover:scale-105">
                          <ModuleRibbonIcon moduloId={mod.id} className="w-9 h-9" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-[#102A43] dark:text-[#F5F7FA] leading-tight truncate">
                            {mod.nombreCorto}
                          </h3>
                          <span className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                            {tools.length} herr.
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                        aria-label={`Abrir módulo ${mod.nombreCorto}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1456A0] dark:text-[#63A4FF] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] shrink-0 transition"
                      >
                        <IconFlechaDerecha className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
                      {DESCRIPCION_BREVE_MODULO[mod.id]}
                    </p>
                  </div>

                  {/* Enlaces rápidos directos al subconjunto clave de herramientas */}
                  <div className="pt-2.5 border-t border-[#E2E7EE] dark:border-[#233854] flex flex-wrap gap-1.5">
                    {tools.slice(0, 3).map((t) => {
                      const ToolIcon = t.icono;
                      const esAlerta = t.id === 'ubi-emergencias' || t.id === 'org-pulso';
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => abrirHerramienta(t)}
                          className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition ${
                            esAlerta
                              ? 'bg-[#D7263D]/8 dark:bg-[#E34A59]/16 text-[#D7263D] dark:text-[#E34A59] hover:bg-[#D7263D]/14'
                              : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] hover:text-[#1456A0] dark:hover:text-[#63A4FF]'
                          }`}
                        >
                          <ToolIcon className="w-3 h-3 shrink-0" />
                          <span>{t.tituloCorto}</span>
                        </button>
                      );
                    })}

                    {esUbicacion && !tools.slice(0, 3).some((t) => t.id === 'ubi-emergencias') && (
                      <button
                        type="button"
                        onClick={() => onCambiarVista('emergencias')}
                        className="min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap bg-[#D7263D]/8 dark:bg-[#E34A59]/16 text-[#D7263D] dark:text-[#E34A59] hover:bg-[#D7263D]/14 transition"
                      >
                        <IconEmergencias className="w-3 h-3 shrink-0" />
                        <span>911</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Modal para personalizar los accesos rápidos del Inicio */}
      <BottomSheetModal
        abierto={modalPersonalizarAbierto}
        onCerrar={() => setModalPersonalizarAbierto(false)}
        titulo="Personalizar accesos rápidos"
        subtitulo={`Elige hasta 8 herramientas visibles en tu barra superior (${accesosIds.length}/8)`}
        maxWidthClass="sm:max-w-xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E7EE] dark:border-[#233854]">
            <span className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Activa hasta 8 accesos y ordénalos como prefieras.
            </span>
            <button
              type="button"
              onClick={() => {
                const def = restablecerAccesosRapidos();
                setAccesosIds(def);
                mostrarToast('Accesos rápidos restablecidos');
              }}
              className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <IconReiniciar className="w-3.5 h-3.5" />
              <span>Restablecer ({ACCESOS_RAPIDOS_POR_DEFECTO.length})</span>
            </button>
          </div>

          {/* Orden actual editable */}
          <div className="space-y-2 p-3 rounded-2xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-[#102A43] dark:text-[#F5F7FA]">
                Orden en tu barra superior ({accesosRapidos.length}/8)
              </span>
              <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                Usa ↑ / ↓ para mover
              </span>
            </div>
            <div className="space-y-1.5">
              {accesosRapidos.map((h, idx) => {
                const Icono = h.icono;
                return (
                  <div
                    key={`ord-${h.id}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-black text-[#627D98] dark:text-[#8EA4BE] w-4 text-center tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <span className="shrink-0 text-[#1456A0] dark:text-[#63A4FF]">
                        <Icono className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] truncate">
                        {h.tituloCorto}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setAccesosIds(moverAccesoRapido(h.id, 'subir'))}
                        aria-label={`Subir ${h.tituloCorto}`}
                        className="w-8 h-8 rounded-lg border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-center text-[#334E68] dark:text-[#CBD5E1] hover:border-[#1456A0] dark:hover:border-[#3979C9] disabled:opacity-35"
                      >
                        <IconFlechaArriba className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === accesosRapidos.length - 1}
                        onClick={() => setAccesosIds(moverAccesoRapido(h.id, 'bajar'))}
                        aria-label={`Bajar ${h.tituloCorto}`}
                        className="w-8 h-8 rounded-lg border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-center text-[#334E68] dark:text-[#CBD5E1] hover:border-[#1456A0] dark:hover:border-[#3979C9] disabled:opacity-35"
                      >
                        <IconFlechaAbajo className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={accesosRapidos.length <= 1}
                        onClick={() => toggleAccesoPersonalizado(h.id)}
                        aria-label={`Quitar ${h.tituloCorto}`}
                        className="w-8 h-8 rounded-lg border border-transparent flex items-center justify-center text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] disabled:opacity-35"
                      >
                        <IconCerrar className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            {MODULOS_AMANO.map((mod) => {
              const lista = obtenerHerramientasPorModulo(mod.id);
              return (
                <div key={`cust-${mod.id}`} className="space-y-1.5">
                  <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                    <span className="text-[#1456A0] dark:text-[#63A4FF]">
                      <ModuleRibbonIcon moduloId={mod.id} className="w-4 h-4" />
                    </span>
                    <span>{mod.nombreCorto}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {lista.map((h) => {
                      const activa = accesosIds.includes(h.id);
                      const Icono = h.icono;
                      return (
                        <button
                          key={`opt-${h.id}`}
                          type="button"
                          onClick={() => toggleAccesoPersonalizado(h.id)}
                          aria-pressed={activa}
                          className={`min-h-[42px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                            activa
                              ? 'bg-[#1456A0]/8 dark:bg-[#3979C9]/18 border-[#1456A0] dark:border-[#3979C9] text-[#102A43] dark:text-[#F5F7FA]'
                              : 'bg-white dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] text-[#334E68] dark:text-[#CBD5E1] hover:border-[#1456A0]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[#1456A0] dark:text-[#63A4FF]">
                              <Icono className="w-4 h-4 shrink-0" />
                            </span>
                            <span className="text-xs font-bold truncate">{h.tituloCorto}</span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                              activa
                                ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white amano-icon-on-accent'
                                : 'border border-[#CBD5E1] dark:border-[#233854]'
                            }`}
                          >
                            {activa && <IconCheck className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheetModal>
    </div>
  );
};
