/**
 * Herramienta Personal: Notas y Tareas Rápidas (Módulo 6: Organización A MANO)
 * - 100% local (localStorage), instantánea y sin registro.
 * - Búsqueda y filtros en tiempo real mientras escribes.
 * - Gestos táctiles (deslizar derecha para completar, izquierda para borrar) y edición rápida en 1 toque.
 * - Notificaciones Toast con opción de Deshacer al eliminar tareas o notas.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  FileText,
  Flag,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { EmptyState, PageHeader } from '../../components/ui/DesignSystem';
import { SwipeableRow } from '../../components/ui/SwipeableRow';
import { mostrarToast } from '../../components/ui/ToastProvider';

interface TareaLocal {
  id: string;
  texto: string;
  hecha: boolean;
  prioridad: 'normal' | 'alta';
  creadaEn: string;
}

interface NotaLocal {
  id: string;
  titulo: string;
  contenido: string;
  actualizadaEn: string;
}

const KEY_TAREAS = 'amano_tareas_v1';
const KEY_NOTAS = 'amano_notas_v1';

const PLANTILLAS_RAPIDAS: Array<{ label: string; items: string[] }> = [
  {
    label: 'Pendientes del día',
    items: ['Revisar pagos y vencimientos', 'Responder mensajes pendientes', 'Organizar agenda de mañana'],
  },
  {
    label: 'Pagar servicios',
    items: ['Pagar internet / telefonía', 'Pagar electricidad / agua', 'Revisar condominio'],
  },
  {
    label: 'Antes de salir',
    items: ['Cédula y licencia a mano', 'Revisar cauchos y gasolina', 'Cargar batería externa'],
  },
];

export const NotasTareasView: React.FC = () => {
  const [seccion, setSeccion] = useState<'tareas' | 'notas'>('tareas');

  // --- TAREAS ---
  const [tareas, setTareas] = useState<TareaLocal[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(KEY_TAREAS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [nuevaTarea, setNuevaTarea] = useState('');
  const [prioridadNueva, setPrioridadNueva] = useState<'normal' | 'alta'>('normal');
  const [filtroTareas, setFiltroTareas] = useState<'todas' | 'pendientes' | 'hechas' | 'alta'>('todas');
  const [busquedaTareas, setBusquedaTareas] = useState('');
  const [editandoTareaId, setEditandoTareaId] = useState<string | null>(null);
  const [textoEdicionTarea, setTextoEdicionTarea] = useState('');

  // --- NOTAS ---
  const [notas, setNotas] = useState<NotaLocal[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(KEY_NOTAS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [tituloNota, setTituloNota] = useState('');
  const [contenidoNota, setContenidoNota] = useState('');
  const [busquedaNotas, setBusquedaNotas] = useState('');
  const [editandoNotaId, setEditandoNotaId] = useState<string | null>(null);
  const [tituloEdicionNota, setTituloEdicionNota] = useState('');
  const [contenidoEdicionNota, setContenidoEdicionNota] = useState('');

  const inputTareaRef = useRef<HTMLInputElement>(null);
  const inputNotaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY_TAREAS, JSON.stringify(tareas));
    } catch {
      // ignorar
    }
  }, [tareas]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY_NOTAS, JSON.stringify(notas));
    } catch {
      // ignorar
    }
  }, [notas]);

  const agregarTarea = (e: React.FormEvent) => {
    e.preventDefault();
    const limpio = nuevaTarea.trim();
    if (!limpio) return;
    setTareas((prev) => [
      {
        id: `t-${Date.now()}`,
        texto: limpio,
        hecha: false,
        prioridad: prioridadNueva,
        creadaEn: new Date().toISOString(),
      },
      ...prev,
    ]);
    setNuevaTarea('');
    setPrioridadNueva('normal');
    mostrarToast('Tarea agregada');
  };

  const toggleTarea = (id: string) => {
    const objetivo = tareas.find((x) => x.id === id);
    if (!objetivo) return;
    const nuevoEstado = !objetivo.hecha;
    setTareas((prev) => prev.map((x) => (x.id === id ? { ...x, hecha: nuevoEstado } : x)));
    if (nuevoEstado) {
      mostrarToast({
        mensaje: `Completada: ${objetivo.texto}`,
        tipo: 'exito',
        duracionMs: 2400,
      });
    }
  };

  const guardarEdicionTarea = (id: string) => {
    const limpio = textoEdicionTarea.trim();
    if (!limpio) {
      setEditandoTareaId(null);
      return;
    }
    setTareas((prev) => prev.map((x) => (x.id === id ? { ...x, texto: limpio } : x)));
    setEditandoTareaId(null);
    mostrarToast('Tarea actualizada');
  };

  const eliminarTareaConDeshacer = (id: string) => {
    const indice = tareas.findIndex((x) => x.id === id);
    if (indice === -1) return;
    const eliminada = tareas[indice];
    setTareas((prev) => prev.filter((x) => x.id !== id));
    mostrarToast({
      mensaje: `Tarea «${eliminada.texto}» eliminada`,
      tipo: 'alerta',
      deshacer: () => {
        setTareas((prev) => {
          if (prev.some((x) => x.id === eliminada.id)) return prev;
          const pos = Math.min(indice, prev.length);
          return [...prev.slice(0, pos), eliminada, ...prev.slice(pos)];
        });
        mostrarToast('Tarea restaurada');
      },
    });
  };

  const limpiarCompletadas = () => {
    const completadas = tareas.filter((t) => t.hecha);
    if (completadas.length === 0) return;
    const respaldo = [...tareas];
    setTareas((prev) => prev.filter((t) => !t.hecha));
    mostrarToast({
      mensaje: `${completadas.length} ${completadas.length === 1 ? 'tarea completada eliminada' : 'tareas completadas eliminadas'}`,
      tipo: 'alerta',
      deshacer: () => {
        setTareas(respaldo);
        mostrarToast('Tareas restauradas');
      },
    });
  };

  const aplicarPlantilla = (items: string[], nombre: string) => {
    let agregadas = 0;
    setTareas((prev) => {
      const existentes = new Set(prev.map((x) => x.texto.toLowerCase().trim()));
      const nuevos: TareaLocal[] = items
        .filter((txt) => !existentes.has(txt.toLowerCase().trim()))
        .map((txt, idx) => ({
          id: `t-${Date.now()}-${idx}`,
          texto: txt,
          hecha: false,
          prioridad: 'normal',
          creadaEn: new Date().toISOString(),
        }));
      agregadas = nuevos.length;
      return [...nuevos, ...prev];
    });
    mostrarToast(
      agregadas > 0
        ? `Plantilla «${nombre}» añadida a tus tareas`
        : `Los pendientes de «${nombre}» ya estaban en tu lista`
    );
  };

  const agregarNota = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloNota.trim() && !contenidoNota.trim()) return;
    setNotas((prev) => [
      {
        id: `n-${Date.now()}`,
        titulo: tituloNota.trim() || 'Nota sin título',
        contenido: contenidoNota.trim(),
        actualizadaEn: new Date().toISOString(),
      },
      ...prev,
    ]);
    setTituloNota('');
    setContenidoNota('');
    mostrarToast('Nota guardada en tu dispositivo');
  };

  const guardarEdicionNota = (id: string) => {
    const tit = tituloEdicionNota.trim() || 'Nota sin título';
    const cont = contenidoEdicionNota.trim();
    setNotas((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, titulo: tit, contenido: cont, actualizadaEn: new Date().toISOString() } : n
      )
    );
    setEditandoNotaId(null);
    mostrarToast('Nota actualizada');
  };

  const eliminarNotaConDeshacer = (id: string) => {
    const indice = notas.findIndex((x) => x.id === id);
    if (indice === -1) return;
    const eliminada = notas[indice];
    setNotas((prev) => prev.filter((x) => x.id !== id));
    mostrarToast({
      mensaje: `Nota «${eliminada.titulo}» eliminada`,
      tipo: 'alerta',
      deshacer: () => {
        setNotas((prev) => {
          if (prev.some((x) => x.id === eliminada.id)) return prev;
          const pos = Math.min(indice, prev.length);
          return [...prev.slice(0, pos), eliminada, ...prev.slice(pos)];
        });
        mostrarToast('Nota restaurada');
      },
    });
  };

  const tareasFiltradas = useMemo(() => {
    const q = busquedaTareas.trim().toLowerCase();
    return tareas.filter((t) => {
      if (filtroTareas === 'pendientes' && t.hecha) return false;
      if (filtroTareas === 'hechas' && !t.hecha) return false;
      if (filtroTareas === 'alta' && (t.prioridad !== 'alta' || t.hecha)) return false;
      if (q && !t.texto.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tareas, filtroTareas, busquedaTareas]);

  const notasFiltradas = useMemo(() => {
    const q = busquedaNotas.trim().toLowerCase();
    if (!q) return notas;
    return notas.filter(
      (n) => n.titulo.toLowerCase().includes(q) || n.contenido.toLowerCase().includes(q)
    );
  }, [notas, busquedaNotas]);

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Notas y Tareas Rápidas"
        descripcion="Organiza pendientes y apuntes en tu dispositivo. Toca para editar o desliza una tarea para completarla o borrarla."
        herramientaId="org-notas"
        estadisticas={[
          { valor: tareas.filter((t) => !t.hecha).length, etiqueta: 'tareas pendientes', acento: true },
          { valor: notas.length, etiqueta: 'notas guardadas' },
        ]}
      />

      {/* Selector de sección */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSeccion('tareas')}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-bold border flex items-center gap-2 transition ${
            seccion === 'tareas'
              ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
              : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>Tareas ({tareas.filter((t) => !t.hecha).length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSeccion('notas')}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-bold border flex items-center gap-2 transition ${
            seccion === 'notas'
              ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
              : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Notas ({notas.length})</span>
        </button>
      </div>

      {seccion === 'tareas' && (
        <div className="space-y-4">
          {/* Agregar tarea en 1 paso + plantillas 1 toque */}
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3">
            <form onSubmit={agregarTarea} className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={inputTareaRef}
                type="text"
                value={nuevaTarea}
                onChange={(e) => setNuevaTarea(e.target.value)}
                placeholder="Escribe un pendiente (ej. Pagar servicio, renovar licencia)..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <button
                type="button"
                onClick={() =>
                  setPrioridadNueva((p) => (p === 'alta' ? 'normal' : 'alta'))
                }
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  prioridadNueva === 'alta'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-[#F1F5F9] dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]'
                }`}
                aria-pressed={prioridadNueva === 'alta'}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{prioridadNueva === 'alta' ? 'Alta prioridad' : 'Normal'}</span>
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F1F5F9] dark:border-[#334155]">
              <span className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] inline-flex items-center gap-1 mr-0.5">
                <Sparkles className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Plantillas 1 toque:</span>
              </span>
              {PLANTILLAS_RAPIDAS.map((pl) => (
                <button
                  key={pl.label}
                  type="button"
                  onClick={() => aplicarPlantilla(pl.items, pl.label)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  + {pl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Buscador instantáneo + filtros en tiempo real */}
          {tareas.length > 0 && (
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={busquedaTareas}
                  onChange={(e) => setBusquedaTareas(e.target.value)}
                  placeholder="Filtrar tareas al instante..."
                  className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {busquedaTareas && (
                  <button
                    type="button"
                    onClick={() => setBusquedaTareas('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A]"
                    aria-label="Limpiar búsqueda de tareas"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'todas', label: 'Todas' },
                      { id: 'pendientes', label: 'Pendientes' },
                      { id: 'alta', label: 'Alta prioridad' },
                      { id: 'hechas', label: 'Hechas' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFiltroTareas(f.id)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border ${
                        filtroTareas === f.id
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#334155]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {tareas.some((t) => t.hecha) && (
                  <button
                    type="button"
                    onClick={limpiarCompletadas}
                    className="text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline px-1"
                  >
                    Limpiar completadas
                  </button>
                )}
              </div>
            </div>
          )}

          {tareasFiltradas.length === 0 ? (
            tareas.length === 0 ? (
              <EmptyState
                icono={CheckSquare}
                variante="crear"
                titulo="Tu lista de tareas está vacía"
                descripcion="Crea tu primer pendiente o carga una plantilla rápida para empezar a organizarte al instante."
                etiquetaAccion="Agregar primera tarea"
                onAccion={() => {
                  inputTareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  inputTareaRef.current?.focus();
                }}
                accionSecundaria={{
                  etiqueta: 'Usar plantilla del día',
                  onClick: () =>
                    aplicarPlantilla(PLANTILLAS_RAPIDAS[0].items, PLANTILLAS_RAPIDAS[0].label),
                }}
              />
            ) : (
              <EmptyState
                icono={CheckSquare}
                variante="buscar"
                titulo="Sin tareas que coincidan"
                descripcion="No hay tareas que coincidan con tu búsqueda o filtro actual."
                etiquetaAccion="Mostrar todas las tareas"
                onAccion={() => {
                  setFiltroTareas('todas');
                  setBusquedaTareas('');
                }}
              />
            )
          ) : (
            <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] divide-y divide-[#F1F5F9] dark:divide-[#334155] overflow-hidden">
              {tareasFiltradas.map((t) => {
                const editando = editandoTareaId === t.id;
                return (
                  <SwipeableRow
                    key={t.id}
                    onSwipeRight={editando ? undefined : () => toggleTarea(t.id)}
                    onSwipeLeft={editando ? undefined : () => eliminarTareaConDeshacer(t.id)}
                    etiquetaDerecha={t.hecha ? 'Reabrir' : 'Listo'}
                    etiquetaIzquierda="Eliminar"
                  >
                    <div className="p-3.5 flex items-center justify-between gap-2.5 amano-card-enter">
                      {editando ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            guardarEdicionTarea(t.id);
                          }}
                          className="flex items-center gap-2 flex-1"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={textoEdicionTarea}
                            onChange={(e) => setTextoEdicionTarea(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditandoTareaId(null);
                            }}
                            className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#2563EB] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                          <button
                            type="submit"
                            className="min-h-[40px] px-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-black"
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditandoTareaId(null)}
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center"
                            aria-label="Cancelar edición"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleTarea(t.id)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left py-0.5"
                          >
                            <span
                              className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                                t.hecha
                                  ? 'bg-[#2563EB] border-[#2563EB] text-white amano-check-pop'
                                  : 'border-[#C7C1AE] dark:border-[#4C6552]'
                              }`}
                            >
                              {t.hecha && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-bold transition-colors ${
                                  t.hecha
                                    ? 'line-through text-[#475569]/60 dark:text-[#B6C3B3]/50'
                                    : 'text-[#0F172A] dark:text-[#F8FAFC]'
                                }`}
                              >
                                {t.texto}
                              </div>
                              {t.prioridad === 'alta' && !t.hecha && (
                                <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                                  Prioridad alta
                                </div>
                              )}
                            </div>
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditandoTareaId(t.id);
                                setTextoEdicionTarea(t.texto);
                              }}
                              className="min-h-[38px] min-w-[38px] rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#223528] flex items-center justify-center"
                              aria-label={`Editar tarea ${t.texto}`}
                              title="Editar rápido"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nuevaPrio = t.prioridad === 'alta' ? 'normal' : 'alta';
                                setTareas((prev) =>
                                  prev.map((x) =>
                                    x.id === t.id ? { ...x, prioridad: nuevaPrio } : x
                                  )
                                );
                                mostrarToast({
                                  mensaje:
                                    nuevaPrio === 'alta'
                                      ? 'Marcada como prioridad alta'
                                      : 'Prioridad normal',
                                  tipo: 'info',
                                  duracionMs: 2000,
                                });
                              }}
                              className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center ${
                                t.prioridad === 'alta'
                                  ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
                                  : 'text-[#475569]/50 dark:text-[#B6C3B3]/50 hover:text-[#2563EB]'
                              }`}
                              aria-label="Alternar prioridad alta"
                              title={t.prioridad === 'alta' ? 'Quitar prioridad alta' : 'Marcar prioridad alta'}
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => eliminarTareaConDeshacer(t.id)}
                              className="min-h-[38px] min-w-[38px] rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:text-rose-600 flex items-center justify-center"
                              aria-label="Eliminar tarea"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </SwipeableRow>
                );
              })}
            </div>
          )}
        </div>
      )}

      {seccion === 'notas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={agregarNota}
            className="lg:col-span-5 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">Nueva nota rápida</h3>
            <input
              ref={inputNotaRef}
              type="text"
              value={tituloNota}
              onChange={(e) => setTituloNota(e.target.value)}
              placeholder="Título breve..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <textarea
              rows={5}
              value={contenidoNota}
              onChange={(e) => setContenidoNota(e.target.value)}
              placeholder="Escribe datos, teléfonos, ideas o apuntes..."
              className="w-full p-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC] resize-y"
            />
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Guardar nota</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {/* Buscador en tiempo real de notas */}
            {notas.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={busquedaNotas}
                  onChange={(e) => setBusquedaNotas(e.target.value)}
                  placeholder="Buscar en tus notas al instante..."
                  className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {busquedaNotas && (
                  <button
                    type="button"
                    onClick={() => setBusquedaNotas('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#CBD5E1]"
                    aria-label="Limpiar búsqueda de notas"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {notasFiltradas.length === 0 ? (
              notas.length === 0 ? (
                <EmptyState
                  icono={FileText}
                  variante="crear"
                  titulo="Aún no tienes notas guardadas"
                  descripcion="Guarda apuntes, teléfonos o ideas de forma privada en tu dispositivo sin necesidad de conexión."
                  etiquetaAccion="Crear primera nota"
                  onAccion={() => {
                    inputNotaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    inputNotaRef.current?.focus();
                  }}
                />
              ) : (
                <EmptyState
                  icono={FileText}
                  variante="buscar"
                  titulo="Sin notas que coincidan"
                  descripcion="Prueba con otra palabra clave."
                  etiquetaAccion="Ver todas las notas"
                  onAccion={() => setBusquedaNotas('')}
                />
              )
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {notasFiltradas.map((n) => {
                  const editando = editandoNotaId === n.id;
                  return (
                    <article
                      key={n.id}
                      className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 flex flex-col justify-between gap-3 amano-card-enter"
                    >
                      {editando ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            guardarEdicionNota(n.id);
                          }}
                          className="space-y-2.5"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={tituloEdicionNota}
                            onChange={(e) => setTituloEdicionNota(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#2563EB] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                          <textarea
                            rows={4}
                            value={contenidoEdicionNota}
                            onChange={(e) => setContenidoEdicionNota(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditandoNotaId(null)}
                              className="min-h-[36px] px-3 rounded-lg bg-[#F1F5F9] dark:bg-[#0F172A] text-xs font-bold text-[#475569] dark:text-[#CBD5E1]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="min-h-[36px] px-3 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-xs font-black text-white"
                            >
                              Guardar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="space-y-1.5">
                            <h4 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                              {n.titulo}
                            </h4>
                            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] whitespace-pre-wrap leading-relaxed">
                              {n.contenido}
                            </p>
                          </div>
                          <div className="pt-2.5 border-t border-[#F1F5F9] dark:border-[#334155] flex items-center justify-between text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                            <span>{new Date(n.actualizadaEn).toLocaleDateString('es-VE')}</span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditandoNotaId(n.id);
                                  setTituloEdicionNota(n.titulo);
                                  setContenidoEdicionNota(n.contenido);
                                }}
                                className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A] flex items-center justify-center"
                                aria-label="Editar nota"
                                title="Editar nota"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(`${n.titulo}\n${n.contenido}`);
                                    mostrarToast('Nota copiada al portapapeles');
                                  } catch {
                                    // ignorar
                                  }
                                }}
                                className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A] flex items-center justify-center"
                                aria-label="Copiar nota"
                                title="Copiar nota"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => eliminarNotaConDeshacer(n.id)}
                                className="min-h-[34px] min-w-[34px] rounded-lg hover:text-rose-600 flex items-center justify-center"
                                aria-label="Eliminar nota"
                                title="Eliminar nota"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
