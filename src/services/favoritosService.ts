/**
 * Servicio centralizado de Favoritos y Caché Offline para Venezuela Explora.
 * Persiste en localStorage y sincroniza cambios entre componentes mediante CustomEvent.
 */

export type TipoFavorito =
  | 'estado'
  | 'municipio'
  | 'tramite'
  | 'emergencia'
  | 'calendario'
  | 'vuelto'
  | 'herramienta';

export interface ItemFavorito {
  id: string;
  tipo: TipoFavorito;
  titulo: string;
  subtitulo: string;
  rutaHash: string;
  nota?: string;
  guardadoEn: string;
}

export interface SnapshotTasasOffline {
  usdBcv: number;
  eurBcv: number;
  usdtP2p: number;
  fechaActualizacion: string;
  fuenteBcv: string;
}

export interface RegistroVueltoReciente {
  id: string;
  fecha: string;
  totalUsd: number;
  tasaUsada: number;
  pagadoUsd: number;
  pagadoVes: number;
  igtfUsd: number;
  vueltoUsd: number;
  vueltoVes: number;
}

const KEY_FAVORITOS = 'vx_favoritos_v1';
const KEY_TASAS_OFFLINE = 'vx_tasas_offline_v1';
const KEY_TRAMITES_CHECKLIST = 'vx_tramites_checklist_v1';
const KEY_VUELTO_HISTORIAL = 'vx_vuelto_historial_v1';
const EVENT_FAVORITOS = 'vx:favoritos-actualizados';

function emitirCambioFavoritos() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_FAVORITOS));
  }
}

export function obtenerFavoritos(): ItemFavorito[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY_FAVORITOS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function esFavorito(id: string): boolean {
  return obtenerFavoritos().some((f) => f.id === id);
}

export function alternarFavorito(item: Omit<ItemFavorito, 'guardadoEn'>): boolean {
  const actuales = obtenerFavoritos();
  const existe = actuales.some((f) => f.id === item.id);
  const siguientes = existe
    ? actuales.filter((f) => f.id !== item.id)
    : [{ ...item, guardadoEn: new Date().toISOString() }, ...actuales];
  try {
    window.localStorage.setItem(KEY_FAVORITOS, JSON.stringify(siguientes));
  } catch {
    // ignorar cuota llena
  }
  emitirCambioFavoritos();
  return !existe;
}

export function eliminarFavorito(id: string): void {
  const siguientes = obtenerFavoritos().filter((f) => f.id !== id);
  try {
    window.localStorage.setItem(KEY_FAVORITOS, JSON.stringify(siguientes));
  } catch {
    // ignorar
  }
  emitirCambioFavoritos();
}

export function restaurarFavorito(item: ItemFavorito, indice?: number): void {
  const actuales = obtenerFavoritos().filter((f) => f.id !== item.id);
  const pos =
    typeof indice === 'number' && indice >= 0 && indice <= actuales.length ? indice : 0;
  const siguientes = [...actuales.slice(0, pos), item, ...actuales.slice(pos)];
  try {
    window.localStorage.setItem(KEY_FAVORITOS, JSON.stringify(siguientes));
  } catch {
    // ignorar
  }
  emitirCambioFavoritos();
}

export function actualizarNotaFavorito(id: string, nota: string): void {
  const siguientes = obtenerFavoritos().map((f) =>
    f.id === id ? { ...f, nota: nota.trim() || undefined } : f
  );
  try {
    window.localStorage.setItem(KEY_FAVORITOS, JSON.stringify(siguientes));
  } catch {
    // ignorar
  }
  emitirCambioFavoritos();
}

export function suscribirFavoritos(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(EVENT_FAVORITOS, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_FAVORITOS, handler);
    window.removeEventListener('storage', handler);
  };
}

// --- Snapshot de tasas para uso sin conexión ---
export function obtenerTasasOffline(): SnapshotTasasOffline | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY_TASAS_OFFLINE);
    if (!raw) return null;
    return JSON.parse(raw) as SnapshotTasasOffline;
  } catch {
    return null;
  }
}

export function guardarTasasOffline(snapshot: SnapshotTasasOffline): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY_TASAS_OFFLINE, JSON.stringify(snapshot));
  } catch {
    // ignorar
  }
}

// --- Checklist de trámites ---
export function obtenerChecklistsTramites(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(KEY_TRAMITES_CHECKLIST);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function guardarChecklistsTramites(data: Record<string, string[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY_TRAMITES_CHECKLIST, JSON.stringify(data));
  } catch {
    // ignorar
  }
}

// --- Historial reciente de calculadora de vuelto mixto ---
export function obtenerHistorialVuelto(): RegistroVueltoReciente[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY_VUELTO_HISTORIAL);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function agregarHistorialVuelto(registro: RegistroVueltoReciente): RegistroVueltoReciente[] {
  const actual = obtenerHistorialVuelto();
  const siguiente = [registro, ...actual].slice(0, 15);
  try {
    window.localStorage.setItem(KEY_VUELTO_HISTORIAL, JSON.stringify(siguiente));
  } catch {
    // ignorar
  }
  return siguiente;
}

export function limpiarHistorialVuelto(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEY_VUELTO_HISTORIAL);
  } catch {
    // ignorar
  }
}

export function exportarRespaldoLocal(): string {
  return JSON.stringify(
    {
      version: 1,
      exportadoEn: new Date().toISOString(),
      favoritos: obtenerFavoritos(),
      checklistsTramites: obtenerChecklistsTramites(),
      tasasOffline: obtenerTasasOffline(),
      historialVuelto: obtenerHistorialVuelto(),
    },
    null,
    2
  );
}

export function importarRespaldoLocal(jsonTexto: string): { ok: boolean; mensaje: string } {
  try {
    const parsed = JSON.parse(jsonTexto);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, mensaje: 'Formato de respaldo inválido.' };
    }
    if (Array.isArray(parsed.favoritos)) {
      window.localStorage.setItem(KEY_FAVORITOS, JSON.stringify(parsed.favoritos));
    }
    if (parsed.checklistsTramites && typeof parsed.checklistsTramites === 'object') {
      window.localStorage.setItem(KEY_TRAMITES_CHECKLIST, JSON.stringify(parsed.checklistsTramites));
    }
    if (parsed.tasasOffline && typeof parsed.tasasOffline === 'object') {
      window.localStorage.setItem(KEY_TASAS_OFFLINE, JSON.stringify(parsed.tasasOffline));
    }
    if (Array.isArray(parsed.historialVuelto)) {
      window.localStorage.setItem(KEY_VUELTO_HISTORIAL, JSON.stringify(parsed.historialVuelto));
    }
    emitirCambioFavoritos();
    return { ok: true, mensaje: 'Respaldo restaurado correctamente.' };
  } catch {
    return { ok: false, mensaje: 'No se pudo leer el archivo JSON de respaldo.' };
  }
}

export function calcularUsoAlmacenamientoLocalKb(): number {
  if (typeof window === 'undefined') return 0;
  try {
    let bytes = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      const v = window.localStorage.getItem(k) || '';
      bytes += (k.length + v.length) * 2;
    }
    return Math.round((bytes / 1024) * 10) / 10;
  } catch {
    return 0;
  }
}
