/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Servicio de búsqueda y resolución de productos para ¿A cómo está?: Escáner.
 * Orquesta la cascada de búsqueda:
 * 1. Base local comunitaria (dataService).
 * 2. Open Food Facts API (con User-Agent y reintento en caso de 503).
 * 3. UPCitemdb (si existe clave configurada).
 * 4. Creación comunitaria por el usuario.
 */

import { Producto, dataService } from './dataService';

export interface ResultadoBusquedaProducto {
  encontrado: boolean;
  producto: Producto | null;
  fuente?: 'comunidad' | 'openfoodfacts' | 'upcitemdb';
  atribucion?: string;
  esCodigoVenezolano: boolean;
  mensaje?: string;
}

/**
 * Los códigos de barras comerciales emitidos en Venezuela por GS1 Venezuela comienzan con el prefijo 759.
 */
export function esCodigoVenezolano(codigo: string): boolean {
  if (!codigo) return false;
  const limpio = codigo.trim();
  return limpio.startsWith('759');
}

/**
 * Normaliza y limpia códigos de barras (elimina espacios y guiones)
 */
export function normalizarCodigoBarras(codigo: string): string {
  if (!codigo) return '';
  return codigo.trim().replace(/[\s\-_.]/g, '');
}

/**
 * Consulta un producto siguiendo estrictamente el flujo en cascada especificado.
 */
export async function buscarProducto(codigoInput: string): Promise<ResultadoBusquedaProducto> {
  const codigo = normalizarCodigoBarras(codigoInput);
  const esVzla = esCodigoVenezolano(codigo);

  if (!codigo || codigo.length < 6) {
    return {
      encontrado: false,
      producto: null,
      esCodigoVenezolano: esVzla,
      mensaje: 'Código de barras demasiado corto o inválido.',
    };
  }

  // PASO 1: Base propia comunitaria
  try {
    const prodLocal = await dataService.obtenerProducto(codigo);
    if (prodLocal) {
      return {
        encontrado: true,
        producto: prodLocal,
        fuente: prodLocal.fuente,
        esCodigoVenezolano: esVzla,
        atribucion: prodLocal.fuente === 'openfoodfacts' ? 'Datos de Open Food Facts (ODbL)' : undefined,
      };
    }
  } catch (err) {
    console.warn('[productService] Error consultando base local:', err);
  }

  // PASO 2: Open Food Facts API
  try {
    // Intentar primero a través de nuestro proxy de servidor (maneja el User-Agent y reintento de 503)
    let offResultado: any = null;
    try {
      const respProxy = await fetch(`/api/proxy/openfoodfacts/${encodeURIComponent(codigo)}`);
      if (respProxy.ok) {
        offResultado = await respProxy.json();
      }
    } catch {
      // Si el proxy falla, intentar directo al endpoint público con reintento
    }

    if (!offResultado) {
      const urlDirecta = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json`;
      const fetchDirectoConReintento = async (reintentos = 1): Promise<any> => {
        try {
          const resp = await fetch(urlDirecta);
          if (resp.status === 503 && reintentos > 0) {
            await new Promise((r) => setTimeout(r, 800));
            return fetchDirectoConReintento(reintentos - 1);
          }
          if (resp.ok) return await resp.json();
        } catch {
          if (reintentos > 0) {
            await new Promise((r) => setTimeout(r, 800));
            return fetchDirectoConReintento(reintentos - 1);
          }
        }
        return null;
      };

      const rawOff = await fetchDirectoConReintento();
      if (rawOff && rawOff.status === 1 && rawOff.product) {
        const p = rawOff.product;
        offResultado = {
          encontrado: true,
          producto: {
            codigo,
            nombre: p.product_name_es || p.product_name || p.generic_name_es || 'Producto registrado',
            marca: p.brands || p.brand_owner || undefined,
            cantidad: p.quantity || undefined,
            imagenUrl: p.image_url || p.image_front_url || undefined,
            fuente: 'openfoodfacts',
            atribucion: 'Datos de Open Food Facts (ODbL)',
          },
        };
      }
    }

    if (offResultado && offResultado.encontrado && offResultado.producto) {
      const nuevoProducto: Producto = {
        codigo,
        nombre: offResultado.producto.nombre,
        marca: offResultado.producto.marca,
        cantidad: offResultado.producto.cantidad,
        imagenUrl: offResultado.producto.imagenUrl,
        fuente: 'openfoodfacts',
        creadoEn: new Date().toISOString(),
      };

      // Guardar en la base local para que futuras consultas sean inmediatas
      await dataService.guardarProducto(nuevoProducto);

      return {
        encontrado: true,
        producto: nuevoProducto,
        fuente: 'openfoodfacts',
        atribucion: 'Datos de Open Food Facts (ODbL)',
        esCodigoVenezolano: esVzla,
      };
    }
  } catch (err) {
    console.warn('[productService] Error en Open Food Facts:', err);
    // Si Open Food Facts falla, la app no se rompe y continúa al siguiente paso
  }

  // PASO 3: UPCitemdb (opcional, para productos que no son alimentos)
  try {
    const respUpc = await fetch(`/api/proxy/upcitemdb/${encodeURIComponent(codigo)}`);
    if (respUpc.ok) {
      const upcJson = await respUpc.json();
      if (upcJson?.encontrado && upcJson.producto) {
        const prodUpc: Producto = {
          codigo,
          nombre: upcJson.producto.nombre,
          marca: upcJson.producto.marca,
          imagenUrl: upcJson.producto.imagenUrl,
          fuente: 'upcitemdb',
          creadoEn: new Date().toISOString(),
        };

        await dataService.guardarProducto(prodUpc);

        return {
          encontrado: true,
          producto: prodUpc,
          fuente: 'upcitemdb',
          atribucion: 'Datos de UPCitemdb',
          esCodigoVenezolano: esVzla,
        };
      }
    }
  } catch {
    // Continuar si falla
  }

  // PASO 4: No encontrado en ninguna fuente
  return {
    encontrado: false,
    producto: null,
    esCodigoVenezolano: esVzla,
    mensaje: esVzla
      ? 'Este código comienza por 759 (Venezuela). Los productos nacionales a menudo no están en catálogos internacionales. ¡Puedes registrarlo ahora para la comunidad!'
      : 'Producto no encontrado en bases abiertas internacionales ni comunitarias. ¡Puedes agregarlo a continuación!',
  };
}
