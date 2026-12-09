/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Ficha completa de establecimiento de Hoteles de Venezuela:
 * - Galería de fotos reales con respaldo seguro ante fallos de carga.
 * - Servicios verificados, ubicación georreferenciada y vínculo directo al Explorador Territorial.
 * - Selector estricto de habitaciones reales (sin inventar habitaciones ni tarifas).
 * - Solicitud directa por WhatsApp (0% comisiones) con código determinista HDV-YYYYMMDD-XXXXXX
 *   y estado inicial "solicitud_recibida" (pendiente de confirmación por recepción).
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  DetalleEstablecimientoRespuesta,
  HotelEstablecimiento,
  HotelHabitacion,
  SolicitudReservaWhatsApp,
} from '../../types/hoteles';
import {
  construirMensajeWhatsAppReserva,
  construirUrlWhatsAppReserva,
  crearORecuperarSolicitudWhatsApp,
  formatearEnlaceInstagram,
  formatearEnlaceWeb,
  guardarSolicitudLocalYNotificar,
  obtenerDetalleEstablecimiento,
} from '../../services/hotelesService';
import {
  ArrowLeft,
  Award,
  BedDouble,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Globe,
  Info,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Scale,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';

interface HotelDetalleViewProps {
  slugOId: string | number;
  establecimientoResumen?: HotelEstablecimiento | null;
  enComparador: boolean;
  onToggleComparador: (id: number) => void;
  onVolver: () => void;
  onSeleccionarRelacionado: (slug: string) => void;
  onAbrirTerritorio: (estadoId: string) => void;
  onSolicitudRegistrada?: (solicitudes: SolicitudReservaWhatsApp[]) => void;
}

const FotoEstablecimiento: React.FC<{
  src: string | null;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
  }, [src]);

  if (!src || error) {
    return (
      <div
        className={`bg-gradient-to-br from-[#00277A] via-[#0A3D91] to-[#1354B8] flex flex-col items-center justify-center text-white/90 p-6 text-center ${className}`}
      >
        <Building2 className="w-10 h-10 text-[#F8D800] mb-2" />
        <span className="text-sm font-semibold line-clamp-2 max-w-xs">{alt}</span>
        <span className="text-[11px] text-white/70 mt-1">Hoteles de Venezuela</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
      className={className}
    />
  );
};

