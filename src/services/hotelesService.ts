/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cliente de datos y motor de solicitud de reserva directa por WhatsApp (0% comisiones)
 * para Hoteles de Venezuela dentro de Venezuela Explora PWA.
 *
 * Principios de integridad:
 * - Solo utiliza habitaciones y tarifas reales registradas por el establecimiento.
 * - Nunca inventa tarifas ni afirma confirmación automática: toda orden inicia como
 *   "solicitud_recibida" (pendiente de verificación y confirmación por recepción).
 */

import {
  BusquedaHotelesRespuesta,
  CatalogoHotelesRespuesta,
  DetalleEstablecimientoRespuesta,
  HabitacionSeleccionadaOrden,
  SolicitudReservaWhatsApp,
} from '../types/hoteles';

const CATALOGO_CACHE_KEY = 'vzla_explora_hoteles_catalogo_v1';
const SOLICITUDES_STORAGE_KEY = 'hdv_direct_whatsapp_reservation_orders_v1';
const COMPARADOR_STORAGE_KEY = 'vzla_explora_hoteles_comparador_v1';

// ---------------------------------------------------------------------------
// 1. CONSULTA AL PROXY /api/hoteles CON RESPALDO OFFLINE PARA PWA
// ---------------------------------------------------------------------------

export async function obtenerCatalogoHoteles(forzarRecarga = false): Promise<CatalogoHotelesRespuesta> {
  const url = forzarRecarga ? '/api/hoteles/catalogo?recargar=true' : '/api/hoteles/catalogo';
  try {
    const resp = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const data = (await resp.json()) as CatalogoHotelesRespuesta;
    try {
      window.localStorage.setItem(CATALOGO_CACHE_KEY, JSON.stringify(data));
    } catch {
      // Ignorar si la cuota de almacenamiento está llena
    }
    return data;
  } catch (err) {
    // Fallback offline PWA: servir el último catálogo almacenado en el navegador
    try {
      const raw = window.localStorage.getItem(CATALOGO_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as CatalogoHotelesRespuesta;
        return { ...cached, desdeCacheLocal: true };
      }
    } catch {
      // Ignorar
    }
    throw err;
  }
}

