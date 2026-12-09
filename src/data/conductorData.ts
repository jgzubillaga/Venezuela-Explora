/**
 * Datos para el Asistente del Conductor y Costo de Viaje en Venezuela:
 * ciudades principales con coordenadas, tipos de vehículo, checklist de documentos
 * y tabla referencial de infracciones de la Ley de Transporte Terrestre (INTT).
 */

export interface CiudadCarreteraVE {
  id: string;
  nombre: string;
  estado: string;
  lat: number;
  lng: number;
  peajesSalida: number;
}

export interface TipoVehiculoVE {
  id: string;
  nombre: string;
  rendimientoKmPorLitro: number;
  tanqueLitros: number;
  factorPeaje: number; // 1 = liviano, 1.5 = camioneta/3 ejes, 0.5 = moto
}

export interface DocumentoConductorItem {
  id: string;
  nombre: string;
  organismo: string;
  obligatorio: boolean;
  consejo: string;
}

export interface InfraccionINTT {
  id: string;
  articulo: string;
  categoria: 'Muy Grave' | 'Grave' | 'Leve';
  descripcion: string;
  sancionReferencial: string;
  recomendacion: string;
}

export const CIUDADES_CARRETERA_VE: CiudadCarreteraVE[] = [
  { id: 'caracas', nombre: 'Caracas', estado: 'Distrito Capital', lat: 10.4806, lng: -66.9036, peajesSalida: 1 },
  { id: 'la-guaira', nombre: 'La Guaira', estado: 'La Guaira', lat: 10.6015, lng: -66.9332, peajesSalida: 0 },
  { id: 'maracay', nombre: 'Maracay', estado: 'Aragua', lat: 10.2469, lng: -67.5958, peajesSalida: 1 },
  { id: 'valencia', nombre: 'Valencia', estado: 'Carabobo', lat: 10.162, lng: -68.0077, peajesSalida: 1 },
  { id: 'puerto-cabello', nombre: 'Puerto Cabello', estado: 'Carabobo', lat: 10.4731, lng: -68.0125, peajesSalida: 1 },
  { id: 'barquisimeto', nombre: 'Barquisimeto', estado: 'Lara', lat: 10.0647, lng: -69.357, peajesSalida: 1 },
  { id: 'maracaibo', nombre: 'Maracaibo', estado: 'Zulia', lat: 10.6427, lng: -71.6125, peajesSalida: 2 },
  { id: 'coro', nombre: 'Coro', estado: 'Falcón', lat: 11.4045, lng: -69.6734, peajesSalida: 1 },
  { id: 'punto-fijo', nombre: 'Punto Fijo', estado: 'Falcón', lat: 11.6956, lng: -70.1996, peajesSalida: 1 },
  { id: 'merida', nombre: 'Mérida', estado: 'Mérida', lat: 8.5897, lng: -71.1561, peajesSalida: 1 },
  { id: 'san-cristobal', nombre: 'San Cristóbal', estado: 'Táchira', lat: 7.7669, lng: -72.225, peajesSalida: 1 },
  { id: 'valera', nombre: 'Valera', estado: 'Trujillo', lat: 9.3178, lng: -70.6036, peajesSalida: 1 },
  { id: 'barinas', nombre: 'Barinas', estado: 'Barinas', lat: 8.6226, lng: -70.2075, peajesSalida: 1 },
  { id: 'acarigua', nombre: 'Acarigua - Araure', estado: 'Portuguesa', lat: 9.5545, lng: -69.1956, peajesSalida: 1 },
  { id: 'san-felipe', nombre: 'San Felipe', estado: 'Yaracuy', lat: 10.3399, lng: -68.7425, peajesSalida: 1 },
  { id: 'puerto-la-cruz', nombre: 'Barcelona / Puerto La Cruz', estado: 'Anzoátegui', lat: 10.2138, lng: -64.6328, peajesSalida: 1 },
  { id: 'el-tigre', nombre: 'El Tigre', estado: 'Anzoátegui', lat: 8.8875, lng: -64.2528, peajesSalida: 1 },
  { id: 'cumana', nombre: 'Cumaná', estado: 'Sucre', lat: 10.4539, lng: -64.1825, peajesSalida: 1 },
  { id: 'maturin', nombre: 'Maturín', estado: 'Monagas', lat: 9.7469, lng: -63.1767, peajesSalida: 1 },
  { id: 'ciudad-bolivar', nombre: 'Ciudad Bolívar', estado: 'Bolívar', lat: 8.1292, lng: -63.5409, peajesSalida: 1 },
  { id: 'puerto-ordaz', nombre: 'Puerto Ordaz / Ciudad Guayana', estado: 'Bolívar', lat: 8.2968, lng: -62.7118, peajesSalida: 1 },
  { id: 'san-juan-morros', nombre: 'San Juan de los Morros', estado: 'Guárico', lat: 9.9115, lng: -67.3538, peajesSalida: 1 },
  { id: 'san-fernando', nombre: 'San Fernando de Apure', estado: 'Apure', lat: 7.8878, lng: -67.4724, peajesSalida: 1 },
  { id: 'higuerote', nombre: 'Higuerote', estado: 'Miranda', lat: 10.4836, lng: -66.1011, peajesSalida: 1 },
];

