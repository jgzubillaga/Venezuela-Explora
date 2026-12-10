/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sistema de componentes visuales compartidos de A MANO — Bosque, Oliva, Marfil & Petróleo.
 * Provee tarjetas, encabezados, navegación de retorno, pestañas segmentadas, campos,
 * indicadores numéricos, modales y estados uniformes en modo claro y oscuro.
 */

import React, { useEffect, useState } from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import {
  alternarFavorito,
  esFavorito,
  suscribirFavoritos,
} from '../../services/favoritosService';
import { obtenerHerramientaPorId } from '../../config/toolRegistry';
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
} from '../brand/AManoIcons';
import { mostrarToast } from './ToastProvider';

export const AMANO_CARD_CLASS =
  'bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] shadow-xs';

export const AMANO_SUBCARD_CLASS =
  'bg-[#F5F1E5] dark:bg-[#111B14] rounded-xl border border-[#E2DDD0] dark:border-[#2F4736]';

export const AMANO_INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] text-base sm:text-sm text-[#263B2B] dark:text-[#F5F1E5] placeholder:text-[#5C6E5F] dark:placeholder:text-[#A3B09A] focus:border-[#173F46] dark:focus:border-[#B7C77A] focus:ring-2 focus:ring-[#718653]/20 dark:focus:ring-[#B7C77A]/20 focus:outline-none transition';

export const AMANO_BTN_PRIMARY =
  'min-h-[44px] px-4 py-2 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] hover:opacity-92 text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent text-xs sm:text-sm font-black transition inline-flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50';

export const AMANO_BTN_SECONDARY =
  'min-h-[44px] px-4 py-2 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5] text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 disabled:opacity-50';

export const OfflineStatusPill: React.FC<{ compacto?: boolean }> = ({ compacto = false }) => {
  const isOnline = useOnlineStatus();
  return (
    <span
      className={`inline-flex items-center gap-1 font-bold whitespace-nowrap shrink-0 ${
        compacto ? 'text-[11px]' : 'text-xs'
      } ${
        isOnline
          ? 'text-[#556B3A] dark:text-[#B7C77A]'
          : 'text-[#87551B] dark:text-[#E5B875]'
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
    className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline"
  >
    <IconVolver className="w-3.5 h-3.5 shrink-0" />
    <span>{etiqueta}</span>
  </button>
);

export const SectionCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 ${className}`}>{children}</section>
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
      'bg-[#263B2B] dark:bg-[#1A291E] border-[#263B2B] dark:border-[#718653]/40 text-[#F5F1E5]',
    petroleo:
      'bg-[#173F46] dark:bg-[#173F46]/90 border-[#173F46] dark:border-[#9FD0D6]/25 text-[#F5F1E5]',
    oliva:
      'bg-[#718653]/14 dark:bg-[#718653]/22 border-[#718653]/35 text-[#263B2B] dark:text-[#F5F1E5]',
    neutro:
      'bg-white dark:bg-[#1A291E] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5]',
  }[tono];

  const labelClass =
    tono === 'bosque' || tono === 'petroleo'
      ? 'text-[#D7D2C2]'
      : 'text-[#5C6E5F] dark:text-[#A3B09A]';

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
            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition-all duration-150 ${
              activo
                ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent border-transparent shadow-xs'
                : 'bg-white dark:bg-[#1A291E] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
            }`}
          >
            {Icono && <Icono className="w-4 h-4 shrink-0" />}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`text-[10px] font-black tabular-nums ${
                  activo ? 'opacity-85' : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                }`}
              >
                ({item.badge})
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
          ? 'bg-[#F5F1E5] dark:bg-[#213326] border-[#718653]/45 dark:border-[#B7C77A]/40 text-[#263B2B] dark:text-[#B7C77A]'
          : 'bg-white dark:bg-[#1A291E] border-[#E2DDD0] dark:border-[#2F4736] text-[#3E5343] dark:text-[#D7D2C2] hover:border-[#718653] dark:hover:border-[#B7C77A]'
      }`}
    >
      <IconFavoritos className="w-4 h-4 shrink-0" filled={fijada} />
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
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  titulo,
  descripcion,
  estadisticas,
  accion,
  navegacionPrevia,
  herramientaId,
}) => {
  return (
    <header className="pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736] space-y-2.5">
      {navegacionPrevia && <div>{navegacionPrevia}</div>}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="space-y-1 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-black text-[#263B2B] dark:text-[#F5F1E5] tracking-tight leading-tight">
            {titulo}
          </h1>
          <p className="text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
            {descripcion}
          </p>
        </div>
        {(accion || herramientaId) && (
          <div className="shrink-0 self-start md:self-end flex flex-wrap items-center gap-2">
            {accion}
            {herramientaId && <PinToolButton herramientaId={herramientaId} />}
          </div>
        )}
      </div>

      {estadisticas && estadisticas.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums pt-0.5">
          {estadisticas.map((stat, idx) => (
            <React.Fragment key={stat.etiqueta}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#2F4736]">
                  ·
                </span>
              )}
              <span>
                <strong
                  className={
                    stat.acento
                      ? 'text-[#173F46] dark:text-[#B7C77A] font-bold'
                      : 'text-[#263B2B] dark:text-[#F5F1E5] font-bold'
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
          className="bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] p-4 space-y-3 animate-pulse shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-3 w-28 bg-[#F5F1E5] dark:bg-[#213326] rounded" />
            <div className="h-3 w-12 bg-[#F5F1E5] dark:bg-[#213326] rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-4/5 bg-[#F5F1E5] dark:bg-[#213326] rounded" />
            <div className="h-3 w-3/5 bg-[#F5F1E5] dark:bg-[#111B14] rounded" />
          </div>
          <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between">
            <div className="h-3 w-24 bg-[#F5F1E5] dark:bg-[#111B14] rounded" />
            <div className="h-3 w-4 bg-[#F5F1E5] dark:bg-[#213326] rounded" />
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
      <div className="pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736] space-y-2.5">
        <div className="h-7 w-56 sm:w-72 rounded-xl bg-[#F5F1E5] dark:bg-[#213326]" />
        <div className="h-3.5 w-full max-w-xl rounded-lg bg-[#F5F1E5] dark:bg-[#1A291E]" />
        <div className="flex flex-wrap gap-2 pt-1">
          <div className="h-4 w-24 rounded-md bg-[#718653]/18 dark:bg-[#B7C77A]/18" />
          <div className="h-4 w-28 rounded-md bg-[#F5F1E5] dark:bg-[#1A291E]" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="h-10 w-28 rounded-xl bg-[#718653]/18 dark:bg-[#B7C77A]/18 border border-[#718653]/30" />
        <div className="h-10 w-28 rounded-xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736]" />
        <div className="h-10 w-24 rounded-xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736]" />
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
      className={`bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] shadow-xs text-center ${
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
            className="text-[#C7BFA9] dark:text-[#2F4736]"
          />
          <circle
            cx="32"
            cy="32"
            r="22"
            className="fill-[#F5F1E5] dark:fill-[#213326]"
          />
        </svg>
        <Icono className="relative w-6 h-6 text-[#263B2B] dark:text-[#F5F1E5]" />
      </div>

      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5] leading-snug">
          {titulo}
        </h3>
        <p className="text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
          {descripcion}
        </p>
      </div>

      {(etiquetaAccion && onAccion) || accionSecundaria ? (
        <div className="pt-0.5 flex flex-wrap items-center justify-center gap-2">
          {etiquetaAccion && onAccion && (
            <button
              type="button"
              onClick={onAccion}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] hover:opacity-92 text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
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
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5] text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
    info: 'bg-[#173F46]/10 dark:bg-[#173F46]/35 border-[#173F46]/25 dark:border-[#9FD0D6]/30 text-[#173F46] dark:text-[#F5F1E5]',
    exito: 'bg-[#F5F1E5] dark:bg-[#718653]/25 border-[#718653]/35 text-[#263B2B] dark:text-[#F5F1E5]',
    alerta: 'bg-[#9A6324]/12 dark:bg-[#9A6324]/25 border-[#9A6324]/30 text-[#7C4D16] dark:text-[#F5F1E5]',
    error: 'bg-[#9E3B33]/12 dark:bg-[#9E3B33]/28 border-[#9E3B33]/35 text-[#8A2F28] dark:text-[#F5F1E5]',
  }[tipo];

  const Icono = tipo === 'exito' ? IconCheckCirculo : tipo === 'error' ? IconAlerta : IconInfo;

  const iconColor = {
    info: 'text-[#173F46] dark:text-[#9FD0D6]',
    exito: 'text-[#263B2B] dark:text-[#B7C77A]',
    alerta: 'text-[#87551B] dark:text-[#E5B875] amano-icon-mono',
    error: 'text-[#8A2F28] dark:text-[#EB8B83] amano-icon-mono',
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
      className="fixed inset-0 z-50 bg-[#111B14]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 amano-backdrop-enter"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white dark:bg-[#1A291E] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#E2DDD0] dark:border-[#2F4736] max-h-[88vh] flex flex-col overflow-hidden vx-sheet-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-[#E2DDD0] dark:bg-[#2F4736] rounded-full" />
        </div>

        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[#E2DDD0] dark:border-[#2F4736] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5] truncate">
              {titulo}
            </h2>
            {subtitulo && (
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5 truncate">
                {subtitulo}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] hover:bg-[#E2DDD0]/60 dark:hover:bg-[#213326] text-[#3E5343] dark:text-[#D7D2C2] flex items-center justify-center shrink-0 transition"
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
