/**
 * Servicio de Herramientas Recientes, Más Usadas y Accesos Rápidos Personalizables para A MANO.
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
const MAX_RECIENTES = 12;

const KEY_ACCESOS_RAPIDOS = 'amano_accesos_rapidos_v1';
const EVENT_ACCESOS_RAPIDOS = 'amano:accesos-rapidos-actualizados';

export const ACCESOS_RAPIDOS_POR_DEFECTO: string[] = [
  'com-nutricion',
  'fin-bcv',
  'calc-cientifica',
  'fin-pagomovil',
  'ubi-emergencias',
];

export interface RegistroReciente {
  toolId: string;
  usadoEn: string;
  usos?: number;
}

function emitirCambioRecientes() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_RECIENTES));
  }
}

function emitirCambioAccesosRapidos() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_ACCESOS_RAPIDOS));
  }
}

function leerRegistrosRecientes(): RegistroReciente[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY_RECIENTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RegistroReciente[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is RegistroReciente =>
        Boolean(r && typeof r.toolId === 'string' && obtenerHerramientaPorId(r.toolId))
    );
  } catch {
    return [];
  }
}

export function obtenerIdsRecientes(): string[] {
  return leerRegistrosRecientes().map((r) => r.toolId);
}

export function obtenerHerramientasRecientes(): HerramientaAMano[] {
  return obtenerIdsRecientes()
    .map((id) => obtenerHerramientaPorId(id))
    .filter((h): h is HerramientaAMano => Boolean(h));
}

export function obtenerHerramientasMasUsadas(limite = 6): HerramientaAMano[] {
  const registros = leerRegistrosRecientes();
  if (registros.length === 0) return [];

  const ordenados = [...registros].sort((a, b) => {
    const usosDiff = (b.usos || 1) - (a.usos || 1);
    if (usosDiff !== 0) return usosDiff;
    return b.usadoEn.localeCompare(a.usadoEn);
  });

  return ordenados
    .map((r) => obtenerHerramientaPorId(r.toolId))
    .filter((h): h is HerramientaAMano => Boolean(h))
    .slice(0, limite);
}

export function registrarUsoHerramientaPorId(toolId: string): void {
  if (typeof window === 'undefined') return;
  if (!obtenerHerramientaPorId(toolId)) return;

  try {
    const actuales = leerRegistrosRecientes();
    const previo = actuales.find((r) => r.toolId === toolId);
    const restantes = actuales.filter((r) => r.toolId !== toolId);
    const siguientes: RegistroReciente[] = [
      {
        toolId,
        usadoEn: new Date().toISOString(),
        usos: (previo?.usos || 0) + 1,
      },
      ...restantes.slice(0, MAX_RECIENTES - 1),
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

// --- Accesos Rápidos Personalizables ---
export function obtenerAccesosRapidosIds(): string[] {
  if (typeof window === 'undefined') return ACCESOS_RAPIDOS_POR_DEFECTO;
  try {
    const raw = window.localStorage.getItem(KEY_ACCESOS_RAPIDOS);
    if (!raw) return ACCESOS_RAPIDOS_POR_DEFECTO;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ACCESOS_RAPIDOS_POR_DEFECTO;
    const validos = parsed.filter(
      (id): id is string => typeof id === 'string' && Boolean(obtenerHerramientaPorId(id))
    );
    return validos.length > 0 ? validos.slice(0, 8) : ACCESOS_RAPIDOS_POR_DEFECTO;
  } catch {
    return ACCESOS_RAPIDOS_POR_DEFECTO;
  }
}

export function guardarAccesosRapidosIds(ids: string[]): string[] {
  const unicos = Array.from(new Set(ids))
    .filter((id) => Boolean(obtenerHerramientaPorId(id)))
    .slice(0, 8);
  const finales = unicos.length > 0 ? unicos : ACCESOS_RAPIDOS_POR_DEFECTO;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KEY_ACCESOS_RAPIDOS, JSON.stringify(finales));
      emitirCambioAccesosRapidos();
    } catch {
      // ignorar
    }
  }
  return finales;
}

export function moverAccesoRapido(toolId: string, direccion: 'subir' | 'bajar'): string[] {
  const actuales = [...obtenerAccesosRapidosIds()];
  const index = actuales.indexOf(toolId);
  if (index === -1) return actuales;

  const destino = direccion === 'subir' ? index - 1 : index + 1;
  if (destino < 0 || destino >= actuales.length) return actuales;

  const [item] = actuales.splice(index, 1);
  actuales.splice(destino, 0, item);
  return guardarAccesosRapidosIds(actuales);
}

export function restablecerAccesosRapidos(): string[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(KEY_ACCESOS_RAPIDOS);
      emitirCambioAccesosRapidos();
    } catch {
      // ignorar
    }
  }
  return ACCESOS_RAPIDOS_POR_DEFECTO;
}

export function suscribirAccesosRapidos(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(EVENT_ACCESOS_RAPIDOS, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_ACCESOS_RAPIDOS, handler);
    window.removeEventListener('storage', handler);
  };
}
