/**
 * Servicio Independiente de Consulta y Validación de RIF
 *
 * Incluye:
 * - Validación sintáctica y estructural local del formato de RIF venezolano.
 * - Normalización de caracteres, espacios y guiones.
 * - Detección de errores comunes de tipeo (letras 'O' por ceros, 'I' por unos, etc.).
 * - Clasificación del tipo de contribuyente (V, E, J, G, C, P).
 * - Enlace directo al portal oficial del SENIAT (https://contribuyente.seniat.gob.ve/BuscaRif/BuscaRif.jsp).
 * - Adaptador preparado para DatosVE (https://datosve.com) condicionado a DATOSVE_API_KEY.
 * - Regla de integridad: la validación local NO demuestra existencia ni validez legal oficial.
 */

export type TipoContribuyenteRif =
  | 'J' // Persona Jurídica / Sociedad Mercantil
  | 'G' // Entidad Gubernamental / Sector Público
  | 'C' // Comuna / Consejo Comunal
  | 'V' // Persona Natural Venezolana
  | 'E' // Persona Natural Extranjera
  | 'P'; // Pasaporte / No Residente

export type EstadoValidacionRif =
  | 'formato_valido'
  | 'formato_invalido'
  | 'pendiente_de_conexion'
  | 'consulta_oficial_pendiente'
  | 'proveedor_no_configurado'
  | 'servicio_no_disponible'
  | 'registro_encontrado';

export interface ValidacionEstructuralRif {
  rifIngresado: string;
  rifNormalizado: string;
  rifSugerido?: string;
  formatoValido: boolean;
  tipoContribuyente?: TipoContribuyenteRif;
  descripcionTipo?: string;
  numeroBase?: string;
  digitoVerificadorCalculado?: number;
  digitoVerificadorIngresado?: number;
  digitoCoincide?: boolean;
  erroresDetectados: string[];
  sugerenciasCorreccion: string[];
  advertenciaLegal: string;
  urlConsultaSeniatOficial: string;
}

export interface ResultadoConsultaEmpresaRif {
  rif: string;
  estado: EstadoValidacionRif;
  mensaje: string;
  proveedor: 'Validación Local' | 'DatosVE' | 'SENIAT Oficial' | string;
  validacionEstructural: ValidacionEstructuralRif;
  datosEmpresa?: {
    razonSocial: string;
    nombreComercial?: string;
    estadoFiscal?: string;
    actividadEconomica?: string;
    fuenteVerificacion: string;
    fechaConsulta: string;
  };
}

const DESCRIPCIONES_TIPO: Record<TipoContribuyenteRif, string> = {
  J: 'Persona Jurídica (Compañías Anónimas, SRL, Sociedades Mercantiles)',
  G: 'Entidad Gubernamental (Organismos del Estado y Entes Públicos)',
  C: 'Comunas y Consejos Comunales (Poder Popular)',
  V: 'Persona Natural Venezolana (Cédula de Identidad Nacional)',
  E: 'Persona Natural Extranjera (Residente)',
  P: 'Pasaporte (Personas no residentes o extranjeras sin cédula)',
};

/**
 * Normaliza y valida la estructura sintáctica de un número de RIF venezolano
 */
