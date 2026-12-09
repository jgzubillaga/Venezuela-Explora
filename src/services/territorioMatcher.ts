/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Servicio de correspondencia y vinculación territorial y censal para Venezuela Explora.
 * Cruza la respuesta de CedulaVE con la base de datos geográfica oficial del proyecto (INE Censo 2011).
 */

import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { Estado, Municipio, Parroquia, ConsultaCedulaResultado } from '../types';

export interface IndicadorTerritorialItem {
  nombre: string;
  valor: string | number;
  unidad: string;
  año: number;
  nivel: 'Nacional' | 'Estadal' | 'Municipal' | 'Parroquial';
  fuente: string;
  descripcion?: string;
}

export interface FichaTerritorialCedula {
  pais: string;
  estado: Estado | null;
  municipio: Municipio | null;
  parroquia: Parroquia | null;
  nombreEstadoRegistrado: string;
  nombreMunicipioRegistrado: string;
  nombreParroquiaRegistrado: string;
  centroVotacionOLocalidad: string;
  advertenciaPrivacidad: string;
  coordenadasReferenciales: {
    lat: number;
    lng: number;
    nivel: 'Estado' | 'Municipio' | 'Parroquia' | 'Localidad';
    etiqueta: string;
    esAproximada: true;
  } | null;
  indicadores: IndicadorTerritorialItem[];
  correspondenciaEncontrada: boolean;
}

/**
 * Normaliza cadenas de texto para búsquedas insensibles a mayúsculas,
 * tildes, signos de puntuación y espacios extras.
 */
