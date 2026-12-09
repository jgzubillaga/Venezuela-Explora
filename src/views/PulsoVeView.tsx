/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pulso VE — Monitor de Servicios, Conectividad y Fallas en Venezuela
 * Integrado en Venezuela Explora a partir de medinacaj/pulso-ve.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PulsoOperationalStatus,
  PulsoResumenRespuesta,
  PulsoServicioDetalleRespuesta,
  PulsoServicioResumen,
  ejecutarVerificacionTecnicaPulso,
  enviarReporteFallaPulso,
  obtenerDetalleServicioPulso,
  obtenerResumenPulso,
} from '../services/pulsoService';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  Info,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Wifi,
  X,
} from 'lucide-react';

interface PulsoVeViewProps {
  onAbrirTerritorio: (estadoId: string) => void;
}

type TabPulso = 'servicios' | 'estados' | 'incidentes' | 'metodologia';

function colorEstado(status: PulsoOperationalStatus): string {
  switch (status) {
    case 'normal':
      return 'text-emerald-700';
    case 'slightly_elevated':
    case 'reports_elevated':
      return 'text-amber-700';
    case 'possible_outage':
    case 'outage_detected':
    case 'outage_high_confidence':
      return 'text-red-700';
    case 'insufficient_data':
    default:
      return 'text-slate-500';
  }
}

function indicadorDotColor(status: PulsoOperationalStatus): string {
  switch (status) {
    case 'normal':
      return 'bg-emerald-500';
    case 'slightly_elevated':
    case 'reports_elevated':
      return 'bg-amber-500';
    case 'possible_outage':
    case 'outage_detected':
    case 'outage_high_confidence':
      return 'bg-red-600';
    case 'insufficient_data':
    default:
      return 'bg-slate-400';
  }
}

