import React, { useState, useRef } from 'react';
import {
  MAPA_VENEZUELA_PATHS,
  GUAYANA_ESEQUIBA_SVG,
  RegionGeograficaPath,
  proyectarCoordenadasGeo,
} from '../data/mapPaths';
import { GUAYANA_ESEQUIBA } from '../data/venezuelaData';
import { MUNICIPIOS_COORDENADAS } from '../data/municipiosCoords';
import { AMANO_CARD_CLASS, BottomSheetModal } from './ui/DesignSystem';
import {
  IconFlechaAbajo,
  IconFlechaArriba,
  IconFlechaDerecha,
  IconInfo,
  IconMas,
  IconMenos,
  IconReiniciar,
  IconUbicacion,
  IconVolver,
} from './brand/AManoIcons';

export interface MarcadorServicioMapa {
  id: string;
  es_cluster: boolean;
  cantidad: number;
  latitud: number;
  longitud: number;
  color_hex: string;
  titulo: string;
  subtitulo: string;
  estado_id: string | null;
  establecimiento_id?: string;
}

export interface LineaRutaMapa {
  id: string;
  nombre: string;
  color_hex: string;
  coordenadas: Array<[number, number]>;
  punteada?: boolean;
  grosor?: number;
}

export interface MunicipioMapaSeleccionado {
  id: string;
  nombre: string;
  capital: string;
  estadoId: string;
  lat?: number;
  lng?: number;
}

interface VenezuelaMapProps {
  estadoSeleccionadoId?: string | null;
  municipioSeleccionado?: MunicipioMapaSeleccionado | null;
  onSeleccionarEstado?: (estadoId: string) => void;
  mostrarPuntoInteres?: { lat: number; lng: number; etiqueta: string } | null;
  alturaCompacta?: boolean;
  marcadoresServicios?: MarcadorServicioMapa[];
  marcadorActivoId?: string | null;
  onSeleccionarMarcador?: (marcador: MarcadorServicioMapa) => void;
  lineasRuta?: LineaRutaMapa[];
  lineaActivaId?: string | null;
  onSeleccionarLinea?: (linea: LineaRutaMapa) => void;
}

