/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Capa de datos desacoplada (dataService) para ¿A cómo está?: Escáner.
 * Implementa almacenamiento persistente en el dispositivo (localStorage MVP)
 * y una interfaz normalizada IDataService para permitir conectar Firestore u otro backend
 * sin necesidad de modificar los componentes de la interfaz de usuario.
 */

export interface Producto {
  codigo: string;
  nombre: string;
  marca?: string;
  cantidad?: string;
  imagenUrl?: string;
  fuente: 'comunidad' | 'openfoodfacts' | 'upcitemdb';
  creadoEn: string;
  categoria?: string;
}

export interface PrecioReportado {
  id: string;
  codigoProducto: string;
  tienda: string;
  precio: number;
  moneda: 'USD' | 'Bs';
  ciudad: string;
  fecha: string; // ISO String
  tasaAlReportar?: number;
  reportadoPor?: string;
}

export interface IDataService {
  obtenerProducto(codigo: string): Promise<Producto | null>;
  guardarProducto(producto: Producto): Promise<Producto>;
  listarProductos(): Promise<Producto[]>;
  obtenerPrecios(codigoProducto: string): Promise<PrecioReportado[]>;
  reportarPrecio(datos: Omit<PrecioReportado, 'id' | 'fecha'>): Promise<PrecioReportado>;
  obtenerTiendasConocidas(): Promise<string[]>;
  obtenerCiudadesConocidas(): Promise<string[]>;
}

const STORAGE_KEY_PRODUCTOS = 'a_como_esta_productos_v1';
const STORAGE_KEY_PRECIOS = 'a_como_esta_precios_v1';
const STORAGE_KEY_TIENDAS = 'a_como_esta_tiendas_v1';
const STORAGE_KEY_CIUDADES = 'a_como_esta_ciudades_v1';

// Semilla inicial de productos venezolanos populares con códigos reales (759...)
const PRODUCTOS_SEMILLA: Producto[] = [
  {
    codigo: '7591011000045',
    nombre: 'Harina de Maíz Blanco Precocida 1 kg',
    marca: 'P.A.N.',
    cantidad: '1 kg',
    imagenUrl: 'https://images.openfoodfacts.org/images/products/759/101/100/0045/front_es.29.400.jpg',
    fuente: 'comunidad',
    creadoEn: new Date(Date.now() - 86400000 * 5).toISOString(),
    categoria: 'Víveres y Granos',
  },
  {
    codigo: '7591031000124',
    nombre: 'Arroz Blanco Tradicional Grano Entero 1 kg',
    marca: 'Primor',
    cantidad: '1 kg',
    imagenUrl: 'https://images.openfoodfacts.org/images/products/759/103/100/0124/front_es.12.400.jpg',
    fuente: 'comunidad',
    creadoEn: new Date(Date.now() - 86400000 * 8).toISOString(),
    categoria: 'Víveres y Granos',
  },
  {
    codigo: '7591008000218',
    nombre: 'Café Molido Tostado Clásico 500 g',
    marca: 'Fama de América',
    cantidad: '500 g',
    imagenUrl: 'https://images.openfoodfacts.org/images/products/759/100/800/0218/front_es.16.400.jpg',
    fuente: 'comunidad',
    creadoEn: new Date(Date.now() - 86400000 * 12).toISOString(),
    categoria: 'Café e Infusiones',
  },
  {
    codigo: '7591040000320',
    nombre: 'Pasta Larga Spaghetti 1 kg',
    marca: 'Capri',
    cantidad: '1 kg',
    fuente: 'comunidad',
    creadoEn: new Date(Date.now() - 86400000 * 15).toISOString(),
    categoria: 'Pastas y Cereales',
  },
];

// Semilla inicial de precios reportados en diversas tiendas y ciudades
const PRECIOS_SEMILLA: PrecioReportado[] = [
  {
    id: 'pr-001',
    codigoProducto: '7591011000045',
    tienda: 'Automercados Plaza\'s',
    precio: 1.15,
    moneda: 'USD',
    ciudad: 'Caracas',
    fecha: new Date(Date.now() - 86400000 * 2).toISOString(), // Hace 2 días
    reportadoPor: 'Comunidad',
  },
  {
    id: 'pr-002',
    codigoProducto: '7591011000045',
    tienda: 'Excelsior Gama',
    precio: 1.25,
    moneda: 'USD',
    ciudad: 'Caracas',
    fecha: new Date(Date.now() - 86400000 * 4).toISOString(), // Hace 4 días
    reportadoPor: 'Comunidad',
  },
  {
    id: 'pr-003',
    codigoProducto: '7591011000045',
    tienda: 'Supermercado Luvebras',
    precio: 1.09,
    moneda: 'USD',
    ciudad: 'Caracas',
    fecha: new Date(Date.now() - 86400000 * 1).toISOString(), // Hace 1 día (el más barato reciente)
    reportadoPor: 'Comunidad',
  },
  {
    id: 'pr-004',
    codigoProducto: '7591011000045',
    tienda: 'Central Madeirense',
    precio: 980.50,
    moneda: 'Bs',
    ciudad: 'Valencia',
    fecha: new Date(Date.now() - 86400000 * 38).toISOString(), // Hace 38 días (desactualizado)
    reportadoPor: 'Comunidad',
  },
  {
    id: 'pr-005',
    codigoProducto: '7591031000124',
    tienda: 'Supermercado San Diego',
    precio: 1.35,
    moneda: 'USD',
    ciudad: 'Valencia',
    fecha: new Date(Date.now() - 86400000 * 3).toISOString(),
    reportadoPor: 'Comunidad',
  },
  {
    id: 'pr-006',
    codigoProducto: '7591031000124',
    tienda: 'De Candido',
    precio: 1.29,
    moneda: 'USD',
    ciudad: 'Maracaibo',
    fecha: new Date(Date.now() - 86400000 * 6).toISOString(),
    reportadoPor: 'Comunidad',
  },
];