function normalizarTexto(texto?: string | null): string {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Cruza un resultado de consulta de cédula con los datos territoriales y censales oficiales.
 */
export function vincularTerritorioCedula(resultado: ConsultaCedulaResultado): FichaTerritorialCedula {
  const estadoStr = resultado.estado || resultado.cne?.estado || '';
  const munStr = resultado.municipio || resultado.cne?.municipio || '';
  const pqStr = resultado.parroquia || resultado.cne?.parroquia || '';
  const centroStr = resultado.centro_electoral || resultado.localidad || resultado.cne?.centro_electoral || '';

  const normEstado = normalizarTexto(estadoStr);
  const normMun = normalizarTexto(munStr).replace(/^(mnp|municipio|mpio)\s+/, '');
  const normPq = normalizarTexto(pqStr).replace(/^(pq|parroquia)\s+/, '');
  const normCentro = normalizarTexto(centroStr);

  // 1. Identificar Estado en ESTADOS_VENEZUELA
  let estadoEncontrado: Estado | null = null;
  if (normEstado) {
    estadoEncontrado =
      ESTADOS_VENEZUELA.find((est) => {
        const n = normalizarTexto(est.nombre);
        return (
          n === normEstado ||
          normEstado.includes(n) ||
          n.includes(normEstado) ||
          (normEstado.includes('capital') && est.id === 'distrito-capital') ||
          (normEstado.includes('vargas') && est.id === 'la-guaira')
        );
      }) || null;
  }

  // 2. Identificar Municipio dentro del estado o globalmente
  let municipioEncontrado: Municipio | null = null;
  if (normMun) {
    if (estadoEncontrado) {
      municipioEncontrado =
        estadoEncontrado.municipios.find((m) => {
          const nm = normalizarTexto(m.nombre);
          const cap = normalizarTexto(m.capital);
          return (
            nm === normMun ||
            normMun.includes(nm) ||
            nm.includes(normMun) ||
            (normCentro && (cap === normCentro || normCentro.includes(cap)))
          );
        }) || null;
    }

    // Si aún no se encuentra y se tiene nombre de municipio, buscar en todo el país
    if (!municipioEncontrado) {
      for (const est of ESTADOS_VENEZUELA) {
        const m = est.municipios.find((mun) => {
          const nm = normalizarTexto(mun.nombre);
          return nm === normMun || normMun.includes(nm) || nm.includes(normMun);
        });
        if (m) {
          municipioEncontrado = m;
          if (!estadoEncontrado) {
            estadoEncontrado = est;
          }
          break;
        }
      }
    }
  }

  // Si no se proveyó municipio pero el centro/localidad coincide con la capital de un municipio conocido
  if (!municipioEncontrado && estadoEncontrado && normCentro) {
    municipioEncontrado =
      estadoEncontrado.municipios.find((m) => {
        const cap = normalizarTexto(m.capital);
        return cap.length > 3 && (normCentro === cap || normCentro.includes(cap));
      }) || null;
  }

  // 3. Identificar Parroquia dentro del municipio identificado
  let parroquiaEncontrada: Parroquia | null = null;
  if (normPq && municipioEncontrado) {
    parroquiaEncontrada =
      municipioEncontrado.parroquias.find((p) => {
        const np = normalizarTexto(p.nombre);
        const cap = normalizarTexto(p.capital);
        return (
          np === normPq ||
          normPq.includes(np) ||
          np.includes(normPq) ||
          (normCentro && cap.length > 3 && (normCentro === cap || normCentro.includes(cap)))
        );
      }) || null;
  }

  // 4. Coordenadas referenciales (nunca punto privado/residencial)
  let coords: FichaTerritorialCedula['coordenadasReferenciales'] = null;
  if (parroquiaEncontrada && parroquiaEncontrada.latitud && parroquiaEncontrada.longitud) {
    coords = {
      lat: parroquiaEncontrada.latitud,
      lng: parroquiaEncontrada.longitud,
      nivel: 'Parroquia',
      etiqueta: `Pq. ${parroquiaEncontrada.nombre} (Ubicación referencial parroquial)`,
      esAproximada: true,
    };
  } else if (resultado.latitud && resultado.longitud) {
    coords = {
      lat: resultado.latitud,
      lng: resultado.longitud,
      nivel: 'Localidad',
      etiqueta: `${centroStr || 'Centro de votación'} (Ubicación referencial aproximada)`,
      esAproximada: true,
    };
  } else if (municipioEncontrado) {
    // Si el municipio tiene coordenadas o usamos las del estado
    if (estadoEncontrado) {
      coords = {
        lat: estadoEncontrado.latitud,
        lng: estadoEncontrado.longitud,
        nivel: 'Municipio',
        etiqueta: `Mnp. ${municipioEncontrado.nombre}, ${estadoEncontrado.nombre} (Referencial municipal)`,
        esAproximada: true,
      };
    }
  } else if (estadoEncontrado) {
    coords = {
      lat: estadoEncontrado.latitud,
      lng: estadoEncontrado.longitud,
      nivel: 'Estado',
      etiqueta: `Estado ${estadoEncontrado.nombre} (Referencial estadal)`,
      esAproximada: true,
    };
  }

  // 5. Compilar Indicadores Censales Oficiales Verificables
  const indicadores: IndicadorTerritorialItem[] = [];

  // Indicadores de la Parroquia (si está identificada)
  if (parroquiaEncontrada) {
    if (parroquiaEncontrada.poblacion && parroquiaEncontrada.poblacion > 0) {
      indicadores.push({
        nombre: 'Población Censada de la Parroquia',
        valor: parroquiaEncontrada.poblacion.toLocaleString('es-VE'),
        unidad: 'habitantes',
        año: parroquiaEncontrada.poblacion_año || 2011,
        nivel: 'Parroquial',
        fuente: parroquiaEncontrada.poblacion_fuente || 'INE - Censo Nacional 2011',
        descripcion: `Población oficial de la Parroquia ${parroquiaEncontrada.nombre}.`,
      });
    }
    if (parroquiaEncontrada.capital) {
      indicadores.push({
        nombre: 'Cabecera Parroquial',
        valor: parroquiaEncontrada.capital,
        unidad: 'localidad',
        año: 2011,
        nivel: 'Parroquial',
        fuente: 'División Político-Territorial INE',
      });
    }
    if (parroquiaEncontrada.superficie_km2 && parroquiaEncontrada.superficie_km2 > 0) {
      indicadores.push({
        nombre: 'Superficie de la Parroquia',
        valor: parroquiaEncontrada.superficie_km2.toLocaleString('es-VE'),
        unidad: 'km²',
        año: 2011,
        nivel: 'Parroquial',
        fuente: 'Instituto Geográfico Simón Bolívar (IGVSB)',
      });
    }
  }

  // Indicadores del Municipio
  if (municipioEncontrado) {
    if (municipioEncontrado.poblacion && municipioEncontrado.poblacion > 0) {
      indicadores.push({
        nombre: 'Población Censada del Municipio',
        valor: municipioEncontrado.poblacion.toLocaleString('es-VE'),
        unidad: 'habitantes',
        año: municipioEncontrado.poblacion_año || 2011,
        nivel: 'Municipal',
        fuente: municipioEncontrado.poblacion_fuente || 'INE - Censo Nacional 2011',
        descripcion: `Población total del Municipio Autónomo ${municipioEncontrado.nombre}.`,
      });
    }

    indicadores.push({
      nombre: 'Capital del Municipio',
      valor: municipioEncontrado.capital,
      unidad: 'ciudad/localidad',
      año: 2011,
      nivel: 'Municipal',
      fuente: 'Ley de División Político Territorial',
    });

    indicadores.push({
      nombre: 'Parroquias que Integran el Municipio',
      valor: municipioEncontrado.parroquias.length,
      unidad: 'parroquias',
      año: 2011,
      nivel: 'Municipal',
      fuente: 'INE / CNE',
    });

    if (municipioEncontrado.superficie_km2 && municipioEncontrado.superficie_km2 > 0) {
      indicadores.push({
        nombre: 'Superficie Municipal',
        valor: municipioEncontrado.superficie_km2.toLocaleString('es-VE'),
        unidad: 'km²',
        año: 2011,
        nivel: 'Municipal',
        fuente: 'IGVSB',
      });

      if (municipioEncontrado.poblacion > 0) {
        const densMun = Math.round((municipioEncontrado.poblacion / municipioEncontrado.superficie_km2) * 10) / 10;
        indicadores.push({
          nombre: 'Densidad Demográfica Municipal',
          valor: densMun.toLocaleString('es-VE'),
          unidad: 'hab/km²',
          año: 2011,
          nivel: 'Municipal',
          fuente: 'Cálculo derivado INE / IGVSB',
        });
      }
    }
  }

  // Indicadores del Estado
  if (estadoEncontrado) {
    if (estadoEncontrado.poblacion_censo_2011 && estadoEncontrado.poblacion_censo_2011 > 0) {
      indicadores.push({
        nombre: 'Población Censada del Estado',
        valor: estadoEncontrado.poblacion_censo_2011.toLocaleString('es-VE'),
        unidad: 'habitantes',
        año: estadoEncontrado.poblacion_año || 2011,
        nivel: 'Estadal',
        fuente: estadoEncontrado.poblacion_fuente || 'INE - Censo Nacional 2011',
        descripcion: `Total de habitantes censados en el Estado ${estadoEncontrado.nombre}.`,
      });
    }

    if (estadoEncontrado.superficie_km2 && estadoEncontrado.superficie_km2 > 0) {
      indicadores.push({
        nombre: 'Superficie Territorial del Estado',
        valor: estadoEncontrado.superficie_km2.toLocaleString('es-VE'),
        unidad: 'km²',
        año: 2011,
        nivel: 'Estadal',
        fuente: 'Instituto Geográfico de Venezuela Simón Bolívar (IGVSB)',
      });

      if (estadoEncontrado.poblacion_censo_2011 > 0) {
        const densEst = Math.round((estadoEncontrado.poblacion_censo_2011 / estadoEncontrado.superficie_km2) * 10) / 10;
        indicadores.push({
          nombre: 'Densidad Poblacional Estadal',
          valor: densEst.toLocaleString('es-VE'),
          unidad: 'hab/km²',
          año: 2011,
          nivel: 'Estadal',
          fuente: 'Cálculo derivado INE / IGVSB',
        });
      }
    }

    indicadores.push({
      nombre: 'Capital Estadal',
      valor: estadoEncontrado.capital,
      unidad: 'sede de gobierno',
      año: 2011,
      nivel: 'Estadal',
      fuente: 'Constitución Estadal',
    });

    indicadores.push({
      nombre: 'Total de Municipios del Estado',
      valor: estadoEncontrado.total_municipios,
      unidad: 'municipios',
      año: 2011,
      nivel: 'Estadal',
      fuente: 'INE / IGVSB',
    });
  }

  const advertenciaPrivacidad =
    'AVISO DE RIGOR TERRITORIAL Y PRIVACIDAD: Los datos geográficos presentados corresponden estrictamente a la circunscripción electoral y a la división político-territorial oficial. En ningún caso representan el domicilio privado, residencia personal ni ubicación en tiempo real del titular del documento.';

  return {
    pais: 'República Bolivariana de Venezuela',
    estado: estadoEncontrado,
    municipio: municipioEncontrado,
    parroquia: parroquiaEncontrada,
    nombreEstadoRegistrado: estadoStr || (estadoEncontrado ? estadoEncontrado.nombre : 'No especificado'),
    nombreMunicipioRegistrado: munStr || (municipioEncontrado ? municipioEncontrado.nombre : 'No especificado'),
    nombreParroquiaRegistrado: pqStr || (parroquiaEncontrada ? parroquiaEncontrada.nombre : 'No provista en el registro'),
    centroVotacionOLocalidad: centroStr || 'Ubicación referencial de circunscripción',
    advertenciaPrivacidad,
    coordenadasReferenciales: coords,
    indicadores,
    correspondenciaEncontrada: !!(estadoEncontrado || municipioEncontrado || parroquiaEncontrada),
  };
}
