/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo Integrado: Hoteles de Venezuela — Turismo, Alojamiento y Destinos.
 * Adaptado del repositorio hotelesdevenezuela77-pixel/hoteles-de-venezuela
 * e interconectado con las 25 entidades canónicas de Venezuela Explora.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CatalogoHotelesRespuesta,
  HotelDestino,
  HotelEstablecimiento,
  ParqueNacionalHDV,
  SitioTuristicoHDV,
  SolicitudReservaWhatsApp,
} from '../../types/hoteles';
import {
  construirMensajeWhatsAppReserva,
  construirUrlWhatsAppReserva,
  eliminarSolicitudGuardada,
  guardarComparadorIds,
  leerComparadorIds,
  leerSolicitudesGuardadas,
  obtenerCatalogoHoteles,
} from '../../services/hotelesService';
import { HotelDetalleView } from './HotelDetalleView';
import {
  ArrowRight,
  Award,
  BedDouble,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Compass,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Mountain,
  Palmtree,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Utensils,
  Wifi,
  X,
  Zap,
} from 'lucide-react';

interface HotelesHubViewProps {
  onAbrirTerritorio: (estadoId: string) => void;
}

type SeccionHoteles = 'alojamientos' | 'destinos' | 'parques' | 'comparar' | 'solicitudes';

const INFRA_FILTROS: Array<{ id: string; etiqueta: string }> = [
  { id: 'planta_electrica', etiqueta: 'Planta eléctrica' },
  { id: 'wifi', etiqueta: 'Wi-Fi / Starlink' },
  { id: 'piscina', etiqueta: 'Piscina' },
  { id: 'playa', etiqueta: 'Playa / Mar' },
  { id: 'gastronomia', etiqueta: 'Restaurante / Todo incluido' },
  { id: 'pet_friendly', etiqueta: 'Pet friendly' },
];

const ImagenTarjeta: React.FC<{
  src: string | null;
  alt: string;
  subtitulo?: string;
  className?: string;
}> = ({ src, alt, subtitulo, className = '' }) => {
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    setFallo(false);
  }, [src]);

  if (!src || fallo) {
    return (
      <div
        className={`bg-gradient-to-br from-[#00277A] via-[#0B3F96] to-[#1659C1] flex flex-col items-center justify-center text-white p-4 text-center ${className}`}
      >
        <Palmtree className="w-7 h-7 text-[#F8D800] mb-1.5" />
        <span className="text-xs font-semibold line-clamp-2">{alt}</span>
        {subtitulo && <span className="text-[10px] text-white/75 mt-0.5">{subtitulo}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFallo(true)}
      className={className}
    />
  );
};

