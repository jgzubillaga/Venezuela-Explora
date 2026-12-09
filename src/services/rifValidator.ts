/**
 * Validador algorítmico local de RIF venezolano (Módulo 11 oficial).
 * Opera de forma 100% matemática en el cliente sin requerir proveedores externos.
 */

export interface RifValidationResult {
  esValido: boolean;
  rifNormalizado: string;
  tipo: 'J' | 'G' | 'C' | 'V' | 'E';
  numero: string;
  digitoVerificador: number;
  digitoEsperado?: number;
  error?: string;
}

const PESOS_RIF = [4, 3, 2, 7, 6, 5, 4, 3, 2];

const PREFIJOS_VALORES: Record<string, number> = {
  V: 1,
  E: 2,
  J: 3,
  P: 4,
  G: 5,
  C: 6,
};

export function validarRifVenezolano(input: string): RifValidationResult {
  if (!input || typeof input !== 'string') {
    return {
      esValido: false,
      rifNormalizado: '',
      tipo: 'J',
      numero: '',
      digitoVerificador: 0,
      error: 'Debe ingresar un número de RIF.',
    };
  }

  const clean = input.toUpperCase().replace(/[\s-]/g, '');
  const match = clean.match(/^([V|E|J|P|G|C])([0-9]{8})([0-9])$/);

  if (!match) {
    return {
      esValido: false,
      rifNormalizado: clean,
      tipo: ((clean[0] as any) || 'J'),
      numero: clean.slice(1, 9) || '',
      digitoVerificador: parseInt(clean.slice(9, 10) || '0', 10),
      error: 'Formato inválido. Debe ser una letra (J, G, C, V o E) seguida de 9 dígitos numéricos (ej. J-12345678-9).',
    };
  }

  const letra = match[1] as 'J' | 'G' | 'C' | 'V' | 'E';
  const numero = match[2];
  const digitoVerificador = parseInt(match[3], 10);

  const valorLetra = PREFIJOS_VALORES[letra] ?? 0;

  let suma = valorLetra * PESOS_RIF[0];
  for (let i = 0; i < 8; i++) {
    suma += parseInt(numero[i], 10) * PESOS_RIF[i + 1];
  }

  const residuo = suma % 11;
  let digitoEsperado = 0;
  if (residuo > 1) {
    digitoEsperado = 11 - residuo;
  }

  const esValido = digitoVerificador === digitoEsperado;

  return {
    esValido,
    rifNormalizado: `${letra}-${numero}-${digitoVerificador}`,
    tipo: letra,
    numero,
    digitoVerificador,
    digitoEsperado,
    error: esValido
      ? undefined
      : `Dígito verificador inválido. Se calculó ${digitoEsperado} pero se ingresó ${digitoVerificador}.`,
  };
}
