/**
 * Servicio de Herramientas Recientes (LRU) y Favoritos rápidos para A MANO.
 * Persiste localmente en localStorage sin requerir registro ni cuenta.
 */

import {
  HERRAMIENTAS_AMANO,
  HerramientaAMano,
  encontrarHerramientaPorRuta,
  obtenerHerramientaPorId,
  VistaActiva,
} from '../config/toolRegistry';

const KEY_RECIENTES = 'amano_recientes_v1';
const EVENT_RECIENTES = 'amano:recientes-actualizados';
const MAX_RECIENTES = 6;

export interface RegistroReciente {
  toolId: string;
  usadoEn: string;
}

function emitirCambioRecientes() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_RECIENTES));
  }
}

export function obtenerIdsRecientes(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY_RECIENTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RegistroReciente[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((r) => r?.toolId)
      .filter((id): id is string => typeof id === 'string' && Boolean(obtenerHerramientaPorId(id)));
  } catch {
    return [];
  }
}

export function obtenerHerramientasRecientes(): HerramientaAMano[] {
  return obtenerIdsRecientes()
    .map((id) => obtenerHerramientaPorId(id))
    .filter((h): h is HerramientaAMano => Boolean(h));
}

export function registrarUsoHerramientaPorId(toolId: string): void {
  if (typeof window === 'undefined') return;
  if (!obtenerHerramientaPorId(toolId)) return;

  try {
    const actuales = obtenerIdsRecientes().filter((id) => id !== toolId);
    const siguientes: RegistroReciente[] = [
      { toolId, usadoEn: new Date().toISOString() },
      ...actuales.slice(0, MAX_RECIENTES - 1).map((id) => ({
        toolId: id,
        usadoEn: new Date().toISOString(),
      })),
    ];
    window.localStorage.setItem(KEY_RECIENTES, JSON.stringify(siguientes));
    emitirCambioRecientes();
  } catch {
    // ignorar si localStorage no está disponible
  }
}

export function registrarUsoPorRuta(vista: VistaActiva, query?: string): void {
  if (vista === 'inicio' || vista === 'modulo' || vista === 'cuenta') return;
  const tool = encontrarHerramientaPorRuta(vista, query);
  if (tool) {
    registrarUsoHerramientaPorId(tool.id);
  }
}

export function limpiarRecientes(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEY_RECIENTES);
    emitirCambioRecientes();
  } catch {
    // ignorar
  }
}

export function suscribirRecientes(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(EVENT_RECIENTES, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_RECIENTES, handler);
    window.removeEventListener('storage', handler);
  };
}

export function obtenerSugeridasPorDefecto(): HerramientaAMano[] {
  return HERRAMIENTAS_AMANO.filter((h) => h.destacadaInicio).slice(0, 6);
}
