/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo Rutas Culturales y Patrimonio de Venezuela
 * Integra el modelo relacional y datos de RutasVenezuela-grupo4 y SBD_G9
 * directamente con el núcleo territorial y turístico de A MANO.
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
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
  MetricHighlightCard,
  PageHeader,
  SegmentedTabs,
  SkeletonCardGrid,
} from '../components/ui/DesignSystem';
import {
  IconAgregarCuadro,
  IconAlerta,
  IconBuscar,
  IconCalendarioOrg,
  IconCerrar,
  IconChevronAbajo,
  IconDestello,
  IconEnlaceExterno,
  IconEscudo,
  IconFavoritos,
  IconGraficos,
  IconHoteles,
  IconMapa,
  IconPatrimonio,
  IconReloj,
  IconRutas,
  IconTransporte,
  IconUbicacion,
  IconUsuarioVerificado,
} from '../components/brand/AManoIcons';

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
      <PageHeader
        titulo="Rutas Culturales, Hitos Patrimoniales y Guías"
        descripcion="Recorridos patrimoniales por Venezuela con paradas georreferenciadas, accesibilidad de terminales, anclajes de realidad aumentada, guías RNT e incidencias de campo."
        herramientaId="via-patrimonio"
        estadisticas={
          catalogo
            ? [
                { valor: catalogo.estadisticas.totalRutas, etiqueta: 'rutas culturales', acento: true },
                { valor: catalogo.estadisticas.totalHitos, etiqueta: 'hitos patrimoniales' },
                { valor: catalogo.estadisticas.totalGuias, etiqueta: 'guías RNT' },
                { valor: catalogo.estadisticas.totalExperiencias, etiqueta: 'experiencias' },
                { valor: catalogo.estadisticas.incidenciasActivas, etiqueta: 'incidencias activas' },
              ]
            : undefined
        }
      />

      <SegmentedTabs
        ariaLabel="Secciones de Rutas y Patrimonio"
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'rutas', label: 'Rutas Culturales', icono: IconRutas, badge: catalogo?.estadisticas.totalRutas },
          { id: 'hitos', label: 'Hitos Patrimoniales', icono: IconPatrimonio, badge: catalogo?.estadisticas.totalHitos },
          {
            id: 'experiencias',
            label: 'Guías y Experiencias',
            icono: IconDestello,
            badge: catalogo ? catalogo.estadisticas.totalExperiencias + catalogo.estadisticas.totalGuias : undefined,
          },
          {
            id: 'comunidad',
            label: 'Incidencias y Reseñas',
            icono: IconEscudo,
            badge: todasIncidencias.length + todasEvaluaciones.length,
          },
          { id: 'reportes', label: 'Reportes Analíticos', icono: IconGraficos },
        ]}
      />

      {cargando && <SkeletonCardGrid count={6} columns={3} />}

      {error && <FeedbackNotice tipo="error" texto={error} onCerrar={() => setError(null)} />}

      {/* Barra de búsqueda y filtro territorial compartida para Rutas e Hitos */}
      {catalogo && (tab === 'rutas' || tab === 'hitos') && (
        <section className={`${AMANO_CARD_CLASS} p-4 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center`}>
          <div className="relative flex-1">
            <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={
                tab === 'rutas'
                  ? 'Buscar ruta cultural, ciudad, categoría o monumento...'
                  : 'Buscar hito patrimonial, parroquia, categoría...'
              }
              className={`${AMANO_INPUT_CLASS} !pl-10 !pr-9`}
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]"
              >
                <IconCerrar className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            aria-label="Filtrar por estado"
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value)}
            className={`${AMANO_INPUT_CLASS} sm:w-52`}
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
              className={`${AMANO_INPUT_CLASS} sm:w-48`}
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
              className={
                soloRA
                  ? `${AMANO_BTN_PRIMARY} whitespace-nowrap`
                  : `${AMANO_BTN_SECONDARY} whitespace-nowrap`
              }
            >
              <IconDestello className={`w-3.5 h-3.5 ${soloRA ? 'amano-icon-on-accent' : ''}`} />
              <span>Con anclaje RA / 3D</span>
            </button>
          )}
        </section>
      )}

      {/* TAB 1: RUTAS CULTURALES */}
      {catalogo && tab === 'rutas' && (
        <div className="space-y-3">
          {rutasFiltradas.length === 0 ? (
            <EmptyState
              compacto
              icono={IconRutas}
              variante="buscar"
              titulo="No encontramos rutas con esos filtros"
              descripcion="Prueba limpiando el texto de búsqueda o cambiando el estado o nivel de dificultad."
              etiquetaAccion="Limpiar filtros"
              onAccion={() => {
                setBusqueda('');
                setEstadoFiltro('todos');
                setDificultadFiltro('todas');
              }}
            />
          ) : (
            rutasFiltradas.map((ruta) => {
              const abierta = rutaExpandidaId === ruta.id;
              return (
                <article key={ruta.id} className={`${AMANO_CARD_CLASS} overflow-hidden`}>
                  <button
                    type="button"
                    onClick={() => setRutaExpandidaId(abierta ? null : ruta.id)}
                    aria-expanded={abierta}
                    className="w-full p-4 sm:p-5 text-left hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/60 transition flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                        <span className="font-bold text-[#173F46] dark:text-[#9FD0D6]">{ruta.estado}</span>
                        <span>·</span>
                        <span>Mnp. {ruta.municipio}</span>
                        <span>·</span>
                        <span>{ruta.tipo}</span>
                        {ruta.calificacionPromedio && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                              <IconFavoritos filled className="w-3.5 h-3.5 text-[#9A6324] dark:text-[#E5B875]" />
                              {ruta.calificacionPromedio} ({ruta.totalEvaluaciones})
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="text-lg sm:text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
                        {ruta.nombre}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <IconReloj className="w-3.5 h-3.5 text-[#5C6E5F] dark:text-[#A3B09A]" />
                          Duración: {ruta.duracionEstimada}
                        </span>
                        <span>Mejor inicio: {ruta.mejorHorario}</span>
                        <span>
                          Dificultad: <strong className="capitalize">{ruta.dificultad}</strong>
                        </span>
                        <span>{ruta.hitos.length} hitos</span>
                      </div>
                    </div>

                    <IconChevronAbajo
                      className={`w-5 h-5 text-[#5C6E5F] dark:text-[#A3B09A] shrink-0 mt-1 transition-transform ${
                        abierta ? 'rotate-180 text-[#173F46] dark:text-[#B7C77A]' : ''
                      }`}
                    />
                  </button>

                  {abierta && (
                    <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5]/60 dark:bg-[#111B14]/45 space-y-4">
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                        {ruta.categorias.length > 0 && (
                          <div>
                            <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Enfoque:</strong>{' '}
                            {ruta.categorias.join(' · ')}
                          </div>
                        )}
                        {ruta.modalidades.length > 0 && (
                          <div>
                            <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Movilidad recomendada:</strong>{' '}
                            {ruta.modalidades.join(' · ')}
                          </div>
                        )}
                        {ruta.indiceSeguridadPromedio && (
                          <div className="tabular-nums">
                            <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Índice de seguridad:</strong>{' '}
                            {ruta.indiceSeguridadPromedio} / 5,0
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <h3 className="text-xs font-black uppercase tracking-wider text-[#173F46] dark:text-[#B7C77A]">
                            Itinerario de hitos patrimoniales
                          </h3>
                          <ol className="space-y-2">
                            {ruta.hitos.map((h) => (
                              <li
                                key={`${ruta.id}-${h.orden}-${h.nombre}`}
                                className="p-2.5 rounded-xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] flex items-start gap-2.5 text-xs"
                              >
                                <span className="w-6 h-6 rounded-lg bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] font-black flex items-center justify-center shrink-0 tabular-nums">
                                  {h.orden}
                                </span>
                                <div>
                                  <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">{h.nombre}</div>
                                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                                    Parroquia {h.parroquia}, {h.municipio}
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-xs font-black uppercase tracking-wider text-[#173F46] dark:text-[#B7C77A]">
                            Paradas y nodos de acceso
                          </h3>
                          {ruta.paradas.length === 0 ? (
                            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                              Acceso peatonal o traslado guiado directo.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {ruta.paradas.map((p) => (
                                <div
                                  key={`${ruta.id}-${p.codigo}`}
                                  className="p-2.5 rounded-xl bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-xs space-y-0.5"
                                >
                                  <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
                                    <IconTransporte className="w-3.5 h-3.5 text-[#173F46] dark:text-[#9FD0D6]" />
                                    <span>{p.nombre}</span>
                                  </div>
                                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                                    {p.modalidad} · Horario {p.horario}
                                    {p.accesible ? ' · Adecuado movilidad reducida' : ''}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {ruta.estadoId && (
                          <button
                            type="button"
                            onClick={() => onAbrirTerritorio(ruta.estadoId!)}
                            className={`${AMANO_BTN_PRIMARY} !min-h-[40px] !text-xs`}
                          >
                            <IconMapa className="w-4 h-4 amano-icon-on-accent" />
                            <span>Explorar {ruta.estado} en Mapa</span>
                          </button>
                        )}
                        {ruta.estadoId && onAbrirHoteles && (
                          <button
                            type="button"
                            onClick={() => onAbrirHoteles(ruta.estadoId!)}
                            className={`${AMANO_BTN_SECONDARY} !min-h-[40px] !text-xs`}
                          >
                            <IconHoteles className="w-4 h-4 text-[#9A6324] dark:text-[#E5B875]" />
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

      {/* TAB 2: HITOS PATRIMONIALES */}
      {catalogo && tab === 'hitos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {hitosFiltrados.map((hito) => (
            <article
              key={hito.id}
              className={`${AMANO_CARD_CLASS} p-4 flex flex-col justify-between space-y-3`}
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#173F46] dark:text-[#9FD0D6] flex items-center justify-between gap-2">
                  <span className="truncate">
                    {hito.estado} · {hito.municipio}
                  </span>
                  <span className="text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums shrink-0">
                    {hito.elevacionM} msnm
                  </span>
                </div>

                <h3 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5] leading-snug">
                  {hito.nombre}
                </h3>

                <div className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Parroquia {hito.parroquia} · {hito.libreAcceso ? 'Acceso libre' : 'Acceso controlado'} ·{' '}
                  <span
                    className={
                      hito.estadoOperativo === 'operativo'
                        ? 'text-[#556B3A] dark:text-[#B7C77A] font-bold'
                        : 'text-[#87551B] dark:text-[#E5B875] font-bold'
                    }
                  >
                    {hito.estadoOperativo}
                  </span>
                </div>

                {hito.categorias.length > 0 && (
                  <p className="text-[11px] text-[#3E5343] dark:text-[#D7D2C2]">{hito.categorias.join(' · ')}</p>
                )}

                {hito.tieneRA && (
                  <div className="text-[11px] font-bold text-[#173F46] dark:text-[#B7C77A] inline-flex items-center gap-1">
                    <IconDestello className="w-3.5 h-3.5 text-[#9A6324] dark:text-[#E5B875]" />
                    <span>Anclaje 3D / Realidad Aumentada ({hito.recurso3dId})</span>
                  </div>
                )}

                {hito.eventos.length > 0 && (
                  <div className="pt-1 text-[11px] text-[#3E5343] dark:text-[#D7D2C2] flex items-start gap-1.5">
                    <IconCalendarioOrg className="w-3.5 h-3.5 text-[#173F46] dark:text-[#9FD0D6] shrink-0 mt-0.5" />
                    <span>
                      Evento: <strong>{hito.eventos[0].nombre}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between gap-2 text-xs">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${hito.latitud},${hito.longitud}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#173F46] dark:text-[#9FD0D6] hover:underline inline-flex items-center gap-1"
                >
                  <IconUbicacion className="w-3.5 h-3.5" />
                  <span>Mapa GPS</span>
                  <IconEnlaceExterno className="w-3 h-3 opacity-60" />
                </a>

                {hito.estadoId && (
                  <button
                    type="button"
                    onClick={() => onAbrirTerritorio(hito.estadoId!)}
                    className="font-bold text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#173F46] dark:hover:text-[#B7C77A]"
                  >
                    Ver estado
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: GUÍAS ACREDITADOS Y EXPERIENCIAS */}
      {catalogo && tab === 'experiencias' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5] px-0.5">
              Experiencias Patrimoniales Programadas ({catalogo.experiencias.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {catalogo.experiencias.map((exp) => (
                <article key={exp.id} className={`${AMANO_CARD_CLASS} p-5 space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#173F46] dark:text-[#9FD0D6]">
                      {exp.estado} · {exp.municipio}
                    </span>
                    <span className="font-black text-[#263B2B] dark:text-[#B7C77A] tabular-nums">
                      Bs. {exp.precioTotalBs.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">{exp.titulo}</h3>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">{exp.descripcion}</p>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] space-y-1 pt-1 tabular-nums">
                    <div>
                      <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Ruta:</strong> {exp.rutaNombre} ·{' '}
                      <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Cupo:</strong> {exp.cupoMaximo} personas
                    </div>
                    <div>
                      <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Comercio aliado:</strong> {exp.comercioNombre}
                      {exp.descuentoPct > 0 && (
                        <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold">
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
            <h2 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5] px-0.5">
              Guías Turísticos Acreditados RNT ({catalogo.guias.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {catalogo.guias.map((g) => (
                <article key={g.id} className={`${AMANO_CARD_CLASS} p-4 space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#173F46] dark:text-[#B7C77A]">
                      {g.registro}
                    </span>
                    <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                      {g.aniosTrayectoria} años
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
                    <IconUsuarioVerificado className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A] shrink-0" />
                    <span>{g.zonaAsignada}</span>
                  </div>
                  <div className="text-[11px] text-[#3E5343] dark:text-[#D7D2C2] space-y-1">
                    <div>
                      <strong>Especialidades:</strong> {g.especialidades.join(', ') || 'Patrimonio'}
                    </div>
                    <div>
                      <strong>Idiomas:</strong> {g.idiomas.join(', ') || 'Español'}
                    </div>
                    <div className="tabular-nums font-bold text-[#173F46] dark:text-[#9FD0D6]">
                      Tarifa ref.: Bs. {g.tarifaHoraria.toLocaleString('es-VE')}/hora
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: INCIDENCIAS DE CAMPO Y EVALUACIONES VERIFICADAS */}
      {catalogo && tab === 'comunidad' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Incidencias */}
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <IconAlerta className="w-4 h-4 text-[#87551B] dark:text-[#E5B875]" />
              <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Incidencias de Campo ({todasIncidencias.length})
              </h2>
            </div>

            <form onSubmit={handleReportarIncidencia} className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-2.5`}>
              <div className="text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                Reportar nueva incidencia en ruta o hito
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={incUbicacion}
                  onChange={(e) => setIncUbicacion(e.target.value)}
                  placeholder="Nombre del hito o vía"
                  className={AMANO_INPUT_CLASS}
                />
                <select
                  value={incSeveridad}
                  onChange={(e) => setIncSeveridad(e.target.value)}
                  className={AMANO_INPUT_CLASS}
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
                className={AMANO_INPUT_CLASS}
              />
              <textarea
                rows={2}
                required
                value={incNarrativa}
                onChange={(e) => setIncNarrativa(e.target.value)}
                placeholder="Describe brevemente el estado del acceso, señalización o seguridad..."
                className={`${AMANO_INPUT_CLASS} resize-none`}
              />
              <button type="submit" className={AMANO_BTN_PRIMARY}>
                Registrar reporte local
              </button>
            </form>

            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
              {todasIncidencias.map((inc) => (
                <div key={inc.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">{inc.ubicacionNombre}</span>
                    <span
                      className={`font-bold capitalize ${
                        inc.estado === 'resuelto'
                          ? 'text-[#556B3A] dark:text-[#B7C77A]'
                          : inc.severidad === 'crítico'
                          ? 'text-[#9E3B33] dark:text-[#EB8B83]'
                          : 'text-[#87551B] dark:text-[#E5B875]'
                      }`}
                    >
                      {inc.estado} · {inc.severidad}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    {inc.entidad}
                    {inc.municipio ? `, ${inc.municipio}` : ''} · {inc.tipoElemento}
                  </div>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">{inc.narrativa}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Evaluaciones */}
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <IconAgregarCuadro className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6]" />
              <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Evaluaciones e Índice de Seguridad ({todasEvaluaciones.length})
              </h2>
            </div>

            <form onSubmit={handleAgregarEvaluacion} className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-2.5`}>
              <div className="text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                Añadir valoración de recorrido
              </div>
              <input
                type="text"
                required
                value={evalObjetivo}
                onChange={(e) => setEvalObjetivo(e.target.value)}
                placeholder="Ruta o hito evaluado"
                className={AMANO_INPUT_CLASS}
              />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Calificación (1–5)
                  </span>
                  <select
                    value={evalCalif}
                    onChange={(e) => setEvalCalif(Number(e.target.value))}
                    className={AMANO_INPUT_CLASS}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} estrellas
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Seguridad percibida (1–5)
                  </span>
                  <select
                    value={evalSeg}
                    onChange={(e) => setEvalSeg(Number(e.target.value))}
                    className={AMANO_INPUT_CLASS}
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
                className={`${AMANO_INPUT_CLASS} resize-none`}
              />
              <button type="submit" className={AMANO_BTN_PRIMARY}>
                Publicar valoración local
              </button>
            </form>

            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
              {todasEvaluaciones.map((ev) => (
                <div key={ev.codigo} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">{ev.objetivoNombre}</span>
                    <span className="text-[#3E5343] dark:text-[#D7D2C2] font-bold tabular-nums">
                      ★ {ev.calificacion}/5 · Seg. {ev.indiceSeguridad}/5
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                    {ev.entidad} · {ev.fecha}
                    {ev.verificada ? ' · Recorrido verificado' : ' · Registro local'}
                  </div>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">{ev.opinion}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: REPORTES ANALÍTICOS */}
      {catalogo && tab === 'reportes' && reportes && (
        <div className="space-y-5">
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricHighlightCard
              etiqueta="Entidades cubiertas"
              valor={`${reportes.conservacionPorEstado.length} / 25`}
              detalle={`${catalogo.estadisticas.totalHitos} hitos registrados`}
              tono="petroleo"
            />
            <MetricHighlightCard
              etiqueta="Cobertura RA / 3D"
              valor={`${reportes.coberturaRA.totalHitosRA} hitos`}
              detalle={`${(reportes.coberturaRA.totalBytes3D / (1024 * 1024)).toFixed(1)} MB en modelos GLB/GLTF`}
              tono="neutro"
            />
            <MetricHighlightCard
              etiqueta="Paradas accesibles"
              valor={`${reportes.accesibilidadTransporte.adecuacionTotal} / ${reportes.accesibilidadTransporte.totalParadas}`}
              detalle={`${reportes.accesibilidadTransporte.sinAdecuacion} sin adecuación PMR`}
              tono="oliva"
            />
            <MetricHighlightCard
              etiqueta="Incidencias críticas"
              valor={reportes.resumenIncidencias.criticas}
              detalle={`${reportes.resumenIncidencias.activas} activas · ${reportes.resumenIncidencias.resueltas} resueltas`}
              tono="bosque"
            />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
              <div>
                <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Conservación de Hitos por Estado
                </h2>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Distribución operativa, sitios en restauración y cobertura de realidad aumentada.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#E2DDD0] dark:border-[#2F4736] text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] uppercase">
                    <tr>
                      <th className="py-2 pr-2 font-bold">Entidad</th>
                      <th className="py-2 px-2 font-bold text-right">Hitos</th>
                      <th className="py-2 px-2 font-bold text-right">Operat.</th>
                      <th className="py-2 px-2 font-bold text-right">Restaur.</th>
                      <th className="py-2 pl-2 font-bold text-right">RA 3D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] tabular-nums">
                    {reportes.conservacionPorEstado.slice(0, 14).map((row) => (
                      <tr key={row.estado} className="hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/50">
                        <td className="py-2 pr-2 font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                          {row.estadoId ? (
                            <button
                              type="button"
                              onClick={() => onAbrirTerritorio(row.estadoId!)}
                              className="text-left hover:text-[#173F46] dark:hover:text-[#B7C77A] hover:underline"
                            >
                              {row.estado}
                            </button>
                          ) : (
                            row.estado
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-black text-[#173F46] dark:text-[#9FD0D6]">
                          {row.total}
                        </td>
                        <td className="py-2 px-2 text-right text-[#556B3A] dark:text-[#B7C77A] font-semibold">
                          {row.operativos}
                        </td>
                        <td className="py-2 px-2 text-right text-[#87551B] dark:text-[#E5B875] font-semibold">
                          {row.enRestauracion}
                        </td>
                        <td className="py-2 pl-2 text-right text-[#5C6E5F] dark:text-[#A3B09A]">{row.conRA}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
              <div>
                <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Accesibilidad de Paradas y Terminales
                </h2>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Auditoría de adecuación para movilidad reducida y estado operativo en corredores turísticos.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#E2DDD0] dark:border-[#2F4736] text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] uppercase">
                    <tr>
                      <th className="py-2 pr-2 font-bold">Parada</th>
                      <th className="py-2 px-2 font-bold">Modalidad</th>
                      <th className="py-2 px-2 font-bold">Adecuación</th>
                      <th className="py-2 pl-2 font-bold text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
                    {reportes.accesibilidadTransporte.paradas.slice(0, 14).map((p) => (
                      <tr key={p.codigo} className="hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/50">
                        <td className="py-2 pr-2 font-bold text-[#263B2B] dark:text-[#F5F1E5]">{p.nombre}</td>
                        <td className="py-2 px-2 text-[#3E5343] dark:text-[#D7D2C2] capitalize">{p.modalidad}</td>
                        <td className="py-2 px-2 capitalize">
                          <span
                            className={
                              p.nivelAdecuacion === 'total'
                                ? 'text-[#556B3A] dark:text-[#B7C77A] font-bold'
                                : p.nivelAdecuacion === 'parcial'
                                ? 'text-[#87551B] dark:text-[#E5B875] font-bold'
                                : 'text-[#9E3B33] dark:text-[#EB8B83] font-bold'
                            }
                          >
                            {p.nivelAdecuacion}
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-right capitalize text-[#5C6E5F] dark:text-[#A3B09A]">
                          {p.estadoOperativo}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
            <div>
              <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Inventario de Modelos 3D y Anclajes de Realidad Aumentada ({reportes.coberturaRA.totalHitosRA})
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Hitos patrimoniales con reconstrucción tridimensional georreferenciada (GLB/GLTF).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {reportes.coberturaRA.hitos.map((item) => (
                <div key={item.id} className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1 text-xs`}>
                  <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">{item.nombre}</div>
                  <div className="text-[11px] text-[#173F46] dark:text-[#9FD0D6] font-bold">{item.estado}</div>
                  <div className="text-[11px] text-[#3E5343] dark:text-[#D7D2C2] font-mono truncate">
                    {item.recurso3dId}
                  </div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums pt-0.5">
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
