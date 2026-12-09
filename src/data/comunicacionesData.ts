/**
 * Guía de códigos de área fijos de Venezuela (CONATEL),
 * líneas de atención de operadoras/aerolíneas y directorio de couriers/encomiendas.
 */

export interface CodigoAreaVE {
  codigo: string;
  estado: string;
  ciudades: string;
  region: 'Capital' | 'Central' | 'Occidente' | 'Andes' | 'Oriente' | 'Llanos' | 'Guayana' | 'Insular';
}

export interface LineaAtencionVE {
  nombre: string;
  categoria: 'Telecomunicaciones' | 'Aerolínea' | 'Servicio Público';
  telefono: string;
  canalAlterno: string;
  web: string;
}

export interface CourierVE {
  id: string;
  nombre: string;
  cobertura: string;
  modalidad: string;
  telefono: string;
  webRastreo: string;
  consejos: string[];
}

export const CODIGOS_AREA_VE: CodigoAreaVE[] = [
  { codigo: '0212', estado: 'Distrito Capital / Miranda / La Guaira', ciudades: 'Caracas, Petare, Baruta, Chacao, El Hatillo, Los Teques, San Antonio, La Guaira, Maiquetía', region: 'Capital' },
  { codigo: '0234', estado: 'Miranda', ciudades: 'Caucagua, Higuerote, Río Chico, Guatire (zonas Barlovento)', region: 'Capital' },
  { codigo: '0235', estado: 'Guárico', ciudades: 'Valle de la Pascua, Tucupido, El Socorro', region: 'Llanos' },
  { codigo: '0238', estado: 'Guárico', ciudades: 'Zaraza, Altagracia de Orituco', region: 'Llanos' },
  { codigo: '0239', estado: 'Miranda', ciudades: 'Charallave, Cúa, Ocumare del Tuy, Santa Teresa del Tuy', region: 'Capital' },
  { codigo: '0241', estado: 'Carabobo', ciudades: 'Valencia, Naguanagua, San Diego, Tocuyito', region: 'Central' },
  { codigo: '0242', estado: 'Carabobo', ciudades: 'Puerto Cabello, Morón', region: 'Central' },
  { codigo: '0243', estado: 'Aragua', ciudades: 'Maracay, Turmero, El Limón, Palo Negro', region: 'Central' },
  { codigo: '0244', estado: 'Aragua', ciudades: 'La Victoria, Cagua, Villa de Cura, San Mateo', region: 'Central' },
  { codigo: '0245', estado: 'Carabobo', ciudades: 'Guacara, San Joaquín, Mariara, Güigüe', region: 'Central' },
  { codigo: '0246', estado: 'Guárico', ciudades: 'San Juan de los Morros, Calabozo, Ortiz', region: 'Llanos' },
  { codigo: '0247', estado: 'Apure', ciudades: 'San Fernando de Apure, Biruaca, Achaguas', region: 'Llanos' },
  { codigo: '0248', estado: 'Amazonas', ciudades: 'Puerto Ayacucho, San Fernando de Atabapo', region: 'Guayana' },
  { codigo: '0249', estado: 'Carabobo', ciudades: 'Bejuma, Montalbán, Miranda', region: 'Central' },
  { codigo: '0251', estado: 'Lara', ciudades: 'Barquisimeto, Cabudare', region: 'Occidente' },
  { codigo: '0252', estado: 'Lara', ciudades: 'Carora', region: 'Occidente' },
  { codigo: '0253', estado: 'Lara', ciudades: 'Quíbor, El Tocuyo, Duaca, Sanare', region: 'Occidente' },
  { codigo: '0254', estado: 'Yaracuy', ciudades: 'San Felipe, Yaritagua, Chivacoa, Nirgua', region: 'Occidente' },
  { codigo: '0255', estado: 'Portuguesa', ciudades: 'Acarigua, Araure', region: 'Llanos' },
  { codigo: '0256', estado: 'Portuguesa', ciudades: 'Turén, Villa Bruzual, Píritu', region: 'Llanos' },
  { codigo: '0257', estado: 'Portuguesa', ciudades: 'Guanare, Biscucuy, Ospino', region: 'Llanos' },
  { codigo: '0258', estado: 'Cojedes', ciudades: 'San Carlos, Tinaquillo, Tinaco', region: 'Llanos' },
  { codigo: '0261', estado: 'Zulia', ciudades: 'Maracaibo, San Francisco', region: 'Occidente' },
  { codigo: '0262', estado: 'Zulia', ciudades: 'La Concepción, Los Puertos de Altagracia, Santa Rita', region: 'Occidente' },
  { codigo: '0263', estado: 'Zulia', ciudades: 'Machiques, Villa del Rosario', region: 'Occidente' },
  { codigo: '0264', estado: 'Zulia', ciudades: 'Cabimas', region: 'Occidente' },
  { codigo: '0265', estado: 'Zulia', ciudades: 'Ciudad Ojeda, Lagunillas, Tía Juana', region: 'Occidente' },
  { codigo: '0266', estado: 'Zulia', ciudades: 'Mene Grande, Bachaquero', region: 'Occidente' },
  { codigo: '0267', estado: 'Zulia', ciudades: 'Santa Bárbara del Zulia, Caja Seca', region: 'Occidente' },
  { codigo: '0268', estado: 'Falcón', ciudades: 'Coro, La Vela de Coro, Churuguara', region: 'Occidente' },
  { codigo: '0269', estado: 'Falcón', ciudades: 'Punto Fijo, Judibana, Pueblo Nuevo', region: 'Occidente' },
  { codigo: '0271', estado: 'Trujillo', ciudades: 'Valera, Sabana de Mendoza, Betijoque', region: 'Andes' },
  { codigo: '0272', estado: 'Trujillo', ciudades: 'Trujillo, Boconó, Pampán', region: 'Andes' },
  { codigo: '0273', estado: 'Barinas', ciudades: 'Barinas, Socopó, Barinitas', region: 'Llanos' },
  { codigo: '0274', estado: 'Mérida', ciudades: 'Mérida, Ejido, Tabay, Mucuchíes', region: 'Andes' },
  { codigo: '0275', estado: 'Mérida', ciudades: 'El Vigía, Tovar, Bailadores, Santa Cruz de Mora', region: 'Andes' },
  { codigo: '0276', estado: 'Táchira', ciudades: 'San Cristóbal, Táriba, Rubio, La Grita', region: 'Andes' },
  { codigo: '0277', estado: 'Táchira', ciudades: 'San Antonio del Táchira, Ureña, Colón', region: 'Andes' },
  { codigo: '0278', estado: 'Apure', ciudades: 'Guasdualito, Elorza', region: 'Llanos' },
  { codigo: '0281', estado: 'Anzoátegui', ciudades: 'Barcelona, Puerto La Cruz, Lechería, Guanta', region: 'Oriente' },
  { codigo: '0282', estado: 'Anzoátegui', ciudades: 'Anaco, Cantaura, Aragua de Barcelona', region: 'Oriente' },
  { codigo: '0283', estado: 'Anzoátegui', ciudades: 'El Tigre, San José de Guanipa', region: 'Oriente' },
  { codigo: '0285', estado: 'Bolívar', ciudades: 'Ciudad Bolívar, Caicara del Orinoco', region: 'Guayana' },
  { codigo: '0286', estado: 'Bolívar', ciudades: 'Puerto Ordaz, San Félix (Ciudad Guayana)', region: 'Guayana' },
  { codigo: '0287', estado: 'Delta Amacuro', ciudades: 'Tucupita', region: 'Guayana' },
  { codigo: '0288', estado: 'Bolívar', ciudades: 'Upata, Guasipati, Tumeremo, Santa Elena de Uairén', region: 'Guayana' },
  { codigo: '0291', estado: 'Monagas', ciudades: 'Maturín, Caripe', region: 'Oriente' },
  { codigo: '0292', estado: 'Monagas', ciudades: 'Punta de Mata, Temblador', region: 'Oriente' },
  { codigo: '0293', estado: 'Sucre', ciudades: 'Cumaná, Cumanacoa', region: 'Oriente' },
  { codigo: '0294', estado: 'Sucre', ciudades: 'Carúpano, Güiria, Río Caribe', region: 'Oriente' },
  { codigo: '0295', estado: 'Nueva Esparta', ciudades: 'Porlamar, Pampatar, La Asunción, Juan Griego (Isla de Margarita)', region: 'Insular' },
];

