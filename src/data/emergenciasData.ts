/**
 * Directorio Nacional de Líneas de Emergencia y Auxilio Vial de Venezuela.
 * Incluye números de alcance nacional y referencias de atención por entidad federal.
 */

export interface LineaEmergencia {
  id: string;
  nombre: string;
  organismo: string;
  telefono: string;
  telefonoHref: string;
  categoria: 'integral' | 'medica' | 'rescate' | 'seguridad' | 'servicios' | 'vial';
  cobertura: string;
  descripcion: string;
  disponibilidad: string;
}

export interface ReferenciaEmergenciaEstado {
  estadoId: string;
  centroPrincipal: string;
  comandoBomberos: string;
  proteccionCivil: string;
  troncalVialClave: string;
  notaLocal: string;
}

export const LINEAS_EMERGENCIA_NACIONALES: LineaEmergencia[] = [
  {
    id: 'ven-911',
    nombre: 'VEN-911 · Emergencias Integrales',
    organismo: 'Centros de Comando, Control y Telecomunicaciones VEN 9-1-1',
    telefono: '911',
    telefonoHref: 'tel:911',
    categoria: 'integral',
    cobertura: 'Todo el territorio nacional',
    descripcion: 'Línea única nacional para emergencias médicas, policiales, incendios y accidentes de tránsito.',
    disponibilidad: '24 horas · 365 días',
  },
  {
    id: 'emergencia-171',
    nombre: 'Línea 171 · Atención de Emergencias',
    organismo: 'Sistema Regional de Emergencias',
    telefono: '171',
    telefonoHref: 'tel:171',
    categoria: 'integral',
    cobertura: 'Estados con central 171 activa',
    descripcion: 'Despacho coordinado de ambulancias, bomberos y cuadrantes de paz en entidades regionales.',
    disponibilidad: '24 horas · 365 días',
  },
  {
    id: 'proteccion-civil',
    nombre: 'Protección Civil y Administración de Desastres',
    organismo: 'DNPCAD — Rescate y Desastres Naturales',
    telefono: '0800-724-8451',
    telefonoHref: 'tel:08007248451',
    categoria: 'rescate',
    cobertura: 'Nacional (0800-PCIVIL-1)',
    descripcion: 'Inundaciones, deslizamientos, sismos, búsqueda y rescate en montaña, costas y vías.',
    disponibilidad: '24 horas',
  },
  {
    id: 'cruz-roja',
    nombre: 'Cruz Roja Venezolana · Central Caracas',
    organismo: 'Sociedad Venezolana de la Cruz Roja',
    telefono: '0212-571-4713',
    telefonoHref: 'tel:+582125714713',
    categoria: 'medica',
    cobertura: 'Hospital Carlos J. Bello y red nacional de seccionales',
    descripcion: 'Atención de emergencias médicas, primeros auxilios y orientación hospitalaria.',
    disponibilidad: '24 horas',
  },
  {
    id: 'cicpc',
    nombre: 'CICPC · Denuncias y Emergencias',
    organismo: 'Cuerpo de Investigaciones Científicas, Penales y Criminalísticas',
    telefono: '0800-242-7224',
    telefonoHref: 'tel:08002427224',
    categoria: 'seguridad',
    cobertura: 'Nacional (0800-CICPC-24)',
    descripcion: 'Reporte de robos, extravíos, delitos informáticos, secuestro o emergencias penales.',
    disponibilidad: '24 horas',
  },
  {
    id: 'guardia-vial',
    nombre: 'Policía Nacional Bolivariana · Tránsito Terrestre',
    organismo: 'Dirección de Tránsito Terrestre / Auxilio Vial',
    telefono: '0800-762-0000',
    telefonoHref: 'tel:08007620000',
    categoria: 'vial',
    cobertura: 'Autopistas y carreteras troncales',
    descripcion: 'Accidentes viales, obstrucciones en autopistas y asistencia en carreteras nacionales.',
    disponibilidad: '24 horas',
  },
  {
    id: 'violencia-genero',
    nombre: 'Línea 0800-MUJERES · Atención y Protección',
    organismo: 'Instituto Nacional de la Mujer (INAMUJER)',
    telefono: '0800-685-3737',
    telefonoHref: 'tel:08006853737',
    categoria: 'seguridad',
    cobertura: 'Nacional (gratuita y confidencial)',
    descripcion: 'Orientación legal, apoyo psicológico y activación de protección ante violencia de género.',
    disponibilidad: '24 horas',
  },
  {
    id: 'corpoelec',
    nombre: 'CORPOELEC · Reporte de Averías Eléctricas',
    organismo: 'Corporación Eléctrica Nacional',
    telefono: '0212-502-0000',
    telefonoHref: 'tel:+582125020000',
    categoria: 'servicios',
    cobertura: 'Nacional',
    descripcion: 'Reporte de caída de guayas, explosión de transformadores y fallas eléctricas de riesgo.',
    disponibilidad: '24 horas',
  },
];

