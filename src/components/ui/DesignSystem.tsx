/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sistema de componentes visuales compartidos de A MANO — Identidad Tecnológica Venezolana.
 * Blanco puro (#FFFFFF), Azul venezolano (#1456A0), Azul noche (#102A43),
 * Amarillo vibrante (#F5C928), Rojo selectivo (#D7263D) y Gris claro (#F1F3F6),
 * con modo oscuro propio (#0D1726 / #14243A / #3979C9).
 */

import React, { useEffect, useState } from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import {
  alternarFavorito,
  esFavorito,
  suscribirFavoritos,
} from '../../services/favoritosService';
import {
  ModuloAManoId,
  obtenerHerramientaPorId,
  obtenerModuloMeta,
} from '../../config/toolRegistry';
import {
  IconAlerta,
  IconCerrar,
  IconCheckCirculo,
  IconFavoritos,
  IconFlechaDerecha,
  IconInfo,
  IconMas,
  IconOffline,
  IconOnline,
  IconReiniciar,
  IconSinResultados,
  IconVolver,
  MODULO_ESTILOS,
  ModuleRibbonIcon,
} from '../brand/AManoIcons';
import { mostrarToast } from './ToastProvider';

export const AMANO_CARD_CLASS =
  'bg-white dark:bg-[#14243A] rounded-2xl border border-[#E2E7EE] dark:border-[#233854] shadow-xs';

export const AMANO_SUBCARD_CLASS =
  'bg-[#F1F3F6] dark:bg-[#0D1726] rounded-xl border border-[#E2E7EE] dark:border-[#233854]';

export const AMANO_INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-base sm:text-sm text-[#102A43] dark:text-[#F5F7FA] placeholder:text-[#627D98] dark:placeholder:text-[#8EA4BE] focus:border-[#1456A0] dark:focus:border-[#3979C9] focus:ring-2 focus:ring-[#1456A0]/18 dark:focus:ring-[#3979C9]/25 focus:outline-none transition';

export const AMANO_BTN_PRIMARY =
  'min-h-[44px] px-4 py-2 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] hover:bg-[#104684] dark:hover:bg-[#4C8CE0] text-white amano-icon-on-accent text-xs sm:text-sm font-black transition inline-flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50';

export const AMANO_BTN_SECONDARY =
  'min-h-[44px] px-4 py-2 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#3979C9] text-[#102A43] dark:text-[#F5F7FA] text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 disabled:opacity-50';

export const OfflineStatusPill: React.FC<{ compacto?: boolean }> = ({ compacto = false }) => {
  const isOnline = useOnlineStatus();
  return (
    <span
      className={`inline-flex items-center gap-1 font-bold whitespace-nowrap shrink-0 ${
        compacto ? 'text-[11px]' : 'text-xs'
      } ${
        isOnline
          ? 'text-[#1456A0] dark:text-[#63A4FF]'
          : 'text-[#D7263D] dark:text-[#E34A59]'
      }`}
      title={
        isOnline
          ? 'Datos locales y caché listos para funcionar sin conexión'
          : 'Modo sin conexión activo · usando datos guardados en el dispositivo'
      }
    >
      {isOnline ? (
        <IconOnline className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <IconOffline className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{isOnline ? 'Offline listo' : 'Sin conexión · datos guardados'}</span>
    </span>
  );
};

export const BackLinkButton: React.FC<{
  onClick: () => void;
  etiqueta?: string;
}> = ({ onClick, etiqueta = 'Volver' }) => (
  <button
    type="button"
    onClick={onClick}
    className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
  >
    <IconVolver className="w-3.5 h-3.5 shrink-0" />
    <span>{etiqueta}</span>
  </button>
);

export const SectionCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <section className={`${AMANO_CARD_CLASS} p-3.5 sm:p-5 ${className}`}>{children}</section>
);

export const MetricHighlightCard: React.FC<{
  etiqueta: string;
  valor: React.ReactNode;
  detalle?: React.ReactNode;
  tono?: 'bosque' | 'petroleo' | 'oliva' | 'neutro';
  className?: string;
}> = ({ etiqueta, valor, detalle, tono = 'neutro', className = '' }) => {
  const tonoClass = {
    bosque:
      'bg-[#102A43] dark:bg-[#14243A] border-[#102A43] dark:border-[#3979C9]/45 text-[#FFFFFF]',
    petroleo:
      'bg-[#1456A0] dark:bg-[#1B3A63] border-[#1456A0] dark:border-[#3979C9]/40 text-[#FFFFFF]',
    oliva:
      'bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border-[#F5C928]/55 dark:border-[#F5C928]/40 text-[#102A43] dark:text-[#F5F7FA]',
    neutro:
      'bg-white dark:bg-[#14243A] border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA]',
  }[tono];

  const labelClass =
    tono === 'bosque' || tono === 'petroleo'
      ? 'text-[#E2E8F0]'
      : 'text-[#627D98] dark:text-[#8EA4BE]';

  return (
    <div className={`rounded-2xl border p-4 shadow-xs ${tonoClass} ${className}`}>
      <div className={`text-[11px] font-bold uppercase tracking-wide ${labelClass}`}>
        {etiqueta}
      </div>
      <div className="text-xl sm:text-2xl font-black tabular-nums leading-tight mt-1">{valor}</div>
      {detalle && <div className={`text-xs mt-1 ${labelClass}`}>{detalle}</div>}
    </div>
  );
};

export interface SegmentedTabItem<T extends string = string> {
  id: T;
  label: string;
  icono?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

export function SegmentedTabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel = 'Secciones',
  className = '',
}: {
  items: SegmentedTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex gap-1.5 overflow-x-auto scrollbar-none pb-1 ${className}`}
    >
      {items.map((item) => {
        const activo = item.id === activeId;
        const Icono = item.icono;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activo}
            onClick={() => onChange(item.id)}
            className={`min-h-[38px] sm:min-h-[42px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 sm:gap-2 border transition-all duration-150 ${
              activo
                ? 'bg-[#102A43] dark:bg-[#3979C9] text-white amano-icon-on-accent border-transparent shadow-xs'
                : 'bg-white dark:bg-[#14243A] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#3979C9]'
            }`}
          >
            {Icono && (
              <Icono
                className={`w-4 h-4 shrink-0 ${
                  activo ? 'text-[#F5C928] amano-icon-on-accent' : 'text-[#1456A0] dark:text-[#63A4FF]'
                }`}
              />
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`text-[11px] font-black tabular-nums ${
                  activo ? 'text-[#F5C928]' : 'text-[#627D98] dark:text-[#8EA4BE]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const PinToolButton: React.FC<{
  herramientaId: string;
  compacto?: boolean;
}> = ({ herramientaId, compacto = false }) => {
  const herramienta = obtenerHerramientaPorId(herramientaId);
  const favId = `tool-${herramientaId}`;
  const [fijada, setFijada] = useState<boolean>(() => esFavorito(favId));

  useEffect(() => {
    setFijada(esFavorito(favId));
    return suscribirFavoritos(() => setFijada(esFavorito(favId)));
  }, [favId]);

  if (!herramienta) return null;

  const payloadFav = {
    id: favId,
    tipo: 'herramienta' as const,
    titulo: herramienta.titulo,
    subtitulo: herramienta.subtitulo,
    rutaHash: herramienta.query ? `#${herramienta.vista}?${herramienta.query}` : `#${herramienta.vista}`,
  };

  const handleToggle = () => {
    const guardado = alternarFavorito(payloadFav);
    setFijada(guardado);
    if (guardado) {
      mostrarToast(`«${herramienta.tituloCorto}» fijado en Inicio y Favoritos`);
    } else {
      mostrarToast({
        mensaje: `«${herramienta.tituloCorto}» quitado de favoritos`,
        tipo: 'alerta',
        deshacer: () => {
          alternarFavorito(payloadFav);
          mostrarToast('Herramienta fijada nuevamente');
        },
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={fijada}
      aria-label={
        fijada
          ? `Quitar ${herramienta.titulo} de favoritos`
          : `Fijar ${herramienta.titulo} en Inicio y Favoritos`
      }
      title={fijada ? 'Fijado en Inicio y Favoritos' : 'Fijar en Inicio y Favoritos'}
      className={`min-h-[40px] rounded-xl border font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all duration-150 shrink-0 ${
        compacto ? 'min-w-[40px] px-2.5' : 'px-3'
      } ${
        fijada
          ? 'bg-[#F5C928]/16 dark:bg-[#F5C928]/15 border-[#F5C928]/70 dark:border-[#F5C928]/50 text-[#102A43] dark:text-[#F5F7FA]'
          : 'bg-white dark:bg-[#14243A] border-[#E2E7EE] dark:border-[#233854] text-[#334E68] dark:text-[#CBD5E1] hover:border-[#1456A0] dark:hover:border-[#3979C9]'
      }`}
    >
      <IconFavoritos className="w-4 h-4 shrink-0 text-[#1456A0] dark:text-[#63A4FF]" filled={fijada} />
      {!compacto && <span>{fijada ? 'Fijado' : 'Fijar'}</span>}
    </button>
  );
};

export interface PageHeaderStat {
  valor: string | number;
  etiqueta: string;
  acento?: boolean;
}

interface PageHeaderProps {
  titulo: string;
  descripcion: string;
  estadisticas?: PageHeaderStat[];
  accion?: React.ReactNode;
  navegacionPrevia?: React.ReactNode;
  herramientaId?: string;
  moduloId?: ModuloAManoId;
  icono?: React.ComponentType<{ className?: string }>;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  titulo,
  descripcion,
  estadisticas,
  accion,
  navegacionPrevia,
  herramientaId,
  moduloId,
  icono: IconoPersonalizado,
}) => {
  const herramienta = herramientaId ? obtenerHerramientaPorId(herramientaId) : undefined;
  const moduloResueltoId = moduloId ?? herramienta?.moduloId;
  const moduloMeta = moduloResueltoId ? obtenerModuloMeta(moduloResueltoId) : undefined;
  const estiloModulo = moduloResueltoId ? MODULO_ESTILOS[moduloResueltoId] : undefined;
  const IconoVista = IconoPersonalizado || herramienta?.icono;

  return (
    <header className="pb-3 sm:pb-4 border-b border-[#E2E7EE] dark:border-[#233854] space-y-2 sm:space-y-2.5">
      {navegacionPrevia && <div>{navegacionPrevia}</div>}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 sm:gap-3">
        <div className="flex items-start gap-2.5 sm:gap-3.5 max-w-3xl min-w-0">
          {(IconoVista || moduloResueltoId) && (
            <div className="pt-0.5 shrink-0" aria-hidden="true">
              {IconoVista ? (
                <IconoVista className="w-7 h-7 sm:w-9 sm:h-9 text-[#1456A0] dark:text-[#63A4FF]" />
              ) : moduloResueltoId ? (
                <ModuleRibbonIcon
                  moduloId={moduloResueltoId}
                  className="w-7 h-7 sm:w-9 sm:h-9 text-[#1456A0] dark:text-[#63A4FF]"
                />
              ) : null}
            </div>
          )}

          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            {moduloMeta && (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-5 h-0.5 rounded-full ${
                    estiloModulo?.accentBarClass || 'bg-[#F5C928]'
                  }`}
                />
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.11em] text-[#627D98] dark:text-[#8EA4BE]">
                  {moduloMeta.nombreCorto}
                </span>
              </div>
            )}
            <h1 className="text-xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA] tracking-tight leading-tight">
              {titulo}
            </h1>
            <p className="text-xs sm:text-sm text-[#334E68] dark:text-[#CBD5E1] leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
              {descripcion}
            </p>
          </div>
        </div>
        {(accion || herramientaId) && (
          <div className="shrink-0 self-start md:self-end flex flex-wrap items-center gap-1.5 sm:gap-2">
            {accion}
            {herramientaId && <PinToolButton herramientaId={herramientaId} />}
          </div>
        )}
      </div>

      {estadisticas && estadisticas.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#627D98] dark:text-[#8EA4BE] tabular-nums pt-0.5">
          {estadisticas.map((stat, idx) => (
            <React.Fragment key={stat.etiqueta}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#233854]">
                  ·
                </span>
              )}
              <span>
                <strong
                  className={
                    stat.acento
                      ? 'text-[#1456A0] dark:text-[#63A4FF] font-bold'
                      : 'text-[#102A43] dark:text-[#F5F7FA] font-bold'
                  }
                >
                  {typeof stat.valor === 'number' ? stat.valor.toLocaleString('es-VE') : stat.valor}
                </strong>{' '}
                {stat.etiqueta}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}
    </header>
  );
};

export const SkeletonCardGrid: React.FC<{ count?: number; columns?: 2 | 3 }> = ({
  count = 6,
  columns = 3,
}) => {
  const gridClass =
    columns === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={`grid ${gridClass} gap-3`} role="status" aria-label="Cargando resultados">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-[#14243A] rounded-2xl border border-[#E2E7EE] dark:border-[#233854] p-4 space-y-3 animate-pulse shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-3 w-28 bg-[#F1F3F6] dark:bg-[#1B2F4A] rounded" />
            <div className="h-3 w-12 bg-[#F1F3F6] dark:bg-[#1B2F4A] rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-4/5 bg-[#F1F3F6] dark:bg-[#1B2F4A] rounded" />
            <div className="h-3 w-3/5 bg-[#F1F3F6] dark:bg-[#0D1726] rounded" />
          </div>
          <div className="pt-2 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between">
            <div className="h-3 w-24 bg-[#F1F3F6] dark:bg-[#0D1726] rounded" />
            <div className="h-3 w-4 bg-[#F1F3F6] dark:bg-[#1B2F4A] rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const ViewSkeletonFallback: React.FC = () => {
  return (
    <div
      className="space-y-5 animate-pulse"
      role="status"
      aria-live="polite"
      aria-label="Cargando módulo"
    >
      <div className="pb-4 border-b border-[#E2E7EE] dark:border-[#233854] space-y-2.5">
        <div className="h-7 w-56 sm:w-72 rounded-xl bg-[#F1F3F6] dark:bg-[#1B2F4A]" />
        <div className="h-3.5 w-full max-w-xl rounded-lg bg-[#F1F3F6] dark:bg-[#14243A]" />
        <div className="flex flex-wrap gap-2 pt-1">
          <div className="h-4 w-24 rounded-md bg-[#1456A0]/15 dark:bg-[#3979C9]/22" />
          <div className="h-4 w-28 rounded-md bg-[#F1F3F6] dark:bg-[#14243A]" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="h-10 w-28 rounded-xl bg-[#1456A0]/15 dark:bg-[#3979C9]/22 border border-[#1456A0]/25" />
        <div className="h-10 w-28 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854]" />
        <div className="h-10 w-24 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854]" />
      </div>

      <SkeletonCardGrid count={6} columns={3} />
    </div>
  );
};

export const EmptyState: React.FC<{
  titulo: string;
  descripcion: string;
  etiquetaAccion?: string;
  onAccion?: () => void;
  accionSecundaria?: { etiqueta: string; onClick: () => void };
  icono?: React.ComponentType<{ className?: string }>;
  variante?: 'buscar' | 'crear' | 'explorar';
  compacto?: boolean;
}> = ({
  titulo,
  descripcion,
  etiquetaAccion,
  onAccion,
  accionSecundaria,
  icono: IconoPersonalizado,
  variante = 'buscar',
  compacto = false,
}) => {
  const Icono = IconoPersonalizado || IconSinResultados;
  const IconoAccion =
    variante === 'crear' ? IconMas : variante === 'explorar' ? IconFlechaDerecha : IconReiniciar;

  return (
    <div
      className={`bg-white dark:bg-[#14243A] rounded-2xl border border-[#E2E7EE] dark:border-[#233854] shadow-xs text-center ${
        compacto ? 'p-5 sm:p-6 space-y-3' : 'p-7 sm:p-10 space-y-4'
      }`}
    >
      <div className="relative w-16 h-16 mx-auto flex items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full">
          <circle
            cx="32"
            cy="32"
            r="30"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            className="text-[#CBD5E1] dark:text-[#233854]"
          />
          <circle
            cx="32"
            cy="32"
            r="22"
            className="fill-[#F1F3F6] dark:fill-[#1B2F4A]"
          />
        </svg>
        <Icono className="relative w-6 h-6 text-[#1456A0] dark:text-[#3979C9]" />
      </div>

      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm sm:text-base font-black text-[#102A43] dark:text-[#F5F7FA] leading-snug">
          {titulo}
        </h3>
        <p className="text-xs sm:text-sm text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
          {descripcion}
        </p>
      </div>

      {(etiquetaAccion && onAccion) || accionSecundaria ? (
        <div className="pt-0.5 flex flex-wrap items-center justify-center gap-2">
          {etiquetaAccion && onAccion && (
            <button
              type="button"
              onClick={onAccion}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] hover:bg-[#104684] dark:hover:bg-[#4C8CE0] text-white amano-icon-on-accent text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
            >
              {variante !== 'explorar' && <IconoAccion className="w-4 h-4 shrink-0" />}
              <span>{etiquetaAccion}</span>
              {variante === 'explorar' && <IconoAccion className="w-4 h-4 shrink-0" />}
            </button>
          )}
          {accionSecundaria && (
            <button
              type="button"
              onClick={accionSecundaria.onClick}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#3979C9] text-[#102A43] dark:text-[#F5F7FA] text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>{accionSecundaria.etiqueta}</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
};

export const FeedbackNotice: React.FC<{
  tipo: 'info' | 'exito' | 'alerta' | 'error';
  texto: string;
  onCerrar?: () => void;
}> = ({ tipo, texto, onCerrar }) => {
  const estilos = {
    info: 'bg-[#1456A0]/8 dark:bg-[#3979C9]/18 border-[#1456A0]/25 dark:border-[#3979C9]/40 text-[#102A43] dark:text-[#F5F7FA]',
    exito: 'bg-[#F1F3F6] dark:bg-[#1B2F4A] border-[#1456A0]/30 dark:border-[#3979C9]/40 text-[#102A43] dark:text-[#F5F7FA]',
    alerta: 'bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border-[#F5C928]/60 dark:border-[#F5C928]/40 text-[#102A43] dark:text-[#F5F7FA]',
    error: 'bg-[#D7263D]/10 dark:bg-[#E34A59]/20 border-[#D7263D]/35 dark:border-[#E34A59]/45 text-[#9B1628] dark:text-[#F5F7FA]',
  }[tipo];

  const Icono = tipo === 'exito' ? IconCheckCirculo : tipo === 'error' ? IconAlerta : IconInfo;

  const iconColor = {
    info: 'text-[#1456A0] dark:text-[#63A4FF]',
    exito: 'text-[#1456A0] dark:text-[#63A4FF]',
    alerta: 'text-[#102A43] dark:text-[#F5C928]',
    error: 'text-[#D7263D] dark:text-[#E34A59]',
  }[tipo];

  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start justify-between gap-2.5 ${estilos}`}
    >
      <div className="flex items-start gap-2">
        <Icono className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
        <span>{texto}</span>
      </div>
      {onCerrar && (
        <button
          type="button"
          onClick={onCerrar}
          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          aria-label="Cerrar aviso"
        >
          <IconCerrar className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

interface BottomSheetModalProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  abierto,
  onCerrar,
  titulo,
  subtitulo,
  children,
  maxWidthClass = 'sm:max-w-lg',
}) => {
  useEffect(() => {
    if (!abierto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D1726]/68 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 amano-backdrop-enter"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white dark:bg-[#14243A] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#E2E7EE] dark:border-[#233854] max-h-[88vh] flex flex-col overflow-hidden vx-sheet-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-[#E2E7EE] dark:bg-[#233854] rounded-full" />
        </div>

        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[#E2E7EE] dark:border-[#233854] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA] truncate">
              {titulo}
            </h2>
            {subtitulo && (
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5 truncate">
                {subtitulo}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] hover:bg-[#E2E7EE] dark:hover:bg-[#1B2F4A] text-[#334E68] dark:text-[#CBD5E1] flex items-center justify-center shrink-0 transition"
            aria-label="Cerrar"
          >
            <IconCerrar className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
};