export const VenezuelaMap: React.FC<VenezuelaMapProps> = ({
  estadoSeleccionadoId,
  municipioSeleccionado = null,
  onSeleccionarEstado,
  mostrarPuntoInteres,
  alturaCompacta = false,
  marcadoresServicios,
  marcadorActivoId,
  onSeleccionarMarcador,
  lineasRuta,
  lineaActivaId,
  onSeleccionarLinea,
}) => {
  const [hoveredRegion, setHoveredRegion] = useState<RegionGeograficaPath | null>(null);
  const [hoveredMarcador, setHoveredMarcador] = useState<MarcadorServicioMapa | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [mostrarCapitales, setMostrarCapitales] = useState<boolean>(true);
  const [mostrarInfoEsequibo, setMostrarInfoEsequibo] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);

  const handleZoomIn = () => setZoomLevel((z) => Math.min(Number((z + 0.25).toFixed(2)), 2.5));
  const handleZoomOut = () => {
    setZoomLevel((z) => {
      const nextZ = Math.max(Number((z - 0.25).toFixed(2)), 0.85);
      if (nextZ <= 1) setPanOffset({ x: 0, y: 0 });
      return nextZ;
    });
  };
  const handleReset = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const handlePan = (dx: number, dy: number) => {
    setPanOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || zoomLevel <= 1) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Proyectar punto de interés georreferenciado
  const puntoSvg = mostrarPuntoInteres
    ? proyectarCoordenadasGeo(mostrarPuntoInteres.lng, mostrarPuntoInteres.lat)
    : null;

  // Entidad y coordenadas reales de la capital del municipio seleccionado
  const regionSeleccionada = estadoSeleccionadoId
    ? MAPA_VENEZUELA_PATHS.find((r) => r.id === estadoSeleccionadoId) || null
    : null;

  const municipioActivoEnEstado =
    municipioSeleccionado &&
    (!estadoSeleccionadoId || municipioSeleccionado.estadoId === estadoSeleccionadoId)
      ? municipioSeleccionado
      : null;

  const municipioCoord = municipioActivoEnEstado
    ? (municipioActivoEnEstado.lat != null && municipioActivoEnEstado.lng != null
        ? { lat: municipioActivoEnEstado.lat, lng: municipioActivoEnEstado.lng }
        : MUNICIPIOS_COORDENADAS[municipioActivoEnEstado.id]) ||
      (regionSeleccionada ? { lat: regionSeleccionada.lat, lng: regionSeleccionada.lng } : null)
    : null;

  const municipioSvg = municipioCoord
    ? proyectarCoordenadasGeo(municipioCoord.lng, municipioCoord.lat)
    : null;

  return (
    <div className={`relative w-full ${AMANO_CARD_CLASS} overflow-hidden flex flex-col`}>
      {/* Controles de mapa y leyendas */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 border-b border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#213326]/70 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#173F46] dark:bg-[#B7C77A] shrink-0" />
          <span className="text-xs font-black uppercase tracking-wider text-[#263B2B] dark:text-[#F5F1E5] truncate">
            Cartografía Político-Territorial de Venezuela
          </span>
          <span className="hidden sm:inline-block text-[11px] font-medium text-[#5C6E5F] dark:text-[#A3B09A] shrink-0">
            · IGVSB / Provita
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMostrarCapitales(!mostrarCapitales)}
            className={`min-h-[34px] px-2.5 py-1 text-xs rounded-lg font-bold transition ${
              mostrarCapitales
                ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                : 'bg-white dark:bg-[#1A291E] text-[#3E5343] dark:text-[#D7D2C2] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653]'
            }`}
            title="Alternar marcadores de capitales"
          >
            Capitales
          </button>
          <div className="h-4 w-px bg-[#E2DDD0] dark:bg-[#2F4736] mx-0.5" />

          {zoomLevel > 1 && (
            <div className="flex items-center gap-0.5 bg-white dark:bg-[#111B14] p-0.5 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] mr-0.5">
              <button
                type="button"
                onClick={() => handlePan(30, 0)}
                className="p-1.5 rounded text-[#3E5343] dark:text-[#D7D2C2] hover:bg-[#F5F1E5] dark:hover:bg-[#1A291E]"
                title="Mover a la izquierda"
                aria-label="Mover a la izquierda"
              >
                <IconVolver className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(0, 30)}
                className="p-1.5 rounded text-[#3E5343] dark:text-[#D7D2C2] hover:bg-[#F5F1E5] dark:hover:bg-[#1A291E]"
                title="Mover arriba"
                aria-label="Mover arriba"
              >
                <IconFlechaArriba className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(0, -30)}
                className="p-1.5 rounded text-[#3E5343] dark:text-[#D7D2C2] hover:bg-[#F5F1E5] dark:hover:bg-[#1A291E]"
                title="Mover abajo"
                aria-label="Mover abajo"
              >
                <IconFlechaAbajo className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(-30, 0)}
                className="p-1.5 rounded text-[#3E5343] dark:text-[#D7D2C2] hover:bg-[#F5F1E5] dark:hover:bg-[#1A291E]"
                title="Mover a la derecha"
                aria-label="Mover a la derecha"
              >
                <IconFlechaDerecha className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleZoomIn}
            className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A] transition shadow-2xs flex items-center justify-center"
            title="Acercar mapa (+)"
            aria-label="Acercar mapa"
          >
            <IconMas className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A] transition shadow-2xs flex items-center justify-center"
            title="Alejar mapa (-)"
            aria-label="Alejar mapa"
          >
            <IconMenos className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A] transition shadow-2xs flex items-center justify-center"
            title="Restablecer vista centrada"
            aria-label="Restablecer vista centrada"
          >
            <IconReiniciar className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Contenedor del lienzo SVG con relación de aspecto natural Mercator (1000 x 820) */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`relative w-full aspect-[1000/820] ${
          alturaCompacta ? 'max-h-[380px]' : 'max-h-[640px]'
        } bg-[#F5F1E5]/70 dark:bg-[#111B14] flex items-center justify-center p-1 sm:p-2 overflow-hidden select-none ${
          zoomLevel > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
      >
        <svg
          viewBox="0 0 1000 820"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full transition-transform duration-200 ease-out"
          style={{
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
            transformOrigin: 'center center',
          }}
        >
          <defs>
            {/* Patrón rayado/achurado institucional para el Esequibo */}
            <pattern
              id="patron-esequibo"
              width="12"
              height="12"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="12" stroke="#718653" strokeWidth="2.4" opacity="0.55" />
              <line x1="0" y1="0" x2="12" y2="0" stroke="#9A6324" strokeWidth="1.2" opacity="0.55" />
            </pattern>

            {/* Sombra suave de estados */}
            <filter id="map-shadow" x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="0" dy="1.2" stdDeviation="1.8" floodColor="#263B2B" floodOpacity="0.14" />
            </filter>

            {/* Sombreado radial para destacar la capital del municipio seleccionado */}
            <radialGradient id="sombra-capital-municipal" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#B7C77A" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#E5B875" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#E5B875" stopOpacity="0" />
            </radialGradient>

            {/* Sombreado radial suave para la capital del estado seleccionado */}
            <radialGradient id="sombra-capital-estatal" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#B7C77A" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#B7C77A" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Guayana Esequiba (Zona en Reclamación - Acuerdo de Ginebra 1966) */}
          <g
            className="cursor-pointer transition group"
            onClick={() => setMostrarInfoEsequibo(true)}
          >
            <title>Guayana Esequiba - Zona en Reclamación (Acuerdo de Ginebra de 1966)</title>
            <path
              d={GUAYANA_ESEQUIBA_SVG.d}
              fill="url(#patron-esequibo)"
              stroke="#718653"
              strokeWidth="1.8"
              strokeDasharray="5 4"
              className="hover:opacity-95 transition"
            />
            {/* Rótulo Geográfico del Esequibo */}
            <g className="pointer-events-none select-none">
              <text
                x={GUAYANA_ESEQUIBA_SVG.svgX}
                y={GUAYANA_ESEQUIBA_SVG.svgY - 8}
                textAnchor="middle"
                className="text-[11px] font-bold fill-[#263B2B] dark:fill-[#F5F1E5] tracking-wider stroke-[#FFFFFF] dark:stroke-[#111B14]"
                style={{
                  paintOrder: 'stroke',
                  strokeWidth: '3px',
                  strokeLinejoin: 'round',
                }}
              >
                GUAYANA ESEQUIBA
              </text>
              <text
                x={GUAYANA_ESEQUIBA_SVG.svgX}
                y={GUAYANA_ESEQUIBA_SVG.svgY + 6}
                textAnchor="middle"
                className="text-[9px] font-bold fill-[#87551B] dark:fill-[#E5B875] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                style={{
                  paintOrder: 'stroke',
                  strokeWidth: '2.5px',
                  strokeLinejoin: 'round',
                }}
              >
                ZONA EN RECLAMACIÓN
              </text>
              <text
                x={GUAYANA_ESEQUIBA_SVG.svgX}
                y={GUAYANA_ESEQUIBA_SVG.svgY + 18}
                textAnchor="middle"
                className="text-[8px] font-medium fill-[#3E5343] dark:fill-[#D7D2C2] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                style={{
                  paintOrder: 'stroke',
                  strokeWidth: '2.5px',
                  strokeLinejoin: 'round',
                }}
              >
                Acuerdo de Ginebra 1966
              </text>
            </g>
          </g>

          {/* Rutas vectoriales reales de los 25 Estados y Entidades */}
          {MAPA_VENEZUELA_PATHS.map((region) => {
            const isSelected = estadoSeleccionadoId === region.id;
            const isHovered = hoveredRegion?.id === region.id;

            const pathToneClass = isSelected
              ? 'fill-[#173F46] dark:fill-[#718653] stroke-[#B7C77A] dark:stroke-[#F5F1E5]'
              : isHovered
              ? 'fill-[#718653]/35 dark:fill-[#213326] stroke-[#173F46] dark:stroke-[#B7C77A]'
              : 'fill-[#FFFFFF] dark:fill-[#1A291E] stroke-[#718653]/80 dark:stroke-[#2F4736]';

            return (
              <g key={region.id}>
                <path
                  d={region.d}
                  strokeWidth={isSelected ? '2.4' : '1.15'}
                  filter="url(#map-shadow)"
                  className={`cursor-pointer transition-all duration-150 ease-in-out hover:opacity-95 ${pathToneClass}`}
                  onClick={() => onSeleccionarEstado && onSeleccionarEstado(region.id)}
                  onMouseEnter={() => setHoveredRegion(region)}
                  onMouseLeave={() => setHoveredRegion(null)}
                />
              </g>
            );
          })}

          {/* Marcadores de Capitales Oficiales de Estado */}
          {mostrarCapitales &&
            MAPA_VENEZUELA_PATHS.map((region) => {
              const isSelected = estadoSeleccionadoId === region.id;
              const isHovered = hoveredRegion?.id === region.id;
              const hayMunicipioEnEsteEstado = isSelected && Boolean(municipioActivoEnEstado && municipioSvg);

              const dotClass = hayMunicipioEnEsteEstado
                ? 'fill-[#C7BFA9] dark:fill-[#5C6E5F] stroke-[#FFFFFF] dark:stroke-[#111B14]'
                : isSelected
                ? 'fill-[#E5B875] stroke-[#173F46] dark:stroke-[#111B14]'
                : isHovered
                ? 'fill-[#B7C77A] stroke-[#173F46]'
                : 'fill-[#173F46] dark:fill-[#B7C77A] stroke-[#FFFFFF] dark:stroke-[#111B14]';

              return (
                <g
                  key={`cap-${region.id}`}
                  className="cursor-pointer pointer-events-auto"
                  onClick={() => onSeleccionarEstado && onSeleccionarEstado(region.id)}
                >
                  {isSelected && !hayMunicipioEnEsteEstado && (
                    <circle
                      cx={region.svgX}
                      cy={region.svgY}
                      r={16}
                      fill="url(#sombra-capital-estatal)"
                      className="pointer-events-none"
                    />
                  )}
                  <circle
                    cx={region.svgX}
                    cy={region.svgY}
                    r={hayMunicipioEnEsteEstado ? 3 : isSelected ? 5.5 : 3.5}
                    strokeWidth={hayMunicipioEnEsteEstado ? '1.2' : '1.5'}
                    opacity={hayMunicipioEnEsteEstado ? 0.8 : 1}
                    className={`transition-transform duration-200 ${dotClass}`}
                  />
                  {!hayMunicipioEnEsteEstado && (isSelected || isHovered || zoomLevel > 1.25) && (
                    <g className="pointer-events-none select-none">
                      {isSelected ? (
                        <>
                          <text
                            x={region.svgX}
                            y={region.svgY - 19}
                            textAnchor="middle"
                            className="text-[10.5px] font-bold fill-[#263B2B] dark:fill-[#F5F1E5] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                            style={{
                              paintOrder: 'stroke',
                              strokeWidth: '3.5px',
                              strokeLinejoin: 'round',
                            }}
                          >
                            {region.nombre}
                          </text>
                          <text
                            x={region.svgX}
                            y={region.svgY - 8}
                            textAnchor="middle"
                            className="text-[9px] font-semibold fill-[#3E5343] dark:fill-[#D7D2C2] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                            style={{
                              paintOrder: 'stroke',
                              strokeWidth: '3px',
                              strokeLinejoin: 'round',
                            }}
                          >
                            Cap.: {region.capital}
                          </text>
                        </>
                      ) : (
                        <text
                          x={region.svgX}
                          y={region.svgY - 7}
                          textAnchor="middle"
                          className="text-[9.5px] font-semibold fill-[#263B2B] dark:fill-[#F5F1E5] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                          style={{
                            paintOrder: 'stroke',
                            strokeWidth: '3px',
                            strokeLinejoin: 'round',
                          }}
                        >
                          {region.nombre} · {region.capital}
                        </text>
                      )}
                    </g>
                  )}
                </g>
              );
            })}

          {/* Zona sombreada y marcador destacado de la Capital del Municipio seleccionado */}
          {municipioActivoEnEstado && municipioSvg && (
            <g className="pointer-events-none select-none">
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={28}
                fill="url(#sombra-capital-municipal)"
              />
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={15}
                fill="#B7C77A"
                fillOpacity={0.34}
                stroke="#E5B875"
                strokeWidth="2"
                strokeDasharray="3.5 2.5"
              />
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={5.5}
                fill="#E5B875"
                stroke="#173F46"
                strokeWidth="2"
              />
              <circle cx={municipioSvg.x} cy={municipioSvg.y} r={2} fill="#9E3B33" />
              <text
                x={municipioSvg.x}
                y={municipioSvg.y - 24}
                textAnchor="middle"
                className="text-[11px] font-bold fill-[#263B2B] dark:fill-[#F5F1E5] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                style={{
                  paintOrder: 'stroke',
                  strokeWidth: '4px',
                  strokeLinejoin: 'round',
                }}
              >
                {municipioActivoEnEstado.capital}
              </text>
              <text
                x={municipioSvg.x}
                y={municipioSvg.y - 12}
                textAnchor="middle"
                className="text-[8.8px] font-semibold fill-[#87551B] dark:fill-[#E5B875] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                style={{
                  paintOrder: 'stroke',
                  strokeWidth: '3.2px',
                  strokeLinejoin: 'round',
                }}
              >
                Cap. Mnp. {municipioActivoEnEstado.nombre}
              </text>
            </g>
          )}

          {/* Líneas de corredores viales y rutas calculadas */}
          {lineasRuta &&
            lineasRuta.length > 0 &&
            lineasRuta.map((linea) => {
              if (!linea.coordenadas || linea.coordenadas.length < 2) return null;
              const puntosSvg = linea.coordenadas
                .map(([lng, lat]) => {
                  const p = proyectarCoordenadasGeo(lng, lat);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ');
              const isActiva = lineaActivaId === linea.id;
              return (
                <g
                  key={linea.id}
                  className={onSeleccionarLinea ? 'cursor-pointer' : undefined}
                  onClick={(e) => {
                    if (onSeleccionarLinea) {
                      e.stopPropagation();
                      onSeleccionarLinea(linea);
                    }
                  }}
                >
                  <title>{linea.nombre}</title>
                  <polyline
                    points={puntosSvg}
                    fill="none"
                    className="stroke-[#FFFFFF] dark:stroke-[#111B14]"
                    strokeWidth={(linea.grosor || (isActiva ? 4 : 2.6)) + 1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={isActiva ? 0.95 : 0.72}
                  />
                  <polyline
                    points={puntosSvg}
                    fill="none"
                    stroke={isActiva ? '#9E3B33' : linea.color_hex}
                    strokeWidth={linea.grosor || (isActiva ? 3.8 : 2.4)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={linea.punteada ? '6 4' : undefined}
                    opacity={isActiva ? 1 : 0.9}
                  />
                </g>
              );
            })}

          {/* Marcadores y Clústeres del Directorio Nacional y Transporte */}
          {marcadoresServicios &&
            marcadoresServicios.length > 0 &&
            marcadoresServicios.map((m) => {
              const pos = proyectarCoordenadasGeo(m.longitud, m.latitud);
              const isActive = marcadorActivoId === m.id || marcadorActivoId === m.establecimiento_id;
              const radius = m.es_cluster
                ? Math.min(14, Math.max(7.5, 6 + Math.log2(m.cantidad) * 1.4))
                : isActive
                ? 6.5
                : 4.5;

              return (
                <g
                  key={m.id}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeleccionarMarcador && onSeleccionarMarcador(m);
                  }}
                  onMouseEnter={() => setHoveredMarcador(m)}
                  onMouseLeave={() => setHoveredMarcador(null)}
                >
                  <title>{`${m.titulo} (${m.subtitulo})`}</title>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={radius}
                    fill={m.color_hex}
                    fillOpacity={m.es_cluster ? 0.9 : 0.95}
                    stroke={isActive ? '#B7C77A' : '#FFFFFF'}
                    strokeWidth={isActive ? 2.4 : 1.4}
                  />
                  {m.es_cluster && (
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      className="text-[7.5px] font-bold fill-[#F5F1E5] pointer-events-none select-none"
                    >
                      {m.cantidad > 999 ? '999+' : m.cantidad}
                    </text>
                  )}
                </g>
              );
            })}

          {/* Marcador de Punto de Interés Personalizado */}
          {puntoSvg && mostrarPuntoInteres && (
            <g className="animate-bounce pointer-events-none">
              <circle
                cx={puntoSvg.x}
                cy={puntoSvg.y}
                r={9}
                fill="#9E3B33"
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <circle cx={puntoSvg.x} cy={puntoSvg.y} r={3} fill="#FFFFFF" />
              <text
                x={puntoSvg.x}
                y={puntoSvg.y - 12}
                textAnchor="middle"
                className="text-[11px] font-bold fill-[#9E3B33] dark:fill-[#EB8B83] stroke-[#FFFFFF] dark:stroke-[#111B14]"
                style={{
                  paintOrder: 'stroke',
                  strokeWidth: '3.5px',
                  strokeLinejoin: 'round',
                }}
              >
                {mostrarPuntoInteres.etiqueta}
              </text>
            </g>
          )}

          {/* Rosa de los vientos sutil en esquina */}
          <g transform="translate(45, 750)" className="opacity-70 pointer-events-none">
            <circle cx="0" cy="0" r="18" fill="none" className="stroke-[#C7BFA9] dark:stroke-[#2F4736]" strokeWidth="1" />
            <path d="M 0 -16 L 3 0 L -3 0 Z" className="fill-[#173F46] dark:fill-[#B7C77A]" />
            <path d="M 0 16 L 3 0 L -3 0 Z" className="fill-[#718653] dark:fill-[#5C6E5F]" />
            <path d="M 16 0 L 0 3 L 0 -3 Z" className="fill-[#718653] dark:fill-[#5C6E5F]" />
            <path d="M -16 0 L 0 3 L 0 -3 Z" className="fill-[#718653] dark:fill-[#5C6E5F]" />
            <text x="0" y="-20" textAnchor="middle" className="text-[8px] font-bold fill-[#173F46] dark:fill-[#B7C77A]">
              N
            </text>
          </g>
        </svg>

        {/* Ficha Flotante al Pasar el Cursor sobre Marcador de Servicio o Entidad */}
        {hoveredMarcador ? (
          <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-[#1A291E]/95 backdrop-blur-xs border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl px-3.5 py-2.5 shadow-lg text-xs pointer-events-none max-w-xs z-20">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: hoveredMarcador.color_hex }}
              />
              <p className="font-black text-[#263B2B] dark:text-[#F5F1E5] text-sm truncate">
                {hoveredMarcador.titulo}
              </p>
            </div>
            <p className="text-[#3E5343] dark:text-[#D7D2C2] mt-0.5">{hoveredMarcador.subtitulo}</p>
            <p className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A] mt-1">
              {hoveredMarcador.es_cluster
                ? 'Haz clic para filtrar esta entidad en el directorio'
                : 'Haz clic para abrir la ficha del establecimiento'}
            </p>
          </div>
        ) : (
          hoveredRegion && (
            <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-[#1A291E]/95 backdrop-blur-xs border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl px-3.5 py-2.5 shadow-lg text-xs pointer-events-none max-w-xs z-10">
              <p className="font-black text-[#263B2B] dark:text-[#F5F1E5] text-sm">{hoveredRegion.nombre}</p>
              <p className="text-[#3E5343] dark:text-[#D7D2C2] mt-0.5">
                Capital: <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{hoveredRegion.capital}</strong>
              </p>
              <p className="text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
                Censo INE 2011:{' '}
                <strong className="text-[#173F46] dark:text-[#B7C77A]">
                  {hoveredRegion.poblacion_censo_2011.toLocaleString('es-VE')} habs.
                </strong>
              </p>
              <p className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums mt-0.5">
                Coord: {hoveredRegion.lat.toFixed(4)}°N, {Math.abs(hoveredRegion.lng).toFixed(4)}°O
              </p>
            </div>
          )
        )}

        {/* Indicador fijo de entidad / capital municipal sombreada cuando no hay hover activo */}
        {!hoveredMarcador && !hoveredRegion && regionSeleccionada && (
          <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-[#1A291E]/95 backdrop-blur-xs border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl px-3.5 py-2 shadow-sm text-xs pointer-events-none max-w-xs z-10">
            {municipioActivoEnEstado ? (
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5C6E5F] dark:text-[#A3B09A]">
                  {regionSeleccionada.nombre} · Mnp. {municipioActivoEnEstado.nombre}
                </p>
                <p className="font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5B875] border border-[#173F46] shrink-0" />
                  <span>Capital municipal: {municipioActivoEnEstado.capital}</span>
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                <p className="font-black text-[#263B2B] dark:text-[#F5F1E5] text-sm">{regionSeleccionada.nombre}</p>
                <p className="text-[#3E5343] dark:text-[#D7D2C2]">
                  Capital del estado: <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{regionSeleccionada.capital}</strong>
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Barra de estado inferior y nota cartográfica del Esequibo */}
      <div className="px-4 py-2.5 bg-[#F5F1E5] dark:bg-[#213326]/70 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-wrap items-center justify-between text-xs text-[#3E5343] dark:text-[#D7D2C2] gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#173F46] dark:bg-[#718653]" />
            <span>Entidad seleccionada</span>
          </span>
          {municipioActivoEnEstado && (
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#B7C77A]/60 border border-[#E5B875]" />
              <span className="font-bold text-[#173F46] dark:text-[#B7C77A]">
                Capital municipal: {municipioActivoEnEstado.capital}
              </span>
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-2.5 rounded-xs border border-dashed border-[#718653] bg-[#9A6324]/18 dark:bg-[#9A6324]/30" />
            <span className="font-bold text-[#87551B] dark:text-[#E5B875]">
              Guayana Esequiba (Zona en Reclamación)
            </span>
          </span>
        </div>

        {/* Leyenda obligatoria del Acuerdo de Ginebra */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] italic">
            «Territorio sujeto a controversia territorial según el Acuerdo de Ginebra del 17 de febrero de 1966»
          </span>
          <button
            type="button"
            onClick={() => setMostrarInfoEsequibo(true)}
            className="text-xs font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <IconInfo className="w-3.5 h-3.5" />
            <span>Ver Ficha Jurídica</span>
          </button>
        </div>
      </div>

      {/* Modal Criterio Geográfico Esequibo */}
      <BottomSheetModal
        abierto={mostrarInfoEsequibo}
        onCerrar={() => setMostrarInfoEsequibo(false)}
        titulo={GUAYANA_ESEQUIBA.nombre}
        subtitulo="Criterio cartográfico e histórico oficial (IGVSB)"
      >
        <div className="space-y-4 text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
          <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-[#9A6324]/12 dark:bg-[#9A6324]/25 rounded-xl border border-[#9A6324]/30">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#87551B] dark:text-[#E5B875] block">
                Superficie Territorial
              </span>
              <span className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                {GUAYANA_ESEQUIBA.superficie_km2.toLocaleString('es-VE')} km²
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#87551B] dark:text-[#E5B875] block">
                Marco Jurídico Vigente
              </span>
              <span className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                {GUAYANA_ESEQUIBA.marco_juridico}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
              <IconUbicacion className="w-4 h-4 text-[#9E3B33] dark:text-[#EB8B83]" />
              <span>Fundamentación Histórico-Jurídica:</span>
            </span>
            <p className="bg-[#F5F1E5] dark:bg-[#111B14] p-3.5 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] text-xs">
              {GUAYANA_ESEQUIBA.descripcion}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] block">
              Criterio Cartográfico Oficial:
            </span>
            <p className="text-[#5C6E5F] dark:text-[#A3B09A] italic text-xs">
              {GUAYANA_ESEQUIBA.nota_cartografica} Conforme a la legislación venezolana y los mapas oficiales del Instituto Geográfico de Venezuela Simón Bolívar (IGVSB), el territorio se representa delimitado al este por la línea media del cauce del Río Esequibo con trama diagonal distintiva de zona en reclamación.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMostrarInfoEsequibo(false)}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] text-xs font-black hover:opacity-92 transition"
          >
            Cerrar Ficha
          </button>
        </div>
      </BottomSheetModal>
    </div>
  );
};
