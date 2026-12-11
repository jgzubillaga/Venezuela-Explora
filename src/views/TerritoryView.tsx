import React, { useState, useMemo, useEffect } from 'react';
import { ESTADOS_VENEZUELA, getCensusSumCheck } from '../data/venezuelaData';
import { METADATOS_TERRITORIALES_COMPLEMENTARIOS } from '../data/provitaUbigeoData';
import { VenezuelaMap } from '../components/VenezuelaMap';
import { generarPdfEstado } from '../services/pdfService';
import { compartirContenido } from '../services/shareService';
import { postalService, DetalleCodigoPostal, ResultadoBusquedaPostal } from '../services/postalService';
import { useFavoritos } from '../hooks/useFavoritos';
import {
  AMANO_CARD_CLASS,
  AMANO_SUBCARD_CLASS,
  AMANO_INPUT_CLASS,
  BackLinkButton,
} from '../components/ui/DesignSystem';
import {
  IconBrujula,
  IconBuscar,
  IconCheck,
  IconCerrar,
  IconChevronDerecha,
  IconCompartir,
  IconDescargar,
  IconDestello,
  IconDocumentos,
  IconEscudo,
  IconExplorar,
  IconFavoritos,
  IconFinanzas,
  IconInfo,
  IconMapa,
  IconOrdenar,
  IconPatrimonio,
  IconPostales,
  IconRutas,
  IconServicios,
  IconUbicacion,
} from '../components/brand/AManoIcons';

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
          if (
            tabParam === 'postal' ||
            tabParam === 'division' ||
            tabParam === 'geografia' ||
            tabParam === 'economia' ||
            tabParam === 'cultura' ||
            tabParam === 'censo'
          ) {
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
    postalService
      .obtenerCodigosPorEstado(estadoActivo.id)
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
    postalService
      .obtenerDetalle(codigoSeleccionado)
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

  // Búsqueda postal rápida global si el usuario escribe 3+ caracteres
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

  const metaComplementarios = useMemo(() => {
    if (!estadoActivo) return null;
    return METADATOS_TERRITORIALES_COMPLEMENTARIOS[estadoActivo.id] || null;
  }, [estadoActivo]);

  const municipioActivo = useMemo(() => {
    if (!estadoActivo || !municipioSeleccionadoId) return null;
    return estadoActivo.municipios.find((m) => m.id === municipioSeleccionadoId) || null;
  }, [estadoActivo, municipioSeleccionadoId]);

  const parroquiaActiva = useMemo(() => {
    if (!municipioActivo || !parroquiaSeleccionadaId) return null;
    return municipioActivo.parroquias.find((p) => p.id === parroquiaSeleccionadaId) || null;
  }, [municipioActivo, parroquiaSeleccionadaId]);

  const municipioCapitalEstatal = useMemo(() => {
    if (!estadoActivo) return null;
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
      {/* 1. ENCABEZADO CON MIGAS DE PAN JERÁRQUICAS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
        <div className="space-y-1">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-[#627D98] dark:text-[#8EA4BE] font-medium">
            <button
              type="button"
              onClick={() => handleSeleccionarEstadoLocal(null)}
              className="hover:text-[#1456A0] dark:hover:text-[#63A4FF] flex items-center gap-1 transition"
            >
              <IconMapa className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Venezuela (25 Entidades)</span>
            </button>

            {estadoActivo && (
              <>
                <IconChevronDerecha className="w-3.5 h-3.5 opacity-60" />
                <button
                  type="button"
                  onClick={() => {
                    handleSeleccionarMunicipioLocal(null);
                    handleSeleccionarParroquiaLocal(null);
                  }}
                  className={`transition hover:text-[#1456A0] dark:hover:text-[#63A4FF] ${
                    !municipioActivo ? 'text-[#102A43] dark:text-[#F5F7FA] font-black' : ''
                  }`}
                >
                  {estadoActivo.nombre}
                </button>
              </>
            )}

            {municipioActivo && (
              <>
                <IconChevronDerecha className="w-3.5 h-3.5 opacity-60" />
                <button
                  type="button"
                  onClick={() => handleSeleccionarParroquiaLocal(null)}
                  className={`transition hover:text-[#1456A0] dark:hover:text-[#63A4FF] ${
                    !parroquiaActiva ? 'text-[#102A43] dark:text-[#F5F7FA] font-black' : ''
                  }`}
                >
                  Mnp. {municipioActivo.nombre}
                </button>
              </>
            )}

            {parroquiaActiva && (
              <>
                <IconChevronDerecha className="w-3.5 h-3.5 opacity-60" />
                <span className="text-[#102A43] dark:text-[#F5F7FA] font-black">
                  Pq. {parroquiaActiva.nombre}
                </span>
              </>
            )}
          </nav>

          <h1 className="text-2xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA] leading-tight">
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
          <IconBuscar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] pointer-events-none" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar estado, municipio o código postal..."
            className={`${AMANO_INPUT_CLASS} pl-10 pr-9`}
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA]"
              aria-label="Limpiar búsqueda territorial"
            >
              <IconCerrar className="w-3.5 h-3.5" />
            </button>
          )}
          {resultadosBusquedaPostalGlobal.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] rounded-xl shadow-lg z-30 p-2 space-y-1">
              <span className="text-[10px] font-bold text-[#627D98] dark:text-[#8EA4BE] uppercase px-2 block">
                Zonas y Códigos Postales Encontrados
              </span>
              {resultadosBusquedaPostalGlobal.map((r, idx) => (
                <button
                  type="button"
                  key={`${r.codigo_postal}-${idx}`}
                  onClick={() => {
                    onSeleccionarEstado(r.estado_id);
                    setPestañaEstado('postal');
                    setCodigoSeleccionado(r.codigo_postal);
                    setBusqueda('');
                    setResultadosBusquedaPostalGlobal([]);
                  }}
                  className="w-full min-h-[42px] text-left px-2.5 py-1.5 rounded-lg hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] text-xs flex items-center justify-between group transition"
                >
                  <div className="min-w-0 pr-2">
                    <span className="font-black text-[#1456A0] dark:text-[#63A4FF]">
                      CP {r.codigo_postal}
                    </span>
                    <span className="text-[#334E68] dark:text-[#CBD5E1] text-[11px] block truncate">
                      {r.zona_coincidente || r.parroquia_coincidente || r.municipio_coincidente || r.ciudad} · {r.estado_nombre}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] capitalize shrink-0">
                    {r.tipo_zona}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selector rápido móvil */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 bg-[#F1F3F6] dark:bg-[#1B2F4A] rounded-xl border border-[#E2E7EE] dark:border-[#233854]">
        <button
          type="button"
          onClick={() => setVistaMovil('mapa')}
          className={`min-h-[44px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            vistaMovil === 'mapa'
              ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-2xs'
              : 'text-[#334E68] dark:text-[#CBD5E1]'
          }`}
        >
          <IconMapa className={`w-4 h-4 ${vistaMovil === 'mapa' ? 'amano-icon-on-accent' : ''}`} />
          <span>Mapa interactivo</span>
        </button>
        <button
          type="button"
          onClick={() => setVistaMovil('lista')}
          className={`min-h-[44px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            vistaMovil === 'lista'
              ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-2xs'
              : 'text-[#334E68] dark:text-[#CBD5E1]'
          }`}
        >
          <IconOrdenar className={`w-4 h-4 ${vistaMovil === 'lista' ? 'amano-icon-on-accent' : ''}`} />
          <span>Estados ({estadosFiltrados.length})</span>
        </button>
      </div>

      {/* 2. GRID PRINCIPAL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA */}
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

          <div className={`${vistaMovil === 'lista' ? 'block' : 'hidden lg:block'} ${AMANO_CARD_CLASS} p-4 space-y-3`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider">
                Entidades Federales ({estadosFiltrados.length} de 25)
              </span>
              {estadoSeleccionadoId && (
                <button
                  type="button"
                  onClick={() => handleSeleccionarEstadoLocal(null)}
                  className="text-xs text-[#1456A0] dark:text-[#63A4FF] hover:underline font-bold"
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
                    type="button"
                    key={est.id}
                    onClick={() => handleSeleccionarEstadoLocal(est.id)}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-left text-xs transition truncate ${
                      isSelected
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white font-black shadow-xs'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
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

        {/* COLUMNA DERECHA */}
        <div className="lg:col-span-6 space-y-4">
          {parroquiaActiva && municipioActivo && estadoActivo ? (
            <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
                <BackLinkButton
                  onClick={() => handleSeleccionarParroquiaLocal(null)}
                  etiqueta={`Volver al Municipio ${municipioActivo.nombre}`}
                />
                <button
                  type="button"
                  onClick={handleCompartir}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] transition flex items-center justify-center"
                  title="Compartir parroquia"
                  aria-label="Compartir parroquia"
                >
                  {copiado ? <IconCheck className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" /> : <IconCompartir className="w-4 h-4" />}
                </button>
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                  Ficha Parroquial Oficial
                </span>
                <h3 className="text-2xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                  Parroquia {parroquiaActiva.nombre}
                </h3>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
                  Municipio {municipioActivo.nombre} · Estado {estadoActivo.nombre}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-0.5`}>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Cabecera Parroquial:</span>
                  <div className="font-black text-[#102A43] dark:text-[#F5F7FA]">
                    {parroquiaActiva.capital || municipioActivo.capital}
                  </div>
                </div>

                <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-0.5`}>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Población (Censo 2011):</span>
                  <div className="font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                    {parroquiaActiva.poblacion
                      ? `${parroquiaActiva.poblacion.toLocaleString('es-VE')} habs.`
                      : 'Dato censal parroquial no disponible'}
                  </div>
                  <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block">
                    {parroquiaActiva.poblacion ? 'INE Censo 2011' : 'No desglosado por el INE en 2011'}
                  </span>
                </div>
              </div>

              {parroquiaActiva.ciudades.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                    Localidades y Asentamientos en esta Parroquia:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {parroquiaActiva.ciudades.map((c) => (
                      <span
                        key={c.id}
                        className="px-2.5 py-1 rounded-lg bg-[#1456A0]/10 dark:bg-[#3979C9]/25 border border-[#1456A0]/20 dark:border-[#63A4FF]/25 text-[#1456A0] dark:text-[#F5F7FA] text-xs font-bold"
                      >
                        {c.nombre}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : municipioActivo && estadoActivo ? (
            <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
                <BackLinkButton
                  onClick={() => handleSeleccionarMunicipioLocal(null)}
                  etiqueta={`Volver a la Ficha del Estado ${estadoActivo.nombre}`}
                />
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
                    className={`min-h-[38px] min-w-[38px] rounded-xl border transition flex items-center justify-center ${
                      estaGuardado(`mun:${estadoActivo.id}:${municipioActivo.id}`)
                        ? 'bg-[#F5C928]/16 border-[#F5C928]/60 text-[#102A43] dark:text-[#F5C928]'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] text-[#334E68] dark:text-[#CBD5E1]'
                    }`}
                    title="Guardar municipio en favoritos"
                    aria-label="Guardar municipio en favoritos"
                  >
                    <IconFavoritos
                      className="w-4 h-4"
                      filled={estaGuardado(`mun:${estadoActivo.id}:${municipioActivo.id}`)}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={handleCompartir}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] transition flex items-center justify-center"
                    title="Compartir municipio"
                    aria-label="Compartir municipio"
                  >
                    {copiado ? <IconCheck className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" /> : <IconCompartir className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                  Municipio Autónomo · Código Territorial: {municipioActivo.codigo_territorial}
                </span>
                <h3 className="text-2xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                  Municipio {municipioActivo.nombre}
                </h3>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
                  Estado {estadoActivo.nombre} · Capital Municipal:{' '}
                  <strong className="text-[#102A43] dark:text-[#F5F7FA]">{municipioActivo.capital}</strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Población (Censo 2011):</span>
                  <div className="text-lg font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                    {municipioActivo.poblacion.toLocaleString('es-VE')} habs.
                  </div>
                  <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Fuente: INE Censo 2011</span>
                </div>

                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Parroquias Oficiales:</span>
                  <div className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums">
                    {municipioActivo.parroquias.length}
                  </div>
                  <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">División Parroquial</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                  <span className="flex items-center gap-1.5">
                    <IconExplorar className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                    <span>Parroquias de {municipioActivo.nombre} ({municipioActivo.parroquias.length})</span>
                  </span>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] font-normal">
                    Toca para abrir ficha
                  </span>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {municipioActivo.parroquias.map((pq) => (
                    <button
                      type="button"
                      key={pq.id}
                      onClick={() => handleSeleccionarParroquiaLocal(pq.id)}
                      className="w-full text-left p-2.5 rounded-xl border border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A] hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition text-xs flex items-center justify-between group"
                    >
                      <div>
                        <div className="font-bold text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF]">
                          Pq. {pq.nombre}
                        </div>
                        <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                          Cabecera: {pq.capital || municipioActivo.capital} ·{' '}
                          {pq.poblacion
                            ? `${pq.poblacion.toLocaleString('es-VE')} habs.`
                            : 'Dato censal parroquial no disponible'}
                        </div>
                      </div>
                      <IconChevronDerecha className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] group-hover:translate-x-0.5 transition" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : estadoActivo ? (
            <div className={`${AMANO_CARD_CLASS} p-5 space-y-5`}>
              {/* Encabezado del Estado */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
                <div>
                  <p className="text-[11px] font-medium text-[#627D98] dark:text-[#8EA4BE] tabular-nums mb-1">
                    <span className="font-bold text-[#1456A0] dark:text-[#63A4FF]">Código {estadoActivo.codigo}</span>
                    {metaComplementarios && (
                      <>
                        <span className="mx-1.5 opacity-40">·</span>
                        <span title="Código oficial INE UBIGEO">UBIGEO {metaComplementarios.codigo_ine_ubigeo}</span>
                        <span className="mx-1.5 opacity-40">·</span>
                        <span title="Estándar ISO 3166-2:VE">ISO {metaComplementarios.codigo_iso}</span>
                      </>
                    )}
                  </p>
                  <h2 className="text-2xl font-black text-[#102A43] dark:text-[#F5F7FA]">
                    {estadoActivo.nombre}
                  </h2>
                  <div className="text-xs text-[#334E68] dark:text-[#CBD5E1] flex flex-wrap items-center gap-2 mt-1">
                    <span className="flex items-center gap-1">
                      <IconUbicacion className="w-3.5 h-3.5 text-[#B91C2E] dark:text-[#E34A59] amano-icon-mono" />
                      <span>
                        Capital: <strong className="text-[#102A43] dark:text-[#F5F7FA]">{estadoActivo.capital}</strong>
                      </span>
                    </span>
                    <span className="opacity-40">·</span>
                    <span>Gentilicio: {estadoActivo.gentilicio}</span>
                  </div>

                  {municipioCapitalEstatal && (
                    <button
                      type="button"
                      onClick={() => handleSeleccionarMunicipioLocal(municipioCapitalEstatal.id)}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-[#1456A0] dark:text-[#63A4FF] hover:underline font-bold bg-[#F1F3F6] dark:bg-[#1B2F4A] px-2.5 py-1.5 rounded-lg border border-[#E2E7EE] dark:border-[#233854]"
                    >
                      <IconPatrimonio className="w-3.5 h-3.5" />
                      <span>Capital ubicada en el Municipio {municipioCapitalEstatal.nombre}</span>
                      <IconChevronDerecha className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Acciones */}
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
                    className={`min-h-[40px] min-w-[40px] rounded-xl border transition flex items-center justify-center ${
                      estaGuardado(`est:${estadoActivo.id}`)
                        ? 'bg-[#F5C928]/16 border-[#F5C928]/60 text-[#102A43] dark:text-[#F5C928]'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] text-[#334E68] dark:text-[#CBD5E1]'
                    }`}
                    title="Guardar estado en favoritos"
                    aria-label="Guardar estado en favoritos"
                  >
                    <IconFavoritos className="w-4 h-4" filled={estaGuardado(`est:${estadoActivo.id}`)} />
                  </button>
                  <button
                    type="button"
                    onClick={() => generarPdfEstado(estadoActivo)}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:bg-[#1456A0] hover:text-white dark:hover:bg-[#3979C9] dark:hover:text-white transition flex items-center justify-center"
                    title="Descargar Ficha Territorial en PDF"
                    aria-label="Descargar ficha territorial en PDF"
                  >
                    <IconDescargar className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCompartir}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:bg-[#1456A0] hover:text-white dark:hover:bg-[#3979C9] dark:hover:text-white transition flex items-center justify-center"
                    title="Compartir información del estado"
                    aria-label="Compartir información del estado"
                  >
                    {copiado ? <IconCheck className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" /> : <IconCompartir className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {(onAbrirDirectorio || onAbrirTransporte) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onAbrirDirectorio && (
                    <button
                      type="button"
                      onClick={() => onAbrirDirectorio(estadoActivo.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] transition flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <IconServicios className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] shrink-0" />
                        <span className="truncate">Servicios en {estadoActivo.nombre}</span>
                      </span>
                      <IconChevronDerecha className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] shrink-0" />
                    </button>
                  )}
                  {onAbrirTransporte && (
                    <button
                      type="button"
                      onClick={() => onAbrirTransporte(estadoActivo.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] transition flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <IconRutas className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] shrink-0" />
                        <span className="truncate">Transporte en {estadoActivo.nombre}</span>
                      </span>
                      <IconChevronDerecha className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] shrink-0" />
                    </button>
                  )}
                </div>
              )}

              {/* Indicadores Principales */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <p className="text-[#627D98] dark:text-[#8EA4BE] font-medium">Población (Censo 2011)</p>
                  <p className="text-lg font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                    {estadoActivo.poblacion_censo_2011.toLocaleString('es-VE')} habs.
                  </p>
                  <p className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] mt-0.5">Fuente: INE Censo 2011</p>
                </div>

                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <p className="text-[#627D98] dark:text-[#8EA4BE] font-medium">Superficie Territorial</p>
                  <p className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums">
                    {estadoActivo.superficie_km2.toLocaleString('es-VE')} km²
                  </p>
                  <p className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] mt-0.5 tabular-nums">
                    Densidad: {(estadoActivo.poblacion_censo_2011 / estadoActivo.superficie_km2).toFixed(1)} hab/km²
                  </p>
                </div>
              </div>

              {/* Pestañas de la Ficha Temática */}
              <div className="flex items-center gap-1.5 border-b border-[#E2E7EE] dark:border-[#233854] pb-2.5 overflow-x-auto">
                {(
                  [
                    { id: 'division', label: `Municipios (${estadoActivo.total_municipios})`, icon: IconPatrimonio },
                    { id: 'geografia', label: 'Geografía y Límites', icon: IconMapa },
                    { id: 'economia', label: 'Economía', icon: IconFinanzas },
                    { id: 'cultura', label: 'Cultura e Historia', icon: IconDestello },
                    { id: 'censo', label: 'Marco Censal', icon: IconDocumentos },
                    { id: 'postal', label: `Zonas Postales (${codigosEstado.length})`, icon: IconPostales },
                  ] as const
                ).map((t) => {
                  const Icono = t.icon;
                  const activo = pestañaEstado === t.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setPestañaEstado(t.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                        activo
                          ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                          : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0]'
                      }`}
                    >
                      <Icono className={`w-3.5 h-3.5 ${activo ? 'amano-icon-on-accent' : ''}`} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* CONTENIDO SEGÚN PESTAÑA */}
              {pestañaEstado === 'division' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#627D98] dark:text-[#8EA4BE]">
                    <span>
                      Lista completa de los <strong className="text-[#102A43] dark:text-[#F5F7FA]">{estadoActivo.municipios.length} municipios</strong>:
                    </span>
                    <span className="tabular-nums">Total parroquias: {estadoActivo.total_parroquias}</span>
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {estadoActivo.municipios.map((mun) => (
                      <div
                        key={mun.id}
                        className="p-3 rounded-xl border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] bg-[#F1F3F6]/70 dark:bg-[#0D1726] transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleSeleccionarMunicipioLocal(mun.id)}
                            className="text-left font-black text-xs sm:text-sm text-[#102A43] dark:text-[#F5F7FA] hover:text-[#1456A0] dark:hover:text-[#63A4FF] transition"
                          >
                            Municipio {mun.nombre}
                          </button>
                          <span className="text-xs font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums shrink-0">
                            {mun.poblacion.toLocaleString('es-VE')} habs.
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                          <span>
                            Capital: <strong className="text-[#102A43] dark:text-[#F5F7FA]">{mun.capital}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSeleccionarMunicipioLocal(mun.id)}
                            className="text-[#1456A0] dark:text-[#63A4FF] hover:underline font-bold flex items-center gap-0.5"
                          >
                            <span>Ver {mun.parroquias.length} parroquias</span>
                            <IconChevronDerecha className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pestañaEstado === 'geografia' && (
                <div className="space-y-3 text-xs leading-relaxed">
                  {estadoActivo.limites && (
                    <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1`}>
                      <div className="font-black text-[#102A43] dark:text-[#F5F7FA]">Límites Territoriales:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-[#334E68] dark:text-[#CBD5E1]">
                        <div><strong>Norte:</strong> {estadoActivo.limites.norte}</div>
                        <div><strong>Sur:</strong> {estadoActivo.limites.sur}</div>
                        <div><strong>Este:</strong> {estadoActivo.limites.este}</div>
                        <div><strong>Oeste:</strong> {estadoActivo.limites.oeste}</div>
                      </div>
                    </div>
                  )}

                  {estadoActivo.geografia && (
                    <div className="p-3 bg-[#1456A0]/8 dark:bg-[#3979C9]/18 rounded-xl border border-[#1456A0]/20 dark:border-[#63A4FF]/20 space-y-2">
                      <div>
                        <strong className="text-[#102A43] dark:text-[#F5F7FA] block">Relieve y Paisaje:</strong>
                        <p className="text-[#334E68] dark:text-[#CBD5E1] text-[11px]">{estadoActivo.geografia.relieve}</p>
                      </div>
                      <div>
                        <strong className="text-[#102A43] dark:text-[#F5F7FA] block">Hidrografía y Cuencas:</strong>
                        <p className="text-[#334E68] dark:text-[#CBD5E1] text-[11px]">{estadoActivo.geografia.hidrografia}</p>
                      </div>
                      <div>
                        <strong className="text-[#102A43] dark:text-[#F5F7FA] block">Ríos Principales:</strong>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {estadoActivo.geografia.rios_principales?.map((r, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-white dark:bg-[#14243A] text-[11px] border border-[#E2E7EE] dark:border-[#233854] text-[#1456A0] dark:text-[#63A4FF] font-bold">
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <strong className="text-[#102A43] dark:text-[#F5F7FA] block">Clima:</strong>
                        <p className="text-[#334E68] dark:text-[#CBD5E1] text-[11px]">{estadoActivo.geografia.clima}</p>
                      </div>
                      {estadoActivo.geografia.parques_nacionales && estadoActivo.geografia.parques_nacionales.length > 0 && (
                        <div>
                          <strong className="text-[#102A43] dark:text-[#F5F7FA] block">Parques Nacionales y Monumentos:</strong>
                          <ul className="list-disc list-inside text-[11px] text-[#334E68] dark:text-[#CBD5E1] mt-1">
                            {estadoActivo.geografia.parques_nacionales.map((pn, i) => (
                              <li key={i}>{pn}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {metaComplementarios && (
                    <div className="p-3 bg-[#1456A0]/8 dark:bg-[#3979C9]/18 rounded-xl border border-[#1456A0]/25 space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5 text-xs">
                          <IconPatrimonio className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                          <span>Ecorregiones y Biomas (Geoportal Provita)</span>
                        </strong>
                        <span className="text-[10px] text-[#1456A0] dark:text-[#63A4FF] font-bold">
                          Red ABRAE
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-lg bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854]">
                          <span className="text-[#627D98] dark:text-[#8EA4BE] font-medium block">Ecorregión Provita:</span>
                          <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">{metaComplementarios.ecorregion_provita}</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854]">
                          <span className="text-[#627D98] dark:text-[#8EA4BE] font-medium block">Bioma Predominante:</span>
                          <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">{metaComplementarios.bioma_provita}</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] pt-0.5">
                        Fuente de enriquecimiento ecológico: {metaComplementarios.fuente_ambiental}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {pestañaEstado === 'economia' && (
                <div className="space-y-3 text-xs leading-relaxed">
                  {estadoActivo.economia_info && (
                    <div className="p-4 bg-[#1456A0]/8 dark:bg-[#3979C9]/18 rounded-xl border border-[#1456A0]/25 space-y-2.5">
                      <div className="font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
                        <IconFinanzas className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                        <span>Sectores Económicos Principales</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {estadoActivo.economia_info.sectores_principales?.map((sec, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] text-[11px] font-bold">
                            {sec}
                          </span>
                        ))}
                      </div>
                      <div className="pt-2 text-[#334E68] dark:text-[#CBD5E1] text-xs">
                        <strong className="block text-[#102A43] dark:text-[#F5F7FA] mb-0.5">Dinámica Productiva:</strong>
                        <p>{estadoActivo.economia_info.actividades_productivas}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {pestañaEstado === 'cultura' && (
                <div className="space-y-3 text-xs leading-relaxed">
                  {estadoActivo.cultura && (
                    <div className="space-y-3">
                      <div className="p-3 bg-[#F5C928]/16 dark:bg-[#F5C928]/15 rounded-xl border border-[#F5C928]/55 space-y-1">
                        <strong className="text-[#102A43] dark:text-[#F5C928] font-black block">Reseña Histórica:</strong>
                        <p className="text-[#334E68] dark:text-[#CBD5E1] text-xs">{estadoActivo.cultura.historia_resumen}</p>
                      </div>

                      {[
                        { titulo: 'Gastronomía Típica:', items: estadoActivo.cultura.gastronomia },
                        { titulo: 'Festividades y Tradiciones:', items: estadoActivo.cultura.festividades },
                        { titulo: 'Patrimonio y Monumentos:', items: estadoActivo.cultura.patrimonio },
                      ].map((blk) => (
                        <div key={blk.titulo} className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1.5`}>
                          <strong className="text-[#102A43] dark:text-[#F5F7FA] font-black block">{blk.titulo}</strong>
                          <div className="flex flex-wrap gap-1.5">
                            {blk.items?.map((item, i) => (
                              <span key={i} className="px-2 py-0.5 rounded bg-white dark:bg-[#14243A] text-[11px] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA]">
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {pestañaEstado === 'censo' && (
                <div className="space-y-3 text-xs leading-relaxed">
                  <div className="p-4 bg-[#1456A0]/10 dark:bg-[#3979C9]/20 rounded-xl border border-[#1456A0]/20 dark:border-[#63A4FF]/25 space-y-2">
                    <div className="font-black text-[#1456A0] dark:text-[#F5F7FA] flex items-center gap-1.5">
                      <IconEscudo className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                      <span>Ficha Censal y Fuentes Cartográficas Oficiales</span>
                    </div>
                    <p className="text-[#334E68] dark:text-[#CBD5E1]">
                      Datos procedentes del <strong>XIV Censo Nacional de Población y Vivienda 2011</strong> ejecutado por el Instituto Nacional de Estadística (INE).
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 tabular-nums">
                      <div className="p-2 bg-white dark:bg-[#14243A] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                        Población Censada: <strong>{estadoActivo.poblacion_censo_2011.toLocaleString('es-VE')}</strong>
                      </div>
                      <div className="p-2 bg-white dark:bg-[#14243A] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                        Año de Referencia: <strong>2011 (INE)</strong>
                      </div>
                    </div>
                  </div>

                  <div className={`${AMANO_SUBCARD_CLASS} p-3 text-[11px] text-[#334E68] dark:text-[#CBD5E1] space-y-1`}>
                    <strong className="text-[#102A43] dark:text-[#F5F7FA] block">Soberanía e Integridad Cartográfica:</strong>
                    <p>
                      Cartografía elaborada en estricto apego a las líneas base del Instituto Geográfico de Venezuela Simón Bolívar (IGVSB) y el marco del <strong>Acuerdo de Ginebra de 1966</strong> respecto a los 159.542 km² de la Guayana Esequiba.
                    </p>
                  </div>
                </div>
              )}

              {pestañaEstado === 'postal' && (
                <div className="space-y-4 text-xs leading-relaxed">
                  <div className="p-4 bg-[#1456A0]/8 dark:bg-[#3979C9]/18 rounded-xl border border-[#1456A0]/20 dark:border-[#63A4FF]/20 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-[#1456A0] dark:bg-[#3979C9] text-white rounded-lg">
                          <IconPostales className="w-4 h-4 amano-icon-on-accent" />
                        </div>
                        <div>
                          <h4 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                            Zonas y Códigos Postales · {estadoActivo.nombre}
                          </h4>
                          <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                            Fuente Oficial: IPOSTEL / Compilación MadGeoTools (GPLv3)
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold bg-white dark:bg-[#14243A] text-[#1456A0] dark:text-[#63A4FF] px-2.5 py-1 rounded-lg border border-[#E2E7EE] dark:border-[#233854] tabular-nums">
                        {codigosEstado.length} códigos únicos
                      </span>
                    </div>

                    <p className="text-[#334E68] dark:text-[#CBD5E1] text-[11px] pt-1">
                      En Venezuela, los códigos postales son asignados por IPOSTEL con un formato estándar de <strong>4 dígitos numéricos</strong> (preservando ceros iniciales).
                    </p>
                  </div>

                  {cargandoCodigos ? (
                    <div className={`${AMANO_SUBCARD_CLASS} p-8 text-center text-[#627D98] dark:text-[#8EA4BE]`}>
                      <div className="w-6 h-6 border-2 border-[#1456A0] dark:border-[#63A4FF] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <span>Consultando base de códigos postales...</span>
                    </div>
                  ) : codigosEstado.length === 0 ? (
                    <div className={`${AMANO_SUBCARD_CLASS} p-6 text-center space-y-2`}>
                      <IconInfo className="w-6 h-6 text-[#627D98] dark:text-[#8EA4BE] mx-auto" />
                      <p className="font-bold text-[#102A43] dark:text-[#F5F7FA]">
                        Sin Códigos Postales Estándar Asignados
                      </p>
                      <p className="text-[#627D98] dark:text-[#8EA4BE] text-[11px] max-w-md mx-auto">
                        La entidad <strong>{estadoActivo.nombre}</strong> cuenta con un estatus territorial especial que no posee códigos postales estándar de 4 dígitos en la guía nacional de IPOSTEL.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row items-center gap-2">
                        <div className="relative w-full">
                          <IconBuscar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#627D98] dark:text-[#8EA4BE]" />
                          <input
                            type="text"
                            value={filtroPostalTexto}
                            onChange={(e) => setFiltroPostalTexto(e.target.value)}
                            placeholder={`Filtrar códigos de ${estadoActivo.nombre}...`}
                            className={`${AMANO_INPUT_CLASS} pl-8 pr-3`}
                          />
                        </div>
                        {filtroPostalTexto && (
                          <button
                            type="button"
                            onClick={() => setFiltroPostalTexto('')}
                            className="text-xs text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] whitespace-nowrap px-2"
                          >
                            Limpiar
                          </button>
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] block">
                          Selecciona un Código Postal ({codigosEstadoFiltrados.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1.5 bg-[#F1F3F6] dark:bg-[#0D1726] rounded-xl border border-[#E2E7EE] dark:border-[#233854]">
                          {codigosEstadoFiltrados.map((codigo) => {
                            const isSelected = codigo === codigoSeleccionado;
                            return (
                              <button
                                type="button"
                                key={codigo}
                                onClick={() => handleSeleccionarCodigoPostal(codigo)}
                                className={`min-h-[44px] min-w-[64px] px-3 py-2 rounded-xl text-xs font-black tabular-nums transition flex items-center justify-center gap-1 ${
                                  isSelected
                                    ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                                    : 'bg-white dark:bg-[#14243A] text-[#102A43] dark:text-[#F5F7FA] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0]'
                                }`}
                              >
                                <IconPostales className={`w-3 h-3 opacity-75 ${isSelected ? 'amano-icon-on-accent' : ''}`} />
                                <span>{codigo}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {cargandoDetalle ? (
                        <div className={`${AMANO_SUBCARD_CLASS} p-6 text-center text-[#627D98] dark:text-[#8EA4BE]`}>
                          <div className="w-5 h-5 border-2 border-[#1456A0] dark:border-[#63A4FF] border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
                          <span className="text-xs">Cargando desglose de zonas...</span>
                        </div>
                      ) : detalleCodigo ? (
                        <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums tracking-wider">
                                CP {detalleCodigo.codigo_postal}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                                  detalleCodigo.tipo_zona === 'urbana'
                                    ? 'bg-[#1456A0]/14 text-[#1456A0] dark:text-[#63A4FF]'
                                    : 'bg-[#F5C928]/20 text-[#102A43] dark:text-[#F5C928]'
                                }`}
                              >
                                {detalleCodigo.tipo_zona === 'urbana' ? 'Zona Urbana' : 'Zona Rural'}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                              {detalleCodigo.estado_validacion}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div className={`${AMANO_SUBCARD_CLASS} p-2.5`}>
                              <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block uppercase font-bold">
                                Municipios Cubiertos
                              </span>
                              <div className="font-bold text-[#102A43] dark:text-[#F5F7FA] truncate" title={detalleCodigo.municipios.join(', ')}>
                                {detalleCodigo.municipios.join(', ') || 'N/D'}
                              </div>
                            </div>
                            <div className={`${AMANO_SUBCARD_CLASS} p-2.5`}>
                              <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block uppercase font-bold">
                                Parroquias
                              </span>
                              <div className="font-bold text-[#102A43] dark:text-[#F5F7FA] truncate" title={detalleCodigo.parroquias.join(', ')}>
                                {detalleCodigo.parroquias.join(', ') || 'N/D'}
                              </div>
                            </div>
                            <div className={`${AMANO_SUBCARD_CLASS} p-2.5 col-span-2 sm:col-span-1`}>
                              <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block uppercase font-bold">
                                Total Sectores/Zonas
                              </span>
                              <div className="font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                                {detalleCodigo.total_zonas} registradas
                              </div>
                            </div>
                          </div>

                          {detalleCodigo.zonas_muestra && detalleCodigo.zonas_muestra.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] block">
                                Sectores, Avenidas y Barrios ({detalleCodigo.zonas_muestra.length} de {detalleCodigo.total_zonas}):
                              </span>
                              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-[#F1F3F6]/70 dark:bg-[#0D1726] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                                {detalleCodigo.zonas_muestra.map((z, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-1 rounded bg-white dark:bg-[#14243A] text-[11px] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] truncate max-w-full"
                                    title={`${z.nombre} · Mnp. ${z.municipio}, Pq. ${z.parroquia}`}
                                  >
                                    <strong className="text-[#1456A0] dark:text-[#63A4FF]">{z.nombre}</strong>
                                    {z.parroquia ? ` (${z.parroquia})` : ''}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="pt-2 border-t border-[#E2E7EE] dark:border-[#233854] flex flex-col sm:flex-row sm:items-center justify-between text-[10px] text-[#627D98] dark:text-[#8EA4BE] gap-1">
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
            <div className={`${AMANO_CARD_CLASS} p-8 text-center space-y-4`}>
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#1456A0]/12 dark:bg-[#63A4FF]/16 text-[#1456A0] dark:text-[#63A4FF] flex items-center justify-center">
                <IconBrujula className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
                  Selecciona una Entidad en el Mapa o en la Lista
                </h3>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] max-w-sm mx-auto leading-relaxed">
                  Haz clic en cualquiera de los 23 estados, Distrito Capital o Dependencias Federales para examinar sus municipios, parroquias, población INE 2011 y descargar su ficha técnica oficial.
                </p>
              </div>

              <div className="pt-2 text-xs text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                Total de entidades federales: <strong className="text-[#102A43] dark:text-[#F5F7FA]">25</strong> · Municipios:{' '}
                <strong className="text-[#102A43] dark:text-[#F5F7FA]">335</strong> · Censo 2011:{' '}
                <strong className="text-[#102A43] dark:text-[#F5F7FA]">{censusCheck.totalOficial.toLocaleString('es-VE')} habitantes</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
