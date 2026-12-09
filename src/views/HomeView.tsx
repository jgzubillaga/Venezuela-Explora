/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Inicio A MANO — Sistema Visual "Grafito & Cobalto".
 * - Buscador inteligente directo arriba con chips de acceso instantáneo (incluido Escanear producto)
 * - Sección "Más usados" priorizada arriba con widget BCV en vivo + iconos unificados
 * - Cuadrícula de los 7 módulos reales con iconos en contenedores cromáticos suaves (48×48px)
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  ScanBarcode,
  Star,
} from 'lucide-react';
import { ConsultaCedulaResultado, UsuarioActual } from '../types';
import {
  HERRAMIENTAS_AMANO,
  HerramientaAMano,
  MODULOS_AMANO,
  ModuloAManoId,
  VistaActiva,
  obtenerHerramientasPorModulo,
  obtenerModuloMeta,
} from '../config/toolRegistry';
import {
  ClaveCromaticaModulo,
  MODULO_ESTILOS,
  ModuleRibbonIcon,
} from '../components/brand/AManoIcons';
import { UnifiedSearchBar } from '../components/UnifiedSearchBar';
import { OfflineStatusPill } from '../components/ui/DesignSystem';
import { mostrarToast } from '../components/ui/ToastProvider';
import {
  ItemFavorito,
  guardarTasasOffline,
  obtenerFavoritos,
  obtenerTasasOffline,
  suscribirFavoritos,
} from '../services/favoritosService';
import {
  obtenerHerramientasRecientes,
  registrarUsoHerramientaPorId,
  suscribirRecientes,
} from '../services/recientesService';

interface HomeViewProps {
  usuario: UsuarioActual;
  modoPruebas: boolean;
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
  onSeleccionarEstado: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
  onAbrirCedulaCompleta?: (resultado: ConsultaCedulaResultado) => void;
}

interface AccionPrioritaria {
  id: string;
  titulo: string;
  detalle: string;
  vista: VistaActiva;
  query?: string;
  herramientaId?: string;
  moduloColor: ClaveCromaticaModulo;
  esFijada?: boolean;
  esBcv?: boolean;
}

interface ChipAccesoRapido {
  id: string;
  etiqueta: string;
  vista: VistaActiva;
  query?: string;
  herramientaId?: string;
  moduloColor: ClaveCromaticaModulo;
  esEscaner?: boolean;
  esBcv?: boolean;
}

const CHIPS_ACCESO_RAPIDO: ChipAccesoRapido[] = [
  {
    id: 'chip-escaner',
    etiqueta: 'Escanear producto',
    vista: 'comida',
    query: 'tab=nutricion&escaner=1',
    herramientaId: 'com-nutricion',
    moduloColor: 'comida',
    esEscaner: true,
  },
  {
    id: 'chip-bcv',
    etiqueta: 'Tasa BCV',
    vista: 'economia',
    query: 'tab=bcv',
    herramientaId: 'fin-bcv',
    moduloColor: 'finanzas',
    esBcv: true,
  },
  {
    id: 'chip-calc',
    etiqueta: 'Calculadora rápida',
    vista: 'calculadora',
    query: 'tab=cientifica',
    herramientaId: 'calc-cientifica',
    moduloColor: 'calculadora',
  },
  {
    id: 'chip-favoritos',
    etiqueta: 'Favoritos',
    vista: 'favoritos',
    moduloColor: 'favoritos',
  },
  {
    id: 'chip-emergencias',
    etiqueta: 'Emergencias 911',
    vista: 'emergencias',
    herramientaId: 'ubi-emergencias',
    moduloColor: 'ubicacion',
  },
];

const ACCIONES_BASE_PRIORITARIAS: AccionPrioritaria[] = [
  {
    id: 'top-bcv',
    titulo: 'Tasas BCV',
    detalle: 'Finanzas · Disponible offline',
    vista: 'economia',
    query: 'tab=bcv',
    herramientaId: 'fin-bcv',
    moduloColor: 'finanzas',
    esBcv: true,
  },
  {
    id: 'top-calculadora',
    titulo: 'Calculadoras',
    detalle: 'Calculadoras · Disponible offline',
    vista: 'calculadora',
    query: 'tab=cientifica',
    herramientaId: 'calc-cientifica',
    moduloColor: 'calculadora',
  },
  {
    id: 'top-deportes',
    titulo: 'Deportes LVBP',
    detalle: 'Deportes',
    vista: 'deportes',
    query: 'tab=marcadores',
    herramientaId: 'dep-marcadores',
    moduloColor: 'deportes',
  },
  {
    id: 'top-notas',
    titulo: 'Notas y Tareas',
    detalle: 'Organización · Disponible offline',
    vista: 'notas',
    herramientaId: 'org-notas',
    moduloColor: 'organizacion',
  },
];