export const LINEAS_ATENCION_VE: LineaAtencionVE[] = [
  { nombre: 'CANTV (Averías y soporte)', categoria: 'Telecomunicaciones', telefono: '0800-2268800', canalAlterno: 'WhatsApp Cati / 151 desde fijo', web: 'https://www.cantv.com.ve' },
  { nombre: 'Movistar Venezuela', categoria: 'Telecomunicaciones', telefono: '0212-2001111', canalAlterno: '811 desde Movistar · Mi Movistar', web: 'https://www.movistar.com.ve' },
  { nombre: 'Digitel', categoria: 'Telecomunicaciones', telefono: '0412-9121121', canalAlterno: '121 desde Digitel · App Digitel', web: 'https://www.digitel.com.ve' },
  { nombre: 'Movilnet', categoria: 'Telecomunicaciones', telefono: '0800-6684563', canalAlterno: '*611 desde Movilnet', web: 'https://www.movilnet.com.ve' },
  { nombre: 'Inter (Fibra / Cable)', categoria: 'Telecomunicaciones', telefono: '0500-4683700', canalAlterno: 'WhatsApp oficial y Mi Inter', web: 'https://inter.com.ve' },
  { nombre: 'SimpleTV', categoria: 'Telecomunicaciones', telefono: '0501-7467538', canalAlterno: 'Mi Simple y SMS 887', web: 'https://www.simple.com.ve' },
  { nombre: 'Conviasa', categoria: 'Aerolínea', telefono: '0500-2668427', canalAlterno: 'Portal web y oficinas comerciales', web: 'https://www.conviasa.aero' },
  { nombre: 'Laser Airlines', categoria: 'Aerolínea', telefono: '0501-5273700', canalAlterno: 'WhatsApp atención comercial', web: 'https://www.laserairlines.com' },
  { nombre: 'Avior Airlines', categoria: 'Aerolínea', telefono: '0501-2846700', canalAlterno: 'Centro de reservaciones', web: 'https://www.avior.com.ve' },
  { nombre: 'Estelar Latinoamérica', categoria: 'Aerolínea', telefono: '0501-3783527', canalAlterno: 'Atención en aeropuertos', web: 'https://flyestelar.com' },
  { nombre: 'Rutaca Airlines', categoria: 'Aerolínea', telefono: '0500-7882221', canalAlterno: 'WhatsApp y agencias', web: 'https://www.flyrutaca.com' },
  { nombre: 'Turpial Airlines', categoria: 'Aerolínea', telefono: '0800-8877425', canalAlterno: 'Hub Valencia (VLN)', web: 'https://www.turpialairlines.com' },
];

