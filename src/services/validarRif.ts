/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Módulo puro de validación de RIF venezolano (Registro de Información Fiscal).
 * Implementa el algoritmo Módulo 11 oficial con pesos ponderados.
 */

export type EstadoValidacionRif =
  | 'VALIDO'
  | 'DIGITO_INCORRECTO'
  | 'FORMATO_INVALIDO';

export interface ResultadoValidacionRif {
  estado: EstadoValidacionRif;
  mensaje: string;
  rifNormalizado: string | null;
  letra: 'V' | 'E' | 'J' | 'P' | 'G' | null;
  numero: string | null;
  digitoIngresado: number | null;
  digitoCalculado: number | null;
  detalles: {
    valorLetra?: number;
    sumaPonderada?: number;
    residuo?: number;
  };
}

/**
 * Tabla de valores numéricos oficiales asignados a cada tipo de personalidad fiscal:
 * V (Venezolano Natural) = 1
 * E (Extranjero Natural) = 2
 * J (Jurídico / Compañía Anónima, SRL) = 3
 * P (Pasaporte) = 4
 * G (Gubernamental / Estatal) = 5
 */
const VALORES_LETRAS: Record<string, number> = {
  V: 1,
  E: 2,
  J: 3,
  P: 4,
  G: 5,
};

/**
 * Factores de multiplicación ponderada según el algoritmo Módulo 11 del SENIAT:
 * Letra: peso 4
 * Dígitos 1 a 8: pesos [3, 2, 7, 6, 5, 4, 3, 2]
 */
const PESOS_DIGITOS = [3, 2, 7, 6, 5, 4, 3, 2];

/**
 * Limpia y normaliza un texto que represente un RIF:
 * Elimina espacios, guiones y puntos, convirtiendo a mayúsculas.
 */
export function normalizarRifTexto(input: string): string {
  if (!input) return '';
  return input.toUpperCase().replace(/[\s\-_.]/g, '');
}

/**
 * Función pura que valida un RIF venezolano.
 * 
 * @param input Cadena de entrada (con o sin guiones, mayúsculas o minúsculas)
 * @returns Resultado estructurado con uno de los tres estados requeridos
 */
export function validarRif(input: string): ResultadoValidacionRif {
  if (!input || typeof input !== 'string') {
    return {
      estado: 'FORMATO_INVALIDO',
      mensaje: 'Formato inválido: el campo no puede estar vacío.',
      rifNormalizado: null,
      letra: null,
      numero: null,
      digitoIngresado: null,
      digitoCalculado: null,
      detalles: {},
    };
  }

  const limpio = normalizarRifTexto(input);

  // Expresión regular: Una letra (V, E, J, P, G) + exactamente 8 dígitos + 1 dígito verificador = 10 caracteres
  const patron = /^([VEJPG])(\d{8})(\d)$/;
  const coincidencia = limpio.match(patron);

  if (!coincidencia) {
    return {
      estado: 'FORMATO_INVALIDO',
      mensaje: 'Formato inválido. Debe contener una letra (V, E, J, P, G) seguida de 8 dígitos y un dígito verificador (ej: J-12345678-9).',
      rifNormalizado: null,
      letra: null,
      numero: null,
      digitoIngresado: null,
      digitoCalculado: null,
      detalles: {},
    };
  }

  const letra = coincidencia[1] as 'V' | 'E' | 'J' | 'P' | 'G';
  const numero = coincidencia[2];
  const digitoIngresado = parseInt(coincidencia[3], 10);
  const valorLetra = VALORES_LETRAS[letra];

  // Cálculo de la suma ponderada:
  // suma = valorLetra * 4 + d1*3 + d2*2 + d3*7 + d4*6 + d5*5 + d6*4 + d7*3 + d8*2
  let suma = valorLetra * 4;
  for (let i = 0; i < 8; i++) {
    const digito = parseInt(numero[i], 10);
    suma += digito * PESOS_DIGITOS[i];
  }

  const residuo = suma % 11;
  let digitoCalculado = 11 - residuo;
  if (digitoCalculado >= 10) {
    digitoCalculado = 0;
  }

  const rifFormateado = `${letra}-${numero}-${digitoIngresado}`;

  if (digitoIngresado === digitoCalculado) {
    return {
      estado: 'VALIDO',
      mensaje: 'Formato válido',
      rifNormalizado: rifFormateado,
      letra,
      numero,
      digitoIngresado,
      digitoCalculado,
      detalles: {
        valorLetra,
        sumaPonderada: suma,
        residuo,
      },
    };
  } else {
    return {
      estado: 'DIGITO_INCORRECTO',
      mensaje: `Dígito verificador incorrecto. El dígito ingresado es ${digitoIngresado}, pero según el algoritmo corresponde el dígito ${digitoCalculado}.`,
      rifNormalizado: `${letra}-${numero}-${digitoCalculado}`,
      letra,
      numero,
      digitoIngresado,
      digitoCalculado,
      detalles: {
        valorLetra,
        sumaPonderada: suma,
        residuo,
      },
    };
  }
}

/**
 * Batería de pruebas unitarias ejecutables para verificar el algoritmo.
 */
export function ejecutarPruebasUnitariasRif(): { pasaronTodas: boolean; resultados: Array<{ caso: string; exitoso: boolean; detalle: string }> } {
  const casos = [
    // Caso 1: RIF Jurídico válido (SENIAT G-20000303-0)
    { entrada: 'G-20000303-0', esperado: 'VALIDO', desc: 'SENIAT G-20000303-0' },
    // Caso 2: Minúsculas y sin guiones
    { entrada: 'g200003030', esperado: 'VALIDO', desc: 'g200003030 sin guiones' },
    // Caso 3: Jurídico conocido J-00012255-5 (Banco de Venezuela)
    { entrada: 'J-00012255-5', esperado: 'VALIDO', desc: 'Banco de Venezuela J-00012255-5' },
    // Caso 4: Dígito incorrecto
    { entrada: 'J-00012255-9', esperado: 'DIGITO_INCORRECTO', desc: 'J-00012255 con DV incorrecto 9' },
    // Caso 5: Formato inválido (letras no permitidas)
    { entrada: 'X-12345678-0', esperado: 'FORMATO_INVALIDO', desc: 'Letra no permitida X' },
    // Caso 6: Formato inválido (longitud corta)
    { entrada: 'V-12345-0', esperado: 'FORMATO_INVALIDO', desc: 'Faltan dígitos' },
  ];

  const resultados = casos.map((c) => {
    const res = validarRif(c.entrada);
    const exitoso = res.estado === c.esperado;
    return {
      caso: c.desc,
      exitoso,
      detalle: `Entrada: ${c.entrada} -> Estado: ${res.estado} (Esperado: ${c.esperado})`,
    };
  });

  return {
    pasaronTodas: resultados.every((r) => r.exitoso),
    resultados,
  };
}
