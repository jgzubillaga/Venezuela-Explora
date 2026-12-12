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
    <div className="space-y-3.5 sm:space-y-5">
      {/* Encabezado modular abierto con emblema propio */}
      <header className="pb-3 sm:pb-4 border-b border-[#E2E7EE] dark:border-[#233854] space-y-2 sm:space-y-3">
        <button
          type="button"
          onClick={() => onCambiarVista('inicio')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
        >
          <IconVolver className="w-3.5 h-3.5" />
          <span>Volver al inicio</span>
        </button>

        <div className="flex items-start gap-2.5 sm:gap-4">
          <ModuleRibbonIcon
            moduloId={modulo.id}
            className="w-8 h-8 sm:w-11 sm:h-11 text-[#1456A0] dark:text-[#63A4FF] shrink-0 mt-0.5"
          />
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className={`inline-block w-6 h-0.5 rounded-full ${estiloModulo.accentBarClass}`} />
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.11em] text-[#627D98] dark:text-[#8EA4BE]">
                Módulo A MANO · {herramientas.length} herramientas
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA] tracking-tight leading-tight">
              {modulo.nombre}
            </h1>
            <p className="text-xs sm:text-sm text-[#334E68] dark:text-[#CBD5E1] max-w-2xl leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
              {modulo.descripcion}
            </p>
          </div>
        </div>
      </header>

      {/* Selector rápido entre los 7 módulos */}
      <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
        {MODULOS_AMANO.map((m) => {
          const activo = m.id === moduloId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onCambiarVista(m.vistaPrincipal, m.queryPrincipal)}
              className={`min-h-[38px] sm:min-h-[42px] px-3 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 sm:gap-2 border transition-all duration-150 ${
                activo
                  ? 'bg-[#102A43] dark:bg-[#3979C9] text-white amano-icon-on-accent border-transparent shadow-xs'
                  : 'bg-white dark:bg-[#14243A] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#3979C9]'
              }`}
            >
              <ModuleRibbonIcon
                moduloId={m.id}
                className={`w-4 h-4 shrink-0 ${
                  activo ? 'text-[#F5C928] amano-icon-on-accent' : 'text-[#1456A0] dark:text-[#63A4FF]'
                }`}
              />
              <span>{m.nombreCorto}</span>
            </button>
          );
        })}
      </div>

      {/* Buscador instantáneo y filtro dentro del módulo */}
      {herramientas.length > 2 && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <IconBuscar className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={`Filtrar en ${modulo.nombreCorto}...`}
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-base sm:text-sm text-[#102A43] dark:text-[#F5F7FA] placeholder:text-[#627D98] dark:placeholder:text-[#8EA4BE] focus:border-[#1456A0] dark:focus:border-[#3979C9] focus:outline-none transition shadow-2xs"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar filtro"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#627D98] dark:text-[#8EA4BE] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A]"
              >
                <IconCerrar className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSoloOffline(false)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                !soloOffline
                  ? 'bg-white dark:bg-[#14243A] text-[#1456A0] dark:text-[#63A4FF] shadow-xs'
                  : 'text-[#627D98] dark:text-[#8EA4BE]'
              }`}
            >
              Todas ({herramientas.length})
            </button>
            <button
              type="button"
              onClick={() => setSoloOffline(true)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                soloOffline
                  ? 'bg-white dark:bg-[#14243A] text-[#1456A0] dark:text-[#63A4FF] shadow-xs'
                  : 'text-[#627D98] dark:text-[#8EA4BE]'
              }`}
            >
              Sin conexión
            </button>
          </div>
        </div>
      )}

      {/* Cuadrícula limpia de herramientas del módulo con iconografía abierta */}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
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
                className="amano-card-enter relative overflow-hidden bg-white dark:bg-[#14243A] rounded-2xl border border-[#E2E7EE] dark:border-[#233854] shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-[#1456A0] dark:hover:border-[#3979C9] p-3.5 sm:p-4.5 transition-all duration-200 flex flex-col justify-between gap-2.5 sm:gap-3.5 group"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity ${estiloModulo.accentBarClass}`}
                />
                <div className="flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      registrarUsoHerramientaPorId(h.id);
                      onCambiarVista(h.vista, h.query);
                    }}
                    className="flex items-start gap-2.5 sm:gap-3 text-left min-w-0 flex-1"
                  >
                    <Icono className="w-6 h-6 sm:w-7 sm:h-7 text-[#1456A0] dark:text-[#63A4FF] shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105" />
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF] transition-colors leading-snug">
                        {h.titulo}
                      </h2>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-0.5 sm:mt-1 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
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
                    className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center transition shrink-0 ${
                      esFav
                        ? 'text-[#1456A0] dark:text-[#F5C928] bg-[#F5C928]/16 dark:bg-[#1B2F4A]'
                        : 'text-[#627D98] hover:text-[#1456A0] dark:hover:text-[#F5C928] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A]'
                    }`}
                    aria-label={esFav ? `Quitar ${h.titulo} de favoritos` : `Guardar ${h.titulo} en favoritos`}
                  >
                    <IconFavoritos className="w-4 h-4" filled={esFav} />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between text-xs">
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">
                    {h.offline ? 'Disponible sin conexión' : 'Datos en vivo'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      registrarUsoHerramientaPorId(h.id);
                      onCambiarVista(h.vista, h.query);
                    }}
                    className="font-black text-[#1456A0] dark:text-[#63A4FF] inline-flex items-center gap-1 hover:underline"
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
          className="w-full p-4 rounded-2xl bg-[#102A43] dark:bg-[#14243A] border border-[#102A43] dark:border-[#233854] shadow-sm hover:border-[#F5C928] text-left flex items-center justify-between gap-3 transition-all duration-200 group text-white"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <ModuleRibbonIcon
              moduloId="calculadora"
              className="w-8 h-8 text-[#F5C928] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-black text-white">
                ¿Buscas Vuelto Mixto, IVA, ISLR o Nómina LOTTT?
              </div>
              <div className="text-xs text-[#CBD5E1]">
                Todas las calculadoras están reunidas en Calculadora A MANO
              </div>
            </div>
          </div>
          <IconFlechaDerecha className="w-4 h-4 text-[#F5C928] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}
    </div>
  );
};
