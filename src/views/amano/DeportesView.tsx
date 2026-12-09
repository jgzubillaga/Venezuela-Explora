/**
 * Módulo 1: Deportes A MANO
 * - Marcadores en vivo reales (Fútbol internacional, MLB, NBA vía proxy ESPN cacheado)
 * - Cronómetro deportivo de alta precisión con registro de vueltas (splits)
 * - Temporizador HIIT / Tabata configurable con alertas sonoras Web Audio
 * - Calculadora de ritmo running (pace min/km, km/h y proyección 5K–42K)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Dumbbell,
  Flag,
  Flame,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Star,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EmptyState, FeedbackNotice, PageHeader, SkeletonCardGrid } from '../../components/ui/DesignSystem';

type TabDeportes = 'marcadores' | 'cronometro' | 'hiit' | 'ritmo';

interface EquipoMarcador {
  nombre: string;
  sigla: string;
  marcador: string;
  logo: string | null;
  ganador: boolean;
  record: string | null;
}

interface EventoDeportivo {
  id: string;
  liga: string;
  ligaNombre: string;
  disciplina: 'futbol' | 'beisbol' | 'baloncesto';
  nombre: string;
  fechaIso: string | null;
  estado: 'en_vivo' | 'finalizado' | 'programado';
  estadoTexto: string;
  reloj: string;
  estadio: string | null;
  local: EquipoMarcador;
  visitante: EquipoMarcador;
}

interface LigaUiItem {
  id: string;
  label: string;
  sub: string;
  cat: 'Béisbol VE' | 'Baloncesto' | 'Fútbol' | 'Béisbol MLB';
  mesesActivos: number[]; // 1 = Ene ... 12 = Dic
  siemprePrimero?: boolean;
  prioridadBase: number;
}

const LIGAS_BASE: LigaUiItem[] = [
  {
    id: 'lvbp',
    label: 'LVBP Venezuela',
    sub: 'Béisbol VE',
    cat: 'Béisbol VE',
    mesesActivos: [10, 11, 12, 1, 2],
    siemprePrimero: true,
    prioridadBase: 0,
  },
  {
    id: 'nba',
    label: 'NBA',
    sub: 'Baloncesto',
    cat: 'Baloncesto',
    mesesActivos: [10, 11, 12, 1, 2, 3, 4, 5, 6],
    prioridadBase: 1,
  },
  {
    id: 'laliga',
    label: 'LaLiga',
    sub: 'Fútbol',
    cat: 'Fútbol',
    mesesActivos: [8, 9, 10, 11, 12, 1, 2, 3, 4, 5],
    prioridadBase: 2,
  },
  {
    id: 'premier',
    label: 'Premier',
    sub: 'Fútbol',
    cat: 'Fútbol',
    mesesActivos: [8, 9, 10, 11, 12, 1, 2, 3, 4, 5],
    prioridadBase: 3,
  },
  {
    id: 'champions',
    label: 'Champions',
    sub: 'Fútbol',
    cat: 'Fútbol',
    mesesActivos: [9, 10, 11, 12, 1, 2, 3, 4, 5],
    prioridadBase: 4,
  },
  {
    id: 'seriea',
    label: 'Serie A',
    sub: 'Fútbol',
    cat: 'Fútbol',
    mesesActivos: [8, 9, 10, 11, 12, 1, 2, 3, 4, 5],
    prioridadBase: 5,
  },
  {
    id: 'mls',
    label: 'MLS',
    sub: 'Fútbol',
    cat: 'Fútbol',
    mesesActivos: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    prioridadBase: 6,
  },
  {
    id: 'mlb',
    label: 'MLB',
    sub: 'Grandes Ligas',
    cat: 'Béisbol MLB',
    mesesActivos: [3, 4, 5, 6, 7, 8, 9, 10],
    prioridadBase: 7,
  },
];

function obtenerLigasOrdenadasPorTemporada(fechaRef = new Date()): Array<LigaUiItem & { enTemporada: boolean }> {
  const mesActual = fechaRef.getMonth() + 1; // 1..12
  return LIGAS_BASE.map((l) => ({
    ...l,
    enTemporada: l.mesesActivos.includes(mesActual),
  })).sort((a, b) => {
    if (a.siemprePrimero && !b.siemprePrimero) return -1;
    if (!a.siemprePrimero && b.siemprePrimero) return 1;
    if (a.enTemporada !== b.enTemporada) return a.enTemporada ? -1 : 1;
    return a.prioridadBase - b.prioridadBase;
  });
}

function SportIcon({
  cat,
  className = 'w-5 h-5',
}: {
  cat: LigaUiItem['cat'];
  className?: string;
}) {
  if (cat === 'Béisbol VE' || cat === 'Béisbol MLB') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M6.5 6.8c2.2 2.4 2.2 8 0 10.4" />
        <path d="M17.5 6.8c-2.2 2.4-2.2 8 0 10.4" />
      </svg>
    );
  }
  if (cat === 'Baloncesto') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3v18" />
        <path d="M5.6 5.6c2.6 2.6 2.6 10.2 0 12.8" />
        <path d="M18.4 5.6c-2.6 2.6-2.6 10.2 0 12.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polygon points="12 7.5 15.8 10.3 14.3 14.8 9.7 14.8 8.2 10.3" />
      <path d="M12 3v4.5M20.5 9.2l-4.7 1.1M17.3 19.3l-3-4.5M6.7 19.3l3-4.5M3.5 9.2l4.7 1.1" />
    </svg>
  );
}

const KEY_PARTIDOS_FIJADOS = 'amano_dep_fijados_v1';

function leerTabInicial(): TabDeportes {
  if (typeof window === 'undefined') return 'marcadores';
  const query = window.location.hash.split('?')[1] || '';
  const tab = new URLSearchParams(query).get('tab');
  if (tab === 'entrenamiento') return 'cronometro';
  if (tab === 'cronometro' || tab === 'hiit' || tab === 'ritmo' || tab === 'marcadores') {
    return tab;
  }
  return 'marcadores';
}

function formatearMs(ms: number): string {
  const totalCentesimas = Math.floor(ms / 10);
  const cs = totalCentesimas % 100;
  const totalSeg = Math.floor(totalCentesimas / 100);
  const seg = totalSeg % 60;
  const min = Math.floor(totalSeg / 60) % 60;
  const hrs = Math.floor(totalSeg / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(min)}:${pad(seg)}.${pad(cs)}` : `${pad(min)}:${pad(seg)}.${pad(cs)}`;
}

function formatearRitmo(segPorKm: number): string {
  if (!Number.isFinite(segPorKm) || segPorKm <= 0) return '--:--';
  const min = Math.floor(segPorKm / 60);
  const seg = Math.round(segPorKm % 60);
  if (seg === 60) return `${min + 1}:00`;
  return `${min}:${String(seg).padStart(2, '0')}`;
}

function formatearDuracion(totalSeg: number): string {
  if (!Number.isFinite(totalSeg) || totalSeg <= 0) return '--:--';
  const h = Math.floor(totalSeg / 3600);
  const m = Math.floor((totalSeg % 3600) / 60);
  const s = Math.round(totalSeg % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}h ${pad(m)}m ${pad(s)}s` : `${pad(m)}:${pad(s)}`;
}

function sonarBeep(frecuencia = 880, duracionMs = 150) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frecuencia;
    gain.gain.value = 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close().catch(() => {});
    }, duracionMs);
  } catch {
    // silencio si el navegador bloquea audio
  }
}

function obtenerFechaYYYYMMDD(offsetDias = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDias);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export const DeportesView: React.FC = () => {
  const [tab, setTab] = useState<TabDeportes>(() => leerTabInicial());

  // Sincronizar cambios de hash (?tab=...)
  useEffect(() => {
    const onHash = () => setTab(leerTabInicial());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // --- ESTADO TAB 1: MARCADORES EN VIVO (LVBP PRIMERO + ORDEN POR TEMPORADA ACTIVA) ---
  const ligasOrdenadas = useMemo(() => obtenerLigasOrdenadasPorTemporada(), []);
  const [ligaActiva, setLigaActiva] = useState<string>('lvbp');
  const [offsetDia, setOffsetDia] = useState<number>(0);
  const [eventos, setEventos] = useState<EventoDeportivo[]>([]);
  const [fuenteActiva, setFuenteActiva] = useState<string>('LVBP / MLB Stats API Oficial');
  const [cargando, setCargando] = useState<boolean>(false);
  const [errorMarcadores, setErrorMarcadores] = useState<string | null>(null);
  const [actualizadoEn, setActualizadoEn] = useState<string | null>(null);
  const [usandoRespaldoLocal, setUsandoRespaldoLocal] = useState<boolean>(false);
  const [autoActualizar, setAutoActualizar] = useState<boolean>(false);
  const [fijados, setFijados] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(KEY_PARTIDOS_FIJADOS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const toggleFijarPartido = (id: string) => {
    setFijados((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, 20);
      try {
        window.localStorage.setItem(KEY_PARTIDOS_FIJADOS, JSON.stringify(next));
      } catch {
        // ignorar
      }
      return next;
    });
  };

  const eventosOrdenados = useMemo(() => {
    const setFij = new Set(fijados);
    return [...eventos].sort((a, b) => {
      const fa = setFij.has(a.id) ? 1 : 0;
      const fb = setFij.has(b.id) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      const la = a.estado === 'en_vivo' ? 1 : 0;
      const lb = b.estado === 'en_vivo' ? 1 : 0;
      return lb - la;
    });
  }, [eventos, fijados]);

  const cargarMarcadores = useCallback(async (liga: string, offset: number) => {
    setCargando(true);
    setErrorMarcadores(null);
    setUsandoRespaldoLocal(false);
    const fecha = obtenerFechaYYYYMMDD(offset);
    const cacheKey = `amano_dep_${liga}_${fecha}`;

    try {
      const resp = await fetch(`/api/amano/deportes/marcadores?liga=${encodeURIComponent(liga)}&fecha=${fecha}`);
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.mensaje || 'No se pudieron obtener los marcadores.');
      }
      setEventos(Array.isArray(data.eventos) ? data.eventos : []);
      setActualizadoEn(data.actualizadoEn || new Date().toISOString());
      if (data.fuente) setFuenteActiva(data.fuente);
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify({ eventos: data.eventos, actualizadoEn: data.actualizadoEn, fuente: data.fuente }));
      } catch {
        // ignorar cuota
      }
    } catch (err: any) {
      // Intentar respaldo en caché local si existe
      try {
        const saved = window.localStorage.getItem(cacheKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          setEventos(parsed.eventos || []);
          setActualizadoEn(parsed.actualizadoEn || null);
          setUsandoRespaldoLocal(true);
          setErrorMarcadores('Sin conexión en vivo. Mostrando el último marcador guardado localmente.');
        } else {
          setEventos([]);
          setErrorMarcadores(err?.message || 'Error al consultar marcadores deportivos.');
        }
      } catch {
        setEventos([]);
        setErrorMarcadores(err?.message || 'Error al consultar marcadores deportivos.');
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'marcadores') {
      cargarMarcadores(ligaActiva, offsetDia);
    }
  }, [tab, ligaActiva, offsetDia, cargarMarcadores]);

  useEffect(() => {
    if (tab !== 'marcadores' || !autoActualizar) return;
    const id = window.setInterval(() => {
      cargarMarcadores(ligaActiva, offsetDia);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [tab, autoActualizar, ligaActiva, offsetDia, cargarMarcadores]);

  // --- ESTADO TAB 2: CRONÓMETRO ---
  const [cronoMs, setCronoMs] = useState<number>(0);
  const [cronoCorriendo, setCronoCorriendo] = useState<boolean>(false);
  const [vueltas, setVueltas] = useState<Array<{ num: number; totalMs: number; parcialMs: number }>>([]);
  const cronoInicioRef = useRef<number>(0);
  const cronoAcumRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!cronoCorriendo) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    cronoInicioRef.current = performance.now();
    const tick = (now: number) => {
      setCronoMs(cronoAcumRef.current + (now - cronoInicioRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cronoCorriendo]);

  const toggleCrono = () => {
    if (cronoCorriendo) {
      cronoAcumRef.current = cronoMs;
      setCronoCorriendo(false);
    } else {
      setCronoCorriendo(true);
    }
  };

  const registrarVuelta = () => {
    if (cronoMs <= 0) return;
    const ultimoTotal = vueltas.length > 0 ? vueltas[0].totalMs : 0;
    const parcial = Math.max(0, cronoMs - ultimoTotal);
    setVueltas((prev) => [{ num: prev.length + 1, totalMs: cronoMs, parcialMs: parcial }, ...prev]);
  };

  const reiniciarCrono = () => {
    setCronoCorriendo(false);
    cronoAcumRef.current = 0;
    setCronoMs(0);
    setVueltas([]);
  };

  // --- ESTADO TAB 3: HIIT / TABATA ---
  const [hiitTrabajo, setHiitTrabajo] = useState<number>(20);
  const [hiitDescanso, setHiitDescanso] = useState<number>(10);
  const [hiitRondas, setHiitRondas] = useState<number>(8);
  const [hiitSonido, setHiitSonido] = useState<boolean>(true);
  const [hiitActivo, setHiitActivo] = useState<boolean>(false);
  const [hiitFase, setHiitFase] = useState<'listo' | 'trabajo' | 'descanso' | 'fin'>('listo');
  const [hiitRondaActual, setHiitRondaActual] = useState<number>(1);
  const [hiitRestante, setHiitRestante] = useState<number>(20);

  useEffect(() => {
    if (!hiitActivo) return;
    const id = window.setInterval(() => {
      setHiitRestante((prev) => {
        if (prev > 1) {
          if (hiitSonido && prev <= 4) sonarBeep(520, 80);
          return prev - 1;
        }
        // Cambio de fase
        if (hiitFase === 'trabajo') {
          if (hiitRondaActual >= hiitRondas) {
            if (hiitSonido) sonarBeep(1040, 320);
            setHiitFase('fin');
            setHiitActivo(false);
            return 0;
          }
          if (hiitSonido) sonarBeep(440, 200);
          setHiitFase('descanso');
          return Math.max(1, hiitDescanso);
        } else if (hiitFase === 'descanso') {
          if (hiitSonido) sonarBeep(880, 200);
          setHiitRondaActual((r) => r + 1);
          setHiitFase('trabajo');
          return Math.max(1, hiitTrabajo);
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [hiitActivo, hiitFase, hiitRondaActual, hiitRondas, hiitDescanso, hiitTrabajo, hiitSonido]);

  const iniciarHiit = () => {
    if (hiitFase === 'listo' || hiitFase === 'fin') {
      setHiitRondaActual(1);
      setHiitFase('trabajo');
      setHiitRestante(Math.max(1, hiitTrabajo));
      if (hiitSonido) sonarBeep(880, 180);
    }
    setHiitActivo(true);
  };

  const reiniciarHiit = () => {
    setHiitActivo(false);
    setHiitFase('listo');
    setHiitRondaActual(1);
    setHiitRestante(hiitTrabajo);
  };

  const aplicarPresetHiit = (trabajo: number, descanso: number, rondas: number) => {
    setHiitActivo(false);
    setHiitFase('listo');
    setHiitRondaActual(1);
    setHiitTrabajo(trabajo);
    setHiitDescanso(descanso);
    setHiitRondas(rondas);
    setHiitRestante(trabajo);
  };

  // --- ESTADO TAB 4: RITMO RUNNING ---
  const [distanciaKm, setDistanciaKm] = useState<string>('10');
  const [horas, setHoras] = useState<string>('0');
  const [minutos, setMinutos] = useState<string>('52');
  const [segundos, setSegundos] = useState<string>('30');

  const calculoRitmo = useMemo(() => {
    const dist = parseFloat(distanciaKm) || 0;
    const totalSeg =
      (parseInt(horas, 10) || 0) * 3600 +
      (parseInt(minutos, 10) || 0) * 60 +
      (parseInt(segundos, 10) || 0);
    if (dist <= 0 || totalSeg <= 0) return null;
    const segPorKm = totalSeg / dist;
    const segPorMilla = segPorKm * 1.60934;
    const kmPorHora = dist / (totalSeg / 3600);
    return {
      segPorKm,
      segPorMilla,
      kmPorHora,
      proyecciones: [
        { label: '5K', km: 5, tiempo: formatearDuracion(segPorKm * 5) },
        { label: '10K', km: 10, tiempo: formatearDuracion(segPorKm * 10) },
        { label: '21.1K (Media)', km: 21.0975, tiempo: formatearDuracion(segPorKm * 21.0975) },
        { label: '42.2K (Maratón)', km: 42.195, tiempo: formatearDuracion(segPorKm * 42.195) },
      ],
    };
  }, [distanciaKm, horas, minutos, segundos]);

  const esEntrenamiento = tab === 'cronometro' || tab === 'hiit' || tab === 'ritmo';

  const subTabsEntrenamiento: Array<{
    id: 'cronometro' | 'hiit' | 'ritmo';
    label: string;
    icono: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'cronometro', label: 'Cronómetro', icono: Timer },
    { id: 'hiit', label: 'HIIT / Tabata', icono: Flame },
    { id: 'ritmo', label: 'Ritmo Running', icono: Activity },
  ];

  const ligaSeleccionadaMeta = useMemo(
    () => ligasOrdenadas.find((l) => l.id === ligaActiva) || ligasOrdenadas[0],
    [ligasOrdenadas, ligaActiva]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Deportes A MANO"
        descripcion="LVBP (Béisbol Venezolano) primero, seguido por los deportes activos de temporada. Las ligas en receso pasan automáticamente al final."
        herramientaId={tab === 'marcadores' ? 'dep-marcadores' : 'dep-entrenamiento'}
        estadisticas={[
          { valor: ligasOrdenadas.filter((l) => l.enTemporada).length, etiqueta: 'ligas en acción', acento: true },
          { valor: '100% offline', etiqueta: 'cronómetro, HIIT y ritmo' },
        ]}
      />

      {/* 2 bloques principales claros: Marcadores vs Entrenamiento */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('marcadores')}
            className={`min-h-[46px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition flex items-center gap-2 border ${
              tab === 'marcadores'
                ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#3B82F6]'
                : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Marcadores en Vivo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!esEntrenamiento) setTab('cronometro');
            }}
            className={`min-h-[46px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition flex items-center gap-2 border ${
              esEntrenamiento
                ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#3B82F6]'
                : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            <span>Entrenamiento (Crono · HIIT · Ritmo)</span>
          </button>
        </div>

        {esEntrenamiento && (
          <div className="flex flex-wrap gap-1.5">
            {subTabsEntrenamiento.map((st) => {
              const Icono = st.icono;
              const activo = tab === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setTab(st.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                    activo
                      ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB]'
                      : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
                  }`}
                >
                  <Icono className="w-3.5 h-3.5" />
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* TAB 1: MARCADORES EN VIVO */}
      {tab === 'marcadores' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3.5">
            {/* Iconos de ligas ordenados: LVBP primero, luego deportes en acción, receso al final */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {ligasOrdenadas.map((l) => {
                const activa = ligaActiva === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLigaActiva(l.id)}
                    className={`min-h-[76px] p-2.5 rounded-2xl border transition flex flex-col items-center justify-center text-center gap-1 ${
                      activa
                        ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent shadow-xs'
                        : l.enTemporada
                        ? 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
                        : 'bg-transparent text-[#475569]/70 dark:text-[#B6C3B3]/60 border-[#E2E8F0]/75 dark:border-[#334155]/70 hover:border-[#2563EB]'
                    }`}
                  >
                    <SportIcon
                      cat={l.cat}
                      className={`w-5 h-5 ${
                        activa
                          ? 'text-[#60A5FA] dark:text-white'
                          : l.enTemporada
                          ? 'text-[#2563EB] dark:text-[#60A5FA]'
                          : 'text-[#475569]/50 dark:text-[#B6C3B3]/50'
                      }`}
                    />
                    <span className="text-xs font-black leading-tight truncate max-w-full">
                      {l.label}
                    </span>
                    <span
                      className={`text-[10px] font-bold leading-none ${
                        activa
                          ? 'text-[#60A5FA] dark:text-[#0F172A]'
                          : l.enTemporada
                          ? 'text-[#2563EB] dark:text-[#60A5FA]'
                          : 'text-[#475569]/65 dark:text-[#B6C3B3]/55'
                      }`}
                    >
                      {l.enTemporada ? l.sub : 'Receso'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] dark:border-[#334155]">
              {actualizadoEn ? (
                <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                  {fuenteActiva} ·{' '}
                  {new Date(actualizadoEn).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}
                  {usandoRespaldoLocal ? ' (caché local)' : ''}
                </p>
              ) : (
                <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                  Ordenado automáticamente por temporada activa
                </span>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { offset: -1, label: 'Ayer' },
                  { offset: 0, label: 'Hoy' },
                  { offset: 1, label: 'Mañana' },
                ].map((d) => (
                  <button
                    key={d.offset}
                    type="button"
                    onClick={() => setOffsetDia(d.offset)}
                    className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold border transition ${
                      offsetDia === d.offset
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-transparent text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#334155]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoActualizar((a) => !a)}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-bold border transition ${
                    autoActualizar
                      ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
                      : 'bg-transparent text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#334155]'
                  }`}
                  title="Actualizar marcadores automáticamente cada 60 segundos"
                >
                  {autoActualizar ? 'Auto 60s: ON' : 'Auto 60s'}
                </button>
                <button
                  type="button"
                  onClick={() => cargarMarcadores(ligaActiva, offsetDia)}
                  disabled={cargando}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center hover:border-[#2563EB] transition"
                  aria-label="Actualizar marcadores"
                >
                  <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {!ligaSeleccionadaMeta.enTemporada && (
            <FeedbackNotice
              tipo="info"
              texto={`${ligaSeleccionadaMeta.label} está actualmente fuera de temporada (en receso). Volverá automáticamente a los primeros puestos al iniciar la nueva campaña.`}
            />
          )}

          {errorMarcadores && (
            <FeedbackNotice tipo={usandoRespaldoLocal ? 'alerta' : 'error'} texto={errorMarcadores} />
          )}

          {cargando ? (
            <SkeletonCardGrid count={6} columns={2} />
          ) : eventosOrdenados.length === 0 ? (
            <EmptyState
              titulo="Sin partidos programados para esta fecha"
              descripcion="No hay encuentros registrados en esta liga para el día seleccionado. Prueba cambiando a Ayer, Mañana o elige otra liga activa."
              etiquetaAccion={ligaActiva === 'lvbp' ? 'Ver LVBP ayer' : 'Ver LVBP hoy'}
              onAccion={() => {
                if (ligaActiva === 'lvbp') {
                  setOffsetDia(-1);
                } else {
                  setLigaActiva('lvbp');
                  setOffsetDia(0);
                }
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {eventosOrdenados.map((ev) => {
                const fijado = fijados.includes(ev.id);
                return (
                  <article
                    key={ev.id}
                    className={`bg-white dark:bg-[#1E293B] rounded-2xl border p-4 space-y-3 transition ${
                      fijado
                        ? 'border-[#2563EB] dark:border-[#60A5FA]'
                        : 'border-[#E2E8F0] dark:border-[#334155]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-bold ${
                          ev.estado === 'en_vivo'
                            ? 'text-rose-600 dark:text-rose-400'
                            : ev.estado === 'finalizado'
                            ? 'text-[#2563EB] dark:text-[#60A5FA]'
                            : 'text-[#2563EB] dark:text-[#B6C3B3]'
                        }`}
                      >
                        {ev.estado === 'en_vivo' ? 'EN VIVO · ' : ''}
                        {ev.estadoTexto}
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1] truncate max-w-[150px]">
                          {ev.estadio || ev.ligaNombre}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFijarPartido(ev.id)}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition ${
                            fijado
                              ? 'text-[#2563EB] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#3B82F6]/16'
                              : 'text-[#475569]/45 dark:text-[#B6C3B3]/45 hover:text-[#2563EB]'
                          }`}
                          aria-label={fijado ? 'Quitar partido fijado' : 'Fijar partido arriba'}
                          title={fijado ? 'Partido fijado' : 'Fijar partido arriba'}
                        >
                          <Star className={`w-3.5 h-3.5 ${fijado ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {[ev.visitante, ev.local].map((eq, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {eq.logo ? (
                              <img
                                src={eq.logo}
                                alt={eq.nombre}
                                className="w-7 h-7 object-contain shrink-0"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-[#0F172A] dark:bg-[#1E293B] text-[#60A5FA] text-[10px] font-black flex items-center justify-center shrink-0">
                                {eq.sigla.slice(0, 3)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div
                                className={`text-sm truncate ${
                                  eq.ganador
                                    ? 'font-black text-[#0F172A] dark:text-[#F8FAFC]'
                                    : 'font-bold text-[#0F172A]/85 dark:text-[#F8FAFC]/90'
                                }`}
                              >
                                {eq.nombre}
                              </div>
                              {eq.record && (
                                <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                                  {eq.record}
                                </div>
                              )}
                            </div>
                          </div>
                          <span
                            className={`text-xl tabular-nums shrink-0 ${
                              eq.ganador
                                ? 'font-black text-[#2563EB] dark:text-[#60A5FA]'
                                : 'font-bold text-[#475569] dark:text-[#CBD5E1]'
                            }`}
                          >
                            {ev.estado === 'programado' ? '—' : eq.marcador}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CRONÓMETRO DEPORTIVO */}
      {tab === 'cronometro' && (
        <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-6 space-y-6">
          <div className="text-center space-y-2 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
              Tiempo transcurrido
            </p>
            <div className="text-5xl sm:text-6xl font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums tracking-tight">
              {formatearMs(cronoMs)}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={toggleCrono}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center gap-2 hover:bg-[#1D4ED8] dark:hover:bg-[#2563EB] transition active:scale-[0.98]"
            >
              {cronoCorriendo ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{cronoCorriendo ? 'Pausar' : cronoMs > 0 ? 'Reanudar' : 'Iniciar'}</span>
            </button>

            <button
              type="button"
              onClick={registrarVuelta}
              disabled={!cronoCorriendo && cronoMs === 0}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#2563EB] text-white font-bold text-sm flex items-center gap-2 disabled:opacity-40 transition"
            >
              <Flag className="w-4 h-4" />
              <span>Vuelta</span>
            </button>

            <button
              type="button"
              onClick={reiniciarCrono}
              className="min-h-[48px] px-5 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-bold text-sm flex items-center gap-2 hover:border-[#2563EB] transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar</span>
            </button>
          </div>

          {vueltas.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#334155]">
              <h3 className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mb-2">
                Registro de vueltas ({vueltas.length})
              </h3>
              <div className="divide-y divide-[#F1F5F9] dark:divide-[#334155] max-h-64 overflow-y-auto">
                {vueltas.map((v) => (
                  <div
                    key={v.num}
                    className="py-2.5 flex items-center justify-between text-sm tabular-nums"
                  >
                    <span className="font-bold text-[#2563EB] dark:text-[#60A5FA]">Vuelta #{v.num}</span>
                    <span className="text-[#475569] dark:text-[#CBD5E1]">+{formatearMs(v.parcialMs)}</span>
                    <span className="font-black text-[#0F172A] dark:text-[#F8FAFC]">
                      {formatearMs(v.totalMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HIIT / TABATA */}
      {tab === 'hiit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-6 flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-black uppercase tracking-wider ${
                  hiitFase === 'trabajo'
                    ? 'text-[#2563EB] dark:text-[#60A5FA]'
                    : hiitFase === 'descanso'
                    ? 'text-[#2563EB] dark:text-[#86C4CE]'
                    : 'text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                {hiitFase === 'trabajo'
                  ? 'Intervalo de trabajo'
                  : hiitFase === 'descanso'
                  ? 'Descanso activo'
                  : hiitFase === 'fin'
                  ? 'Entrenamiento completado'
                  : 'Listo para comenzar'}
              </span>
              <button
                type="button"
                onClick={() => setHiitSonido((s) => !s)}
                className="min-h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold flex items-center gap-1.5 text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {hiitSonido ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{hiitSonido ? 'Sonido' : 'Silencio'}</span>
              </button>
            </div>

            <div className="text-center py-4 space-y-1">
              <div className="text-6xl sm:text-7xl font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {String(hiitRestante).padStart(2, '0')}s
              </div>
              <p className="text-sm font-bold text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                Ronda {hiitRondaActual} de {hiitRondas}
              </p>
            </div>

            {/* Barra de progreso del intervalo actual */}
            <div className="h-2.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#334155] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  hiitFase === 'descanso' ? 'bg-[#2563EB]' : 'bg-[#2563EB] dark:bg-[#3B82F6]'
                }`}
                style={{
                  width: `${
                    hiitFase === 'fin'
                      ? 100
                      : Math.min(
                          100,
                          Math.max(
                            0,
                            (hiitRestante / Math.max(1, hiitFase === 'descanso' ? hiitDescanso : hiitTrabajo)) *
                              100
                          )
                        )
                  }%`,
                }}
              />
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {!hiitActivo ? (
                <button
                  type="button"
                  onClick={iniciarHiit}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>{hiitFase === 'listo' || hiitFase === 'fin' ? 'Iniciar rutina' : 'Continuar'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setHiitActivo(false)}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center gap-2"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pausar</span>
                </button>
              )}

              <button
                type="button"
                onClick={reiniciarHiit}
                className="min-h-[48px] px-5 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-bold text-sm flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reiniciar</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-4">
            <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
              Ajustes rápidos y personalizados
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => aplicarPresetHiit(20, 10, 8)}
                className="min-h-[44px] p-2 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB]"
              >
                Tabata 20/10
              </button>
              <button
                type="button"
                onClick={() => aplicarPresetHiit(40, 20, 6)}
                className="min-h-[44px] p-2 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB]"
              >
                HIIT 40/20
              </button>
              <button
                type="button"
                onClick={() => aplicarPresetHiit(50, 10, 10)}
                className="min-h-[44px] p-2 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB]"
              >
                EMOM 50/10
              </button>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Trabajo (seg)', val: hiitTrabajo, set: (v: number) => { setHiitTrabajo(v); if (hiitFase === 'listo') setHiitRestante(v); } },
                { label: 'Descanso (seg)', val: hiitDescanso, set: setHiitDescanso },
                { label: 'Rondas totales', val: hiitRondas, set: setHiitRondas },
              ].map((ctrl) => (
                <label key={ctrl.label} className="block space-y-1">
                  <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">{ctrl.label}</span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    disabled={hiitActivo}
                    value={ctrl.val}
                    onChange={(e) => ctrl.set(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CALCULADORA DE RITMO RUNNING */}
      {tab === 'ritmo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-4">
            <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
              Distancia y tiempo objetivo
            </h3>

            <div className="flex flex-wrap gap-2">
              {[
                { label: '5K', val: '5' },
                { label: '10K', val: '10' },
                { label: '21.1K', val: '21.1' },
                { label: '42.2K', val: '42.2' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setDistanciaKm(p.val)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border ${
                    distanciaKm === p.val
                      ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
                      : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">Distancia (km)</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={distanciaKm}
                onChange={(e) => setDistanciaKm(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
              />
            </label>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Horas', val: horas, set: setHoras },
                { label: 'Minutos', val: minutos, set: setMinutos },
                { label: 'Segundos', val: segundos, set: setSegundos },
              ].map((t) => (
                <label key={t.label} className="block space-y-1">
                  <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">{t.label}</span>
                  <input
                    type="number"
                    min="0"
                    value={t.val}
                    onChange={(e) => t.set(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-4">
            <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
              Ritmo y tiempos proyectados
            </h3>

            {calculoRitmo ? (
              <>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A]">
                    <div className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">Pace / km</div>
                    <div className="text-xl font-black text-[#2563EB] dark:text-[#60A5FA] tabular-nums mt-0.5">
                      {formatearRitmo(calculoRitmo.segPorKm)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A]">
                    <div className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">Pace / mi</div>
                    <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums mt-0.5">
                      {formatearRitmo(calculoRitmo.segPorMilla)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A]">
                    <div className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">Velocidad</div>
                    <div className="text-xl font-black text-[#2563EB] dark:text-[#86C4CE] tabular-nums mt-0.5">
                      {calculoRitmo.kmPorHora.toFixed(1)} km/h
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
                  {calculoRitmo.proyecciones.map((p) => (
                    <div key={p.label} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-bold text-[#475569] dark:text-[#CBD5E1]">{p.label}</span>
                      <span className="font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {p.tiempo}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                Ingresa una distancia y tiempo mayores a cero para ver tu ritmo.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