const TIENDAS_PREDETERMINADAS = [
  'Automercados Plaza\'s',
  'Excelsior Gama',
  'Central Madeirense',
  'Luvebras',
  'Supermercados San Diego',
  'De Candido',
  'Supermercado Kromi Market',
  'Hipermercado Garzón',
  'Farmatodo',
  'Locatel',
  'Daka',
  'Bodega El Buen Vecino',
];

const CIUDADES_PREDETERMINADAS = [
  'Caracas',
  'Maracaibo',
  'Valencia',
  'Barquisimeto',
  'Maracay',
  'Ciudad Guayana (Puerto Ordaz)',
  'Puerto La Cruz / Barcelona',
  'Maturín',
  'San Cristóbal',
  'Mérida',
  'Los Teques',
  'Guatire / Guarenas',
];

class LocalDataService implements IDataService {
  constructor() {
    this.inicializarSemillas();
  }

  private inicializarSemillas() {
    try {
      if (!localStorage.getItem(STORAGE_KEY_PRODUCTOS)) {
        localStorage.setItem(STORAGE_KEY_PRODUCTOS, JSON.stringify(PRODUCTOS_SEMILLA));
      }
      if (!localStorage.getItem(STORAGE_KEY_PRECIOS)) {
        localStorage.setItem(STORAGE_KEY_PRECIOS, JSON.stringify(PRECIOS_SEMILLA));
      }
      if (!localStorage.getItem(STORAGE_KEY_TIENDAS)) {
        localStorage.setItem(STORAGE_KEY_TIENDAS, JSON.stringify(TIENDAS_PREDETERMINADAS));
      }
      if (!localStorage.getItem(STORAGE_KEY_CIUDADES)) {
        localStorage.setItem(STORAGE_KEY_CIUDADES, JSON.stringify(CIUDADES_PREDETERMINADAS));
      }
    } catch (e) {
      console.warn('[dataService] Error al inicializar semillas en localStorage:', e);
    }
  }

  async obtenerProducto(codigo: string): Promise<Producto | null> {
    const limpio = codigo.trim();
    const productos = await this.listarProductos();
    return productos.find((p) => p.codigo === limpio) || null;
  }

  async guardarProducto(producto: Producto): Promise<Producto> {
    const productos = await this.listarProductos();
    const indice = productos.findIndex((p) => p.codigo === producto.codigo);

    if (indice >= 0) {
      productos[indice] = { ...productos[indice], ...producto };
    } else {
      productos.unshift(producto);
    }

    localStorage.setItem(STORAGE_KEY_PRODUCTOS, JSON.stringify(productos));
    return producto;
  }

  async listarProductos(): Promise<Producto[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PRODUCTOS);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('[dataService] Error leyendo productos:', e);
    }
    return PRODUCTOS_SEMILLA;
  }

  async obtenerPrecios(codigoProducto: string): Promise<PrecioReportado[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PRECIOS);
      const precios: PrecioReportado[] = raw ? JSON.parse(raw) : PRECIOS_SEMILLA;
      return precios.filter((p) => p.codigoProducto === codigoProducto);
    } catch (e) {
      console.warn('[dataService] Error leyendo precios:', e);
      return [];
    }
  }

  async reportarPrecio(datos: Omit<PrecioReportado, 'id' | 'fecha'>): Promise<PrecioReportado> {
    const raw = localStorage.getItem(STORAGE_KEY_PRECIOS);
    const precios: PrecioReportado[] = raw ? JSON.parse(raw) : [];

    const nuevoRegistro: PrecioReportado = {
      ...datos,
      id: `pr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      fecha: new Date().toISOString(),
    };

    precios.unshift(nuevoRegistro);
    localStorage.setItem(STORAGE_KEY_PRECIOS, JSON.stringify(precios));

    // Registrar tienda y ciudad si son nuevas
    await this.registrarTiendaNueva(datos.tienda);
    await this.registrarCiudadNueva(datos.ciudad);

    return nuevoRegistro;
  }

  async obtenerTiendasConocidas(): Promise<string[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TIENDAS);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignorar error
    }
    return TIENDAS_PREDETERMINADAS;
  }

  async obtenerCiudadesConocidas(): Promise<string[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CIUDADES);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignorar error
    }
    return CIUDADES_PREDETERMINADAS;
  }

  private async registrarTiendaNueva(tienda: string) {
    if (!tienda || !tienda.trim()) return;
    const t = tienda.trim();
    const tiendas = await this.obtenerTiendasConocidas();
    if (!tiendas.some((existente) => existente.toLowerCase() === t.toLowerCase())) {
      tiendas.unshift(t);
      localStorage.setItem(STORAGE_KEY_TIENDAS, JSON.stringify(tiendas.slice(0, 50)));
    }
  }

  private async registrarCiudadNueva(ciudad: string) {
    if (!ciudad || !ciudad.trim()) return;
    const c = ciudad.trim();
    const ciudades = await this.obtenerCiudadesConocidas();
    if (!ciudades.some((existente) => existente.toLowerCase() === c.toLowerCase())) {
      ciudades.unshift(c);
      localStorage.setItem(STORAGE_KEY_CIUDADES, JSON.stringify(ciudades.slice(0, 50)));
    }
  }
}

// Instancia singleton activa del servicio de datos
export const dataService: IDataService = new LocalDataService();