export const REFERENCIAS_EMERGENCIA_POR_ESTADO: Record<string, ReferenciaEmergenciaEstado> = {
  'distrito-capital': {
    estadoId: 'distrito-capital',
    centroPrincipal: 'Hospital Universitario de Caracas (HUC) / Hospital Vargas / Pérez Carreño',
    comandoBomberos: 'Cuerpo de Bomberos de Caracas (Estación Central Plaza Venezuela)',
    proteccionCivil: 'Protección Civil Distrito Capital · VEN-911 La California',
    troncalVialClave: 'Autopista Francisco Fajardo, Valle-Coche y Caracas-La Guaira',
    notaLocal: 'Ante emergencias viales en el Área Metropolitana, reportar el distribuidor o kilómetro exacto.',
  },
  'miranda': {
    estadoId: 'miranda',
    centroPrincipal: 'Hospital Domingo Luciani (El Llanito) / Victorino Santaella (Los Teques)',
    comandoBomberos: 'Bomberos del Estado Miranda (Los Teques, Petare, Guarenas, Tuy, Barlovento)',
    proteccionCivil: 'Protección Civil Miranda y municipales (Chacao, Baruta, El Hatillo, Sucre)',
    troncalVialClave: 'Autopista Gran Mariscal de Ayacucho (AGMA), Panamericana y Regional del Centro',
    notaLocal: 'Los municipios del este de Caracas (Chacao, Baruta, Sucre, El Hatillo) cuentan con redes municipales de salud y policía local.',
  },
  'zulia': {
    estadoId: 'zulia',
    centroPrincipal: 'Hospital Universitario de Maracaibo (SAHUM) / Hospital General del Sur',
    comandoBomberos: 'Cuerpo de Bomberos de Maracaibo y Cabimas',
    proteccionCivil: 'Protección Civil Zulia · VEN-911 Zulia',
    troncalVialClave: 'Puente General Rafael Urdaneta, Troncal 6 (Machiques-Colón) y Lara-Zulia',
    notaLocal: 'En el Puente sobre el Lago rige asistencia vial permanente de la GNB y cuadrillas de peaje.',
  },
  'carabobo': {
    estadoId: 'carabobo',
    centroPrincipal: 'Ciudad Hospitalaria Dr. Enrique Tejera (CHET) / Hospital Adolfo Prince Lara',
    comandoBomberos: 'Bomberos de Valencia y Puerto Cabello',
    proteccionCivil: 'Sistema Integrado de Protección Civil y Bomberos Carabobo (0800-724-8451)',
    troncalVialClave: 'Autopista Regional del Centro (ARC), Valencia-Puerto Cabello y Variante Yagua',
    notaLocal: 'Alta circulación de transporte pesado en la ARC y bajada de Taborda; mantener precaución con neblina.',
  },
  'lara': {
    estadoId: 'lara',
    centroPrincipal: 'Hospital Central Universitario Dr. Antonio María Pineda (Barquisimeto) / Pastor Oropeza (Carora)',
    comandoBomberos: 'Cuerpo de Bomberos de Iribarren y Torres',
    proteccionCivil: 'Protección Civil Lara · VEN-911 Lara',
    troncalVialClave: 'Autopista Cimarrón Andresote, Lara-Zulia (T-17) y Circunvalación Norte',
    notaLocal: 'Cobertura hospitalaria concentrada en Barquisimeto, Cabudare, Carora y El Tocuyo.',
  },
  'aragua': {
    estadoId: 'aragua',
    centroPrincipal: 'Hospital Central de Maracay (HCM) / Hospital José María Benítez (La Victoria)',
    comandoBomberos: 'Bomberos del Estado Aragua',
    proteccionCivil: 'Protección Civil Aragua · VEN-911 Maracay',
    troncalVialClave: 'Autopista Regional del Centro (km 70 al 115) y carreteras a Choroní y Ocumare',
    notaLocal: 'En carreteras de montaña hacia Choroní y Ocumare de la Costa verificar clima antes de transitar por riesgo de derrumbes.',
  },
  'anzoategui': {
    estadoId: 'anzoategui',
    centroPrincipal: 'Hospital Universitario Dr. Luis Razetti (Barcelona) / Felipe Guevara Rojas (El Tigre)',
    comandoBomberos: 'Bomberos del Estado Anzoátegui (Barcelona, Puerto La Cruz, El Tigre, Anaco)',
    proteccionCivil: 'Protección Civil Anzoátegui · VEN-911 Oriente',
    troncalVialClave: 'Troncal 9 (Caracas-Oriente) y Troncal 16 (Barcelona-Anaco-El Tigre)',
    notaLocal: 'Para emergencias marítimas en Mochima o bahía de Pozuelos contactar Guardacostas y VEN-911.',
  },
  'bolivar': {
    estadoId: 'bolivar',
    centroPrincipal: 'Hospital Ruiz y Páez (Ciudad Bolívar) / Uyapar y Raúl Leoni (Ciudad Guayana)',
    comandoBomberos: 'Bomberos de Angostura del Orinoco y Caroní',
    proteccionCivil: 'Protección Civil Bolívar · VEN-911 Guayana',
    troncalVialClave: 'Troncal 10 (Upata-Guasipati-Santa Elena) y Autopista Ciudad Bolívar-Puerto Ordaz',
    notaLocal: 'En tramos extensos de la Troncal 10 hacia la Gran Sabana llevar agua, combustible y señalización vial.',
  },
  'tachira': {
    estadoId: 'tachira',
    centroPrincipal: 'Hospital Central de San Cristóbal Dr. José María Vargas',
    comandoBomberos: 'Cuerpo de Bomberos de San Cristóbal y frontera (San Antonio / Ureña)',
    proteccionCivil: 'Protección Civil Táchira (referencia nacional en rescate de montaña)',
    troncalVialClave: 'Troncal 5 (Los Llanos-San Cristóbal) y Troncal 1 (Panamericana)',
    notaLocal: 'Monitorear lluvias en zonas de montaña y pasos fronterizos.',
  },
  'merida': {
    estadoId: 'merida',
    centroPrincipal: 'Instituto Autónomo Hospital Universitario de Los Andes (IAHULA)',
    comandoBomberos: 'Bomberos del Estado Mérida y Grupo de Rescate de Montaña',
    proteccionCivil: 'Protección Civil Mérida (Inpradem)',
    troncalVialClave: 'Troncal 7 (Trasandina) y Local 008 (túneles Mérida-El Vigía)',
    notaLocal: 'En la vía de los túneles (Estanques-El Vigía) circular con luces encendidas y precaución por deslizamientos.',
  },
  'nueva-esparta': {
    estadoId: 'nueva-esparta',
    centroPrincipal: 'Hospital Central Dr. Luis Ortega (Porlamar)',
    comandoBomberos: 'Bomberos del Estado Nueva Esparta',
    proteccionCivil: 'Protección Civil Nueva Esparta y Estación de Guardacostas Pampatar',
    troncalVialClave: 'Avenida Juan Bautista Arismendi y Avenida 31 de Julio',
    notaLocal: 'Asistencia marítima coordinada con INEA y Guardacostas en Punta de Piedras, Pampatar y Juan Griego.',
  },
  'la-guaira': {
    estadoId: 'la-guaira',
    centroPrincipal: 'Hospital Dr. José María Vargas (La Guaira) / Periférico de Pariata',
    comandoBomberos: 'Bomberos del Estado La Guaira y Bomberos Aeronáuticos de Maiquetía',
    proteccionCivil: 'Protección Civil La Guaira · VEN-911 Litoral',
    troncalVialClave: 'Autopista Caracas-La Guaira y Avenida Soublette',
    notaLocal: 'Rescate costero y vigilancia de oleaje activo en playas del litoral central.',
  },
};

export const PROTOCOLO_LLAMADA_911: string[] = [
  'Indica primero la ubicación exacta: estado, municipio, sector, calle y un punto de referencia visible.',
  'Describe qué ocurrió (accidente vial, emergencia médica, incendio, falla eléctrica peligrosa) y cuántas personas están involucradas.',
  'Informa si hay personas conscientes, sangrado activo, riesgo de incendio o cableado eléctrico caído.',
  'No cuelgues antes que el operador confirme el despacho y mantén tu teléfono libre para devolución de llamada.',
];