export const TIPOS_VEHICULO_VE: TipoVehiculoVE[] = [
  { id: 'sedan', nombre: 'Sedán / Compacto (1.3L – 1.8L)', rendimientoKmPorLitro: 12.5, tanqueLitros: 45, factorPeaje: 1 },
  { id: 'suv', nombre: 'Camioneta / SUV (2.0L – 4.0L)', rendimientoKmPorLitro: 8.2, tanqueLitros: 68, factorPeaje: 1 },
  { id: 'pickup', nombre: 'Pick-up / 4x4 de carga liviana', rendimientoKmPorLitro: 7.0, tanqueLitros: 75, factorPeaje: 1.5 },
  { id: 'moto', nombre: 'Motocicleta (150cc – 250cc)', rendimientoKmPorLitro: 32.0, tanqueLitros: 12, factorPeaje: 0 },
  { id: 'transporte', nombre: 'Buseta / Transporte de pasajeros', rendimientoKmPorLitro: 5.5, tanqueLitros: 95, factorPeaje: 2 },
];

export const CHECKLIST_DOCUMENTOS_CONDUCTOR: DocumentoConductorItem[] = [
  {
    id: 'cedula',
    nombre: 'Cédula de Identidad laminada',
    organismo: 'SAIME',
    obligatorio: true,
    consejo: 'Llévala siempre en físico junto con los papeles del vehículo.',
  },
  {
    id: 'licencia',
    nombre: 'Licencia de Conducir vigente (grado correspondiente)',
    organismo: 'INTT',
    obligatorio: true,
    consejo: 'Verifica que el grado coincida con el vehículo (2° moto, 3° particular, 4°/5° carga/pasajeros).',
  },
  {
    id: 'certificado-medico',
    nombre: 'Certificado Médico Vial vigente',
    organismo: 'Colegio de Médicos / INTT',
    obligatorio: true,
    consejo: 'Debe estar vigente y corresponder con tu grado de licencia.',
  },
  {
    id: 'rcv',
    nombre: 'Póliza de Responsabilidad Civil de Vehículos (RCV)',
    organismo: 'Aseguradora autorizada (SUDEASEG)',
    obligatorio: true,
    consejo: 'Conserva copia impresa y digital del cuadro póliza vigente.',
  },
  {
    id: 'titulo-carnet',
    nombre: 'Certificado de Registro de Vehículo (Título / Carnet)',
    organismo: 'INTT',
    obligatorio: true,
    consejo: 'Debe coincidir con el número de placa y seriales NIV/carrocería.',
  },
  {
    id: 'trimestres',
    nombre: 'Impuesto sobre Vehículos (Trimestres municipales)',
    organismo: 'Alcaldía correspondiente',
    obligatorio: true,
    consejo: 'Requerido en operativos municipales y trámites de venta o traspaso.',
  },
  {
    id: 'triangulo-extintor',
    nombre: 'Triángulo reflectivo y extintor de incendios',
    organismo: 'Seguridad Vial INTT',
    obligatorio: true,
    consejo: 'Revisa que el manómetro del extintor esté en zona verde.',
  },
  {
    id: 'caucho-gato',
    nombre: 'Caucho de repuesto, llave de cruz y gato hidráulico',
    organismo: 'Prevención en carretera',
    obligatorio: false,
    consejo: 'Comprueba la presión del caucho de repuesto antes de salir a autopista.',
  },
];

