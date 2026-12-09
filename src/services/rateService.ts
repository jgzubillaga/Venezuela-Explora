/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Servicio de tasa de cambio para la aplicación ¿A cómo está?: Escáner.
 * Gestiona la tasa de cambio de referencia (Bs por USD), persistencia local
 * y función aislada getRate() para futura integración con fuentes oficiales.
 */

export interface TasaCambio {
  tasaBsPorUsd: number;
  ultimaActualizacion: string;
  fuente: string;
  esManual: boolean;
}

const STORAGE_KEY_TASA = 'a_como_esta_tasa_bcv';

// Tasa inicial por defecto realista (~901.62 Bs/USD)
const TASA_POR_DEFECTO: TasaCambio = {
  tasaBsPorUsd: 901.62,
  ultimaActualizacion: new Date().toISOString(),
  fuente: 'Tasa BCV Referencial',
  esManual: false,
};

/**
 * Obtiene la tasa de cambio configurada en el dispositivo.
 * Esta función está desacoplada para permitir consultar en el futuro un endpoint oficial sin tocar la UI.
 */
export async function getRate(): Promise<TasaCambio> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TASA);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.tasaBsPorUsd === 'number' && parsed.tasaBsPorUsd > 0) {
        return parsed as TasaCambio;
      }
    }

    // Si hay conexión con nuestro backend local que consulta BCV, intentar obtener la tasa oficial viva
    try {
      const resp = await fetch('/api/servicios/bcv');
      if (resp.ok) {
        const data = await resp.json();
        if (data?.tasas?.USD?.tasa_bs && typeof data.tasas.USD.tasa_bs === 'number') {
          const tasaServidor: TasaCambio = {
            tasaBsPorUsd: Number(data.tasas.USD.tasa_bs.toFixed(4)),
            ultimaActualizacion: data.fecha || new Date().toISOString(),
            fuente: 'Banco Central de Venezuela (BCV)',
            esManual: false,
          };
          localStorage.setItem(STORAGE_KEY_TASA, JSON.stringify(tasaServidor));
          return tasaServidor;
        }
      }
    } catch {
      // Fallback silencioso a la tasa en memoria
    }
  } catch (err) {
    console.warn('[rateService] Error al leer tasa de localStorage:', err);
  }

  return TASA_POR_DEFECTO;
}

/**
 * Guarda una nueva tasa de cambio ingresada manualmente por el usuario.
 */
export function setRate(nuevaTasa: number): TasaCambio {
  const tasaValida = Math.max(0.0001, Number(nuevaTasa) || 1);
  const actualizacion: TasaCambio = {
    tasaBsPorUsd: Number(tasaValida.toFixed(4)),
    ultimaActualizacion: new Date().toISOString(),
    fuente: 'Configurada por el usuario',
    esManual: true,
  };

  try {
    localStorage.setItem(STORAGE_KEY_TASA, JSON.stringify(actualizacion));
    // Disparar evento para que todos los componentes reactivos se sincronicen de inmediato
    window.dispatchEvent(new CustomEvent('tasaCambioActualizada', { detail: actualizacion }));
  } catch (err) {
    console.error('[rateService] No se pudo persistir la tasa:', err);
  }

  return actualizacion;
}

/**
 * Convierte un monto en USD a Bolívares según la tasa indicada.
 */
export function convertirUsdABs(montoUsd: number, tasaBsPorUsd: number): number {
  return Number((montoUsd * tasaBsPorUsd).toFixed(2));
}

/**
 * Convierte un monto en Bolívares a USD según la tasa indicada.
 */
export function convertirBsAUsd(montoBs: number, tasaBsPorUsd: number): number {
  if (tasaBsPorUsd <= 0) return 0;
  return Number((montoBs / tasaBsPorUsd).toFixed(2));
}

/**
 * Formatea un número al estándar monetario en Venezuela (ej: 1.250,50)
 */
export function formatearMoneda(monto: number, moneda: 'USD' | 'Bs'): string {
  const numeroFormateado = new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(monto);

  return moneda === 'USD' ? `$${numeroFormateado}` : `Bs. ${numeroFormateado}`;
}
