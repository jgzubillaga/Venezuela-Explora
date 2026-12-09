/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Utilidades de Formato Numérico Venezolano para Montos Salariales y Laborales.
 * - Separador de miles: punto (.)
 * - Separador decimal: coma (,)
 * - Dos decimales cuando corresponda
 * - Determinista e independiente de la configuración regional (ICU) del navegador o servidor.
 * - Nunca convierte monedas automáticamente (respeta Bs. o US$).
 */

/**
 * Convierte una cadena o número (en formato venezolano, pegado desde Excel/web o número JS)
 * a su valor numérico puro sin separadores visuales para cálculos matemáticos exactos.
 *
 * Ejemplos:
 * - "325.000" -> 325000
 * - "1.250.000,50" -> 1250000.5
 * - "9.850,75" -> 9850.75
 * - "1,250,000.50" (pegado en formato anglosajón) -> 1250000.5
 * - "Bs. 325.000,00" -> 325000
 */
export function parsearMontoVenezolano(entrada: string | number | null | undefined): number {
  if (typeof entrada === 'number') {
    return Number.isFinite(entrada) ? entrada : 0;
  }
  if (typeof entrada !== 'string') return 0;

  // Eliminar prefijos de moneda, espacios y cualquier carácter que no sea dígito, punto, coma o signo menos
  let limpio = entrada.trim().replace(/[^\d.,-]/g, '');
  if (!limpio || limpio === '-' || limpio === ',' || limpio === '.') return 0;

  const esNegativo = limpio.startsWith('-');
  limpio = limpio.replace(/-/g, '');

  const tienePunto = limpio.includes('.');
  const tieneComa = limpio.includes(',');

  let normalizado = limpio;

  if (tienePunto && tieneComa) {
    // El último separador presente es el decimal; el otro es separador de miles
    const ultimoPunto = limpio.lastIndexOf('.');
    const ultimaComa = limpio.lastIndexOf(',');
    if (ultimaComa > ultimoPunto) {
      // Formato venezolano: 1.250.000,50
      normalizado = limpio.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato anglosajón pegado: 1,250,000.50
      normalizado = limpio.replace(/,/g, '');
    }
  } else if (tieneComa) {
    const partes = limpio.split(',');
    if (partes.length > 2) {
      // Múltiples comas => separador de miles anglosajón (ej. 1,250,000)
      normalizado = limpio.replace(/,/g, '');
    } else {
      // Una sola coma => separador decimal venezolano (ej. 9850,75 o 1250000,50)
      normalizado = `${partes[0]}.${partes[1]}`;
    }
  } else if (tienePunto) {
    const partes = limpio.split('.');
    if (partes.length > 2) {
      // Múltiples puntos => separador de miles venezolano (ej. 1.250.000)
      normalizado = limpio.replace(/\./g, '');
    } else {
      const [entero, frac] = partes;
      // Un solo punto: si tiene exactamente 3 dígitos después y entero no es "0", es miles venezolano (ej. 325.000)
      if (frac.length === 3 && entero !== '0' && entero.length >= 1) {
        normalizado = `${entero}${frac}`;
      } else {
        // 1 o 2 dígitos después del punto (o valor canónico interno ej. "1250000.5") => decimal
        normalizado = `${entero}.${frac}`;
      }
    }
  }

  const num = Number(normalizado);
  if (!Number.isFinite(num)) return 0;
  return esNegativo ? -num : num;
}

/**
 * Inserta puntos cada 3 dígitos en una cadena entera compuesta solo de dígitos.
 */