export const INFRACCIONES_INTT: InfraccionINTT[] = [
  {
    id: 'sin-cinturon',
    articulo: 'Art. 170 · Ley de Transporte Terrestre',
    categoria: 'Grave',
    descripcion: 'Conducir sin utilizar el cinturón de seguridad (conductor o acompañante delantero).',
    sancionReferencial: 'Multa administrativa + posible retención preventiva hasta corregir',
    recomendacion: 'Usa el cinturón desde antes de encender el vehículo, incluso en trayectos urbanos cortos.',
  },
  {
    id: 'exceso-velocidad',
    articulo: 'Art. 169 · Ley de Transporte Terrestre',
    categoria: 'Muy Grave',
    descripcion: 'Exceder los límites de velocidad establecidos en autopistas, carreteras o zonas escolares.',
    sancionReferencial: 'Multa de categoría muy grave (máxima escala administrativa)',
    recomendacion: 'Respeta 80–90 km/h en troncales y autopistas, y reduce a 30–40 km/h en zonas urbanas.',
  },
  {
    id: 'semaforo-rojo',
    articulo: 'Art. 169 · Ley de Transporte Terrestre',
    categoria: 'Muy Grave',
    descripcion: 'Desatender la luz roja del semáforo o señal de PARE de un funcionario de tránsito.',
    sancionReferencial: 'Multa de categoría muy grave',
    recomendacion: 'Frena progresivamente al ver la luz amarilla y evita bloquear intersecciones.',
  },
  {
    id: 'celular',
    articulo: 'Art. 170 · Ley de Transporte Terrestre',
    categoria: 'Grave',
    descripcion: 'Utilizar teléfono celular o dispositivos de distracción mientras el vehículo está en marcha.',
    sancionReferencial: 'Multa administrativa de categoría grave',
    recomendacion: 'Usa soporte manos libres para navegación GPS y detente en lugar seguro para responder.',
  },
  {
    id: 'documentos-vencidos',
    articulo: 'Art. 170–171 · Ley de Transporte Terrestre',
    categoria: 'Grave',
    descripcion: 'Circular con licencia de conducir, certificado médico vial o póliza RCV vencidos o sin portarlos.',
    sancionReferencial: 'Multa administrativa y citación de regularización',
    recomendacion: 'Registra las fechas de vencimiento en el checklist superior para renovar con anticipación.',
  },
  {
    id: 'alcohol',
    articulo: 'Art. 169 · Ley de Transporte Terrestre',
    categoria: 'Muy Grave',
    descripcion: 'Conducir bajo influencia de bebidas alcohólicas o sustancias estupefacientes.',
    sancionReferencial: 'Multa máxima, retención del vehículo y suspensión de licencia',
    recomendacion: 'Designa siempre un conductor sobrio o utiliza transporte autorizado.',
  },
  {
    id: 'casco-moto',
    articulo: 'Art. 169–170 · Normativa de Motociclistas',
    categoria: 'Muy Grave',
    descripcion: 'Circular en motocicleta sin casco protector reglamentario (piloto o parrillero).',
    sancionReferencial: 'Multa grave y retención preventiva de la unidad',
    recomendacion: 'Ambos ocupantes deben portar casco abrochado y chaleco reflectivo en horarios nocturnos.',
  },
  {
    id: 'luces-placa',
    articulo: 'Art. 171 · Ley de Transporte Terrestre',
    categoria: 'Leve',
    descripcion: 'Circular con luces defectuosas, sin luz de freno o con placas ilegibles/ocultas.',
    sancionReferencial: 'Multa leve + requerimiento de subsanación',
    recomendacion: 'Revisa faros, cruces y luces de freno antes de viajar de noche o con lluvia.',
  },
];

/**
 * Calcula distancia aproximada en km por carretera entre dos ciudades de Venezuela
 * usando Haversine × factor de sinuosidad vial promedio (1.24).
 */
export function calcularDistanciaCarreteraKm(
  origen: CiudadCarreteraVE,
  destino: CiudadCarreteraVE
): number {
  if (origen.id === destino.id) return 0;
  const R = 6371;
  const dLat = ((destino.lat - origen.lat) * Math.PI) / 180;
  const dLng = ((destino.lng - origen.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((origen.lat * Math.PI) / 180) *
      Math.cos((destino.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const lineaRecta = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(lineaRecta * 1.24);
}