export const COURIERS_VENEZUELA: CourierVE[] = [
  {
    id: 'mrw',
    nombre: 'MRW Venezuela',
    cobertura: 'Red más extensa a nivel nacional (todas las capitales y ciudades intermedias)',
    modalidad: 'Cobro a destino (COD), prepagado, oficina a oficina y puerta a puerta',
    telefono: '0800-3040000',
    webRastreo: 'https://mrwve.com',
    consejos: [
      'Lleva tu cédula laminada y el número de guía exacto para retirar en agencia.',
      'Para paquetes frágiles o de alto valor, solicita embalaje reforzado y declara valor asegurado.',
      'Revisa el horario de corte diario (usualmente antes de las 3:00 p. m.) para salida el mismo día.',
    ],
  },
  {
    id: 'zoom',
    nombre: 'Grupo ZOOM',
    cobertura: 'Nacional + casillero internacional (EE. UU., Panamá, España)',
    modalidad: 'Envíos nacionales, documentos, encomiendas COD y casillero aéreo/marítimo',
    telefono: '0501-9666000',
    webRastreo: 'https://zoom.red',
    consejos: [
      'Puedes pre-registrar tu envío en línea para agilizar el despacho en taquilla.',
      'Muy utilizado para documentos legales, pasaportes y comercio electrónico.',
      'Ofrece cálculo de tarifas referenciales por peso y peso volumétrico en su web.',
    ],
  },
  {
    id: 'tealca',
    nombre: 'TEALCA',
    cobertura: 'Nacional en principales ciudades + envíos internacionales desde EE. UU.',
    modalidad: 'Paquetería comercial, carga liviana, COD y entregas a domicilio',
    telefono: '0800-8325220',
    webRastreo: 'https://www.tealca.com',
    consejos: [
      'Ideal para repuestos, cajas medianas y pedidos de tiendas online.',
      'Verifica si la agencia destino acepta Pago Móvil o punto de venta al momento del retiro.',
    ],
  },
  {
    id: 'domesa',
    nombre: 'DOMESA',
    cobertura: 'Red nacional de agencias receptoras y puntos aliados',
    modalidad: 'Sobres, documentos, bolsas de seguridad y paquetería nacional',
    telefono: '0500-3663720',
    webRastreo: 'https://www.domesa.com.ve',
    consejos: [
      'Solicita siempre el ticket con el código de rastreo y guarda foto del comprobante.',
      'Los sobres de seguridad suelen tener un costo adicional de bolsa además del flete.',
    ],
  },
  {
    id: 'liberty',
    nombre: 'Liberty Express',
    cobertura: 'Envíos internacionales (EE. UU. / China / Europa → Venezuela) y entregas locales',
    modalidad: 'Casillero internacional aéreo/marítimo y retiro en tienda',
    telefono: '0212-9051700',
    webRastreo: 'https://libertyexpress.com/ve',
    consejos: [
      'Pre-alerta siempre tu número de tracking antes de que el paquete llegue al almacén en Miami.',
      'Consolida compras pequeñas cuando convenga para optimizar el mínimo facturable.',
    ],
  },
];