export function validarEstructuraRif(input: string): ValidacionEstructuralRif {
  const errores: string[] = [];
  const sugerencias: string[] = [];

  let raw = (input || '').trim().toUpperCase();

  // Eliminar espacios (iniciales, finales e intermedios), puntos, guiones, barras y guiones bajos para análisis
  const sinSeparadores = raw.replace(/[\s\.\-_\/\\]/g, '');

  if (sinSeparadores.length === 0) {
    return {
      rifIngresado: input,
      rifNormalizado: '',
      formatoValido: false,
      erroresDetectados: ['El campo de RIF no puede estar vacío.'],
      sugerenciasCorreccion: ['Ingrese un RIF con formato: J-12345678-9 o V-12345678-0.'],
      advertenciaLegal:
        'La validación matemática de formato NO acredita que el RIF exista legalmente, esté activo ni inscrito válidamente ante el SENIAT.',
      urlConsultaSeniatOficial: 'https://contribuyente.seniat.gob.ve/BuscaRif/BuscaRif.jsp',
    };
  }

  const letraPrefijo = sinSeparadores[0];
  const tiposValidos: TipoContribuyenteRif[] = ['J', 'G', 'C', 'V', 'E', 'P'];

  if (!tiposValidos.includes(letraPrefijo as any)) {
    errores.push(
      `El prefijo '${letraPrefijo}' no es válido. Debe iniciar con J (Jurídico), G (Gubernamental), C (Comunal), V (Venezolano), E (Extranjero) o P (Pasaporte).`
    );
  }

  const restoRaw = sinSeparadores.slice(1);
  let restoNumerico = restoRaw;
  let rifSugerido: string | undefined;

  // Detección de posibles errores tipográficos sin alteración silenciosa
  const contieneLetraO = /[O]/.test(restoRaw);
  const contieneLetraIL = /[IL]/.test(restoRaw);

  if (contieneLetraO || contieneLetraIL) {
    errores.push(
      'La sección numérica contiene caracteres alfabéticos (posible confusión de letra "O" por número "0" o "I"/"L" por "1"). No se modificó automáticamente su entrada.'
    );
    const correccionTipeo = restoRaw.replace(/O/g, '0').replace(/[IL]/g, '1');
    sugerencias.push(
      `Sugerencia de corrección tipográfica: sustituir caracteres alfabéticos por dígitos numéricos (${correccionTipeo}). Requiere confirmación expresa.`
    );
    // Para poder calcular el dígito sugerido, usamos la versión corregida como candidata de sugerencia
    if (/^\d+$/.test(correccionTipeo)) {
      restoNumerico = correccionTipeo;
    }
  } else if (!/^\d+$/.test(restoRaw)) {
    errores.push('El cuerpo del RIF debe contener exclusivamente dígitos numéricos tras el prefijo.');
  }

  const tipo = tiposValidos.includes(letraPrefijo as any)
    ? (letraPrefijo as TipoContribuyenteRif)
    : undefined;

  let digitoCalculado: number | undefined;
  let digitoIngresado: number | undefined;
  let digitoCoincide: boolean | undefined;
  let cuerpo8Normalizado = '';

  // Analizar longitud:
  // Un RIF estándar consta de: 1 letra prefijo + 8 dígitos base (con ceros a la izquierda) + 1 dígito verificador = 10 caracteres.
  // Si el usuario ingresa 8 dígitos tras el prefijo, puede ser 7 base + 1 verificador, o 8 base sin verificador.
  if (restoRaw.length < 7 || restoRaw.length > 9) {
    errores.push(
      `Longitud numérica no estándar (${restoRaw.length} dígitos). Un RIF debe contener entre 8 y 9 dígitos tras el prefijo (base de hasta 8 dígitos más el dígito verificador).`
    );
  }

  if (tipo && /^\d{7,9}$/.test(restoNumerico)) {
    // Si tiene 9 dígitos numéricos: 8 dígitos base + 1 dígito verificador
    // Si tiene 7 u 8 dígitos numéricos: se toma el último como verificador y los anteriores se rellenan con ceros a la izquierda a 8 dígitos
    const digitoOriginal = parseInt(restoNumerico.slice(-1), 10);
    digitoIngresado = digitoOriginal;

    const baseSinDigito = restoNumerico.slice(0, -1);
    cuerpo8Normalizado = baseSinDigito.padStart(8, '0');

    if (baseSinDigito.length < 8) {
      sugerencias.push(
        `El número base (${baseSinDigito}) fue ajustado con ceros a la izquierda a 8 dígitos: ${cuerpo8Normalizado}.`
      );
    }

    // Factores ponderados oficiales venezolanos según el SENIAT (Módulo 11)
    const factoresPrefijo: Record<TipoContribuyenteRif, number> = {
      V: 1, // 1 * 4 = 4
      E: 2, // 2 * 4 = 8
      J: 3, // 3 * 4 = 12
      P: 4, // 4 * 4 = 16
      G: 5, // 5 * 4 = 20
      C: 6, // 6 * 4 = 24
    };
    const coeficientes = [3, 2, 7, 6, 5, 4, 3, 2];

    let suma = factoresPrefijo[tipo] * 4;
    for (let i = 0; i < 8; i++) {
      suma += parseInt(cuerpo8Normalizado[i], 10) * coeficientes[i];
    }

    const residuo = suma % 11;
    const resultado = 11 - residuo;
    digitoCalculado = resultado >= 10 ? 0 : resultado;

    digitoCoincide = digitoCalculado === digitoIngresado;

    if (!digitoCoincide) {
      rifSugerido = `${tipo}-${cuerpo8Normalizado}-${digitoCalculado}`;
      errores.push(
        `El dígito verificador ingresado (${digitoIngresado}) no coincide con el dígito algorítmico calculado (${digitoCalculado}). El RIF matemáticamente correcto para este registro sería: ${rifSugerido}.`
      );
    }
  }

  const normalizado = tipo && cuerpo8Normalizado
    ? `${tipo}-${cuerpo8Normalizado}-${digitoIngresado ?? ''}`
    : sinSeparadores;

  const esValido = errores.length === 0;

  return {
    rifIngresado: input,
    rifNormalizado: normalizado,
    rifSugerido,
    formatoValido: esValido,
    tipoContribuyente: tipo,
    descripcionTipo: tipo ? DESCRIPCIONES_TIPO[tipo] : undefined,
    numeroBase: cuerpo8Normalizado || restoNumerico,
    digitoVerificadorCalculado: digitoCalculado,
    digitoVerificadorIngresado: digitoIngresado,
    digitoCoincide,
    erroresDetectados: errores,
    sugerenciasCorreccion: sugerencias,
    advertenciaLegal:
      'ADVERTENCIA OBLIGATORIA: La validación matemática de formato NO acredita que el RIF exista legalmente, que esté activo ni que esté válidamente inscrito ante el SENIAT. La única forma de comprobar la existencia y estado activo de un RIF es consultando el portal oficial del SENIAT.',
    urlConsultaSeniatOficial: 'https://contribuyente.seniat.gob.ve/BuscaRif/BuscaRif.jsp',
  };
}

