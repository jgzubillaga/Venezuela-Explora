/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Venezuela Explora — Fase 12: Directorio Nacional de Servicios.
 * Módulo integrado de consulta ciudadana, búsqueda inteligente, mapa reutilizando
 * VenezuelaMap.tsx, cobertura territorial nacional, fuentes y reportes de incidencia.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { VenezuelaMap, MarcadorServicioMapa } from '../components/VenezuelaMap';
import { EmptyState, SkeletonCardGrid } from '../components/ui/DesignSystem';
import {
  buscarEstablecimientosCercanos,
  buscarEstablecimientosInteligente,
  listarEstablecimientosAPI,
  obtenerCategoriasDirectorio,
  obtenerEstablecimientoDetalle,
  obtenerEstadisticasDirectorioAPI,
  obtenerFuentesDirectorioAPI,
  obtenerMapaEstablecimientos,
  reportarIncidenciaEstablecimiento,
} from '../services/directorioService';
import { generarPdfEstablecimiento } from '../services/pdfService';
import {
  CategoriaConConteo,
  CategoriaDirectorioId,
  EstablecimientoAPI,
  EstadisticasDirectorioResp,
  FuenteDirectorioAPI,
  MarcadorMapaDirectorio,
} from '../types/directorio';
import {
  Search,
  MapPin,
  Navigation,
  Phone,
  Globe,
  Share2,
  FileDown,
  AlertTriangle,
  Building2,
  HeartPulse,
  GraduationCap,
  ShieldAlert,
  Landmark,
  Zap,
  Compass,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Info,
  BookOpen,
  BarChart3,
  Map as MapIcon,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';

type TabDirectorio = 'explorar' | 'mapa' | 'cobertura' | 'fuentes';

interface DirectorioViewProps {
  onAbrirTerritorio?: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
}

const ICONOS_CATEGORIA: Record<CategoriaDirectorioId, React.ComponentType<{ className?: string }>> = {
  salud: HeartPulse,
  educacion: GraduationCap,
  seguridad: ShieldAlert,
  organismos_publicos: Landmark,
  servicios_publicos: Zap,
  otros_utilidad_publica: Building2,
};

const ETIQUETA_GESTION: Record<string, string> = {
  publico: 'Público',
  privado: 'Privado',
  mixto: 'Mixto',
  desconocido: 'Gestión no especificada',
};

const ETIQUETA_OPERATIVO: Record<string, string> = {
  confirmado: 'Confirmado',
  reportado: 'Reportado',
  no_verificado: 'Operatividad no verificada',
  cerrado: 'Cerrado',
};

const ETIQUETA_CLASIFICACION: Record<string, string> = {
  oficial: 'Fuente oficial',
  institucional: 'Fuente institucional',
  colaborativa: 'Fuente colaborativa',
  terceros: 'Fuente de terceros',
  pendiente_verificacion: 'Pendiente de verificación',
};

const EJEMPLOS_BUSQUEDA = [
  'Hospitales en Barquisimeto',
  'Farmacias en El Hatillo',
  'Universidades en Miranda',
  'Bomberos en Lara',
  'Registro principal en Caracas',
  'Ambulatorios en Portuguesa',
  'Escuelas en Maracaibo',
];

function esUrlSegura(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export const DirectorioView: React.FC<DirectorioViewProps> = ({ onAbrirTerritorio }) => {
  const [tab, setTab] = useState<TabDirectorio>('explorar');
  const [categorias, setCategorias] = useState<CategoriaConConteo[]>([]);
  const [estadisticas, setEstadisticas] = useState<EstadisticasDirectorioResp | null>(null);
  const [fuentes, setFuentes] = useState<FuenteDirectorioAPI[]>([]);

  // Filtros de búsqueda
  const [consultaTexto, setConsultaTexto] = useState('');
  const [consultaActiva, setConsultaActiva] = useState('');
  const [usarBusquedaInteligente, setUsarBusquedaInteligente] = useState(false);
  const [interpretacion, setInterpretacion] = useState<{
    categoria_id: string | null;
    subcategoria_id: string | null;
    estado_nombre: string | null;
    municipio_nombre: string | null;
    ciudad_detectada: string | null;
  } | null>(null);

  const [estadoId, setEstadoId] = useState('');
  const [municipioId, setMunicipioId] = useState('');
  const [parroquiaId, setParroquiaId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [subcategoriaId, setSubcategoriaId] = useState('');
  const [gestion, setGestion] = useState('');
  const [soloCoordenadas, setSoloCoordenadas] = useState(false);
  const [orden, setOrden] = useState<'relevancia' | 'nombre' | 'verificacion'>('relevancia');
  const [mostrarFiltrosAvanzados, setMostrarFiltrosAvanzados] = useState(false);

  // Modo Cercanía (strictly opt-in, never persisted)
  const [modoCercania, setModoCercania] = useState(false);
  const [radioKm, setRadioKm] = useState(10);
  const [ubicacionUsuario, setUbicacionUsuario] = useState<{ lat: number; lng: number } | null>(null);
  const [avisoCercania, setAvisoCercania] = useState<string | null>(null);
  const [solicitandoGps, setSolicitandoGps] = useState(false);

  // Resultados y paginación
  const [resultados, setResultados] = useState<EstablecimientoAPI[]>([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  // Mapa
  const [marcadoresMapa, setMarcadoresMapa] = useState<MarcadorMapaDirectorio[]>([]);
  const [totalPuntosMapa, setTotalPuntosMapa] = useState(0);
  const [cargandoMapa, setCargandoMapa] = useState(false);

  // Detalle y reporte
  const [detalleActivo, setDetalleActivo] = useState<EstablecimientoAPI | null>(null);
  const [mostrarReporte, setMostrarReporte] = useState(false);
  const [tipoIncidencia, setTipoIncidencia] = useState('direccion_incorrecta');
  const [detalleIncidencia, setDetalleIncidencia] = useState('');
  const [sugerenciaIncidencia, setSugerenciaIncidencia] = useState('');
  const [enviandoReporte, setEnviandoReporte] = useState(false);
  const [mensajeReporte, setMensajeReporte] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [mensajeCompartir, setMensajeCompartir] = useState<string | null>(null);

  // Catálogos territoriales en cascada desde el núcleo territorial central
  const estadoObj = useMemo(
    () => ESTADOS_VENEZUELA.find((e) => e.id === estadoId) || null,
    [estadoId]
  );
  const municipiosDisponibles = estadoObj?.municipios || [];
  const municipioObj = useMemo(
    () => municipiosDisponibles.find((m) => m.id === municipioId) || null,
    [municipiosDisponibles, municipioId]
  );
  const parroquiasDisponibles = municipioObj?.parroquias || [];

  const categoriaObj = useMemo(
    () => categorias.find((c) => c.id === categoriaId) || null,
    [categorias, categoriaId]
  );

  // Leer parámetros iniciales desde el hash (#directorio?q=...&estado=...&categoria=...&id=...)
  useEffect(() => {
    const leerHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#directorio')) return;
      const query = hash.split('?')[1] || '';
      const params = new URLSearchParams(query);
      const qParam = params.get('q');
      const estParam = params.get('estado');
      const catParam = params.get('categoria');
      const tabParam = params.get('tab') as TabDirectorio | null;
      const idParam = params.get('id');

      if (tabParam && ['explorar', 'mapa', 'cobertura', 'fuentes'].includes(tabParam)) {
        setTab(tabParam);
      }
      if (estParam) setEstadoId(estParam);
      if (catParam) setCategoriaId(catParam);
      if (qParam) {
        setConsultaTexto(qParam);
        setConsultaActiva(qParam);
        setUsarBusquedaInteligente(true);
        setModoCercania(false);
        setPagina(1);
      }
      if (idParam) {
        obtenerEstablecimientoDetalle(idParam)
          .then((est) => setDetalleActivo(est))
          .catch(() => {});
      }
    };

    leerHash();
    window.addEventListener('hashchange', leerHash);
    return () => window.removeEventListener('hashchange', leerHash);
  }, []);

  // Carga inicial de categorías y estadísticas
  useEffect(() => {
    obtenerCategoriasDirectorio().then(setCategorias).catch(() => {});
    obtenerEstadisticasDirectorioAPI().then(setEstadisticas).catch(() => {});
    obtenerFuentesDirectorioAPI().then(setFuentes).catch(() => {});
  }, []);

  // Consulta principal de resultados
  const cargarResultados = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);
    try {
      if (modoCercania && ubicacionUsuario) {
        const res = await buscarEstablecimientosCercanos({
          lat: ubicacionUsuario.lat,
          lng: ubicacionUsuario.lng,
          radio_km: radioKm,
          categoria: categoriaId || undefined,
          subcategoria: subcategoriaId || undefined,
          limit: 40,
        });
        setResultados(res.resultados);
        setTotalResultados(res.total);
        setTotalPaginas(1);
        setAvisoCercania(res.aviso);
        setInterpretacion(null);
      } else if (usarBusquedaInteligente && consultaActiva.trim()) {
        const res = await buscarEstablecimientosInteligente(consultaActiva.trim(), pagina, 20);
        setResultados(res.resultados);
        setTotalResultados(res.total);
        setTotalPaginas(res.total_paginas);
        setInterpretacion(res.interpretacion);
      } else {
        const res = await listarEstablecimientosAPI({
          estado: estadoId || undefined,
          municipio: municipioId || undefined,
          parroquia: parroquiaId || undefined,
          categoria: categoriaId || undefined,
          subcategoria: subcategoriaId || undefined,
          gestion: gestion || undefined,
          con_coordenadas: soloCoordenadas || undefined,
          q: consultaActiva.trim() || undefined,
          orden,
          page: pagina,
          limit: 20,
        });
        setResultados(res.resultados);
        setTotalResultados(res.total);
        setTotalPaginas(res.total_paginas);
        setInterpretacion(null);
      }
    } catch (err: any) {
      setErrorCarga(err?.message || 'Error consultando el directorio nacional.');
    } finally {
      setCargando(false);
    }
  }, [
    modoCercania,
    ubicacionUsuario,
    radioKm,
    usarBusquedaInteligente,
    consultaActiva,
    estadoId,
    municipioId,
    parroquiaId,
    categoriaId,
    subcategoriaId,
    gestion,
    soloCoordenadas,
    orden,
    pagina,
  ]);

  useEffect(() => {
    if (tab === 'explorar') {
      cargarResultados();
    }
  }, [tab, cargarResultados]);

  // Carga de marcadores agrupados para la pestaña Mapa
  useEffect(() => {
    if (tab !== 'mapa') return;
    setCargandoMapa(true);
    obtenerMapaEstablecimientos({
      estado: estadoId || undefined,
      municipio: municipioId || undefined,
      categoria: categoriaId || undefined,
      subcategoria: subcategoriaId || undefined,
      q: consultaActiva.trim() || undefined,
    })
      .then((res) => {
        setMarcadoresMapa(res.marcadores);
        setTotalPuntosMapa(res.total_puntos);
      })
      .catch(() => {})
      .finally(() => setCargandoMapa(false));
  }, [tab, estadoId, municipioId, categoriaId, subcategoriaId, consultaActiva]);

  const ejecutarBusquedaTexto = (e?: React.FormEvent, textoForzado?: string) => {
    if (e) e.preventDefault();
    const valor = (textoForzado !== undefined ? textoForzado : consultaTexto).trim();
    setConsultaTexto(valor);
    setConsultaActiva(valor);
    setModoCercania(false);
    setPagina(1);

    // Si no hay filtros manuales activos y el usuario escribe una frase con servicio/ubicación, usar intérprete inteligente
    const hayFiltrosManuales = Boolean(estadoId || municipioId || categoriaId || subcategoriaId);
    setUsarBusquedaInteligente(Boolean(valor && !hayFiltrosManuales));
  };

  const limpiarTodosFiltros = () => {
    setConsultaTexto('');
    setConsultaActiva('');
    setUsarBusquedaInteligente(false);
    setInterpretacion(null);
    setEstadoId('');
    setMunicipioId('');
    setParroquiaId('');
    setCategoriaId('');
    setSubcategoriaId('');
    setGestion('');
    setSoloCoordenadas(false);
    setModoCercania(false);
    setAvisoCercania(null);
    setPagina(1);
  };

  const activarCercaniaOptIn = () => {
    if (!navigator.geolocation) {
      setAvisoCercania(
        'Este navegador no ofrece geolocalización. Puede consultar por estado y municipio de forma manual.'
      );
      return;
    }
    setSolicitandoGps(true);
    setAvisoCercania(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacionUsuario({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setModoCercania(true);
        setUsarBusquedaInteligente(false);
        setPagina(1);
        setSolicitandoGps(false);
      },
      () => {
        setSolicitandoGps(false);
        setAvisoCercania(
          'No se concedió permiso de ubicación o no estuvo disponible. El directorio funciona completamente mediante selección manual de estado y municipio.'
        );
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
    );
  };

  const handleSeleccionarMarcadorMapa = (m: MarcadorServicioMapa) => {
    if (m.es_cluster) {
      if (m.estado_id) {
        setEstadoId(m.estado_id);
        setMunicipioId('');
        setParroquiaId('');
      }
      return;
    }
    if (m.establecimiento_id) {
      obtenerEstablecimientoDetalle(m.establecimiento_id)
        .then((est) => setDetalleActivo(est))
        .catch(() => {});
    }
  };

  const handleCompartir = async (est: EstablecimientoAPI) => {
    const enlace = `${window.location.origin}${window.location.pathname}#directorio?id=${encodeURIComponent(est.id)}`;
    const texto = `${est.nombre} (${est.subcategoria_nombre}) · ${[est.municipio_nombre, est.estado_nombre].filter(Boolean).join(', ') || 'Venezuela'} — A mano`;
    try {
      if (navigator.share) {
        await navigator.share({ title: est.nombre, text: texto, url: enlace });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${texto}\n${enlace}`);
        setMensajeCompartir('Enlace copiado al portapapeles.');
        setTimeout(() => setMensajeCompartir(null), 2600);
      }
    } catch {
      // Cancelado por el usuario
    }
  };

  const handleEnviarReporte = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detalleActivo) return;
    setEnviandoReporte(true);
    setMensajeReporte(null);
    try {
      const resp = await reportarIncidenciaEstablecimiento({
        establecimiento_id: detalleActivo.id,
        tipo_incidencia: tipoIncidencia,
        detalle: detalleIncidencia,
        sugerencia: sugerenciaIncidencia || undefined,
      });
      setMensajeReporte({ tipo: 'ok', texto: resp.mensaje });
      setDetalleIncidencia('');
      setSugerenciaIncidencia('');
    } catch (err: any) {
      setMensajeReporte({ tipo: 'err', texto: err?.message || 'Error enviando reporte.' });
    } finally {
      setEnviandoReporte(false);
    }
  };

  const hayAlgunFiltro = Boolean(
    consultaActiva || estadoId || municipioId || parroquiaId || categoriaId || subcategoriaId || gestion || soloCoordenadas || modoCercania
  );

  return (
    <div className="space-y-4 sm:space-y-6 max-w-6xl mx-auto">
      {/* 1. CABECERA INSTITUCIONAL COMPACTA */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] tracking-tight">
            Directorio Nacional de Servicios
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Establecimientos, instituciones y servicios de utilidad pública vinculados al núcleo territorial de Venezuela.
          </p>
        </div>

        {estadisticas && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span>
              <strong className="text-[#00277A] font-bold">
                {estadisticas.resumen.total_establecimientos.toLocaleString('es-VE')}
              </strong>{' '}
              registros
            </span>
            <span className="text-slate-300">·</span>
            <span>
              <strong className="text-[#00277A] font-bold">
                {estadisticas.resumen.entidades_con_datos}
              </strong>{' '}
              entidades con datos
            </span>
            <span className="text-slate-300">·</span>
            <span>
              <strong className="text-emerald-700 font-bold">
                {estadisticas.resumen.porcentaje_georreferenciados}%
              </strong>{' '}
              georreferenciados
            </span>
          </div>
        )}
      </div>

      {/* 2. PESTAÑAS DEL MÓDULO (44px+ touch targets) */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
        {(
          [
            { id: 'explorar', label: 'Explorar y Buscar', icon: Search },
            { id: 'mapa', label: 'Mapa de Servicios', icon: MapIcon },
            { id: 'cobertura', label: 'Cobertura Nacional', icon: BarChart3 },
            { id: 'fuentes', label: 'Fuentes y Datos', icon: BookOpen },
          ] as Array<{ id: TabDirectorio; label: string; icon: any }>
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#00277A] text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-[#00277A] hover:text-[#00277A]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#F8D800]' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== PESTAÑA 1: EXPLORAR Y BUSCAR ==================== */}
      {tab === 'explorar' && (
        <div className="space-y-4">
          {/* Buscador Inteligente + Botón Cercanía Opt-in */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs space-y-3">
            <form onSubmit={(e) => ejecutarBusquedaTexto(e)} className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 flex items-center">
                <Search className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={consultaTexto}
                  onChange={(e) => setConsultaTexto(e.target.value)}
                  placeholder="Ej.: Hospitales en Barquisimeto, Farmacias en El Hatillo, Bomberos en Lara..."
                  className="w-full min-h-[44px] pl-10 pr-9 py-2 bg-slate-50 rounded-xl border border-slate-300 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
                />
                {consultaTexto && (
                  <button
                    type="button"
                    onClick={() => {
                      setConsultaTexto('');
                      setConsultaActiva('');
                      setUsarBusquedaInteligente(false);
                      setInterpretacion(null);
                      setPagina(1);
                    }}
                    className="absolute right-2.5 p-1.5 text-slate-400 hover:text-slate-700"
                    aria-label="Limpiar consulta"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 sm:flex-initial px-5 py-2 rounded-xl bg-[#00277A] text-white text-sm font-semibold hover:bg-[#0050B8] transition"
                >
                  Buscar
                </button>
                <button
                  type="button"
                  onClick={activarCercaniaOptIn}
                  disabled={solicitandoGps}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                    modoCercania
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#00277A] hover:text-[#00277A]'
                  }`}
                  title="Solicitar ubicación actual de forma opcional"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{solicitandoGps ? 'Ubicando...' : 'Cerca de mí'}</span>
                </button>
              </div>
            </form>

            {/* Consultas sugeridas (solo cuando no hay búsqueda activa) */}
            {!consultaActiva && !modoCercania && (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
                <span className="text-slate-400 shrink-0">Ejemplos:</span>
                {EJEMPLOS_BUSQUEDA.map((ej) => (
                  <button
                    key={ej}
                    type="button"
                    onClick={() => {
                      setEstadoId('');
                      setMunicipioId('');
                      setParroquiaId('');
                      setCategoriaId('');
                      setSubcategoriaId('');
                      ejecutarBusquedaTexto(undefined, ej);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#00277A] transition whitespace-nowrap shrink-0"
                  >
                    {ej}
                  </button>
                ))}
              </div>
            )}

            {/* Barra de radio si Cercanía está activa */}
            {modoCercania && ubicacionUsuario && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Mostrando establecimientos georreferenciados en un radio de{' '}
                    <strong className="tabular-nums">{radioKm} km</strong> desde tu ubicación temporal (no se almacena).
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={radioKm}
                    onChange={(e) => setRadioKm(Number(e.target.value))}
                    className="min-h-[36px] px-2 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-slate-800"
                    aria-label="Radio de búsqueda"
                  >
                    <option value={2}>2 km</option>
                    <option value={5}>5 km</option>
                    <option value={10}>10 km</option>
                    <option value={25}>25 km</option>
                    <option value={50}>50 km</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setModoCercania(false);
                      setAvisoCercania(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 font-semibold hover:bg-emerald-100"
                  >
                    Salir de cercanía
                  </button>
                </div>
              </div>
            )}

            {avisoCercania && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{avisoCercania}</span>
              </div>
            )}

            {/* Selector rápido de las 6 categorías principales */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
              {categorias.map((cat) => {
                const Icon = ICONOS_CATEGORIA[cat.id] || Building2;
                const active = categoriaId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      const next = active ? '' : cat.id;
                      setCategoriaId(next);
                      setSubcategoriaId('');
                      setUsarBusquedaInteligente(false);
                      setPagina(1);
                    }}
                    className={`min-h-[48px] p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#00277A] text-white border-[#00277A] shadow-xs'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-[#00277A]'
                    }`}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.16)' : `${cat.color_hex}15`,
                        color: active ? '#F8D800' : cat.color_hex,
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight truncate">{cat.nombre}</div>
                      <div
                        className={`text-[11px] tabular-nums ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {cat.total.toLocaleString('es-VE')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Filtros territoriales y avanzados */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <select
                  value={estadoId}
                  onChange={(e) => {
                    setEstadoId(e.target.value);
                    setMunicipioId('');
                    setParroquiaId('');
                    setModoCercania(false);
                    setUsarBusquedaInteligente(false);
                    setPagina(1);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 focus:border-[#00277A] focus:ring-1 focus:ring-[#00277A]"
                  aria-label="Filtrar por estado"
                >
                  <option value="">Todas las entidades federales</option>
                  {ESTADOS_VENEZUELA.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.nombre}
                    </option>
                  ))}
                  <option value="pendiente_revision">Ubicación pendiente de revisión</option>
                </select>

                <select
                  value={municipioId}
                  onChange={(e) => {
                    setMunicipioId(e.target.value);
                    setParroquiaId('');
                    setUsarBusquedaInteligente(false);
                    setPagina(1);
                  }}
                  disabled={!estadoId || municipiosDisponibles.length === 0}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                  aria-label="Filtrar por municipio"
                >
                  <option value="">Todos los municipios</option>
                  {municipiosDisponibles.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>

                <select
                  value={subcategoriaId}
                  onChange={(e) => {
                    setSubcategoriaId(e.target.value);
                    setUsarBusquedaInteligente(false);
                    setPagina(1);
                  }}
                  disabled={!categoriaObj}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                  aria-label="Filtrar por subcategoría"
                >
                  <option value="">
                    {categoriaObj ? `Todas en ${categoriaObj.nombre}` : 'Seleccione una categoría'}
                  </option>
                  {categoriaObj?.subcategorias.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.total.toLocaleString('es-VE')})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarFiltrosAvanzados((v) => !v)}
                    className="min-h-[44px] flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
                  >
                    <Filter className="w-3.5 h-3.5" />
                    <span>{mostrarFiltrosAvanzados ? 'Menos filtros' : 'Más filtros'}</span>
                  </button>
                  {hayAlgunFiltro && (
                    <button
                      type="button"
                      onClick={limpiarTodosFiltros}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#C80010] hover:border-red-200 flex items-center gap-1"
                      title="Restablecer filtros"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Limpiar</span>
                    </button>
                  )}
                </div>
              </div>

              {mostrarFiltrosAvanzados && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                  <select
                    value={parroquiaId}
                    onChange={(e) => {
                      setParroquiaId(e.target.value);
                      setPagina(1);
                    }}
                    disabled={!municipioId || parroquiasDisponibles.length === 0}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                    aria-label="Filtrar por parroquia"
                  >
                    <option value="">Todas las parroquias</option>
                    {parroquiasDisponibles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>

                  <select
                    value={gestion}
                    onChange={(e) => {
                      setGestion(e.target.value);
                      setPagina(1);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                    aria-label="Filtrar por tipo de gestión"
                  >
                    <option value="">Cualquier gestión (público / privado)</option>
                    <option value="publico">Gestión pública</option>
                    <option value="privado">Gestión privada</option>
                    <option value="mixto">Gestión mixta</option>
                  </select>

                  <select
                    value={orden}
                    onChange={(e) => {
                      setOrden(e.target.value as 'relevancia' | 'nombre' | 'verificacion');
                      setPagina(1);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                    aria-label="Ordenar resultados"
                  >
                    <option value="relevancia">Ordenar por relevancia</option>
                    <option value="nombre">Orden alfabético (A–Z)</option>
                    <option value="verificacion">Mayor nivel de verificación</option>
                  </select>

                  <label className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={soloCoordenadas}
                      onChange={(e) => {
                        setSoloCoordenadas(e.target.checked);
                        setPagina(1);
                      }}
                      className="rounded border-slate-300 text-[#00277A] focus:ring-[#00277A]"
                    />
                    <span>Solo con ubicación en mapa</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Resumen de interpretación inteligente y conteo */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-900 tabular-nums">
                {totalResultados.toLocaleString('es-VE')} establecimientos encontrados
              </span>
              {interpretacion && (interpretacion.estado_nombre || interpretacion.ciudad_detectada || interpretacion.subcategoria_id) && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-[#0050B8]">
                    Interpretado:{' '}
                    {[
                      interpretacion.subcategoria_id?.replace(/_/g, ' '),
                      interpretacion.ciudad_detectada || interpretacion.municipio_nombre,
                      interpretacion.estado_nombre,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </>
              )}
            </div>

            {totalPaginas > 1 && (
              <span className="tabular-nums text-slate-500">
                Página {pagina} de {totalPaginas}
              </span>
            )}
          </div>

          {/* Listado de Resultados */}
          {errorCarga && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {errorCarga}
            </div>
          )}

          {cargando ? (
            <SkeletonCardGrid count={6} columns={2} />
          ) : resultados.length === 0 ? (
            <EmptyState
              titulo="No se encontraron establecimientos con los criterios actuales"
              descripcion="Es posible que aún no existan registros verificados en esta combinación territorial o categoría. Pruebe ampliar el filtro al estado o restablecer la búsqueda."
              etiquetaAccion="Ver todo el directorio nacional"
              onAccion={limpiarTodosFiltros}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {resultados.map((est) => {
                const ubicacionTexto =
                  [est.municipio_nombre, est.estado_nombre].filter(Boolean).join(', ') ||
                  (est.ciudad_localidad
                    ? `${est.ciudad_localidad} (ubicación en revisión)`
                    : 'Ubicación territorial pendiente de revisión');

                return (
                  <article
                    key={est.id}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-[#00277A]/60 transition p-4 flex flex-col justify-between gap-3 shadow-2xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDetalleActivo(est)}
                          className="text-left group"
                        >
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#00277A] leading-snug">
                            {est.nombre}
                          </h3>
                        </button>
                        {typeof est.distancia_km === 'number' && (
                          <span className="text-xs font-bold text-emerald-700 tabular-nums whitespace-nowrap shrink-0">
                            {est.distancia_km.toFixed(1)} km
                          </span>
                        )}
                      </div>

                      {/* Metadatos limpios sin saturación de píldoras */}
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold text-[#0050B8]">{est.subcategoria_nombre}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{est.categoria_nombre}</span>
                        {est.tipo_gestion !== 'desconocido' && (
                          <>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{ETIQUETA_GESTION[est.tipo_gestion]}</span>
                          </>
                        )}
                      </p>

                      <p className="text-xs text-slate-700 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>
                          {ubicacionTexto}
                          {est.direccion ? ` — ${est.direccion}` : ''}
                        </span>
                      </p>

                      <p className="text-[11px] text-slate-500">
                        <span>{ETIQUETA_OPERATIVO[est.estado_operativo]}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{ETIQUETA_CLASIFICACION[est.fuente_clasificacion]}</span>
                        {est.latitud !== null && est.longitud !== null && (
                          <>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>Georreferenciado</span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Acciones condicionales */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                      <div className="flex items-center gap-3 text-xs font-semibold">
                        {est.latitud !== null && est.longitud !== null && (
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${est.latitud},${est.longitud}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0050B8] hover:text-[#00277A] flex items-center gap-1 py-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Cómo llegar</span>
                          </a>
                        )}
                        {est.telefono && (
                          <a
                            href={`tel:${est.telefono.replace(/[^\d+]/g, '')}`}
                            className="text-emerald-700 hover:text-emerald-900 flex items-center gap-1 py-1"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Llamar</span>
                          </a>
                        )}
                        {esUrlSegura(est.pagina_web) && (
                          <a
                            href={est.pagina_web!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-700 hover:text-[#00277A] flex items-center gap-1 py-1"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>Web</span>
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setDetalleActivo(est);
                          setMostrarReporte(false);
                          setMensajeReporte(null);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#00277A] text-slate-800 hover:text-white text-xs font-semibold transition"
                      >
                        Ver ficha
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPaginas > 1 && !modoCercania && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:border-[#00277A] flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
              <span className="px-3 text-xs font-semibold text-slate-600 tabular-nums">
                {pagina} / {totalPaginas}
              </span>
              <button
                type="button"
                disabled={pagina >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:border-[#00277A] flex items-center gap-1"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== PESTAÑA 2: MAPA INTEGRADO (VenezuelaMap.tsx) ==================== */}
      {tab === 'mapa' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <select
                value={estadoId}
                onChange={(e) => {
                  setEstadoId(e.target.value);
                  setMunicipioId('');
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800"
                aria-label="Filtrar mapa por estado"
              >
                <option value="">Toda Venezuela</option>
                {ESTADOS_VENEZUELA.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.nombre}
                  </option>
                ))}
              </select>

              <select
                value={categoriaId}
                onChange={(e) => {
                  setCategoriaId(e.target.value);
                  setSubcategoriaId('');
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800"
                aria-label="Filtrar mapa por categoría"
              >
                <option value="">Todas las categorías</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>

              {(estadoId || categoriaId) && (
                <button
                  type="button"
                  onClick={() => {
                    setEstadoId('');
                    setMunicipioId('');
                    setCategoriaId('');
                    setSubcategoriaId('');
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#00277A]"
                >
                  Ver país completo
                </button>
              )}
            </div>

            <div className="text-xs text-slate-600 tabular-nums">
              {cargandoMapa ? (
                <span>Actualizando capa cartográfica...</span>
              ) : (
                <span>
                  <strong className="text-[#00277A]">{totalPuntosMapa.toLocaleString('es-VE')}</strong>{' '}
                  servicios georreferenciados en vista ({marcadoresMapa.length} marcadores/grupos)
                </span>
              )}
            </div>
          </div>

          {/* Leyenda de categorías */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-slate-600">
            {categorias.map((c) => (
              <span key={c.id} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: c.color_hex }}
                />
                <span>{c.nombre}</span>
              </span>
            ))}
          </div>

          <VenezuelaMap
            estadoSeleccionadoId={estadoId || null}
            onSeleccionarEstado={(est) => {
              setEstadoId(est === estadoId ? '' : est);
              setMunicipioId('');
            }}
            marcadoresServicios={marcadoresMapa}
            marcadorActivoId={detalleActivo?.id || null}
            onSeleccionarMarcador={handleSeleccionarMarcadorMapa}
          />
        </div>
      )}

      {/* ==================== PESTAÑA 3: COBERTURA NACIONAL ==================== */}
      {tab === 'cobertura' && estadisticas && (
        <div className="space-y-4">
          {/* Resumen KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500 font-medium">Total establecimientos</div>
              <div className="text-2xl font-bold text-[#00277A] tabular-nums mt-1">
                {estadisticas.resumen.total_establecimientos.toLocaleString('es-VE')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {estadisticas.resumen.duplicados_fusionados} duplicados fusionados
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500 font-medium">Georreferenciados</div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {estadisticas.resumen.total_georreferenciados.toLocaleString('es-VE')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {estadisticas.resumen.porcentaje_georreferenciados}% con coordenadas WGS84
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500 font-medium">Cobertura territorial</div>
              <div className="text-2xl font-bold text-[#00277A] tabular-nums mt-1">
                {estadisticas.resumen.entidades_con_datos} / {estadisticas.resumen.total_entidades_referencia}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Entidades con registros activos
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500 font-medium">Pendientes de revisión</div>
              <div className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
                {estadisticas.resumen.registros_sin_estado_asignado.toLocaleString('es-VE')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Sin estado confirmado (nunca adivinados)
              </div>
            </div>
          </div>

          {/* Distribución por categoría */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#00277A]">Distribución nacional por categoría</h2>
            <div className="space-y-2.5">
              {estadisticas.por_categoria.map((c) => {
                const pct =
                  estadisticas.resumen.total_establecimientos > 0
                    ? Math.round((c.total / estadisticas.resumen.total_establecimientos) * 1000) / 10
                    : 0;
                return (
                  <div key={c.categoria_id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{c.nombre}</span>
                      <span className="tabular-nums text-slate-600">
                        <strong className="text-slate-900">{c.total.toLocaleString('es-VE')}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.max(1.5, pct)}%`, backgroundColor: c.color_hex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tabla honesta por entidad federal */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#00277A]">
                  Cobertura por entidad federal (25 entidades + Guayana Esequiba)
                </h2>
                <p className="text-xs text-slate-500">
                  Haz clic en cualquier entidad con datos para explorar sus establecimientos.
                </p>
              </div>
            </div>

            {/* Tarjetas adaptadas para móvil */}
            <div className="md:hidden divide-y divide-slate-100">
              {estadisticas.cobertura_entidades.map((ent) => (
                <button
                  key={ent.estado_id}
                  type="button"
                  disabled={ent.total_registros === 0}
                  onClick={() => {
                    if (ent.total_registros > 0) {
                      setEstadoId(ent.estado_id);
                      setMunicipioId('');
                      setParroquiaId('');
                      setTab('explorar');
                      setPagina(1);
                    }
                  }}
                  className={`w-full text-left p-4 flex items-center justify-between gap-3 transition ${
                    ent.total_registros > 0 ? 'hover:bg-blue-50/40' : 'opacity-70 bg-slate-50/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{ent.estado_nombre}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {ent.capital} ·{' '}
                      {ent.total_municipios_oficiales > 0
                        ? `${ent.municipios_con_datos}/${ent.total_municipios_oficiales} municipios`
                        : 'Territorio en reclamación'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-[#00277A] tabular-nums">
                      {ent.total_registros.toLocaleString('es-VE')}
                    </div>
                    <div className={`text-[11px] font-medium ${ent.total_registros > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {ent.total_registros > 0 ? 'Explorar' : 'Sin registros'}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Tabla completa para tabletas y escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Entidad Federal</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Establecimientos</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Georref.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Municipios cubiertos</th>
                    <th className="py-2.5 px-4 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {estadisticas.cobertura_entidades.map((ent) => (
                    <tr
                      key={ent.estado_id}
                      onClick={() => {
                        if (ent.total_registros > 0) {
                          setEstadoId(ent.estado_id);
                          setMunicipioId('');
                          setParroquiaId('');
                          setTab('explorar');
                          setPagina(1);
                        }
                      }}
                      className={
                        ent.total_registros > 0
                          ? 'hover:bg-blue-50/50 cursor-pointer transition'
                          : 'bg-slate-50/40 text-slate-500'
                      }
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900">{ent.estado_nombre}</div>
                        <div className="text-[11px] text-slate-500">{ent.capital}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#00277A] tabular-nums">
                        {ent.total_registros.toLocaleString('es-VE')}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                        {ent.georreferenciados.toLocaleString('es-VE')}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                        {ent.total_municipios_oficiales > 0
                          ? `${ent.municipios_con_datos} / ${ent.total_municipios_oficiales}`
                          : 'N/A'}
                      </td>
                      <td className="py-2.5 px-4">
                        {ent.total_registros > 0 ? (
                          <span className="text-emerald-700 font-medium">Con cobertura</span>
                        ) : (
                          <span className="text-amber-700 font-medium">Sin registros verificados aún</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 4: FUENTES Y METODOLOGÍA ==================== */}
      {tab === 'fuentes' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs text-slate-700 leading-relaxed">
            <h2 className="text-sm font-bold text-[#00277A]">
              Principios de calidad, veracidad y privacidad del Directorio
            </h2>
            <p>
              El Directorio Nacional de Servicios integra únicamente fuentes abiertas o institucionales verificables y vincula cada establecimiento a los identificadores canónicos de <strong>A mano</strong> (estados, municipios, parroquias y códigos postales IPOSTEL).
            </p>
            <p>
              <strong>Transparencia de fuentes:</strong> OpenStreetMap (vía HOTOSM/HDX) es una fuente cartográfica <em>colaborativa</em> y no constituye un registro gubernamental oficial. La presencia de un establecimiento indica que existe en la fuente consultada, pero no certifica su operatividad en tiempo real ni horarios vigentes. No se recopilan ni muestran datos personales de pacientes, trabajadores ni ciudadanos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fuentes.map((f) => (
              <div
                key={f.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#00277A] leading-snug">{f.nombre}</h3>
                    <span className="text-xs font-bold tabular-nums text-slate-900 shrink-0">
                      {f.registros_incorporados.toLocaleString('es-VE')} reg.
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-800">
                      {ETIQUETA_CLASIFICACION[f.clasificacion]}
                    </span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>
                      {f.estado_integracion === 'activa'
                        ? 'Activa en la base'
                        : f.estado_integracion === 'temporalmente_no_disponible'
                        ? 'Temporalmente no disponible'
                        : 'Referencia / Pendiente'}
                    </span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>Act. {f.fecha_actualizacion}</span>
                  </p>
                  <p className="text-xs text-slate-700">{f.tipo_informacion}</p>
                  <p className="text-[11px] text-slate-500">
                    <strong>Licencia:</strong> {f.licencia}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    <strong>Limitaciones:</strong> {f.limitaciones}
                  </p>
                </div>

                {esUrlSegura(f.url) && (
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#0050B8] hover:underline flex items-center gap-1"
                  >
                    <span>Consultar origen de la fuente</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== MODAL / FICHA COMPLETA DEL ESTABLECIMIENTO ==================== */}
      {detalleActivo && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetalleActivo(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera Ficha */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0050B8]">
                  {detalleActivo.categoria_nombre} · {detalleActivo.subcategoria_nombre}
                </p>
                <h2 className="font-marmelad text-lg sm:text-xl font-bold text-[#00277A] leading-tight mt-0.5">
                  {detalleActivo.nombre}
                </h2>
                {detalleActivo.nombre_alternativo && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    También conocido como: {detalleActivo.nombre_alternativo}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetalleActivo(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0"
                aria-label="Cerrar ficha"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Acciones contextuales (solo aparecen si el dato existe) */}
              <div className="flex flex-wrap gap-2">
                {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${detalleActivo.latitud},${detalleActivo.longitud}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition flex items-center gap-1.5"
                  >
                    <Navigation className="w-4 h-4 text-[#F8D800]" />
                    <span>Cómo llegar</span>
                  </a>
                )}

                {detalleActivo.telefono && (
                  <a
                    href={`tel:${detalleActivo.telefono.replace(/[^\d+]/g, '')}`}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition flex items-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Llamar</span>
                  </a>
                )}

                {esUrlSegura(detalleActivo.pagina_web) && (
                  <a
                    href={detalleActivo.pagina_web!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:border-[#00277A] hover:text-[#00277A] transition flex items-center gap-1.5"
                  >
                    <Globe className="w-4 h-4" />
                    <span>Abrir página web</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => handleCompartir(detalleActivo)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:border-[#00277A] flex items-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Compartir</span>
                </button>

                <button
                  type="button"
                  onClick={() => generarPdfEstablecimiento(detalleActivo)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:border-[#00277A] flex items-center gap-1.5"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Generar PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMostrarReporte((v) => !v);
                    setMensajeReporte(null);
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-950 text-xs font-semibold hover:bg-amber-100 flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Reportar error</span>
                </button>
              </div>

              {mensajeCompartir && (
                <p className="text-xs text-emerald-700 font-medium">{mensajeCompartir}</p>
              )}

              {/* Datos estructurados */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">Ubicación territorial</div>
                  <div className="font-semibold text-slate-900">
                    {detalleActivo.estado_nombre || 'Estado pendiente de revisión'}
                    {detalleActivo.municipio_nombre ? ` · Mnp. ${detalleActivo.municipio_nombre}` : ''}
                  </div>
                  {detalleActivo.parroquia_nombre && (
                    <div className="text-slate-600">Parroquia: {detalleActivo.parroquia_nombre}</div>
                  )}
                  {detalleActivo.ciudad_localidad && (
                    <div className="text-slate-600">Localidad: {detalleActivo.ciudad_localidad}</div>
                  )}
                  {detalleActivo.codigo_postal && (
                    <div className="text-slate-600 tabular-nums">
                      Código postal: <strong>{detalleActivo.codigo_postal}</strong>
                    </div>
                  )}
                  {detalleActivo.estado_id && onAbrirTerritorio && (
                    <button
                      type="button"
                      onClick={() => {
                        const eId = detalleActivo.estado_id!;
                        const mId = detalleActivo.municipio_id || undefined;
                        const pId = detalleActivo.parroquia_id || undefined;
                        setDetalleActivo(null);
                        onAbrirTerritorio(eId, mId, pId);
                      }}
                      className="text-[#0050B8] font-semibold hover:underline inline-flex items-center gap-1 pt-1"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Ver ficha territorial</span>
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">Estado y gestión</div>
                  <div className="font-semibold text-slate-900">
                    {ETIQUETA_GESTION[detalleActivo.tipo_gestion]} · {ETIQUETA_OPERATIVO[detalleActivo.estado_operativo]}
                  </div>
                  {detalleActivo.horario_atencion && (
                    <div className="text-slate-700 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{detalleActivo.horario_atencion}</span>
                    </div>
                  )}
                  {detalleActivo.telefono && (
                    <div className="text-slate-700 tabular-nums">
                      Tel.: {detalleActivo.telefono}{' '}
                      <span className="text-slate-500">
                        ({detalleActivo.telefono_verificado ? 'verificado' : 'sin verificar'})
                      </span>
                    </div>
                  )}
                  {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                    <div className="text-[11px] font-mono text-slate-500">
                      WGS84: {detalleActivo.latitud.toFixed(5)}° N, {detalleActivo.longitud.toFixed(5)}° O
                    </div>
                  )}
                </div>
              </div>

              {detalleActivo.direccion && (
                <div className="text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Dirección: </span>
                  {detalleActivo.direccion}
                </div>
              )}

              {detalleActivo.descripcion && (
                <div className="text-xs text-slate-700 leading-relaxed">
                  {detalleActivo.descripcion}
                </div>
              )}

              {/* Mapa embebido reutilizando VenezuelaMap.tsx si posee coordenadas */}
              {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                <VenezuelaMap
                  estadoSeleccionadoId={detalleActivo.estado_id}
                  alturaCompacta
                  mostrarPuntoInteres={{
                    lat: detalleActivo.latitud,
                    lng: detalleActivo.longitud,
                    etiqueta: detalleActivo.nombre.slice(0, 34),
                  }}
                />
              )}

              {/* Procedencia y honestidad sobre operatividad */}
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200/70 text-[11px] text-slate-700 space-y-1">
                <div>
                  <strong>Fuente principal:</strong> {detalleActivo.fuente_nombre} (
                  {ETIQUETA_CLASIFICACION[detalleActivo.fuente_clasificacion]})
                </div>
                <div>
                  <strong>Obtención:</strong> {detalleActivo.fecha_obtencion}
                  {detalleActivo.fecha_ultima_verificacion
                    ? ` · Última verificación: ${detalleActivo.fecha_ultima_verificacion}`
                    : ''}
                  {' · '}
                  <strong>ID:</strong> {detalleActivo.id}
                </div>
                {detalleActivo.url_procedencia && esUrlSegura(detalleActivo.url_procedencia) && (
                  <a
                    href={detalleActivo.url_procedencia}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0050B8] font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    <span>Ver registro en origen</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Formulario de Reporte de Incidencia (guardado separado) */}
              {mostrarReporte && (
                <form
                  onSubmit={handleEnviarReporte}
                  className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-amber-950">
                      Reportar corrección o incidencia
                    </h3>
                    <button
                      type="button"
                      onClick={() => setMostrarReporte(false)}
                      className="text-xs text-amber-900 hover:underline"
                    >
                      Ocultar
                    </button>
                  </div>
                  <p className="text-[11px] text-amber-900/90">
                    El reporte se registra en una cola independiente para verificación editorial y no altera el directorio de forma automática.
                  </p>

                  <select
                    value={tipoIncidencia}
                    onChange={(e) => setTipoIncidencia(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white border border-amber-300 text-xs text-slate-900"
                  >
                    <option value="direccion_incorrecta">Dirección incorrecta o incompleta</option>
                    <option value="ubicacion_mapa_incorrecta">Ubicación en el mapa imprecisa</option>
                    <option value="telefono_invalido">Teléfono desactualizado o incorrecto</option>
                    <option value="establecimiento_cerrado">Establecimiento cerrado o trasladado</option>
                    <option value="nombre_o_categoria_incorrecta">Nombre o categoría incorrecta</option>
                    <option value="datos_faltantes">Agregar dato oficial faltante</option>
                    <option value="duplicado">Posible registro duplicado</option>
                  </select>

                  <textarea
                    required
                    minLength={8}
                    maxLength={600}
                    rows={3}
                    value={detalleIncidencia}
                    onChange={(e) => setDetalleIncidencia(e.target.value)}
                    placeholder="Describa brevemente el error detectado (no incluya datos personales)..."
                    className="w-full p-2.5 rounded-lg bg-white border border-amber-300 text-xs text-slate-900"
                  />

                  <input
                    type="text"
                    maxLength={300}
                    value={sugerenciaIncidencia}
                    onChange={(e) => setSugerenciaIncidencia(e.target.value)}
                    placeholder="Corrección sugerida o fuente de referencia (opcional)"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-amber-300 text-xs text-slate-900"
                  />

                  {mensajeReporte && (
                    <div
                      className={`p-2.5 rounded-lg text-xs flex items-center gap-1.5 ${
                        mensajeReporte.tipo === 'ok'
                          ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                          : 'bg-red-50 text-red-900 border border-red-200'
                      }`}
                    >
                      {mensajeReporte.tipo === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{mensajeReporte.texto}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={enviandoReporte}
                    className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] disabled:opacity-50"
                  >
                    {enviandoReporte ? 'Registrando...' : 'Enviar reporte para revisión'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
