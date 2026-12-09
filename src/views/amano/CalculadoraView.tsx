/**
 * Módulo Unificado: Calculadora A MANO — TODAS las calculadoras en un solo lugar.
 * Reúne en una experiencia interactiva, directa y sin duplicados:
 * 1. Científica / Básica (con vista previa en vivo mientras escribes e historial clicable)
 * 2. Conversor Total y Cocina (8 magnitudes: Longitud, Peso, Temperatura, Cocina y Horno, Área, Volumen, Velocidad, Datos)
 * 3. Porcentajes, Descuentos y Propinas (con botones rápidos y controles deslizantes)
 * 4. Vuelto Mixto y Cobros (VES / USD / EUR / USDT + IGTF 3%)
 * 5. IVA (16%, 8%, 31% y exentos)
 * 6. ISLR (Tarifa N° 1 SENIAT)
 * 7. Nómina y Prestaciones LOTTT
 * 8. Promedio Académico Ponderado (0–20 / 0–10 / 0–100)
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Calculator,
  Check,
  Copy,
  Delete,
  DollarSign,
  GraduationCap,
  History,
  Percent,
  Plus,
  Receipt,
  Ruler,
  Trash2,
  Wallet,
} from 'lucide-react';
import { VistaActiva } from '../../config/toolRegistry';
import { EmptyState, PageHeader } from '../../components/ui/DesignSystem';
import { mostrarToast } from '../../components/ui/ToastProvider';
import { VueltoMixtoView } from '../economia/VueltoMixtoView';
import { ClasificacionIvaView } from '../economia/ClasificacionIvaView';
import { IslrCalculadoraView } from '../economia/IslrCalculadoraView';
import { RrhhHubView } from '../rrhh/RrhhHubView';

type TabCalculadora =
  | 'cientifica'
  | 'unidades'
  | 'porcentajes'
  | 'vuelto'
  | 'iva'
  | 'islr'
  | 'rrhh'
  | 'promedio';

interface CalculadoraViewProps {
  onCambiarVista?: (vista: VistaActiva, paramsQuery?: string) => void;
}

interface HistorialCalc {
  id: string;
  expresion: string;
  resultado: string;
}

interface MateriaPromedio {
  id: string;
  nombre: string;
  nota: string;
  creditos: string;
}

const STORAGE_HISTORIAL = 'amano_calc_historial_v1';
const STORAGE_MATERIAS = 'amano_calc_promedio_v1';

const TABS_VALIDOS: TabCalculadora[] = [
  'cientifica',
  'unidades',
  'porcentajes',
  'vuelto',
  'iva',
  'islr',
  'rrhh',
  'promedio',
];

function leerTabInicial(): TabCalculadora {
  if (typeof window === 'undefined') return 'cientifica';
  const query = window.location.hash.split('?')[1] || '';
  const tab = new URLSearchParams(query).get('tab') as TabCalculadora | null;
  if (tab && TABS_VALIDOS.includes(tab)) return tab;
  return 'cientifica';
}

/** Evaluador matemático seguro mediante descenso recursivo (sin eval / Function). */
function evaluarExpresionSegura(raw: string, usarGrados: boolean): number {
  const input = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '.')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\s+/g, '');

  if (!input) throw new Error('Vacío');

  let pos = 0;
  const peek = () => input[pos];
  const consume = () => input[pos++];

  const parseExpression = (): number => {
    let val = parseTerm();
    while (pos < input.length && (peek() === '+' || peek() === '-')) {
      const op = consume();
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    while (pos < input.length && (peek() === '*' || peek() === '/' || peek() === '%')) {
      const op = consume();
      const right = parsePower();
      if (op === '*') val *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('División entre cero');
        val /= right;
      } else {
        val = (val * right) / 100;
      }
    }
    return val;
  };

  const parsePower = (): number => {
    let base = parseUnary();
    if (pos < input.length && peek() === '^') {
      consume();
      base = Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (peek() === ')') consume();
      return val;
    }

    if (/[a-zA-Z]/.test(peek() || '')) {
      let ident = '';
      while (pos < input.length && /[a-zA-Z]/.test(peek())) {
        ident += consume();
      }
      const lower = ident.toLowerCase();
      if (lower === 'pi') return Math.PI;
      if (lower === 'e') return Math.E;

      let arg: number;
      if (peek() === '(') {
        consume();
        arg = parseExpression();
        if (peek() === ')') consume();
      } else {
        arg = parseUnary();
      }

      const toRad = (deg: number) => (usarGrados ? (deg * Math.PI) / 180 : deg);
      switch (lower) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'sqrt':
          if (arg < 0) throw new Error('Raíz negativa');
          return Math.sqrt(arg);
        case 'log':
          if (arg <= 0) throw new Error('Logaritmo inválido');
          return Math.log10(arg);
        case 'ln':
          if (arg <= 0) throw new Error('Logaritmo inválido');
          return Math.log(arg);
        case 'abs':
          return Math.abs(arg);
        default:
          throw new Error(`Función desconocida: ${ident}`);
      }
    }

    let numStr = '';
    while (pos < input.length && /[0-9.]/.test(peek())) {
      numStr += consume();
    }
    if (!numStr) throw new Error('Expresión inválida');
    const parsed = Number(numStr);
    if (!Number.isFinite(parsed)) throw new Error('Número inválido');
    return parsed;
  };

  const result = parseExpression();
  if (pos < input.length) throw new Error('Sintaxis incompleta');
  if (!Number.isFinite(result)) throw new Error('Fuera de rango');
  return result;
}

