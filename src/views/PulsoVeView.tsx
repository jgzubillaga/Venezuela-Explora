/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pulso VE — Monitor de Servicios, Conectividad y Fallas en Venezuela
 * Integrado en A MANO a partir de medinacaj/pulso-ve.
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
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  BackLinkButton,
  EmptyState,
  FeedbackNotice,
  PageHeader,
  SegmentedTabs,
  SkeletonCardGrid,
} from '../components/ui/DesignSystem';
import {
  IconAlerta,
  IconBuscar,
  IconCargando,
  IconCerrar,
  IconCheckCirculo,
  IconEscudo,
  IconFlechaDerecha,
  IconInfo,
  IconMapa,
  IconOnline,
  IconPulso,
} from '../components/brand/AManoIcons';

interface PulsoVeViewProps {
  onAbrirTerritorio: (estadoId: string) => void;
}

type TabPulso = 'servicios' | 'estados' | 'incidentes' | 'metodologia';

function colorEstado(status: PulsoOperationalStatus): string {
  switch (status) {
    case 'normal':
      return 'text-[#556B3A] dark:text-[#B7C77A]';
    case 'slightly_elevated':
    case 'reports_elevated':
      return 'text-[#87551B] dark:text-[#E5B875]';
    case 'possible_outage':
    case 'outage_detected':
    case 'outage_high_confidence':
      return 'text-[#9E3B33] dark:text-[#EB8B83]';
    case 'insufficient_data':
    default:
      return 'text-[#5C6E5F] dark:text-[#A3B09A]';
  }
}

