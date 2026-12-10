/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Directorio Nacional de Servicios.
 * Módulo integrado de consulta ciudadana, búsqueda inteligente, mapa reutilizando
 * VenezuelaMap.tsx, cobertura territorial nacional, fuentes y reportes de incidencia.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { VenezuelaMap, MarcadorServicioMapa } from '../components/VenezuelaMap';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  BottomSheetModal,
  EmptyState,
  FeedbackNotice,
  MetricHighlightCard,
  PageHeader,
  SegmentedTabs,
  SkeletonCardGrid,
} from '../components/ui/DesignSystem';
import {
  IconAlerta,
  IconBanca,
  IconBuscar,
  IconCerrar,
  IconChevronDerecha,
  IconChevronIzquierda,
  IconCompartir,
  IconDestello,
  IconDocumentos,
  IconEmergencias,
  IconEnlaceExterno,
  IconFiltro,
  IconGraficos,
  IconLibro,
  IconMapa,
  IconReiniciar,
  IconReloj,
  IconServicios,
  IconTelefono,
  IconUbicacion,
  IconUbicacionActual,
  IconUniversidades,
  IconWeb,
} from '../components/brand/AManoIcons';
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

type TabDirectorio = 'explorar' | 'mapa' | 'cobertura' | 'fuentes';

interface DirectorioViewProps {
  onAbrirTerritorio?: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
}

