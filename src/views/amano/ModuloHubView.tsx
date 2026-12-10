/**
 * Vista Modular Unificada (Hub por Módulo de A MANO).
 * Permite abrir cualquiera de los 7 módulos con su identidad cromática,
 * buscador en tiempo real y gestión de favoritos con Toast/Deshacer.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  MODULOS_AMANO,
  ModuloAManoId,
  VistaActiva,
  obtenerHerramientasPorModulo,
  obtenerModuloMeta,
} from '../../config/toolRegistry';
import {
  IconBuscar,
  IconCerrar,
  IconFavoritos,
  IconFlechaDerecha,
  IconVolver,
  MODULO_ESTILOS,
  ModuleRibbonIcon,
} from '../../components/brand/AManoIcons';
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
      <header className="pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736] space-y-3">
        <button
          type="button"
          onClick={() => onCambiarVista('inicio')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline"
        >
          <IconVolver className="w-3.5 h-3.5" />
          <span>Volver al inicio</span>
        </button>

        <div className="flex items-start gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${estiloModulo.badgeClass}`}
          >
            <ModuleRibbonIcon moduloId={modulo.id} className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-[#263B2B] dark:text-[#F5F1E5] leading-tight">
              {modulo.nombre}
            </h1>
            <p className="text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2] max-w-2xl">
              {modulo.descripcion}
            </p>
          </div>
        </div>
      </header>

      {/* Selector rápido entre los 7 módulos */}
      <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
        {MODULOS_AMANO.map((m) => {
          const activo = m.id === moduloId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onCambiarVista(m.vistaPrincipal, m.queryPrincipal)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 border transition-all duration-200 ${
                activo
                  ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent border-transparent shadow-sm'
                  : 'bg-white dark:bg-[#1A291E] text-[#263B2B] dark:text-[#F5F1E5] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
              }`}
            >
              <span>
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
            <IconBuscar className="w-4 h-4 text-[#263B2B] dark:text-[#F5F1E5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={`Filtrar en ${modulo.nombreCorto}...`}
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-base sm:text-sm text-[#263B2B] dark:text-[#F5F1E5] placeholder:text-[#5C6E5F] dark:placeholder:text-[#A3B09A] focus:border-[#718653] dark:focus:border-[#B7C77A] focus:outline-none transition shadow-2xs"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar filtro"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#5C6E5F] dark:text-[#A3B09A] hover:bg-[#F5F1E5] dark:hover:bg-[#213326]"
              >
                <IconCerrar className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSoloOffline(false)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                !soloOffline
                  ? 'bg-white dark:bg-[#1A291E] text-[#173F46] dark:text-[#B7C77A] shadow-xs'
                  : 'text-[#5C6E5F] dark:text-[#A3B09A]'
              }`}
            >
              Todas ({herramientas.length})
            </button>
            <button
              type="button"
              onClick={() => setSoloOffline(true)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                soloOffline
                  ? 'bg-white dark:bg-[#1A291E] text-[#173F46] dark:text-[#B7C77A] shadow-xs'
                  : 'text-[#5C6E5F] dark:text-[#A3B09A]'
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
          icono={IconBuscar}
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
                className="amano-card-enter bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#718653] dark:hover:border-[#B7C77A] p-4 transition-all duration-200 flex flex-col justify-between gap-3 group"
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
                      <h2 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5] leading-snug">
                        {h.titulo}
                      </h2>
                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-0.5 leading-relaxed">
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
                        ? 'text-[#718653] dark:text-[#B7C77A] bg-[#F5F1E5] dark:bg-[#213326]'
                        : 'text-[#8C9889] hover:text-[#718653] dark:hover:text-[#B7C77A] hover:bg-[#F5F1E5] dark:hover:bg-[#213326]'
                    }`}
                    aria-label={esFav ? `Quitar ${h.titulo} de favoritos` : `Guardar ${h.titulo} en favoritos`}
                  >
                    <IconFavoritos className="w-4 h-4" filled={esFav} />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between text-xs">
                  <span className="text-[#5C6E5F] dark:text-[#A3B09A]">
                    {h.offline ? 'Disponible sin conexión' : 'Datos en vivo'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      registrarUsoHerramientaPorId(h.id);
                      onCambiarVista(h.vista, h.query);
                    }}
                    className="font-black text-[#173F46] dark:text-[#B7C77A] inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Abrir</span>
                    <IconFlechaDerecha className="w-3.5 h-3.5" />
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
          className="w-full p-4 rounded-2xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] shadow-sm hover:shadow-md hover:border-[#718653] dark:hover:border-[#B7C77A] text-left flex items-center justify-between gap-3 transition-all duration-200 group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${MODULO_ESTILOS.calculadora.badgeClass}`}
            >
              <ModuleRibbonIcon moduloId="calculadora" className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                ¿Buscas Vuelto Mixto, IVA, ISLR o Nómina LOTTT?
              </div>
              <div className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                Todas las calculadoras están reunidas en Calculadora A MANO
              </div>
            </div>
          </div>
          <IconFlechaDerecha className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}
    </div>
  );
};
