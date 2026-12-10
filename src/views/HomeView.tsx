/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Inicio A MANO — Centro Inteligente de Herramientas (Fase 1).
 * Sistema visual unificado: Tipografía Overlock + Bosque (#263B2B), Oliva (#718653),
 * Verde Claro (#B7C77A), Marfil (#F5F1E5) y Azul Petróleo (#173F46).
 * - A. Encabezado compacto con identidad clara y tasa BCV en vivo
 * - B. Buscador central inteligente (herramientas, módulos, acciones e información)
 * - C. Accesos rápidos personalizables y compactos
 * - D. Favoritos en franja horizontal de acceso inmediato
 * - E. Herramientas más utilizadas en formato compacto
 * - F. Exploración por módulos en galería de iconos reconocibles y descripción breve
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
  IconEscaner,
  IconFavoritos,
  IconFlechaAbajo,
  IconFlechaArriba,
  IconFlechaDerecha,
  IconMas,
  IconReiniciar,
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
  calculadora: 'Científica, conversor total, vuelto mixto, IVA e ISLR',
  finanzas: 'Tasas BCV en vivo, Pago Móvil QR, P2P y calendario',
  deportes: 'LVBP, marcadores en vivo y cronómetro HIIT',
  comida: 'Escáner nutricional, recetas y lista de compras',
  ubicacion: 'GPS y distancias, mapa VE, directorio y 911',
  organizacion: 'Notas rápidas, docs PDF, trámites, cédula y Pulso VE',
  viajes: 'Asistente del conductor, rutas, hoteles y patrimonio',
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

    const resultado: HerramientaAMano[] = [];
    const incluidas = new Set<string>();
    const rutasIncluidas = new Set<string>();

    const intentarAgregar = (h: HerramientaAMano, evitarFavoritas: boolean) => {
      const rutaClave = `${h.vista}:${h.query || ''}`;
      if (incluidas.has(h.id) || rutasIncluidas.has(rutaClave)) return;
      if (evitarFavoritas && favoritasToolIds.has(h.id)) return;
      incluidas.add(h.id);
      rutasIncluidas.add(rutaClave);
      resultado.push(h);
    };

    for (const h of masUsadas) {
      if (resultado.length >= 4) break;
      intentarAgregar(h, true);
    }

    for (const h of obtenerSugeridasPorDefecto()) {
      if (resultado.length >= 4) break;
      intentarAgregar(h, true);
    }

    if (resultado.length < 4) {
      for (const h of HERRAMIENTAS_AMANO) {
        if (resultado.length >= 4) break;
        intentarAgregar(h, false);
      }
    }

    return resultado;
  }, [masUsadas, favoritos]);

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

  return (
    <div className="space-y-6">
      {/* A + B + C: Centro Inteligente Superior (Encabezado compacto + Buscador + Accesos rápidos personalizables) */}
      <section
        aria-label="Centro de comandos A MANO"
        className="rounded-3xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] p-4 sm:p-5 shadow-xs space-y-4"
      >
        {/* A. Encabezado compacto con identidad clara y tasa BCV en vivo */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl sm:text-[26px] font-black text-[#263B2B] dark:text-[#F5F1E5] tracking-tight leading-snug">
              Todo lo que necesitas, en un solo lugar.
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              <span>Acceso libre</span>
              <span aria-hidden="true">·</span>
              <span>Sin registro</span>
              <span aria-hidden="true">·</span>
              <OfflineStatusPill compacto />
            </div>
          </div>

          {/* Tasa BCV compacta de acceso en 1 toque */}
          <div className="inline-flex items-center self-start lg:self-auto rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => {
                registrarUsoHerramientaPorId('fin-bcv');
                onCambiarVista('economia', 'tab=bcv');
              }}
              className="min-h-[38px] px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#E2DDD0]/50 dark:hover:bg-[#213326] transition"
            >
              <span className="text-[#263B2B] dark:text-[#F5F1E5]">
                <ModuleRibbonIcon moduloId="finanzas" className="w-4 h-4 shrink-0" />
              </span>
              <span className="text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums whitespace-nowrap">
                {tasasBcv.usd > 0 ? (
                  <>
                    BCV $ {formatearTasaCorta(tasasBcv.usd)}
                    {tasasBcv.eur > 0 ? ` · € ${formatearTasaCorta(tasasBcv.eur)}` : ''}
                  </>
                ) : (
                  'Tasas BCV en vivo'
                )}
              </span>
              {tasasBcv.fecha && (
                <span className="hidden sm:inline text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                  ({tasasBcv.fecha})
                </span>
              )}
            </button>
            {tasasBcv.usd > 0 && (
              <button
                type="button"
                onClick={copiarTasaBcv}
                title="Copiar tasa BCV"
                aria-label="Copiar tasas USD y EUR BCV al portapapeles"
                className="min-h-[38px] min-w-[38px] px-2 border-l border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#D7D2C2] hover:bg-[#718653]/15 hover:text-[#263B2B] dark:hover:text-[#B7C77A] flex items-center justify-center transition"
              >
                {copiadoBcv ? (
                  <IconCheck className="w-3.5 h-3.5 text-[#718653] dark:text-[#B7C77A]" />
                ) : (
                  <IconCopiar className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* B. Buscador central más inteligente */}
        <UnifiedSearchBar
          inputId="amano-home-search-input"
          onCambiarVista={onCambiarVista}
          onSeleccionarEstado={onSeleccionarEstado}
          tamano="compact"
          mostrarBotonEscaner
        />

        {/* C. Accesos rápidos personalizables y compactos */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
              Accesos rápidos
            </span>
            <button
              type="button"
              onClick={() => setModalPersonalizarAbierto(true)}
              className="text-[11px] font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <IconAjustes className="w-3.5 h-3.5" />
              <span>Personalizar</span>
            </button>
          </div>

          <div
            className="flex items-center gap-2 overflow-x-auto sm:flex-wrap scrollbar-none pb-0.5"
            role="group"
            aria-label="Accesos rápidos personalizables"
          >
            {accesosRapidos.map((h) => {
              const esEscaner = h.id === 'com-nutricion';
              const Icono = h.icono;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => abrirHerramienta(h)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-150 ${
                    esEscaner
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] border-transparent text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent shadow-2xs hover:opacity-92'
                      : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                  }`}
                >
                  <span className={esEscaner ? '' : 'text-[#263B2B] dark:text-[#F5F1E5]'}>
                    {esEscaner ? (
                      <IconEscaner className="w-4 h-4 shrink-0" />
                    ) : (
                      <Icono className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </span>
                  <span>{esEscaner ? 'Escanear producto' : h.tituloCorto}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. Favoritos en una sección horizontal de acceso inmediato */}
      <section aria-label="Favoritos de acceso inmediato" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
            Favoritos
          </h2>
          <button
            type="button"
            onClick={() => onCambiarVista('favoritos')}
            className="text-xs font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>{favoritos.length > 0 ? `Ver todos (${favoritos.length})` : 'Gestionar'}</span>
            <IconFlechaDerecha className="w-3.5 h-3.5" />
          </button>
        </div>

        {favoritos.length > 0 ? (
          <div className="flex items-stretch gap-2.5 overflow-x-auto scrollbar-none snap-x pb-1">
            {favoritos.map((fav) => {
              const colorKey = obtenerModuloColorDeFavorito(fav);
              const estilo = MODULO_ESTILOS[colorKey];
              const herr = resolverHerramientaDesdeFavorito(fav);
              const IconoHerr = herr?.icono;
              return (
                <div
                  key={fav.id}
                  className="min-w-[172px] max-w-[225px] shrink-0 snap-start rounded-2xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] transition-all duration-150 flex items-center overflow-hidden shadow-2xs group"
                >
                  <button
                    type="button"
                    onClick={() => abrirFavorito(fav)}
                    className="min-w-0 flex-1 p-3 text-left flex items-center gap-2.5"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${estilo.badgeClass}`}
                    >
                      {IconoHerr ? (
                        <IconoHerr className="w-4 h-4" />
                      ) : colorKey !== 'favoritos' ? (
                        <ModuleRibbonIcon moduloId={colorKey} className="w-5 h-5" />
                      ) : (
                        <IconFavoritos className="w-4 h-4" filled />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] truncate leading-tight">
                        {herr ? herr.tituloCorto : fav.titulo}
                      </div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] truncate">
                        {obtenerEtiquetaTipoFavorito(fav)}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
            {SUGERENCIAS_PIN_INICIAL.map((id) => {
              const h = obtenerHerramientaPorId(id);
              if (!h) return null;
              return (
                <button
                  key={`pin-sug-${h.id}`}
                  type="button"
                  onClick={() => togglePinHerramienta(h)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A291E] border border-dashed border-[#C7BFA9] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                >
                  <IconMas className="w-3.5 h-3.5 text-[#718653] dark:text-[#B7C77A]" />
                  <span>Fijar {h.tituloCorto}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* E. Herramientas más utilizadas en formato compacto */}
      <section aria-label="Herramientas más utilizadas" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
            Más utilizadas
          </h2>
          <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] shrink-0">
            Acceso directo
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {herramientasFrecuentes.map((h) => {
            const estilo = MODULO_ESTILOS[h.moduloId];
            const Icono = h.icono;
            const esFav = idsFavoritosSet.has(`tool-${h.id}`);
            const nombreModulo = obtenerModuloMeta(h.moduloId).nombreCorto;

            return (
              <div
                key={`freq-${h.id}`}
                className="min-w-0 rounded-2xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] shadow-2xs hover:shadow-sm transition-all duration-150 flex items-center overflow-hidden group"
              >
                <button
                  type="button"
                  onClick={() => abrirHerramienta(h)}
                  className="min-w-0 flex-1 p-3 text-left flex items-center gap-3"
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${estilo.badgeClass}`}
                  >
                    <Icono className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] truncate leading-tight">
                      {h.tituloCorto}
                    </div>
                    <div className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] truncate">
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
                      ? 'text-[#718653] dark:text-[#B7C77A]'
                      : 'text-[#8C9889] hover:text-[#718653] dark:hover:text-[#B7C77A] hover:bg-[#F5F1E5] dark:hover:bg-[#213326]'
                  }`}
                >
                  <IconFavoritos className="w-4 h-4" filled={esFav} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* F. Exploración por módulos mediante galería de iconos reconocibles y descripción breve */}
      <section aria-label="Explorar por módulo" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
            Explorar por módulo
          </h2>
          <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums shrink-0">
            {MODULOS_AMANO.length} módulos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {MODULOS_AMANO.map((mod) => {
            const cantidad = obtenerHerramientasPorModulo(mod.id).length;
            const estilo = MODULO_ESTILOS[mod.id];

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                className="min-w-0 w-full p-3.5 rounded-2xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] shadow-2xs hover:shadow-sm hover:-translate-y-0.5 hover:border-[#718653] dark:hover:border-[#B7C77A] transition-all duration-150 flex items-start gap-3 text-left group"
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${estilo.badgeClass}`}
                >
                  <ModuleRibbonIcon moduloId={mod.id} className="w-6 h-6" />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-sm sm:text-[15px] font-black text-[#263B2B] dark:text-[#F5F1E5] leading-tight truncate">
                      {mod.nombreCorto}
                    </span>
                    <span className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums shrink-0">
                      {cantidad}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] leading-snug line-clamp-2">
                    {DESCRIPCION_BREVE_MODULO[mod.id]}
                  </p>
                </div>
              </button>
            );
          })}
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
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2DDD0] dark:border-[#2F4736]">
            <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Activa hasta 8 accesos y ordénalos como prefieras.
            </span>
            <button
              type="button"
              onClick={() => {
                const def = restablecerAccesosRapidos();
                setAccesosIds(def);
                mostrarToast('Accesos rápidos restablecidos');
              }}
              className="text-xs font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <IconReiniciar className="w-3.5 h-3.5" />
              <span>Restablecer ({ACCESOS_RAPIDOS_POR_DEFECTO.length})</span>
            </button>
          </div>

          {/* Orden actual editable */}
          <div className="space-y-2 p-3 rounded-2xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Orden en tu barra superior ({accesosRapidos.length}/8)
              </span>
              <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                Usa ↑ / ↓ para mover
              </span>
            </div>
            <div className="space-y-1.5">
              {accesosRapidos.map((h, idx) => {
                const Icono = h.icono;
                return (
                  <div
                    key={`ord-${h.id}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-black text-[#5C6E5F] dark:text-[#A3B09A] w-4 text-center tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <span className="shrink-0 text-[#263B2B] dark:text-[#F5F1E5]">
                        <Icono className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] truncate">
                        {h.tituloCorto}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setAccesosIds(moverAccesoRapido(h.id, 'subir'))}
                        aria-label={`Subir ${h.tituloCorto}`}
                        className="w-8 h-8 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center text-[#3E5343] dark:text-[#D7D2C2] hover:border-[#718653] dark:hover:border-[#B7C77A] disabled:opacity-35"
                      >
                        <IconFlechaArriba className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === accesosRapidos.length - 1}
                        onClick={() => setAccesosIds(moverAccesoRapido(h.id, 'bajar'))}
                        aria-label={`Bajar ${h.tituloCorto}`}
                        className="w-8 h-8 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center text-[#3E5343] dark:text-[#D7D2C2] hover:border-[#718653] dark:hover:border-[#B7C77A] disabled:opacity-35"
                      >
                        <IconFlechaAbajo className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={accesosRapidos.length <= 1}
                        onClick={() => toggleAccesoPersonalizado(h.id)}
                        aria-label={`Quitar ${h.tituloCorto}`}
                        className="w-8 h-8 rounded-lg border border-transparent flex items-center justify-center text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#9E3B33] dark:hover:text-[#EB8B83] disabled:opacity-35"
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
                  <div className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-2">
                    <span className="text-[#263B2B] dark:text-[#F5F1E5]">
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
                              ? 'bg-[#F5F1E5] dark:bg-[#B7C77A]/18 border-[#718653] dark:border-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5]'
                              : 'bg-white dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#3E5343] dark:text-[#D7D2C2] hover:border-[#718653]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[#263B2B] dark:text-[#F5F1E5]">
                              <Icono className="w-4 h-4 shrink-0" />
                            </span>
                            <span className="text-xs font-bold truncate">{h.tituloCorto}</span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                              activa
                                ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent'
                                : 'border border-[#C7BFA9] dark:border-[#2F4736]'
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
