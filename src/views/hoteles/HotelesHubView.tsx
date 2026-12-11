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
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
  PageHeader,
  SegmentedTabs,
  SkeletonCardGrid,
} from '../../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCargando,
  IconCheck,
  IconCheckCirculo,
  IconCerrar,
  IconComida,
  IconComparadorPrecios,
  IconComunicaciones,
  IconCopiar,
  IconDestello,
  IconEliminar,
  IconEnlaceExterno,
  IconEscudo,
  IconFavoritos,
  IconFlechaDerecha,
  IconHoteles,
  IconMapa,
  IconOnline,
  IconPatrimonio,
  IconTareas,
  IconUbicacion,
  IconViajes,
} from '../../components/brand/AManoIcons';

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
        className={`bg-gradient-to-br from-[#102A43] via-[#1456A0] to-[#1B2F4A] flex flex-col items-center justify-center text-white p-4 text-center ${className}`}
      >
        <IconViajes className="w-7 h-7 text-[#F5C928] mb-1.5" />
        <span className="text-xs font-bold line-clamp-2">{alt}</span>
        {subtitulo && <span className="text-[10px] text-[#CBD5E1] mt-0.5">{subtitulo}</span>}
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

  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<string>('todas');
  const [destinoId, setDestinoId] = useState<string>('todos');
  const [estadoFiltro, setEstadoFiltro] = useState<string>('todos');
  const [soloSelloHDV, setSoloSelloHDV] = useState(false);
  const [soloExcelencia, setSoloExcelencia] = useState(false);
  const [infraActivas, setInfraActivas] = useState<string[]>([]);

  const [comparadorIds, setComparadorIds] = useState<number[]>(() => leerComparadorIds());
  const [solicitudes, setSolicitudes] = useState<SolicitudReservaWhatsApp[]>(() =>
    leerSolicitudesGuardadas()
  );
  const [copiadoCodigo, setCopiadoCodigo] = useState<string | null>(null);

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
      if (
        tab === 'destinos' ||
        tab === 'parques' ||
        tab === 'comparar' ||
        tab === 'solicitudes' ||
        tab === 'alojamientos'
      ) {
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
    return catalogo.categorias
      .filter((c) => (counts.get(c.id) || 0) > 0)
      .map((c) => ({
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
      if (
        destinoId !== 'todos' &&
        String(est.destinoId) !== destinoId &&
        est.destinoSlug !== destinoId
      )
        return false;
      if (
        estadoFiltro !== 'todos' &&
        est.estadoId !== estadoFiltro &&
        est.estado.toLowerCase() !== estadoFiltro.toLowerCase()
      ) {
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
  }, [
    catalogo,
    busqueda,
    categoriaId,
    destinoId,
    estadoFiltro,
    soloSelloHDV,
    soloExcelencia,
    infraActivas,
  ]);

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
      <PageHeader
        titulo="Alojamientos, Destinos y Turismo en Venezuela"
        descripcion="Explora hoteles, posadas, parques nacionales y destinos verificados en todo el país, compara opciones y solicita disponibilidad directa por WhatsApp sin comisiones."
        herramientaId="via-hoteles"
        estadisticas={
          catalogo
            ? [
                {
                  valor: catalogo.estadisticas.totalEstablecimientos,
                  etiqueta: 'establecimientos verificados',
                  acento: true,
                },
                {
                  valor: catalogo.estadisticas.totalDestinos,
                  etiqueta: 'destinos turísticos',
                },
                {
                  valor: catalogo.estadisticas.totalParques + catalogo.estadisticas.totalSitios,
                  etiqueta: 'parques y sitios',
                },
                {
                  valor: '0%',
                  etiqueta: 'comisiones · trato directo',
                  acento: true,
                },
              ]
            : undefined
        }
        accion={
          <button
            type="button"
            onClick={() => cargarDatos(true)}
            disabled={cargando}
            className={AMANO_BTN_SECONDARY}
          >
            <IconCargando className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar catálogo</span>
          </button>
        }
      />

      {catalogo?.desdeCacheLocal && (
        <FeedbackNotice
          tipo="alerta"
          texto="Mostrando vista desde caché local sin conexión. Reconéctate cuando desees actualizar nuevas habitaciones o tarifas."
        />
      )}

      <SegmentedTabs<SeccionHoteles>
        ariaLabel="Secciones de Hoteles de Venezuela"
        activeId={seccion}
        onChange={(tab) => {
          setSeccion(tab);
          setDestinoGuiaAbierto(null);
          setParqueAbierto(null);
          setSitioAbierto(null);
        }}
        items={[
          {
            id: 'alojamientos',
            label: 'Alojamientos',
            icono: IconHoteles,
            badge: catalogo?.estadisticas.totalEstablecimientos,
          },
          {
            id: 'destinos',
            label: 'Destinos',
            icono: IconViajes,
            badge: catalogo?.estadisticas.totalDestinos,
          },
          {
            id: 'parques',
            label: 'Parques y sitios',
            icono: IconPatrimonio,
            badge: catalogo
              ? catalogo.estadisticas.totalParques + catalogo.estadisticas.totalSitios
              : undefined,
          },
          {
            id: 'comparar',
            label: 'Comparador',
            icono: IconComparadorPrecios,
            badge: comparadorIds.length > 0 ? comparadorIds.length : undefined,
          },
          {
            id: 'solicitudes',
            label: 'Mis solicitudes',
            icono: IconTareas,
            badge: solicitudes.length > 0 ? solicitudes.length : undefined,
          },
        ]}
      />

      {/* Estado de carga o error */}
      {cargando && !catalogo && <SkeletonCardGrid count={6} columns={3} />}

      {error && !catalogo && (
        <EmptyState
          titulo="No pudimos conectar con el catálogo"
          descripcion={error}
          etiquetaAccion="Reintentar conexión"
          onAccion={() => cargarDatos(true)}
          icono={IconHoteles}
          variante="explorar"
        />
      )}

      {/* SECCIÓN 1: EXPLORADOR DE ALOJAMIENTOS */}
      {catalogo && seccion === 'alojamientos' && (
        <div className="space-y-4">
          <section className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative">
                <IconBuscar className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar hotel, posada, ciudad o servicio..."
                  className={`${AMANO_INPUT_CLASS} pl-10 pr-9`}
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#627D98] hover:text-[#102A43] dark:text-[#8EA4BE] dark:hover:text-[#F5F7FA]"
                  >
                    <IconCerrar className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Filtrar por categoría"
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  className={AMANO_INPUT_CLASS}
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
                  className={AMANO_INPUT_CLASS}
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
                  className={AMANO_INPUT_CLASS}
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
                className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                  soloSelloHDV
                    ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                    : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                }`}
              >
                <IconEscudo className={`w-3.5 h-3.5 ${soloSelloHDV ? 'amano-icon-on-accent' : ''}`} />
                <span>Sello HDV</span>
              </button>

              <button
                type="button"
                onClick={() => setSoloExcelencia((v) => !v)}
                className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                  soloExcelencia
                    ? 'bg-[#F5C928] text-[#102A43] border-transparent'
                    : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#F5C928]'
                }`}
              >
                <IconFavoritos className="w-3.5 h-3.5" />
                <span>Circuito Excelencia</span>
              </button>

              {INFRA_FILTROS.map((inf) => {
                const activo = infraActivas.includes(inf.id);
                return (
                  <button
                    key={inf.id}
                    type="button"
                    onClick={() => toggleInfra(inf.id)}
                    className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold border transition ${
                      activo
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                        : 'bg-white dark:bg-[#14243A] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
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
                  className="min-h-[38px] px-2.5 py-1 text-xs font-bold text-[#B91C2E] dark:text-[#E34A59] hover:underline ml-auto"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </section>

          {/* Barra de resultados + acceso rápido al comparador */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#627D98] dark:text-[#8EA4BE]">
            <span className="tabular-nums">
              Mostrando{' '}
              <strong className="text-[#102A43] dark:text-[#F5F7FA]">
                {establecimientosFiltrados.length}
              </strong>{' '}
              de {catalogo.establecimientos.length} establecimientos verificados
            </span>
            {comparadorIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSeccion('comparar')}
                className="font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline inline-flex items-center gap-1.5"
              >
                <IconComparadorPrecios className="w-3.5 h-3.5" />
                <span>Ver comparador ({comparadorIds.length}/3)</span>
                <IconFlechaDerecha className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {establecimientosFiltrados.length === 0 ? (
            <EmptyState
              titulo="No encontramos alojamientos con esos filtros"
              descripcion="Ajusta los criterios de búsqueda o limpia los filtros activos para explorar toda la oferta nacional."
              etiquetaAccion="Ver todos los establecimientos"
              onAccion={limpiarFiltros}
              icono={IconHoteles}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {establecimientosFiltrados.map((est) => {
                const estaEnComparador = comparadorIds.includes(est.id);
                return (
                  <article
                    key={est.id}
                    className={`${AMANO_CARD_CLASS} hover:border-[#1456A0] dark:hover:border-[#63A4FF] hover:shadow-md transition-all overflow-hidden flex flex-col group`}
                  >
                    <button
                      type="button"
                      onClick={() => abrirDetalle(est.slug)}
                      className="relative aspect-[16/10] w-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden text-left block"
                    >
                      <ImagenTarjeta
                        src={est.imagenPrincipal}
                        alt={est.nombre}
                        subtitulo={est.estado}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {est.tarifaDesde && (
                        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#0D1726]/84 text-[#F5F7FA] text-xs font-black tabular-nums">
                          Desde ${est.tarifaDesde.toLocaleString('es-VE')} USD/noche
                        </div>
                      )}
                    </button>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                          <span className="truncate font-bold text-[#1456A0] dark:text-[#63A4FF]">
                            {est.categoriaNombre} · {est.estado}
                          </span>
                          {est.calificacion > 0 && (
                            <span className="inline-flex items-center gap-0.5 font-black text-[#102A43] dark:text-[#F5F7FA] shrink-0 tabular-nums">
                              <IconFavoritos filled className="w-3.5 h-3.5 text-[#F5C928] amano-icon-mono" />
                              {est.calificacion.toFixed(1)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => abrirDetalle(est.slug)}
                          className="text-left block w-full"
                        >
                          <h3 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF] leading-snug line-clamp-1">
                            {est.nombre}
                          </h3>
                        </button>

                        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] line-clamp-2 leading-relaxed">
                          {est.descripcion || est.direccion || est.destinoNombre}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                          {est.tieneSelloHDV && (
                            <span className="inline-flex items-center gap-1 text-[#1456A0] dark:text-[#63A4FF] font-bold">
                              <IconEscudo className="w-3.5 h-3.5" />
                              Sello HDV
                            </span>
                          )}
                          {est.esCircuitoExcelencia && (
                            <span className="inline-flex items-center gap-1 text-[#102A43] dark:text-[#F5C928] font-bold">
                              <IconFavoritos className="w-3.5 h-3.5 text-[#F5C928] amano-icon-mono" />
                              Excelencia
                            </span>
                          )}
                          {est.infraestructura.includes('planta_electrica') && (
                            <span className="inline-flex items-center gap-1">
                              <IconDestello className="w-3 h-3" />
                              Planta
                            </span>
                          )}
                          {est.infraestructura.includes('wifi') && (
                            <span className="inline-flex items-center gap-1">
                              <IconOnline className="w-3 h-3" />
                              Wi-Fi
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleComparador(est.id)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                            estaEnComparador
                              ? 'bg-[#1456A0]/12 dark:bg-[#63A4FF]/16 text-[#1456A0] dark:text-[#63A4FF] border-[#1456A0] dark:border-[#63A4FF]'
                              : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                          }`}
                          aria-label={
                            estaEnComparador
                              ? `Quitar ${est.nombre} del comparador`
                              : `Comparar ${est.nombre}`
                          }
                        >
                          {estaEnComparador ? (
                            <IconCheck className="w-3.5 h-3.5" />
                          ) : (
                            <IconComparadorPrecios className="w-3.5 h-3.5" />
                          )}
                          <span>{estaEnComparador ? 'Comparando' : 'Comparar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => abrirDetalle(est.slug)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] hover:opacity-92 text-white text-xs font-black transition inline-flex items-center gap-1.5"
                        >
                          <span>Ver y reservar</span>
                          <IconFlechaDerecha className="w-3.5 h-3.5 amano-icon-on-accent" />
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

      {/* SECCIÓN 2: DESTINOS TURÍSTICOS DE VENEZUELA */}
      {catalogo && seccion === 'destinos' && (
        <div className="space-y-4">
          {destinoGuiaAbierto ? (
            <article className={`${AMANO_CARD_CLASS} overflow-hidden`}>
              <div className="p-4 border-b border-[#E2E7EE] dark:border-[#233854] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDestinoGuiaAbierto(null)}
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconCerrar className="w-4 h-4" />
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
                      className={AMANO_BTN_PRIMARY}
                    >
                      <IconHoteles className="w-4 h-4 amano-icon-on-accent" />
                      <span>Ver {destinoGuiaAbierto.totalEstablecimientos} alojamientos aquí</span>
                    </button>
                  )}
                  {destinoGuiaAbierto.estadoId && (
                    <button
                      type="button"
                      onClick={() => onAbrirTerritorio(destinoGuiaAbierto.estadoId!)}
                      className={AMANO_BTN_SECONDARY}
                    >
                      <IconMapa className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                      <span>Explorar {destinoGuiaAbierto.estado}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="aspect-[21/9] max-h-80 w-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden">
                <ImagenTarjeta
                  src={destinoGuiaAbierto.imagenUrl}
                  alt={destinoGuiaAbierto.nombre}
                  subtitulo={destinoGuiaAbierto.estado}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                <div>
                  <span className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF]">
                    {destinoGuiaAbierto.estado}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA]">
                    {destinoGuiaAbierto.nombre}
                  </h2>
                </div>

                <p className="text-sm text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                  {destinoGuiaAbierto.descripcionLarga || destinoGuiaAbierto.descripcion}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {destinoGuiaAbierto.clima && (
                    <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                        Clima
                      </h3>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.clima}
                      </p>
                    </div>
                  )}
                  {destinoGuiaAbierto.mejorEpoca && (
                    <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                        Mejor época para visitar
                      </h3>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.mejorEpoca}
                      </p>
                    </div>
                  )}
                  {destinoGuiaAbierto.comoLlegar && (
                    <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                        Cómo llegar
                      </h3>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.comoLlegar}
                      </p>
                    </div>
                  )}
                  {destinoGuiaAbierto.gastronomia && (
                    <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF] flex items-center gap-1.5">
                        <IconComida className="w-3.5 h-3.5" />
                        Gastronomía local
                      </h3>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                        {destinoGuiaAbierto.gastronomia}
                      </p>
                    </div>
                  )}
                </div>

                {destinoGuiaAbierto.atractivos && (
                  <div className="p-4 rounded-xl bg-[#1456A0]/8 dark:bg-[#3979C9]/14 border border-[#1456A0]/25 dark:border-[#3979C9]/35 space-y-1">
                    <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                      Atractivos destacados
                    </h3>
                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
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
                  className={`${AMANO_CARD_CLASS} hover:border-[#1456A0] dark:hover:border-[#63A4FF] hover:shadow-md transition overflow-hidden flex flex-col group`}
                >
                  <button
                    type="button"
                    onClick={() => setDestinoGuiaAbierto(dest)}
                    className="aspect-[16/10] w-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden block text-left"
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
                      <div className="text-[11px] font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center justify-between gap-2">
                        <span>{dest.estado}</span>
                        {dest.totalEstablecimientos > 0 && (
                          <span className="text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                            {dest.totalEstablecimientos}{' '}
                            {dest.totalEstablecimientos === 1 ? 'opción' : 'opciones'}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF]">
                        {dest.nombre}
                      </h3>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] line-clamp-2 leading-relaxed">
                        {dest.descripcion}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDestinoGuiaAbierto(dest)}
                        className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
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
                          className="min-h-[38px] px-3 py-1 rounded-xl bg-[#1456A0]/10 dark:bg-[#3979C9]/20 hover:bg-[#1456A0] dark:hover:bg-[#3979C9] text-[#1456A0] dark:text-[#63A4FF] hover:text-white text-xs font-bold transition"
                        >
                          Ver alojamientos
                        </button>
                      ) : dest.estadoId ? (
                        <button
                          type="button"
                          onClick={() => onAbrirTerritorio(dest.estadoId!)}
                          className="min-h-[38px] px-3 py-1 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] hover:bg-[#E2E7EE]/70 dark:hover:bg-[#1B2F4A] text-[#334E68] dark:text-[#CBD5E1] text-xs font-bold transition border border-[#E2E7EE] dark:border-[#233854]"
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

      {/* SECCIÓN 3: PARQUES NACIONALES Y SITIOS TURÍSTICOS */}
      {catalogo && seccion === 'parques' && (
        <div className="space-y-6">
          {(parqueAbierto || sitioAbierto) && (
            <article className={`${AMANO_CARD_CLASS} overflow-hidden`}>
              <div className="p-4 border-b border-[#E2E7EE] dark:border-[#233854] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setParqueAbierto(null);
                    setSitioAbierto(null);
                  }}
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconCerrar className="w-4 h-4" />
                  <span>Cerrar ficha</span>
                </button>
                {(parqueAbierto?.estadoId || sitioAbierto?.estadoId) && (
                  <button
                    type="button"
                    onClick={() =>
                      onAbrirTerritorio((parqueAbierto?.estadoId || sitioAbierto?.estadoId)!)
                    }
                    className={AMANO_BTN_PRIMARY}
                  >
                    <IconMapa className="w-4 h-4 amano-icon-on-accent" />
                    <span>Ver entidad en Explorador Territorial</span>
                  </button>
                )}
              </div>

              <div className="aspect-[21/9] max-h-80 w-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden">
                <ImagenTarjeta
                  src={parqueAbierto?.imagenUrl || sitioAbierto?.imagenUrl || null}
                  alt={parqueAbierto?.nombre || sitioAbierto?.nombre || ''}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-7 space-y-4">
                <div>
                  <div className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF]">
                    {parqueAbierto
                      ? `Parque Nacional · ${parqueAbierto.ubicacion}${
                          parqueAbierto.superficie ? ` · ${parqueAbierto.superficie}` : ''
                        }`
                      : `Sitio Turístico · ${sitioAbierto?.categoria} · ${sitioAbierto?.destinoNombre}`}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                    {parqueAbierto?.nombre || sitioAbierto?.nombre}
                  </h2>
                </div>

                <p className="text-sm text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                  {parqueAbierto?.descripcionLarga ||
                    parqueAbierto?.descripcionCorta ||
                    sitioAbierto?.descripcionLarga ||
                    sitioAbierto?.descripcionCorta}
                </p>

                {parqueAbierto && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {parqueAbierto.clima && (
                      <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                        <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                          Clima
                        </h3>
                        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
                          {parqueAbierto.clima}
                        </p>
                      </div>
                    )}
                    {parqueAbierto.comoLlegar && (
                      <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                        <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                          Cómo llegar
                        </h3>
                        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                          {parqueAbierto.comoLlegar}
                        </p>
                      </div>
                    )}
                    {parqueAbierto.mejorEpoca && (
                      <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                        <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                          Mejor época
                        </h3>
                        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
                          {parqueAbierto.mejorEpoca}
                        </p>
                      </div>
                    )}
                    {parqueAbierto.gastronomia && (
                      <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                        <h3 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                          Gastronomía
                        </h3>
                        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                          {parqueAbierto.gastronomia}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          )}

          {catalogo.sitiosTuristicos.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-0.5">
                <IconDestello className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                <h2 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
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
                    className={`${AMANO_CARD_CLASS} hover:border-[#1456A0] dark:hover:border-[#63A4FF] overflow-hidden text-left transition flex flex-col group`}
                  >
                    <div className="aspect-[16/10] w-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden">
                      <ImagenTarjeta
                        src={sitio.imagenUrl}
                        alt={sitio.nombre}
                        subtitulo={sitio.categoria}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="text-[11px] font-bold text-[#1456A0] dark:text-[#63A4FF]">
                        {sitio.categoria} · {sitio.destinoNombre}
                      </div>
                      <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF]">
                        {sitio.nombre}
                      </h3>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] line-clamp-2">
                        {sitio.descripcionCorta}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-center gap-2 px-0.5">
              <IconPatrimonio className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              <h2 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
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
                  className={`${AMANO_CARD_CLASS} hover:border-[#1456A0] dark:hover:border-[#63A4FF] overflow-hidden text-left transition flex flex-col group`}
                >
                  <div className="aspect-[16/10] w-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden">
                    <ImagenTarjeta
                      src={parque.imagenUrl}
                      alt={parque.nombre}
                      subtitulo={parque.ubicacion}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-[11px] font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center justify-between gap-2">
                      <span className="truncate">{parque.ubicacion}</span>
                      {parque.superficie && (
                        <span className="text-[#627D98] dark:text-[#8EA4BE] shrink-0 tabular-nums">
                          {parque.superficie}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF]">
                      {parque.nombre}
                    </h3>
                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] line-clamp-2">
                      {parque.descripcionCorta}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SECCIÓN 4: COMPARADOR LADO A LADO */}
      {catalogo && seccion === 'comparar' && (
        <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
                Comparador de alojamientos ({establecimientosComparados.length}/3)
              </h2>
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                Compara ubicación, calificación, servicios e infraestructura antes de solicitar tu reserva.
              </p>
            </div>
            {establecimientosComparados.length > 0 && (
              <button
                type="button"
                onClick={() => setComparadorIds(guardarComparadorIds([]))}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E2E7EE] dark:border-[#233854] hover:border-[#D7263D] text-xs font-bold text-[#627D98] dark:text-[#8EA4BE] hover:text-[#B91C2E] dark:hover:text-[#E34A59] transition"
              >
                Vaciar comparador
              </button>
            )}
          </div>

          {establecimientosComparados.length === 0 ? (
            <EmptyState
              titulo="Comparador vacío"
              descripcion="Aún no has seleccionado propiedades para comparar. Marca hasta 3 alojamientos desde el catálogo."
              etiquetaAccion="Explorar alojamientos"
              onAccion={() => setSeccion('alojamientos')}
              icono={IconComparadorPrecios}
              variante="explorar"
              compacto
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E7EE] dark:border-[#233854]">
                    <th className="py-3 pr-4 w-36 text-[#627D98] dark:text-[#8EA4BE] font-bold align-top">
                      Criterio
                    </th>
                    {establecimientosComparados.map((est) => (
                      <th key={est.id} className="py-3 px-3 align-top">
                        <div className="space-y-2">
                          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#F1F3F6] dark:bg-[#1B2F4A]">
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
                              className="text-sm font-black text-[#1456A0] dark:text-[#63A4FF] hover:underline text-left"
                            >
                              {est.nombre}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleComparador(est.id)}
                              aria-label={`Quitar ${est.nombre}`}
                              className="p-1 text-[#627D98] hover:text-[#B91C2E] dark:text-[#8EA4BE] dark:hover:text-[#E34A59] shrink-0"
                            >
                              <IconCerrar className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
                  <tr>
                    <td className="py-3 pr-4 font-bold text-[#627D98] dark:text-[#8EA4BE]">
                      Categoría y ubicación
                    </td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 text-[#102A43] dark:text-[#F5F7FA]">
                        {est.categoriaNombre} · {est.destinoNombre}, {est.estado}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-[#627D98] dark:text-[#8EA4BE]">
                      Calificación
                    </td>
                    {establecimientosComparados.map((est) => (
                      <td
                        key={est.id}
                        className="py-3 px-3 font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums"
                      >
                        {est.calificacion > 0
                          ? `${est.calificacion.toFixed(1)} / 5.0`
                          : 'Sin calificación'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-[#627D98] dark:text-[#8EA4BE]">
                      Tarifa registrada
                    </td>
                    {establecimientosComparados.map((est) => (
                      <td
                        key={est.id}
                        className="py-3 px-3 font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums"
                      >
                        {est.tarifaDesde
                          ? `Desde $${est.tarifaDesde} USD/noche`
                          : 'Consultar por WhatsApp'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-[#627D98] dark:text-[#8EA4BE]">
                      Verificación
                    </td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3 space-y-1">
                        {est.tieneSelloHDV && (
                          <div className="text-[#1456A0] dark:text-[#63A4FF] font-bold">
                            Sello HDV
                          </div>
                        )}
                        {est.esCircuitoExcelencia && (
                          <div className="text-[#102A43] dark:text-[#F5C928] font-bold">
                            Circuito Excelencia
                          </div>
                        )}
                        {!est.tieneSelloHDV && !est.esCircuitoExcelencia && (
                          <span className="text-[#627D98] dark:text-[#8EA4BE]">
                            Listado verificado
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-[#627D98] dark:text-[#8EA4BE] align-top">
                      Servicios
                    </td>
                    {establecimientosComparados.map((est) => (
                      <td
                        key={est.id}
                        className="py-3 px-3 text-[#334E68] dark:text-[#CBD5E1] align-top leading-relaxed"
                      >
                        {est.servicios.length > 0
                          ? est.servicios.slice(0, 6).join(' · ')
                          : 'Consultar directamente'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-[#627D98] dark:text-[#8EA4BE]">
                      Acción
                    </td>
                    {establecimientosComparados.map((est) => (
                      <td key={est.id} className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(est.slug)}
                          className={AMANO_BTN_PRIMARY}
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

      {/* SECCIÓN 5: MIS SOLICITUDES DE RESERVA DIRECTA */}
      {seccion === 'solicitudes' && (
        <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
          <div>
            <h2 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Mis solicitudes de reserva directa
            </h2>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Historial guardado localmente en tu dispositivo. Toda solicitud queda sujeta a confirmación directa del establecimiento.
            </p>
          </div>

          {solicitudes.length === 0 ? (
            <EmptyState
              titulo="Sin solicitudes registradas"
              descripcion="Todavía no has generado ninguna solicitud directa por WhatsApp desde el catálogo."
              etiquetaAccion="Explorar alojamientos"
              onAccion={() => setSeccion('alojamientos')}
              icono={IconTareas}
              variante="explorar"
              compacto
            />
          ) : (
            <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854] border border-[#E2E7EE] dark:border-[#233854] rounded-xl overflow-hidden">
              {solicitudes.map((sol) => {
                const waUrl = construirUrlWhatsAppReserva(sol);
                const msg = construirMensajeWhatsAppReserva(sol);
                return (
                  <div
                    key={sol.codigoSolicitud}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#14243A]"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                          {sol.codigoSolicitud}
                        </span>
                        <span className="text-[#102A43] dark:text-[#F5C928] font-bold">
                          · Pendiente de confirmación
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => abrirDetalle(sol.establecimientoSlug)}
                        className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] hover:text-[#1456A0] dark:hover:text-[#63A4FF] text-left block"
                      >
                        {sol.establecimientoNombre}
                      </button>
                      <div className="text-xs text-[#627D98] dark:text-[#8EA4BE] flex flex-wrap items-center gap-x-2 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <IconUbicacion className="w-3.5 h-3.5" />
                          {sol.ubicacionLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sol.totalHuespedes} personas</span>
                        {sol.fechaEntrada && (
                          <>
                            <span aria-hidden="true">·</span>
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
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] hover:opacity-92 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                        >
                          <IconComunicaciones className="w-3.5 h-3.5 amano-icon-on-accent" />
                          <span>Reabrir WhatsApp</span>
                          <IconEnlaceExterno className="w-3 h-3 opacity-80 amano-icon-on-accent" />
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
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-[#102A43] dark:text-[#F5F7FA] text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        {copiadoCodigo === sol.codigoSolicitud ? (
                          <>
                            <IconCheckCirculo className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <IconCopiar className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSolicitudes(eliminarSolicitudGuardada(sol.codigoSolicitud))
                        }
                        aria-label={`Eliminar solicitud ${sol.codigoSolicitud}`}
                        className="min-h-[40px] w-10 rounded-xl border border-[#E2E7EE] dark:border-[#233854] hover:border-[#D7263D] text-[#627D98] dark:text-[#8EA4BE] hover:text-[#B91C2E] dark:hover:text-[#E34A59] flex items-center justify-center transition"
                      >
                        <IconEliminar className="w-4 h-4" />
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