const ICONOS_CATEGORIA: Record<CategoriaDirectorioId, React.ComponentType<{ className?: string }>> = {
  salud: IconEmergencias,
  educacion: IconUniversidades,
  seguridad: IconEmergencias,
  organismos_publicos: IconBanca,
  servicios_publicos: IconDestello,
  otros_utilidad_publica: IconServicios,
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

  const [modoCercania, setModoCercania] = useState(false);
  const [radioKm, setRadioKm] = useState(10);
  const [ubicacionUsuario, setUbicacionUsuario] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [avisoCercania, setAvisoCercania] = useState<string | null>(null);
  const [solicitandoGps, setSolicitandoGps] = useState(false);

  const [resultados, setResultados] = useState<EstablecimientoAPI[]>([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [marcadoresMapa, setMarcadoresMapa] = useState<MarcadorMapaDirectorio[]>([]);
  const [totalPuntosMapa, setTotalPuntosMapa] = useState(0);
  const [cargandoMapa, setCargandoMapa] = useState(false);

  const [detalleActivo, setDetalleActivo] = useState<EstablecimientoAPI | null>(null);
  const [mostrarReporte, setMostrarReporte] = useState(false);
  const [tipoIncidencia, setTipoIncidencia] = useState('direccion_incorrecta');
  const [detalleIncidencia, setDetalleIncidencia] = useState('');
  const [sugerenciaIncidencia, setSugerenciaIncidencia] = useState('');
  const [enviandoReporte, setEnviandoReporte] = useState(false);
  const [mensajeReporte, setMensajeReporte] = useState<{
    tipo: 'ok' | 'err';
    texto: string;
  } | null>(null);
  const [mensajeCompartir, setMensajeCompartir] = useState<string | null>(null);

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

  useEffect(() => {
    obtenerCategoriasDirectorio().then(setCategorias).catch(() => {});
    obtenerEstadisticasDirectorioAPI().then(setEstadisticas).catch(() => {});
    obtenerFuentesDirectorioAPI().then(setFuentes).catch(() => {});
  }, []);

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
    const enlace = `${window.location.origin}${window.location.pathname}#directorio?id=${encodeURIComponent(
      est.id
    )}`;
    const texto = `${est.nombre} (${est.subcategoria_nombre}) · ${
      [est.municipio_nombre, est.estado_nombre].filter(Boolean).join(', ') || 'Venezuela'
    } — A mano`;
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
    consultaActiva ||
      estadoId ||
      municipioId ||
      parroquiaId ||
      categoriaId ||
      subcategoriaId ||
      gestion ||
      soloCoordenadas ||
      modoCercania
  );

  return (
    <div className="space-y-4 sm:space-y-6 max-w-6xl mx-auto">
      <PageHeader
        titulo="Directorio Nacional de Servicios"
        descripcion="Establecimientos, instituciones y servicios de utilidad pública vinculados al núcleo territorial de Venezuela."
        herramientaId="ubi-directorio"
        estadisticas={
          estadisticas
            ? [
                {
                  valor: estadisticas.resumen.total_establecimientos,
                  etiqueta: 'registros',
                  acento: true,
                },
                {
                  valor: estadisticas.resumen.entidades_con_datos,
                  etiqueta: 'entidades con datos',
                },
                {
                  valor: `${estadisticas.resumen.porcentaje_georreferenciados}%`,
                  etiqueta: 'georreferenciados',
                  acento: true,
                },
              ]
            : undefined
        }
      />

      <SegmentedTabs<TabDirectorio>
        ariaLabel="Secciones del Directorio Nacional"
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'explorar', label: 'Explorar y Buscar', icono: IconBuscar },
          { id: 'mapa', label: 'Mapa de Servicios', icono: IconMapa },
          { id: 'cobertura', label: 'Cobertura Nacional', icono: IconGraficos },
          { id: 'fuentes', label: 'Fuentes y Datos', icono: IconLibro },
        ]}
      />

      {/* PESTAÑA 1: EXPLORAR Y BUSCAR */}
      {tab === 'explorar' && (
        <div className="space-y-4">
          <div className={`${AMANO_CARD_CLASS} p-3.5 sm:p-4 space-y-3`}>
            <form
              onSubmit={(e) => ejecutarBusquedaTexto(e)}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1 flex items-center">
                <IconBuscar className="absolute left-3.5 w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] pointer-events-none" />
                <input
                  type="text"
                  value={consultaTexto}
                  onChange={(e) => setConsultaTexto(e.target.value)}
                  placeholder="Ej.: Hospitales en Barquisimeto, Farmacias en El Hatillo, Bomberos en Lara..."
                  className={`${AMANO_INPUT_CLASS} pl-10 pr-9`}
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
                    className="absolute right-2.5 p-1.5 text-[#5C6E5F] hover:text-[#263B2B] dark:text-[#A3B09A] dark:hover:text-[#F5F1E5]"
                    aria-label="Limpiar consulta"
                  >
                    <IconCerrar className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button type="submit" className={`${AMANO_BTN_PRIMARY} flex-1 sm:flex-initial`}>
                  Buscar
                </button>
                <button
                  type="button"
                  onClick={activarCercaniaOptIn}
                  disabled={solicitandoGps}
                  className={
                    modoCercania
                      ? 'min-h-[44px] px-3.5 py-2 rounded-xl bg-[#263B2B] dark:bg-[#556B3A] text-[#F5F1E5] text-xs sm:text-sm font-black transition flex items-center gap-1.5 whitespace-nowrap'
                      : AMANO_BTN_SECONDARY
                  }
                  title="Solicitar ubicación actual de forma opcional"
                >
                  <IconUbicacionActual className={`w-4 h-4 ${modoCercania ? 'amano-icon-on-accent' : ''}`} />
                  <span>{solicitandoGps ? 'Ubicando...' : 'Cerca de mí'}</span>
                </button>
              </div>
            </form>

            {!consultaActiva && !modoCercania && (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
                <span className="text-[#5C6E5F] dark:text-[#A3B09A] shrink-0">Ejemplos:</span>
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
                    className="px-2.5 py-1.5 rounded-lg bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#173F46] dark:hover:text-[#B7C77A] transition whitespace-nowrap shrink-0"
                  >
                    {ej}
                  </button>
                ))}
              </div>
            )}

            {modoCercania && ubicacionUsuario && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#718653]/14 dark:bg-[#718653]/22 border border-[#718653]/35 text-xs text-[#263B2B] dark:text-[#F5F1E5]">
                <div className="flex items-center gap-2">
                  <IconUbicacionActual className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A] shrink-0" />
                  <span>
                    Mostrando establecimientos georreferenciados en un radio de{' '}
                    <strong className="tabular-nums">{radioKm} km</strong> desde tu ubicación temporal (no se almacena).
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={radioKm}
                    onChange={(e) => setRadioKm(Number(e.target.value))}
                    className="min-h-[36px] px-2 py-1 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5]"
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
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] font-bold hover:border-[#718653]"
                  >
                    Salir de cercanía
                  </button>
                </div>
              </div>
            )}

            {avisoCercania && <FeedbackNotice tipo="alerta" texto={avisoCercania} />}

            {/* Selector rápido de las 6 categorías principales */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
              {categorias.map((cat) => {
                const Icon = ICONOS_CATEGORIA[cat.id] || IconServicios;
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
                    className={`min-h-[50px] p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent shadow-xs'
                        : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#263B2B] dark:text-[#F5F1E5] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-white/18 dark:bg-[#111B14]/18 text-[#B7C77A] dark:text-[#111B14]'
                          : 'bg-white dark:bg-[#1A291E] text-[#173F46] dark:text-[#B7C77A] border border-[#E2DDD0] dark:border-[#2F4736]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'amano-icon-on-accent' : ''}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black leading-tight truncate">{cat.nombre}</div>
                      <div
                        className={`text-[11px] tabular-nums ${
                          active ? 'opacity-85' : 'text-[#5C6E5F] dark:text-[#A3B09A]'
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
            <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] space-y-2.5">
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
                  className={AMANO_INPUT_CLASS}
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
                  className={`${AMANO_INPUT_CLASS} disabled:opacity-50`}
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
                  className={`${AMANO_INPUT_CLASS} disabled:opacity-50`}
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
                    className={`${AMANO_BTN_SECONDARY} flex-1`}
                  >
                    <IconFiltro className="w-3.5 h-3.5" />
                    <span>{mostrarFiltrosAvanzados ? 'Menos filtros' : 'Más filtros'}</span>
                  </button>
                  {hayAlgunFiltro && (
                    <button
                      type="button"
                      onClick={limpiarTodosFiltros}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] text-xs font-bold text-[#8A2F28] dark:text-[#EB8B83] hover:border-[#9E3B33] flex items-center gap-1"
                      title="Restablecer filtros"
                    >
                      <IconReiniciar className="w-3.5 h-3.5" />
                      <span>Limpiar</span>
                    </button>
                  )}
                </div>
              </div>

              {mostrarFiltrosAvanzados && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736]">
                  <select
                    value={parroquiaId}
                    onChange={(e) => {
                      setParroquiaId(e.target.value);
                      setPagina(1);
                    }}
                    disabled={!municipioId || parroquiasDisponibles.length === 0}
                    className={`${AMANO_INPUT_CLASS} !text-xs disabled:opacity-50`}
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
                    className={`${AMANO_INPUT_CLASS} !text-xs`}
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
                    className={`${AMANO_INPUT_CLASS} !text-xs`}
                    aria-label="Ordenar resultados"
                  >
                    <option value="relevancia">Ordenar por relevancia</option>
                    <option value="nombre">Orden alfabético (A–Z)</option>
                    <option value="verificacion">Mayor nivel de verificación</option>
                  </select>

                  <label className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] flex items-center gap-2 text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={soloCoordenadas}
                      onChange={(e) => {
                        setSoloCoordenadas(e.target.checked);
                        setPagina(1);
                      }}
                      className="rounded border-[#E2DDD0] dark:border-[#2F4736] accent-[#173F46]"
                    />
                    <span>Solo con ubicación en mapa</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Resumen de interpretación inteligente y conteo */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                {totalResultados.toLocaleString('es-VE')} establecimientos encontrados
              </span>
              {interpretacion &&
                (interpretacion.estado_nombre ||
                  interpretacion.ciudad_detectada ||
                  interpretacion.subcategoria_id) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#173F46] dark:text-[#9FD0D6] font-bold">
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
              <span className="tabular-nums">
                Página {pagina} de {totalPaginas}
              </span>
            )}
          </div>

          {errorCarga && <FeedbackNotice tipo="error" texto={errorCarga} />}

          {cargando ? (
            <SkeletonCardGrid count={6} columns={2} />
          ) : resultados.length === 0 ? (
            <EmptyState
              titulo="No se encontraron establecimientos con los criterios actuales"
              descripcion="Es posible que aún no existan registros verificados en esta combinación territorial o categoría. Pruebe ampliar el filtro al estado o restablecer la búsqueda."
              etiquetaAccion="Ver todo el directorio nacional"
              onAccion={limpiarTodosFiltros}
              icono={IconServicios}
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
                    className={`${AMANO_CARD_CLASS} hover:border-[#718653] dark:hover:border-[#B7C77A] transition p-4 flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDetalleActivo(est)}
                          className="text-left group"
                        >
                          <h3 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5] group-hover:text-[#173F46] dark:group-hover:text-[#B7C77A] leading-snug">
                            {est.nombre}
                          </h3>
                        </button>
                        {typeof est.distancia_km === 'number' && (
                          <span className="text-xs font-black text-[#556B3A] dark:text-[#B7C77A] tabular-nums whitespace-nowrap shrink-0">
                            {est.distancia_km.toFixed(1)} km
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                        <span className="font-bold text-[#173F46] dark:text-[#9FD0D6]">
                          {est.subcategoria_nombre}
                        </span>
                        <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                        <span>{est.categoria_nombre}</span>
                        {est.tipo_gestion !== 'desconocido' && (
                          <>
                            <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                            <span>{ETIQUETA_GESTION[est.tipo_gestion]}</span>
                          </>
                        )}
                      </p>

                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] flex items-start gap-1.5">
                        <IconUbicacion className="w-3.5 h-3.5 text-[#5C6E5F] dark:text-[#A3B09A] shrink-0 mt-0.5" />
                        <span>
                          {ubicacionTexto}
                          {est.direccion ? ` — ${est.direccion}` : ''}
                        </span>
                      </p>

                      <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                        <span>{ETIQUETA_OPERATIVO[est.estado_operativo]}</span>
                        <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                        <span>{ETIQUETA_CLASIFICACION[est.fuente_clasificacion]}</span>
                        {est.latitud !== null && est.longitud !== null && (
                          <>
                            <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                            <span>Georreferenciado</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E2DDD0] dark:border-[#2F4736]">
                      <div className="flex items-center gap-3 text-xs font-bold">
                        {est.latitud !== null && est.longitud !== null && (
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${est.latitud},${est.longitud}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#173F46] dark:text-[#9FD0D6] hover:underline flex items-center gap-1 py-1"
                          >
                            <IconUbicacionActual className="w-3.5 h-3.5" />
                            <span>Cómo llegar</span>
                          </a>
                        )}
                        {est.telefono && (
                          <a
                            href={`tel:${est.telefono.replace(/[^\d+]/g, '')}`}
                            className="text-[#556B3A] dark:text-[#B7C77A] hover:underline flex items-center gap-1 py-1"
                          >
                            <IconTelefono className="w-3.5 h-3.5" />
                            <span>Llamar</span>
                          </a>
                        )}
                        {esUrlSegura(est.pagina_web) && (
                          <a
                            href={est.pagina_web!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#173F46] dark:hover:text-[#B7C77A] flex items-center gap-1 py-1"
                          >
                            <IconWeb className="w-3.5 h-3.5" />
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
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] hover:bg-[#173F46] dark:hover:bg-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5] hover:text-[#F5F1E5] dark:hover:text-[#111B14] text-xs font-bold transition"
                      >
                        Ver ficha
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPaginas > 1 && !modoCercania && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className={AMANO_BTN_SECONDARY}
              >
                <IconChevronIzquierda className="w-4 h-4" />
                <span>Anterior</span>
              </button>
              <span className="px-3 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
                {pagina} / {totalPaginas}
              </span>
              <button
                type="button"
                disabled={pagina >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className={AMANO_BTN_SECONDARY}
              >
                <span>Siguiente</span>
                <IconChevronDerecha className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA 2: MAPA INTEGRADO */}
      {tab === 'mapa' && (
        <div className="space-y-3">
          <div
            className={`${AMANO_CARD_CLASS} p-3.5 flex flex-wrap items-center justify-between gap-2.5`}
          >
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <select
                value={estadoId}
                onChange={(e) => {
                  setEstadoId(e.target.value);
                  setMunicipioId('');
                }}
                className={`${AMANO_INPUT_CLASS} !w-auto min-w-[180px]`}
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
                className={`${AMANO_INPUT_CLASS} !w-auto min-w-[180px]`}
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
                  className={AMANO_BTN_SECONDARY}
                >
                  Ver país completo
                </button>
              )}
            </div>

            <div className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
              {cargandoMapa ? (
                <span>Actualizando capa cartográfica...</span>
              ) : (
                <span>
                  <strong className="text-[#173F46] dark:text-[#B7C77A]">
                    {totalPuntosMapa.toLocaleString('es-VE')}
                  </strong>{' '}
                  servicios georreferenciados en vista ({marcadoresMapa.length} marcadores/grupos)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-[#3E5343] dark:text-[#D7D2C2]">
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

      {/* PESTAÑA 3: COBERTURA NACIONAL */}
      {tab === 'cobertura' && estadisticas && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricHighlightCard
              tono="petroleo"
              etiqueta="Total establecimientos"
              valor={estadisticas.resumen.total_establecimientos.toLocaleString('es-VE')}
              detalle={`${estadisticas.resumen.duplicados_fusionados} duplicados fusionados`}
            />
            <MetricHighlightCard
              tono="oliva"
              etiqueta="Georreferenciados"
              valor={estadisticas.resumen.total_georreferenciados.toLocaleString('es-VE')}
              detalle={`${estadisticas.resumen.porcentaje_georreferenciados}% con coordenadas WGS84`}
            />
            <MetricHighlightCard
              etiqueta="Cobertura territorial"
              valor={`${estadisticas.resumen.entidades_con_datos} / ${estadisticas.resumen.total_entidades_referencia}`}
              detalle="Entidades con registros activos"
            />
            <MetricHighlightCard
              etiqueta="Pendientes de revisión"
              valor={estadisticas.resumen.registros_sin_estado_asignado.toLocaleString('es-VE')}
              detalle="Sin estado confirmado (nunca adivinados)"
            />
          </div>

          <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
            <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Distribución nacional por categoría
            </h2>
            <div className="space-y-2.5">
              {estadisticas.por_categoria.map((c) => {
                const pct =
                  estadisticas.resumen.total_establecimientos > 0
                    ? Math.round((c.total / estadisticas.resumen.total_establecimientos) * 1000) / 10
                    : 0;
                return (
                  <div key={c.categoria_id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                        {c.nombre}
                      </span>
                      <span className="tabular-nums text-[#5C6E5F] dark:text-[#A3B09A]">
                        <strong className="text-[#263B2B] dark:text-[#F5F1E5]">
                          {c.total.toLocaleString('es-VE')}
                        </strong>{' '}
                        ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F5F1E5] dark:bg-[#213326] overflow-hidden">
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

          <div className={`${AMANO_CARD_CLASS} overflow-hidden`}>
            <div className="p-4 border-b border-[#E2DDD0] dark:border-[#2F4736] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Cobertura por entidad federal (25 entidades + Guayana Esequiba)
                </h2>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Haz clic en cualquier entidad con datos para explorar sus establecimientos.
                </p>
              </div>
            </div>

            {/* Móvil */}
            <div className="md:hidden divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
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
                    ent.total_registros > 0
                      ? 'hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/60'
                      : 'opacity-70 bg-[#F5F1E5]/60 dark:bg-[#111B14]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] truncate">
                      {ent.estado_nombre}
                    </div>
                    <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5 tabular-nums">
                      {ent.capital} ·{' '}
                      {ent.total_municipios_oficiales > 0
                        ? `${ent.municipios_con_datos}/${ent.total_municipios_oficiales} municipios`
                        : 'Territorio en reclamación'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                      {ent.total_registros.toLocaleString('es-VE')}
                    </div>
                    <div
                      className={`text-[11px] font-bold ${
                        ent.total_registros > 0
                          ? 'text-[#556B3A] dark:text-[#B7C77A]'
                          : 'text-[#87551B] dark:text-[#E5B875]'
                      }`}
                    >
                      {ent.total_registros > 0 ? 'Explorar' : 'Sin registros'}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F1E5] dark:bg-[#111B14] border-b border-[#E2DDD0] dark:border-[#2F4736] text-[#3E5343] dark:text-[#D7D2C2]">
                    <th className="py-2.5 px-4 font-bold">Entidad Federal</th>
                    <th className="py-2.5 px-3 font-bold text-right">Establecimientos</th>
                    <th className="py-2.5 px-3 font-bold text-right">Georref.</th>
                    <th className="py-2.5 px-3 font-bold text-right">Municipios cubiertos</th>
                    <th className="py-2.5 px-4 font-bold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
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
                          ? 'hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/60 cursor-pointer transition'
                          : 'bg-[#F5F1E5]/40 dark:bg-[#111B14]/30 text-[#5C6E5F] dark:text-[#A3B09A]'
                      }
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-black text-[#263B2B] dark:text-[#F5F1E5]">
                          {ent.estado_nombre}
                        </div>
                        <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                          {ent.capital}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                        {ent.total_registros.toLocaleString('es-VE')}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#3E5343] dark:text-[#D7D2C2]">
                        {ent.georreferenciados.toLocaleString('es-VE')}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#3E5343] dark:text-[#D7D2C2]">
                        {ent.total_municipios_oficiales > 0
                          ? `${ent.municipios_con_datos} / ${ent.total_municipios_oficiales}`
                          : 'N/A'}
                      </td>
                      <td className="py-2.5 px-4">
                        {ent.total_registros > 0 ? (
                          <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold">
                            Con cobertura
                          </span>
                        ) : (
                          <span className="text-[#87551B] dark:text-[#E5B875] font-bold">
                            Sin registros verificados aún
                          </span>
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

      {/* PESTAÑA 4: FUENTES Y METODOLOGÍA */}
      {tab === 'fuentes' && (
        <div className="space-y-4">
          <div className={`${AMANO_CARD_CLASS} p-4 space-y-2 text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed`}>
            <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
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
                className={`${AMANO_CARD_CLASS} p-4 flex flex-col justify-between gap-3`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] leading-snug">
                      {f.nombre}
                    </h3>
                    <span className="text-xs font-black tabular-nums text-[#173F46] dark:text-[#B7C77A] shrink-0">
                      {f.registros_incorporados.toLocaleString('es-VE')} reg.
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                      {ETIQUETA_CLASIFICACION[f.clasificacion]}
                    </span>
                    <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                    <span>
                      {f.estado_integracion === 'activa'
                        ? 'Activa en la base'
                        : f.estado_integracion === 'temporalmente_no_disponible'
                        ? 'Temporalmente no disponible'
                        : 'Referencia / Pendiente'}
                    </span>
                    <span className="mx-1.5 text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                    <span>Act. {f.fecha_actualizacion}</span>
                  </p>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">{f.tipo_informacion}</p>
                  <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    <strong>Licencia:</strong> {f.licencia}
                  </p>
                  <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    <strong>Limitaciones:</strong> {f.limitaciones}
                  </p>
                </div>

                {esUrlSegura(f.url) && (
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-[#173F46] dark:text-[#9FD0D6] hover:underline flex items-center gap-1"
                  >
                    <span>Consultar origen de la fuente</span>
                    <IconEnlaceExterno className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL / FICHA COMPLETA DEL ESTABLECIMIENTO */}
      <BottomSheetModal
        abierto={Boolean(detalleActivo)}
        onCerrar={() => {
          setDetalleActivo(null);
          setMostrarReporte(false);
          setMensajeReporte(null);
        }}
        titulo={detalleActivo?.nombre || 'Ficha del establecimiento'}
        subtitulo={
          detalleActivo
            ? `${detalleActivo.categoria_nombre} · ${detalleActivo.subcategoria_nombre}${
                detalleActivo.nombre_alternativo
                  ? ` · También: ${detalleActivo.nombre_alternativo}`
                  : ''
              }`
            : undefined
        }
        maxWidthClass="sm:max-w-2xl"
      >
        {detalleActivo && (
          <div className="space-y-5">
            {/* Acciones contextuales */}
            <div className="flex flex-wrap gap-2">
              {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${detalleActivo.latitud},${detalleActivo.longitud}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={AMANO_BTN_PRIMARY}
                >
                  <IconUbicacionActual className="w-4 h-4 amano-icon-on-accent" />
                  <span>Cómo llegar</span>
                </a>
              )}

              {detalleActivo.telefono && (
                <a
                  href={`tel:${detalleActivo.telefono.replace(/[^\d+]/g, '')}`}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#263B2B] dark:bg-[#556B3A] text-[#F5F1E5] text-xs font-black hover:opacity-92 transition flex items-center gap-1.5"
                >
                  <IconTelefono className="w-4 h-4 amano-icon-on-accent" />
                  <span>Llamar</span>
                </a>
              )}

              {esUrlSegura(detalleActivo.pagina_web) && (
                <a
                  href={detalleActivo.pagina_web!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconWeb className="w-4 h-4" />
                  <span>Abrir página web</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => handleCompartir(detalleActivo)}
                className={AMANO_BTN_SECONDARY}
              >
                <IconCompartir className="w-4 h-4" />
                <span>Compartir</span>
              </button>

              <button
                type="button"
                onClick={() => generarPdfEstablecimiento(detalleActivo)}
                className={AMANO_BTN_SECONDARY}
              >
                <IconDocumentos className="w-4 h-4" />
                <span>Generar PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMostrarReporte((v) => !v);
                  setMensajeReporte(null);
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#9A6324]/40 bg-[#9A6324]/12 dark:bg-[#9A6324]/25 text-[#7C4D16] dark:text-[#E5B875] text-xs font-bold hover:opacity-90 flex items-center gap-1.5 transition"
              >
                <IconAlerta className="w-4 h-4" />
                <span>Reportar error</span>
              </button>
            </div>

            {mensajeCompartir && <FeedbackNotice tipo="exito" texto={mensajeCompartir} />}

            {/* Datos estructurados */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1`}>
                <div className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                  Ubicación territorial
                </div>
                <div className="font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  {detalleActivo.estado_nombre || 'Estado pendiente de revisión'}
                  {detalleActivo.municipio_nombre ? ` · Mnp. ${detalleActivo.municipio_nombre}` : ''}
                </div>
                {detalleActivo.parroquia_nombre && (
                  <div className="text-[#3E5343] dark:text-[#D7D2C2]">
                    Parroquia: {detalleActivo.parroquia_nombre}
                  </div>
                )}
                {detalleActivo.ciudad_localidad && (
                  <div className="text-[#3E5343] dark:text-[#D7D2C2]">
                    Localidad: {detalleActivo.ciudad_localidad}
                  </div>
                )}
                {detalleActivo.codigo_postal && (
                  <div className="text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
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
                    className="text-[#173F46] dark:text-[#B7C77A] font-bold hover:underline inline-flex items-center gap-1 pt-1"
                  >
                    <IconMapa className="w-3.5 h-3.5" />
                    <span>Ver ficha territorial</span>
                  </button>
                )}
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1`}>
                <div className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                  Estado y gestión
                </div>
                <div className="font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  {ETIQUETA_GESTION[detalleActivo.tipo_gestion]} ·{' '}
                  {ETIQUETA_OPERATIVO[detalleActivo.estado_operativo]}
                </div>
                {detalleActivo.horario_atencion && (
                  <div className="text-[#3E5343] dark:text-[#D7D2C2] flex items-center gap-1">
                    <IconReloj className="w-3.5 h-3.5 text-[#5C6E5F] dark:text-[#A3B09A] shrink-0" />
                    <span>{detalleActivo.horario_atencion}</span>
                  </div>
                )}
                {detalleActivo.telefono && (
                  <div className="text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
                    Tel.: {detalleActivo.telefono}{' '}
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">
                      ({detalleActivo.telefono_verificado ? 'verificado' : 'sin verificar'})
                    </span>
                  </div>
                )}
                {detalleActivo.latitud !== null && detalleActivo.longitud !== null && (
                  <div className="text-[11px] font-mono text-[#5C6E5F] dark:text-[#A3B09A]">
                    WGS84: {detalleActivo.latitud.toFixed(5)}° N, {detalleActivo.longitud.toFixed(5)}° O
                  </div>
                )}
              </div>
            </div>

            {detalleActivo.direccion && (
              <div className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                <span className="font-black text-[#263B2B] dark:text-[#F5F1E5]">Dirección: </span>
                {detalleActivo.direccion}
              </div>
            )}

            {detalleActivo.descripcion && (
              <div className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
                {detalleActivo.descripcion}
              </div>
            )}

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

            <div className="p-3 rounded-xl bg-[#173F46]/8 dark:bg-[#173F46]/28 border border-[#173F46]/25 dark:border-[#9FD0D6]/25 text-[11px] text-[#3E5343] dark:text-[#D7D2C2] space-y-1">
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
                  className="text-[#173F46] dark:text-[#9FD0D6] font-bold hover:underline inline-flex items-center gap-1"
                >
                  <span>Ver registro en origen</span>
                  <IconEnlaceExterno className="w-3 h-3" />
                </a>
              )}
            </div>

            {mostrarReporte && (
              <form
                onSubmit={handleEnviarReporte}
                className="p-4 rounded-xl bg-[#9A6324]/10 dark:bg-[#9A6324]/22 border border-[#9A6324]/30 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#7C4D16] dark:text-[#E5B875]">
                    Reportar corrección o incidencia
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMostrarReporte(false)}
                    className="text-xs text-[#7C4D16] dark:text-[#E5B875] hover:underline font-bold"
                  >
                    Ocultar
                  </button>
                </div>
                <p className="text-[11px] text-[#7C4D16] dark:text-[#D7D2C2]">
                  El reporte se registra en una cola independiente para verificación editorial y no altera el directorio de forma automática.
                </p>

                <select
                  value={tipoIncidencia}
                  onChange={(e) => setTipoIncidencia(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} !text-xs`}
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
                  className={`${AMANO_INPUT_CLASS} !min-h-[76px] !text-xs`}
                />

                <input
                  type="text"
                  maxLength={300}
                  value={sugerenciaIncidencia}
                  onChange={(e) => setSugerenciaIncidencia(e.target.value)}
                  placeholder="Corrección sugerida o fuente de referencia (opcional)"
                  className={`${AMANO_INPUT_CLASS} !text-xs`}
                />

                {mensajeReporte && (
                  <FeedbackNotice
                    tipo={mensajeReporte.tipo === 'ok' ? 'exito' : 'error'}
                    texto={mensajeReporte.texto}
                  />
                )}

                <button
                  type="submit"
                  disabled={enviandoReporte}
                  className={`${AMANO_BTN_PRIMARY} w-full sm:w-auto`}
                >
                  {enviandoReporte ? 'Registrando...' : 'Enviar reporte para revisión'}
                </button>
              </form>
            )}
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
};
