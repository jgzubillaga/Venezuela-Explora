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
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  BackLinkButton,
  FeedbackNotice,
} from '../../components/ui/DesignSystem';
import {
  IconCalendarioOrg,
  IconCamara,
  IconCargando,
  IconCheck,
  IconCheckCirculo,
  IconChevronDerecha,
  IconChevronIzquierda,
  IconComunicaciones,
  IconCopiar,
  IconCorreo,
  IconDocumentos,
  IconEnlaceExterno,
  IconEscudo,
  IconFavoritos,
  IconHoteles,
  IconInfo,
  IconMapa,
  IconMas,
  IconMenos,
  IconPersonas,
  IconReloj,
  IconTelefono,
  IconUbicacion,
  IconWeb,
} from '../../components/brand/AManoIcons';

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
        className={`bg-gradient-to-br from-[#173F46] via-[#263B2B] to-[#3E5343] flex flex-col items-center justify-center text-[#F5F1E5] p-6 text-center ${className}`}
      >
        <IconHoteles className="w-10 h-10 text-[#B7C77A] mb-2" />
        <span className="text-sm font-bold line-clamp-2 max-w-xs">{alt}</span>
        <span className="text-[11px] text-[#D7D2C2] mt-1">Hoteles de Venezuela</span>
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
    const lista =
      est.imagenes && est.imagenes.length > 0
        ? est.imagenes
        : est.imagenPrincipal
        ? [est.imagenPrincipal]
        : [];
    return Array.from(new Set(lista));
  }, [est]);

  const ajustarCantidadHabitacion = (hab: HotelHabitacion, delta: number) => {
    const key = String(hab.id);
    const maxUnidades =
      hab.unidadesDisponibles && hab.unidadesDisponibles > 0
        ? Math.min(hab.unidadesDisponibles, 10)
        : 10;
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
      <div className={`${AMANO_CARD_CLASS} p-10 text-center space-y-3`}>
        <IconCargando className="w-7 h-7 animate-spin text-[#173F46] dark:text-[#B7C77A] mx-auto" />
        <p className="text-sm text-[#3E5343] dark:text-[#D7D2C2]">
          Cargando ficha y habitaciones verificadas...
        </p>
      </div>
    );
  }

  if (!est) {
    return (
      <div className={`${AMANO_CARD_CLASS} p-8 text-center space-y-4`}>
        <p className="text-sm font-bold text-[#263B2B] dark:text-[#F5F1E5]">
          {errorCarga || 'No se encontró el establecimiento solicitado.'}
        </p>
        <div className="flex justify-center">
          <BackLinkButton onClick={onVolver} etiqueta="Volver al catálogo" />
        </div>
      </div>
    );
  }

  const webUrl = formatearEnlaceWeb(est.sitioWeb);
  const instagramUrl = formatearEnlaceInstagram(est.instagram);
  const mapsUrl =
    est.latitud && est.longitud
      ? `https://www.google.com/maps/search/?api=1&query=${est.latitud},${est.longitud}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${est.nombre} ${est.estado} Venezuela`
        )}`;

  return (
    <div className="space-y-5">
      {/* Barra superior de retorno y acciones rápidas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLinkButton onClick={onVolver} etiqueta="Volver a alojamientos" />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleComparador(est.id)}
            className={enComparador ? AMANO_BTN_PRIMARY : AMANO_BTN_SECONDARY}
          >
            <IconDocumentos className="w-4 h-4 shrink-0" />
            <span>{enComparador ? 'En comparador' : 'Comparar'}</span>
          </button>

          {est.estadoId && (
            <button
              type="button"
              onClick={() => onAbrirTerritorio(est.estadoId!)}
              className={AMANO_BTN_SECONDARY}
            >
              <IconMapa className="w-4 h-4 shrink-0 text-[#173F46] dark:text-[#B7C77A]" />
              <span>Explorar {est.estado}</span>
            </button>
          )}
        </div>
      </div>

      {/* Layout principal de 2 columnas en escritorio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Columna izquierda: Galería + Descripción + Habitaciones reales + Contacto */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Galería fotográfica */}
          <div className={`${AMANO_CARD_CLASS} overflow-hidden`}>
            <div className="relative aspect-[16/10] bg-[#F5F1E5] dark:bg-[#213326] overflow-hidden">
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/92 dark:bg-[#111B14]/88 hover:bg-white dark:hover:bg-[#1A291E] text-[#263B2B] dark:text-[#F5F1E5] shadow-md flex items-center justify-center transition"
                  >
                    <IconChevronIzquierda className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFotoActivaIdx((i) => (i === fotos.length - 1 ? 0 : i + 1))}
                    aria-label="Foto siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/92 dark:bg-[#111B14]/88 hover:bg-white dark:hover:bg-[#1A291E] text-[#263B2B] dark:text-[#F5F1E5] shadow-md flex items-center justify-center transition"
                  >
                    <IconChevronDerecha className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#111B14]/82 text-[#F5F1E5] text-xs font-bold tabular-nums">
                    {fotoActivaIdx + 1} / {fotos.length}
                  </div>
                </>
              )}
            </div>

            {fotos.length > 1 && (
              <div className="p-3 bg-[#F5F1E5] dark:bg-[#111B14] border-t border-[#E2DDD0] dark:border-[#2F4736] flex gap-2 overflow-x-auto">
                {fotos.slice(0, 10).map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setFotoActivaIdx(idx)}
                    className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                      idx === fotoActivaIdx
                        ? 'border-[#173F46] dark:border-[#B7C77A] ring-2 ring-[#718653]/25'
                        : 'border-transparent opacity-75 hover:opacity-100'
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
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  <span className="font-bold text-[#173F46] dark:text-[#9FD0D6]">
                    {est.categoriaNombre}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ubicacionLabel}</span>
                  {est.calificacion > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                        <IconFavoritos filled className="w-3.5 h-3.5 text-[#9A6324] dark:text-[#E5B875] amano-icon-mono" />
                        {est.calificacion.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-[#263B2B] dark:text-[#F5F1E5] leading-tight">
                  {est.nombre}
                </h1>

                {(est.tieneSelloHDV || est.esCircuitoExcelencia) && (
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold">
                    {est.tieneSelloHDV && (
                      <span className="inline-flex items-center gap-1.5 text-[#556B3A] dark:text-[#B7C77A]">
                        <IconEscudo className="w-4 h-4 shrink-0" />
                        Sello Verificado Hoteles de Venezuela
                      </span>
                    )}
                    {est.esCircuitoExcelencia && (
                      <span className="inline-flex items-center gap-1.5 text-[#87551B] dark:text-[#E5B875]">
                        <IconFavoritos className="w-4 h-4 amano-icon-mono shrink-0" />
                        Circuito de la Excelencia
                      </span>
                    )}
                  </div>
                )}
              </div>

              {est.descripcion && (
                <p className="text-sm text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed whitespace-pre-line">
                  {est.descripcion}
                </p>
              )}

              {/* Dirección, horario y enlaces */}
              <div className="pt-4 border-t border-[#E2DDD0] dark:border-[#2F4736] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                {est.direccion && (
                  <div className="flex items-start gap-2">
                    <IconUbicacion className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6] shrink-0 mt-0.5" />
                    <span>{est.direccion}</span>
                  </div>
                )}
                {est.horario && (
                  <div className="flex items-start gap-2">
                    <IconReloj className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6] shrink-0 mt-0.5" />
                    <span>{est.horario}</span>
                  </div>
                )}
                {est.telefono && (
                  <a
                    href={`tel:${est.telefono.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-2 text-[#263B2B] dark:text-[#F5F1E5] hover:text-[#173F46] dark:hover:text-[#B7C77A] font-bold"
                  >
                    <IconTelefono className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6] shrink-0" />
                    <span className="tabular-nums">{est.telefono}</span>
                  </a>
                )}
                {est.email && (
                  <a
                    href={`mailto:${est.email}`}
                    className="flex items-center gap-2 text-[#263B2B] dark:text-[#F5F1E5] hover:text-[#173F46] dark:hover:text-[#B7C77A] font-bold truncate"
                  >
                    <IconCorreo className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6] shrink-0" />
                    <span className="truncate">{est.email}</span>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconUbicacion className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
                  <span>Abrir en Google Maps</span>
                  <IconEnlaceExterno className="w-3 h-3 opacity-60" />
                </a>

                {webUrl && (
                  <a
                    href={webUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={AMANO_BTN_SECONDARY}
                  >
                    <IconWeb className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
                    <span>Sitio web</span>
                    <IconEnlaceExterno className="w-3 h-3 opacity-60" />
                  </a>
                )}

                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={AMANO_BTN_SECONDARY}
                  >
                    <IconCamara className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
                    <span>{est.instagram}</span>
                    <IconEnlaceExterno className="w-3 h-3 opacity-60" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Servicios e infraestructura real */}
          {est.servicios.length > 0 && (
            <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-3`}>
              <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Servicios y comodidades declaradas
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#3E5343] dark:text-[#D7D2C2]">
                {est.servicios.map((srv) => (
                  <li key={srv} className="flex items-start gap-2">
                    <IconCheck className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A] shrink-0 mt-0.5" />
                    <span>{srv}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Habitaciones reales registradas */}
          <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Habitaciones y tarifas registradas
                </h2>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
                  Selecciona una o más habitaciones para incluirlas en tu solicitud directa por WhatsApp.
                </p>
              </div>
              {cargando && (
                <IconCargando className="w-4 h-4 animate-spin text-[#173F46] dark:text-[#B7C77A]" />
              )}
            </div>

            {habitaciones.length === 0 ? (
              <div
                className={`${AMANO_SUBCARD_CLASS} p-4 text-xs text-[#3E5343] dark:text-[#D7D2C2] flex items-start gap-2.5`}
              >
                <IconInfo className="w-4 h-4 text-[#173F46] dark:text-[#9FD0D6] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                    Este establecimiento gestiona tarifas y tipos de habitación directamente por WhatsApp.
                  </p>
                  <p>
                    No mostramos precios ni habitaciones estimadas. Completa tus fechas y huéspedes en el panel lateral para enviar una solicitud directa de disponibilidad.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl overflow-hidden">
                {habitaciones.map((hab) => {
                  const cant = cantidadesHabitacion[String(hab.id)] || 0;
                  return (
                    <div
                      key={hab.id}
                      className={`p-4 transition ${
                        cant > 0
                          ? 'bg-[#718653]/12 dark:bg-[#B7C77A]/12'
                          : 'bg-white dark:bg-[#1A291E]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          {hab.imagenPrincipal ? (
                            <img
                              src={hab.imagenPrincipal}
                              alt={hab.nombre}
                              referrerPolicy="no-referrer"
                              className="w-20 h-16 rounded-lg object-cover shrink-0 bg-[#F5F1E5] dark:bg-[#213326]"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-lg bg-[#F5F1E5] dark:bg-[#213326] text-[#173F46] dark:text-[#B7C77A] flex items-center justify-center shrink-0">
                              <IconHoteles className="w-6 h-6" />
                            </div>
                          )}

                          <div className="min-w-0 space-y-1">
                            <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                              {hab.nombre}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                              {hab.capacidad && (
                                <span className="inline-flex items-center gap-1">
                                  <IconPersonas className="w-3.5 h-3.5" />
                                  Hasta {hab.capacidad}{' '}
                                  {hab.capacidad === 1 ? 'persona' : 'personas'}
                                </span>
                              )}
                              {hab.codigoONumero && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Cód. {hab.codigoONumero}</span>
                                </>
                              )}
                              {hab.categoria && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{hab.categoria}</span>
                                </>
                              )}
                            </div>
                            {hab.descripcion && (
                              <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] line-clamp-2">
                                {hab.descripcion}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-left sm:text-right">
                            {hab.precioPorNoche ? (
                              <div className="text-lg font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                                ${hab.precioPorNoche.toLocaleString('es-VE')}
                                <span className="text-xs font-normal text-[#5C6E5F] dark:text-[#A3B09A]">
                                  {' '}
                                  {hab.moneda}/noche
                                </span>
                              </div>
                            ) : (
                              <div className="text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                                Consultar tarifa
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => ajustarCantidadHabitacion(hab, -1)}
                              disabled={cant === 0}
                              aria-label={`Quitar una unidad de ${hab.nombre}`}
                              className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] hover:border-[#718653] dark:hover:border-[#B7C77A] disabled:opacity-40 flex items-center justify-center text-[#263B2B] dark:text-[#F5F1E5] transition"
                            >
                              <IconMenos className="w-4 h-4" />
                            </button>
                            <span className="w-7 text-center text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                              {cant}
                            </span>
                            <button
                              type="button"
                              onClick={() => ajustarCantidadHabitacion(hab, 1)}
                              aria-label={`Añadir una unidad de ${hab.nombre}`}
                              className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg bg-[#173F46] dark:bg-[#B7C77A] hover:opacity-92 text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent flex items-center justify-center transition"
                            >
                              <IconMas className="w-4 h-4" />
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
              <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5] px-0.5">
                Otras opciones en {est.destinoNombre || est.estado}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {relacionados.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSeleccionarRelacionado(rel.slug)}
                    className={`${AMANO_CARD_CLASS} hover:border-[#718653] dark:hover:border-[#B7C77A] overflow-hidden text-left transition group`}
                  >
                    <div className="aspect-[16/10] bg-[#F5F1E5] dark:bg-[#213326] overflow-hidden">
                      <FotoEstablecimiento
                        src={rel.imagenPrincipal}
                        alt={rel.nombre}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] group-hover:text-[#173F46] dark:group-hover:text-[#B7C77A] truncate">
                        {rel.nombre}
                      </div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] truncate">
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
          <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="space-y-1 pb-3 border-b border-[#E2DDD0] dark:border-[#2F4736]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#556B3A] dark:text-[#B7C77A]">
                  Trato directo · 0% comisiones
                </span>
                {solicitudActual && (
                  <span className="text-[11px] font-mono text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                    {solicitudActual.codigoSolicitud}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Solicitar disponibilidad
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Envía tu solicitud directamente al WhatsApp oficial del establecimiento.
              </p>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] flex items-center gap-1">
                  <IconCalendarioOrg className="w-3.5 h-3.5 text-[#173F46] dark:text-[#9FD0D6]" />
                  Check-in
                </span>
                <input
                  type="date"
                  min={hoyIso}
                  value={fechaEntrada}
                  onChange={(e) => setFechaEntrada(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} !px-2.5 !py-2 !text-xs tabular-nums`}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] flex items-center gap-1">
                  <IconCalendarioOrg className="w-3.5 h-3.5 text-[#173F46] dark:text-[#9FD0D6]" />
                  Check-out
                </span>
                <input
                  type="date"
                  min={fechaEntrada || hoyIso}
                  value={fechaSalida}
                  onChange={(e) => setFechaSalida(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} !px-2.5 !py-2 !text-xs tabular-nums`}
                />
              </label>
            </div>

            {/* Huéspedes */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className={`${AMANO_SUBCARD_CLASS} p-2.5 flex items-center justify-between`}>
                <div>
                  <div className="text-[11px] font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                    Adultos
                  </div>
                  <div className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A]">12+ años</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdultos((a) => Math.max(1, a - 1))}
                    aria-label="Restar adulto"
                    className="w-8 h-8 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center text-[#263B2B] dark:text-[#F5F1E5]"
                  >
                    <IconMenos className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {adultos}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdultos((a) => Math.min(20, a + 1))}
                    aria-label="Sumar adulto"
                    className="w-8 h-8 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center text-[#263B2B] dark:text-[#F5F1E5]"
                  >
                    <IconMas className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-2.5 flex items-center justify-between`}>
                <div>
                  <div className="text-[11px] font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                    Niños
                  </div>
                  <div className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A]">0–11 años</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNinos((n) => Math.max(0, n - 1))}
                    aria-label="Restar niño"
                    className="w-8 h-8 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center text-[#263B2B] dark:text-[#F5F1E5]"
                  >
                    <IconMenos className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {ninos}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNinos((n) => Math.min(15, n + 1))}
                    aria-label="Sumar niño"
                    className="w-8 h-8 rounded-lg bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-center text-[#263B2B] dark:text-[#F5F1E5]"
                  >
                    <IconMas className="w-3.5 h-3.5" />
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
                className={`${AMANO_INPUT_CLASS} !text-xs`}
              />
              <input
                type="tel"
                value={telefonoHuesped}
                onChange={(e) => setTelefonoHuesped(e.target.value)}
                placeholder="Tu teléfono / WhatsApp (opcional)"
                className={`${AMANO_INPUT_CLASS} !text-xs`}
              />
              <textarea
                rows={2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Notas: hora de llegada, traslados, cuna, mascota..."
                className={`${AMANO_INPUT_CLASS} !min-h-[68px] !text-xs resize-none`}
              />
            </div>

            {/* Resumen real de selección */}
            <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1.5 text-xs`}>
              <div className="flex items-center justify-between text-[#3E5343] dark:text-[#D7D2C2]">
                <span>Huéspedes</span>
                <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                  {adultos + ninos} ({adultos} ad.{ninos > 0 ? `, ${ninos} niños` : ''})
                </span>
              </div>
              {solicitudActual?.noches && (
                <div className="flex items-center justify-between text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Estancia</span>
                  <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {solicitudActual.noches} {solicitudActual.noches === 1 ? 'noche' : 'noches'}
                  </span>
                </div>
              )}
              {habitacionesSeleccionadas.length > 0 && (
                <div className="pt-1 border-t border-[#E2DDD0] dark:border-[#2F4736] space-y-1">
                  {habitacionesSeleccionadas.map((item) => (
                    <div
                      key={item.habitacion.id}
                      className="flex items-center justify-between text-[#3E5343] dark:text-[#D7D2C2]"
                    >
                      <span className="truncate pr-2">
                        {item.cantidad}x {item.habitacion.nombre}
                      </span>
                      {item.habitacion.precioPorNoche && (
                        <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums shrink-0">
                          ${(item.habitacion.precioPorNoche * item.cantidad).toLocaleString('es-VE')}
                          /n
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {subtotalEstimado && (
                <div className="pt-1.5 border-t border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between text-sm font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                  <span>
                    Referencia ({subtotalEstimado.noches}{' '}
                    {subtotalEstimado.noches === 1 ? 'noche' : 'noches'})
                  </span>
                  <span>${subtotalEstimado.total.toLocaleString('es-VE')} USD</span>
                </div>
              )}
            </div>

            {/* Botones de acción (siempre enlace <a> directo + copiar) */}
            <div className="space-y-2">
              {urlWhatsApp ? (
                <a
                  href={urlWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleRegistrarSolicitud}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#263B2B] dark:bg-[#556B3A] hover:opacity-92 text-[#F5F1E5] amano-icon-on-accent text-sm font-black transition flex items-center justify-center gap-2 shadow-xs"
                >
                  <IconComunicaciones className="w-4 h-4 shrink-0" />
                  <span>Enviar solicitud por WhatsApp</span>
                </a>
              ) : (
                <FeedbackNotice
                  tipo="alerta"
                  texto="Este establecimiento no tiene número de WhatsApp registrado. Puedes copiar la solicitud y enviarla por correo o llamada directa."
                />
              )}

              <button
                type="button"
                onClick={handleCopiarMensaje}
                className={`${AMANO_BTN_SECONDARY} w-full`}
              >
                {copiado ? (
                  <>
                    <IconCheckCirculo className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A]" />
                    <span>Mensaje de solicitud copiado</span>
                  </>
                ) : (
                  <>
                    <IconCopiar className="w-4 h-4" />
                    <span>Copiar texto de la solicitud</span>
                  </>
                )}
              </button>
            </div>

            {solicitudEnviadaFeedback && (
              <FeedbackNotice
                tipo="exito"
                texto={`Solicitud ${solicitudEnviadaFeedback} guardada en «Mis Solicitudes». Queda sujeta a verificación y confirmación directa de recepción.`}
              />
            )}

            <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] leading-relaxed">
              Esta orden inicia como solicitud pendiente de verificación y confirmación por el establecimiento. No se realizan cobros ni comisiones de intermediación.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
