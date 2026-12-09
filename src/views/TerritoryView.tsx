import React, { useState, useMemo, useEffect } from 'react';
import { ESTADOS_VENEZUELA, GUAYANA_ESEQUIBA, getCensusSumCheck } from '../data/venezuelaData';
import { METADATOS_TERRITORIALES_COMPLEMENTARIOS } from '../data/provitaUbigeoData';
import { Estado, Municipio, Parroquia } from '../types';
import { VenezuelaMap } from '../components/VenezuelaMap';
import { generarPdfEstado } from '../services/pdfService';
import { compartirContenido } from '../services/shareService';
import {
  Search,
  MapPin,
  FileDown,
  Share2,
  ChevronRight,
  Building,
  Check,
  Globe,
  Compass,
  TreePine,
  Briefcase,
  Sparkles,
  Layers,
  ArrowLeft,
  Info,
  Scale,
  ShieldCheck,
  Mail,
  Hash,
  ExternalLink,
  Building2,
  Route,
  Map as MapIcon,
  List,
  Star,
  X,
} from 'lucide-react';
import { postalService, DetalleCodigoPostal, ResultadoBusquedaPostal } from '../services/postalService';
import { useFavoritos } from '../hooks/useFavoritos';

interface TerritoryViewProps {
  estadoSeleccionadoId?: string | null;
  onSeleccionarEstado: (estadoId: string | null) => void;
  municipioInicialId?: string | null;
  parroquiaInicialId?: string | null;
  onAbrirDirectorio?: (estadoId: string) => void;
  onAbrirTransporte?: (estadoId: string) => void;
}

