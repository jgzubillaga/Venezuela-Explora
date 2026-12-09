/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Configuración central de características y módulos de Venezuela Explora.
 * Permite controlar la visibilidad de los módulos en la interfaz pública sin
 * eliminar componentes, servicios, rutas o adaptadores técnicos.
 */

export const FEATURE_FLAGS = {
  // Módulos Visibles y Plenamente Activos
  ORIENTACION_IVA: true,
  COMPARADOR_PRECIOS: true,
  TASAS_BCV: true,
  CONSULTA_CEDULAS: true,
  VALIDADOR_RIF: true,
  EXPLORADOR_TERRITORIAL: true,

  // Módulos en Espera (Ocultos de la interfaz pública conforme a la directriz)
  // Todo el código, endpoints y adaptadores se conservan intactos en el backend y frontend.
  CALENDARIO_SENIAT: false,
  ARANCEL_ADUANAS: false,
  EL_RENGLON: false,
  COTIZAVE: false,
  DATOSVE: false,
} as const;

export type FeatureKey = keyof typeof FEATURE_FLAGS;