export async function obtenerDetalleEstablecimiento(
  identificador: string | number
): Promise<DetalleEstablecimientoRespuesta> {
  const resp = await fetch(`/api/hoteles/establecimiento/${encodeURIComponent(String(identificador))}`, {
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) {
    throw new Error('No se pudo cargar la ficha del establecimiento.');
  }
  return (await resp.json()) as DetalleEstablecimientoRespuesta;
}

export async function buscarHotelesUnificado(
  query: string,
  limite = 4,
  signal?: AbortSignal
): Promise<BusquedaHotelesRespuesta> {
  const q = query.trim();
  if (q.length < 2) {
    return { query: q, total: 0, establecimientos: [], destinos: [], parques: [] };
  }
  const resp = await fetch(
    `/api/hoteles/buscar?q=${encodeURIComponent(q)}&limite=${encodeURIComponent(String(limite))}`,
    { headers: { Accept: 'application/json' }, signal }
  );
  if (!resp.ok) {
    return { query: q, total: 0, establecimientos: [], destinos: [], parques: [] };
  }
  return (await resp.json()) as BusquedaHotelesRespuesta;
}

// ---------------------------------------------------------------------------
// 2. COMPARADOR DE PROPIEDADES (HASTA 3 EN PARALELO)
// ---------------------------------------------------------------------------

export function leerComparadorIds(): number[] {
  try {
    const raw = window.localStorage.getItem(COMPARADOR_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => typeof id === 'number' && Number.isFinite(id)).slice(0, 3)
      : [];
  } catch {
    return [];
  }
}

export function guardarComparadorIds(ids: number[]): number[] {
  const limpios = Array.from(new Set(ids)).slice(0, 3);
  try {
    window.localStorage.setItem(COMPARADOR_STORAGE_KEY, JSON.stringify(limpios));
  } catch {
    // Ignorar
  }
  return limpios;
}

// ---------------------------------------------------------------------------
// 3. MOTOR DE RESERVA DIRECTA POR WHATSAPP (0% COMISIONES)
// ---------------------------------------------------------------------------

export function normalizarTelefonoWhatsApp(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  let digits = String(rawPhone).replace(/\D/g, '');
  if (!digits) return null;

  // Quitar prefijo internacional 00
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  // Números locales venezolanos (ej. 04141234567 -> 584141234567)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `58${digits.slice(1)}`;
  } else if (digits.length === 10 && /^(412|414|416|424|426|2\d{2})/.test(digits)) {
    digits = `58${digits}`;
  }

  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function formatearEnlaceWeb(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function formatearEnlaceInstagram(handle?: string | null): string | null {
  if (!handle) return null;
  const trimmed = handle.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const clean = trimmed.replace(/^@+/, '').replace(/\/+$/, '');
  return clean ? `https://instagram.com/${clean}` : null;
}

function hashFirmaFNV1a(firma: string): string {
  let h = 2166136261;
  for (let i = 0; i < firma.length; i++) {
    h ^= firma.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function calcularNoches(fechaEntrada?: string, fechaSalida?: string): number | undefined {
  if (!fechaEntrada || !fechaSalida) return undefined;
  const inicio = new Date(`${fechaEntrada}T12:00:00`).getTime();
  const fin = new Date(`${fechaSalida}T12:00:00`).getTime();
  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin <= inicio) return undefined;
  return Math.max(1, Math.round((fin - inicio) / 86400000));
}

export function leerSolicitudesGuardadas(): SolicitudReservaWhatsApp[] {
  try {
    const raw = window.localStorage.getItem(SOLICITUDES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((o) => o && typeof o.codigoSolicitud === 'string');
  } catch {
    return [];
  }
}

export function eliminarSolicitudGuardada(codigoSolicitud: string): SolicitudReservaWhatsApp[] {
  const actualizadas = leerSolicitudesGuardadas().filter((s) => s.codigoSolicitud !== codigoSolicitud);
  try {
    window.localStorage.setItem(SOLICITUDES_STORAGE_KEY, JSON.stringify(actualizadas));
  } catch {
    // Ignorar
  }
  return actualizadas;
}

export function crearORecuperarSolicitudWhatsApp(params: {
  establecimientoId: number;
  establecimientoSlug: string;
  establecimientoNombre: string;
  ubicacionLabel: string;
  whatsappOriginal?: string | null;
  habitacionesSeleccionadas: HabitacionSeleccionadaOrden[];
  adultos: number;
  ninos: number;
  fechaEntrada?: string;
  fechaSalida?: string;
  nombreHuesped?: string;
  telefonoHuesped?: string;
  correoHuesped?: string;
  notas?: string;
}): SolicitudReservaWhatsApp {
  const adultos = Math.max(1, Math.round(params.adultos || 1));
  const ninos = Math.max(0, Math.round(params.ninos || 0));
  const totalHuespedes = adultos + ninos;

  const habitacionesValidas = params.habitacionesSeleccionadas.filter(
    (item) => item && item.habitacion && item.habitacion.nombre && item.cantidad > 0
  );
  const totalHabitaciones = habitacionesValidas.reduce((acc, item) => acc + item.cantidad, 0);

  const fechaEntrada = params.fechaEntrada?.trim() || undefined;
  const fechaSalida = params.fechaSalida?.trim() || undefined;
  const noches = calcularNoches(fechaEntrada, fechaSalida);

  const roomsKey = habitacionesValidas
    .map((i) => `${String(i.habitacion.id)}:${i.habitacion.nombre}:${i.cantidad}`)
    .sort()
    .join('|');

  const firmaUnica = [
    String(params.establecimientoId),
    params.establecimientoSlug.toLowerCase(),
    roomsKey,
    `A${adultos}-C${ninos}-T${totalHuespedes}`,
    fechaEntrada || '',
    fechaSalida || '',
    String(noches || ''),
    (params.nombreHuesped || '').trim().toLowerCase(),
    (params.telefonoHuesped || '').replace(/\D/g, ''),
    (params.notas || '').trim().toLowerCase(),
  ].join('::');

  const existentes = leerSolicitudesGuardadas();
  const existente = existentes.find((s) => s.firmaUnica === firmaUnica);
  if (existente) {
    return {
      ...existente,
      estado: 'solicitud_recibida',
      whatsappOriginal: params.whatsappOriginal || existente.whatsappOriginal,
      whatsappNormalizado: normalizarTelefonoWhatsApp(params.whatsappOriginal || existente.whatsappOriginal),
    };
  }

  const ahora = new Date();
  const ymd = [
    ahora.getFullYear(),
    String(ahora.getMonth() + 1).padStart(2, '0'),
    String(ahora.getDate()).padStart(2, '0'),
  ].join('');
  const codigoSolicitud = `HDV-${ymd}-${hashFirmaFNV1a(firmaUnica).slice(0, 6)}`;

  const nueva: SolicitudReservaWhatsApp = {
    codigoSolicitud,
    firmaUnica,
    estado: 'solicitud_recibida',
    creadoEnIso: ahora.toISOString(),
    establecimientoId: params.establecimientoId,
    establecimientoSlug: params.establecimientoSlug,
    establecimientoNombre: params.establecimientoNombre.trim(),
    ubicacionLabel: params.ubicacionLabel.trim(),
    whatsappOriginal: params.whatsappOriginal?.trim() || null,
    whatsappNormalizado: normalizarTelefonoWhatsApp(params.whatsappOriginal),
    habitacionesSeleccionadas: habitacionesValidas,
    totalHabitaciones,
    adultos,
    ninos,
    totalHuespedes,
    fechaEntrada,
    fechaSalida,
    noches,
    nombreHuesped: params.nombreHuesped?.trim() || undefined,
    telefonoHuesped: params.telefonoHuesped?.trim() || undefined,
    correoHuesped: params.correoHuesped?.trim() || undefined,
    notas: params.notas?.trim() || undefined,
  };

  return nueva;
}

export function guardarSolicitudLocalYNotificar(solicitud: SolicitudReservaWhatsApp): SolicitudReservaWhatsApp[] {
  const previas = leerSolicitudesGuardadas().filter((s) => s.codigoSolicitud !== solicitud.codigoSolicitud);
  const actualizadas = [solicitud, ...previas].slice(0, 40);
  try {
    window.localStorage.setItem(SOLICITUDES_STORAGE_KEY, JSON.stringify(actualizadas));
  } catch {
    // Ignorar
  }

  // Registro no bloqueante en el backend proxy
  const mensaje = construirMensajeWhatsAppReserva(solicitud);
  fetch('/api/hoteles/solicitud', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      establishmentId: solicitud.establecimientoId,
      establishmentName: solicitud.establecimientoNombre,
      reservationCode: solicitud.codigoSolicitud,
      touristName: solicitud.nombreHuesped,
      touristPhone: solicitud.telefonoHuesped,
      message: mensaje,
    }),
  }).catch(() => {
    // No interrumpir nunca al usuario
  });

  return actualizadas;
}

export function construirMensajeWhatsAppReserva(solicitud: SolicitudReservaWhatsApp): string {
  const lines: string[] = [];
  lines.push('*SOLICITUD DE RESERVA DIRECTA (SUJETA A CONFIRMACIÓN) — HOTELES DE VENEZUELA*');
  lines.push(`*Código de Solicitud:* ${solicitud.codigoSolicitud}`);
  lines.push('*Estado Actual:* Solicitud pendiente de verificación y confirmación por el establecimiento');
  lines.push(`*Establecimiento:* ${solicitud.establecimientoNombre}`);
  if (solicitud.ubicacionLabel) {
    lines.push(`*Ubicación:* ${solicitud.ubicacionLabel}`);
  }

  lines.push('');
  if (solicitud.habitacionesSeleccionadas.length > 0) {
    lines.push(`*Habitaciones Solicitadas (${solicitud.totalHabitaciones}):*`);
    for (const item of solicitud.habitacionesSeleccionadas) {
      const h = item.habitacion;
      const detalles: string[] = [];
      if (h.codigoONumero) detalles.push(`Cód. ${h.codigoONumero}`);
      if (h.capacidad) detalles.push(`Cap. ${h.capacidad} ${h.capacidad === 1 ? 'persona' : 'personas'}`);
      if (h.precioPorNoche) detalles.push(`Tarifa ref.: $${h.precioPorNoche} ${h.moneda}/noche`);
      const sufijo = detalles.length > 0 ? ` (${detalles.join(' · ')})` : '';
      lines.push(`• ${item.cantidad}x ${h.nombre}${sufijo}`);
    }
  } else {
    lines.push('*Tipo de consulta:* Disponibilidad y tarifas vigentes para alojamiento');
  }

  lines.push('');
  lines.push('*Composición de Huéspedes:*');
  lines.push(`• Total de personas: ${solicitud.totalHuespedes}`);
  lines.push(`• Adultos: ${solicitud.adultos}`);
  lines.push(`• Niños: ${solicitud.ninos}`);

  if (solicitud.fechaEntrada || solicitud.fechaSalida || solicitud.noches) {
    lines.push('');
    lines.push('*Estancia / Fechas:*');
    if (solicitud.fechaEntrada) lines.push(`• Check-in: ${solicitud.fechaEntrada}`);
    if (solicitud.fechaSalida) lines.push(`• Check-out: ${solicitud.fechaSalida}`);
    if (solicitud.noches) {
      lines.push(`• Noches: ${solicitud.noches} ${solicitud.noches === 1 ? 'noche' : 'noches'}`);
    }
  }

  if (solicitud.nombreHuesped || solicitud.telefonoHuesped || solicitud.correoHuesped) {
    lines.push('');
    lines.push('*Datos del Huésped:*');
    if (solicitud.nombreHuesped) lines.push(`• Nombre: ${solicitud.nombreHuesped}`);
    if (solicitud.telefonoHuesped) lines.push(`• Teléfono / WhatsApp: ${solicitud.telefonoHuesped}`);
    if (solicitud.correoHuesped) lines.push(`• Correo: ${solicitud.correoHuesped}`);
  }

  if (solicitud.notas) {
    lines.push('');
    lines.push('*Notas / Requerimientos:*');
    lines.push(solicitud.notas);
  }

  lines.push('');
  lines.push(
    '*Nota Importante:* Esta orden es una solicitud de reserva sujeta a disponibilidad y confirmación directa del establecimiento (no constituye una reserva confirmada hasta ser aprobada por recepción).'
  );
  lines.push(
    'Enviada desde A mano · Hoteles de Venezuela — 0% comisiones · Trato directo con el anfitrión.'
  );

  return lines.join('\n');
}

export function construirUrlWhatsAppReserva(solicitud: SolicitudReservaWhatsApp): string | null {
  const tel = normalizarTelefonoWhatsApp(solicitud.whatsappNormalizado || solicitud.whatsappOriginal);
  if (!tel) return null;
  const mensaje = construirMensajeWhatsAppReserva(solicitud);
  return `https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`;
}