/**
 * Consulta de empresa con adaptador DatosVE o fallback transparente
 */
export async function consultarRifEmpresa(rifInput: string): Promise<ResultadoConsultaEmpresaRif> {
  const validacion = validarEstructuraRif(rifInput);

  if (!validacion.formatoValido) {
    return {
      rif: rifInput,
      estado: 'formato_invalido',
      mensaje: 'El RIF no cumple con la estructura sintáctica requerida por el SENIAT.',
      proveedor: 'Validación Local',
      validacionEstructural: validacion,
    };
  }

  const apiKeyDatosVe = process.env.DATOSVE_API_KEY;

  // Si existe credencial oficial de DatosVE configurada en servidor, consultar la API externa
  if (apiKeyDatosVe && apiKeyDatosVe.trim().length > 0) {
    try {
      const cleanRif = validacion.rifNormalizado.replace(/[\s-]/g, '');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(`https://api.datosve.com/v1/rif/${cleanRif}`, {
        headers: {
          Authorization: `Bearer ${apiKeyDatosVe.trim()}`,
          Accept: 'application/json',
          'User-Agent': 'VenezuelaExplora-Platform/2.5',
        },
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as any;
        return {
          rif: validacion.rifNormalizado,
          estado: 'registro_encontrado',
          mensaje: 'Información mercantil recuperada exitosamente vía DatosVE.',
          proveedor: 'DatosVE',
          validacionEstructural: validacion,
          datosEmpresa: {
            razonSocial: data.razon_social || data.nombre,
            nombreComercial: data.nombre_comercial,
            estadoFiscal: data.estado_fiscal || 'Activo',
            actividadEconomica: data.actividad_economica,
            fuenteVerificacion: 'DatosVE (Base de Datos Mercantil Verificada)',
            fechaConsulta: new Date().toISOString(),
          },
        };
      } else if (res.status === 404) {
        return {
          rif: validacion.rifNormalizado,
          estado: 'consulta_oficial_pendiente',
          mensaje: 'El RIF tiene formato válido, pero no se encontró registro mercantil en DatosVE. Se recomienda consultar el portal del SENIAT.',
          proveedor: 'DatosVE',
          validacionEstructural: validacion,
        };
      }
    } catch (err: any) {
      console.warn('[RIF Service] Error consultando DatosVE:', err.message);
    }
  }

  // Si no hay API Key de DatosVE, retornamos estado oficial preparado con enlace al SENIAT
  return {
    rif: validacion.rifNormalizado,
    estado: 'pendiente_de_conexion',
    mensaje:
      'La estructura del RIF es matemáticamente válida conforme al algoritmo Módulo 11 del SENIAT. El servicio de consulta de razón social (DatosVE) es opcional y se encuentra pendiente de conexión. Para verificar el registro mercantil oficial, utilice el portal del SENIAT.',
    proveedor: 'Validación Local (Proveedor DatosVE pendiente de conexión)',
    validacionEstructural: validacion,
  };
}
