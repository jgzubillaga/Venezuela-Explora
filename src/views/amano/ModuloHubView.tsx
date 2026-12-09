/**
 * Vista Modular Unificada (Hub por Módulo de A MANO — Grafito & Cobalto).
 * Permite abrir cualquiera de los 7 módulos con su identidad cromática,
 * buscador en tiempo real y gestión de favoritos con Toast/Deshacer.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, Star, X } from 'lucide-react';
import {
  MODULOS_AMANO,
  ModuloAManoId,
  VistaActiva,
  obtenerHerramientasPorModulo,
  obtenerModuloMeta,
} from '../../config/toolRegistry';
import { MODULO_ESTILOS, ModuleRibbonIcon } from '../../components/brand/AManoIcons';
import { EmptyState } from '../../components/ui/DesignSystem';
import { mostrarToast } from '../../components/ui/ToastProvider';
import {
  alternarFavorito,
  obtenerFavoritos,
  suscribirFavoritos,
} from '../../services/favoritosService';
import { registrarUsoHerramientaPorId } from '../../services/recientesService';

interface ModuloHubViewProps {
  moduloId: ModuloAManoId;
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
}

export const ModuloHubView: React.FC<ModuloHubViewProps> = ({ moduloId, onCambiarVista }) => {
  const modulo = obtenerModuloMeta(moduloId);
  const estiloModulo = MODULO_ESTILOS[modulo.id];
  const herramientas = obtenerHerramientasPorModulo(moduloId);
  const [favoritosIds, setFavoritosIds] = useState<Set<string>>(
    () => new Set(obtenerFavoritos().map((f) => f.id))
  );
  const [busqueda, setBusqueda] = useState('');
  const [soloOffline, setSoloOffline] = useState(false);

  useEffect(() => {
    setBusqueda('');
    setSoloOffline(false);
  }, [moduloId]);

  useEffect(() => {
    const sync = () => setFavoritosIds(new Set(obtenerFavoritos().map((f) => f.id)));
    return suscribirFavoritos(sync);
  }, []);

  const herramientasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return herramientas.filter((h) => {
      if (soloOffline && !h.offline) return false;
      if (!q) return true;
      return (
        h.titulo.toLowerCase().includes(q) ||
        h.subtitulo.toLowerCase().includes(q) ||
        h.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [herramientas, busqueda, soloOffline]);

  return (
    <div className="space-y-5">
      {/* Encabezado modular con icono en identidad cromática */}
      <header className="pb-4 border-b border-[#E2E8F0] dark:border-[#334155] space-y-3">
        <button
          type="button"
          onClick={() => onCambiarVista('inicio')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al inicio</span>
        </button>

        <div className="flex items-start gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${estiloModulo.badgeClass}`}
          >
            <ModuleRibbonIcon moduloId={modulo.id} className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
              {modulo.nombre}
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
              {modulo.descripcion}
            </p>
          </div>
        </div>
      </header>

      {/* Selector rápido entre los 7 módulos */}
      <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
        {MODULOS_AMANO.map((m) => {
          const activo = m.id === moduloId;
          const mEstilo = MODULO_ESTILOS[m.id];
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onCambiarVista(m.vistaPrincipal, m.queryPrincipal)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 border transition-all duration-200 ${
                activo
                  ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#93C5FD] dark:hover:border-[#60A5FA]'
              }`}
            >
              <span className={activo ? 'text-white' : mEstilo.textClass}>
                <ModuleRibbonIcon moduloId={m.id} className="w-4 h-4" />
              </span>
              <span>{m.nombreCorto}</span>
            </button>
          );
        })}
      </div>

      {/* Buscador instantáneo y filtro dentro del módulo */}
      {herramientas.length > 2 && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={`Filtrar en ${modulo.nombreCorto}...`}
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-base sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none transition shadow-2xs"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar filtro"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSoloOffline(false)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                !soloOffline
                  ? 'bg-white dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Todas ({herramientas.length})
            </button>
            <button
              type="button"
              onClick={() => setSoloOffline(true)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                soloOffline
                  ? 'bg-white dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Sin conexión
            </button>
          </div>
        </div>
      )}

      {/* Cuadrícula uniforme de herramientas del módulo */}
      {herramientasFiltradas.length === 0 ? (
        <EmptyState
          compacto
          icono={Search}
          variante="buscar"
          titulo="Sin herramientas con ese filtro"
          descripcion="Prueba con otra palabra clave o desactiva el filtro de sin conexión."
          etiquetaAccion="Mostrar todas las herramientas"
          onAccion={() => {
            setBusqueda('');
            setSoloOffline(false);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {herramientasFiltradas.map((h) => {
            const Icono = h.icono;
            const favId = `tool-${h.id}`;
            const esFav = favoritosIds.has(favId);
            const payloadFav = {
              id: favId,
              tipo: 'herramienta' as const,
              titulo: h.titulo,
              subtitulo: h.subtitulo,
              rutaHash: h.query ? `#${h.vista}?${h.query}` : `#${h.vista}`,
            };
            return (
              <div
                key={h.id}
                className="amano-card-enter bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#2563EB] dark:hover:border-[#60A5FA] p-4 transition-all duration-200 flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      registrarUsoHerramientaPorId(h.id);
                      onCambiarVista(h.vista, h.query);
                    }}
                    className="flex items-start gap-3 text-left min-w-0 flex-1"
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${estiloModulo.badgeClass}`}
                    >
                      <Icono className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-black text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                        {h.titulo}
                      </h2>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5 leading-relaxed">
                        {h.subtitulo}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const guardado = alternarFavorito(payloadFav);
                      if (guardado) {
                        mostrarToast(`«${h.titulo}» guardado en Favoritos`);
                      } else {
                        mostrarToast({
                          mensaje: `«${h.titulo}» quitado de Favoritos`,
                          tipo: 'alerta',
                          deshacer: () => {
                            alternarFavorito(payloadFav);
                            mostrarToast('Favorito restaurado');
                          },
                        });
                      }
                    }}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition shrink-0 ${
                      esFav
                        ? 'text-[#EAB308] bg-[#EAB308]/12'
                        : 'text-[#94A3B8] hover:text-[#EAB308] hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A]'
                    }`}
                    aria-label={esFav ? `Quitar ${h.titulo} de favoritos` : `Guardar ${h.titulo} en favoritos`}
                  >
                    <Star className={`w-4 h-4 ${esFav ? 'fill-current amano-check-pop' : ''}`} />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-[#F1F5F9] dark:border-[#334155] flex items-center justify-between text-xs">
                  <span className="text-[#64748B] dark:text-[#94A3B8]">
                    {h.offline ? 'Disponible sin conexión' : 'Datos en vivo'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      registrarUsoHerramientaPorId(h.id);
                      onCambiarVista(h.vista, h.query);
                    }}
                    className="font-black text-[#2563EB] dark:text-[#60A5FA] inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Abrir</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {moduloId === 'finanzas' && (
        <button
          type="button"
          onClick={() => onCambiarVista('calculadora')}
          className="w-full p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] shadow-sm hover:shadow-md hover:border-[#2563EB] dark:hover:border-[#60A5FA] text-left flex items-center justify-between gap-3 transition-all duration-200 group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${MODULO_ESTILOS.calculadora.badgeClass}`}
            >
              <ModuleRibbonIcon moduloId="calculadora" className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                ¿Buscas Vuelto Mixto, IVA, ISLR o Nómina LOTTT?
              </div>
              <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                Todas las calculadoras están reunidas en Calculadora A MANO
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}
    </div>
  );
};