export const TerritoryView: React.FC<TerritoryViewProps> = ({
  estadoSeleccionadoId,
  onSeleccionarEstado,
  municipioInicialId = null,
  parroquiaInicialId = null,
  onAbrirDirectorio,
  onAbrirTransporte,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [vistaMovil, setVistaMovil] = useState<'mapa' | 'lista'>('mapa');
  const [municipioSeleccionadoId, setMunicipioSeleccionadoId] = useState<string | null>(municipioInicialId);
  const [parroquiaSeleccionadaId, setParroquiaSeleccionadaId] = useState<string | null>(parroquiaInicialId);
  const [pestañaEstado, setPestañaEstado] = useState<'division' | 'geografia' | 'economia' | 'cultura' | 'censo' | 'postal'>('division');
  const [copiado, setCopiado] = useState(false);
  const { estaGuardado, toggle: toggleFavorito } = useFavoritos();

  // Estados de Códigos Postales
  const [codigosEstado, setCodigosEstado] = useState<string[]>([]);
  const [codigoSeleccionado, setCodigoSeleccionado] = useState<string | null>(null);
  const [detalleCodigo, setDetalleCodigo] = useState<DetalleCodigoPostal | null>(null);
  const [cargandoCodigos, setCargandoCodigos] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [filtroPostalTexto, setFiltroPostalTexto] = useState('');
  const [resultadosBusquedaPostalGlobal, setResultadosBusquedaPostalGlobal] = useState<ResultadoBusquedaPostal[]>([]);

  // Sincronización con Hash en la URL para compartir enlaces directos
  useEffect(() => {
    const handleHashSync = async () => {
      const hash = window.location.hash;
      if (hash.startsWith('#territorio')) {
        const queryIdx = hash.indexOf('?');
        if (queryIdx !== -1) {
          const params = new URLSearchParams(hash.slice(queryIdx + 1));
          const estParam = params.get('estado');
          const munParam = params.get('municipio');
          const pqParam = params.get('parroquia');
          const tabParam = params.get('tab');
          const cpParam = params.get('codigo_postal') || params.get('cp');

          if (cpParam) {
            const det = await postalService.obtenerDetalle(cpParam);
            if (det) {
              onSeleccionarEstado(det.estado_id);
              setPestañaEstado('postal');
              setCodigoSeleccionado(det.codigo_postal);
              return;
            }
          }

          if (estParam && estParam !== estadoSeleccionadoId) {
            onSeleccionarEstado(estParam);
          }
          if (munParam !== municipioSeleccionadoId) {
            setMunicipioSeleccionadoId(munParam);
          }
          if (pqParam !== parroquiaSeleccionadaId) {
            setParroquiaSeleccionadaId(pqParam);
          }
          if (tabParam === 'postal' || tabParam === 'division' || tabParam === 'geografia' || tabParam === 'economia' || tabParam === 'cultura' || tabParam === 'censo') {
            setPestañaEstado(tabParam);
          }
        }
      }
    };

    handleHashSync();
    window.addEventListener('hashchange', handleHashSync);
    return () => window.removeEventListener('hashchange', handleHashSync);
  }, []);

  // Actualizar hash cuando cambia la selección
  const actualizarHash = (
    estId: string | null,
    munId: string | null,
    pqId: string | null,
    tab?: string | null,
    cp?: string | null
  ) => {
    let nuevoHash = '#territorio';
    const params = new URLSearchParams();
    if (estId) params.set('estado', estId);
    if (munId) params.set('municipio', munId);
    if (pqId) params.set('parroquia', pqId);
    if (tab && tab !== 'division') params.set('tab', tab);
    if (cp) params.set('cp', cp);

    const qs = params.toString();
    if (qs) nuevoHash += `?${qs}`;

    window.history.replaceState(null, '', nuevoHash);
  };

  // Estado activo actual
  const estadoActivo = useMemo(() => {
    if (!estadoSeleccionadoId) return null;
    return ESTADOS_VENEZUELA.find((e) => e.id === estadoSeleccionadoId) || null;
  }, [estadoSeleccionadoId]);

  // Cargar lista de códigos postales al seleccionar un estado
  useEffect(() => {
    if (!estadoActivo) {
      setCodigosEstado([]);
      setCodigoSeleccionado(null);
      setDetalleCodigo(null);
      return;
    }

    let isMounted = true;
    setCargandoCodigos(true);
    postalService.obtenerCodigosPorEstado(estadoActivo.id)
      .then((data) => {
        if (!isMounted) return;
        setCodigosEstado(data.codigos);
        if (data.codigos.length > 0) {
          setCodigoSeleccionado((prev) => {
            if (prev && data.codigos.includes(prev)) return prev;
            return data.codigos[0];
          });
        } else {
          setCodigoSeleccionado(null);
          setDetalleCodigo(null);
        }
      })
      .catch(() => {
        if (isMounted) setCodigosEstado([]);
      })
      .finally(() => {
        if (isMounted) setCargandoCodigos(false);
      });

    return () => {
      isMounted = false;
    };
  }, [estadoActivo?.id]);

  // Cargar detalle del código postal seleccionado
  useEffect(() => {
    if (!codigoSeleccionado) {
      setDetalleCodigo(null);
      return;
    }

    let isMounted = true;
    setCargandoDetalle(true);
    postalService.obtenerDetalle(codigoSeleccionado)
      .then((res) => {
        if (isMounted) setDetalleCodigo(res);
      })
      .catch(() => {
        if (isMounted) setDetalleCodigo(null);
      })
      .finally(() => {
        if (isMounted) setCargandoDetalle(false);
      });

    return () => {
      isMounted = false;
    };
  }, [codigoSeleccionado]);

  // Búsqueda postal rápida global si el usuario escribe 4 dígitos o texto
  useEffect(() => {
    const q = busqueda.trim();
    if (q.length >= 3) {
      const timer = setTimeout(() => {
        postalService.buscar(q, 4).then((res) => {
          setResultadosBusquedaPostalGlobal(res);
        });
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setResultadosBusquedaPostalGlobal([]);
    }
  }, [busqueda]);

  // Códigos postales filtrados por texto en la pestaña de códigos postales
  const codigosEstadoFiltrados = useMemo(() => {
    if (!filtroPostalTexto.trim()) return codigosEstado;
    const f = filtroPostalTexto.trim().toLowerCase();
    return codigosEstado.filter((c) => c.includes(f));
  }, [codigosEstado, filtroPostalTexto]);

  // Metadatos complementarios centralizados (Open Admin Data, UBIGEO INE, Geoportal Provita)
  const metaComplementarios = useMemo(() => {
    if (!estadoActivo) return null;
    return METADATOS_TERRITORIALES_COMPLEMENTARIOS[estadoActivo.id] || null;
  }, [estadoActivo]);

  // Municipio activo
  const municipioActivo = useMemo(() => {
    if (!estadoActivo || !municipioSeleccionadoId) return null;
    return estadoActivo.municipios.find((m) => m.id === municipioSeleccionadoId) || null;
  }, [estadoActivo, municipioSeleccionadoId]);

  // Parroquia activa
  const parroquiaActiva = useMemo(() => {
    if (!municipioActivo || !parroquiaSeleccionadaId) return null;
    return municipioActivo.parroquias.find((p) => p.id === parroquiaSeleccionadaId) || null;
  }, [municipioActivo, parroquiaSeleccionadaId]);

  // Municipio de la capital del estado
  const municipioCapitalEstatal = useMemo(() => {
    if (!estadoActivo) return null;
    // Buscar municipio cuyo nombre o capital coincida con la capital del estado
    const cap = estadoActivo.capital.toLowerCase();
    return (
      estadoActivo.municipios.find(
        (m) =>
          m.capital.toLowerCase().includes(cap) ||
          m.nombre.toLowerCase().includes(cap) ||
          cap.includes(m.capital.toLowerCase())
      ) || estadoActivo.municipios[0]
    );
  }, [estadoActivo]);

  // Filtrado de estados por búsqueda
  const estadosFiltrados = useMemo(() => {
    if (!busqueda.trim()) return ESTADOS_VENEZUELA;
    const q = busqueda.toLowerCase().trim();
    return ESTADOS_VENEZUELA.filter(
      (e) =>
        e.nombre.toLowerCase().includes(q) ||
        e.capital.toLowerCase().includes(q) ||
        e.codigo.toLowerCase().includes(q) ||
        e.municipios.some(
          (m) =>
            m.nombre.toLowerCase().includes(q) ||
            m.capital.toLowerCase().includes(q) ||
            m.parroquias.some((p) => p.nombre.toLowerCase().includes(q))
        )
    );
  }, [busqueda]);

  const handleSeleccionarEstadoLocal = (id: string | null) => {
    onSeleccionarEstado(id);
    setMunicipioSeleccionadoId(null);
    setParroquiaSeleccionadaId(null);
    setPestañaEstado('division');
    setFiltroPostalTexto('');
    actualizarHash(id, null, null);
  };

  const handleSeleccionarCodigoPostal = (codigo: string) => {
    setCodigoSeleccionado(codigo);
    actualizarHash(estadoActivo?.id || null, null, null, 'postal', codigo);
  };

  const handleSeleccionarMunicipioLocal = (munId: string | null) => {
    setMunicipioSeleccionadoId(munId);
    setParroquiaSeleccionadaId(null);
    actualizarHash(estadoSeleccionadoId || null, munId, null);
  };

  const handleSeleccionarParroquiaLocal = (pqId: string | null) => {
    setParroquiaSeleccionadaId(pqId);
    actualizarHash(estadoSeleccionadoId || null, municipioSeleccionadoId, pqId);
  };

  const handleCompartir = async () => {
    let titulo = 'A mano · Territorio Nacional';
    let texto = 'Explora las 25 entidades federales y 335 municipios de Venezuela con datos oficiales del Censo INE 2011.';

    if (parroquiaActiva && municipioActivo && estadoActivo) {
      titulo = `Parroquia ${parroquiaActiva.nombre} · ${municipioActivo.nombre}, ${estadoActivo.nombre}`;
      texto = `Conoce la Parroquia ${parroquiaActiva.nombre} del Municipio ${municipioActivo.nombre}, Estado ${estadoActivo.nombre}.`;
    } else if (municipioActivo && estadoActivo) {
      titulo = `Municipio ${municipioActivo.nombre} (Capital: ${municipioActivo.capital}) · Estado ${estadoActivo.nombre}`;
      texto = `Municipio ${municipioActivo.nombre}, Estado ${estadoActivo.nombre}. Población Censo 2011: ${municipioActivo.poblacion.toLocaleString('es-VE')} habitantes.`;
    } else if (estadoActivo) {
      titulo = `Estado ${estadoActivo.nombre} (Capital: ${estadoActivo.capital}) · A mano`;
      texto = `Estado ${estadoActivo.nombre}. Población Censo 2011: ${estadoActivo.poblacion_censo_2011.toLocaleString('es-VE')} habitantes. Superficie: ${estadoActivo.superficie_km2.toLocaleString('es-VE')} km². ${estadoActivo.total_municipios} municipios.`;
    }

    const res = await compartirContenido({
      title: titulo,
      text: texto,
      url: window.location.href,
    });
    if (res.compartido) {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    }
  };

  const censusCheck = getCensusSumCheck();

  return (
    <div className="space-y-6">
      {/* 1. ENCABEZADO CON MIGAS DE PAN JERÁRQUICAS (VENEZUELA → ESTADO → MUNICIPIO → PARROQUIA) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div className="space-y-1">
          {/* Migas de pan navegables */}
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium">
            <button
              onClick={() => handleSeleccionarEstadoLocal(null)}
              className="hover:text-[#00277A] flex items-center gap-1 transition"
            >
              <Globe className="w-3.5 h-3.5 text-[#0050B8]" />
              <span>Venezuela (25 Entidades)</span>
            </button>

            {estadoActivo && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <button
                  onClick={() => {
                    handleSeleccionarMunicipioLocal(null);
                    handleSeleccionarParroquiaLocal(null);
                  }}
                  className={`transition hover:text-[#00277A] ${
                    !municipioActivo ? 'text-[#00277A] font-bold' : ''
                  }`}
                >
                  {estadoActivo.nombre}
                </button>
              </>
            )}

            {municipioActivo && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <button
                  onClick={() => handleSeleccionarParroquiaLocal(null)}
                  className={`transition hover:text-[#00277A] ${
                    !parroquiaActiva ? 'text-[#00277A] font-bold' : ''
                  }`}
                >
                  Mnp. {municipioActivo.nombre}
                </button>
              </>
            )}

            {parroquiaActiva && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[#00277A] font-bold">
                  Pq. {parroquiaActiva.nombre}
                </span>
              </>
            )}
          </nav>

          <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] leading-tight">
            {parroquiaActiva
              ? `Parroquia ${parroquiaActiva.nombre}`
              : municipioActivo
              ? `Municipio ${municipioActivo.nombre}`
              : estadoActivo
              ? `Estado ${estadoActivo.nombre}`
              : 'Explorador Político-Territorial de Venezuela'}
          </h1>
        </div>

        {/* Buscador de Territorio y Código Postal */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar estado, municipio o código postal..."
            className="w-full min-h-[44px] pl-10 pr-9 py-2 bg-white rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0050B8] focus:ring-2 focus:ring-[#0050B8]/20 transition"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              aria-label="Limpiar búsqueda territorial"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {resultadosBusquedaPostalGlobal.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 p-2 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase px-2 block">
                Zonas y Códigos Postales Encontrados
              </span>
              {resultadosBusquedaPostalGlobal.map((r, idx) => (
                <button
                  key={`${r.codigo_postal}-${idx}`}
                  onClick={() => {
                    onSeleccionarEstado(r.estado_id);
                    setPestañaEstado('postal');
                    setCodigoSeleccionado(r.codigo_postal);
                    setBusqueda('');
                    setResultadosBusquedaPostalGlobal([]);
                  }}
                  className="w-full min-h-[42px] text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-50 text-xs flex items-center justify-between group transition"
                >
                  <div className="min-w-0 pr-2">
                    <span className="font-bold text-[#00277A] group-hover:text-[#0050B8]">
                      CP {r.codigo_postal}
                    </span>
                    <span className="text-slate-600 text-[11px] block truncate">
                      {r.zona_coincidente || r.parroquia_coincidente || r.municipio_coincidente || r.ciudad} · {r.estado_nombre}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 capitalize shrink-0">
                    {r.tipo_zona}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selector rápido móvil: alternar entre mapa y listado sin desplazamiento largo */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setVistaMovil('mapa')}
          className={`min-h-[44px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
            vistaMovil === 'mapa'
              ? 'bg-white text-[#00277A] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MapIcon className="w-4 h-4" />
          <span>Mapa interactivo</span>
        </button>
        <button
          type="button"
          onClick={() => setVistaMovil('lista')}
          className={`min-h-[44px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
            vistaMovil === 'lista'
              ? 'bg-white text-[#00277A] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <List className="w-4 h-4" />
          <span>Estados ({estadosFiltrados.length})</span>
        </button>
      </div>

      {/* 2. GRID PRINCIPAL: MAPA (IZQUIERDA) + PANEL DETALLADO JERÁRQUICO (DERECHA) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: MAPA CARTOGRÁFICO REAL + SELECTOR RÁPIDO */}
        <div className="lg:col-span-6 space-y-4">
          <div className={vistaMovil === 'mapa' ? 'block' : 'hidden lg:block'}>
            <VenezuelaMap
              estadoSeleccionadoId={estadoSeleccionadoId}
              municipioSeleccionado={
                municipioActivo && estadoActivo
                  ? {
                      id: municipioActivo.id,
                      nombre: municipioActivo.nombre,
                      capital: municipioActivo.capital,
                      estadoId: estadoActivo.id,
                    }
                  : null
              }
              onSeleccionarEstado={(id) => handleSeleccionarEstadoLocal(id)}
            />
          </div>

          {/* Selector de Entidades en Cuadrícula Compacta */}
          <div className={`${vistaMovil === 'lista' ? 'block' : 'hidden lg:block'} bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Entidades Federales ({estadosFiltrados.length} de 25)
              </span>
              {estadoSeleccionadoId && (
                <button
                  onClick={() => handleSeleccionarEstadoLocal(null)}
                  className="text-xs text-[#0050B8] hover:underline font-medium"
                >
                  Restablecer
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-64 lg:max-h-56 overflow-y-auto pr-1">
              {estadosFiltrados.map((est) => {
                const isSelected = est.id === estadoSeleccionadoId;
                return (
                  <button
                    key={est.id}
                    onClick={() => handleSeleccionarEstadoLocal(est.id)}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-left text-xs transition truncate ${
                      isSelected
                        ? 'bg-[#00277A] text-white font-bold shadow-xs'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-[#00277A]'
                    }`}
                    title={`${est.nombre} (Capital: ${est.capital})`}
                  >
                    <span className="truncate block">{est.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: FICHA ESTADÍSTICA COMPLETA DE 3 NIVELES */}
        <div className="lg:col-span-6 space-y-4">
          {/* NIVEL 3: DETALLE DE PARROQUIA (SI ESTÁ SELECCIONADA) */}
          {parroquiaActiva && municipioActivo && estadoActivo ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <button
                  onClick={() => handleSeleccionarParroquiaLocal(null)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#0050B8] hover:underline font-bold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver al Municipio {municipioActivo.nombre}</span>
                </button>
                <button
                  onClick={handleCompartir}
                  className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                  title="Compartir parroquia"
                >
                  {copiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                </button>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0050B8] bg-blue-50 px-2 py-0.5 rounded">
                  Ficha Parroquial Oficial
                </span>
                <h3 className="font-marmelad text-2xl font-bold text-[#00277A] mt-1">
                  Parroquia {parroquiaActiva.nombre}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Municipio {municipioActivo.nombre} · Estado {estadoActivo.nombre}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                  <span className="text-[11px] text-slate-500">Cabecera Parroquial:</span>
                  <div className="font-bold text-slate-900">
                    {parroquiaActiva.capital || municipioActivo.capital}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                  <span className="text-[11px] text-slate-500">Población (Censo 2011):</span>
                  <div className="font-bold text-[#00277A]">
                    {parroquiaActiva.poblacion
                      ? `${parroquiaActiva.poblacion.toLocaleString('es-VE')} habs.`
                      : 'Dato censal parroquial no disponible'}
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    {parroquiaActiva.poblacion ? 'INE Censo 2011' : 'No desglosado por el INE en 2011'}
                  </span>
                </div>
              </div>

              {/* Localidades registradas */}
              {parroquiaActiva.ciudades.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700">
                    Localidades y Asentamientos en esta Parroquia:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {parroquiaActiva.ciudades.map((c) => (
                      <span
                        key={c.id}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-100 text-[#00277A] text-xs font-medium"
                      >
                        {c.nombre}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : /* NIVEL 2: DETALLE DE MUNICIPIO (SI ESTÁ SELECCIONADO) */
          municipioActivo && estadoActivo ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <button
                  onClick={() => handleSeleccionarMunicipioLocal(null)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#0050B8] hover:underline font-bold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver a la Ficha del Estado {estadoActivo.nombre}</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      toggleFavorito({
                        id: `mun:${estadoActivo.id}:${municipioActivo.id}`,
                        tipo: 'municipio',
                        titulo: `Municipio ${municipioActivo.nombre}`,
                        subtitulo: `${estadoActivo.nombre} · Capital: ${municipioActivo.capital}`,
                        rutaHash: `#territorio?estado=${encodeURIComponent(estadoActivo.id)}&municipio=${encodeURIComponent(municipioActivo.id)}`,
                      })
                    }
                    className={`min-h-[36px] min-w-[36px] rounded-lg transition flex items-center justify-center ${
                      estaGuardado(`mun:${estadoActivo.id}:${municipioActivo.id}`)
                        ? 'bg-amber-50 text-amber-600 border border-amber-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                    title="Guardar municipio en favoritos"
                    aria-label="Guardar municipio en favoritos"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        estaGuardado(`mun:${estadoActivo.id}:${municipioActivo.id}`) ? 'fill-amber-500' : ''
                      }`}
                    />
                  </button>
                  <button
                    onClick={handleCompartir}
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition flex items-center justify-center"
                    title="Compartir municipio"
                    aria-label="Compartir municipio"
                  >
                    {copiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0050B8] bg-blue-50 px-2 py-0.5 rounded">
                  Municipio Autónomo · Código Territorial: {municipioActivo.codigo_territorial}
                </span>
                <h3 className="font-marmelad text-2xl font-bold text-[#00277A] mt-1">
                  Municipio {municipioActivo.nombre}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Estado {estadoActivo.nombre} · Capital Municipal: <strong>{municipioActivo.capital}</strong>
                </p>
              </div>

              {/* Indicadores del Municipio */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] text-slate-500">Población (Censo 2011):</span>
                  <div className="font-marmelad text-lg font-bold text-[#00277A]">
                    {municipioActivo.poblacion.toLocaleString('es-VE')} habs.
                  </div>
                  <span className="text-[10px] text-slate-400">Fuente: INE Censo 2011</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] text-slate-500">Parroquias Oficiales:</span>
                  <div className="font-marmelad text-lg font-bold text-slate-900">
                    {municipioActivo.parroquias.length}
                  </div>
                  <span className="text-[10px] text-slate-400">División Parroquial</span>
                </div>
              </div>

              {/* Lista de Parroquias del Municipio */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#0050B8]" />
                    <span>Parroquias de {municipioActivo.nombre} ({municipioActivo.parroquias.length})</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    Haz clic para abrir ficha parroquial
                  </span>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {municipioActivo.parroquias.map((pq) => (
                    <button
                      key={pq.id}
                      onClick={() => handleSeleccionarParroquiaLocal(pq.id)}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-[#0050B8] hover:bg-blue-50/50 transition text-xs flex items-center justify-between group"
                    >
                      <div>
                        <div className="font-bold text-slate-900 group-hover:text-[#00277A]">
                          Pq. {pq.nombre}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Cabecera: {pq.capital || municipioActivo.capital} ·{' '}
                          {pq.poblacion
                            ? `${pq.poblacion.toLocaleString('es-VE')} habs.`
                            : 'Dato censal parroquial no disponible'}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#00277A] group-hover:translate-x-0.5 transition" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : /* NIVEL 1: FICHA COMPLETA DEL ESTADO (CON PESTAÑAS Y TODOS SUS MUNICIPIOS) */
          estadoActivo ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5 animate-in fade-in duration-200">
              {/* Encabezado del Estado */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mb-1">
                    <span className="font-semibold text-[#00277A]">Código {estadoActivo.codigo}</span>
                    {metaComplementarios && (
                      <>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span title="Código oficial INE UBIGEO">UBIGEO {metaComplementarios.codigo_ine_ubigeo}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span title="Estándar ISO 3166-2:VE (Open Admin Data)">ISO {metaComplementarios.codigo_iso}</span>
                      </>
                    )}
                  </p>
                  <h2 className="font-marmelad text-2xl font-bold text-[#00277A]">
                    {estadoActivo.nombre}
                  </h2>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2 mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#C80010]" />
                      <span>Capital: <strong>{estadoActivo.capital}</strong></span>
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>Gentilicio: {estadoActivo.gentilicio}</span>
                  </div>

                  {/* Acceso directo a la capital del estado */}
                  {municipioCapitalEstatal && (
                    <button
                      onClick={() => handleSeleccionarMunicipioLocal(municipioCapitalEstatal.id)}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#0050B8] hover:underline font-semibold bg-blue-50/70 px-2.5 py-1.5 rounded-lg border border-blue-100"
                    >
                      <Building className="w-3.5 h-3.5" />
                      <span>Capital ubicada en el Municipio {municipioCapitalEstatal.nombre}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Acciones de Ficha */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      toggleFavorito({
                        id: `est:${estadoActivo.id}`,
                        tipo: 'estado',
                        titulo: estadoActivo.nombre,
                        subtitulo: `Capital: ${estadoActivo.capital} · ${estadoActivo.total_municipios} municipios`,
                        rutaHash: `#territorio?estado=${encodeURIComponent(estadoActivo.id)}`,
                      })
                    }
                    className={`min-h-[40px] min-w-[40px] rounded-xl transition flex items-center justify-center ${
                      estaGuardado(`est:${estadoActivo.id}`)
                        ? 'bg-amber-50 text-amber-600 border border-amber-200'
                        : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-700'
                    }`}
                    title="Guardar estado en favoritos"
                    aria-label="Guardar estado en favoritos"
                  >
                    <Star
                      className={`w-4 h-4 ${estaGuardado(`est:${estadoActivo.id}`) ? 'fill-amber-500' : ''}`}
                    />
                  </button>
                  <button
                    onClick={() => generarPdfEstado(estadoActivo)}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 text-slate-700 hover:bg-[#00277A] hover:text-white transition flex items-center justify-center"
                    title="Descargar Ficha Territorial en PDF"
                    aria-label="Descargar ficha territorial en PDF"
                  >
                    <FileDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleCompartir}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 text-slate-700 hover:bg-[#0050B8] hover:text-white transition flex items-center justify-center"
                    title="Compartir información del estado"
                    aria-label="Compartir información del estado"
                  >
                    {copiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Accesos contextuales integrados: Servicios y Transporte en este estado */}
              {(onAbrirDirectorio || onAbrirTransporte) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onAbrirDirectorio && (
                    <button
                      type="button"
                      onClick={() => onAbrirDirectorio(estadoActivo.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/70 hover:border-[#0050B8]/50 text-xs font-semibold text-slate-800 hover:text-[#00277A] transition flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Building2 className="w-4 h-4 text-[#0050B8] shrink-0" />
                        <span className="truncate">Servicios en {estadoActivo.nombre}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  )}
                  {onAbrirTransporte && (
                    <button
                      type="button"
                      onClick={() => onAbrirTransporte(estadoActivo.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/70 hover:border-[#0050B8]/50 text-xs font-semibold text-slate-800 hover:text-[#00277A] transition flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Route className="w-4 h-4 text-[#0050B8] shrink-0" />
                        <span className="truncate">Transporte en {estadoActivo.nombre}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  )}
                </div>
              )}

              {/* Indicadores Principales */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-500 font-medium">Población (Censo 2011)</p>
                  <p className="font-marmelad text-lg font-bold text-[#00277A] tabular-nums">
                    {estadoActivo.poblacion_censo_2011.toLocaleString('es-VE')} habs.
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Fuente: INE Censo 2011</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-500 font-medium">Superficie Territorial</p>
                  <p className="font-marmelad text-lg font-bold text-slate-900 tabular-nums">
                    {estadoActivo.superficie_km2.toLocaleString('es-VE')} km²
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                    Densidad: {(estadoActivo.poblacion_censo_2011 / estadoActivo.superficie_km2).toFixed(1)} hab/km²
                  </p>
                </div>
              </div>

              {/* Pestañas de la Ficha Temática del Estado */}
              <div className="flex items-center gap-1 border-b border-slate-200 pb-2 overflow-x-auto">
                <button
                  onClick={() => setPestañaEstado('division')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    pestañaEstado === 'division'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>Municipios ({estadoActivo.total_municipios})</span>
                </button>

                <button
                  onClick={() => setPestañaEstado('geografia')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    pestañaEstado === 'geografia'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <TreePine className="w-3.5 h-3.5" />
                  <span>Geografía y Límites</span>
                </button>

                <button
                  onClick={() => setPestañaEstado('economia')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    pestañaEstado === 'economia'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Economía</span>
                </button>

                <button
                  onClick={() => setPestañaEstado('cultura')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    pestañaEstado === 'cultura'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Cultura e Historia</span>
                </button>

                <button
                  onClick={() => setPestañaEstado('censo')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    pestañaEstado === 'censo'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Marco Censal</span>
                </button>

                <button
                  onClick={() => setPestañaEstado('postal')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    pestañaEstado === 'postal'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Zonas Postales ({codigosEstado.length})</span>
                </button>
              </div>

              {/* CONTENIDO SEGÚN LA PESTAÑA */}
              {pestañaEstado === 'division' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Lista completa de los <strong>{estadoActivo.municipios.length} municipios</strong> del estado:
                    </span>
                    <span>Total parroquias: {estadoActivo.total_parroquias}</span>
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {estadoActivo.municipios.map((mun) => (
                      <div
                        key={mun.id}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#00277A] bg-white transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => handleSeleccionarMunicipioLocal(mun.id)}
                            className="text-left font-bold text-xs sm:text-sm text-slate-900 hover:text-[#00277A] transition"
                          >
                            Municipio {mun.nombre}
                          </button>
                          <span className="font-mono text-xs font-bold text-[#00277A]">
                            {mun.poblacion.toLocaleString('es-VE')} habs.
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>
                            Capital: <strong>{mun.capital}</strong>
                          </span>
                          <button
                            onClick={() => handleSeleccionarMunicipioLocal(mun.id)}
                            className="text-[#0050B8] hover:underline font-semibold flex items-center gap-0.5"
                          >
                            <span>Ver {mun.parroquias.length} parroquias</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pestañaEstado === 'geografia' && (
                <div className="space-y-3 text-xs leading-relaxed animate-in fade-in">
                  {estadoActivo.limites && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800">Límites Territoriales:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
                        <div><strong>Norte:</strong> {estadoActivo.limites.norte}</div>
                        <div><strong>Sur:</strong> {estadoActivo.limites.sur}</div>
                        <div><strong>Este:</strong> {estadoActivo.limites.este}</div>
                        <div><strong>Oeste:</strong> {estadoActivo.limites.oeste}</div>
                      </div>
                    </div>
                  )}

                  {estadoActivo.geografia && (
                    <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200 space-y-2">
                      <div>
                        <strong className="text-slate-800 block">Relieve y Paisaje:</strong>
                        <p className="text-slate-600 text-[11px]">{estadoActivo.geografia.relieve}</p>
                      </div>
                      <div>
                        <strong className="text-slate-800 block">Hidrografía y Cuencas:</strong>
                        <p className="text-slate-600 text-[11px]">{estadoActivo.geografia.hidrografia}</p>
                      </div>
                      <div>
                        <strong className="text-slate-800 block">Ríos Principales:</strong>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {estadoActivo.geografia.rios_principales?.map((r, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-white text-[11px] border border-blue-200 text-[#00277A]">
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <strong className="text-slate-800 block">Clima:</strong>
                        <p className="text-slate-600 text-[11px]">{estadoActivo.geografia.clima}</p>
                      </div>
                      {estadoActivo.geografia.parques_nacionales && estadoActivo.geografia.parques_nacionales.length > 0 && (
                        <div>
                          <strong className="text-slate-800 block">Parques Nacionales y Monumentos:</strong>
                          <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1">
                            {estadoActivo.geografia.parques_nacionales.map((pn, i) => (
                              <li key={i}>{pn}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Enriquecimiento Ambiental Geoportal Provita / Red ABRAE */}
                  {metaComplementarios && (
                    <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-emerald-950 flex items-center gap-1.5 text-xs">
                          <TreePine className="w-4 h-4 text-emerald-700" />
                          <span>Ecorregiones y Biomas (Geoportal Provita)</span>
                        </strong>
                        <span className="text-[10px] text-emerald-800 font-semibold px-2 py-0.5 rounded-full bg-emerald-100">
                          Red ABRAE
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                          <span className="text-slate-500 font-medium block">Ecorregión Provita:</span>
                          <span className="font-semibold text-slate-800">{metaComplementarios.ecorregion_provita}</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                          <span className="text-slate-500 font-medium block">Bioma Predominante:</span>
                          <span className="font-semibold text-slate-800">{metaComplementarios.bioma_provita}</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-500 pt-0.5">
                        Fuente de enriquecimiento ecológico: {metaComplementarios.fuente_ambiental}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {pestañaEstado === 'economia' && (
                <div className="space-y-3 text-xs leading-relaxed animate-in fade-in">
                  {estadoActivo.economia_info && (
                    <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-2.5">
                      <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                        <Briefcase className="w-4 h-4 text-emerald-800" />
                        <span>Sectores Económicos Principales</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {estadoActivo.economia_info.sectores_principales?.map((sec, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-900 text-[11px] font-medium">
                            {sec}
                          </span>
                        ))}
                      </div>
                      <div className="pt-2 text-slate-700 text-xs">
                        <strong className="block text-slate-900 mb-0.5">Dinámica Productiva:</strong>
                        <p>{estadoActivo.economia_info.actividades_productivas}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {pestañaEstado === 'cultura' && (
                <div className="space-y-3 text-xs leading-relaxed animate-in fade-in">
                  {estadoActivo.cultura && (
                    <div className="space-y-3">
                      <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-1">
                        <strong className="text-amber-950 font-bold block">Reseña Histórica:</strong>
                        <p className="text-slate-700 text-xs">{estadoActivo.cultura.historia_resumen}</p>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                        <strong className="text-slate-900 font-bold block">Gastronomía Típica:</strong>
                        <div className="flex flex-wrap gap-1.5">
                          {estadoActivo.cultura.gastronomia?.map((g, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-white text-[11px] border border-slate-200 text-slate-800">
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                        <strong className="text-slate-900 font-bold block">Festividades y Tradiciones:</strong>
                        <div className="flex flex-wrap gap-1.5">
                          {estadoActivo.cultura.festividades?.map((f, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-white text-[11px] border border-slate-200 text-slate-800">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                        <strong className="text-slate-900 font-bold block">Patrimonio y Monumentos:</strong>
                        <div className="flex flex-wrap gap-1.5">
                          {estadoActivo.cultura.patrimonio?.map((p, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-white text-[11px] border border-slate-200 text-slate-800">
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {pestañaEstado === 'censo' && (
                <div className="space-y-3 text-xs leading-relaxed animate-in fade-in">
                  <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-200 space-y-2">
                    <div className="font-bold text-[#00277A] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Ficha Censal y Fuentes Cartográficas Oficiales</span>
                    </div>
                    <p className="text-slate-700">
                      Datos procedentes del <strong>XIV Censo Nacional de Población y Vivienda 2011</strong> ejecutado por el Instituto Nacional de Estadística (INE).
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 font-mono">
                      <div className="p-2 bg-white rounded border border-blue-100">
                        Población Censada: <strong>{estadoActivo.poblacion_censo_2011.toLocaleString('es-VE')}</strong>
                      </div>
                      <div className="p-2 bg-white rounded border border-blue-100">
                        Año de Referencia: <strong>2011 (INE)</strong>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
                    <strong className="text-slate-800 block">Soberanía e Integridad Cartográfica:</strong>
                    <p>
                      Cartografía elaborada en estricto apego a las líneas base del Instituto Geográfico de Venezuela Simón Bolívar (IGVSB) y el marco del <strong>Acuerdo de Ginebra de 1966</strong> respecto a los 159.542 km² de la Guayana Esequiba.
                    </p>
                  </div>
                </div>
              )}

              {pestañaEstado === 'postal' && (
                <div className="space-y-4 text-xs leading-relaxed animate-in fade-in">
                  {/* Encabezado del Módulo Postal */}
                  <div className="p-4 bg-gradient-to-br from-blue-50/80 to-slate-50 rounded-xl border border-blue-200/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-[#00277A] text-white rounded-lg">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-marmelad text-base font-bold text-[#00277A]">
                            Zonas y Códigos Postales · {estadoActivo.nombre}
                          </h4>
                          <span className="text-[11px] text-slate-500">
                            Fuente Oficial: IPOSTEL / Compilación MadGeoTools (GPLv3)
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold bg-white text-[#00277A] px-2.5 py-1 rounded-lg border border-blue-100 shadow-2xs">
                        {codigosEstado.length} códigos únicos
                      </span>
                    </div>

                    <p className="text-slate-600 text-[11px] pt-1">
                      En Venezuela, los códigos postales son asignados por el Instituto Postal Telegráfico de Venezuela (IPOSTEL) con un formato estándar de <strong>4 dígitos numéricos en texto</strong> (preservando ceros iniciales). Un mismo código postal suele cubrir múltiples sectores, urbanizaciones y avenidas.
                    </p>
                  </div>

                  {cargandoCodigos ? (
                    <div className="p-8 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                      <div className="w-6 h-6 border-2 border-[#00277A] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <span>Consultando base de códigos postales...</span>
                    </div>
                  ) : codigosEstado.length === 0 ? (
                    <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-2">
                      <Info className="w-6 h-6 text-slate-400 mx-auto" />
                      <p className="font-bold text-slate-700">
                        Sin Códigos Postales Estándar Asignados
                      </p>
                      <p className="text-slate-500 text-[11px] max-w-md mx-auto">
                        La entidad <strong>{estadoActivo.nombre}</strong> cuenta con un estatus territorial especial (como Dependencias Federales o Guayana Esequiba) que no posee códigos postales estándar de 4 dígitos en la guía nacional de IPOSTEL.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Buscador y filtro interno de códigos */}
                      <div className="flex flex-col sm:flex-row items-center gap-2">
                        <div className="relative w-full">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={filtroPostalTexto}
                            onChange={(e) => setFiltroPostalTexto(e.target.value)}
                            placeholder={`Filtrar códigos de ${estadoActivo.nombre}...`}
                            className="w-full pl-8 pr-3 py-1.5 bg-white rounded-lg border border-slate-200 text-xs focus:border-[#0050B8] focus:ring-1 focus:ring-[#0050B8]"
                          />
                        </div>
                        {filtroPostalTexto && (
                          <button
                            onClick={() => setFiltroPostalTexto('')}
                            className="text-xs text-slate-500 hover:text-slate-800 whitespace-nowrap px-2"
                          >
                            Limpiar
                          </button>
                        )}
                      </div>

                      {/* Lista de Códigos Postales como Chips Táctiles (>= 44x44px) */}
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-600 block">
                          Selecciona un Código Postal ({codigosEstadoFiltrados.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1 bg-slate-50/60 rounded-xl border border-slate-200">
                          {codigosEstadoFiltrados.map((codigo) => {
                            const isSelected = codigo === codigoSeleccionado;
                            return (
                              <button
                                key={codigo}
                                onClick={() => handleSeleccionarCodigoPostal(codigo)}
                                className={`min-h-[44px] min-w-[64px] px-3 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-1 ${
                                  isSelected
                                    ? 'bg-[#00277A] text-white shadow-xs ring-2 ring-[#0050B8]'
                                    : 'bg-white text-slate-700 border border-slate-200 hover:border-[#0050B8] hover:text-[#00277A]'
                                }`}
                              >
                                <Hash className="w-3 h-3 opacity-60" />
                                <span>{codigo}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Ficha Detallada del Código Postal Seleccionado */}
                      {cargandoDetalle ? (
                        <div className="p-6 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                          <div className="w-5 h-5 border-2 border-[#00277A] border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
                          <span className="text-xs">Cargando desglose de zonas...</span>
                        </div>
                      ) : detalleCodigo ? (
                        <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-2xs space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-2xl font-bold text-[#00277A] tracking-wider">
                                CP {detalleCodigo.codigo_postal}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  detalleCodigo.tipo_zona === 'urbana'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {detalleCodigo.tipo_zona === 'urbana' ? 'Zona Urbana' : 'Zona Rural'}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {detalleCodigo.estado_validacion}
                            </span>
                          </div>

                          {/* Estadísticas de Cobertura */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">
                                Municipios Cubiertos
                              </span>
                              <div className="font-bold text-slate-800 truncate" title={detalleCodigo.municipios.join(', ')}>
                                {detalleCodigo.municipios.join(', ') || 'N/D'}
                              </div>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">
                                Parroquias
                              </span>
                              <div className="font-bold text-slate-800 truncate" title={detalleCodigo.parroquias.join(', ')}>
                                {detalleCodigo.parroquias.join(', ') || 'N/D'}
                              </div>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 col-span-2 sm:col-span-1">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">
                                Total Sectores/Zonas
                              </span>
                              <div className="font-bold text-[#00277A]">
                                {detalleCodigo.total_zonas} registradas
                              </div>
                            </div>
                          </div>

                          {/* Muestra de Sectores Específicos */}
                          {detalleCodigo.zonas_muestra && detalleCodigo.zonas_muestra.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[11px] font-bold text-slate-700 block">
                                Sectores, Avenidas y Barrios Comprendidos ({detalleCodigo.zonas_muestra.length} de {detalleCodigo.total_zonas}):
                              </span>
                              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1 bg-slate-50/50 rounded-lg border border-slate-100">
                                {detalleCodigo.zonas_muestra.map((z, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-1 rounded bg-white text-[11px] border border-slate-200 text-slate-800 truncate max-w-full"
                                    title={`${z.nombre} · Mnp. ${z.municipio}, Pq. ${z.parroquia}`}
                                  >
                                    <strong className="text-[#00277A]">{z.nombre}</strong>
                                    {z.parroquia ? ` (${z.parroquia})` : ''}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Atribución y Licenciamiento Obligatorio */}
                          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between text-[10px] text-slate-500 gap-1">
                            <span>
                              {detalleCodigo.fuente} · {detalleCodigo.fecha_referencia}
                            </span>
                            <span className="italic">
                              Compilado bajo licencia libre GPLv3 (MadGeoTools)
                            </span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Vista Vacía: Guía de Selección */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-50 text-[#00277A] flex items-center justify-center">
                <Compass className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="font-marmelad text-xl font-bold text-slate-900">
                  Selecciona una Entidad en el Mapa o en la Lista
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Haz clic en cualquiera de los 23 estados, Distrito Capital o Dependencias Federales para examinar sus municipios, parroquias, población INE 2011 y descargar su ficha técnica oficial.
                </p>
              </div>

              <div className="pt-2 text-xs text-slate-400">
                Total de entidades federales: <strong>25</strong> · Municipios: <strong>335</strong> · Censo 2011:{' '}
                <strong>{censusCheck.totalOficial.toLocaleString('es-VE')} habitantes</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
