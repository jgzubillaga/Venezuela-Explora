/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sistema de componentes visuales compartidos de A MANO — "Grafito & Cobalto".
 * Unifica encabezados, esqueletos de carga, estados vacíos, alertas
 * y hojas inferiores adaptables en Modo Claro y Modo Oscuro.
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  Plus,
  RotateCcw,
  SearchX,
  Star,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import {
  alternarFavorito,
  esFavorito,
  suscribirFavoritos,
} from '../../services/favoritosService';
import { obtenerHerramientaPorId } from '../../config/toolRegistry';
import { mostrarToast } from './ToastProvider';

export const OfflineStatusPill: React.FC<{ compacto?: boolean }> = ({ compacto = false }) => {
  const isOnline = useOnlineStatus();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold whitespace-nowrap shrink-0 ${
        compacto ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[11px]'
      } ${
        isOnline
          ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
          : 'bg-amber-500/12 dark:bg-amber-500/18 border-amber-500/30 text-amber-800 dark:text-amber-300'
      }`}
      title={
        isOnline
          ? 'Datos locales y caché listos para funcionar sin conexión'
          : 'Modo sin conexión activo · usando datos guardados en el dispositivo'
      }
    >
      <span
        aria-hidden="true"
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
        }`}
      />
      <span>{isOnline ? 'Offline listo' : 'Sin conexión · datos guardados'}</span>
    </span>
  );
};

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
      className={`min-h-[40px] rounded-xl border font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95 shrink-0 ${
        compacto ? 'min-w-[40px] px-2.5' : 'px-3'
      } ${
        fijada
          ? 'bg-[#EAB308]/14 border-[#EAB308]/40 text-[#B45309] dark:text-[#FACC15]'
          : 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:border-[#EAB308]/50 hover:text-[#B45309] dark:hover:text-[#FACC15]'
      }`}
    >
      <Star className={`w-4 h-4 shrink-0 ${fijada ? 'fill-current amano-check-pop' : ''}`} />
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
    <header className="pb-4 border-b border-[#E2E8F0] dark:border-[#334155] space-y-2.5">
      {navegacionPrevia && <div>{navegacionPrevia}</div>}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="space-y-1 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-tight">
            {titulo}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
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
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums pt-0.5">
          {estadisticas.map((stat, idx) => (
            <React.Fragment key={stat.etiqueta}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#475569]">
                  ·
                </span>
              )}
              <span>
                <strong
                  className={
                    stat.acento
                      ? 'text-[#2563EB] dark:text-[#60A5FA] font-bold'
                      : 'text-[#0F172A] dark:text-[#F8FAFC] font-bold'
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
          className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3 animate-pulse shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-3 w-28 bg-[#E2E8F0] dark:bg-[#334155] rounded" />
            <div className="h-3 w-12 bg-[#F1F5F9] dark:bg-[#0F172A] rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-4/5 bg-[#E2E8F0] dark:bg-[#334155] rounded" />
            <div className="h-3 w-3/5 bg-[#F1F5F9] dark:bg-[#0F172A] rounded" />
          </div>
          <div className="pt-2 border-t border-[#F1F5F9] dark:border-[#334155] flex items-center justify-between">
            <div className="h-3 w-24 bg-[#F1F5F9] dark:bg-[#0F172A] rounded" />
            <div className="h-3 w-4 bg-[#E2E8F0] dark:bg-[#334155] rounded" />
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
      {/* Cabecera de módulo en tonos Grafito & Cobalto */}
      <div className="pb-4 border-b border-[#E2E8F0] dark:border-[#334155] space-y-2.5">
        <div className="h-7 w-56 sm:w-72 rounded-xl bg-[#E2E8F0] dark:bg-[#334155]" />
        <div className="h-3.5 w-full max-w-xl rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B]" />
        <div className="flex flex-wrap gap-2 pt-1">
          <div className="h-4 w-24 rounded-md bg-[#EFF6FF] dark:bg-[#3B82F6]/20" />
          <div className="h-4 w-28 rounded-md bg-[#F1F5F9] dark:bg-[#1E293B]" />
        </div>
      </div>

      {/* Barra de pestañas / controles */}
      <div className="flex flex-wrap gap-2">
        <div className="h-10 w-28 rounded-xl bg-[#EFF6FF] dark:bg-[#3B82F6]/20 border border-[#BFDBFE]/60 dark:border-[#3B82F6]/30" />
        <div className="h-10 w-28 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]" />
        <div className="h-10 w-24 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]" />
      </div>

      {/* Cuadrícula de tarjetas skeleton */}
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
  const Icono = IconoPersonalizado || SearchX;
  const IconoAccion =
    variante === 'crear' ? Plus : variante === 'explorar' ? ArrowRight : RotateCcw;

  return (
    <div
      className={`bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] shadow-sm text-center ${
        compacto ? 'p-5 sm:p-6 space-y-3' : 'p-7 sm:p-10 space-y-4'
      }`}
    >
      {/* Ilustración geométrica sutil Grafito & Cobalto */}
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
            className="text-[#CBD5E1] dark:text-[#475569]"
          />
          <circle
            cx="32"
            cy="32"
            r="22"
            className="fill-[#EFF6FF] dark:fill-[#3B82F6]/16"
          />
        </svg>
        <Icono className="relative w-6 h-6 text-[#2563EB] dark:text-[#60A5FA]" />
      </div>

      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
          {titulo}
        </h3>
        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
          {descripcion}
        </p>
      </div>

      {(etiquetaAccion && onAccion) || accionSecundaria ? (
        <div className="pt-0.5 flex flex-wrap items-center justify-center gap-2">
          {etiquetaAccion && onAccion && (
            <button
              type="button"
              onClick={onAccion}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] dark:hover:bg-[#2563EB] text-white text-xs sm:text-sm font-bold transition active:scale-[0.98] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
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
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] text-[#0F172A] dark:text-[#F8FAFC] text-xs sm:text-sm font-bold transition active:scale-[0.98] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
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
    info: 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 border-[#BFDBFE] dark:border-[#3B82F6]/40 text-[#1E3A8A] dark:text-[#DBEAFE]',
    exito: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100',
    alerta: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-700/60 text-amber-950 dark:text-amber-100',
    error: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100',
  }[tipo];

  const Icono = tipo === 'exito' ? CheckCircle2 : tipo === 'error' ? AlertCircle : Info;

  const iconColor = {
    info: 'text-[#2563EB] dark:text-[#60A5FA]',
    exito: 'text-[#10B981] dark:text-[#34D399]',
    alerta: 'text-amber-600 dark:text-amber-400',
    error: 'text-rose-600 dark:text-rose-400',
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
          <X className="w-3.5 h-3.5" />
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
      className="fixed inset-0 z-50 bg-[#0B1120]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 amano-backdrop-enter"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white dark:bg-[#1E293B] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#E2E8F0] dark:border-[#334155] max-h-[88vh] flex flex-col overflow-hidden vx-sheet-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-[#CBD5E1] dark:bg-[#475569] rounded-full" />
        </div>

        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#334155] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] truncate">{titulo}</h2>
            {subtitulo && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">{subtitulo}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center shrink-0 transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
};