function formatearNumero(n: number): string {
  if (Math.abs(n) < 1e-12) return '0';
  if (Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-7)) {
    return n.toExponential(6);
  }
  return Number(n.toPrecision(12)).toString();
}

// --- CONVERSOR TOTAL + COCINA ---
type MagnitudId =
  | 'cocina'
  | 'longitud'
  | 'masa'
  | 'temperatura'
  | 'area'
  | 'volumen'
  | 'velocidad'
  | 'datos';

interface UnidadItem {
  id: string;
  label: string;
  simbolo: string;
  factorBase: number;
  grupoCocina?: 'volumen' | 'peso';
}

const DENSIDADES_COCINA = [
  { id: 'agua', label: 'Agua / Leche', gPorTaza: 240 },
  { id: 'harina', label: 'Harina (trigo / maíz)', gPorTaza: 125 },
  { id: 'azucar', label: 'Azúcar', gPorTaza: 200 },
  { id: 'arroz', label: 'Arroz crudo', gPorTaza: 185 },
  { id: 'avena', label: 'Avena', gPorTaza: 90 },
  { id: 'aceite', label: 'Aceite / Mantequilla', gPorTaza: 220 },
];

const MAGNITUDES: Record<MagnitudId, { nombre: string; unidades: UnidadItem[] }> = {
  cocina: {
    nombre: 'Cocina y Recetas',
    unidades: [
      { id: 'taza', label: 'Tazas (240 ml)', simbolo: 'taza', factorBase: 240, grupoCocina: 'volumen' },
      { id: 'cda', label: 'Cucharadas (15 ml)', simbolo: 'cda', factorBase: 15, grupoCocina: 'volumen' },
      { id: 'cdta', label: 'Cucharaditas (5 ml)', simbolo: 'cdta', factorBase: 5, grupoCocina: 'volumen' },
      { id: 'ml', label: 'Mililitros', simbolo: 'ml', factorBase: 1, grupoCocina: 'volumen' },
      { id: 'g', label: 'Gramos', simbolo: 'g', factorBase: 1, grupoCocina: 'peso' },
      { id: 'oz', label: 'Onzas', simbolo: 'oz', factorBase: 28.3495, grupoCocina: 'peso' },
      { id: 'lb', label: 'Libras', simbolo: 'lb', factorBase: 453.592, grupoCocina: 'peso' },
    ],
  },
  longitud: {
    nombre: 'Longitud',
    unidades: [
      { id: 'mm', label: 'Milímetros', simbolo: 'mm', factorBase: 0.001 },
      { id: 'cm', label: 'Centímetros', simbolo: 'cm', factorBase: 0.01 },
      { id: 'm', label: 'Metros', simbolo: 'm', factorBase: 1 },
      { id: 'km', label: 'Kilómetros', simbolo: 'km', factorBase: 1000 },
      { id: 'in', label: 'Pulgadas', simbolo: 'in', factorBase: 0.0254 },
      { id: 'ft', label: 'Pies', simbolo: 'ft', factorBase: 0.3048 },
      { id: 'mi', label: 'Millas', simbolo: 'mi', factorBase: 1609.344 },
    ],
  },
  masa: {
    nombre: 'Peso / Masa',
    unidades: [
      { id: 'g', label: 'Gramos', simbolo: 'g', factorBase: 0.001 },
      { id: 'kg', label: 'Kilogramos', simbolo: 'kg', factorBase: 1 },
      { id: 'oz', label: 'Onzas', simbolo: 'oz', factorBase: 0.0283495231 },
      { id: 'lb', label: 'Libras', simbolo: 'lb', factorBase: 0.45359237 },
      { id: 't', label: 'Toneladas', simbolo: 't', factorBase: 1000 },
    ],
  },
  temperatura: {
    nombre: 'Temperatura / Horno',
    unidades: [
      { id: 'c', label: 'Celsius', simbolo: '°C', factorBase: 1 },
      { id: 'f', label: 'Fahrenheit', simbolo: '°F', factorBase: 1 },
      { id: 'k', label: 'Kelvin', simbolo: 'K', factorBase: 1 },
    ],
  },
  area: {
    nombre: 'Área',
    unidades: [
      { id: 'm2', label: 'Metro²', simbolo: 'm²', factorBase: 1 },
      { id: 'ha', label: 'Hectáreas', simbolo: 'ha', factorBase: 10000 },
      { id: 'km2', label: 'Kilómetro²', simbolo: 'km²', factorBase: 1000000 },
      { id: 'ft2', label: 'Pie²', simbolo: 'ft²', factorBase: 0.09290304 },
      { id: 'acre', label: 'Acres', simbolo: 'ac', factorBase: 4046.8564224 },
    ],
  },
  volumen: {
    nombre: 'Volumen',
    unidades: [
      { id: 'ml', label: 'Mililitros', simbolo: 'ml', factorBase: 0.001 },
      { id: 'l', label: 'Litros', simbolo: 'L', factorBase: 1 },
      { id: 'm3', label: 'Metro³', simbolo: 'm³', factorBase: 1000 },
      { id: 'gal', label: 'Galón US', simbolo: 'gal', factorBase: 3.785411784 },
    ],
  },
  velocidad: {
    nombre: 'Velocidad',
    unidades: [
      { id: 'kmh', label: 'Km / h', simbolo: 'km/h', factorBase: 1 / 3.6 },
      { id: 'mph', label: 'Millas / h', simbolo: 'mph', factorBase: 0.44704 },
      { id: 'ms', label: 'Metros / s', simbolo: 'm/s', factorBase: 1 },
      { id: 'kn', label: 'Nudos', simbolo: 'kn', factorBase: 0.514444 },
    ],
  },
  datos: {
    nombre: 'Datos Digitales',
    unidades: [
      { id: 'kb', label: 'Kilobytes', simbolo: 'KB', factorBase: 1024 },
      { id: 'mb', label: 'Megabytes', simbolo: 'MB', factorBase: 1024 ** 2 },
      { id: 'gb', label: 'Gigabytes', simbolo: 'GB', factorBase: 1024 ** 3 },
      { id: 'tb', label: 'Terabytes', simbolo: 'TB', factorBase: 1024 ** 4 },
    ],
  },
};

