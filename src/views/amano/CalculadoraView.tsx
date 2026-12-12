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
import { VistaActiva } from '../../config/toolRegistry';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  PageHeader,
} from '../../components/ui/DesignSystem';
import {
  IconBorrarTecla,
  IconCalcCientifica,
  IconCheck,
  IconConversor,
  IconCopiar,
  IconEliminar,
  IconHistorial,
  IconIslr,
  IconIva,
  IconMas,
  IconNomina,
  IconPorcentajes,
  IconPromedio,
  IconVuelto,
} from '../../components/brand/AManoIcons';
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
    { id: 'cientifica', label: 'Básica / Científica', icono: IconCalcCientifica },
    { id: 'unidades', label: 'Conversor y Cocina', icono: IconConversor },
    { id: 'porcentajes', label: '% y Propinas', icono: IconPorcentajes },
    { id: 'vuelto', label: 'Vuelto Mixto', icono: IconVuelto },
    { id: 'iva', label: 'IVA', icono: IconIva },
    { id: 'islr', label: 'ISLR', icono: IconIslr },
    { id: 'rrhh', label: 'Nómina LOTTT', icono: IconNomina },
    { id: 'promedio', label: 'Promedio Notas', icono: IconPromedio },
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
    <div className="space-y-3.5 sm:space-y-5">
      <PageHeader
        moduloId="calculadora"
        titulo="Calculadora A MANO"
        descripcion="Todas las calculadoras reunidas en un solo lugar. Toca la que necesites y obtén resultados al instante."
        herramientaId={herramientaIdActiva}
        estadisticas={[
          { valor: selectorCalculadoras.length, etiqueta: 'calculadoras unificadas', acento: true },
          { valor: '100% offline', etiqueta: 'sin registro ni pasos extra' },
        ]}
      />

      {/* Selector unificado y directo de las 8 calculadoras (carrusel limpio en móvil · rejilla en escritorio) */}
      <div className="flex overflow-x-auto scrollbar-none gap-1.5 pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-8 sm:gap-2 sm:pb-0">
        {selectorCalculadoras.map((item) => {
          const Icono = item.icono;
          const activo = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => seleccionarTab(item.id)}
              className={`relative min-w-[92px] sm:min-w-0 shrink-0 min-h-[50px] sm:min-h-[62px] p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border transition-all duration-150 flex flex-col items-center justify-center gap-1 sm:gap-1.5 text-center ${
                activo
                  ? 'bg-[#102A43] dark:bg-[#3979C9] text-white border-transparent shadow-xs'
                  : 'bg-white dark:bg-[#14243A] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
              }`}
            >
              {activo && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3.5 sm:inset-x-4 top-0 h-[2px] rounded-b-full bg-[#F5C928]"
                />
              )}
              <Icono
                className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${
                  activo
                    ? 'text-[#F5C928] amano-icon-on-accent'
                    : 'text-[#1456A0] dark:text-[#63A4FF]'
                }`}
              />
              <span className="text-[11px] font-black leading-tight line-clamp-2">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. BÁSICA / CIENTÍFICA */}
      {tab === 'cientifica' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
          <div className={`lg:col-span-7 ${AMANO_CARD_CLASS} p-3.5 sm:p-5 space-y-2.5 sm:space-y-3.5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setModoCientifico((v) => !v)}
                  className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold border transition ${
                    modoCientifico
                      ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                      : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854]'
                  }`}
                >
                  {modoCientifico ? 'Científica activa' : '+ Funciones científicas'}
                </button>
                {modoCientifico && (
                  <button
                    type="button"
                    onClick={() => setUsarGrados((g) => !g)}
                    className="min-h-[34px] sm:min-h-[36px] px-2.5 rounded-xl bg-[#F5C928] text-[#102A43] text-xs font-black"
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
                className="min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] text-[11px] sm:text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] border border-[#E2E7EE] dark:border-[#233854] inline-flex items-center gap-1.5 transition active:scale-[0.98]"
              >
                {copiadoCalc ? <IconCheck className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" /> : <IconCopiar className="w-3.5 h-3.5" />}
                <span>{copiadoCalc ? 'Copiado' : 'Copiar resultado'}</span>
              </button>
            </div>

            {/* Pantalla interactiva con preview automático */}
            <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854] text-right space-y-1 min-h-[86px] sm:min-h-[108px] flex flex-col justify-end">
              <div className="text-sm sm:text-base text-[#F5C928] font-bold break-all tabular-nums min-h-[20px] sm:min-h-[24px]">
                {expresion || '0'}
              </div>
              <div className="text-2xl sm:text-4xl font-black tabular-nums truncate">
                {errorCalc ? (
                  <span className="text-[#E34A59] text-lg">{errorCalc}</span>
                ) : previewVivo !== null && previewVivo !== expresion ? (
                  <span className="text-white/90">= {previewVivo}</span>
                ) : (
                  resultado
                )}
              </div>
            </div>

            {modoCientifico && (
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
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
                    className="min-h-[40px] sm:min-h-[42px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] hover:bg-[#E2E7EE] dark:hover:bg-[#1B2F4A] border border-[#E2E7EE] dark:border-[#233854] text-xs sm:text-sm font-bold text-[#1456A0] dark:text-[#63A4FF] transition active:scale-95"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setExpresion('');
                  setResultado('0');
                  setErrorCalc(null);
                }}
                className="min-h-[48px] sm:min-h-[54px] rounded-xl bg-[#D7263D]/12 dark:bg-[#E34A59]/20 text-[#D7263D] dark:text-[#E34A59] font-black text-sm active:scale-95 transition"
              >
                AC
              </button>
              <button
                type="button"
                onClick={() => setExpresion((p) => p.slice(0, -1))}
                className="min-h-[48px] sm:min-h-[54px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] font-bold flex items-center justify-center active:scale-95 transition"
                aria-label="Borrar"
              >
                <IconBorrarTecla className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => agregarToken('%')}
                className="min-h-[48px] sm:min-h-[54px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#1456A0] dark:text-[#63A4FF] font-black text-base active:scale-95 transition"
              >
                %
              </button>
              <button
                type="button"
                onClick={() => agregarToken('÷')}
                className="min-h-[48px] sm:min-h-[54px] rounded-xl bg-[#1456A0]/12 dark:bg-[#3979C9]/28 text-[#1456A0] dark:text-[#63A4FF] font-black text-xl active:scale-95 transition"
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
                    className={`min-h-[48px] sm:min-h-[54px] rounded-xl font-black text-lg sm:text-xl transition active:scale-95 tabular-nums ${
                      esOp
                        ? 'bg-[#1456A0]/12 dark:bg-[#3979C9]/28 text-[#1456A0] dark:text-[#63A4FF]'
                        : 'bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                    }`}
                  >
                    {k}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => agregarToken('0')}
                className="col-span-2 min-h-[48px] sm:min-h-[54px] rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] font-black text-lg sm:text-xl tabular-nums active:scale-95 transition"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => agregarToken('.')}
                className="min-h-[48px] sm:min-h-[54px] rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] font-black text-lg sm:text-xl active:scale-95 transition"
              >
                .
              </button>
              <button
                type="button"
                onClick={calcularAhora}
                className="min-h-[48px] sm:min-h-[54px] rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white font-black text-xl sm:text-2xl active:scale-95 transition"
              >
                =
              </button>
            </div>
          </div>

          <div className={`lg:col-span-5 ${AMANO_CARD_CLASS} p-5 space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
                <IconHistorial className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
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
                  className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] inline-flex items-center gap-1"
                >
                  <IconEliminar className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>

            {historial.length === 0 ? (
              <EmptyState
                compacto
                icono={IconHistorial}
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
              <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854] max-h-[380px] overflow-y-auto">
                {historial.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setExpresion(h.resultado);
                      setResultado(h.resultado);
                    }}
                    className="w-full py-2.5 text-right hover:bg-[#F1F3F6] dark:hover:bg-[#0D1726] rounded-lg px-2 transition"
                  >
                    <div className="text-xs text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                      {h.expresion} =
                    </div>
                    <div className="text-base font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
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
                    ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                    : 'bg-white dark:bg-[#14243A] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854]'
                }`}
              >
                {MAGNITUDES[m].nombre}
              </button>
            ))}
          </div>

          <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            {magnitud === 'cocina' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE] mr-1">
                  Ingrediente:
                </span>
                {DENSIDADES_COCINA.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDensidadCocina(d.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition ${
                      densidadCocina === d.id
                        ? 'bg-[#F5C928] text-[#102A43] border-transparent'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-end">
              <label className="sm:col-span-3 block space-y-1">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">Cantidad</span>
                <input
                  type="number"
                  step="any"
                  value={valorConv}
                  onChange={(e) => setValorConv(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} text-base font-black tabular-nums`}
                />
              </label>

              <label className="sm:col-span-3 block space-y-1">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">De</span>
                <select
                  value={unidadDe}
                  onChange={(e) => setUnidadDe(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} font-bold`}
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
                  className="min-h-[46px] min-w-[46px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#1456A0] dark:text-[#63A4FF] flex items-center justify-center hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition"
                  aria-label="Invertir"
                >
                  <IconConversor className="w-4 h-4" />
                </button>
              </div>

              <label className="sm:col-span-4 block space-y-1">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">A</span>
                <select
                  value={unidadA}
                  onChange={(e) => setUnidadA(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} font-bold`}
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
                    className="min-h-[34px] px-3 rounded-lg bg-[#F1F3F6] dark:bg-[#0D1726] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] border border-[#E2E7EE] dark:border-[#233854] tabular-nums"
                  >
                    {v}
                  </button>
                )
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854] flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#F5C928] block">Resultado instantáneo</span>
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
                className="min-h-[38px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-[0.98]"
              >
                <IconCopiar className="w-3.5 h-3.5 amano-icon-on-accent" />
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
                    className={`p-3 ${AMANO_SUBCARD_CLASS}`}
                  >
                    <div className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] truncate">
                      {u.label}
                    </div>
                    <div className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums mt-0.5 truncate">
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
        <div className={`${AMANO_CARD_CLASS} p-5 space-y-5`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
                  Monto base (precio o cuenta)
                </span>
                <input
                  type="number"
                  step="any"
                  value={montoPct}
                  onChange={(e) => setMontoPct(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} min-h-[48px] text-xl font-black tabular-nums`}
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">Porcentaje:</span>
                  <span className="text-base font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                    {tasaPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={75}
                  value={tasaPct}
                  onChange={(e) => setTasaPct(parseInt(e.target.value, 10))}
                  className="w-full accent-[#1456A0] dark:accent-[#63A4FF]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[5, 10, 15, 16, 20, 25, 30, 50].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setTasaPct(p)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-black tabular-nums border ${
                        tasaPct === p
                          ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                          : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854]'
                      }`}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">Dividir entre personas:</span>
                  <span className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums">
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
                          ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                          : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854]'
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
              <div className="p-4 rounded-2xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854] flex flex-col justify-between">
                <span className="text-xs font-bold text-[#F5C928]">{tasaPct}% del monto</span>
                <span className="text-3xl font-black mt-2">{valorPorcentaje.toFixed(2)}</span>
              </div>
              <div className={`p-4 ${AMANO_SUBCARD_CLASS} flex flex-col justify-between`}>
                <span className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF]">
                  Con -{tasaPct}% descuento
                </span>
                <span className="text-3xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-2">
                  {totalMenosPct.toFixed(2)}
                </span>
              </div>
              <div className={`p-4 ${AMANO_SUBCARD_CLASS} flex flex-col justify-between`}>
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
                  Con +{tasaPct}% (IVA / propina)
                </span>
                <span className="text-3xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-2">
                  {totalMasPct.toFixed(2)}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#1456A0] text-white flex flex-col justify-between">
                <span className="text-xs font-bold text-[#F5C928]">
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
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconCopiar className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                  <span>Copiar resultado</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. VUELTO MIXTO INTEGRADO */}
      {tab === 'vuelto' && <VueltoMixtoView />}

      {/* 5. IVA INTEGRADO */}
      {tab === 'iva' && <ClasificacionIvaView />}

      {/* 6. ISLR INTEGRADO */}
      {tab === 'islr' && <IslrCalculadoraView />}

      {/* 7. NÓMINA LOTTT INTEGRADA */}
      {tab === 'rrhh' && <RrhhHubView />}

      {/* 8. PROMEDIO ACADÉMICO PONDERADO */}
      {tab === 'promedio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-8 ${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                Tus materias y unidades de crédito
              </h3>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">Escala:</span>
                {[20, 10, 100].map((esc) => (
                  <button
                    key={esc}
                    type="button"
                    onClick={() => setEscalaMax(esc)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-black tabular-nums ${
                      escalaMax === esc
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA]'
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
                    className="col-span-6 min-h-[42px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-sm font-bold text-[#102A43] dark:text-[#F5F7FA]"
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
                    className="col-span-3 min-h-[42px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-sm font-black text-[#102A43] dark:text-[#F5F7FA] tabular-nums"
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
                    className="col-span-2 min-h-[42px] px-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-sm font-bold text-[#102A43] dark:text-[#F5F7FA] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMaterias((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== m.id) : prev))
                    }
                    className="col-span-1 min-h-[42px] rounded-xl text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] flex items-center justify-center"
                    aria-label="Eliminar materia"
                  >
                    <IconEliminar className="w-4 h-4" />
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
              className="min-h-[42px] px-4 rounded-xl border border-[#E2E7EE] dark:border-[#233854] text-xs font-black text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] inline-flex items-center gap-1.5"
            >
              <IconMas className="w-4 h-4" />
              <span>Agregar materia</span>
            </button>
          </div>

          <div className="lg:col-span-4 space-y-3 tabular-nums">
            <div className="p-5 rounded-2xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854] space-y-1">
              <div className="text-xs font-bold text-[#F5C928]">Índice Ponderado</div>
              <div className="text-4xl font-black">
                {resumenPromedio.ponderado.toFixed(2)}
                <span className="text-base text-[#F5C928] font-bold"> / {escalaMax}</span>
              </div>
              <div className="text-xs text-[#CBD5E1] pt-1">
                Total créditos: {resumenPromedio.totalCreditos} UC
              </div>
            </div>

            <div className={`p-4 ${AMANO_CARD_CLASS} flex items-center justify-between`}>
              <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">Promedio simple</span>
              <span className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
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
              className={`${AMANO_BTN_PRIMARY} w-full`}
            >
              <IconCopiar className="w-3.5 h-3.5 amano-icon-on-accent" />
              <span>Copiar resultado</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