function formatearHoraCorta(iso: string | null): string {
  if (!iso) return 'Pendiente';
  try {
    return new Date(iso).toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function textoErrorSonda(code: string | null): string {
  switch (code) {
    case 'timeout':
      return 'Tiempo agotado';
    case 'dns_error':
      return 'Error DNS';
    case 'tls_error':
      return 'Error TLS/SSL';
    case 'http_error':
      return 'Respuesta HTTP de error';
    case 'network_error':
      return 'Error de red';
    default:
      return 'Sin respuesta';
  }
}

export const PulsoVeView: React.FC<PulsoVeViewProps> = ({ onAbrirTerritorio }) => {
  const [resumen, setResumen] = useState<PulsoResumenRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [verificando, setVerificando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabPulso>('servicios');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas');
  const [estadoFiltro, setEstadoFiltro] = useState<string>('todos');
  const [busqueda, setBusqueda] = useState('');

  // Detalle de servicio seleccionado
  const [servicioActivoSlug, setServicioActivoSlug] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<PulsoServicioDetalleRespuesta | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  // Formulario de reporte ciudadano
  const [repServicioSlug, setRepServicioSlug] = useState<string>('cantv');
  const [repIssueSlug, setRepIssueSlug] = useState<string>('sin-conexion');
  const [repStateCode, setRepStateCode] = useState<string>('VE-A');
  const [repComment, setRepComment] = useState<string>('');
  const [enviandoReporte, setEnviandoReporte] = useState(false);
  const [mensajeReporte, setMensajeReporte] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargarResumen = useCallback(async (conVerificacion = false) => {
    try {
      setError(null);
      const data = await obtenerResumenPulso(conVerificacion);
      setResumen(data);
    } catch (err: any) {
      setError(err?.message || 'No se pudo cargar el monitor Pulso VE.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarResumen(false);
  }, [cargarResumen]);

  // Refrescar una vez a los 4 segundos si las sondas iniciales corrían en background
  useEffect(() => {
    if (!resumen) return;
    if (resumen.verificacionEnCurso || resumen.estadisticas.probesRealizadas === 0) {
      const t = window.setTimeout(() => {
        cargarResumen(false);
      }, 3800);
      return () => window.clearTimeout(t);
    }
  }, [resumen, cargarResumen]);

  // Sincronizar hash `#pulso?servicio=cantv` o `#pulso?q=banesco`
  useEffect(() => {
    const leerHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#pulso')) return;
      const qs = hash.includes('?') ? hash.split('?')[1] : '';
      const params = new URLSearchParams(qs);
      const svc = params.get('servicio');
      if (svc) setServicioActivoSlug(svc);
      const q = params.get('q');
      if (q !== null) setBusqueda(q);
      const t = params.get('tab');
      if (t === 'servicios' || t === 'estados' || t === 'incidentes' || t === 'metodologia') {
        setTab(t);
      }
    };
    leerHash();
    window.addEventListener('hashchange', leerHash);
    return () => window.removeEventListener('hashchange', leerHash);
  }, []);

  const cargarDetalle = useCallback(async (slug: string, verificar = false) => {
    setCargandoDetalle(true);
    try {
      const data = await obtenerDetalleServicioPulso(slug, verificar);
      setDetalle(data);
      setRepServicioSlug(slug);
      if (data.tiposProblemaPermitidos[0]) {
        setRepIssueSlug(data.tiposProblemaPermitidos[0].slug);
      }
    } catch {
      setDetalle(null);
    } finally {
      setCargandoDetalle(false);
    }
  }, []);

  useEffect(() => {
    if (servicioActivoSlug) {
      cargarDetalle(servicioActivoSlug, false);
    } else {
      setDetalle(null);
    }
  }, [servicioActivoSlug, cargarDetalle]);

  // Actualizar tipo de problema por defecto cuando cambia el servicio en el formulario rápido
  const tiposProblemaParaServicio = useMemo(() => {
    if (!resumen) return [];
    const svc = resumen.servicios.find((s) => s.slug === repServicioSlug);
    if (!svc) return resumen.tiposProblema;
    return resumen.tiposProblema.filter(
      (t) => t.categorySlug === svc.categorySlug || t.categorySlug === null
    );
  }, [resumen, repServicioSlug]);

  useEffect(() => {
    if (tiposProblemaParaServicio.length > 0) {
      const valido = tiposProblemaParaServicio.some((t) => t.slug === repIssueSlug);
      if (!valido) setRepIssueSlug(tiposProblemaParaServicio[0].slug);
    }
  }, [tiposProblemaParaServicio, repIssueSlug]);

  const handleVerificarPortales = async () => {
    setVerificando(true);
    try {
      await ejecutarVerificacionTecnicaPulso();
      await cargarResumen(false);
      if (servicioActivoSlug) {
        await cargarDetalle(servicioActivoSlug, false);
      }
    } catch (err: any) {
      setError(err?.message || 'Error ejecutando la verificación técnica.');
    } finally {
      setVerificando(false);
    }
  };

  const handleEnviarReporte = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviandoReporte(true);
    setMensajeReporte(null);
    try {
      const res = await enviarReporteFallaPulso({
        serviceSlug: repServicioSlug,
        issueTypeSlug: repIssueSlug,
        stateCode: repStateCode,
        comment: repComment.trim() || undefined,
      });
      setMensajeReporte({
        tipo: 'ok',
        texto: `Reporte registrado para ${res.servicio.name} (${res.reporte.issueName}) en ${res.reporte.stateName}.`,
      });
      setRepComment('');
      await cargarResumen(false);
      if (servicioActivoSlug === repServicioSlug) {
        await cargarDetalle(servicioActivoSlug, false);
      }
    } catch (err: any) {
      setMensajeReporte({
        tipo: 'error',
        texto: err?.message || 'No se pudo enviar el reporte.',
      });
    } finally {
      setEnviandoReporte(false);
    }
  };

  const serviciosFiltrados = useMemo(() => {
    if (!resumen) return [];
    const q = busqueda
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

    return resumen.servicios.filter((s) => {
      if (categoriaFiltro !== 'todas' && s.categorySlug !== categoriaFiltro) return false;
      if (estadoFiltro === 'incidentes' && (s.status === 'normal' || s.status === 'insufficient_data')) {
        return false;
      }
      if (estadoFiltro === 'con_sonda' && !s.hasTechnicalProbe) return false;
      if (q) {
        const hay = `${s.name} ${s.provider} ${s.description} ${s.categorySlug}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resumen, categoriaFiltro, estadoFiltro, busqueda]);

  const abrirReporteRapido = (svc: PulsoServicioResumen) => {
    setServicioActivoSlug(svc.slug);
    setRepServicioSlug(svc.slug);
    setMensajeReporte(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Encabezado principal */}
      <header className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0050B8]">
              <Radio className="w-4 h-4" />
              <span>Pulso VE · Monitoreo de Servicios y Reportes Ciudadanos</span>
            </div>
            <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] tracking-tight">
              Estado de Servicios, Conectividad y Banca en Venezuela
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl">
              Combina verificaciones técnicas HTTPS en vivo sobre portales oficiales venezolanos con reportes ciudadanos anónimos por estado. Sin datos fabricados: si no hay señal suficiente, se indica explícitamente.
            </p>
          </div>

          <button
            type="button"
            onClick={handleVerificarPortales}
            disabled={verificando}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] hover:bg-[#001d5e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            {verificando ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#F8D800]" />
            ) : (
              <RefreshCw className="w-4 h-4 text-[#F8D800]" />
            )}
            <span>{verificando ? 'Verificando portales...' : 'Verificar portales HTTPS'}</span>
          </button>
        </div>

        {/* Métricas reales en línea limpia */}
        {resumen && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 tabular-nums">
            <span>
              <strong className="text-[#00277A] font-bold">{resumen.estadisticas.totalServicios}</strong> servicios monitoreados
            </span>
            <span>
              <strong className="text-emerald-700 font-bold">
                {resumen.estadisticas.probesExitosas}/{resumen.estadisticas.serviciosConSonda}
              </strong>{' '}
              portales HTTPS alcanzables
            </span>
            <span>
              <strong className="text-[#00277A] font-bold">{resumen.estadisticas.reportesUltimas24h}</strong> reportes (24h)
            </span>
            <span>
              <strong className={resumen.estadisticas.incidentesActivos > 0 ? 'text-red-700 font-bold' : 'text-slate-700 font-bold'}>
                {resumen.estadisticas.incidentesActivos}
              </strong>{' '}
              alertas activas
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              Última sonda: {formatearHoraCorta(resumen.ultimaVerificacionTecnica)}
            </span>
          </div>
        )}

        {/* Sub-navegación */}
        {!servicioActivoSlug && (
          <nav aria-label="Secciones de Pulso VE" className="flex items-center gap-1.5 overflow-x-auto pt-1">
            {(
              [
                { id: 'servicios', etiqueta: 'Directorio de Servicios', icono: Wifi, total: resumen?.estadisticas.totalServicios },
                { id: 'incidentes', etiqueta: 'Alertas Activas', icono: ShieldAlert, total: resumen?.estadisticas.incidentesActivos },
                { id: 'estados', etiqueta: 'Actividad por Estado', icono: MapPin },
                { id: 'metodologia', etiqueta: 'Metodología y Privacidad', icono: Info },
              ] as Array<{ id: TabPulso; etiqueta: string; icono: React.ComponentType<{ className?: string }>; total?: number }>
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
        )}
      </header>

      {cargando && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Loader2 className="w-7 h-7 animate-spin text-[#00277A] mx-auto" />
          <p className="text-sm text-slate-600">Cargando estado de servicios venezolanos...</p>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}

      {/* ==================================================================== */}
      {/* VISTA DETALLE DE UN SERVICIO + FORMULARIO DE REPORTE                 */}
      {/* ==================================================================== */}
      {resumen && servicioActivoSlug && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setServicioActivoSlug(null)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#00277A] text-xs font-semibold text-slate-700 hover:text-[#00277A] inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a todos los servicios</span>
          </button>

          {cargandoDetalle || !detalle ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#00277A] mx-auto" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {/* Columna izquierda: estado + telemetría + desglose */}
              <div className="lg:col-span-2 space-y-4">
                <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#0050B8]">{detalle.servicio.provider}</div>
                      <h2 className="font-marmelad text-2xl font-bold text-[#00277A]">
                        {detalle.servicio.name}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">{detalle.servicio.description}</p>
                    </div>
                    {detalle.servicio.hasTechnicalProbe && (
                      <button
                        type="button"
                        onClick={() => cargarDetalle(detalle.servicio.slug, true)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#00277A] text-xs font-semibold text-slate-700 hover:text-[#00277A] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Probar portal HTTPS</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                    <div>
                      <div className="text-[11px] text-slate-500">Estado derivado</div>
                      <div className={`font-bold mt-0.5 inline-flex items-center gap-1.5 ${colorEstado(detalle.servicio.status)}`}>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${indicadorDotColor(detalle.servicio.status)}`} />
                        <span>{detalle.servicio.statusLabel}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Reportes (60 min)</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {detalle.servicio.reportsLast60m}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Reportes (24 h)</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {detalle.servicio.reportsLast24h}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Última sonda HTTPS</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {detalle.servicio.latestProbe
                          ? detalle.servicio.latestProbe.success
                            ? `${detalle.servicio.latestProbe.latencyMs} ms (HTTP ${detalle.servicio.latestProbe.statusCode})`
                            : textoErrorSonda(detalle.servicio.latestProbe.errorCode)
                          : detalle.servicio.hasTechnicalProbe
                          ? 'Sin medición aún'
                          : 'Solo reportes ciudadanos'}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Desglose por problema y por estado */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5">
                    <h3 className="font-marmelad text-base font-bold text-[#00277A]">
                      Problemas reportados (24h)
                    </h3>
                    {detalle.desgloseProblemas.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Sin reportes ciudadanos registrados en las últimas 24 horas.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs tabular-nums">
                        {detalle.desgloseProblemas.map((item) => (
                          <li key={item.slug} className="py-2 flex items-center justify-between gap-2">
                            <span className="text-slate-700 font-medium">{item.name}</span>
                            <strong className="text-[#00277A]">{item.count}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5">
                    <h3 className="font-marmelad text-base font-bold text-[#00277A]">
                      Estados con reportes (24h)
                    </h3>
                    {detalle.desgloseEstados.length === 0 ? (
                      <p className="text-xs text-slate-500">Sin concentración geográfica reportada.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs tabular-nums">
                        {detalle.desgloseEstados.map((st) => (
                          <li key={st.code} className="py-2 flex items-center justify-between gap-2">
                            {st.estadoId ? (
                              <button
                                type="button"
                                onClick={() => onAbrirTerritorio(st.estadoId!)}
                                className="text-slate-800 font-medium hover:text-[#0050B8] hover:underline"
                              >
                                {st.name}
                              </button>
                            ) : (
                              <span className="text-slate-800 font-medium">{st.name}</span>
                            )}
                            <strong className="text-[#00277A]">{st.count}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {/* Historial técnico HTTPS */}
                {detalle.historialTecnico.length > 0 && (
                  <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5">
                    <h3 className="font-marmelad text-base font-bold text-[#00277A]">
                      Historial de Verificaciones Técnicas HTTPS
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Verifica únicamente la respuesta HTTPS del portal oficial del servicio; no mide conectividad física por zona.
                    </p>
                    <div className="divide-y divide-slate-100 text-xs tabular-nums">
                      {detalle.historialTecnico.map((p, idx) => (
                        <div key={`${p.checkedAt}-${idx}`} className="py-2 flex items-center justify-between gap-3">
                          <span className="text-slate-500">{formatearHoraCorta(p.checkedAt)}</span>
                          <span className={p.success ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                            {p.success ? `Alcanzable (HTTP ${p.statusCode})` : textoErrorSonda(p.errorCode)}
                          </span>
                          <span className="text-slate-700 font-semibold">
                            {p.latencyMs !== null ? `${p.latencyMs} ms` : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Reportes recientes */}
                {detalle.reportesRecientes.length > 0 && (
                  <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-2.5">
                    <h3 className="font-marmelad text-base font-bold text-[#00277A]">
                      Reportes Ciudadanos Recientes
                    </h3>
                    <div className="divide-y divide-slate-100 text-xs">
                      {detalle.reportesRecientes.map((r) => (
                        <div key={r.id} className="py-2.5 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              {r.issueName} · {r.stateName}
                            </span>
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {formatearHoraCorta(r.createdAt)}
                            </span>
                          </div>
                          {r.comment && <p className="text-slate-600">{r.comment}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Columna derecha: Formulario de reporte para este servicio */}
              <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
                    Reportar falla en {detalle.servicio.name}
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Reporte 100% anónimo sin registro ni almacenamiento de IP o datos personales.
                </p>

                <form onSubmit={handleEnviarReporte} className="space-y-3">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Tipo de problema</span>
                    <select
                      value={repIssueSlug}
                      onChange={(e) => setRepIssueSlug(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    >
                      {detalle.tiposProblemaPermitidos.map((tp) => (
                        <option key={tp.slug} value={tp.slug}>
                          {tp.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Estado de Venezuela</span>
                    <select
                      value={repStateCode}
                      onChange={(e) => setRepStateCode(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    >
                      {resumen.estados.map((est) => (
                        <option key={est.code} value={est.code}>
                          {est.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Nota breve (opcional, máx. 140 car.)</span>
                    <textarea
                      rows={2}
                      maxLength={140}
                      value={repComment}
                      onChange={(e) => setRepComment(e.target.value)}
                      placeholder="Ej.: Sin señal en zona norte desde hace 20 minutos..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs resize-none"
                    />
                  </label>

                  {mensajeReporte && (
                    <div
                      className={`p-3 rounded-xl text-xs font-medium ${
                        mensajeReporte.tipo === 'ok'
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border border-red-200 text-red-800'
                      }`}
                    >
                      {mensajeReporte.texto}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={enviandoReporte}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] hover:bg-[#001d5e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    {enviandoReporte ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-[#F8D800]" />}
                    <span>Enviar reporte ciudadano</span>
                  </button>
                </form>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: DIRECTORIO DE SERVICIOS + REPORTE RÁPIDO                      */}
      {/* ==================================================================== */}
      {resumen && !servicioActivoSlug && tab === 'servicios' && (
        <div className="space-y-5">
          {/* Bloque compacto de reporte ciudadano rápido */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#0050B8]" />
                <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                  Reportar una falla ahora
                </h2>
              </div>
              <span className="text-[11px] text-slate-500">
                Anónimo · Actualiza el pulso nacional al instante
              </span>
            </div>

            <form onSubmit={handleEnviarReporte} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Servicio</span>
                <select
                  value={repServicioSlug}
                  onChange={(e) => setRepServicioSlug(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                >
                  {resumen.servicios.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Tipo de falla</span>
                <select
                  value={repIssueSlug}
                  onChange={(e) => setRepIssueSlug(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                >
                  {tiposProblemaParaServicio.map((tp) => (
                    <option key={tp.slug} value={tp.slug}>
                      {tp.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Estado</span>
                <select
                  value={repStateCode}
                  onChange={(e) => setRepStateCode(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                >
                  {resumen.estados.map((est) => (
                    <option key={est.code} value={est.code}>
                      {est.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                disabled={enviandoReporte}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#00277A] hover:bg-[#001d5e] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {enviandoReporte ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-[#F8D800]" />}
                <span>Registrar falla</span>
              </button>
            </form>

            {mensajeReporte && (
              <div
                className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                  mensajeReporte.tipo === 'ok'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border border-red-200 text-red-800'
                }`}
              >
                {mensajeReporte.tipo === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{mensajeReporte.texto}</span>
              </div>
            )}
          </section>

          {/* Filtros del directorio */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar servicio (CANTV, Banesco, BDV, Corpoelec, Digitel, SAIME...)"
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
              aria-label="Filtrar por categoría"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
            >
              <option value="todas">Todas las categorías</option>
              {resumen.categorias.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por estado operativo"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
            >
              <option value="todos">Todos los estados</option>
              <option value="con_sonda">Con sonda técnica HTTPS</option>
              <option value="incidentes">Solo con alertas activas</option>
            </select>
          </section>

          {/* Grilla limpia de servicios */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {serviciosFiltrados.map((svc) => (
              <article
                key={svc.slug}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col justify-between space-y-3 hover:border-[#00277A]/40 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#0050B8] truncate">{svc.provider}</span>
                    <span className="text-slate-400 tabular-nums shrink-0">
                      {svc.reportsLast24h} rep. (24h)
                    </span>
                  </div>

                  <h3 className="font-marmelad text-lg font-bold text-slate-900 leading-snug">
                    {svc.name}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2">{svc.description}</p>

                  {/* Estado derivado */}
                  <div className={`pt-1 text-xs font-semibold flex items-center gap-1.5 ${colorEstado(svc.status)}`}>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${indicadorDotColor(svc.status)}`} />
                    <span>{svc.statusLabel}</span>
                  </div>

                  {/* Sonda HTTPS real */}
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {svc.latestProbe ? (
                      svc.latestProbe.success ? (
                        <span>
                          Portal HTTPS: <strong className="text-emerald-700">{svc.latestProbe.latencyMs} ms</strong> (HTTP {svc.latestProbe.statusCode})
                        </span>
                      ) : (
                        <span>
                          Portal HTTPS: <strong className="text-red-700">{textoErrorSonda(svc.latestProbe.errorCode)}</strong>
                        </span>
                      )
                    ) : svc.hasTechnicalProbe ? (
                      <span>Sonda HTTPS programada</span>
                    ) : (
                      <span>Seguimiento por reportes ciudadanos</span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setServicioActivoSlug(svc.slug)}
                    className="font-semibold text-[#00277A] hover:underline"
                  >
                    Ver detalle
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirReporteRapido(svc)}
                    className="font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                  >
                    Reportar falla
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: ALERTAS E INCIDENTES ACTIVOS                                  */}
      {/* ==================================================================== */}
      {resumen && !servicioActivoSlug && tab === 'incidentes' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div>
            <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
              Alertas e Incidentes Activos ({resumen.incidentesActivos.length})
            </h2>
            <p className="text-xs text-slate-500">
              Servicios que presentan fallas técnicas en su portal HTTPS o concentración de reportes ciudadanos en la última hora.
            </p>
          </div>

          {resumen.incidentesActivos.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200/80 text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                No hay incidentes activos registrados en este momento
              </p>
              <p className="text-xs text-slate-500">
                Si experimentas una falla en tu zona, repórtala desde la pestaña Directorio de Servicios para reflejarla en tiempo real.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {resumen.incidentesActivos.map((svc) => (
                <div key={svc.slug} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${indicadorDotColor(svc.status)}`} />
                      <h3 className="font-bold text-slate-900 text-sm">{svc.name}</h3>
                      <span className={`text-xs font-semibold ${colorEstado(svc.status)}`}>
                        {svc.statusLabel}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {svc.reportsLast60m} reportes en la última hora · {svc.reportsLast24h} en 24h
                      {svc.topIssue ? ` · Principal: ${svc.topIssue.name}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setServicioActivoSlug(svc.slug)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Inspeccionar servicio
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: ACTIVIDAD POR ESTADO (25 ENTIDADES FEDERALES)                 */}
      {/* ==================================================================== */}
      {resumen && !servicioActivoSlug && tab === 'estados' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div>
            <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
              Actividad de Reportes por Entidad Federal
            </h2>
            <p className="text-xs text-slate-500">
              Distribución territorial de reportes ciudadanos de servicios en las últimas 24 horas, conectada con el Explorador Territorial de A mano.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 tabular-nums">
            {resumen.actividadEstados.map((est) => (
              <div
                key={est.code}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-slate-900 text-sm">{est.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {est.code} · {est.reports60m} última hora · <strong>{est.reports24h}</strong> en 24h
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAbrirTerritorio(est.estadoId)}
                  className="text-xs font-semibold text-[#0050B8] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Mapa</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: METODOLOGÍA Y PRIVACIDAD                                      */}
      {/* ==================================================================== */}
      {resumen && !servicioActivoSlug && tab === 'metodologia' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
            Metodología de Medición y Privacidad (Pulso VE)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-[#00277A]">1. Sin datos suficientes ≠ Funcionamiento normal</div>
              <p className="text-slate-600">
                Un servicio sin reportes ciudadanos y sin sonda técnica activa se muestra explícitamente como «Sin datos suficientes todavía». Pulso VE jamás inventa fallas ni certifica disponibilidad operativa total sin evidencia.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-[#00277A]">2. Alcance de las sondas técnicas HTTPS</div>
              <p className="text-slate-600">
                Las verificaciones técnicas envían solicitudes HEAD verificadas por TLS a una lista blanca fija de portales oficiales venezolanos. Confirman si el portal web responde y su latencia, pero no prueban el estado eléctrico o de red local en cada estado.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-[#00277A]">3. Privacidad por diseño</div>
              <p className="text-slate-600">
                Los reportes ciudadanos solo registran servicio, tipo de problema, código de estado (ISO 3166-2) y una nota opcional breve. No requieren cuenta y no guardan cédulas, correos ni direcciones IP en los registros de fallas.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-[#00277A]">4. Integración territorial nativa</div>
              <p className="text-slate-600">
                Cada reporte se mapea a las 25 entidades federales de A mano para cruzar incidentes de conectividad, electricidad o banca directamente con el Explorador Territorial y el Directorio Nacional.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
