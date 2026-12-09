/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos del módulo Hoteles de Venezuela integrado en Venezuela Explora.
 */

export interface CategoriaHDV {
  id: number;
  nombre: string;
  slug: string;
  icono: string | null;
  descripcion: string | null;
}

export interface HotelDestino {
  id: number;
  slug: string;
  nombre: string;
  estado: string;
  estadoId: string | null;
  imagenUrl: string | null;
  descripcion: string;
  descripcionLarga: string;
  clima: string;
  comoLlegar: string;
  mejorEpoca: string;
  atractivos: string;
  gastronomia: string;
  latitud: number | null;
  longitud: number | null;
  destacado: boolean;
  totalEstablecimientos: number;
}

export interface HotelEstablecimiento {
  id: number;
  slug: string;
  nombre: string;
  categoriaId: number | null;
  categoriaNombre: string;
  categoriaSlug: string;
  destinoId: number | null;
  destinoNombre: string;
  destinoSlug: string | null;
  estado: string;
  ciudad: string;
  estadoId: string | null;
  direccion: string;
  descripcion: string;
  telefono: string | null;
  whatsapp: string | null;
  email: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  facebook: string | null;
  horario: string | null;
  nivelPrecio: string | null;
  latitud: number | null;
  longitud: number | null;
  servicios: string[];
  serviciosTexto: string;
  infraestructura: string[];
  destacado: boolean;
  calificacion: number;
  totalResenas: number;
  tieneSelloHDV: boolean;
  esCircuitoExcelencia: boolean;
  reservasHabilitadas: boolean;
  imagenPrincipal: string | null;
  imagenes: string[];
  totalFotos: number;
  totalHabitaciones: number;
  tarifaDesde: number | null;
}

export interface HotelHabitacion {
  id: number | string;
  nombre: string;
  codigoONumero: string | null;
  categoria: string | null;
  capacidad: number | null;
  unidadesDisponibles: number | null;
  precioPorNoche: number | null;
  moneda: string;
  descripcion: string | null;
  amenidades: string[];
  imagenPrincipal: string | null;
  fotos: string[];
}

export interface ParqueNacionalHDV {
  id: number;
  slug: string;
  nombre: string;
  ubicacion: string;
  estadoId: string | null;
  imagenUrl: string | null;
  descripcionCorta: string;
  descripcionLarga: string;
  destacados: string[];
  superficie: string | null;
  clima: string | null;
  comoLlegar: string | null;
  mejorEpoca: string | null;
  gastronomia: string | null;
  latitud: number | null;
  longitud: number | null;
  destacado: boolean;
}

export interface SitioTuristicoHDV {
  id: number;
  slug: string;
  nombre: string;
  categoria: string;
  destinoNombre: string;
  estadoId: string | null;
  imagenUrl: string | null;
  descripcionCorta: string;
  descripcionLarga: string;
  destacados: string[];
  destacado: boolean;
}

export interface CatalogoHotelesRespuesta {
  establecimientos: HotelEstablecimiento[];
  categorias: CategoriaHDV[];
  destinos: HotelDestino[];
  parquesNacionales: ParqueNacionalHDV[];
  sitiosTuristicos: SitioTuristicoHDV[];
  estadisticas: {
    totalEstablecimientos: number;
    totalDestinos: number;
    totalParques: number;
    totalSitios: number;
    totalSelloHDV: number;
    totalCircuitoExcelencia: number;
    estadosCubiertos: number;
  };
  actualizadoEn: string;
  fuente: string;
  desdeCacheLocal?: boolean;
}

export interface DetalleEstablecimientoRespuesta {
  establecimiento: HotelEstablecimiento;
  habitaciones: HotelHabitacion[];
  destino: HotelDestino | null;
  relacionados: HotelEstablecimiento[];
}

export interface BusquedaHotelesRespuesta {
  query: string;
  total: number;
  establecimientos: HotelEstablecimiento[];
  destinos: HotelDestino[];
  parques: ParqueNacionalHDV[];
}

export interface HabitacionSeleccionadaOrden {
  habitacion: HotelHabitacion;
  cantidad: number;
}

export interface SolicitudReservaWhatsApp {
  codigoSolicitud: string;
  firmaUnica: string;
  estado: 'solicitud_recibida';
  creadoEnIso: string;
  establecimientoId: number;
  establecimientoSlug: string;
  establecimientoNombre: string;
  ubicacionLabel: string;
  whatsappOriginal: string | null;
  whatsappNormalizado: string | null;
  habitacionesSeleccionadas: HabitacionSeleccionadaOrden[];
  totalHabitaciones: number;
  adultos: number;
  ninos: number;
  totalHuespedes: number;
  fechaEntrada?: string;
  fechaSalida?: string;
  noches?: number;
  nombreHuesped?: string;
  telefonoHuesped?: string;
  correoHuesped?: string;
  notas?: string;
}