function convertirUnidadTotal(
  valor: number,
  magnitud: MagnitudId,
  de: string,
  a: string,
  densidadId: string
): number {
  if (magnitud === 'temperatura') {
    let c = valor;
    if (de === 'f') c = ((valor - 32) * 5) / 9;
    else if (de === 'k') c = valor - 273.15;
    if (a === 'c') return c;
    if (a === 'f') return (c * 9) / 5 + 32;
    return c + 273.15;
  }

  const lista = MAGNITUDES[magnitud].unidades;
  const uDe = lista.find((u) => u.id === de);
  const uA = lista.find((u) => u.id === a);
  if (!uDe || !uA) return valor;

  if (magnitud === 'cocina') {
    const dens = DENSIDADES_COCINA.find((d) => d.id === densidadId) || DENSIDADES_COCINA[0];
    const gPorMl = dens.gPorTaza / 240;
    const enGramos =
      uDe.grupoCocina === 'peso' ? valor * uDe.factorBase : valor * uDe.factorBase * gPorMl;
    return uA.grupoCocina === 'peso'
      ? enGramos / uA.factorBase
      : enGramos / gPorMl / uA.factorBase;
  }

  return (valor * uDe.factorBase) / uA.factorBase;
}

export const CalculadoraView: React.FC<CalculadoraViewProps> = () => {
  const [tab, setTab] = useState<TabCalculadora>(() => leerTabInicial());

  useEffect(() => {
    const onHash = () => setTab(leerTabInicial());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const seleccionarTab = (nuevo: TabCalculadora) => {
    setTab(nuevo);
    window.location.hash = `#calculadora?tab=${nuevo}`;
  };

  // --- TAB 1: CIENTÍFICA CON VISTA PREVIA EN VIVO ---
  const [expresion, setExpresion] = useState<string>('');
  const [resultado, setResultado] = useState<string>('0');
  const [errorCalc, setErrorCalc] = useState<string | null>(null);
  const [modoCientifico, setModoCientifico] = useState<boolean>(false);
  const [usarGrados, setUsarGrados] = useState<boolean>(true);
  const [copiadoCalc, setCopiadoCalc] = useState<boolean>(false);
  const [historial, setHistorial] = useState<HistorialCalc[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_HISTORIAL);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORIAL, JSON.stringify(historial.slice(0, 20)));
    } catch {
      // ignorar
    }
  }, [historial]);

  // Vista previa automática mientras escribes (interacción sin pasos extra)
  const previewVivo = useMemo(() => {
    if (!expresion.trim()) return null;
    try {
      return formatearNumero(evaluarExpresionSegura(expresion, usarGrados));
    } catch {
      return null;
    }
  }, [expresion, usarGrados]);

  const agregarToken = useCallback((token: string) => {
    setErrorCalc(null);
    setExpresion((prev) => prev + token);
  }, []);

  const calcularAhora = useCallback(() => {
    if (!expresion.trim()) return;
    try {
      const val = evaluarExpresionSegura(expresion, usarGrados);
      const formatted = formatearNumero(val);
      setResultado(formatted);
      setErrorCalc(null);
      setHistorial((prev) => [
        { id: `${Date.now()}`, expresion, resultado: formatted },
        ...prev.slice(0, 19),
      ]);
      setExpresion(formatted);
    } catch (err: any) {
      setErrorCalc(err?.message || 'Error en la expresión');
    }
  }, [expresion, usarGrados]);

  useEffect(() => {
    if (tab !== 'cientifica') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (/^[0-9.+\-*/()^]$/.test(e.key)) {
        e.preventDefault();
        agregarToken(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calcularAhora();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setExpresion((p) => p.slice(0, -1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setExpresion('');
        setResultado('0');
        setErrorCalc(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, agregarToken, calcularAhora]);

  // --- TAB 2: CONVERSOR TOTAL ---
  const [magnitud, setMagnitud] = useState<MagnitudId>('longitud');
  const [valorConv, setValorConv] = useState<string>('1');
  const [unidadDe, setUnidadDe] = useState<string>('km');
  const [unidadA, setUnidadA] = useState<string>('mi');
  const [densidadCocina, setDensidadCocina] = useState<string>('harina');

  const cambiarMagnitud = (m: MagnitudId) => {
    setMagnitud(m);
    const list = MAGNITUDES[m].unidades;
    setUnidadDe(list[0].id);
    setUnidadA(m === 'cocina' ? 'g' : list[Math.min(1, list.length - 1)].id);
  };

  const resultadoConv = useMemo(() => {
    const n = parseFloat(valorConv);
    if (!Number.isFinite(n)) return '—';
    return formatearNumero(convertirUnidadTotal(n, magnitud, unidadDe, unidadA, densidadCocina));
  }, [valorConv, magnitud, unidadDe, unidadA, densidadCocina]);

  // --- TAB 3: PORCENTAJES Y PROPINAS INTERACTIVOS ---
  const [montoPct, setMontoPct] = useState<string>('100');
  const [tasaPct, setTasaPct] = useState<number>(16);
  const [personasCuenta, setPersonasCuenta] = useState<number>(2);

  const numMonto = parseFloat(montoPct) || 0;
  const valorPorcentaje = (numMonto * tasaPct) / 100;
  const totalMasPct = numMonto + valorPorcentaje;
  const totalMenosPct = Math.max(0, numMonto - valorPorcentaje);
  const cuotaPorPersona = totalMasPct / Math.max(1, personasCuenta);

  // --- TAB 8: PROMEDIO ACADÉMICO INTEGRADO ---
  const [escalaMax, setEscalaMax] = useState<number>(20);
  const [materias, setMaterias] = useState<MateriaPromedio[]>(() => {
    if (typeof window === 'undefined') {
      return [
        { id: 'm1', nombre: 'Matemática', nota: '18', creditos: '4' },
        { id: 'm2', nombre: 'Física', nota: '16', creditos: '3' },
        { id: 'm3', nombre: 'Programación', nota: '19', creditos: '4' },
      ];
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_MATERIAS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignorar
    }
    return [
      { id: 'm1', nombre: 'Matemática', nota: '18', creditos: '4' },
      { id: 'm2', nombre: 'Física', nota: '16', creditos: '3' },
      { id: 'm3', nombre: 'Programación', nota: '19', creditos: '4' },
    ];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MATERIAS, JSON.stringify(materias));
    } catch {
      // ignorar
    }
  }, [materias]);

  const resumenPromedio = useMemo(() => {
    let sumaPonderada = 0;
    let totalCreditos = 0;
    let sumaSimple = 0;
    let validas = 0;
    materias.forEach((m) => {
      const nota = parseFloat(m.nota);
      const cred = parseFloat(m.creditos);
      if (Number.isFinite(nota) && nota >= 0) {
        sumaSimple += nota;
        validas += 1;
        if (Number.isFinite(cred) && cred > 0) {
          sumaPonderada += nota * cred;
          totalCreditos += cred;
        }
      }
    });
    return {
      ponderado: totalCreditos > 0 ? sumaPonderada / totalCreditos : 0,
      simple: validas > 0 ? sumaSimple / validas : 0,
      totalCreditos,
    };
  }, [materias]);

  const selectorCalculadoras: Array<{
    id: TabCalculadora;
    label: string;
    icono: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'cientifica', label: 'Básica / Científica', icono: Calculator },
    { id: 'unidades', label: 'Conversor y Cocina', icono: Ruler },
    { id: 'porcentajes', label: '% y Propinas', icono: Percent },
    { id: 'vuelto', label: 'Vuelto Mixto', icono: Wallet },
    { id: 'iva', label: 'IVA', icono: Receipt },
    { id: 'islr', label: 'ISLR', icono: DollarSign },
    { id: 'rrhh', label: 'Nómina LOTTT', icono: Briefcase },
    { id: 'promedio', label: 'Promedio Notas', icono: GraduationCap },
  ];

  const herramientaIdActiva = useMemo(() => {
    switch (tab) {
      case 'cientifica':
        return 'calc-cientifica';
      case 'unidades':
        return 'calc-unidades';
      case 'porcentajes':
        return 'calc-porcentajes';
      case 'vuelto':
        return 'calc-vuelto';
      case 'iva':
      case 'islr':
        return 'calc-impuestos';
      case 'rrhh':
      case 'promedio':
        return 'calc-laboral-promedio';
      default:
        return 'calc-cientifica';
    }
  }, [tab]);

  const copiarResultadoTexto = useCallback(async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast('Copiado al portapapeles');
    } catch {
      mostrarToast({ mensaje: 'No se pudo copiar automáticamente', tipo: 'alerta' });
    }
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Calculadora A MANO"
        descripcion="Todas las calculadoras reunidas en un solo lugar. Toca la que necesites y obtén resultados al instante."
        herramientaId={herramientaIdActiva}
        estadisticas={[
          { valor: selectorCalculadoras.length, etiqueta: 'calculadoras unificadas', acento: true },
          { valor: '100% offline', etiqueta: 'sin registro ni pasos extra' },
        ]}
      />

      {/* Selector táctil unificado de las 8 calculadoras */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {selectorCalculadoras.map((item) => {
          const Icono = item.icono;
          const activo = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => seleccionarTab(item.id)}
              className={`min-h-[60px] p-2.5 rounded-2xl border transition flex flex-col items-center justify-center gap-1 text-center ${
                activo
                  ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent shadow-xs'
                  : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
              }`}
            >
              <Icono className="w-4 h-4 shrink-0" />
              <span className="text-[11px] font-black leading-tight line-clamp-2">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. BÁSICA / CIENTÍFICA */}
      {tab === 'cientifica' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setModoCientifico((v) => !v)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border transition ${
                    modoCientifico
                      ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
                      : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                  }`}
                >
                  {modoCientifico ? 'Científica activa' : '+ Funciones científicas'}
                </button>
                {modoCientifico && (
                  <button
                    type="button"
                    onClick={() => setUsarGrados((g) => !g)}
                    className="min-h-[36px] px-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-black"
                  >
                    {usarGrados ? 'DEG' : 'RAD'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={async () => {
                  const val = previewVivo ?? resultado;
                  try {
                    await navigator.clipboard.writeText(val);
                    setCopiadoCalc(true);
                    window.setTimeout(() => setCopiadoCalc(false), 1600);
                    mostrarToast('Copiado al portapapeles');
                  } catch {
                    // ignorar
                  }
                }}
                className="min-h-[36px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] border border-transparent inline-flex items-center gap-1.5 transition active:scale-[0.98]"
              >
                {copiadoCalc ? <Check className="w-3.5 h-3.5 text-[#2563EB]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiadoCalc ? 'Copiado' : 'Copiar resultado'}</span>
              </button>
            </div>

            {/* Pantalla interactiva con preview automático */}
            <div className="p-4 rounded-2xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155] text-right space-y-1 min-h-[108px] flex flex-col justify-end">
              <div className="text-base text-[#60A5FA] font-bold break-all tabular-nums min-h-[24px]">
                {expresion || '0'}
              </div>
              <div className="text-3xl sm:text-4xl font-black tabular-nums truncate">
                {errorCalc ? (
                  <span className="text-rose-300 text-lg">{errorCalc}</span>
                ) : previewVivo !== null && previewVivo !== expresion ? (
                  <span className="text-[#F8FAFC]/90">= {previewVivo}</span>
                ) : (
                  resultado
                )}
              </div>
            </div>

            {modoCientifico && (
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'sin', val: 'sin(' },
                  { label: 'cos', val: 'cos(' },
                  { label: 'tan', val: 'tan(' },
                  { label: '√', val: 'sqrt(' },
                  { label: 'xʸ', val: '^' },
                  { label: 'log', val: 'log(' },
                  { label: 'ln', val: 'ln(' },
                  { label: 'π', val: 'pi' },
                  { label: '(', val: '(' },
                  { label: ')', val: ')' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => agregarToken(btn.val)}
                    className="min-h-[42px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] text-xs sm:text-sm font-bold text-[#2563EB] dark:text-[#60A5FA] transition active:scale-95"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  setExpresion('');
                  setResultado('0');
                  setErrorCalc(null);
                }}
                className="min-h-[54px] rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 font-black text-sm active:scale-95 transition"
              >
                AC
              </button>
              <button
                type="button"
                onClick={() => setExpresion((p) => p.slice(0, -1))}
                className="min-h-[54px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] font-bold flex items-center justify-center active:scale-95 transition"
                aria-label="Borrar"
              >
                <Delete className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => agregarToken('%')}
                className="min-h-[54px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-[#2563EB] dark:text-[#60A5FA] font-black text-base active:scale-95 transition"
              >
                %
              </button>
              <button
                type="button"
                onClick={() => agregarToken('÷')}
                className="min-h-[54px] rounded-xl bg-[#EFF6FF] dark:bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#60A5FA] font-black text-xl active:scale-95 transition"
              >
                ÷
              </button>

              {['7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+'].map((k) => {
                const esOp = ['×', '-', '+'].includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => agregarToken(k)}
                    className={`min-h-[54px] rounded-xl font-black text-xl transition active:scale-95 tabular-nums ${
                      esOp
                        ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#60A5FA]'
                        : 'bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB]'
                    }`}
                  >
                    {k}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => agregarToken('0')}
                className="col-span-2 min-h-[54px] rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-black text-xl tabular-nums active:scale-95 transition"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => agregarToken('.')}
                className="min-h-[54px] rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-black text-xl active:scale-95 transition"
              >
                .
              </button>
              <button
                type="button"
                onClick={calcularAhora}
                className="min-h-[54px] rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-2xl active:scale-95 transition"
              >
                =
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Historial (toca para reutilizar)</span>
              </h3>
              {historial.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const respaldo = [...historial];
                    setHistorial([]);
                    mostrarToast({
                      mensaje: 'Historial borrado',
                      tipo: 'alerta',
                      deshacer: () => {
                        setHistorial(respaldo);
                        mostrarToast('Historial restaurado');
                      },
                    });
                  }}
                  className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:text-rose-600 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>

            {historial.length === 0 ? (
              <EmptyState
                compacto
                icono={History}
                variante="crear"
                titulo="Historial aún vacío"
                descripcion="El resultado aparece en vivo mientras escribes. Pulsa = para guardar cálculos y reutilizarlos luego."
                etiquetaAccion="Probar cálculo (125 × 1.16)"
                onAccion={() => {
                  setExpresion('125×1.16');
                  setHistorial([
                    {
                      id: `h-${Date.now()}`,
                      expresion: '125×1.16',
                      resultado: '145',
                    },
                  ]);
                }}
              />
            ) : (
              <div className="divide-y divide-[#F1F5F9] dark:divide-[#334155] max-h-[380px] overflow-y-auto">
                {historial.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setExpresion(h.resultado);
                      setResultado(h.resultado);
                    }}
                    className="w-full py-2.5 text-right hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A] rounded-lg px-2 transition"
                  >
                    <div className="text-xs text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                      {h.expresion} =
                    </div>
                    <div className="text-base font-black text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                      {h.resultado}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. CONVERSOR TOTAL Y COCINA */}
      {tab === 'unidades' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(MAGNITUDES) as MagnitudId[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => cambiarMagnitud(m)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border transition ${
                  magnitud === m
                    ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB]'
                    : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                }`}
              >
                {MAGNITUDES[m].nombre}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-4">
            {magnitud === 'cocina' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1] mr-1">
                  Ingrediente:
                </span>
                {DENSIDADES_COCINA.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDensidadCocina(d.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition ${
                      densidadCocina === d.id
                        ? 'bg-[#2563EB] text-white border-transparent'
                        : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-end">
              <label className="sm:col-span-3 block space-y-1">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">Cantidad</span>
                <input
                  type="number"
                  step="any"
                  value={valorConv}
                  onChange={(e) => setValorConv(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-base font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                />
              </label>

              <label className="sm:col-span-3 block space-y-1">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">De</span>
                <select
                  value={unidadDe}
                  onChange={(e) => setUnidadDe(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {MAGNITUDES[magnitud].unidades.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label} ({u.simbolo})
                    </option>
                  ))}
                </select>
              </label>

              <div className="sm:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const tmp = unidadDe;
                    setUnidadDe(unidadA);
                    setUnidadA(tmp);
                  }}
                  className="min-h-[46px] min-w-[46px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center hover:border-[#2563EB]"
                  aria-label="Invertir"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              <label className="sm:col-span-4 block space-y-1">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">A</span>
                <select
                  value={unidadA}
                  onChange={(e) => setUnidadA(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {MAGNITUDES[magnitud].unidades.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label} ({u.simbolo})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Valores rápidos interactivos */}
            <div className="flex flex-wrap gap-1.5">
              {(magnitud === 'temperatura' ? ['150', '180', '200', '220', '37'] : ['0.5', '1', '2', '5', '10', '100']).map(
                (v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setValorConv(v)}
                    className="min-h-[34px] px-3 rounded-lg bg-[#F1F5F9] dark:bg-[#0F172A] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] border border-transparent tabular-nums"
                  >
                    {v}
                  </button>
                )
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155] flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#60A5FA] block">Resultado instantáneo</span>
                <span className="text-2xl sm:text-3xl font-black tabular-nums">
                  {resultadoConv}{' '}
                  {MAGNITUDES[magnitud].unidades.find((u) => u.id === unidadA)?.simbolo}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const simbolo = MAGNITUDES[magnitud].unidades.find((u) => u.id === unidadA)?.simbolo || '';
                  copiarResultadoTexto(`${resultadoConv} ${simbolo}`.trim());
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-[0.98]"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar resultado</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {MAGNITUDES[magnitud].unidades.map((u) => {
                const n = parseFloat(valorConv);
                const conv = Number.isFinite(n)
                  ? formatearNumero(convertirUnidadTotal(n, magnitud, unidadDe, u.id, densidadCocina))
                  : '—';
                return (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0]/60 dark:border-[#334155]"
                  >
                    <div className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] truncate">
                      {u.label}
                    </div>
                    <div className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums mt-0.5 truncate">
                      {conv} {u.simbolo}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. PORCENTAJES, DESCUENTOS Y PROPINAS CON SLIDERS INTERACTIVOS */}
      {tab === 'porcentajes' && (
        <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
                  Monto base (precio o cuenta)
                </span>
                <input
                  type="number"
                  step="any"
                  value={montoPct}
                  onChange={(e) => setMontoPct(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#475569] dark:text-[#CBD5E1]">Porcentaje:</span>
                  <span className="text-base font-black text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    {tasaPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={75}
                  value={tasaPct}
                  onChange={(e) => setTasaPct(parseInt(e.target.value, 10))}
                  className="w-full accent-[#2563EB]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[5, 10, 15, 16, 20, 25, 30, 50].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setTasaPct(p)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-black tabular-nums border ${
                        tasaPct === p
                          ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                      }`}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#475569] dark:text-[#CBD5E1]">Dividir entre personas:</span>
                  <span className="text-base font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {personasCuenta}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPersonasCuenta(n)}
                      className={`min-h-[36px] min-w-[38px] rounded-xl text-xs font-black tabular-nums border ${
                        personasCuenta === n
                          ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Panel de 4 resultados instantáneos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
              <div className="p-4 rounded-2xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155] flex flex-col justify-between">
                <span className="text-xs font-bold text-[#60A5FA]">{tasaPct}% del monto</span>
                <span className="text-3xl font-black mt-2">{valorPorcentaje.toFixed(2)}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F1F5F9] dark:bg-[#0F172A] flex flex-col justify-between">
                <span className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
                  Con -{tasaPct}% descuento
                </span>
                <span className="text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-2">
                  {totalMenosPct.toFixed(2)}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F1F5F9] dark:bg-[#0F172A] flex flex-col justify-between">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
                  Con +{tasaPct}% (IVA / propina)
                </span>
                <span className="text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-2">
                  {totalMasPct.toFixed(2)}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#2563EB] dark:bg-[#3B82F6] text-white flex flex-col justify-between">
                <span className="text-xs font-bold text-blue-100">
                  Por persona ({personasCuenta})
                </span>
                <span className="text-3xl font-black mt-2">{cuotaPorPersona.toFixed(2)}</span>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    copiarResultadoTexto(
                      `Monto: ${numMonto.toFixed(2)} | ${tasaPct}%: ${valorPorcentaje.toFixed(2)} | Con -${tasaPct}%: ${totalMenosPct.toFixed(2)} | Con +${tasaPct}%: ${totalMasPct.toFixed(2)} | Por persona (${personasCuenta}): ${cuotaPorPersona.toFixed(2)}`
                    )
                  }
                  className="min-h-[40px] px-4 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 transition active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                  <span>Copiar resultado</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. VUELTO MIXTO INTEGRADO */}
      {tab === 'vuelto' && (
        <div className="amano-legacy-view">
          <VueltoMixtoView />
        </div>
      )}

      {/* 5. IVA INTEGRADO */}
      {tab === 'iva' && (
        <div className="amano-legacy-view">
          <ClasificacionIvaView />
        </div>
      )}

      {/* 6. ISLR INTEGRADO */}
      {tab === 'islr' && (
        <div className="amano-legacy-view">
          <IslrCalculadoraView />
        </div>
      )}

      {/* 7. NÓMINA LOTTT INTEGRADA */}
      {tab === 'rrhh' && (
        <div className="amano-legacy-view">
          <RrhhHubView />
        </div>
      )}

      {/* 8. PROMEDIO ACADÉMICO PONDERADO */}
      {tab === 'promedio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                Tus materias y unidades de crédito
              </h3>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">Escala:</span>
                {[20, 10, 100].map((esc) => (
                  <button
                    key={esc}
                    type="button"
                    onClick={() => setEscalaMax(esc)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-black tabular-nums ${
                      escalaMax === esc
                        ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white'
                        : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    0–{esc}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {materias.map((m, idx) => (
                <div key={m.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={m.nombre}
                    onChange={(e) =>
                      setMaterias((prev) =>
                        prev.map((x) => (x.id === m.id ? { ...x, nombre: e.target.value } : x))
                      )
                    }
                    placeholder={`Materia ${idx + 1}`}
                    className="col-span-6 min-h-[42px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max={escalaMax}
                    value={m.nota}
                    onChange={(e) =>
                      setMaterias((prev) =>
                        prev.map((x) => (x.id === m.id ? { ...x, nota: e.target.value } : x))
                      )
                    }
                    placeholder="Nota"
                    className="col-span-3 min-h-[42px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                  />
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={m.creditos}
                    onChange={(e) =>
                      setMaterias((prev) =>
                        prev.map((x) => (x.id === m.id ? { ...x, creditos: e.target.value } : x))
                      )
                    }
                    placeholder="UC"
                    className="col-span-2 min-h-[42px] px-2.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMaterias((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== m.id) : prev))
                    }
                    className="col-span-1 min-h-[42px] rounded-xl text-[#475569] hover:text-rose-600 flex items-center justify-center"
                    aria-label="Eliminar materia"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setMaterias((prev) => [
                  ...prev,
                  { id: `m-${Date.now()}`, nombre: `Materia ${prev.length + 1}`, nota: '16', creditos: '3' },
                ])
              }
              className="min-h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-xs font-black text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar materia</span>
            </button>
          </div>

          <div className="lg:col-span-4 space-y-3 tabular-nums">
            <div className="p-5 rounded-2xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155] space-y-1">
              <div className="text-xs font-bold text-[#60A5FA]">Índice Ponderado</div>
              <div className="text-4xl font-black">
                {resumenPromedio.ponderado.toFixed(2)}
                <span className="text-base text-[#60A5FA] font-bold"> / {escalaMax}</span>
              </div>
              <div className="text-xs text-white/75 pt-1">
                Total créditos: {resumenPromedio.totalCreditos} UC
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between">
              <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">Promedio simple</span>
              <span className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                {resumenPromedio.simple.toFixed(2)}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                copiarResultadoTexto(
                  `Índice ponderado: ${resumenPromedio.ponderado.toFixed(2)}/${escalaMax} (${resumenPromedio.totalCreditos} UC) · Promedio simple: ${resumenPromedio.simple.toFixed(2)}`
                )
              }
              className="w-full min-h-[42px] px-4 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar resultado</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