function indicadorDotColor(status: PulsoOperationalStatus): string {
  switch (status) {
    case 'normal':
      return 'bg-[#556B3A] dark:bg-[#B7C77A]';
    case 'slightly_elevated':
    case 'reports_elevated':
      return 'bg-[#9A6324] dark:bg-[#E5B875]';
    case 'possible_outage':
    case 'outage_detected':
    case 'outage_high_confidence':
      return 'bg-[#9E3B33] dark:bg-[#EB8B83]';
    case 'insufficient_data':
    default:
      return 'bg-[#5C6E5F] dark:bg-[#A3B09A]';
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

  useEffect(() => {
    if (!resumen) return;
    if (resumen.verificacionEnCurso || resumen.estadisticas.probesRealizadas === 0) {
      const t = window.setTimeout(() => {
        cargarResumen(false);
      }, 3800);
      return () => window.clearTimeout(t);
    }
  }, [resumen, cargarResumen]);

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
      <PageHeader
        titulo="Pulso VE — Servicios, Conectividad y Banca"
        descripcion="Combina verificaciones técnicas HTTPS en vivo sobre portales oficiales venezolanos con reportes ciudadanos anónimos por estado. Si no hay señal suficiente, se indica explícitamente."
        herramientaId="org-pulso"
        accion={
          <button
            type="button"
            onClick={handleVerificarPortales}
            disabled={verificando}
            className={`${AMANO_BTN_PRIMARY} !min-h-[40px] !text-xs whitespace-nowrap`}
          >
            {verificando ? (
              <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
            ) : (
              <IconCargando className="w-4 h-4 amano-icon-on-accent" />
            )}
            <span>{verificando ? 'Verificando portales...' : 'Verificar portales HTTPS'}</span>
          </button>
        }
        estadisticas={
          resumen
            ? [
                { valor: resumen.estadisticas.totalServicios, etiqueta: 'servicios monitoreados', acento: true },
                {
                  valor: `${resumen.estadisticas.probesExitosas}/${resumen.estadisticas.serviciosConSonda}`,
                  etiqueta: 'portales HTTPS alcanzables',
                },
                { valor: resumen.estadisticas.reportesUltimas24h, etiqueta: 'reportes (24h)' },
                { valor: resumen.estadisticas.incidentesActivos, etiqueta: 'alertas activas' },
                { valor: formatearHoraCorta(resumen.ultimaVerificacionTecnica), etiqueta: 'última sonda' },
              ]
            : undefined
        }
      />

      {!servicioActivoSlug && (
        <SegmentedTabs
          ariaLabel="Secciones de Pulso VE"
          activeId={tab}
          onChange={setTab}
          items={[
            { id: 'servicios', label: 'Directorio de Servicios', icono: IconOnline, badge: resumen?.estadisticas.totalServicios },
            { id: 'incidentes', label: 'Alertas Activas', icono: IconEscudo, badge: resumen?.estadisticas.incidentesActivos },
            { id: 'estados', label: 'Actividad por Estado', icono: IconMapa },
            { id: 'metodologia', label: 'Metodología y Privacidad', icono: IconInfo },
          ]}
        />
      )}

      {cargando && <SkeletonCardGrid count={6} columns={3} />}

      {error && <FeedbackNotice tipo="error" texto={error} onCerrar={() => setError(null)} />}

      {/* VISTA DETALLE DE UN SERVICIO + FORMULARIO DE REPORTE */}
      {resumen && servicioActivoSlug && (
        <div className="space-y-4">
          <BackLinkButton onClick={() => setServicioActivoSlug(null)} etiqueta="Volver a todos los servicios" />

          {cargandoDetalle || !detalle ? (
            <SkeletonCardGrid count={3} columns={3} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              <div className="lg:col-span-2 space-y-4">
                <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#173F46] dark:text-[#9FD0D6]">
                        {detalle.servicio.provider}
                      </div>
                      <h2 className="text-2xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
                        {detalle.servicio.name}
                      </h2>
                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-0.5">
                        {detalle.servicio.description}
                      </p>
                    </div>
                    {detalle.servicio.hasTechnicalProbe && (
                      <button
                        type="button"
                        onClick={() => cargarDetalle(detalle.servicio.slug, true)}
                        className={`${AMANO_BTN_SECONDARY} !min-h-[40px] !text-xs whitespace-nowrap`}
                      >
                        <IconCargando className="w-3.5 h-3.5" />
                        <span>Probar portal HTTPS</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                    <div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Estado derivado</div>
                      <div className={`font-bold mt-0.5 inline-flex items-center gap-1.5 ${colorEstado(detalle.servicio.status)}`}>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${indicadorDotColor(detalle.servicio.status)}`} />
                        <span>{detalle.servicio.statusLabel}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Reportes (60 min)</div>
                      <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5] mt-0.5">
                        {detalle.servicio.reportsLast60m}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Reportes (24 h)</div>
                      <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5] mt-0.5">
                        {detalle.servicio.reportsLast24h}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Última sonda HTTPS</div>
                      <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] mt-0.5">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <section className={`${AMANO_CARD_CLASS} p-5 space-y-2.5`}>
                    <h3 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                      Problemas reportados (24h)
                    </h3>
                    {detalle.desgloseProblemas.length === 0 ? (
                      <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                        Sin reportes ciudadanos registrados en las últimas 24 horas.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] text-xs tabular-nums">
                        {detalle.desgloseProblemas.map((item) => (
                          <li key={item.slug} className="py-2 flex items-center justify-between gap-2">
                            <span className="text-[#3E5343] dark:text-[#D7D2C2] font-bold">{item.name}</span>
                            <strong className="text-[#173F46] dark:text-[#B7C77A]">{item.count}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className={`${AMANO_CARD_CLASS} p-5 space-y-2.5`}>
                    <h3 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                      Estados con reportes (24h)
                    </h3>
                    {detalle.desgloseEstados.length === 0 ? (
                      <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                        Sin concentración geográfica reportada.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] text-xs tabular-nums">
                        {detalle.desgloseEstados.map((st) => (
                          <li key={st.code} className="py-2 flex items-center justify-between gap-2">
                            {st.estadoId ? (
                              <button
                                type="button"
                                onClick={() => onAbrirTerritorio(st.estadoId!)}
                                className="text-[#263B2B] dark:text-[#F5F1E5] font-bold hover:text-[#173F46] dark:hover:text-[#B7C77A] hover:underline"
                              >
                                {st.name}
                              </button>
                            ) : (
                              <span className="text-[#263B2B] dark:text-[#F5F1E5] font-bold">{st.name}</span>
                            )}
                            <strong className="text-[#173F46] dark:text-[#B7C77A]">{st.count}</strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {detalle.historialTecnico.length > 0 && (
                  <section className={`${AMANO_CARD_CLASS} p-5 space-y-2.5`}>
                    <h3 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                      Historial de Verificaciones Técnicas HTTPS
                    </h3>
                    <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                      Verifica únicamente la respuesta HTTPS del portal oficial del servicio; no mide conectividad física por zona.
                    </p>
                    <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] text-xs tabular-nums">
                      {detalle.historialTecnico.map((p, idx) => (
                        <div key={`${p.checkedAt}-${idx}`} className="py-2 flex items-center justify-between gap-3">
                          <span className="text-[#5C6E5F] dark:text-[#A3B09A]">{formatearHoraCorta(p.checkedAt)}</span>
                          <span
                            className={
                              p.success
                                ? 'text-[#556B3A] dark:text-[#B7C77A] font-bold'
                                : 'text-[#9E3B33] dark:text-[#EB8B83] font-bold'
                            }
                          >
                            {p.success ? `Alcanzable (HTTP ${p.statusCode})` : textoErrorSonda(p.errorCode)}
                          </span>
                          <span className="text-[#263B2B] dark:text-[#F5F1E5] font-bold">
                            {p.latencyMs !== null ? `${p.latencyMs} ms` : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {detalle.reportesRecientes.length > 0 && (
                  <section className={`${AMANO_CARD_CLASS} p-5 space-y-2.5`}>
                    <h3 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                      Reportes Ciudadanos Recientes
                    </h3>
                    <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] text-xs">
                      {detalle.reportesRecientes.map((r) => (
                        <div key={r.id} className="py-2.5 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                              {r.issueName} · {r.stateName}
                            </span>
                            <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                              {formatearHoraCorta(r.createdAt)}
                            </span>
                          </div>
                          {r.comment && <p className="text-[#3E5343] dark:text-[#D7D2C2]">{r.comment}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
                <div className="flex items-center gap-2">
                  <IconAlerta className="w-4 h-4 text-[#87551B] dark:text-[#E5B875]" />
                  <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    Reportar falla en {detalle.servicio.name}
                  </h3>
                </div>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Reporte 100% anónimo sin registro ni almacenamiento de IP o datos personales.
                </p>

                <form onSubmit={handleEnviarReporte} className="space-y-3">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Tipo de problema</span>
                    <select
                      value={repIssueSlug}
                      onChange={(e) => setRepIssueSlug(e.target.value)}
                      className={AMANO_INPUT_CLASS}
                    >
                      {detalle.tiposProblemaPermitidos.map((tp) => (
                        <option key={tp.slug} value={tp.slug}>
                          {tp.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Estado de Venezuela</span>
                    <select
                      value={repStateCode}
                      onChange={(e) => setRepStateCode(e.target.value)}
                      className={AMANO_INPUT_CLASS}
                    >
                      {resumen.estados.map((est) => (
                        <option key={est.code} value={est.code}>
                          {est.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                      Nota breve (opcional, máx. 140 car.)
                    </span>
                    <textarea
                      rows={2}
                      maxLength={140}
                      value={repComment}
                      onChange={(e) => setRepComment(e.target.value)}
                      placeholder="Ej.: Sin señal en zona norte desde hace 20 minutos..."
                      className={`${AMANO_INPUT_CLASS} resize-none`}
                    />
                  </label>

                  {mensajeReporte && (
                    <FeedbackNotice
                      tipo={mensajeReporte.tipo === 'ok' ? 'exito' : 'error'}
                      texto={mensajeReporte.texto}
                      onCerrar={() => setMensajeReporte(null)}
                    />
                  )}

                  <button
                    type="submit"
                    disabled={enviandoReporte}
                    className={`${AMANO_BTN_PRIMARY} w-full`}
                  >
                    {enviandoReporte ? (
                      <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                    ) : (
                      <IconFlechaDerecha className="w-4 h-4 amano-icon-on-accent" />
                    )}
                    <span>Enviar reporte ciudadano</span>
                  </button>
                </form>
              </section>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: DIRECTORIO DE SERVICIOS + REPORTE RÁPIDO */}
      {resumen && !servicioActivoSlug && tab === 'servicios' && (
        <div className="space-y-5">
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <IconPulso className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6]" />
                <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Reportar una falla ahora
                </h2>
              </div>
              <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                Anónimo · Actualiza el pulso nacional al instante
              </span>
            </div>

            <form
              onSubmit={handleEnviarReporte}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end"
            >
              <label className="space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Servicio</span>
                <select
                  value={repServicioSlug}
                  onChange={(e) => setRepServicioSlug(e.target.value)}
                  className={AMANO_INPUT_CLASS}
                >
                  {resumen.servicios.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Tipo de falla</span>
                <select
                  value={repIssueSlug}
                  onChange={(e) => setRepIssueSlug(e.target.value)}
                  className={AMANO_INPUT_CLASS}
                >
                  {tiposProblemaParaServicio.map((tp) => (
                    <option key={tp.slug} value={tp.slug}>
                      {tp.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Estado</span>
                <select
                  value={repStateCode}
                  onChange={(e) => setRepStateCode(e.target.value)}
                  className={AMANO_INPUT_CLASS}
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
                className={`${AMANO_BTN_PRIMARY} whitespace-nowrap`}
              >
                {enviandoReporte ? (
                  <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                ) : (
                  <IconFlechaDerecha className="w-4 h-4 amano-icon-on-accent" />
                )}
                <span>Registrar falla</span>
              </button>
            </form>

            {mensajeReporte && (
              <FeedbackNotice
                tipo={mensajeReporte.tipo === 'ok' ? 'exito' : 'error'}
                texto={mensajeReporte.texto}
                onCerrar={() => setMensajeReporte(null)}
              />
            )}
          </section>

          <section className={`${AMANO_CARD_CLASS} p-4 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center`}>
            <div className="relative flex-1">
              <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar servicio (CANTV, Banesco, BDV, Corpoelec, Digitel, SAIME...)"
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
              aria-label="Filtrar por categoría"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              className={`${AMANO_INPUT_CLASS} sm:w-52`}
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
              className={`${AMANO_INPUT_CLASS} sm:w-52`}
            >
              <option value="todos">Todos los estados</option>
              <option value="con_sonda">Con sonda técnica HTTPS</option>
              <option value="incidentes">Solo con alertas activas</option>
            </select>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {serviciosFiltrados.map((svc) => (
              <article
                key={svc.slug}
                className={`${AMANO_CARD_CLASS} p-4 flex flex-col justify-between space-y-3 hover:border-[#718653] dark:hover:border-[#B7C77A] transition`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#173F46] dark:text-[#9FD0D6] truncate">{svc.provider}</span>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums shrink-0">
                      {svc.reportsLast24h} rep. (24h)
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5] leading-snug">
                    {svc.name}
                  </h3>

                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] line-clamp-2">{svc.description}</p>

                  <div className={`pt-1 text-xs font-bold flex items-center gap-1.5 ${colorEstado(svc.status)}`}>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${indicadorDotColor(svc.status)}`} />
                    <span>{svc.statusLabel}</span>
                  </div>

                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                    {svc.latestProbe ? (
                      svc.latestProbe.success ? (
                        <span>
                          Portal HTTPS:{' '}
                          <strong className="text-[#556B3A] dark:text-[#B7C77A]">
                            {svc.latestProbe.latencyMs} ms
                          </strong>{' '}
                          (HTTP {svc.latestProbe.statusCode})
                        </span>
                      ) : (
                        <span>
                          Portal HTTPS:{' '}
                          <strong className="text-[#9E3B33] dark:text-[#EB8B83]">
                            {textoErrorSonda(svc.latestProbe.errorCode)}
                          </strong>
                        </span>
                      )
                    ) : svc.hasTechnicalProbe ? (
                      <span>Sonda HTTPS programada</span>
                    ) : (
                      <span>Seguimiento por reportes ciudadanos</span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setServicioActivoSlug(svc.slug)}
                    className="font-bold text-[#173F46] dark:text-[#B7C77A] hover:underline"
                  >
                    Ver detalle
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirReporteRapido(svc)}
                    className="font-bold text-[#87551B] dark:text-[#E5B875] hover:underline"
                  >
                    Reportar falla
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ALERTAS E INCIDENTES ACTIVOS */}
      {resumen && !servicioActivoSlug && tab === 'incidentes' && (
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
          <div>
            <h2 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Alertas e Incidentes Activos ({resumen.incidentesActivos.length})
            </h2>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Servicios que presentan fallas técnicas en su portal HTTPS o concentración de reportes ciudadanos en la última hora.
            </p>
          </div>

          {resumen.incidentesActivos.length === 0 ? (
            <EmptyState
              compacto
              icono={IconCheckCirculo}
              variante="explorar"
              titulo="No hay incidentes activos registrados en este momento"
              descripcion="Si experimentas una falla en tu zona, repórtala desde el Directorio de Servicios para reflejarla en tiempo real."
              etiquetaAccion="Ir a Servicios"
              onAccion={() => setTab('servicios')}
            />
          ) : (
            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
              {resumen.incidentesActivos.map((svc) => (
                <div key={svc.slug} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${indicadorDotColor(svc.status)}`} />
                      <h3 className="font-bold text-[#263B2B] dark:text-[#F5F1E5] text-sm">{svc.name}</h3>
                      <span className={`text-xs font-bold ${colorEstado(svc.status)}`}>{svc.statusLabel}</span>
                    </div>
                    <div className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                      {svc.reportsLast60m} reportes en la última hora · {svc.reportsLast24h} en 24h
                      {svc.topIssue ? ` · Principal: ${svc.topIssue.name}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setServicioActivoSlug(svc.slug)}
                    className={`${AMANO_BTN_PRIMARY} !min-h-[40px] !text-xs whitespace-nowrap shrink-0`}
                  >
                    Inspeccionar servicio
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ACTIVIDAD POR ESTADO */}
      {resumen && !servicioActivoSlug && tab === 'estados' && (
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
          <div>
            <h2 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Actividad de Reportes por Entidad Federal
            </h2>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Distribución territorial de reportes ciudadanos de servicios en las últimas 24 horas, conectada con el Explorador Territorial de A mano.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 tabular-nums">
            {resumen.actividadEstados.map((est) => (
              <div
                key={est.code}
                className={`${AMANO_SUBCARD_CLASS} p-3.5 flex items-center justify-between gap-3`}
              >
                <div>
                  <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] text-sm">{est.name}</div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    {est.code} · {est.reports60m} última hora · <strong>{est.reports24h}</strong> en 24h
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAbrirTerritorio(est.estadoId)}
                  className="text-xs font-bold text-[#173F46] dark:text-[#9FD0D6] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <IconMapa className="w-3.5 h-3.5" />
                  <span>Mapa</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: METODOLOGÍA Y PRIVACIDAD */}
      {resumen && !servicioActivoSlug && tab === 'metodologia' && (
        <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4 text-sm text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed`}>
          <div className="flex items-center gap-2 text-[#263B2B] dark:text-[#F5F1E5]">
            <IconPulso className="w-5 h-5 text-[#173F46] dark:text-[#B7C77A]" />
            <h2 className="text-xl font-black">Metodología de Medición y Privacidad (Pulso VE)</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1.5`}>
              <div className="font-black text-[#173F46] dark:text-[#B7C77A]">
                1. Sin datos suficientes ≠ Funcionamiento normal
              </div>
              <p>
                Un servicio sin reportes ciudadanos y sin sonda técnica activa se muestra explícitamente como «Sin datos suficientes todavía». Pulso VE jamás inventa fallas ni certifica disponibilidad operativa total sin evidencia.
              </p>
            </div>
            <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1.5`}>
              <div className="font-black text-[#173F46] dark:text-[#B7C77A]">
                2. Alcance de las sondas técnicas HTTPS
              </div>
              <p>
                Las verificaciones técnicas envían solicitudes HEAD verificadas por TLS a una lista blanca fija de portales oficiales venezolanos. Confirman si el portal web responde y su latencia, pero no prueban el estado eléctrico o de red local en cada estado.
              </p>
            </div>
            <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1.5`}>
              <div className="font-black text-[#173F46] dark:text-[#B7C77A]">3. Privacidad por diseño</div>
              <p>
                Los reportes ciudadanos solo registran servicio, tipo de problema, código de estado (ISO 3166-2) y una nota opcional breve. No requieren cuenta y no guardan cédulas, correos ni direcciones IP en los registros de fallas.
              </p>
            </div>
            <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1.5`}>
              <div className="font-black text-[#173F46] dark:text-[#B7C77A]">
                4. Integración territorial nativa
              </div>
              <p>
                Cada reporte se mapea a las 25 entidades federales de A mano para cruzar incidentes de conectividad, electricidad o banca directamente con el Explorador Territorial y el Directorio Nacional.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
