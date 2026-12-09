/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 13: Sistema Nacional de Transporte, Infraestructura y Conectividad.
 * Reutiliza el núcleo territorial central (ESTADOS_VENEZUELA), VenezuelaMap.tsx y se vincula
 * directamente con el Directorio Nacional de Servicios (Fase 12).
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { LineaRutaMapa, MarcadorServicioMapa, VenezuelaMap } from '../components/VenezuelaMap';
import { EmptyState, SkeletonCardGrid } from '../components/ui/DesignSystem';
import {
  buscarInfraestructuraTransporte,
  calcularRutaNacional,
  listarInfraestructuraTransporte,
  obtenerCapasMapaTransporte,
  obtenerCategoriasTransporte,
  obtenerDetalleInfraestructura,
  obtenerEstadisticasTransporte,
  obtenerFuentesTransporte,
  obtenerRutasCorredores,
} from '../services/transporteService';
import {
  CapaMapaTransporteId,
  CategoriaTransporteConteo,
  CategoriaTransporteId,
  CuencaAcuatica,
  EstadisticasTransporteResponse,
  FuenteTransporteAPI,
  PistaAeronautica,
  ResultadoCalculoRuta,
  RutaCorredorAPI,
  TransporteDetalleAPI,
  TransporteRegistroAPI,
} from '../types/transporte';
import {
  Anchor,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Bus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Fuel,
  Info,
  Layers,
  Loader2,
  MapPin,
  Navigation,
  Plane,
  Route,
  Search,
  X,
} from 'lucide-react';

type SeccionTransporte =
  | 'carreteras'
  | 'terrestre'
  | 'aeropuertos'
  | 'puertos'
  | 'estaciones'
  | 'rutas'
  | 'mapa'
  | 'cobertura'
  | 'fuentes';

interface TransporteViewProps {
  onAbrirTerritorio: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
  onAbrirDirectorio: (paramsQuery?: string) => void;
}

const CAPAS_MAPA_CONFIG: Array<{
  id: CapaMapaTransporteId;
  etiqueta: string;
  color: string;
}> = [
  { id: 'carreteras', etiqueta: 'Carreteras troncales', color: '#00277A' },
  { id: 'puentes_tuneles', etiqueta: 'Puentes y túneles', color: '#7C3AED' },
  { id: 'terminales', etiqueta: 'Terminales y metro', color: '#0050B8' },
  { id: 'aeropuertos', etiqueta: 'Aeropuertos', color: '#0284C7' },
  { id: 'puertos', etiqueta: 'Puertos y muelles', color: '#0F766E' },
  { id: 'estaciones_servicio', etiqueta: 'Estaciones de servicio', color: '#D97706' },
];

const CUENCAS_ACUATICAS: Array<{ id: CuencaAcuatica | ''; etiqueta: string }> = [
  { id: '', etiqueta: 'Todas las cuencas' },
  { id: 'mar_caribe', etiqueta: 'Mar Caribe' },
  { id: 'lago_maracaibo', etiqueta: 'Lago de Maracaibo' },
  { id: 'rio_orinoco', etiqueta: 'Río Orinoco' },
  { id: 'delta_orinoco', etiqueta: 'Delta del Orinoco' },
  { id: 'region_insular', etiqueta: 'Región Insular' },
  { id: 'oceano_atlantico', etiqueta: 'Océano Atlántico' },
];

const SECCION_A_CATEGORIA: Partial<Record<SeccionTransporte, CategoriaTransporteId>> = {
  carreteras: 'infraestructura_vial',
  terrestre: 'transporte_terrestre',
  aeropuertos: 'aeropuertos',
  puertos: 'puertos',
  estaciones: 'estaciones_movilidad',
};

