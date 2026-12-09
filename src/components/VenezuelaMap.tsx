import React, { useState, useRef } from 'react';
import {
  MAPA_VENEZUELA_PATHS,
  GUAYANA_ESEQUIBA_SVG,
  RegionGeograficaPath,
  proyectarCoordenadasGeo,
} from '../data/mapPaths';
import { GUAYANA_ESEQUIBA } from '../data/venezuelaData';
import { MUNICIPIOS_COORDENADAS } from '../data/municipiosCoords';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  MapPin,
  Info,
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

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
    <div className="relative w-full bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
      {/* Controles de mapa y leyendas */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/80 gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#00277A]"></span>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#00277A]">
            Cartografía Político-Territorial Oficial de Venezuela
          </span>
          <span className="hidden sm:inline-block text-[11px] font-medium text-slate-500">
            · IGVSB / Geoportal Provita
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMostrarCapitales(!mostrarCapitales)}
            className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
              mostrarCapitales
                ? 'bg-[#00277A] text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
            title="Alternar marcadores de capitales"
          >
            Capitales
          </button>
          <div className="h-4 w-px bg-slate-200 mx-1"></div>

          {zoomLevel > 1 && (
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200 mr-1">
              <button
                onClick={() => handlePan(30, 0)}
                className="p-1 rounded text-slate-600 hover:bg-white hover:text-slate-900"
                title="Mover a la izquierda"
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
              <button
                onClick={() => handlePan(0, 30)}
                className="p-1 rounded text-slate-600 hover:bg-white hover:text-slate-900"
                title="Mover arriba"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                onClick={() => handlePan(0, -30)}
                className="p-1 rounded text-slate-600 hover:bg-white hover:text-slate-900"
                title="Mover abajo"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                onClick={() => handlePan(-30, 0)}
                className="p-1 rounded text-slate-600 hover:bg-white hover:text-slate-900"
                title="Mover a la derecha"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            onClick={handleZoomIn}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition shadow-xs"
            title="Acercar mapa (+)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition shadow-xs"
            title="Alejar mapa (-)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleReset}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition shadow-xs"
            title="Restablecer vista centrada"
          >
            <RotateCcw className="w-3.5 h-3.5" />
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
        } bg-[#F8FAFC] flex items-center justify-center p-1 sm:p-2 overflow-hidden select-none ${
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
              <line x1="0" y1="0" x2="0" y2="12" stroke="#00277A" strokeWidth="2.4" opacity="0.45" />
              <line x1="0" y1="0" x2="12" y2="0" stroke="#F8D800" strokeWidth="1.2" opacity="0.6" />
            </pattern>

            {/* Sombra suave de estados */}
            <filter id="map-shadow" x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="0" dy="1.2" stdDeviation="1.8" floodColor="#00277A" floodOpacity="0.10" />
            </filter>

            {/* Sombreado radial para destacar la capital del municipio seleccionado */}
            <radialGradient id="sombra-capital-municipal" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F8D800" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#F8D800" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#F8D800" stopOpacity="0" />
            </radialGradient>

            {/* Sombreado radial suave para la capital del estado seleccionado */}
            <radialGradient id="sombra-capital-estatal" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F8D800" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F8D800" stopOpacity="0" />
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
              stroke="#00277A"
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
                className="text-[11px] font-bold fill-[#00277A] tracking-wider"
                style={{
                  paintOrder: 'stroke',
                  stroke: '#FFFFFF',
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
                className="text-[9px] font-bold fill-[#854D0E]"
                style={{
                  paintOrder: 'stroke',
                  stroke: '#FFFFFF',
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
                className="text-[8px] font-medium fill-slate-700"
                style={{
                  paintOrder: 'stroke',
                  stroke: '#FFFFFF',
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

            let fillColor = '#FFFFFF';
            if (isSelected) {
              fillColor = '#00277A'; // Azul institucional de la marca
            } else if (isHovered) {
              fillColor = '#0050B8'; // Azul exploración
            } else {
              fillColor = '#EDF2F7';
            }

            return (
              <g key={region.id}>
                <path
                  d={region.d}
                  fill={fillColor}
                  stroke={isSelected ? '#F8D800' : '#00277A'}
                  strokeWidth={isSelected ? '2.4' : '1.1'}
                  filter="url(#map-shadow)"
                  className="cursor-pointer transition-all duration-150 ease-in-out hover:opacity-95"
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
              // Si hay un municipio seleccionado en este estado, se atenúa la capital estatal
              // para que únicamente quede sombreada y destacada la capital del municipio elegido.
              const hayMunicipioEnEsteEstado = isSelected && Boolean(municipioActivoEnEstado && municipioSvg);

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
                    fill={
                      hayMunicipioEnEsteEstado
                        ? '#CBD5E1'
                        : isSelected
                        ? '#F8D800'
                        : isHovered
                        ? '#FFFFFF'
                        : '#00277A'
                    }
                    stroke={isSelected ? '#00277A' : '#FFFFFF'}
                    strokeWidth={hayMunicipioEnEsteEstado ? '1.2' : '1.5'}
                    opacity={hayMunicipioEnEsteEstado ? 0.8 : 1}
                    className="transition-transform duration-200"
                  />
                  {!hayMunicipioEnEsteEstado && (isSelected || isHovered || zoomLevel > 1.25) && (
                    <g className="pointer-events-none select-none">
                      {isSelected ? (
                        <>
                          <text
                            x={region.svgX}
                            y={region.svgY - 19}
                            textAnchor="middle"
                            className="text-[10.5px] font-bold fill-[#00277A]"
                            style={{
                              paintOrder: 'stroke',
                              stroke: '#FFFFFF',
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
                            className="text-[9px] font-semibold fill-slate-700"
                            style={{
                              paintOrder: 'stroke',
                              stroke: '#FFFFFF',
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
                          className="text-[9.5px] font-semibold fill-[#17243A]"
                          style={{
                            paintOrder: 'stroke',
                            stroke: '#FFFFFF',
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
              {/* Sombreado radial amplio alrededor de la capital municipal */}
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={28}
                fill="url(#sombra-capital-municipal)"
              />
              {/* Área sombreada delimitada de la capital del municipio */}
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={15}
                fill="#F8D800"
                fillOpacity={0.32}
                stroke="#F8D800"
                strokeWidth="2"
                strokeDasharray="3.5 2.5"
              />
              {/* Punto central de la capital del municipio */}
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={5.5}
                fill="#F8D800"
                stroke="#00277A"
                strokeWidth="2"
              />
              <circle
                cx={municipioSvg.x}
                cy={municipioSvg.y}
                r={2}
                fill="#C80010"
              />
              {/* Rótulo claro con el nombre de la capital municipal y del municipio */}
              <text
                x={municipioSvg.x}
                y={municipioSvg.y - 24}
                textAnchor="middle"
                className="text-[11px] font-bold fill-[#00277A]"
                style={{
                  paintOrder: 'stroke',
                  stroke: '#FFFFFF',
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
                className="text-[8.8px] font-semibold fill-[#854D0E]"
                style={{
                  paintOrder: 'stroke',
                  stroke: '#FFFFFF',
                  strokeWidth: '3.2px',
                  strokeLinejoin: 'round',
                }}
              >
                Cap. Mnp. {municipioActivoEnEstado.nombre}
              </text>
            </g>
          )}

          {/* Líneas de corredores viales y rutas calculadas (Fase 13 — Transporte) */}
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
                    stroke="#FFFFFF"
                    strokeWidth={(linea.grosor || (isActiva ? 4 : 2.6)) + 1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={isActiva ? 0.95 : 0.72}
                  />
                  <polyline
                    points={puntosSvg}
                    fill="none"
                    stroke={isActiva ? '#C80010' : linea.color_hex}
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
                    stroke={isActive ? '#F8D800' : '#FFFFFF'}
                    strokeWidth={isActive ? 2.4 : 1.4}
                  />
                  {m.es_cluster && (
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      className="text-[7.5px] font-bold fill-white pointer-events-none select-none"
                    >
                      {m.cantidad > 999 ? '999+' : m.cantidad}
                    </text>
                  )}
                </g>
              );
            })}

          {/* Marcador de Punto de Interés Personalizado (ej. consulta de cédula con georreferencia real) */}
          {puntoSvg && mostrarPuntoInteres && (
            <g className="animate-bounce pointer-events-none">
              <circle
                cx={puntoSvg.x}
                cy={puntoSvg.y}
                r={9}
                fill="#C80010"
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <circle
                cx={puntoSvg.x}
                cy={puntoSvg.y}
                r={3}
                fill="#FFFFFF"
              />
              <text
                x={puntoSvg.x}
                y={puntoSvg.y - 12}
                textAnchor="middle"
                className="text-[11px] font-bold fill-[#C80010]"
                style={{
                  paintOrder: 'stroke',
                  stroke: '#FFFFFF',
                  strokeWidth: '3.5px',
                  strokeLinejoin: 'round',
                }}
              >
                📍 {mostrarPuntoInteres.etiqueta}
              </text>
            </g>
          )}

          {/* Rosa de los vientos sutil en esquina */}
          <g transform="translate(45, 750)" className="opacity-60 pointer-events-none">
            <circle cx="0" cy="0" r="18" fill="none" stroke="#CBD5E1" strokeWidth="1" />
            <path d="M 0 -16 L 3 0 L -3 0 Z" fill="#00277A" />
            <path d="M 0 16 L 3 0 L -3 0 Z" fill="#94A3B8" />
            <path d="M 16 0 L 0 3 L 0 -3 Z" fill="#94A3B8" />
            <path d="M -16 0 L 0 3 L 0 -3 Z" fill="#94A3B8" />
            <text x="0" y="-20" textAnchor="middle" className="text-[8px] font-bold fill-[#00277A]">N</text>
          </g>
        </svg>

        {/* Ficha Flotante al Pasar el Cursor sobre Marcador de Servicio o Entidad */}
        {hoveredMarcador ? (
          <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-lg text-xs pointer-events-none max-w-xs z-20">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: hoveredMarcador.color_hex }}
              />
              <p className="font-bold text-[#00277A] text-sm truncate">{hoveredMarcador.titulo}</p>
            </div>
            <p className="text-slate-600 mt-0.5">{hoveredMarcador.subtitulo}</p>
            <p className="text-[10px] text-slate-500 mt-1">
              {hoveredMarcador.es_cluster
                ? 'Haz clic para filtrar esta entidad en el directorio'
                : 'Haz clic para abrir la ficha del establecimiento'}
            </p>
          </div>
        ) : (
          hoveredRegion && (
            <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-lg text-xs pointer-events-none max-w-xs animate-in fade-in zoom-in-95 z-10">
              <p className="font-bold text-[#00277A] text-sm">{hoveredRegion.nombre}</p>
              <p className="text-slate-600 mt-0.5">
                Capital: <strong className="text-slate-900">{hoveredRegion.capital}</strong>
              </p>
              <p className="text-slate-600">
                Censo INE 2011:{' '}
                <strong className="text-[#00277A]">
                  {hoveredRegion.poblacion_censo_2011.toLocaleString('es-VE')} habs.
                </strong>
              </p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                Coord: {hoveredRegion.lat.toFixed(4)}°N, {Math.abs(hoveredRegion.lng).toFixed(4)}°O
              </p>
            </div>
          )
        )}
        {/* Indicador fijo de entidad / capital municipal sombreada cuando no hay hover activo */}
        {!hoveredMarcador && !hoveredRegion && regionSeleccionada && (
          <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3.5 py-2 shadow-sm text-xs pointer-events-none max-w-xs z-10">
            {municipioActivoEnEstado ? (
              <div className="space-y-0.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {regionSeleccionada.nombre} · Mnp. {municipioActivoEnEstado.nombre}
                </p>
                <p className="font-bold text-[#00277A] flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F8D800] border border-[#00277A] shrink-0" />
                  <span>Capital municipal: {municipioActivoEnEstado.capital}</span>
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                <p className="font-bold text-[#00277A] text-sm">{regionSeleccionada.nombre}</p>
                <p className="text-slate-600">
                  Capital del estado: <strong className="text-slate-900">{regionSeleccionada.capital}</strong>
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Barra de estado inferior y nota cartográfica del Esequibo */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00277A]"></span>
            <span>Entidad seleccionada</span>
          </span>
          {municipioActivoEnEstado && (
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#F8D800]/50 border border-[#00277A]"></span>
              <span className="font-semibold text-[#00277A]">
                Capital municipal sombreada: {municipioActivoEnEstado.capital}
              </span>
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-2.5 rounded-xs border border-dashed border-[#00277A] bg-amber-100"></span>
            <span className="font-medium text-amber-950">Guayana Esequiba (Zona en Reclamación)</span>
          </span>
        </div>

        {/* Leyenda obligatoria del Acuerdo de Ginebra */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 italic">
            «Territorio sujeto a controversia territorial según el Acuerdo de Ginebra del 17 de febrero de 1966»
          </span>
          <button
            onClick={() => setMostrarInfoEsequibo(true)}
            className="text-xs font-semibold text-[#0050B8] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Ver Ficha Jurídica</span>
          </button>
        </div>
      </div>

      {/* Modal Criterio Geográfico Esequibo */}
      {mostrarInfoEsequibo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-2 text-[#00277A] font-bold text-lg pb-3 border-b border-slate-100">
              <MapPin className="w-5 h-5 text-[#C80010]" />
              <h3>{GUAYANA_ESEQUIBA.nombre}</h3>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="grid grid-cols-2 gap-2 p-3 bg-amber-50/70 rounded-xl border border-amber-200/60">
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-900 block">Superficie Territorial</span>
                  <span className="text-sm font-bold text-[#00277A]">{GUAYANA_ESEQUIBA.superficie_km2.toLocaleString('es-VE')} km²</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-900 block">Marco Jurídico Vigente</span>
                  <span className="text-sm font-bold text-amber-950">{GUAYANA_ESEQUIBA.marco_juridico}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block">Fundamentación Histórico-Jurídica:</span>
                <p className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px]">
                  {GUAYANA_ESEQUIBA.descripcion}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block">Criterio Cartográfico Oficial:</span>
                <p className="text-slate-600 italic text-[11px]">
                  {GUAYANA_ESEQUIBA.nota_cartografica} Conforme a la legislación venezolana y los mapas oficiales del Instituto Geográfico de Venezuela Simón Bolívar (IGVSB), el territorio se representa delimitado al este por la línea media del cauce del Río Esequibo con trama diagonal distintiva de zona en reclamación.
                </p>
              </div>
            </div>

            <button
              onClick={() => setMostrarInfoEsequibo(false)}
              className="mt-5 w-full py-2.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition"
            >
              Cerrar Ficha
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
