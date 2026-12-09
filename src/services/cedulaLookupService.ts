/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Servicio reutilizable de consulta de cédula venezolana para Venezuela Explora.
 * Reutiliza estrictamente el endpoint existente `/api/cedula/consultar` del módulo Consultar Cédula,
 * sin crear bases de datos paralelas ni inventar nombres cuando no exista un registro verificable.
 */

import type { ConsultaCedulaResultado } from '../types';

export type EstadoConsultaCedula = 'inactivo' | 'consultando' | 'encontrado' | 'no_encontrado' | 'error';

export interface ResultadoIdentificacionCedula {
  estado: Exclude<EstadoConsultaCedula, 'inactivo' | 'consultando'>;
  nacionalidad: 'V' | 'E';
  cedula: string;
  nombre_completo?: string;
  fuente?: string;
  mensaje: string;
}

function esNombreVerificable(data: ConsultaCedulaResultado): boolean {
  if (data.es_modo_pruebas) return false;
  const nombre = (data.nombre_completo || '').trim();
  if (!nombre) return false;
  // Descartar placeholders genéricos del modo de pruebas controlado
  if (/^CIUDADANO\/A/i.test(nombre)) return false;
  return true;
}

function formatearNombrePropio(texto: string): string {
  return texto
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (l) => l.toUpperCase());
}

/**
 * Consulta una cédula venezolana reutilizando el endpoint existente `/api/cedula/consultar`.
 * Nunca lanza excepción no controlada ni bloquea el flujo del usuario.
 */
export async function consultarIdentidadPorCedula(
  nacionalidad: 'V' | 'E',
  cedulaCruda: string,
  signal?: AbortSignal
): Promise<ResultadoIdentificacionCedula> {
  const cedula = (cedulaCruda || '').replace(/\D/g, '');
  if (cedula.length < 5 || cedula.length > 9) {
    return {
      estado: 'no_encontrado',
      nacionalidad,
      cedula,
      mensaje: 'Introduzca entre 5 y 9 dígitos para consultar la cédula, o ingrese el nombre manualmente.',
    };
  }

  try {
    const response = await fetch('/api/cedula/consultar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nacionalidad,
        cedula,
        usuario_id: 'rrhh-calculadora',
      }),
      signal,
    });

    const data = (await response.json().catch(() => null)) as
      | (ConsultaCedulaResultado & { mensaje?: string; codigo?: string })
      | null;

    if (response.status === 404 || data?.codigo === 'RECORD_NOT_FOUND') {
      return {
        estado: 'no_encontrado',
        nacionalidad,
        cedula,
        mensaje: `No se encontró un registro para ${nacionalidad}-${cedula}. Puede escribir el nombre y apellido manualmente y continuar.`,
      };
    }

    if (!response.ok || !data) {
      return {
        estado: 'error',
        nacionalidad,
        cedula,
        mensaje:
          data?.mensaje ||
          'No se pudo consultar el servicio de cédulas en este momento. Puede escribir el nombre manualmente y continuar.',
      };
    }

    if (esNombreVerificable(data) && data.nombre_completo) {
      const nombreLimpio = formatearNombrePropio(data.nombre_completo);
      return {
        estado: 'encontrado',
        nacionalidad,
        cedula,
        nombre_completo: nombreLimpio,
        fuente: data.fuente,
        mensaje: `Titular verificado: ${nombreLimpio}`,
      };
    }

    // El servicio respondió en modo de pruebas sin nombre real verificable:
    // No inventar ni completar nombres falsos; habilitar entrada manual transparente.
    return {
      estado: 'no_encontrado',
      nacionalidad,
      cedula,
      mensaje: `La consulta para ${nacionalidad}-${cedula} no devolvió un nombre verificable. Escriba el nombre y apellido manualmente para continuar.`,
    };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return {
        estado: 'error',
        nacionalidad,
        cedula,
        mensaje: 'Consulta cancelada. Puede ingresar el nombre manualmente.',
      };
    }
    return {
      estado: 'error',
      nacionalidad,
      cedula,
      mensaje:
        'Sin conexión con el servicio de cédulas. Conserve la cédula e ingrese el nombre manualmente para continuar.',
    };
  }
}