function validarUrlSegura(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatearDuracion(minutos: number | null): string {
  if (minutos === null || !Number.isFinite(minutos)) return 'No disponible';
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  if (h === 0) return `${m} min`;
  return `${h} h ${m.toString().padStart(2, '0')} min`;
}

function etiquetaEstadoOperativo(estado: string): string {
  switch (estado) {
    case 'confirmado':
      return 'Verificado en catálogo';
    case 'cartografiado_no_verificado':
      return 'Cartografiado · operatividad no confirmada';
    case 'reportado_parcial':
      return 'Datos parciales · verificar operatividad';
    case 'cerrado_inactivo':
      return 'Reportado inactivo / cerrado';
    default:
      return 'Cartografiado';
  }
}

function etiquetaCuenca(cuenca?: string): string {
  const f = CUENCAS_ACUATICAS.find((c) => c.id === cuenca);
  return f ? f.etiqueta : cuenca ? cuenca.replace(/_/g, ' ') : 'No especificada';
}

export const TransporteView: React.FC<TransporteViewProps> = ({
  onAbrirTerritorio,
  onAbrirDirectorio,
}) => {
  const [seccion, setSeccion] = useState<SeccionTransporte>('carreteras');

  // Catálogos globales
  const [categorias, setCategorias] = useState<CategoriaTransporteConteo[]>([]);
  const [estadisticas, setEstadisticas] = useState<EstadisticasTransporteResponse | null>(null);
  const [fuentes, setFuentes] = useState<FuenteTransporteAPI[]>([]);
  const [corredores, setCorredores] = useState<RutaCorredorAPI[]>([]);
  const [corredorActivoId, setCorredorActivoId] = useState<string | null>(null);

  // Filtros y resultados de infraestructura
  const [busqueda, setBusqueda] = useState('');
  const [estadoId, setEstadoId] = useState('');
  const [municipioId, setMunicipioId] = useState('');
  const [subcategoriaId, setSubcategoriaId] = useState('');
  const [cuencaId, setCuencaId] = useState<CuencaAcuatica | ''>('');
  const [soloIata, setSoloIata] = useState(false);
  const [orden, setOrden] = useState<'relevancia' | 'nombre'>('relevancia');
  const [pagina, setPagina] = useState(1);

  const [cargandoLista, setCargandoLista] = useState(false);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [resultados, setResultados] = useState<TransporteRegistroAPI[]>([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);

  // Estado de cálculo de rutas y distancias
  const [origenEstadoId, setOrigenEstadoId] = useState('distrito-capital');
  const [origenMunicipioId, setOrigenMunicipioId] = useState('');
  const [destinoEstadoId, setDestinoEstadoId] = useState('carabobo');
  const [destinoMunicipioId, setDestinoMunicipioId] = useState('');
  const [calculandoRuta, setCalculandoRuta] = useState(false);
  const [errorRuta, setErrorRuta] = useState<string | null>(null);
  const [resultadoRuta, setResultadoRuta] = useState<ResultadoCalculoRuta | null>(null);
  const [alternativaActivaIdx, setAlternativaActivaIdx] = useState(0);

  // Estado de mapa por capas
  const [capasActivas, setCapasActivas] = useState<CapaMapaTransporteId[]>([
    'carreteras',
    'puentes_tuneles',
    'terminales',
    'aeropuertos',
    'puertos',
  ]);
  const [estadoMapaId, setEstadoMapaId] = useState('');
  const [cargandoMapa, setCargandoMapa] = useState(false);
  const [mapaLineas, setMapaLineas] = useState<LineaRutaMapa[]>([]);
  const [mapaMarcadores, setMapaMarcadores] = useState<MarcadorServicioMapa[]>([]);
  const [mapaResumen, setMapaResumen] = useState({ total_puntos: 0, total_lineas: 0, agrupado: false });

  // Modal de detalle técnico
  const [detalleActivo, setDetalleActivo] = useState<TransporteDetalleAPI | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const estadosOrdenados = useMemo(
    () => [...ESTADOS_VENEZUELA].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    []
  );

  const municipiosFiltro = useMemo(() => {
    if (!estadoId) return [];
    const est = ESTADOS_VENEZUELA.find((e) => e.id === estadoId);
    return est ? [...est.municipios].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : [];
  }, [estadoId]);

  const municipiosOrigen = useMemo(() => {
    const est = ESTADOS_VENEZUELA.find((e) => e.id === origenEstadoId);
    return est ? [...est.municipios].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : [];
  }, [origenEstadoId]);

  const municipiosDestino = useMemo(() => {
    const est = ESTADOS_VENEZUELA.find((e) => e.id === destinoEstadoId);
    return est ? [...est.municipios].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : [];
  }, [destinoEstadoId]);

  const abrirDetalle = useCallback(async (id: string) => {
    setCargandoDetalle(true);
    try {
      const det = await obtenerDetalleInfraestructura(id);
      setDetalleActivo(det);
    } catch {
      // mantener silencioso si el registro no existe
    } finally {
      setCargandoDetalle(false);
    }
  }, []);

  // Carga inicial de metadatos, corredores, estadísticas y parámetros del hash
  useEffect(() => {
    Promise.all([
      obtenerCategoriasTransporte(),
      obtenerEstadisticasTransporte(),
      obtenerFuentesTransporte(),
      obtenerRutasCorredores(),
    ])
      .then(([cats, stats, fts, rts]) => {
        setCategorias(cats);
        setEstadisticas(stats);
        setFuentes(fts);
        setCorredores(rts.rutas || []);
      })
      .catch(() => {
        // manejado por estado vacío
      });

    // Sincronizar deep-link inicial (#transporte?tab=...&q=...&id=...&estado=...)
    const hash = window.location.hash;
    const [, query] = hash.slice(1).split('?');
    if (query) {
      const params = new URLSearchParams(query);
      const tabParam = params.get('tab') as SeccionTransporte | null;
      const qParam = params.get('q');
      const idParam = params.get('id');
      const estParam = params.get('estado');

      if (
        tabParam &&
        ['carreteras', 'terrestre', 'aeropuertos', 'puertos', 'estaciones', 'rutas', 'mapa', 'cobertura', 'fuentes'].includes(
          tabParam
        )
      ) {
        setSeccion(tabParam);
      }
      if (estParam) setEstadoId(estParam);
      if (qParam) {
        setBusqueda(qParam);
        // Si vino desde el buscador general con consulta libre, detectar categoría inteligente
        buscarInfraestructuraTransporte(qParam, 1, 18)
          .then((resp) => {
            if (resp.interpretacion?.categoria_id) {
              const mapBack: Record<CategoriaTransporteId, SeccionTransporte> = {
                infraestructura_vial: 'carreteras',
                transporte_terrestre: 'terrestre',
                aeropuertos: 'aeropuertos',
                puertos: 'puertos',
                estaciones_movilidad: 'estaciones',
              };
              setSeccion(mapBack[resp.interpretacion.categoria_id]);
            }
          })
          .catch(() => {});
      }
      if (idParam) {
        abrirDetalle(idParam);
      }
    }
  }, [abrirDetalle]);

  // Cargar listado paginado cuando cambia sección de directorio o filtros
  const categoriaActiva = SECCION_A_CATEGORIA[seccion];

  useEffect(() => {
    if (!categoriaActiva) return;
    const controller = new AbortController();
    setCargandoLista(true);
    setErrorLista(null);

    listarInfraestructuraTransporte(
      {
        categoria: categoriaActiva,
        subcategoria: subcategoriaId || undefined,
        estado: estadoId || undefined,
        municipio: municipioId || undefined,
        cuenca: seccion === 'puertos' && cuencaId ? cuencaId : undefined,
        con_iata: seccion === 'aeropuertos' ? soloIata : undefined,
        q: busqueda.trim() || undefined,
        orden,
        page: pagina,
        limit: 18,
      },
      controller.signal
    )
      .then((resp) => {
        if (!controller.signal.aborted) {
          setResultados(resp.resultados || []);
          setTotalResultados(resp.total || 0);
          setTotalPaginas(resp.total_paginas || 1);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setErrorLista(err?.message || 'Error consultando la infraestructura de transporte.');
          setResultados([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoLista(false);
      });

    return () => controller.abort();
  }, [categoriaActiva, subcategoriaId, estadoId, municipioId, cuencaId, soloIata, busqueda, orden, pagina, seccion]);

  // Cargar capas cartográficas cuando se entra en Mapa por capas
  useEffect(() => {
    if (seccion !== 'mapa') return;
    setCargandoMapa(true);
    obtenerCapasMapaTransporte({
      capas: capasActivas,
      estado: estadoMapaId || undefined,
    })
      .then((resp) => {
        setMapaLineas(
          (resp.lineas || []).map((l) => ({
            id: l.id,
            nombre: l.codigo ? `${l.codigo} · ${l.nombre}` : l.nombre,
            color_hex: l.color_hex,
            coordenadas: l.coordenadas,
            grosor: 2.5,
          }))
        );
        setMapaMarcadores(resp.marcadores || []);
        setMapaResumen({
          total_puntos: resp.total_puntos,
          total_lineas: resp.total_lineas,
          agrupado: resp.agrupado,
        });
      })
      .catch(() => {
        setMapaLineas([]);
        setMapaMarcadores([]);
      })
      .finally(() => setCargandoMapa(false));
  }, [seccion, capasActivas, estadoMapaId]);

  // Calcular ruta inicial al entrar a la sección de rutas si no existe cálculo previo
  const ejecutarCalculoRuta = useCallback(async () => {
    if (!origenEstadoId || !destinoEstadoId) return;
    setCalculandoRuta(true);
    setErrorRuta(null);
    setAlternativaActivaIdx(0);
    try {
      const resp = await calcularRutaNacional({
        origen_estado: origenEstadoId,
        origen_municipio: origenMunicipioId || undefined,
        destino_estado: destinoEstadoId,
        destino_municipio: destinoMunicipioId || undefined,
      });
      setResultadoRuta(resp);
    } catch (err: any) {
      setErrorRuta(err?.message || 'No se pudo calcular la ruta seleccionada.');
      setResultadoRuta(null);
    } finally {
      setCalculandoRuta(false);
    }
  }, [origenEstadoId, origenMunicipioId, destinoEstadoId, destinoMunicipioId]);

  useEffect(() => {
    if (seccion === 'rutas' && !resultadoRuta && !calculandoRuta) {
      ejecutarCalculoRuta();
    }
  }, [seccion, resultadoRuta, calculandoRuta, ejecutarCalculoRuta]);

  const cambiarSeccion = (nueva: SeccionTransporte) => {
    setSeccion(nueva);
    setSubcategoriaId('');
    setCuencaId('');
    setSoloIata(false);
    setPagina(1);
  };

  const toggleCapa = (capa: CapaMapaTransporteId) => {
    setCapasActivas((prev) =>
      prev.includes(capa) ? prev.filter((c) => c !== capa) : [...prev, capa]
    );
  };

  const subcategoriasActuales = useMemo(() => {
    if (!categoriaActiva) return [];
    const cat = categorias.find((c) => c.id === categoriaActiva);
    return cat ? cat.subcategorias.filter((s) => s.total > 0) : [];
  }, [categorias, categoriaActiva]);

  // Líneas y marcadores para la vista de Carreteras y Corredores
  const corredoresFiltrados = useMemo(() => {
    if (!estadoId) return corredores;
    return corredores.filter((c) => c.estados_recorridos.includes(estadoId));
  }, [corredores, estadoId]);

  const lineasCorredoresMapa: LineaRutaMapa[] = useMemo(
    () =>
      corredoresFiltrados
        .filter((c) => c.geometria_linea && c.geometria_linea.length >= 2)
        .map((c) => ({
          id: c.id,
          nombre: `${c.codigo} · ${c.nombre}`,
          color_hex: c.id === corredorActivoId ? '#C80010' : '#00277A',
          coordenadas: c.geometria_linea,
          grosor: c.id === corredorActivoId ? 4 : 2.3,
        })),
    [corredoresFiltrados, corredorActivoId]
  );

  // Líneas y marcadores para la vista de Cálculo de Rutas
  const lineasCalculoRuta: LineaRutaMapa[] = useMemo(() => {
    if (!resultadoRuta) return [];
    const lineas: LineaRutaMapa[] = [];
    // Línea geodésica en línea recta (punteada gris)
    lineas.push({
      id: 'linea-recta',
      nombre: `Distancia en línea recta (${resultadoRuta.metricas.distancia_linea_recta_km} km)`,
      color_hex: '#64748B',
      coordenadas: [
        [resultadoRuta.origen.lng, resultadoRuta.origen.lat],
        [resultadoRuta.destino.lng, resultadoRuta.destino.lat],
      ],
      punteada: true,
      grosor: 1.8,
    });
    // Trazado vial OSRM (activo o alternativa seleccionada)
    if (resultadoRuta.alternativas && resultadoRuta.alternativas.length > 0) {
      resultadoRuta.alternativas.forEach((alt, idx) => {
        if (idx !== alternativaActivaIdx) {
          lineas.push({
            id: `ruta-alt-${idx}`,
            nombre: `Alternativa ${alt.indice} (${alt.distancia_carretera_km} km)`,
            color_hex: '#94A3B8',
            coordenadas: alt.geometria_linea,
            grosor: 2.2,
          });
        }
      });
      const activa = resultadoRuta.alternativas[alternativaActivaIdx] || resultadoRuta.alternativas[0];
      lineas.push({
        id: `ruta-activa-${activa.indice}`,
        nombre: `Ruta por carretera (${activa.distancia_carretera_km} km)`,
        color_hex: '#00277A',
        coordenadas: activa.geometria_linea,
        grosor: 3.8,
      });
    } else if (resultadoRuta.geometria_linea.length >= 2 && resultadoRuta.motor_carretera_disponible) {
      lineas.push({
        id: 'ruta-principal',
        nombre: 'Ruta por carretera',
        color_hex: '#00277A',
        coordenadas: resultadoRuta.geometria_linea,
        grosor: 3.8,
      });
    }
    return lineas;
  }, [resultadoRuta, alternativaActivaIdx]);

  const marcadoresCalculoRuta: MarcadorServicioMapa[] = useMemo(() => {
    if (!resultadoRuta) return [];
    return [
      {
        id: 'ruta-origen',
        es_cluster: false,
        cantidad: 1,
        latitud: resultadoRuta.origen.lat,
        longitud: resultadoRuta.origen.lng,
        color_hex: '#059669',
        titulo: `Origen: ${resultadoRuta.origen.nombre}`,
        subtitulo: resultadoRuta.origen.estado_nombre || 'Venezuela',
        estado_id: resultadoRuta.origen.estado_id,
      },
      {
        id: 'ruta-destino',
        es_cluster: false,
        cantidad: 1,
        latitud: resultadoRuta.destino.lat,
        longitud: resultadoRuta.destino.lng,
        color_hex: '#C80010',
        titulo: `Destino: ${resultadoRuta.destino.nombre}`,
        subtitulo: resultadoRuta.destino.estado_nombre || 'Venezuela',
        estado_id: resultadoRuta.destino.estado_id,
      },
    ];
  }, [resultadoRuta]);

  const tabsPrincipales: Array<{ id: SeccionTransporte; etiqueta: string; icono: any }> = [
    { id: 'carreteras', etiqueta: 'Carreteras y rutas', icono: Route },
    { id: 'terrestre', etiqueta: 'Transporte terrestre', icono: Bus },
    { id: 'aeropuertos', etiqueta: 'Aeropuertos', icono: Plane },
    { id: 'puertos', etiqueta: 'Puertos', icono: Anchor },
    { id: 'estaciones', etiqueta: 'Estaciones de servicio', icono: Fuel },
    { id: 'rutas', etiqueta: 'Calcular distancias', icono: Navigation },
  ];

  const tabsComplementarias: Array<{ id: SeccionTransporte; etiqueta: string; icono: any }> = [
    { id: 'mapa', etiqueta: 'Mapa por capas', icono: Layers },
    { id: 'cobertura', etiqueta: 'Cobertura', icono: BarChart3 },
    { id: 'fuentes', etiqueta: 'Fuentes', icono: BookOpen },
  ];

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Encabezado institucional sobrio y cifras en línea (sin píldoras decorativas) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-marmelad text-xl sm:text-2xl font-bold text-[#00277A] tracking-tight">
              Transporte, Infraestructura y Conectividad
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Red vial nacional, terminales, sistemas ferroviarios, aeropuertos, puertos marítimos y fluviales,
              estaciones de servicio y cálculo de distancias integrado al núcleo territorial de Venezuela.
            </p>
          </div>
          {estadisticas && (
            <div className="text-xs text-slate-600 font-medium tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                <strong className="text-[#00277A]">
                  {estadisticas.resumen.total_registros.toLocaleString('es-VE')}
                </strong>{' '}
                infraestructuras
              </span>
              <span className="text-slate-300">·</span>
              <span>
                <strong className="text-[#00277A]">{estadisticas.resumen.total_rutas_corredores}</strong> corredores viales
              </span>
              <span className="text-slate-300">·</span>
              <span>
                <strong className="text-[#00277A]">
                  {estadisticas.resumen.entidades_con_datos}/{estadisticas.resumen.total_entidades_canonicas}
                </strong>{' '}
                entidades
              </span>
              <span className="text-slate-300">·</span>
              <span>
                <strong className="text-[#00277A]">{estadisticas.resumen.porcentaje_georreferenciados}%</strong> georreferenciados
              </span>
            </div>
          )}
        </div>

        {/* Navegación principal del módulo (6 áreas requeridas + 3 herramientas transversales) */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {tabsPrincipales.map((t) => {
              const Icono = t.icono;
              const activo = seccion === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => cambiarSeccion(t.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                    activo
                      ? 'bg-[#00277A] text-white border-[#00277A] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#00277A] hover:text-[#00277A]'
                  }`}
                >
                  <Icono className={`w-4 h-4 ${activo ? 'text-[#F8D800]' : 'text-slate-500'}`} />
                  <span>{t.etiqueta}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
              Vistas transversales:
            </span>
            {tabsComplementarias.map((t) => {
              const Icono = t.icono;
              const activo = seccion === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => cambiarSeccion(t.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    activo
                      ? 'bg-blue-50 text-[#00277A] border border-[#00277A]/30'
                      : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <Icono className="w-3.5 h-3.5" />
                  <span>{t.etiqueta}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECCIÓN 6: CALCULADOR DE DISTANCIAS Y RUTAS (OSRM + HAVERSINE)    */}
      {/* ================================================================= */}
      {seccion === 'rutas' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
            <div>
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Cálculo de Distancias y Rutas entre Entidades y Municipios
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Diferencia explícitamente la distancia geodésica en línea recta, la distancia vial por carretera
                sobre OpenStreetMap (OSRM) y el tiempo estimado teórico sin tráfico en vivo.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
              {/* Origen */}
              <div className="md:col-span-5 space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
                  Origen
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={origenEstadoId}
                    onChange={(e) => {
                      setOrigenEstadoId(e.target.value);
                      setOrigenMunicipioId('');
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800"
                    aria-label="Estado de origen"
                  >
                    {estadosOrdenados.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nombre} ({e.capital})
                      </option>
                    ))}
                  </select>
                  <select
                    value={origenMunicipioId}
                    onChange={(e) => setOrigenMunicipioId(e.target.value)}
                    className="min-h-[44px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800"
                    aria-label="Municipio de origen"
                  >
                    <option value="">Capital estadal</option>
                    {municipiosOrigen.map((m) => (
                      <option key={m.id} value={m.id}>
                        Mnp. {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Botón intercambiar */}
              <div className="md:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const oEst = origenEstadoId;
                    const oMun = origenMunicipioId;
                    setOrigenEstadoId(destinoEstadoId);
                    setOrigenMunicipioId(destinoMunicipioId);
                    setDestinoEstadoId(oEst);
                    setDestinoMunicipioId(oMun);
                  }}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#00277A] flex items-center justify-center transition"
                  title="Intercambiar origen y destino"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              {/* Destino */}
              <div className="md:col-span-5 space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C80010] block">
                  Destino
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={destinoEstadoId}
                    onChange={(e) => {
                      setDestinoEstadoId(e.target.value);
                      setDestinoMunicipioId('');
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800"
                    aria-label="Estado de destino"
                  >
                    {estadosOrdenados.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nombre} ({e.capital})
                      </option>
                    ))}
                  </select>
                  <select
                    value={destinoMunicipioId}
                    onChange={(e) => setDestinoMunicipioId(e.target.value)}
                    className="min-h-[44px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800"
                    aria-label="Municipio de destino"
                  >
                    <option value="">Capital estadal</option>
                    {municipiosDestino.map((m) => (
                      <option key={m.id} value={m.id}>
                        Mnp. {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { label: 'Caracas → Valencia', o: 'distrito-capital', d: 'carabobo' },
                  { label: 'Caracas → Maracaibo', o: 'distrito-capital', d: 'zulia' },
                  { label: 'Barquisimeto → San Cristóbal', o: 'lara', d: 'tachira' },
                  { label: 'Caracas → Margarita (Insular)', o: 'distrito-capital', d: 'nueva-esparta' },
                ].map((ej) => (
                  <button
                    key={ej.label}
                    type="button"
                    onClick={() => {
                      setOrigenEstadoId(ej.o);
                      setOrigenMunicipioId('');
                      setDestinoEstadoId(ej.d);
                      setDestinoMunicipioId('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#00277A] font-medium transition"
                  >
                    {ej.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={ejecutarCalculoRuta}
                disabled={calculandoRuta}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#00277A] hover:bg-[#0050B8] disabled:opacity-60 text-white text-xs font-semibold transition flex items-center gap-2"
              >
                {calculandoRuta ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                <span>Calcular distancia y ruta</span>
              </button>
            </div>
          </div>

          {errorRuta && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{errorRuta}</div>
          )}

          {resultadoRuta && (
            <div className="space-y-4">
              {/* 4 métricas estrictamente diferenciadas */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">Distancia en línea recta</span>
                  <span className="text-xl font-bold text-[#00277A] tabular-nums mt-1 block">
                    {resultadoRuta.metricas.distancia_linea_recta_km.toLocaleString('es-VE')} km
                  </span>
                  <span className="text-[11px] text-slate-500">Cálculo geodésico Haversine</span>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">Distancia por carretera</span>
                  <span className="text-xl font-bold text-[#00277A] tabular-nums mt-1 block">
                    {resultadoRuta.alternativas[alternativaActivaIdx]?.distancia_carretera_km !== undefined
                      ? `${resultadoRuta.alternativas[alternativaActivaIdx].distancia_carretera_km.toLocaleString('es-VE')} km`
                      : resultadoRuta.metricas.distancia_carretera_km !== null
                      ? `${resultadoRuta.metricas.distancia_carretera_km.toLocaleString('es-VE')} km`
                      : 'No aplicable'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {resultadoRuta.motor_carretera_disponible ? 'Red vial OSM (OSRM)' : 'Requiere conexión aérea o marítima'}
                  </span>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">Tiempo estimado teórico</span>
                  <span className="text-xl font-bold text-slate-900 tabular-nums mt-1 block">
                    {formatearDuracion(
                      resultadoRuta.alternativas[alternativaActivaIdx]?.tiempo_estimado_teorico_min ??
                        resultadoRuta.metricas.tiempo_estimado_teorico_min
                    )}
                  </span>
                  <span className="text-[11px] text-slate-500">Sin tráfico, paradas ni estado vial</span>
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">Tiempo real de viaje</span>
                  <span className="text-base font-bold text-slate-700 mt-1.5 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>No disponible</span>
                  </span>
                  <span className="text-[11px] text-slate-500">Sin proveedor de tráfico en vivo</span>
                </div>
              </div>

              {resultadoRuta.nota && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{resultadoRuta.nota}</span>
                </div>
              )}

              {/* Mapa reutilizando VenezuelaMap.tsx + panel lateral de alternativas y conectividad modal */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <VenezuelaMap
                    lineasRuta={lineasCalculoRuta}
                    marcadoresServicios={marcadoresCalculoRuta}
                    estadoSeleccionadoId={destinoEstadoId}
                  />
                </div>

                <div className="space-y-3">
                  {/* Alternativas viales */}
                  {resultadoRuta.alternativas.length > 0 && (
                    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Trazados viales (OSRM / OSM)
                      </h3>
                      {resultadoRuta.alternativas.map((alt, idx) => (
                        <button
                          key={alt.indice}
                          type="button"
                          onClick={() => setAlternativaActivaIdx(idx)}
                          className={`w-full min-h-[44px] p-2.5 rounded-lg border text-left transition flex items-center justify-between text-xs ${
                            alternativaActivaIdx === idx
                              ? 'border-[#00277A] bg-blue-50/70 text-[#00277A]'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="font-semibold">
                            {idx === 0 ? 'Ruta principal' : `Alternativa ${alt.indice}`}
                          </span>
                          <span className="tabular-nums font-medium">
                            {alt.distancia_carretera_km} km · {formatearDuracion(alt.tiempo_estimado_teorico_min)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Corredores troncales relacionados */}
                  {resultadoRuta.corredores_relacionados.length > 0 && (
                    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Corredores troncales vinculados
                      </h3>
                      <ul className="space-y-1.5 text-xs">
                        {resultadoRuta.corredores_relacionados.map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 text-slate-700">
                            <span className="truncate">
                              <strong className="text-[#00277A]">{c.codigo}</strong> · {c.nombre}
                            </span>
                            {c.longitud_referencial_km && (
                              <span className="text-slate-500 tabular-nums shrink-0">{c.longitud_referencial_km} km</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Conectividad aérea y portuaria en origen y destino */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Nodos aéreos y portuarios vinculados
                    </h3>

                    {resultadoRuta.conectividad_modal.aeropuertos_origen.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-500 block">
                          Aeropuertos en {resultadoRuta.origen.estado_nombre}
                        </span>
                        {resultadoRuta.conectividad_modal.aeropuertos_origen.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => abrirDetalle(a.id)}
                            className="w-full text-left text-xs text-[#0050B8] hover:underline flex items-center justify-between py-0.5"
                          >
                            <span className="truncate">{a.nombre}</span>
                            <span className="font-mono text-[11px] text-slate-600 shrink-0 ml-2">
                              {[a.iata, a.oaci].filter(Boolean).join(' / ')}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {resultadoRuta.conectividad_modal.aeropuertos_destino.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <span className="text-[11px] font-semibold text-slate-500 block">
                          Aeropuertos en {resultadoRuta.destino.estado_nombre}
                        </span>
                        {resultadoRuta.conectividad_modal.aeropuertos_destino.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => abrirDetalle(a.id)}
                            className="w-full text-left text-xs text-[#0050B8] hover:underline flex items-center justify-between py-0.5"
                          >
                            <span className="truncate">{a.nombre}</span>
                            <span className="font-mono text-[11px] text-slate-600 shrink-0 ml-2">
                              {[a.iata, a.oaci].filter(Boolean).join(' / ')}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {resultadoRuta.conectividad_modal.puertos_destino.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <span className="text-[11px] font-semibold text-slate-500 block">
                          Puertos en {resultadoRuta.destino.estado_nombre}
                        </span>
                        {resultadoRuta.conectividad_modal.puertos_destino.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => abrirDetalle(p.id)}
                            className="w-full text-left text-xs text-[#0F766E] hover:underline truncate block py-0.5"
                          >
                            {p.nombre}
                          </button>
                        ))}
                      </div>
                    )}

                    <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
                      {resultadoRuta.metricas.aviso_tiempo_real}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SECCIÓN TRANSVERSAL: MAPA POR CAPAS (VenezuelaMap.tsx)            */}
      {/* ================================================================= */}
      {seccion === 'mapa' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                  Mapa Nacional de Conectividad por Capas
                </h2>
                <p className="text-xs text-slate-600">
                  Visualización sobre la cartografía oficial de A mano · {mapaResumen.total_lineas} corredores y{' '}
                  {mapaResumen.total_puntos.toLocaleString('es-VE')} nodos activos
                </p>
              </div>
              <select
                value={estadoMapaId}
                onChange={(e) => setEstadoMapaId(e.target.value)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium text-slate-800"
                aria-label="Filtrar mapa por entidad federal"
              >
                <option value="">Toda Venezuela (25 entidades)</option>
                {estadosOrdenados.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {CAPAS_MAPA_CONFIG.map((c) => {
                const activa = capasActivas.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCapa(c.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-2 ${
                      activa
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span>{c.etiqueta}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            {cargandoMapa && (
              <div className="absolute top-14 right-4 z-20 bg-white/90 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#00277A] flex items-center gap-1.5 shadow-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Actualizando capas...</span>
              </div>
            )}
            <VenezuelaMap
              estadoSeleccionadoId={estadoMapaId || null}
              onSeleccionarEstado={(id) => setEstadoMapaId((prev) => (prev === id ? '' : id))}
              lineasRuta={mapaLineas}
              marcadoresServicios={mapaMarcadores}
              onSeleccionarMarcador={(m) => {
                if (m.es_cluster && m.estado_id) {
                  setEstadoMapaId(m.estado_id);
                } else if (m.establecimiento_id) {
                  abrirDetalle(m.establecimiento_id);
                }
              }}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SECCIÓN TRANSVERSAL: COBERTURA NACIONAL (25 ENTIDADES + ESEQUIBO) */}
      {/* ================================================================= */}
      {seccion === 'cobertura' && estadisticas && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Cobertura Nacional de Infraestructura de Transporte
              </h2>
              <p className="text-xs text-slate-600">
                Distribución verificada en las 25 entidades federales canónicas y estado documental de la Guayana Esequiba.
              </p>
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              Vinculados al Directorio Nacional: <strong>{estadisticas.resumen.total_vinculados_directorio}</strong> · Sin estado confirmado:{' '}
              <strong>{estadisticas.resumen.registros_sin_estado_asignado}</strong>
            </div>
          </div>

          {/* Tarjetas responsivas para móvil */}
          <div className="md:hidden divide-y divide-slate-100 -mx-4 border-t border-slate-100">
            {estadisticas.cobertura_entidades.map((ent) => (
              <div key={ent.estado_id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{ent.estado_nombre}</div>
                    <div className="text-[11px] text-slate-500">{ent.capital}</div>
                  </div>
                  <span className="text-sm font-bold text-[#00277A] tabular-nums">
                    {ent.total_registros.toLocaleString('es-VE')} nodos
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 tabular-nums">
                  Vial: {ent.infraestructura_vial} · Terrestre: {ent.transporte_terrestre} · Aéreo: {ent.aeropuertos} · Puertos: {ent.puertos} · Estaciones: {ent.estaciones_movilidad}
                </div>
                {ent.total_registros > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEstadoMapaId(ent.estado_id);
                      setSeccion('mapa');
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-blue-50 text-[#00277A] text-xs font-semibold hover:bg-blue-100 transition"
                  >
                    Ver en mapa por capas
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Sin registros verificados</span>
                )}
              </div>
            ))}
          </div>

          {/* Tabla completa para tabletas y escritorio */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Entidad federal</th>
                  <th className="py-2.5 px-2 text-right">Total</th>
                  <th className="py-2.5 px-2 text-right">Vial</th>
                  <th className="py-2.5 px-2 text-right">Terrestre</th>
                  <th className="py-2.5 px-2 text-right">Aéreo</th>
                  <th className="py-2.5 px-2 text-right">Puertos</th>
                  <th className="py-2.5 px-2 text-right">Estaciones</th>
                  <th className="py-2.5 pl-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {estadisticas.cobertura_entidades.map((ent) => (
                  <tr key={ent.estado_id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900">{ent.estado_nombre}</div>
                      <div className="text-[11px] text-slate-500">{ent.capital}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold text-[#00277A]">
                      {ent.total_registros.toLocaleString('es-VE')}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{ent.infraestructura_vial}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{ent.transporte_terrestre}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{ent.aeropuertos}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{ent.puertos}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{ent.estaciones_movilidad}</td>
                    <td className="py-2.5 pl-3 text-right">
                      {ent.total_registros > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEstadoMapaId(ent.estado_id);
                            setSeccion('mapa');
                          }}
                          className="text-[#0050B8] hover:underline font-semibold whitespace-nowrap"
                        >
                          Ver en mapa
                        </button>
                      ) : (
                        <span className="text-slate-400">Sin registros</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SECCIÓN TRANSVERSAL: FUENTES, LICENCIAS Y LIMITACIONES            */}
      {/* ================================================================= */}
      {seccion === 'fuentes' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs">
            <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
              Fuentes de Información, Licencias y Limitaciones Técnicas
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Todos los registros de infraestructura, corredores y cálculos de rutas provienen de fuentes abiertas o
              institucionales documentadas. No se generan rutas, horarios, tarifas, frecuencias ni estados operativos ficticios.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fuentes.map((f) => {
              const safeUrl = validarUrlSegura(f.url);
              return (
                <div key={f.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#00277A]">{f.nombre}</h3>
                    <span className="text-[11px] font-semibold text-slate-600 tabular-nums shrink-0">
                      {f.registros_incorporados > 0
                        ? `${f.registros_incorporados.toLocaleString('es-VE')} reg.`
                        : 'Referencia'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{f.tipo_informacion}</p>
                  <div className="text-[11px] text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    <div>
                      <strong>Responsable:</strong> {f.responsable}
                    </div>
                    <div>
                      <strong>Licencia:</strong> {f.licencia}
                    </div>
                    <div>
                      <strong>Cobertura:</strong> {f.cobertura_territorial} · <strong>Actualización:</strong> {f.fecha_actualizacion}
                    </div>
                    <div className="text-slate-500">
                      <strong>Limitaciones:</strong> {f.limitaciones}
                    </div>
                  </div>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0050B8] hover:underline pt-1"
                    >
                      <span>Consultar fuente original</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SECCIONES 1–5: DIRECTORIOS POR MODALIDAD DE TRANSPORTE            */}
      {/* ================================================================= */}
      {categoriaActiva && (
        <div className="space-y-4">
          {/* Bloque especial de Corredores Nacionales en la sección de Carreteras y Rutas */}
          {seccion === 'carreteras' && corredoresFiltrados.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <VenezuelaMap
                  estadoSeleccionadoId={estadoId || null}
                  onSeleccionarEstado={(id) => {
                    setEstadoId((prev) => (prev === id ? '' : id));
                    setMunicipioId('');
                    setPagina(1);
                  }}
                  lineasRuta={lineasCorredoresMapa}
                  lineaActivaId={corredorActivoId}
                  onSeleccionarLinea={(l) => setCorredorActivoId((prev) => (prev === l.id ? null : l.id))}
                  alturaCompacta
                />
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col max-h-[430px]">
                <div className="pb-2 border-b border-slate-100">
                  <h2 className="text-sm font-bold text-[#00277A]">
                    Corredores y Troncales Nacionales ({corredoresFiltrados.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Toca un corredor para destacarlo sobre el mapa oficial.
                  </p>
                </div>
                <div className="mt-2 space-y-1.5 overflow-y-auto pr-1 flex-1">
                  {corredoresFiltrados.map((c) => {
                    const activo = corredorActivoId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCorredorActivoId(activo ? null : c.id)}
                        className={`w-full text-left p-2.5 rounded-xl border transition text-xs ${
                          activo
                            ? 'border-[#C80010] bg-red-50/50'
                            : 'border-slate-200 hover:border-[#00277A] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#00277A]">{c.codigo}</span>
                          {c.longitud_referencial_km && (
                            <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                              ~{c.longitud_referencial_km.toLocaleString('es-VE')} km
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-slate-900 mt-0.5">{c.nombre}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {c.estados_recorridos_nombres.join(' · ')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Avisos honestos específicos por modalidad */}
          {seccion === 'aeropuertos' && (
            <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs text-slate-700 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#00277A] shrink-0 mt-0.5" />
              <span>
                Catálogo aeronáutico técnico (OurAirports Dominio Público + OpenStreetMap). La presencia de un aeropuerto o
                aeródromo no implica confirmación de vuelos comerciales activos ni sustituye los NOTAM oficiales del INAC.
              </span>
            </div>
          )}
          {seccion === 'estaciones' && (
            <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-950 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Ubicación cartográfica de estaciones de combustible, gas vehicular (GNV), puntos de carga eléctrica y
                estacionamientos públicos. No incluye disponibilidad de combustible, precios ni colas en tiempo real.
              </span>
            </div>
          )}
          {seccion === 'terrestre' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#0050B8] shrink-0 mt-0.5" />
              <span>
                Terminales de pasajeros, estaciones de metro y red ferroviaria cartografiados. Horarios, frecuencias y tarifas
                se mostrarán únicamente cuando provengan de fuentes operativas verificables.
              </span>
            </div>
          )}

          {/* Barra de búsqueda y filtros */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setPagina(1);
                  }}
                  placeholder={
                    seccion === 'aeropuertos'
                      ? 'Buscar por nombre, ciudad, código IATA (CCS) u OACI (SVMI)...'
                      : seccion === 'puertos'
                      ? 'Buscar puerto, muelle, terminal acuático o ciudad...'
                      : 'Buscar infraestructura por nombre, operador o localidad...'
                  }
                  className="w-full min-h-[44px] pl-9 pr-8 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A]"
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusqueda('');
                      setPagina(1);
                    }}
                    className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600"
                    aria-label="Limpiar texto"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <select
                  value={estadoId}
                  onChange={(e) => {
                    setEstadoId(e.target.value);
                    setMunicipioId('');
                    setPagina(1);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                  aria-label="Filtrar por estado"
                >
                  <option value="">Todas las entidades (25)</option>
                  {estadosOrdenados.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre}
                    </option>
                  ))}
                  <option value="pendiente_revision">Ubicación pendiente de revisión</option>
                </select>
              </div>

              {estadoId && estadoId !== 'pendiente_revision' ? (
                <div className="md:col-span-2">
                  <select
                    value={municipioId}
                    onChange={(e) => {
                      setMunicipioId(e.target.value);
                      setPagina(1);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                    aria-label="Filtrar por municipio"
                  >
                    <option value="">Todos los municipios</option>
                    {municipiosFiltro.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              ) : seccion === 'puertos' ? (
                <div className="md:col-span-2">
                  <select
                    value={cuencaId}
                    onChange={(e) => {
                      setCuencaId(e.target.value as CuencaAcuatica | '');
                      setPagina(1);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                    aria-label="Filtrar por cuenca acuática"
                  >
                    {CUENCAS_ACUATICAS.map((c) => (
                      <option key={c.id || 'all'} value={c.id}>
                        {c.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="md:col-span-2">
                  <select
                    value={subcategoriaId}
                    onChange={(e) => {
                      setSubcategoriaId(e.target.value);
                      setPagina(1);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                    aria-label="Filtrar por subcategoría"
                  >
                    <option value="">Todos los tipos</option>
                    {subcategoriasActuales.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre} ({s.total})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="md:col-span-2">
                <select
                  value={orden}
                  onChange={(e) => setOrden(e.target.value as 'relevancia' | 'nombre')}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                  aria-label="Ordenar resultados"
                >
                  <option value="relevancia">Por relevancia</option>
                  <option value="nombre">Alfabético (A–Z)</option>
                </select>
              </div>
            </div>

            {/* Filtros adicionales contextuales */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {seccion === 'aeropuertos' && (
                  <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={soloIata}
                      onChange={(e) => {
                        setSoloIata(e.target.checked);
                        setPagina(1);
                      }}
                      className="rounded border-slate-300 text-[#00277A] focus:ring-[#00277A]"
                    />
                    <span>Solo aeropuertos con código IATA</span>
                  </label>
                )}

                {seccion === 'puertos' && estadoId && (
                  <select
                    value={cuencaId}
                    onChange={(e) => {
                      setCuencaId(e.target.value as CuencaAcuatica | '');
                      setPagina(1);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  >
                    {CUENCAS_ACUATICAS.map((c) => (
                      <option key={c.id || 'all'} value={c.id}>
                        {c.etiqueta}
                      </option>
                    ))}
                  </select>
                )}

                {(busqueda || estadoId || municipioId || subcategoriaId || cuencaId || soloIata) && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusqueda('');
                      setEstadoId('');
                      setMunicipioId('');
                      setSubcategoriaId('');
                      setCuencaId('');
                      setSoloIata(false);
                      setPagina(1);
                    }}
                    className="text-[#0050B8] hover:underline font-semibold"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>

              <span className="text-slate-600 tabular-nums">
                {cargandoLista
                  ? 'Consultando...'
                  : `${totalResultados.toLocaleString('es-VE')} registros encontrados`}
              </span>
            </div>
          </div>

          {/* Listado de resultados */}
          {errorLista ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{errorLista}</div>
          ) : cargandoLista ? (
            <SkeletonCardGrid count={6} columns={3} />
          ) : resultados.length === 0 ? (
            <EmptyState
              titulo="No se encontraron infraestructuras con los filtros seleccionados"
              descripcion="Prueba ampliando la búsqueda a todas las entidades federales o limpiando los filtros activos."
              etiquetaAccion="Limpiar filtros"
              onAccion={() => {
                setBusqueda('');
                setEstadoId('');
                setMunicipioId('');
                setSubcategoriaId('');
                setCuencaId('');
                setSoloIata(false);
                setPagina(1);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {resultados.map((reg) => {
                const det = reg.detalles || {};
                const iata = typeof det.codigo_iata === 'string' ? det.codigo_iata : null;
                const oaci = typeof det.codigo_oaci === 'string' ? det.codigo_oaci : null;
                const pistas = Array.isArray(det.pistas) ? (det.pistas as PistaAeronautica[]) : [];
                const cuenca = typeof det.cuenca_sistema === 'string' ? det.cuenca_sistema : null;
                const codigoVia = typeof det.codigo_via === 'string' ? det.codigo_via : null;
                const longitudKm = typeof det.longitud_km === 'number' ? det.longitud_km : null;

                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => abrirDetalle(reg.id)}
                    className="bg-white rounded-xl border border-slate-200 hover:border-[#00277A] p-4 text-left transition shadow-2xs hover:shadow-sm flex flex-col justify-between gap-2.5 group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#0050B8]">{reg.subcategoria_nombre}</span>
                        {(iata || oaci || codigoVia) && (
                          <span className="text-[11px] font-mono font-bold text-[#00277A] shrink-0">
                            {[iata, oaci, codigoVia].filter(Boolean).join(' / ')}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#00277A] leading-snug line-clamp-2">
                        {reg.nombre}
                      </h3>

                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {reg.estado_nombre
                            ? [reg.ciudad_localidad, reg.municipio_nombre, reg.estado_nombre].filter(Boolean).join(', ')
                            : 'Ubicación territorial pendiente de revisión'}
                        </span>
                      </div>

                      {/* Metadatos técnicos específicos (inline con separador ·) */}
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {reg.categoria_id === 'aeropuertos' && (
                          <span>
                            {pistas.length > 0 ? `${pistas.length} pista(s)` : 'Sin datos de pista'}
                            {typeof det.elevacion_pies === 'number' ? ` · ${det.elevacion_pies} pies` : ''}
                          </span>
                        )}
                        {reg.categoria_id === 'puertos' && cuenca && (
                          <span>Cuenca: {etiquetaCuenca(cuenca)}</span>
                        )}
                        {reg.categoria_id === 'infraestructura_vial' && longitudKm && (
                          <span>Longitud referencial: ~{longitudKm.toLocaleString('es-VE')} km</span>
                        )}
                        {reg.categoria_id === 'transporte_terrestre' && typeof det.sistema_transporte === 'string' && (
                          <span>Sistema: {det.sistema_transporte}</span>
                        )}
                        {reg.categoria_id === 'estaciones_movilidad' && typeof det.marca_bandera === 'string' && (
                          <span>Operador / bandera: {det.marca_bandera}</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="truncate">
                        {reg.directorio_establecimiento_id ? 'Vinculado al Directorio Nacional' : reg.fuente_nombre.split('—')[0].trim()}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#00277A] shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 px-4 py-2.5 text-xs">
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 font-semibold flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
              <span className="text-slate-600 tabular-nums">
                Página <strong>{pagina}</strong> de <strong>{totalPaginas}</strong>
              </span>
              <button
                type="button"
                disabled={pagina >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 font-semibold flex items-center gap-1"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL DE FICHA TÉCNICA DE INFRAESTRUCTURA                         */}
      {/* ================================================================= */}
      {(detalleActivo || cargandoDetalle) && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetalleActivo(null)}
        >
          <div
            className="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {cargandoDetalle || !detalleActivo ? (
              <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
                <span>Cargando ficha técnica...</span>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                {/* Cabecera ficha */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#0050B8]">
                      {detalleActivo.categoria_nombre} · {detalleActivo.subcategoria_nombre}
                    </div>
                    <h3 className="font-marmelad text-lg sm:text-xl font-bold text-[#00277A] leading-tight">
                      {detalleActivo.nombre}
                    </h3>
                    <div className="text-xs text-slate-500">
                      {etiquetaEstadoOperativo(detalleActivo.estado_operativo)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetalleActivo(null)}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"
                    aria-label="Cerrar ficha"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Ubicación territorial canónica */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">Ubicación territorial</span>
                    <span className="font-semibold text-slate-900">
                      {detalleActivo.estado_nombre || 'Pendiente de revisión territorial'}
                    </span>
                    {(detalleActivo.municipio_nombre || detalleActivo.parroquia_nombre || detalleActivo.ciudad_localidad) && (
                      <div className="text-slate-600 mt-0.5">
                        {[
                          detalleActivo.ciudad_localidad,
                          detalleActivo.parroquia_nombre ? `Pq. ${detalleActivo.parroquia_nombre}` : null,
                          detalleActivo.municipio_nombre ? `Mnp. ${detalleActivo.municipio_nombre}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                    {detalleActivo.codigo_postal && (
                      <div className="text-slate-500 mt-0.5 font-mono">CP {detalleActivo.codigo_postal}</div>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">Coordenadas geográficas</span>
                    {detalleActivo.latitud !== null && detalleActivo.longitud !== null ? (
                      <div className="font-mono text-slate-800 mt-0.5">
                        {detalleActivo.latitud.toFixed(5)}°, {detalleActivo.longitud.toFixed(5)}°
                      </div>
                    ) : (
                      <div className="text-slate-500 mt-0.5">No georreferenciado</div>
                    )}
                    {detalleActivo.operador && (
                      <div className="text-slate-600 mt-1">
                        <strong>Operador:</strong> {detalleActivo.operador}
                      </div>
                    )}
                  </div>
                </div>

                {/* Detalles técnicos por modalidad */}
                {detalleActivo.categoria_id === 'aeropuertos' && (
                  <div className="space-y-2.5 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Código IATA</span>
                        <span className="font-mono font-bold text-[#00277A] text-sm">
                          {(detalleActivo.detalles.codigo_iata as string) || 'N/A'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Código OACI</span>
                        <span className="font-mono font-bold text-[#00277A] text-sm">
                          {(detalleActivo.detalles.codigo_oaci as string) || 'N/A'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Elevación</span>
                        <span className="font-bold text-slate-900 tabular-nums text-sm">
                          {typeof detalleActivo.detalles.elevacion_pies === 'number'
                            ? `${detalleActivo.detalles.elevacion_pies} pies`
                            : 'No reportada'}
                        </span>
                      </div>
                    </div>

                    {Array.isArray(detalleActivo.detalles.pistas) && detalleActivo.detalles.pistas.length > 0 && (
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <div className="bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                          Especificaciones técnicas de pistas (OurAirports)
                        </div>
                        <table className="w-full text-left text-[11px] tabular-nums">
                          <thead className="text-slate-500 border-b border-slate-100">
                            <tr>
                              <th className="py-1.5 px-3">Pista</th>
                              <th className="py-1.5 px-2">Longitud</th>
                              <th className="py-1.5 px-2">Ancho</th>
                              <th className="py-1.5 px-2">Superficie</th>
                              <th className="py-1.5 px-3">Iluminada</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(detalleActivo.detalles.pistas as PistaAeronautica[]).map((p, idx) => (
                              <tr key={idx}>
                                <td className="py-1.5 px-3 font-mono font-semibold">{p.identificador || `Pista ${idx + 1}`}</td>
                                <td className="py-1.5 px-2">{p.longitud_m ? `${p.longitud_m} m` : '—'}</td>
                                <td className="py-1.5 px-2">{p.ancho_m ? `${p.ancho_m} m` : '—'}</td>
                                <td className="py-1.5 px-2">{p.superficie || '—'}</td>
                                <td className="py-1.5 px-3">
                                  {p.iluminada === true ? 'Sí' : p.iluminada === false ? 'No' : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {detalleActivo.categoria_id === 'puertos' && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Cuenca / Sistema acuático</span>
                      <span className="font-semibold text-[#0F766E]">
                        {etiquetaCuenca(detalleActivo.detalles.cuenca_sistema as string)}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">Tipo de navegación</span>
                      <span className="font-semibold text-slate-900 capitalize">
                        {(detalleActivo.detalles.tipo_navegacion as string) || 'No especificado'}
                      </span>
                    </div>
                  </div>
                )}

                {detalleActivo.categoria_id === 'infraestructura_vial' && (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                    {typeof detalleActivo.detalles.codigo_via === 'string' && detalleActivo.detalles.codigo_via && (
                      <div>
                        <strong>Código vial:</strong> {detalleActivo.detalles.codigo_via}
                      </div>
                    )}
                    {typeof detalleActivo.detalles.longitud_km === 'number' && (
                      <div>
                        <strong>Longitud referencial:</strong> ~{detalleActivo.detalles.longitud_km.toLocaleString('es-VE')} km
                      </div>
                    )}
                    <div className="text-slate-500">
                      Transitabilidad y condiciones físicas actuales no confirmadas en tiempo real.
                    </div>
                  </div>
                )}

                {detalleActivo.descripcion && (
                  <p className="text-xs text-slate-700 leading-relaxed">{detalleActivo.descripcion}</p>
                )}

                {/* Mini-mapa de ubicación reutilizando VenezuelaMap.tsx */}
                {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                  <VenezuelaMap
                    alturaCompacta
                    estadoSeleccionadoId={detalleActivo.estado_id}
                    mostrarPuntoInteres={{
                      lat: detalleActivo.latitud,
                      lng: detalleActivo.longitud,
                      etiqueta: detalleActivo.nombre.slice(0, 32),
                    }}
                    lineasRuta={
                      Array.isArray(detalleActivo.detalles.geometria_linea) &&
                      (detalleActivo.detalles.geometria_linea as Array<[number, number]>).length >= 2
                        ? [
                            {
                              id: `det-${detalleActivo.id}`,
                              nombre: detalleActivo.nombre,
                              color_hex: '#C80010',
                              coordenadas: detalleActivo.detalles.geometria_linea as Array<[number, number]>,
                              grosor: 3.4,
                            },
                          ]
                        : undefined
                    }
                  />
                )}

                {/* Integración con el Directorio Nacional de Servicios (Fase 12) */}
                {detalleActivo.servicios_cercanos_directorio &&
                  detalleActivo.servicios_cercanos_directorio.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/70 space-y-2">
                      <div className="text-xs font-bold text-[#00277A] flex items-center gap-1.5">
                        <Building2 className="w-4 h-4" />
                        <span>Servicios cercanos del Directorio Nacional (radio 5 km)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {detalleActivo.servicios_cercanos_directorio.map((srv) => (
                          <button
                            key={srv.id}
                            type="button"
                            onClick={() => {
                              setDetalleActivo(null);
                              onAbrirDirectorio(`id=${encodeURIComponent(srv.id)}`);
                            }}
                            className="p-2 rounded-lg bg-white border border-slate-200 hover:border-[#00277A] text-left transition text-xs flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate">{srv.nombre}</div>
                              <div className="text-[11px] text-slate-500 truncate">{srv.subcategoria_nombre}</div>
                            </div>
                            {srv.distancia_km !== undefined && (
                              <span className="text-[11px] font-semibold text-[#0050B8] tabular-nums shrink-0">
                                {srv.distancia_km} km
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Acciones conectadas */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {detalleActivo.estado_id && (
                    <button
                      type="button"
                      onClick={() => {
                        const eId = detalleActivo.estado_id!;
                        const mId = detalleActivo.municipio_id || undefined;
                        const pId = detalleActivo.parroquia_id || undefined;
                        setDetalleActivo(null);
                        onAbrirTerritorio(eId, mId, pId);
                      }}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#00277A] hover:bg-[#0050B8] text-white text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Ver ficha territorial</span>
                    </button>
                  )}

                  {detalleActivo.directorio_establecimiento_id && (
                    <button
                      type="button"
                      onClick={() => {
                        const dirId = detalleActivo.directorio_establecimiento_id!;
                        setDetalleActivo(null);
                        onAbrirDirectorio(`id=${encodeURIComponent(dirId)}`);
                      }}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#00277A] border border-blue-200 text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Abrir en Directorio Nacional</span>
                    </button>
                  )}

                  {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${detalleActivo.latitud},${detalleActivo.longitud}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#0050B8]" />
                      <span>Cómo llegar</span>
                    </a>
                  )}

                  {(() => {
                    const webSegura = validarUrlSegura(detalleActivo.pagina_web);
                    if (!webSegura) return null;
                    return (
                      <a
                        href={webSegura}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0050B8] border border-slate-300 text-xs font-semibold transition flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Sitio web</span>
                      </a>
                    );
                  })()}
                </div>

                {/* Procedencia y licencia */}
                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5">
                  <div>
                    <strong>Fuente:</strong> {detalleActivo.fuente_nombre}
                  </div>
                  <div>
                    <strong>Licencia:</strong> {detalleActivo.licencia} · <strong>Actualizado:</strong>{' '}
                    {detalleActivo.fecha_actualizacion}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