function agruparMiles(digitosEnteros: string): string {
  const sinCerosIzq = digitosEnteros.replace(/^0+(?=\d)/, '');
  return sinCerosIzq.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Formatea un valor numérico puro al formato venezolano determinista:
 * - Punto (.) para miles
 * - Coma (,) para decimales
 * - Dos decimales por defecto (o sin ",00" si omitirDecimalesCero = true)
 */
export function formatearNumeroVenezolano(
  valor: number,
  decimales: number = 2,
  omitirDecimalesCero: boolean = false
): string {
  const num = Number.isFinite(valor) ? valor : 0;
  const negativo = num < 0;
  const abs = Math.abs(num);

  const fijo = abs.toFixed(decimales);
  const [ent, dec] = fijo.split('.');
  const entFmt = agruparMiles(ent || '0');

  if (decimales === 0 || (omitirDecimalesCero && dec && /^0+$/.test(dec))) {
    return `${negativo ? '-' : ''}${entFmt}`;
  }
  return `${negativo ? '-' : ''}${entFmt},${dec}`;
}

/**
 * Formatea un monto con su prefijo de moneda respetando exactamente la moneda elegida (sin convertir).
 * Ejemplos:
 * - (325000, 'VES') -> "Bs. 325.000,00"
 * - (1250.5, 'USD') -> "US$ 1.250,50"
 */
export function formatearMontoMonedaVE(valor: number, moneda: 'VES' | 'USD' = 'VES'): string {
  const prefijo = moneda === 'VES' ? 'Bs. ' : 'US$ ';
  return `${prefijo}${formatearNumeroVenezolano(valor, 2, false)}`;
}

/**
 * Formatea una cadena en vivo mientras el usuario escribe en un campo de monto venezolano:
 * - Agrupa miles con punto (.)
 * - Mantiene la coma (,) decimal aunque el usuario acabe de escribirla ("1.250.000,")
 * - Limita los decimales a `maxDecimales` (por defecto 2)
 * - No pierde ceros decimales mientras escribe ("9.850,0" o "1.250.000,50")
 */
export function formatearEntradaVenezolana(textoCrudo: string, maxDecimales: number = 2): string {
  if (!textoCrudo) return '';

  // Mantener únicamente dígitos y comas (los puntos previos son separadores de miles visuales)
  const soloDigitosYComas = textoCrudo.replace(/[^\d,]/g, '');
  if (!soloDigitosYComas) return '';

  const idxComa = soloDigitosYComas.indexOf(',');
  if (idxComa === -1) {
    return agruparMiles(soloDigitosYComas);
  }

  const parteEnteraCruda = soloDigitosYComas.slice(0, idxComa).replace(/\D/g, '');
  const parteDecimalCruda = soloDigitosYComas
    .slice(idxComa + 1)
    .replace(/\D/g, '')
    .slice(0, maxDecimales);

  const entFmt = parteEnteraCruda ? agruparMiles(parteEnteraCruda) : '0';
  return `${entFmt},${parteDecimalCruda}`;
}

/**
 * Convierte un valor canónico interno ("325000", "1250000.5", "9850.75" o "")
 * a su representación visual venezolana para mostrar en el campo de entrada.
 * - "325000" -> "325.000"
 * - "1250000.5" -> "1.250.000,50"
 * - "9850.75" -> "9.850,75"
 */
export function canonicoAVisualVenezolano(valorCanonico: string): string {
  if (!valorCanonico || !valorCanonico.trim()) return '';
  const num = parsearMontoVenezolano(valorCanonico);
  if (!Number.isFinite(num)) return '';
  const tieneDecimales = Math.abs(num - Math.trunc(num)) > 1e-9;
  return formatearNumeroVenezolano(num, tieneDecimales ? 2 : 0, false);
}

/**
 * Convierte una entrada visual venezolana ("1.250.000,50" o "325.000" o "")
 * a cadena numérica canónica sin separadores ("1250000.5" o "325000" o "") para cálculos.
 */
export function visualVenezolanoACanonico(valorVisual: string): string {
  if (!valorVisual || !valorVisual.trim()) return '';
  const limpio = valorVisual.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
  if (!limpio || limpio === '.') return '';
  const num = Number(limpio);
  if (!Number.isFinite(num)) return '';
  return String(num);
}