export const HotelDetalleView: React.FC<HotelDetalleViewProps> = ({
  slugOId,
  establecimientoResumen,
  enComparador,
  onToggleComparador,
  onVolver,
  onSeleccionarRelacionado,
  onAbrirTerritorio,
  onSolicitudRegistrada,
}) => {
  const [detalle, setDetalle] = useState<DetalleEstablecimientoRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [fotoActivaIdx, setFotoActivaIdx] = useState(0);

  // Estado del formulario de solicitud directa por WhatsApp
  const [cantidadesHabitacion, setCantidadesHabitacion] = useState<Record<string, number>>({});
  const [adultos, setAdultos] = useState(2);
  const [ninos, setNinos] = useState(0);
  const [fechaEntrada, setFechaEntrada] = useState('');
  const [fechaSalida, setFechaSalida] = useState('');
  const [nombreHuesped, setNombreHuesped] = useState('');
  const [telefonoHuesped, setTelefonoHuesped] = useState('');
  const [notas, setNotas] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [solicitudEnviadaFeedback, setSolicitudEnviadaFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setErrorCarga(null);
    setFotoActivaIdx(0);
    setCantidadesHabitacion({});
    setSolicitudEnviadaFeedback(null);

    obtenerDetalleEstablecimiento(slugOId)
      .then((res) => {
        if (cancelado) return;
        setDetalle(res);
      })
      .catch((err) => {
        if (cancelado) return;
        setErrorCarga(err?.message || 'No se pudo cargar la ficha completa.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [slugOId]);

  const est = detalle?.establecimiento || establecimientoResumen || null;
  const habitaciones: HotelHabitacion[] = detalle?.habitaciones || [];
  const relacionados: HotelEstablecimiento[] = detalle?.relacionados || [];

  const fotos = useMemo(() => {
    if (!est) return [];
    const lista = est.imagenes && est.imagenes.length > 0 ? est.imagenes : est.imagenPrincipal ? [est.imagenPrincipal] : [];
    return Array.from(new Set(lista));
  }, [est]);

  const ajustarCantidadHabitacion = (hab: HotelHabitacion, delta: number) => {
    const key = String(hab.id);
    const maxUnidades = hab.unidadesDisponibles && hab.unidadesDisponibles > 0 ? Math.min(hab.unidadesDisponibles, 10) : 10;
    setCantidadesHabitacion((prev) => {
      const actual = prev[key] || 0;
      const siguiente = Math.max(0, Math.min(maxUnidades, actual + delta));
      return { ...prev, [key]: siguiente };
    });
  };

  const habitacionesSeleccionadas = useMemo(() => {
    return habitaciones
      .map((h) => ({
        habitacion: h,
        cantidad: cantidadesHabitacion[String(h.id)] || 0,
      }))
      .filter((item) => item.cantidad > 0);
  }, [habitaciones, cantidadesHabitacion]);

  const ubicacionLabel = useMemo(() => {
    if (!est) return 'Venezuela';
    return [est.ciudad, est.destinoNombre, est.estado]
      .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx)
      .join(', ');
  }, [est]);

  const solicitudActual = useMemo(() => {
    if (!est) return null;
    return crearORecuperarSolicitudWhatsApp({
      establecimientoId: est.id,
      establecimientoSlug: est.slug,
      establecimientoNombre: est.nombre,
      ubicacionLabel,
      whatsappOriginal: est.whatsapp || est.telefono,
      habitacionesSeleccionadas,
      adultos,
      ninos,
      fechaEntrada,
      fechaSalida,
      nombreHuesped,
      telefonoHuesped,
      notas,
    });
  }, [
    est,
    ubicacionLabel,
    habitacionesSeleccionadas,
    adultos,
    ninos,
    fechaEntrada,
    fechaSalida,
    nombreHuesped,
    telefonoHuesped,
    notas,
  ]);

  const urlWhatsApp = useMemo(
    () => (solicitudActual ? construirUrlWhatsAppReserva(solicitudActual) : null),
    [solicitudActual]
  );

  const mensajeTexto = useMemo(
    () => (solicitudActual ? construirMensajeWhatsAppReserva(solicitudActual) : ''),
    [solicitudActual]
  );

  const subtotalEstimado = useMemo(() => {
    if (!solicitudActual || habitacionesSeleccionadas.length === 0) return null;
    let sumaPorNoche = 0;
    let todosConPrecio = true;
    for (const item of habitacionesSeleccionadas) {
      if (item.habitacion.precioPorNoche && item.habitacion.precioPorNoche > 0) {
        sumaPorNoche += item.habitacion.precioPorNoche * item.cantidad;
      } else {
        todosConPrecio = false;
      }
    }
    if (!todosConPrecio || sumaPorNoche <= 0) return null;
    const noches = solicitudActual.noches || 1;
    return {
      porNoche: sumaPorNoche,
      total: sumaPorNoche * noches,
      noches,
    };
  }, [solicitudActual, habitacionesSeleccionadas]);

  const handleRegistrarSolicitud = () => {
    if (!solicitudActual) return;
    const actualizadas = guardarSolicitudLocalYNotificar(solicitudActual);
    onSolicitudRegistrada?.(actualizadas);
    setSolicitudEnviadaFeedback(solicitudActual.codigoSolicitud);
  };

  const handleCopiarMensaje = async () => {
    if (!mensajeTexto) return;
    try {
      await navigator.clipboard.writeText(mensajeTexto);
      if (solicitudActual) {
        const actualizadas = guardarSolicitudLocalYNotificar(solicitudActual);
        onSolicitudRegistrada?.(actualizadas);
      }
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2600);
    } catch {
      // Fallback silencioso
    }
  };

  const hoyIso = new Date().toISOString().split('T')[0];

  if (cargando && !est) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#00277A] mx-auto" />
        <p className="text-sm text-slate-600">Cargando ficha y habitaciones verificadas...</p>
      </div>
    );
  }

  if (!est) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-slate-900">
          {errorCarga || 'No se encontró el establecimiento solicitado.'}
        </p>
        <button
          type="button"
          onClick={onVolver}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al catálogo</span>
        </button>
      </div>
    );
  }

  const webUrl = formatearEnlaceWeb(est.sitioWeb);
  const instagramUrl = formatearEnlaceInstagram(est.instagram);
  const mapsUrl =
    est.latitud && est.longitud
      ? `https://www.google.com/maps/search/?api=1&query=${est.latitud},${est.longitud}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${est.nombre} ${est.estado} Venezuela`)}`;

  return (
    <div className="space-y-5">
      {/* Barra superior de retorno y acciones rápidas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onVolver}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a alojamientos</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleComparador(est.id)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 whitespace-nowrap ${
              enComparador
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-[#00277A]'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>{enComparador ? 'En comparador' : 'Comparar'}</span>
          </button>

          {est.estadoId && (
            <button
              type="button"
              onClick={() => onAbrirTerritorio(est.estadoId!)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#00277A] text-slate-700 hover:text-[#00277A] text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              <span>Explorar {est.estado}</span>
            </button>
          )}
        </div>
      </div>

      {/* Layout principal de 2 columnas en escritorio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Columna izquierda: Galería + Descripción + Habitaciones reales + Contacto */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Galería fotográfica limpia */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
              <FotoEstablecimiento
                src={fotos[fotoActivaIdx] || est.imagenPrincipal}
                alt={est.nombre}
                className="w-full h-full object-cover"
              />

              {fotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setFotoActivaIdx((i) => (i === 0 ? fotos.length - 1 : i - 1))}
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-md flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFotoActivaIdx((i) => (i === fotos.length - 1 ? 0 : i + 1))}
                    aria-label="Foto siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-md flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-xs font-medium tabular-nums">
                    {fotoActivaIdx + 1} / {fotos.length}
                  </div>
                </>
              )}
            </div>

            {fotos.length > 1 && (
              <div className="p-3 bg-slate-50/70 border-t border-slate-100 flex gap-2 overflow-x-auto">
                {fotos.slice(0, 10).map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setFotoActivaIdx(idx)}
                    className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                      idx === fotoActivaIdx ? 'border-[#00277A] ring-2 ring-[#00277A]/20' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                    aria-label={`Ver imagen ${idx + 1}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${est.nombre} ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Cabecera informativa del establecimiento */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-semibold text-[#0050B8]">{est.categoriaNombre}</span>
                  <span>·</span>
                  <span>{ubicacionLabel}</span>
                  {est.calificacion > 0 && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        {est.calificacion.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] leading-tight">
                  {est.nombre}
                </h1>

                {(est.tieneSelloHDV || est.esCircuitoExcelencia) && (
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold">
                    {est.tieneSelloHDV && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        Sello Verificado Hoteles de Venezuela
                      </span>
                    )}
                    {est.esCircuitoExcelencia && (
                      <span className="inline-flex items-center gap-1.5 text-amber-700">
                        <Award className="w-4 h-4 shrink-0" />
                        Circuito de la Excelencia
                      </span>
                    )}
                  </div>
                )}
              </div>

              {est.descripcion && (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {est.descripcion}
                </p>
              )}

              {/* Dirección, horario y enlaces externos */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                {est.direccion && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#0050B8] shrink-0 mt-0.5" />
                    <span>{est.direccion}</span>
                  </div>
                )}
                {est.horario && (
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#0050B8] shrink-0 mt-0.5" />
                    <span>{est.horario}</span>
                  </div>
                )}
                {est.telefono && (
                  <a
                    href={`tel:${est.telefono.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-2 text-slate-700 hover:text-[#00277A] font-medium"
                  >
                    <Phone className="w-4 h-4 text-[#0050B8] shrink-0" />
                    <span className="tabular-nums">{est.telefono}</span>
                  </a>
                )}
                {est.email && (
                  <a
                    href={`mailto:${est.email}`}
                    className="flex items-center gap-2 text-slate-700 hover:text-[#00277A] font-medium truncate"
                  >
                    <Mail className="w-4 h-4 text-[#0050B8] shrink-0" />
                    <span className="truncate">{est.email}</span>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-[#00277A] text-xs font-semibold transition inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Abrir en Google Maps</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>

                {webUrl && (
                  <a
                    href={webUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-[#00277A] text-xs font-semibold transition inline-flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Sitio web</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}

                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-[#00277A] text-xs font-semibold transition inline-flex items-center gap-1.5"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{est.instagram}</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Servicios e infraestructura real */}
          {est.servicios.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-3 shadow-2xs">
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Servicios y comodidades declaradas
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-slate-700">
                {est.servicios.map((srv) => (
                  <li key={srv} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{srv}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Habitaciones reales registradas por el establecimiento */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                  Habitaciones y tarifas registradas
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selecciona una o más habitaciones para incluirlas en tu solicitud directa por WhatsApp.
                </p>
              </div>
              {cargando && <Loader2 className="w-4 h-4 animate-spin text-[#0050B8]" />}
            </div>

            {habitaciones.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#0050B8] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-slate-800">
                    Este establecimiento gestiona tarifas y tipos de habitación directamente por WhatsApp.
                  </p>
                  <p>
                    No mostramos precios ni habitaciones estimadas. Completa tus fechas y huéspedes en el panel lateral para enviar una solicitud directa de disponibilidad.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                {habitaciones.map((hab) => {
                  const cant = cantidadesHabitacion[String(hab.id)] || 0;
                  return (
                    <div
                      key={hab.id}
                      className={`p-4 transition ${cant > 0 ? 'bg-blue-50/40' : 'bg-white'}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          {hab.imagenPrincipal ? (
                            <img
                              src={hab.imagenPrincipal}
                              alt={hab.nombre}
                              referrerPolicy="no-referrer"
                              className="w-20 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-lg bg-slate-100 text-[#00277A] flex items-center justify-center shrink-0">
                              <BedDouble className="w-6 h-6" />
                            </div>
                          )}

                          <div className="min-w-0 space-y-1">
                            <h3 className="text-sm font-bold text-slate-900">{hab.nombre}</h3>
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 tabular-nums">
                              {hab.capacidad && (
                                <span className="inline-flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5" />
                                  Hasta {hab.capacidad} {hab.capacidad === 1 ? 'persona' : 'personas'}
                                </span>
                              )}
                              {hab.codigoONumero && (
                                <>
                                  <span>·</span>
                                  <span>Cód. {hab.codigoONumero}</span>
                                </>
                              )}
                              {hab.categoria && (
                                <>
                                  <span>·</span>
                                  <span>{hab.categoria}</span>
                                </>
                              )}
                            </div>
                            {hab.descripcion && (
                              <p className="text-xs text-slate-600 line-clamp-2">{hab.descripcion}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-left sm:text-right">
                            {hab.precioPorNoche ? (
                              <>
                                <div className="text-lg font-bold text-[#00277A] tabular-nums">
                                  ${hab.precioPorNoche.toLocaleString('es-VE')}
                                  <span className="text-xs font-normal text-slate-500"> {hab.moneda}/noche</span>
                                </div>
                              </>
                            ) : (
                              <div className="text-xs font-semibold text-slate-500">Consultar tarifa</div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => ajustarCantidadHabitacion(hab, -1)}
                              disabled={cant === 0}
                              aria-label={`Quitar una unidad de ${hab.nombre}`}
                              className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:border-[#00277A] disabled:opacity-40 flex items-center justify-center text-slate-700"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-7 text-center text-sm font-bold text-slate-900 tabular-nums">
                              {cant}
                            </span>
                            <button
                              type="button"
                              onClick={() => ajustarCantidadHabitacion(hab, 1)}
                              aria-label={`Añadir una unidad de ${hab.nombre}`}
                              className="w-9 h-9 rounded-lg bg-[#00277A] hover:bg-[#001d5c] text-white flex items-center justify-center"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Otros alojamientos en la misma zona */}
          {relacionados.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-marmelad text-lg font-bold text-[#00277A] px-0.5">
                Otras opciones en {est.destinoNombre || est.estado}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {relacionados.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSeleccionarRelacionado(rel.slug)}
                    className="bg-white rounded-xl border border-slate-200/90 hover:border-[#00277A] overflow-hidden text-left transition group"
                  >
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                      <FotoEstablecimiento
                        src={rel.imagenPrincipal}
                        alt={rel.nombre}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="text-xs font-bold text-slate-900 group-hover:text-[#00277A] truncate">
                        {rel.nombre}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {rel.categoriaNombre} · {rel.estado}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Columna derecha: Panel Sticky de Solicitud Directa por WhatsApp (0% comisiones) */}
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-4">
            <div className="space-y-1 pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Trato directo · 0% comisiones
                </span>
                {solicitudActual && (
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {solicitudActual.codigoSolicitud}
                  </span>
                )}
              </div>
              <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
                Solicitar disponibilidad
              </h2>
              <p className="text-xs text-slate-500">
                Envía tu solicitud directamente al WhatsApp oficial del establecimiento.
              </p>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 block">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#0050B8]" />
                  Check-in
                </span>
                <input
                  type="date"
                  min={hoyIso}
                  value={fechaEntrada}
                  onChange={(e) => setFechaEntrada(e.target.value)}
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-[#00277A] focus:outline-none tabular-nums"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#0050B8]" />
                  Check-out
                </span>
                <input
                  type="date"
                  min={fechaEntrada || hoyIso}
                  value={fechaSalida}
                  onChange={(e) => setFechaSalida(e.target.value)}
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-[#00277A] focus:outline-none tabular-nums"
                />
              </label>
            </div>

            {/* Huéspedes */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-700">Adultos</div>
                  <div className="text-[10px] text-slate-500">12+ años</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdultos((a) => Math.max(1, a - 1))}
                    aria-label="Restar adulto"
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-xs font-bold tabular-nums">{adultos}</span>
                  <button
                    type="button"
                    onClick={() => setAdultos((a) => Math.min(20, a + 1))}
                    aria-label="Sumar adulto"
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-700">Niños</div>
                  <div className="text-[10px] text-slate-500">0–11 años</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNinos((n) => Math.max(0, n - 1))}
                    aria-label="Restar niño"
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-xs font-bold tabular-nums">{ninos}</span>
                  <button
                    type="button"
                    onClick={() => setNinos((n) => Math.min(15, n + 1))}
                    aria-label="Sumar niño"
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Datos opcionales del huésped */}
            <div className="space-y-2.5">
              <input
                type="text"
                value={nombreHuesped}
                onChange={(e) => setNombreHuesped(e.target.value)}
                placeholder="Tu nombre (opcional)"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#00277A] focus:outline-none"
              />
              <input
                type="tel"
                value={telefonoHuesped}
                onChange={(e) => setTelefonoHuesped(e.target.value)}
                placeholder="Tu teléfono / WhatsApp (opcional)"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#00277A] focus:outline-none"
              />
              <textarea
                rows={2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Notas: hora de llegada, traslados, cuna, mascota..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#00277A] focus:outline-none resize-none"
              />
            </div>

            {/* Resumen real de selección */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Huéspedes</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {adultos + ninos} ({adultos} ad.{ninos > 0 ? `, ${ninos} niños` : ''})
                </span>
              </div>
              {solicitudActual?.noches && (
                <div className="flex items-center justify-between text-slate-600">
                  <span>Estancia</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {solicitudActual.noches} {solicitudActual.noches === 1 ? 'noche' : 'noches'}
                  </span>
                </div>
              )}
              {habitacionesSeleccionadas.length > 0 && (
                <div className="pt-1 border-t border-slate-200/70 space-y-1">
                  {habitacionesSeleccionadas.map((item) => (
                    <div key={item.habitacion.id} className="flex items-center justify-between text-slate-700">
                      <span className="truncate pr-2">
                        {item.cantidad}x {item.habitacion.nombre}
                      </span>
                      {item.habitacion.precioPorNoche && (
                        <span className="font-semibold tabular-nums shrink-0">
                          ${(item.habitacion.precioPorNoche * item.cantidad).toLocaleString('es-VE')}/n
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {subtotalEstimado && (
                <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-sm font-bold text-[#00277A] tabular-nums">
                  <span>Referencia ({subtotalEstimado.noches} {subtotalEstimado.noches === 1 ? 'noche' : 'noches'})</span>
                  <span>${subtotalEstimado.total.toLocaleString('es-VE')} USD</span>
                </div>
              )}
            </div>

            {/* Botones de acción (nunca window.open, siempre enlace <a> directo + copiar) */}
            <div className="space-y-2">
              {urlWhatsApp ? (
                <a
                  href={urlWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleRegistrarSolicitud}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Enviar solicitud por WhatsApp</span>
                </a>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Este establecimiento no tiene número de WhatsApp registrado. Puedes copiar la solicitud y enviarla por correo o llamada directa.
                </div>
              )}

              <button
                type="button"
                onClick={handleCopiarMensaje}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition flex items-center justify-center gap-2"
              >
                {copiado ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Mensaje de solicitud copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar texto de la solicitud</span>
                  </>
                )}
              </button>
            </div>

            {solicitudEnviadaFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Solicitud {solicitudEnviadaFeedback} guardada en «Mis Solicitudes»</span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  Recuerda que queda sujeta a verificación y confirmación directa de recepción.
                </p>
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Esta orden inicia como solicitud pendiente de verificación y confirmación por el establecimiento. No se realizan cobros ni comisiones de intermediación.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