export const HotelesHubView: React.FC<HotelesHubViewProps> = ({ onAbrirTerritorio }) => {
  const [catalogo, setCatalogo] = useState<CatalogoHotelesRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [seccion, setSeccion] = useState<SeccionHoteles>('alojamientos');
  const [slugSeleccionado, setSlugSeleccionado] = useState<string | null>(null);
  const [destinoGuiaAbierto, setDestinoGuiaAbierto] = useState<HotelDestino | null>(null);
  const [parqueAbierto, setParqueAbierto] = useState<ParqueNacionalHDV | null>(null);
  const [sitioAbierto, setSitioAbierto] = useState<SitioTuristicoHDV | null>(null);

  // Filtros de alojamientos
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<string>('todas');
  const [destinoId, setDestinoId] = useState<string>('todos');
  const [estadoFiltro, setEstadoFiltro] = useState<string>('todos');
  const [soloSelloHDV, setSoloSelloHDV] = useState(false);
  const [soloExcelencia, setSoloExcelencia] = useState(false);
  const [infraActivas, setInfraActivas] = useState<string[]>([]);

  // Comparador (hasta 3 establecimientos) y solicitudes guardadas
  const [comparadorIds, setComparadorIds] = useState<number[]>(() => leerComparadorIds());
  const [solicitudes, setSolicitudes] = useState<SolicitudReservaWhatsApp[]>(() => leerSolicitudesGuardadas());
  const [copiadoCodigo, setCopiadoCodigo] = useState<string | null>(null);

  // Leer parámetros iniciales y cambios en hash (#hoteles?slug=...&tab=...&destino=...&estado=...&q=...)
  useEffect(() => {
    const aplicarHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#hoteles')) return;
      const query = hash.includes('?') ? hash.split('?')[1] : '';
      const params = new URLSearchParams(query);

      const slug = params.get('slug');
      if (slug) {
        setSlugSeleccionado(slug);
        return;
      } else {
        setSlugSeleccionado(null);
      }

      const tab = params.get('tab');
      if (tab === 'destinos' || tab === 'parques' || tab === 'comparar' || tab === 'solicitudes' || tab === 'alojamientos') {
        setSeccion(tab);
      }

      const qParam = params.get('q');
      if (qParam !== null) {
        setBusqueda(qParam);
        setSeccion('alojamientos');
      }

      const estParam = params.get('estado');
      if (estParam) {
        setEstadoFiltro(estParam);
        setSeccion('alojamientos');
      }

      const destParam = params.get('destino');
      if (destParam) {
        setDestinoId(destParam);
        setSeccion('alojamientos');
      }
    };

    aplicarHash();
    window.addEventListener('hashchange', aplicarHash);
    return () => window.removeEventListener('hashchange', aplicarHash);
  }, []);

  const cargarDatos = async (forzar = false) => {
    setCargando(true);
    setError(null);
    try {
      const data = await obtenerCatalogoHoteles(forzar);
      setCatalogo(data);
    } catch (err: any) {
      setError(err?.message || 'No se pudo cargar el catálogo de Hoteles de Venezuela.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos(false);
  }, []);

  const abrirDetalle = (slug: string) => {
    setSlugSeleccionado(slug);
    window.location.hash = `#hoteles?slug=${encodeURIComponent(slug)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cerrarDetalle = () => {
    setSlugSeleccionado(null);
    window.location.hash = '#hoteles';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleComparador = (id: number) => {
    setComparadorIds((prev) => {
      const existe = prev.includes(id);
      const next = existe ? prev.filter((x) => x !== id) : [...prev.slice(-2), id];
      return guardarComparadorIds(next);
    });
  };

  const toggleInfra = (id: string) => {
    setInfraActivas((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoriaId('todas');
    setDestinoId('todos');
    setEstadoFiltro('todos');
    setSoloSelloHDV(false);
    setSoloExcelencia(false);
    setInfraActivas([]);
  };

  // Listas derivadas para filtros
  const estadosDisponibles = useMemo(() => {
    if (!catalogo) return [];
    const mapa = new Map<string, string>();
    catalogo.establecimientos.forEach((e) => {
      if (e.estadoId && e.estado) {
        mapa.set(e.estadoId, e.estado);
      }
    });
    return Array.from(mapa.entries())
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [catalogo]);

  const categoriasConRegistros = useMemo(() => {
    if (!catalogo) return [];
    const counts = new Map<number, number>();
    catalogo.establecimientos.forEach((e) => {
      if (e.categoriaId) counts.set(e.categoriaId, (counts.get(e.categoriaId) || 0) + 1);
    });
    return catalogo.categorias.filter((c) => (counts.get(c.id) || 0) > 0).map((c) => ({
      ...c,
      total: counts.get(c.id) || 0,
    }));
  }, [catalogo]);

  const establecimientosFiltrados = useMemo(() => {
    if (!catalogo) return [];
    const q = busqueda
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

    return catalogo.establecimientos.filter((est) => {
      if (categoriaId !== 'todas' && String(est.categoriaId) !== categoriaId) return false;
      if (destinoId !== 'todos' && String(est.destinoId) !== destinoId && est.destinoSlug !== destinoId) return false;
      if (estadoFiltro !== 'todos' && est.estadoId !== estadoFiltro && est.estado.toLowerCase() !== estadoFiltro.toLowerCase()) {
        return false;
      }
      if (soloSelloHDV && !est.tieneSelloHDV) return false;
      if (soloExcelencia && !est.esCircuitoExcelencia) return false;
      if (infraActivas.length > 0 && !infraActivas.every((inf) => est.infraestructura.includes(inf))) {
        return false;
      }
      if (q) {
        const hay = `${est.nombre} ${est.categoriaNombre} ${est.destinoNombre} ${est.ciudad} ${est.estado} ${est.serviciosTexto} ${est.descripcion}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalogo, busqueda, categoriaId, destinoId, estadoFiltro, soloSelloHDV, soloExcelencia, infraActivas]);

  const establecimientosComparados = useMemo(() => {
    if (!catalogo) return [];
    return comparadorIds
      .map((id) => catalogo.establecimientos.find((e) => e.id === id))
      .filter((e): e is HotelEstablecimiento => Boolean(e));
  }, [catalogo, comparadorIds]);

  const hayFiltrosActivos =
    busqueda.trim() !== '' ||
    categoriaId !== 'todas' ||
    destinoId !== 'todos' ||
    estadoFiltro !== 'todos' ||
    soloSelloHDV ||
    soloExcelencia ||
    infraActivas.length > 0;

  // Vista de detalle completa cuando se selecciona un establecimiento
  if (slugSeleccionado) {
    const resumen = catalogo?.establecimientos.find(
      (e) => e.slug === slugSeleccionado || String(e.id) === slugSeleccionado
    );
    return (
      <div className="max-w-6xl mx-auto">
        <HotelDetalleView
          slugOId={slugSeleccionado}
          establecimientoResumen={resumen}
          enComparador={resumen ? comparadorIds.includes(resumen.id) : false}
          onToggleComparador={toggleComparador}
          onVolver={cerrarDetalle}
          onSeleccionarRelacionado={abrirDetalle}
          onAbrirTerritorio={onAbrirTerritorio}
          onSolicitudRegistrada={(nuevas) => setSolicitudes(nuevas)}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Encabezado limpio e identidad del módulo */}
      <header className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0050B8]">
              <BedDouble className="w-4 h-4" />
              <span>Hoteles de Venezuela · Red Turística Nacional</span>
            </div>
            <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] tracking-tight">
              Alojamientos, Destinos y Turismo en Venezuela
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Explora hoteles, posadas, parques nacionales y destinos verificados en todo el país, compara opciones y solicita disponibilidad directa por WhatsApp sin comisiones.
            </p>
          </div>

          <button
            type="button"
            onClick={() => cargarDatos(true)}
            disabled={cargando}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#00277A] text-slate-700 hover:text-[#00277A] text-xs font-semibold transition inline-flex items-center gap-2 self-start md:self-auto whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar catálogo</span>
          </button>
        </div>

        {/* Cifras clave en línea limpia sin cajas recargadas */}
        {catalogo && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 tabular-nums">
            <span>
              <strong className="text-[#00277A] font-bold">{catalogo.estadisticas.totalEstablecimientos}</strong> establecimientos verificados
            </span>
            <span>
              <strong className="text-[#00277A] font-bold">{catalogo.estadisticas.totalDestinos}</strong> destinos turísticos
            </span>
            <span>
              <strong className="text-[#00277A] font-bold">
                {catalogo.estadisticas.totalParques + catalogo.estadisticas.totalSitios}
              </strong>{' '}
              parques nacionales y sitios
            </span>
            <span className="text-emerald-700 font-semibold">
              0% comisiones · Trato directo por WhatsApp
            </span>
            {catalogo.desdeCacheLocal && (
              <span className="text-amber-700 font-medium">· Vista desde caché sin conexión</span>
            )}
          </div>
        )}

        {/* Navegación interna segmentada */}
        <nav
          aria-label="Secciones de Hoteles de Venezuela"
          className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5"
        >
          {(
            [
              { id: 'alojamientos', etiqueta: 'Alojamientos', icono: Building2, contador: catalogo?.estadisticas.totalEstablecimientos },
              { id: 'destinos', etiqueta: 'Destinos', icono: Palmtree, contador: catalogo?.estadisticas.totalDestinos },
              {
                id: 'parques',
                etiqueta: 'Parques y sitios',
                icono: Mountain,
                contador: catalogo ? catalogo.estadisticas.totalParques + catalogo.estadisticas.totalSitios : undefined,
              },
              { id: 'comparar', etiqueta: 'Comparador', icono: Scale, contador: comparadorIds.length },
              { id: 'solicitudes', etiqueta: 'Mis solicitudes', icono: ClipboardList, contador: solicitudes.length },
            ] as Array<{
              id: SeccionHoteles;
              etiqueta: string;
              icono: React.ComponentType<{ className?: string }>;
              contador?: number;
            }>
          ).map((tab) => {
            const Icono = tab.icono;
            const activo = seccion === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSeccion(tab.id);
                  setDestinoGuiaAbierto(null);
                  setParqueAbierto(null);
                  setSitioAbierto(null);
                }}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  activo
                    ? 'bg-[#00277A] text-white shadow-2xs'
                    : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200/70 hover:text-[#00277A]'
                }`}
              >
                <Icono className={`w-4 h-4 ${activo ? 'text-[#F8D800]' : 'text-slate-500'}`} />
                <span>{tab.etiqueta}</span>
                {typeof tab.contador === 'number' && tab.contador > 0 && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      activo ? 'text-[#F8D800]' : 'text-slate-500'
                    }`}
                  >
                    ({tab.contador})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Estado de carga o error */}
      {cargando && !catalogo && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#00277A] mx-auto" />
          <p className="text-sm font-medium text-slate-700">Conectando con el catálogo de Hoteles de Venezuela...</p>
        </div>
      )}

      {error && !catalogo && (
        <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => cargarDatos(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold"
          >
            Reintentar conexión
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SECCIÓN 1: EXPLORADOR DE ALOJAMIENTOS Y ESTABLECIMIENTOS             */}
      {/* ==================================================================== */}
      {catalogo && seccion === 'alojamientos' && (
        <div className="space-y-4">
          {/* Panel de búsqueda y filtros */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar hotel, posada, ciudad o servicio..."
                  className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#00277A] focus:outline-none"
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Filtrar por categoría"
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 focus:border-[#00277A] focus:outline-none"
                >
                  <option value="todas">Todas las categorías</option>
                  {categoriasConRegistros.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.nombre} ({cat.total})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filtrar por destino"
                  value={destinoId}
                  onChange={(e) => setDestinoId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 focus:border-[#00277A] focus:outline-none"
                >
                  <option value="todos">Todos los destinos</option>
                  {catalogo.destinos
                    .filter((d) => d.totalEstablecimientos > 0)
                    .map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.nombre} ({d.totalEstablecimientos})
                      </option>
                    ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Filtrar por estado"
                  value={estadoFiltro}
                  onChange={(e) => setEstadoFiltro(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 focus:border-[#00277A] focus:outline-none"
                >
                  <option value="todos">Todos los estados</option>
                  {estadosDisponibles.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filtros interactivos de distinción e infraestructura */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setSoloSelloHDV((v) => !v)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  soloSelloHDV
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-600'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Sello HDV</span>
              </button>

              <button
                type="button"
                onClick={() => setSoloExcelencia((v) => !v)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                  soloExcelencia
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-600'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Circuito Excelencia</span>
              </button>

              {INFRA_FILTROS.map((inf) => {
                const activo = infraActivas.includes(inf.id);
                return (
                  <button
                    key={inf.id}
                    type="button"
                    onClick={() => toggleInfra(inf.id)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium border transition ${
                      activo
                        ? 'bg-[#00277A] text-white border-[#00277A]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-[#00277A]'
                    }`}
                  >
                    {inf.etiqueta}
                  </button>
                );
              })}

              {hayFiltrosActivos && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-red-700 hover:underline ml-auto"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </section>

          {/* Barra de resultados + acceso rápido al comparador */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
            <span className="tabular-nums">
              Mostrando <strong className="text-slate-900">{establecimientosFiltrados.length}</strong> de{' '}
              {catalogo.establecimientos.length} establecimientos verificados
            </span>
            {comparadorIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSeccion('comparar')}
                className="font-semibold text-[#00277A] hover:underline inline-flex items-center gap-1.5"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Ver comparador ({comparadorIds.length}/3)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Cuadrícula editorial de establecimientos */}
          {establecimientosFiltrados.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">
                No encontramos alojamientos con los filtros seleccionados.
              </p>
              <button
                type="button"
                onClick={limpiarFiltros}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold"
              >
                Ver todos los establecimientos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {establecimientosFiltrados.map((est) => {
                const estaEnComparador = comparadorIds.includes(est.id);
                return (
                  <article
                    key={est.id}
                    className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#00277A]/60 hover:shadow-md transition-all overflow-hidden flex flex-col group"
                  >
                    {/* Imagen limpia con aspecto uniforme 16:10 */}
                    <button
                      type="button"
                      onClick={() => abrirDetalle(est.slug)}
                      className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden text-left block"
                    >
                      <ImagenTarjeta
                        src={est.imagenPrincipal}
                        alt={est.nombre}
                        subtitulo={est.estado}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {est.tarifaDesde && (
                        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-xs font-bold tabular-nums">
                          Desde ${est.tarifaDesde.toLocaleString('es-VE')} USD/noche
                        </div>
                      )}
                    </button>

                    {/* Contenido bien jerarquizado sin pill clutter */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="truncate font-semibold text-[#0050B8]">
                            {est.categoriaNombre} · {est.estado}
                          </span>
                          {est.calificacion > 0 && (
                            <span className="inline-flex items-center gap-0.5 font-bold text-slate-800 shrink-0 tabular-nums">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                              {est.calificacion.toFixed(1)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => abrirDetalle(est.slug)}
                          className="text-left block w-full"
                        >
                          <h3 className="font-marmelad text-lg font-bold text-slate-900 group-hover:text-[#00277A] leading-snug line-clamp-1">
                            {est.nombre}
                          </h3>
                        </button>

                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {est.descripcion || est.direccion || est.destinoNombre}
                        </p>

                        {/* Señales verificadas en texto limpio */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500">
                          {est.tieneSelloHDV && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Sello HDV
                            </span>
                          )}
                          {est.esCircuitoExcelencia && (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                              <Award className="w-3.5 h-3.5" />
                              Excelencia
                            </span>
                          )}
                          {est.infraestructura.includes('planta_electrica') && (
                            <span className="inline-flex items-center gap-1">
                              <Zap className="w-3 h-3 text-slate-400" />
                              Planta
                            </span>
                          )}
                          {est.infraestructura.includes('wifi') && (
                            <span className="inline-flex items-center gap-1">
                              <Wifi className="w-3 h-3 text-slate-400" />
                              Wi-Fi
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Acciones de tarjeta */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleComparador(est.id)}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                            estaEnComparador
                              ? 'bg-blue-50 text-[#00277A] border-[#00277A]/40'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-[#00277A]'
                          }`}
                          aria-label={estaEnComparador ? `Quitar ${est.nombre} del comparador` : `Comparar ${est.nombre}`}
                        >
                          {estaEnComparador ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                          <span>{estaEnComparador ? 'Comparando' : 'Comparar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => abrirDetalle(est.slug)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
                        >
                          <span>Ver y reservar</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SECCIÓN 2: DESTINOS TURÍSTICOS DE VENEZUELA (25 GUÍAS REALES)        */}
      {/* ==================================================================== */}
      {catalogo && seccion === 'destinos' && (
        <div className="space-y-4">
          {destinoGuiaAbierto ? (
            <article className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDestinoGuiaAbierto(null)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Volver a los {catalogo.destinos.length} destinos</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  {destinoGuiaAbierto.totalEstablecimientos > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDestinoId(String(destinoGuiaAbierto.id));
                        setDestinoGuiaAbierto(null);
                        setSeccion('alojamientos');
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <BedDouble className="w-4 h-4 text-[#F8D800]" />
                      <span>Ver {destinoGuiaAbierto.totalEstablecimientos} alojamientos aquí</span>
                    </button>
                  )}
                  {destinoGuiaAbierto.estadoId && (
                    <button
                      type="button"
                      onClick={() => onAbrirTerritorio(destinoGuiaAbierto.estadoId!)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-[#00277A] text-slate-700 hover:text-[#00277A] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Compass className="w-4 h-4" />
                      <span>Explorar {destinoGuiaAbierto.estado}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="aspect-[21/9] max-h-80 w-full bg-slate-100 overflow-hidden">
                <ImagenTarjeta
                  src={destinoGuiaAbierto.imagenUrl}
                  alt={destinoGuiaAbierto.nombre}
                  subtitulo={destinoGuiaAbierto.estado}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                <div>
                  <span className="text-xs font-semibold text-[#0050B8]">{destinoGuiaAbierto.estado}</span>
                  <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A]">
                    {destinoGuiaAbierto.nombre}
                  </h2>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {destinoGuiaAbierto.descripcionLarga || destinoGuiaAbierto.descripcion}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {destinoGuiaAbierto.clima && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Clima</h3>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.clima}
                      </p>
                    </div>
                  )}
                  {destinoGuiaAbierto.mejorEpoca && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Mejor época para visitar</h3>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.mejorEpoca}
                      </p>
                    </div>
                  )}
                  {destinoGuiaAbierto.comoLlegar && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Cómo llegar</h3>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.comoLlegar}
                      </p>
                    </div>
                  )}
                  {destinoGuiaAbierto.gastronomia && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A] flex items-center gap-1.5">
                        <Utensils className="w-3.5 h-3.5" />
                        Gastronomía local
                      </h3>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.gastronomia}
                      </p>
                    </div>
                  )}
                </div>

                {destinoGuiaAbierto.atractivos && (
                  <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Atractivos destacados</h3>
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {destinoGuiaAbierto.atractivos}
                    </p>
                  </div>
                )}
              </div>
            </article>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalogo.destinos.map((dest) => (
                <article
                  key={dest.id}
                  className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#00277A]/60 hover:shadow-md transition overflow-hidden flex flex-col group"
                >
                  <button
                    type="button"
                    onClick={() => setDestinoGuiaAbierto(dest)}
                    className="aspect-[16/10] w-full bg-slate-100 overflow-hidden block text-left"
                  >
                    <ImagenTarjeta
                      src={dest.imagenUrl}
                      alt={dest.nombre}
                      subtitulo={dest.estado}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[#0050B8] flex items-center justify-between gap-2">
                        <span>{dest.estado}</span>
                        {dest.totalEstablecimientos > 0 && (
                          <span className="text-slate-500 tabular-nums">
                            {dest.totalEstablecimientos} {dest.totalEstablecimientos === 1 ? 'opción' : 'opciones'}
                          </span>
                        )}
                      </div>
                      <h3 className="font-marmelad text-lg font-bold text-slate-900 group-hover:text-[#00277A]">
                        {dest.nombre}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {dest.descripcion}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDestinoGuiaAbierto(dest)}
                        className="text-xs font-semibold text-[#00277A] hover:underline"
                      >
                        Leer guía completa
                      </button>
                      {dest.totalEstablecimientos > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDestinoId(String(dest.id));
                            setSeccion('alojamientos');
                          }}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-blue-50 hover:bg-[#00277A] text-[#00277A] hover:text-white text-xs font-semibold transition"
                        >
                          Ver alojamientos
                        </button>
                      ) : dest.estadoId ? (
                        <button
                          type="button"
                          onClick={() => onAbrirTerritorio(dest.estadoId!)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                        >
                          Ver estado
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SECCIÓN 3: PARQUES NACIONALES Y SITIOS TURÍSTICOS                    */}
      {/* ==================================================================== */}
      {catalogo && seccion === 'parques' && (
        <div className="space-y-6">
          {/* Detalle expandido de parque o sitio */}
          {(parqueAbierto || sitioAbierto) && (
            <article className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setParqueAbierto(null);
                    setSitioAbierto(null);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Cerrar ficha</span>
                </button>
                {(parqueAbierto?.estadoId || sitioAbierto?.estadoId) && (
                  <button
                    type="button"
                    onClick={() => onAbrirTerritorio((parqueAbierto?.estadoId || sitioAbierto?.estadoId)!)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Compass className="w-4 h-4 text-[#F8D800]" />
                    <span>Ver entidad en Explorador Territorial</span>
                  </button>
                )}
              </div>

              <div className="aspect-[21/9] max-h-80 w-full bg-slate-100 overflow-hidden">
                <ImagenTarjeta
                  src={parqueAbierto?.imagenUrl || sitioAbierto?.imagenUrl || null}
                  alt={parqueAbierto?.nombre || sitioAbierto?.nombre || ''}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-7 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-[#0050B8]">
                    {parqueAbierto
                      ? `Parque Nacional · ${parqueAbierto.ubicacion}${parqueAbierto.superficie ? ` · ${parqueAbierto.superficie}` : ''}`
                      : `Sitio Turístico · ${sitioAbierto?.categoria} · ${sitioAbierto?.destinoNombre}`}
                  </div>
                  <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] mt-0.5">
                    {parqueAbierto?.nombre || sitioAbierto?.nombre}
                  </h2>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {parqueAbierto?.descripcionLarga ||
                    parqueAbierto?.descripcionCorta ||
                    sitioAbierto?.descripcionLarga ||
                    sitioAbierto?.descripcionCorta}
                </p>

                {parqueAbierto && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {parqueAbierto.clima && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Clima</h3>
                        <p className="text-xs text-slate-700 leading-relaxed">{parqueAbierto.clima}</p>
                      </div>
                    )}
                    {parqueAbierto.comoLlegar && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Cómo llegar</h3>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                          {parqueAbierto.comoLlegar}
                        </p>
                      </div>
                    )}
                    {parqueAbierto.mejorEpoca && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Mejor época</h3>
                        <p className="text-xs text-slate-700 leading-relaxed">{parqueAbierto.mejorEpoca}</p>
                      </div>
                    )}
                    {parqueAbierto.gastronomia && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">Gastronomía</h3>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                          {parqueAbierto.gastronomia}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          )}

          {/* Sitios turísticos emblemáticos */}
          {catalogo.sitiosTuristicos.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-0.5">
                <Sparkles className="w-4 h-4 text-[#0050B8]" />
                <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
                  Sitios Turísticos Imperdibles ({catalogo.sitiosTuristicos.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {catalogo.sitiosTuristicos.map((sitio) => (
                  <button
                    key={sitio.id}
                    type="button"
                    onClick={() => {
                      setParqueAbierto(null);
                      setSitioAbierto(sitio);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#00277A] overflow-hidden text-left transition flex flex-col group"
                  >
                    <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
                      <ImagenTarjeta
                        src={sitio.imagenUrl}
                        alt={sitio.nombre}
                        subtitulo={sitio.categoria}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#0050B8]">
                        {sitio.categoria} · {sitio.destinoNombre}
                      </div>
                      <h3 className="font-marmelad text-base font-bold text-slate-900 group-hover:text-[#00277A]">
                        {sitio.nombre}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{sitio.descripcionCorta}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Parques Nacionales */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-0.5">
              <Mountain className="w-4 h-4 text-[#0050B8]" />
              <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
                Parques Nacionales ({catalogo.parquesNacionales.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalogo.parquesNacionales.map((parque) => (
                <button
                  key={parque.id}
                  type="button"
                  onClick={() => {
                    setSitioAbierto(null);
                    setParqueAbierto(parque);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#00277A] overflow-hidden text-left transition flex flex-col group"
                >
                  <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
                    <ImagenTarjeta
                      src={parque.imagenUrl}
                      alt={parque.nombre}
                      subtitulo={parque.ubicacion}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-[11px] font-semibold text-emerald-700 flex items-center justify-between gap-2">
                      <span className="truncate">{parque.ubicacion}</span>
                      {parque.superficie && <span className="text-slate-400 shrink-0 tabular-nums">{parque.superficie}</span>}
                    </div>
                    <h3 className="font-marmelad text-base font-bold text-slate-900 group-hover:text-[#00277A]">
                      {parque.nombre}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{parque.descripcionCorta}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SECCIÓN 4: COMPARADOR LADO A LADO (HASTA 3 PROPIEDADES)              */}
      {/* ==================================================================== */}
      {catalogo && seccion === 'comparar' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
                Comparador de alojamientos ({establecimientosComparados.length}/3)
              </h2>
              <p className="text-xs text-slate-500">
                Compara ubicación, calificación, servicios e infraestructura antes de solicitar tu reserva.
              </p>
            </div>
            {establecimientosComparados.length > 0 && (
              <button
                type="button"
                onClick={() => setComparadorIds(guardarComparadorIds([]))}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 hover:border-red-300 text-xs font-semibold text-slate-600 hover:text-red-700"
              >
                Vaciar comparador
              </button>
            )}
          </div>

          {establecimientosComparados.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <Scale className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-600">
                Aún no has seleccionado propiedades para comparar. Marca hasta 3 alojamientos desde el catálogo.
              </p>
              <button
                type="button"
                onClick={() => setSeccion('alojamientos')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold"
              >
                Explorar alojamientos
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 w-36 text-slate-500 font-semibold align-top">Criterio</th>
                    {establecimientosComparados.map((est) => (
                      <th key={est.id} className="py-3 px-3 align-top">
                        <div className="space-y-2">
                          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
                            <ImagenTarjeta
                              src={est.imagenPrincipal}
                              alt={est.nombre}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => abrirDetalle(est.slug)}
                              className="font-marmelad text-sm font-bold text-[#00277A] hover:underline text-left"
                            >
                              {est.nombre}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleComparador(est.id)}
                              aria-label={`Quitar ${est.nombre}`}
                              className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Categoría y ubicación</td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 text-slate-800">
                        {est.categoriaNombre} · {est.destinoNombre}, {est.estado}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Calificación</td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 font-bold text-slate-900 tabular-nums">
                        {est.calificacion > 0 ? `${est.calificacion.toFixed(1)} / 5.0` : 'Sin calificación'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Tarifa registrada</td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 font-bold text-[#00277A] tabular-nums">
                        {est.tarifaDesde ? `Desde $${est.tarifaDesde} USD/noche` : 'Consultar por WhatsApp'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Verificación</td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 text-slate-700 space-y-1">
                        {est.tieneSelloHDV && <div className="text-emerald-700 font-semibold">Sello HDV</div>}
                        {est.esCircuitoExcelencia && <div className="text-amber-700 font-semibold">Circuito Excelencia</div>}
                        {!est.tieneSelloHDV && !est.esCircuitoExcelencia && <span className="text-slate-400">Listado verificado</span>}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600 align-top">Servicios</td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 text-slate-600 align-top leading-relaxed">
                        {est.servicios.length > 0 ? est.servicios.slice(0, 6).join(' · ') : 'Consultar directamente'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Acción</td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(est.slug)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#00277A] text-white font-semibold hover:bg-[#001d5c] transition"
                        >
                          Abrir ficha y solicitar
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* SECCIÓN 5: MIS SOLICITUDES DE RESERVA DIRECTA (HISTORIAL LOCAL PWA)  */}
      {/* ==================================================================== */}
      {seccion === 'solicitudes' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
              Mis solicitudes de reserva directa
            </h2>
            <p className="text-xs text-slate-500">
              Historial guardado localmente en tu dispositivo. Toda solicitud queda sujeta a confirmación directa del establecimiento.
            </p>
          </div>

          {solicitudes.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-600">
                Todavía no has generado ninguna solicitud directa por WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setSeccion('alojamientos')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold"
              >
                Explorar alojamientos
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
              {solicitudes.map((sol) => {
                const waUrl = construirUrlWhatsAppReserva(sol);
                const msg = construirMensajeWhatsAppReserva(sol);
                return (
                  <div key={sol.codigoSolicitud} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#00277A] tabular-nums">
                          {sol.codigoSolicitud}
                        </span>
                        <span className="text-amber-700 font-semibold">
                          · Pendiente de confirmación
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => abrirDetalle(sol.establecimientoSlug)}
                        className="font-marmelad text-base font-bold text-slate-900 hover:text-[#00277A] text-left block"
                      >
                        {sol.establecimientoNombre}
                      </button>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {sol.ubicacionLabel}
                        </span>
                        <span>·</span>
                        <span>{sol.totalHuespedes} personas</span>
                        {sol.fechaEntrada && (
                          <>
                            <span>·</span>
                            <span>
                              {sol.fechaEntrada}
                              {sol.fechaSalida ? ` → ${sol.fechaSalida}` : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Reabrir WhatsApp</span>
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(msg);
                            setCopiadoCodigo(sol.codigoSolicitud);
                            setTimeout(() => setCopiadoCodigo(null), 2000);
                          } catch {}
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        {copiadoCodigo === sol.codigoSolicitud ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSolicitudes(eliminarSolicitudGuardada(sol.codigoSolicitud))}
                        aria-label={`Eliminar solicitud ${sol.codigoSolicitud}`}
                        className="min-h-[38px] w-9 rounded-lg border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