const RESUMEN_CORTO_MODULO: Record<ModuloAManoId, string> = {
  calculadora: 'Científica · Conversor · IVA',
  finanzas: 'BCV · Pago Móvil',
  deportes: 'LVBP · en vivo',
  comida: 'Escáner · Recetas · Lista',
  ubicacion: 'GPS · mapa VE',
  organizacion: 'Notas · trámites',
  viajes: 'Rutas · hoteles',
};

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

const BotonCopiarBcv: React.FC<{
  copiado: boolean;
  onClick: (e: React.MouseEvent) => void;
  variante: 'chip' | 'tarjeta';
}> = ({ copiado, onClick, variante }) => (
  <button
    type="button"
    onClick={onClick}
    title="Copiar tasa BCV"
    aria-label="Copiar tasas USD y EUR BCV al portapapeles"
    className={
      variante === 'chip'
        ? 'h-full min-w-[34px] px-2 border-l border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#10B981]/15 hover:text-[#059669] dark:hover:text-[#34D399] flex items-center justify-center transition'
        : 'min-h-[34px] min-w-[34px] px-2 mr-3 rounded-xl bg-[#10B981]/12 hover:bg-[#10B981]/22 text-[#059669] dark:text-[#34D399] inline-flex items-center justify-center text-[11px] font-black transition active:scale-95 shrink-0'
    }
  >
    {copiado ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
  </button>
);

export const HomeView: React.FC<HomeViewProps> = ({
  onCambiarVista,
  onSeleccionarEstado,
}) => {
  const [favoritos, setFavoritos] = useState<ItemFavorito[]>(() => obtenerFavoritos());
  const [recientes, setRecientes] = useState<HerramientaAMano[]>(() =>
    obtenerHerramientasRecientes()
  );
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
    const unsubRec = suscribirRecientes(() => setRecientes(obtenerHerramientasRecientes()));
    return () => {
      unsubFav();
      unsubRec();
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

  // Combina herramientas fijadas (favoritos) + recientes + esenciales diarios sin duplicados
  const accionesPrioritarias = useMemo<AccionPrioritaria[]>(() => {
    const resultado: AccionPrioritaria[] = [];
    const idsIncluidos = new Set<string>();
    const rutasIncluidas = new Set<string>();

    const yaIncluida = (herramientaId: string | undefined, vista: VistaActiva, query?: string) => {
      const rutaClave = `${vista}:${query || ''}`;
      if (rutasIncluidas.has(rutaClave)) return true;
      if (herramientaId && idsIncluidos.has(herramientaId)) return true;
      return false;
    };

    const agregarAccion = (accion: AccionPrioritaria) => {
      resultado.push(accion);
      rutasIncluidas.add(`${accion.vista}:${accion.query || ''}`);
      if (accion.herramientaId) {
        idsIncluidos.add(accion.herramientaId);
      }
    };

    // 1. Herramientas fijadas con estrella por el usuario
    const herramientasFijadas = favoritos
      .filter((f) => f.tipo === 'herramienta' || f.id.startsWith('tool-'))
      .map(resolverHerramientaDesdeFavorito)
      .filter((h): h is HerramientaAMano => h !== null);

    for (const h of herramientasFijadas) {
      if (yaIncluida(h.id, h.vista, h.query)) continue;
      const nombreModulo = obtenerModuloMeta(h.moduloId).nombreCorto;
      agregarAccion({
        id: `pin-${h.id}`,
        titulo: h.tituloCorto,
        detalle: h.offline ? `${nombreModulo} · Offline` : nombreModulo,
        vista: h.vista,
        query: h.query,
        herramientaId: h.id,
        moduloColor: h.moduloId,
        esFijada: true,
        esBcv: h.id === 'fin-bcv',
      });
    }

    // 2. Recientes del usuario (hasta completar 4)
    for (const h of recientes) {
      if (resultado.length >= 4) break;
      if (yaIncluida(h.id, h.vista, h.query)) continue;
      const nombreModulo = obtenerModuloMeta(h.moduloId).nombreCorto;
      agregarAccion({
        id: `rec-${h.id}`,
        titulo: h.tituloCorto,
        detalle: h.offline ? `${nombreModulo} · Offline` : nombreModulo,
        vista: h.vista,
        query: h.query,
        herramientaId: h.id,
        moduloColor: h.moduloId,
        esBcv: h.id === 'fin-bcv',
      });
    }

    // 3. Base prioritaria (Tasas BCV y herramientas esenciales si hay espacio)
    for (const base of ACCIONES_BASE_PRIORITARIAS) {
      if (resultado.length >= 4) break;
      if (yaIncluida(base.herramientaId, base.vista, base.query)) continue;
      agregarAccion(base);
    }

    return resultado;
  }, [favoritos, recientes]);

  const tieneFijadas = useMemo(
    () => accionesPrioritarias.some((a) => a.esFijada),
    [accionesPrioritarias]
  );

  const abrirAccionPrioritaria = (acc: AccionPrioritaria) => {
    if (acc.herramientaId) {
      registrarUsoHerramientaPorId(acc.herramientaId);
    }
    onCambiarVista(acc.vista, acc.query);
  };

  const abrirChip = (chip: ChipAccesoRapido) => {
    if (chip.herramientaId) {
      registrarUsoHerramientaPorId(chip.herramientaId);
    }
    onCambiarVista(chip.vista, chip.query);
  };

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* Encabezado con respiro + Indicador Offline + Buscador inteligente + Chips de acceso instantáneo */}
      <section className="pt-1 sm:pt-2 space-y-4" aria-label="Búsqueda rápida">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-6">
          <h1 className="text-2xl sm:text-[28px] font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-snug">
            Todo lo que necesitas, en un solo lugar.
          </h1>
          <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pb-0.5">
            <OfflineStatusPill compacto />
            <span className="text-xs sm:text-[13px] font-bold text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
              Acceso libre · Sin registro
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <UnifiedSearchBar
            inputId="amano-home-search-input"
            onCambiarVista={onCambiarVista}
            onSeleccionarEstado={onSeleccionarEstado}
            tamano="compact"
            mostrarBotonEscaner
          />

          {/* Chips clicables de acceso instantáneo */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Accesos instantáneos"
          >
            {CHIPS_ACCESO_RAPIDO.map((chip) => {
              const estiloChip = MODULO_ESTILOS[chip.moduloColor];
              const esEscaner = Boolean(chip.esEscaner);
              const esBcvConDatos = Boolean(chip.esBcv && tasasBcv.usd > 0);

              if (esBcvConDatos) {
                return (
                  <div
                    key={chip.id}
                    title={tasasBcv.fecha ? `Tasa BCV (${tasasBcv.fecha})` : 'Tasa BCV vigente'}
                    className="min-h-[38px] sm:min-h-[36px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#10B981]/60 transition-all duration-200 inline-flex items-center overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => abrirChip(chip)}
                      className="h-full pl-3 pr-2 py-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#10B981] dark:hover:text-[#34D399] inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums"
                    >
                      <span className={estiloChip.textClass}>
                        <ModuleRibbonIcon moduloId="finanzas" className="w-3.5 h-3.5 shrink-0" />
                      </span>
                      <span>
                        BCV ${formatearTasaCorta(tasasBcv.usd)}
                        {tasasBcv.eur > 0 ? ` · €${formatearTasaCorta(tasasBcv.eur)}` : ''}
                      </span>
                    </button>
                    <BotonCopiarBcv copiado={copiadoBcv} onClick={copiarTasaBcv} variante="chip" />
                  </div>
                );
              }

              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => abrirChip(chip)}
                  className={`min-h-[38px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl border text-xs font-bold active:scale-[0.98] transition-all duration-200 inline-flex items-center gap-1.5 whitespace-nowrap group ${
                    esEscaner
                      ? 'bg-[#F59E0B]/12 dark:bg-[#F59E0B]/16 border-[#F59E0B]/35 text-[#B45309] dark:text-[#FBBF24] hover:bg-[#F59E0B]/20 dark:hover:bg-[#F59E0B]/24 hover:border-[#F59E0B]'
                      : 'bg-[#F1F5F9] dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#3B82F6]/16 hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA]'
                  }`}
                >
                  <span
                    className={
                      esEscaner
                        ? 'text-[#F59E0B] dark:text-[#FBBF24]'
                        : `${estiloChip.textClass} group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors`
                    }
                  >
                    {esEscaner ? (
                      <ScanBarcode className="w-3.5 h-3.5 shrink-0" />
                    ) : chip.moduloColor === 'favoritos' ? (
                      <Star className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ModuleRibbonIcon moduloId={chip.moduloColor} className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </span>
                  <span>{chip.etiqueta}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1. PRIORIDAD ARRIBA: Más usados y favoritos con widget vivo BCV + iconos unificados */}
      <section aria-label="Acciones más usadas y favoritas" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC]">
            {tieneFijadas
              ? 'Más usados y favoritos'
              : recientes.length > 0
              ? 'Más usados y recientes'
              : 'Más usados'}
          </h2>
          <span className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] shrink-0">
            Acceso en 1 toque
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {accionesPrioritarias.map((acc) => {
            const estilo = MODULO_ESTILOS[acc.moduloColor];
            const mostrarWidgetBcv = Boolean(acc.esBcv && tasasBcv.usd > 0);

            return (
              <div
                key={acc.id}
                className="min-w-0 w-full min-h-[84px] sm:min-h-[88px] rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition-all duration-200 flex items-center group overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => abrirAccionPrioritaria(acc)}
                  className="min-w-0 flex-1 h-full p-4 text-left flex items-center gap-3.5 active:scale-[0.99] transition-transform"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${estilo.badgeClass}`}
                  >
                    {acc.moduloColor === 'favoritos' ? (
                      <Star className={`w-6 h-6 ${favoritos.length > 0 ? 'fill-current' : ''}`} />
                    ) : (
                      <ModuleRibbonIcon moduloId={acc.moduloColor} className="w-7 h-7" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-sm sm:text-[15px] font-black text-[#0F172A] dark:text-[#F8FAFC] truncate leading-tight inline-flex items-center gap-1">
                        <span className="truncate">{acc.titulo}</span>
                        {acc.esFijada && (
                          <Star
                            className="w-3.5 h-3.5 text-[#EAB308] fill-current shrink-0"
                            aria-label="Fijado en favoritos"
                          />
                        )}
                      </span>
                      {!mostrarWidgetBcv && (
                        <ArrowUpRight
                          aria-hidden="true"
                          className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] shrink-0 transition-colors"
                        />
                      )}
                    </div>

                    {mostrarWidgetBcv ? (
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-black text-[#059669] dark:text-[#34D399] truncate tabular-nums">
                          $ {formatearTasaCorta(tasasBcv.usd)}
                          {tasasBcv.eur > 0 ? ` · € ${formatearTasaCorta(tasasBcv.eur)}` : ' Bs.'}
                        </p>
                        {tasasBcv.fecha && (
                          <p className="text-[10px] font-bold text-[#64748B] dark:text-[#94A3B8] truncate tabular-nums">
                            Act. {tasasBcv.fecha}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8] truncate">
                        {acc.detalle}
                      </p>
                    )}
                  </div>
                </button>

                {mostrarWidgetBcv && (
                  <BotonCopiarBcv copiado={copiadoBcv} onClick={copiarTasaBcv} variante="tarjeta" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. TODOS LOS MÓDULOS: Exactamente los 7 módulos temáticos reales */}
      <section aria-label="Todos los módulos A MANO" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC]">
            Explorar por módulo
          </h2>
          <span className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
            {MODULOS_AMANO.length} módulos
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {MODULOS_AMANO.map((mod) => {
            const cantidad = obtenerHerramientasPorModulo(mod.id).length;
            const estilo = MODULO_ESTILOS[mod.id];
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal)}
                className="min-w-0 w-full min-h-[128px] sm:min-h-[138px] p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:scale-[1.02] hover:border-[#2563EB] dark:hover:border-[#60A5FA] active:scale-[0.99] transition-all duration-200 flex flex-col items-center justify-center text-center gap-3 group"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${estilo.badgeClass}`}
                >
                  <ModuleRibbonIcon moduloId={mod.id} className="w-7 h-7" />
                </div>

                <div className="space-y-0.5 min-w-0 w-full">
                  <div className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC] leading-tight truncate">
                    {mod.nombreCorto}
                  </div>
                  <div className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8] truncate tabular-nums">
                    {RESUMEN_CORTO_MODULO[mod.id] || `${cantidad} herramientas`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
