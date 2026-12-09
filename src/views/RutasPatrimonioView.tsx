/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo Rutas Culturales y Patrimonio de Venezuela
 * Integra el modelo relacional y datos de RutasVenezuela-grupo4 y SBD_G9
 * directamente con el núcleo territorial y turístico de Venezuela Explora.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CatalogoRutasPatrimonioRespuesta,
  EvaluacionRuta,
  IncidenciaCampo,
  ReportesPatrimonioRespuesta,
  guardarEvaluacionLocal,
  guardarIncidenciaLocal,
  leerEvaluacionesLocales,
  leerIncidenciasLocales,
  obtenerCatalogoRutasPatrimonio,
  obtenerReportesPatrimonio,
} from '../services/rutasPatrimonioService';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BedDouble,
  Bus,
  Calendar,
  ChevronDown,
  Clock,
  Compass,
  ExternalLink,
  Landmark,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Route,
  Search,
  Shield,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';

interface RutasPatrimonioViewProps {
  onAbrirTerritorio: (estadoId: string) => void;
  onAbrirHoteles?: (estadoId: string) => void;
}

type TabRutas = 'rutas' | 'hitos' | 'experiencias' | 'comunidad' | 'reportes';

export const RutasPatrimonioView: React.FC<RutasPatrimonioViewProps> = ({
  onAbrirTerritorio,
  onAbrirHoteles,
}) => {
  const [catalogo, setCatalogo] = useState<CatalogoRutasPatrimonioRespuesta | null>(null);
  const [reportes, setReportes] = useState<ReportesPatrimonioRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabRutas>('rutas');
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todos');
  const [dificultadFiltro, setDificultadFiltro] = useState('todas');
  const [soloRA, setSoloRA] = useState(false);
  const [rutaExpandidaId, setRutaExpandidaId] = useState<string | null>(null);

  // Reportes y evaluaciones añadidas por el usuario en su dispositivo
  const [incidenciasLocales, setIncidenciasLocales] = useState<IncidenciaCampo[]>(() => leerIncidenciasLocales());
  const [evaluacionesLocales, setEvaluacionesLocales] = useState<EvaluacionRuta[]>(() => leerEvaluacionesLocales());

  // Formulario rápido de incidencia
  const [incUbicacion, setIncUbicacion] = useState('');
  const [incEntidad, setIncEntidad] = useState('Distrito Capital');
  const [incSeveridad, setIncSeveridad] = useState('medio');
  const [incNarrativa, setIncNarrativa] = useState('');

  // Formulario rápido de evaluación
  const [evalObjetivo, setEvalObjetivo] = useState('');
  const [evalCalif, setEvalCalif] = useState(5);
  const [evalSeg, setEvalSeg] = useState(5);
  const [evalOpinion, setEvalOpinion] = useState('');

  useEffect(() => {
    const aplicarHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#patrimonio')) return;
      const query = hash.includes('?') ? hash.split('?')[1] : '';
      const params = new URLSearchParams(query);
      const t = params.get('tab');
      if (t === 'rutas' || t === 'hitos' || t === 'experiencias' || t === 'comunidad' || t === 'reportes') {
        setTab(t);
      }
      const q = params.get('q');
      if (q !== null) setBusqueda(q);
      const est = params.get('estado');
      if (est) setEstadoFiltro(est);
    };
    aplicarHash();
    window.addEventListener('hashchange', aplicarHash);
    return () => window.removeEventListener('hashchange', aplicarHash);
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    Promise.all([
      obtenerCatalogoRutasPatrimonio(),
      obtenerReportesPatrimonio().catch(() => null),
    ])
      .then(([res, rep]) => {
        if (!cancelado) {
          setCatalogo(res);
          if (rep) setReportes(rep);
          if (res.rutas[0]) {
            setRutaExpandidaId(res.rutas[0].id);
            setEvalObjetivo(res.rutas[0].nombre);
          }
        }
      })
      .catch((err) => {
        if (!cancelado) setError(err?.message || 'No se pudo cargar Rutas Culturales y Patrimonio.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const estadosDisponibles = useMemo(() => {
    if (!catalogo) return [];
    const map = new Map<string, string>();
    catalogo.hitos.forEach((h) => map.set(h.estadoId || h.estado, h.estado));
    return Array.from(map.entries())
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [catalogo]);

  const rutasFiltradas = useMemo(() => {
    if (!catalogo) return [];
    const q = norm(busqueda);
    return catalogo.rutas.filter((r) => {
      if (estadoFiltro !== 'todos' && r.estadoId !== estadoFiltro && r.estado !== estadoFiltro) return false;
      if (dificultadFiltro !== 'todas' && norm(r.dificultad) !== norm(dificultadFiltro)) return false;
      if (q) {
        const hay = norm(
          `${r.nombre} ${r.estado} ${r.municipio} ${r.categorias.join(' ')} ${r.modalidades.join(' ')} ${r.hitos.map((h) => h.nombre).join(' ')}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalogo, busqueda, estadoFiltro, dificultadFiltro]);

  const hitosFiltrados = useMemo(() => {
    if (!catalogo) return [];
    const q = norm(busqueda);
    return catalogo.hitos.filter((h) => {
      if (estadoFiltro !== 'todos' && h.estadoId !== estadoFiltro && h.estado !== estadoFiltro) return false;
      if (soloRA && !h.tieneRA) return false;
      if (q) {
        const hay = norm(`${h.nombre} ${h.estado} ${h.municipio} ${h.parroquia} ${h.categorias.join(' ')}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalogo, busqueda, estadoFiltro, soloRA]);

  const todasIncidencias = useMemo(
    () => [...incidenciasLocales, ...(catalogo?.incidencias || [])],
    [incidenciasLocales, catalogo]
  );

  const todasEvaluaciones = useMemo(
    () => [...evaluacionesLocales, ...(catalogo?.evaluaciones || [])],
    [evaluacionesLocales, catalogo]
  );

  const handleReportarIncidencia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incUbicacion.trim() || !incNarrativa.trim()) return;
    const nueva: IncidenciaCampo = {
      id: `inc-usr-${Date.now()}`,
      narrativa: incNarrativa.trim(),
      estado: 'preliminar',
      severidad: incSeveridad,
      ubicacionNombre: incUbicacion.trim(),
      tipoElemento: 'Reporte ciudadano',
      entidad: incEntidad,
      estadoId: null,
      municipio: '',
      justificacion: null,
      verificada: false,
      localUsuario: true,
    };
    setIncidenciasLocales(guardarIncidenciaLocal(nueva));
    setIncUbicacion('');
    setIncNarrativa('');
  };

  const handleAgregarEvaluacion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalObjetivo.trim() || !evalOpinion.trim()) return;
    const nueva: EvaluacionRuta = {
      codigo: `RES-USR-${String(Date.now()).slice(-4)}`,
      calificacion: evalCalif,
      indiceSeguridad: evalSeg,
      fecha: new Date().toISOString().slice(0, 10),
      opinion: evalOpinion.trim(),
      verificada: false,
      objetivoTipo: 'Ruta / Hito',
      objetivoNombre: evalObjetivo.trim(),
      entidad: 'Venezuela',
      estadoId: null,
      localUsuario: true,
    };
    setEvaluacionesLocales(guardarEvaluacionLocal(nueva));
    setEvalOpinion('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Encabezado editorial */}
      <header className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0050B8]">
            <Landmark className="w-4 h-4" />
            <span>Rutas Venezuela · Patrimonio Cultural y Movilidad Turística</span>
          </div>
          <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] tracking-tight">
            Rutas Culturales, Hitos Patrimoniales y Guías Acreditados
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Recorridos patrimoniales por Venezuela con paradas georreferenciadas, accesibilidad de terminales, anclajes de realidad aumentada, guías turísticos acreditados, incidencias de campo y evaluaciones verificadas.
          </p>
        </div>

        {catalogo && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 tabular-nums">
            <span>
              <strong className="text-[#00277A] font-bold">{catalogo.estadisticas.totalRutas}</strong> rutas culturales
            </span>
            <span>
              <strong className="text-[#00277A] font-bold">{catalogo.estadisticas.totalHitos}</strong> hitos patrimoniales
            </span>
            <span>
              <strong className="text-[#00277A] font-bold">{catalogo.estadisticas.totalGuias}</strong> guías RNT
            </span>
            <span>
              <strong className="text-[#00277A] font-bold">{catalogo.estadisticas.totalExperiencias}</strong> experiencias
            </span>
            <span>
              <strong className="text-amber-700 font-bold">{catalogo.estadisticas.incidenciasActivas}</strong> incidencias activas
            </span>
          </div>
        )}

        {/* Sub-navegación */}
        <nav aria-label="Secciones de Rutas y Patrimonio" className="flex items-center gap-1.5 overflow-x-auto pt-1">
          {(
            [
              { id: 'rutas', etiqueta: 'Rutas Culturales', icono: Route, total: catalogo?.estadisticas.totalRutas },
              { id: 'hitos', etiqueta: 'Hitos Patrimoniales', icono: Landmark, total: catalogo?.estadisticas.totalHitos },
              { id: 'experiencias', etiqueta: 'Guías y Experiencias', icono: Award, total: catalogo ? catalogo.estadisticas.totalExperiencias + catalogo.estadisticas.totalGuias : undefined },
              { id: 'comunidad', etiqueta: 'Incidencias y Reseñas', icono: Shield, total: todasIncidencias.length + todasEvaluaciones.length },
              { id: 'reportes', etiqueta: 'Reportes Analíticos', icono: BarChart3 },
            ] as Array<{ id: TabRutas; etiqueta: string; icono: React.ComponentType<{ className?: string }>; total?: number }>
          ).map((item) => {
            const Icono = item.icono;
            const activo = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  activo
                    ? 'bg-[#00277A] text-white'
                    : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200/70 hover:text-[#00277A]'
                }`}
              >
                <Icono className={`w-4 h-4 ${activo ? 'text-[#F8D800]' : 'text-slate-500'}`} />
                <span>{item.etiqueta}</span>
                {typeof item.total === 'number' && (
                  <span className={`text-[11px] tabular-nums ${activo ? 'text-[#F8D800]' : 'text-slate-500'}`}>
                    ({item.total})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {cargando && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Loader2 className="w-7 h-7 animate-spin text-[#00277A] mx-auto" />
          <p className="text-sm text-slate-600">Cargando catálogo de Rutas Culturales y Patrimonio...</p>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}

      {/* Barra de búsqueda y filtro territorial compartida para Rutas e Hitos */}
      {catalogo && (tab === 'rutas' || tab === 'hitos') && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={
                tab === 'rutas'
                  ? 'Buscar ruta cultural, ciudad, categoría o monumento...'
                  : 'Buscar hito patrimonial, parroquia, categoría...'
              }
              className="w-full min-h-[42px] pl-10 pr-8 py-2 rounded-xl border border-slate-300 text-sm focus:border-[#00277A] focus:outline-none"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            aria-label="Filtrar por estado"
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value)}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
          >
            <option value="todos">Todos los estados</option>
            {estadosDisponibles.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>

          {tab === 'rutas' ? (
            <select
              aria-label="Filtrar por dificultad"
              value={dificultadFiltro}
              onChange={(e) => setDificultadFiltro(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
            >
              <option value="todas">Cualquier dificultad</option>
              <option value="baja">Dificultad baja</option>
              <option value="media">Dificultad media</option>
              <option value="alta">Dificultad alta</option>
            </select>
          ) : (
            <button
              type="button"
              onClick={() => setSoloRA((v) => !v)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                soloRA
                  ? 'bg-[#00277A] text-white border-[#00277A]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#00277A]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Con anclaje RA / 3D</span>
            </button>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: RUTAS CULTURALES                                              */}
      {/* ==================================================================== */}
      {catalogo && tab === 'rutas' && (
        <div className="space-y-3">
          {rutasFiltradas.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
              No encontramos rutas con esos filtros.
            </div>
          ) : (
            rutasFiltradas.map((ruta) => {
              const abierta = rutaExpandidaId === ruta.id;
              return (
                <article
                  key={ruta.id}
                  className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setRutaExpandidaId(abierta ? null : ruta.id)}
                    aria-expanded={abierta}
                    className="w-full p-4 sm:p-5 text-left hover:bg-slate-50/70 transition flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#0050B8]">{ruta.estado}</span>
                        <span>·</span>
                        <span>Mnp. {ruta.municipio}</span>
                        <span>·</span>
                        <span>{ruta.tipo}</span>
                        {ruta.calificacionPromedio && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800 tabular-nums">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                              {ruta.calificacionPromedio} ({ruta.totalEvaluaciones})
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="font-marmelad text-lg sm:text-xl font-bold text-[#00277A]">
                        {ruta.nombre}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          Duración: {ruta.duracionEstimada}
                        </span>
                        <span>Mejor inicio: {ruta.mejorHorario}</span>
                        <span>Dificultad: <strong className="capitalize">{ruta.dificultad}</strong></span>
                        <span>{ruta.hitos.length} hitos</span>
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform ${
                        abierta ? 'rotate-180 text-[#00277A]' : ''
                      }`}
                    />
                  </button>

                  {abierta && (
                    <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50/40 space-y-4">
                      {/* Categorías y modalidades en texto limpio */}
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                        {ruta.categorias.length > 0 && (
                          <div>
                            <strong className="text-slate-800">Enfoque:</strong> {ruta.categorias.join(' · ')}
                          </div>
                        )}
                        {ruta.modalidades.length > 0 && (
                          <div>
                            <strong className="text-slate-800">Movilidad recomendada:</strong>{' '}
                            {ruta.modalidades.join(' · ')}
                          </div>
                        )}
                        {ruta.indiceSeguridadPromedio && (
                          <div className="tabular-nums">
                            <strong className="text-slate-800">Índice de seguridad:</strong>{' '}
                            {ruta.indiceSeguridadPromedio} / 5,0
                          </div>
                        )}
                      </div>

                      {/* Itinerario ordenado de hitos */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">
                            Itinerario de hitos patrimoniales
                          </h3>
                          <ol className="space-y-2">
                            {ruta.hitos.map((h) => (
                              <li
                                key={`${ruta.id}-${h.orden}-${h.nombre}`}
                                className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-start gap-2.5 text-xs"
                              >
                                <span className="w-6 h-6 rounded-lg bg-[#00277A] text-[#F8D800] font-bold flex items-center justify-center shrink-0 tabular-nums">
                                  {h.orden}
                                </span>
                                <div>
                                  <div className="font-semibold text-slate-900">{h.nombre}</div>
                                  <div className="text-[11px] text-slate-500">
                                    Parroquia {h.parroquia}, {h.municipio}
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>

                        {/* Terminales y transporte cercano */}
                        <div className="space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#00277A]">
                            Paradas y nodos de acceso
                          </h3>
                          {ruta.paradas.length === 0 ? (
                            <p className="text-xs text-slate-500">Acceso peatonal o traslado guiado directo.</p>
                          ) : (
                            <div className="space-y-2">
                              {ruta.paradas.map((p) => (
                                <div
                                  key={`${ruta.id}-${p.codigo}`}
                                  className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs space-y-0.5"
                                >
                                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                                    <Bus className="w-3.5 h-3.5 text-[#0050B8]" />
                                    <span>{p.nombre}</span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 tabular-nums">
                                    {p.modalidad} · Horario {p.horario}
                                    {p.accesible ? ' · Adecuado movilidad reducida' : ''}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Acciones de integración territorial y turística */}
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {ruta.estadoId && (
                          <button
                            type="button"
                            onClick={() => onAbrirTerritorio(ruta.estadoId!)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Compass className="w-4 h-4 text-[#F8D800]" />
                            <span>Explorar {ruta.estado} en Mapa</span>
                          </button>
                        )}
                        {ruta.estadoId && onAbrirHoteles && (
                          <button
                            type="button"
                            onClick={() => onAbrirHoteles(ruta.estadoId!)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <BedDouble className="w-4 h-4 text-amber-600" />
                            <span>Ver hoteles en {ruta.estado}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: HITOS PATRIMONIALES (46 MONUMENTOS Y SITIOS)                  */}
      {/* ==================================================================== */}
      {catalogo && tab === 'hitos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {hitosFiltrados.map((hito) => (
            <article
              key={hito.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#0050B8] flex items-center justify-between gap-2">
                  <span className="truncate">
                    {hito.estado} · {hito.municipio}
                  </span>
                  <span className="text-slate-400 tabular-nums shrink-0">{hito.elevacionM} msnm</span>
                </div>

                <h3 className="font-marmelad text-base font-bold text-slate-900 leading-snug">
                  {hito.nombre}
                </h3>

                <div className="text-xs text-slate-500">
                  Parroquia {hito.parroquia} · {hito.libreAcceso ? 'Acceso libre' : 'Acceso controlado'} ·{' '}
                  <span className={hito.estadoOperativo === 'operativo' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                    {hito.estadoOperativo}
                  </span>
                </div>

                {hito.categorias.length > 0 && (
                  <p className="text-[11px] text-slate-600">{hito.categorias.join(' · ')}</p>
                )}

                {hito.tieneRA && (
                  <div className="text-[11px] font-semibold text-[#00277A] inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Anclaje 3D / Realidad Aumentada ({hito.recurso3dId})</span>
                  </div>
                )}

                {hito.eventos.length > 0 && (
                  <div className="pt-1 text-[11px] text-slate-600 flex items-start gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0050B8] shrink-0 mt-0.5" />
                    <span>
                      Evento: <strong>{hito.eventos[0].nombre}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${hito.latitud},${hito.longitud}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0050B8] hover:underline inline-flex items-center gap-1"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Mapa GPS</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>

                {hito.estadoId && (
                  <button
                    type="button"
                    onClick={() => onAbrirTerritorio(hito.estadoId!)}
                    className="font-semibold text-slate-600 hover:text-[#00277A]"
                  >
                    Ver estado
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: GUÍAS ACREDITADOS Y EXPERIENCIAS                              */}
      {/* ==================================================================== */}
      {catalogo && tab === 'experiencias' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-marmelad text-xl font-bold text-[#00277A] px-0.5">
              Experiencias Patrimoniales Programadas ({catalogo.experiencias.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {catalogo.experiencias.map((exp) => (
                <article
                  key={exp.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0050B8]">
                      {exp.estado} · {exp.municipio}
                    </span>
                    <span className="font-bold text-[#00277A] tabular-nums">
                      Bs. {exp.precioTotalBs.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <h3 className="font-marmelad text-lg font-bold text-slate-900">{exp.titulo}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{exp.descripcion}</p>
                  <div className="text-[11px] text-slate-500 space-y-1 pt-1 tabular-nums">
                    <div>
                      <strong>Ruta:</strong> {exp.rutaNombre} · <strong>Cupo:</strong> {exp.cupoMaximo} personas
                    </div>
                    <div>
                      <strong>Comercio aliado:</strong> {exp.comercioNombre}
                      {exp.descuentoPct > 0 && (
                        <span className="text-emerald-700 font-semibold">
                          {' '}
                          · {exp.descuentoPct}% dto.{exp.codigoPromo ? ` (Cód. ${exp.codigoPromo})` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-marmelad text-xl font-bold text-[#00277A] px-0.5">
              Guías Turísticos Acreditados RNT ({catalogo.guias.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {catalogo.guias.map((g) => (
                <article
                  key={g.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#00277A]">{g.registro}</span>
                    <span className="text-[11px] text-slate-500 tabular-nums">{g.aniosTrayectoria} años</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{g.zonaAsignada}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 space-y-1">
                    <div>
                      <strong>Especialidades:</strong> {g.especialidades.join(', ') || 'Patrimonio'}
                    </div>
                    <div>
                      <strong>Idiomas:</strong> {g.idiomas.join(', ') || 'Español'}
                    </div>
                    <div className="tabular-nums font-semibold text-[#0050B8]">
                      Tarifa ref.: Bs. {g.tarifaHoraria.toLocaleString('es-VE')}/hora
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: INCIDENCIAS DE CAMPO Y EVALUACIONES VERIFICADAS               */}
      {/* ==================================================================== */}
      {catalogo && tab === 'comunidad' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Incidencias */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Incidencias de Campo ({todasIncidencias.length})
              </h2>
            </div>

            <form onSubmit={handleReportarIncidencia} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="text-xs font-bold text-slate-800">Reportar nueva incidencia en ruta o hito</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={incUbicacion}
                  onChange={(e) => setIncUbicacion(e.target.value)}
                  placeholder="Nombre del hito o vía"
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <select
                  value={incSeveridad}
                  onChange={(e) => setIncSeveridad(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value="bajo">Severidad baja</option>
                  <option value="medio">Severidad media</option>
                  <option value="crítico">Severidad crítica</option>
                </select>
              </div>
              <input
                type="text"
                value={incEntidad}
                onChange={(e) => setIncEntidad(e.target.value)}
                placeholder="Estado (ej. Mérida, Falcón, Distrito Capital)"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              />
              <textarea
                rows={2}
                required
                value={incNarrativa}
                onChange={(e) => setIncNarrativa(e.target.value)}
                placeholder="Describe brevemente el estado del acceso, señalización o seguridad..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs resize-none"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#00277A] text-white text-xs font-semibold"
              >
                Registrar reporte local
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {todasIncidencias.map((inc) => (
                <div key={inc.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">{inc.ubicacionNombre}</span>
                    <span
                      className={`font-semibold capitalize ${
                        inc.estado === 'resuelto'
                          ? 'text-emerald-700'
                          : inc.severidad === 'crítico'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {inc.estado} · {inc.severidad}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {inc.entidad}
                    {inc.municipio ? `, ${inc.municipio}` : ''} · {inc.tipoElemento}
                  </div>
                  <p className="text-xs text-slate-700">{inc.narrativa}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Evaluaciones */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-[#0050B8]" />
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Evaluaciones e Índice de Seguridad ({todasEvaluaciones.length})
              </h2>
            </div>

            <form onSubmit={handleAgregarEvaluacion} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="text-xs font-bold text-slate-800">Añadir valoración de recorrido</div>
              <input
                type="text"
                required
                value={evalObjetivo}
                onChange={(e) => setEvalObjetivo(e.target.value)}
                placeholder="Ruta o hito evaluado"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Calificación (1–5)</span>
                  <select
                    value={evalCalif}
                    onChange={(e) => setEvalCalif(Number(e.target.value))}
                    className="w-full min-h-[38px] px-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} estrellas
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Seguridad percibida (1–5)</span>
                  <select
                    value={evalSeg}
                    onChange={(e) => setEvalSeg(Number(e.target.value))}
                    className="w-full min-h-[38px] px-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        Nivel {n} / 5
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <textarea
                rows={2}
                required
                value={evalOpinion}
                onChange={(e) => setEvalOpinion(e.target.value)}
                placeholder="Comparte tu experiencia y recomendaciones prácticas..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs resize-none"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#00277A] text-white text-xs font-semibold"
              >
                Publicar valoración local
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {todasEvaluaciones.map((ev) => (
                <div key={ev.codigo} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">{ev.objetivoNombre}</span>
                    <span className="text-slate-700 font-semibold tabular-nums">
                      ★ {ev.calificacion}/5 · Seg. {ev.indiceSeguridad}/5
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {ev.entidad} · {ev.fecha}
                    {ev.verificada ? ' · Recorrido verificado' : ' · Registro local'}
                  </div>
                  <p className="text-xs text-slate-700">{ev.opinion}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 5: REPORTES ANALÍTICOS (PROYECTO BD AGUDELO / ALBURJAS)          */}
      {/* ==================================================================== */}
      {catalogo && tab === 'reportes' && reportes && (
        <div className="space-y-5">
          {/* Resumen ejecutivo */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Entidades cubiertas</div>
              <div className="text-2xl font-bold text-[#00277A] tabular-nums mt-1">
                {reportes.conservacionPorEstado.length} / 25
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {catalogo.estadisticas.totalHitos} hitos registrados
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Cobertura RA / 3D</div>
              <div className="text-2xl font-bold text-[#00277A] tabular-nums mt-1">
                {reportes.coberturaRA.totalHitosRA} hitos
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {(reportes.coberturaRA.totalBytes3D / (1024 * 1024)).toFixed(1)} MB en modelos GLB/GLTF
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Paradas accesibles</div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {reportes.accesibilidadTransporte.adecuacionTotal} / {reportes.accesibilidadTransporte.totalParadas}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {reportes.accesibilidadTransporte.sinAdecuacion} sin adecuación PMR
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Incidencias críticas</div>
              <div className="text-2xl font-bold text-red-700 tabular-nums mt-1">
                {reportes.resumenIncidencias.criticas}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {reportes.resumenIncidencias.activas} activas · {reportes.resumenIncidencias.resueltas} resueltas
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Rep-02: Conservación por entidad */}
            <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
              <div>
                <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                  Conservación de Hitos por Estado
                </h2>
                <p className="text-xs text-slate-500">
                  Distribución operativa, sitios en restauración y cobertura de realidad aumentada.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 pr-2 font-semibold">Entidad</th>
                      <th className="py-2 px-2 font-semibold text-right">Hitos</th>
                      <th className="py-2 px-2 font-semibold text-right">Operat.</th>
                      <th className="py-2 px-2 font-semibold text-right">Restaur.</th>
                      <th className="py-2 pl-2 font-semibold text-right">RA 3D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {reportes.conservacionPorEstado.slice(0, 14).map((row) => (
                      <tr key={row.estado} className="hover:bg-slate-50/70">
                        <td className="py-2 pr-2 font-semibold text-slate-800">
                          {row.estadoId ? (
                            <button
                              type="button"
                              onClick={() => onAbrirTerritorio(row.estadoId!)}
                              className="text-left hover:text-[#0050B8] hover:underline"
                            >
                              {row.estado}
                            </button>
                          ) : (
                            row.estado
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-[#00277A]">{row.total}</td>
                        <td className="py-2 px-2 text-right text-emerald-700">{row.operativos}</td>
                        <td className="py-2 px-2 text-right text-amber-700">{row.enRestauracion}</td>
                        <td className="py-2 pl-2 text-right text-slate-600">{row.conRA}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Rep-07: Accesibilidad del transporte turístico */}
            <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
              <div>
                <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                  Accesibilidad de Paradas y Terminales
                </h2>
                <p className="text-xs text-slate-500">
                  Auditoría de adecuación para movilidad reducida y estado operativo en corredores turísticos.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 pr-2 font-semibold">Parada</th>
                      <th className="py-2 px-2 font-semibold">Modalidad</th>
                      <th className="py-2 px-2 font-semibold">Adecuación</th>
                      <th className="py-2 pl-2 font-semibold text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportes.accesibilidadTransporte.paradas.slice(0, 14).map((p) => (
                      <tr key={p.codigo} className="hover:bg-slate-50/70">
                        <td className="py-2 pr-2 font-medium text-slate-800">{p.nombre}</td>
                        <td className="py-2 px-2 text-slate-600 capitalize">{p.modalidad}</td>
                        <td className="py-2 px-2 capitalize">
                          <span
                            className={
                              p.nivelAdecuacion === 'total'
                                ? 'text-emerald-700 font-semibold'
                                : p.nivelAdecuacion === 'parcial'
                                ? 'text-amber-700 font-semibold'
                                : 'text-red-700 font-semibold'
                            }
                          >
                            {p.nivelAdecuacion}
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-right capitalize text-slate-600">{p.estadoOperativo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Rep-08: Cobertura de Realidad Aumentada 3D */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
            <div>
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Inventario de Modelos 3D y Anclajes de Realidad Aumentada ({reportes.coberturaRA.totalHitosRA})
              </h2>
              <p className="text-xs text-slate-500">
                Hitos patrimoniales con reconstrucción tridimensional georreferenciada (GLB/GLTF).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {reportes.coberturaRA.hitos.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1 text-xs"
                >
                  <div className="font-bold text-slate-900">{item.nombre}</div>
                  <div className="text-[11px] text-[#0050B8] font-semibold">{item.estado}</div>
                  <div className="text-[11px] text-slate-600 font-mono truncate">{item.recurso3dId}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums pt-0.5">
                    {item.anclajes} anclaje{item.anclajes > 1 ? 's' : ''} · {item.formatos.join('/')}
                    {item.bytesTotal > 0 ? ` · ${(item.bytesTotal / (1024 * 1024)).toFixed(1)} MB` : ''}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
