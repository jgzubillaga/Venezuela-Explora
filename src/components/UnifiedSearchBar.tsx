/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Buscador Inteligente Unificado de A MANO.
 * Lee directamente del Registro Central de Herramientas (7 módulos), recetas locales,
 * territorio, códigos postales, cédula, directorio, transporte, hoteles, patrimonio y Pulso VE.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Camera,
  Clock,
  Compass,
  IdCard,
  Landmark,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Palmtree,
  Radio,
  Route,
  ScanBarcode,
  Search,
  SearchX,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { RECETAS_AMANO } from '../data/recetasAmanoData';
import {
  VistaActiva,
  buscarHerramientas,
  obtenerModuloMeta,
} from '../config/toolRegistry';
import { registrarUsoHerramientaPorId } from '../services/recientesService';
import { buscarEstablecimientosInteligente } from '../services/directorioService';
import { buscarInfraestructuraTransporte } from '../services/transporteService';
import { buscarHotelesUnificado } from '../services/hotelesService';
import {
  HitoPatrimonial,
  RutaCultural,
  buscarRutasPatrimonio,
} from '../services/rutasPatrimonioService';
import { PulsoServicioResumen, buscarServiciosPulso } from '../services/pulsoService';
import { EstablecimientoAPI } from '../types/directorio';
import { TransporteRegistroAPI } from '../types/transporte';
import { HotelDestino, HotelEstablecimiento, ParqueNacionalHDV } from '../types/hoteles';

interface UnifiedSearchBarProps {
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
  onSeleccionarEstado: (estadoId: string, municipioId?: string, parroquiaId?: string) => void;
  autoFocus?: boolean;
  onNavegar?: () => void;
  tamano?: 'hero' | 'compact' | 'modal';
  mostrarBotonEscaner?: boolean;
  inputId?: string;
}

interface OpcionBusqueda {
  id: string;
  titulo: string;
  subtitulo: string;
  icono: React.ReactNode;
  iconBoxClassName: string;
  destacado?: boolean;
  accion: () => void;
}

interface SeccionBusqueda {
  id: string;
  titulo?: string;
  tituloClassName?: string;
  verTodos?: {
    etiqueta: string;
    onClick: () => void;
  };
  items: OpcionBusqueda[];
}

const STORAGE_KEY_RECIENTES = 'amano_busquedas_recientes_v1';

const SUGERENCIAS_RAPIDAS = [
  'Marcadores NBA',
  'Recetas con pollo',
  'Tasas BCV',
  'Pago Móvil',
  'GPS coordenadas',
  'Conversor unidades',
];

function extraerCedulaClara(q: string): { nac: 'V' | 'E'; num: string } | null {
  const clean = q.trim().toUpperCase();
  if (!clean) return null;

  // Requiere prefijo explícito V/E (ej. V12345678, V-12345678, E-12.345.678)
  const conPrefijo = clean.match(/^([VE])[-\s]?(\d{1,3}(?:\.\d{3}){1,2}|\d{5,9})$/);
  if (conPrefijo) {
    const numLimpio = conPrefijo[2].replace(/\./g, '');
    if (numLimpio.length >= 5 && numLimpio.length <= 9) {
      return { nac: conPrefijo[1] as 'V' | 'E', num: numLimpio };
    }
  }

  // O formato claro de cédula con puntos de miles (ej. 12.345.678 o 6.543.210)
  const conPuntos = clean.match(/^(\d{1,2}\.\d{3}\.\d{3})$/);
  if (conPuntos) {
    return { nac: 'V', num: conPuntos[1].replace(/\./g, '') };
  }

  return null;
}

function esConsultaSensible(q: string): boolean {
  const clean = q.trim().toUpperCase();
  if (extraerCedulaClara(clean)) return true;
  if (/^\d{7,9}$/.test(clean)) return true;
  if (/^[JGVECP]-?\d{6,9}-?\d?$/.test(clean)) return true;
  return false;
}

function leerRecientes(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RECIENTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === 'string' && x.trim().length >= 2).slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function guardarReciente(q: string): string[] {
  const clean = q.trim();
  if (clean.length < 2 || esConsultaSensible(clean)) return leerRecientes();
  const actuales = leerRecientes().filter((item) => item.toLowerCase() !== clean.toLowerCase());
  const nuevos = [clean, ...actuales].slice(0, 5);
  try {
    window.localStorage.setItem(STORAGE_KEY_RECIENTES, JSON.stringify(nuevos));
  } catch {
    // ignorar
  }
  return nuevos;
}

interface FilaResultadoBusquedaProps {
  id: string;
  opcion: OpcionBusqueda;
  activo: boolean;
  onMouseEnter: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}

const FilaResultadoBusqueda: React.FC<FilaResultadoBusquedaProps> = ({
  id,
  opcion,
  activo,
  onMouseEnter,
  buttonRef,
}) => (
  <button
    id={id}
    ref={buttonRef}
    type="button"
    role="option"
    aria-selected={activo}
    onClick={opcion.accion}
    onMouseEnter={onMouseEnter}
    className={`w-full text-left flex items-center justify-between gap-3 transition-colors group ${
      opcion.destacado
        ? activo
          ? 'p-3.5 bg-[#DBEAFE] dark:bg-[#3B82F6]/25'
          : 'p-3.5 bg-[#EFF6FF] dark:bg-[#3B82F6]/16 hover:bg-[#DBEAFE] dark:hover:bg-[#3B82F6]/25'
        : activo
        ? 'px-4 py-2.5 bg-[#EFF6FF] dark:bg-[#3B82F6]/16'
        : 'px-4 py-2.5 hover:bg-[#F8FAFC] dark:hover:bg-[#0F172A]'
    }`}
  >
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`${
          opcion.destacado ? 'w-9 h-9' : 'w-8 h-8'
        } rounded-xl flex items-center justify-center shrink-0 ${opcion.iconBoxClassName}`}
      >
        {opcion.icono}
      </div>
      <div className="min-w-0">
        <div className="text-xs sm:text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] truncate">
          {opcion.titulo}
        </div>
        <div
          className={`text-xs truncate ${
            opcion.destacado
              ? 'text-[#475569] dark:text-[#CBD5E1]'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          {opcion.subtitulo}
        </div>
      </div>
    </div>
    <ArrowRight
      className={`w-4 h-4 shrink-0 transition-colors ${
        activo || opcion.destacado
          ? 'text-[#2563EB] dark:text-[#60A5FA]'
          : 'text-[#94A3B8] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA]'
      }`}
    />
  </button>
);

export const UnifiedSearchBar: React.FC<UnifiedSearchBarProps> = ({
  onCambiarVista,
  onSeleccionarEstado,
  autoFocus = false,
  onNavegar,
  tamano = 'hero',
  mostrarBotonEscaner = true,
  inputId,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [enfocado, setEnfocado] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);
  const [recientes, setRecientes] = useState<string[]>(() => leerRecientes());
  const [cargandoRemoto, setCargandoRemoto] = useState(false);
  const [esMovil, setEsMovil] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const [resultadosDirectorio, setResultadosDirectorio] = useState<EstablecimientoAPI[]>([]);
  const [totalDirectorioMatch, setTotalDirectorioMatch] = useState(0);
  const [resultadosTransporte, setResultadosTransporte] = useState<TransporteRegistroAPI[]>([]);
  const [totalTransporteMatch, setTotalTransporteMatch] = useState(0);
  const [resultadosHoteles, setResultadosHoteles] = useState<HotelEstablecimiento[]>([]);
  const [resultadosDestinosTur, setResultadosDestinosTur] = useState<HotelDestino[]>([]);
  const [resultadosParquesTur, setResultadosParquesTur] = useState<ParqueNacionalHDV[]>([]);
  const [resultadosRutasCult, setResultadosRutasCult] = useState<RutaCultural[]>([]);
  const [resultadosHitosPatr, setResultadosHitosPatr] = useState<HitoPatrimonial[]>([]);
  const [resultadosPulso, setResultadosPulso] = useState<PulsoServicioResumen[]>([]);

  const contenedorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const actualizar = () => setEsMovil(mq.matches);
    actualizar();
    mq.addEventListener('change', actualizar);
    return () => mq.removeEventListener('change', actualizar);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setEnfocado(false);
        setIndiceActivo(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Consulta remota debounced
  useEffect(() => {
    const q = busqueda.trim();
    if (q.length < 3 || /^\d+$/.test(q) || Boolean(extraerCedulaClara(q)) || /^[JGVECP]-?\d/i.test(q)) {
      setResultadosDirectorio([]);
      setTotalDirectorioMatch(0);
      setResultadosTransporte([]);
      setTotalTransporteMatch(0);
      setResultadosHoteles([]);
      setResultadosDestinosTur([]);
      setResultadosParquesTur([]);
      setResultadosRutasCult([]);
      setResultadosHitosPatr([]);
      setResultadosPulso([]);
      setCargandoRemoto(false);
      return;
    }

    const controller = new AbortController();
    setCargandoRemoto(true);

    const timer = setTimeout(() => {
      Promise.allSettled([
        buscarEstablecimientosInteligente(q, 1, 3),
        buscarInfraestructuraTransporte(q, 1, 3, controller.signal),
        buscarHotelesUnificado(q, 3, controller.signal),
        buscarRutasPatrimonio(q, 3, controller.signal),
        buscarServiciosPulso(q, 3, controller.signal),
      ]).then(([dirRes, trnRes, hotRes, patRes, pulsoRes]) => {
        if (controller.signal.aborted) return;

        if (dirRes.status === 'fulfilled') {
          setResultadosDirectorio(dirRes.value.resultados || []);
          setTotalDirectorioMatch(dirRes.value.total || 0);
        } else {
          setResultadosDirectorio([]);
          setTotalDirectorioMatch(0);
        }

        if (trnRes.status === 'fulfilled') {
          setResultadosTransporte(trnRes.value.resultados || []);
          setTotalTransporteMatch(trnRes.value.total || 0);
        } else {
          setResultadosTransporte([]);
          setTotalTransporteMatch(0);
        }

        if (hotRes.status === 'fulfilled') {
          setResultadosHoteles(hotRes.value.establecimientos || []);
          setResultadosDestinosTur(hotRes.value.destinos || []);
          setResultadosParquesTur(hotRes.value.parques || []);
        } else {
          setResultadosHoteles([]);
          setResultadosDestinosTur([]);
          setResultadosParquesTur([]);
        }

        if (patRes.status === 'fulfilled') {
          setResultadosRutasCult(patRes.value.rutas || []);
          setResultadosHitosPatr(patRes.value.hitos || []);
        } else {
          setResultadosRutasCult([]);
          setResultadosHitosPatr([]);
        }

        if (pulsoRes.status === 'fulfilled') {
          setResultadosPulso(pulsoRes.value.servicios || []);
        } else {
          setResultadosPulso([]);
        }

        setCargandoRemoto(false);
      });
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [busqueda]);

  const completarNavegacion = useCallback(
    (textoConsulta?: string) => {
      if (textoConsulta) setRecientes(guardarReciente(textoConsulta));
      setBusqueda('');
      setEnfocado(false);
      setIndiceActivo(-1);
      onNavegar?.();
    },
    [onNavegar]
  );

  const abrirEscaner = useCallback(() => {
    registrarUsoHerramientaPorId('com-nutricion');
    onCambiarVista('comida', 'tab=nutricion&escaner=1');
    completarNavegacion();
  }, [onCambiarVista, completarNavegacion]);

  // Detección inmediata: Código Postal o Cédula (requiere prefijo V/E o formato claro con puntos)
  const deteccionEspecial = useMemo<OpcionBusqueda | null>(() => {
    const q = busqueda.trim().toUpperCase();
    if (!q) return null;

    const cpMatch = q.match(/^(?:CP\s*)?(\d{4})$/);
    if (cpMatch) {
      const num = cpMatch[1];
      return {
        id: `det-cp-${num}`,
        titulo: `Consultar Código Postal ${num}`,
        subtitulo: 'Zonas, parroquias y municipios (Guía IPOSTEL)',
        icono: <Mail className="w-4 h-4" />,
        iconBoxClassName: 'bg-[#2563EB] dark:bg-[#3B82F6] text-white',
        destacado: true,
        accion: () => {
          onCambiarVista('territorio', `codigo_postal=${num}`);
          completarNavegacion(`CP ${num}`);
        },
      };
    }

    const cedula = extraerCedulaClara(q);
    if (cedula) {
      return {
        id: `det-ced-${cedula.nac}-${cedula.num}`,
        titulo: `Consultar Cédula ${cedula.nac}-${cedula.num}`,
        subtitulo: 'Identidad oficial y ficha territorial',
        icono: <IdCard className="w-4 h-4" />,
        iconBoxClassName: 'bg-[#2563EB] dark:bg-[#3B82F6] text-white',
        destacado: true,
        accion: () => {
          onCambiarVista('personas', `tab=cedula&nac=${cedula.nac}&cedula=${cedula.num}`);
          completarNavegacion();
        },
      };
    }

    return null;
  }, [busqueda, onCambiarVista, completarNavegacion]);

  // Coincidencias locales: Registro Central A MANO + Recetas + Territorio
  const { resultadosHerramientas, resultadosRecetas, resultadosTerritorio } = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    if (!q || q.length < 2) {
      return { resultadosHerramientas: [], resultadosRecetas: [], resultadosTerritorio: [] };
    }

    const herr: OpcionBusqueda[] = buscarHerramientas(q)
      .slice(0, 6)
      .map((h) => {
        const Icono = h.icono;
        return {
          id: `herr-${h.id}`,
          titulo: h.titulo,
          subtitulo: `${obtenerModuloMeta(h.moduloId).nombreCorto} · ${h.subtitulo}`,
          icono: <Icono className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 text-[#2563EB] dark:text-[#60A5FA]',
          accion: () => {
            registrarUsoHerramientaPorId(h.id);
            onCambiarVista(h.vista, h.query);
            completarNavegacion(h.titulo);
          },
        };
      });

    const recs: OpcionBusqueda[] = RECETAS_AMANO.filter(
      (r) =>
        r.nombre.toLowerCase().includes(q) ||
        r.ingredientes.some((i) => i.nombre.toLowerCase().includes(q))
    )
      .slice(0, 3)
      .map((r) => ({
        id: `rec-${r.id}`,
        titulo: r.nombre,
        subtitulo: `${r.categoria} · ${r.tiempoMin} min`,
        icono: <UtensilsCrossed className="w-4 h-4" />,
        iconBoxClassName: 'bg-[#F59E0B]/14 text-[#F59E0B] dark:text-[#FBBF24]',
        accion: () => {
          registrarUsoHerramientaPorId('com-recetas');
          onCambiarVista('comida', 'tab=recetas');
          completarNavegacion(r.nombre);
        },
      }));

    const terr: OpcionBusqueda[] = [];

    ESTADOS_VENEZUELA.forEach((est) => {
      if (
        est.nombre.toLowerCase().includes(q) ||
        est.capital.toLowerCase().includes(q) ||
        est.codigo.toLowerCase() === q
      ) {
        terr.push({
          id: `est-${est.id}`,
          titulo: est.nombre,
          subtitulo: `Estado · Capital: ${est.capital} · ${est.total_municipios} municipios`,
          icono: <Compass className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#EF4444]/12 text-[#EF4444] dark:text-[#F87171]',
          accion: () => {
            onSeleccionarEstado(est.id);
            completarNavegacion(est.nombre);
          },
        });
      }

      est.municipios.forEach((mun) => {
        if (mun.nombre.toLowerCase().includes(q) || mun.capital.toLowerCase().includes(q)) {
          terr.push({
            id: `mun-${mun.id}`,
            titulo: `Municipio ${mun.nombre}`,
            subtitulo: `Municipio · ${est.nombre} · Capital: ${mun.capital}`,
            icono: <Compass className="w-4 h-4" />,
            iconBoxClassName: 'bg-[#EF4444]/12 text-[#EF4444] dark:text-[#F87171]',
            accion: () => {
              onSeleccionarEstado(est.id, mun.id);
              completarNavegacion(mun.nombre);
            },
          });
        }
        mun.parroquias.forEach((pq) => {
          if (pq.nombre.toLowerCase().includes(q)) {
            terr.push({
              id: `pq-${pq.id}`,
              titulo: `Parroquia ${pq.nombre}`,
              subtitulo: `Parroquia · Mnp. ${mun.nombre}, ${est.nombre}`,
              icono: <Layers className="w-4 h-4" />,
              iconBoxClassName: 'bg-[#EF4444]/12 text-[#EF4444] dark:text-[#F87171]',
              accion: () => {
                onSeleccionarEstado(est.id, mun.id, pq.id);
                completarNavegacion(pq.nombre);
              },
            });
          }
        });
      });
    });

    return {
      resultadosHerramientas: herr,
      resultadosRecetas: recs,
      resultadosTerritorio: terr.slice(0, 4),
    };
  }, [busqueda, onCambiarVista, onSeleccionarEstado, completarNavegacion]);

  // Secciones unificadas en orden exacto de visualización (para render y navegación por teclado)
  const seccionesResultados = useMemo<SeccionBusqueda[]>(() => {
    const q = busqueda.trim();
    const secciones: SeccionBusqueda[] = [];

    if (deteccionEspecial) {
      secciones.push({
        id: 'sec-deteccion',
        items: [deteccionEspecial],
      });
    }

    if (resultadosHerramientas.length > 0) {
      secciones.push({
        id: 'sec-herramientas',
        titulo: 'Herramientas A MANO',
        tituloClassName: 'text-[#2563EB] dark:text-[#60A5FA]',
        items: resultadosHerramientas,
      });
    }

    if (resultadosRecetas.length > 0) {
      secciones.push({
        id: 'sec-recetas',
        titulo: 'Comida A MANO · Recetas',
        tituloClassName: 'text-[#D97706] dark:text-[#FBBF24]',
        items: resultadosRecetas,
      });
    }

    if (resultadosTerritorio.length > 0) {
      secciones.push({
        id: 'sec-territorio',
        titulo: 'Territorio',
        tituloClassName: 'text-[#EF4444] dark:text-[#F87171]',
        items: resultadosTerritorio,
      });
    }

    if (resultadosDirectorio.length > 0) {
      secciones.push({
        id: 'sec-directorio',
        titulo: `Servicios (${totalDirectorioMatch.toLocaleString('es-VE')})`,
        tituloClassName: 'text-[#2563EB] dark:text-[#60A5FA]',
        verTodos: {
          etiqueta: 'Ver todos',
          onClick: () => {
            onCambiarVista('directorio', `q=${encodeURIComponent(q)}`);
            completarNavegacion(q);
          },
        },
        items: resultadosDirectorio.map((est) => ({
          id: `dir-${est.id}`,
          titulo: est.nombre,
          subtitulo: `${est.subcategoria_nombre}${est.estado_nombre ? ` · ${est.estado_nombre}` : ''}`,
          icono: <MapPin className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#EF4444]/10 text-[#EF4444] dark:text-[#F87171]',
          accion: () => {
            onCambiarVista('directorio', `id=${encodeURIComponent(est.id)}`);
            completarNavegacion(est.nombre);
          },
        })),
      });
    }

    if (resultadosTransporte.length > 0) {
      secciones.push({
        id: 'sec-transporte',
        titulo: `Transporte (${totalTransporteMatch.toLocaleString('es-VE')})`,
        tituloClassName: 'text-[#6366F1] dark:text-[#818CF8]',
        verTodos: {
          etiqueta: 'Ver todos',
          onClick: () => {
            onCambiarVista('transporte', `q=${encodeURIComponent(q)}`);
            completarNavegacion(q);
          },
        },
        items: resultadosTransporte.map((trn) => ({
          id: `trn-${trn.id}`,
          titulo: trn.nombre,
          subtitulo: `${trn.subcategoria_nombre}${trn.estado_nombre ? ` · ${trn.estado_nombre}` : ''}`,
          icono: <Route className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#6366F1]/12 text-[#6366F1] dark:text-[#818CF8]',
          accion: () => {
            onCambiarVista('transporte', `id=${encodeURIComponent(trn.id)}`);
            completarNavegacion(trn.nombre);
          },
        })),
      });
    }

    if (
      resultadosHoteles.length > 0 ||
      resultadosDestinosTur.length > 0 ||
      resultadosParquesTur.length > 0
    ) {
      const itemsHoteles: OpcionBusqueda[] = [
        ...resultadosHoteles.map((h) => ({
          id: `hdv-${h.id}`,
          titulo: h.nombre,
          subtitulo: `${h.destinoNombre}, ${h.estado}`,
          icono: <BedDouble className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#6366F1]/12 text-[#6366F1] dark:text-[#818CF8]',
          accion: () => {
            onCambiarVista('hoteles', `slug=${encodeURIComponent(h.slug)}`);
            completarNavegacion(h.nombre);
          },
        })),
        ...resultadosDestinosTur.slice(0, 2).map((d) => ({
          id: `dest-${d.id}`,
          titulo: `Destino: ${d.nombre}`,
          subtitulo: d.estado,
          icono: <MapPin className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA]',
          accion: () => {
            onCambiarVista('hoteles', 'tab=destinos');
            completarNavegacion(d.nombre);
          },
        })),
        ...resultadosParquesTur.slice(0, 2).map((p) => ({
          id: `pq-tur-${p.id}`,
          titulo: p.nombre,
          subtitulo: `Parque Nacional · ${p.ubicacion}`,
          icono: <Palmtree className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#10B981]/12 text-[#10B981] dark:text-[#34D399]',
          accion: () => {
            onCambiarVista('hoteles', 'tab=parques');
            completarNavegacion(p.nombre);
          },
        })),
      ];

      secciones.push({
        id: 'sec-hoteles',
        titulo: 'Hoteles y Destinos',
        tituloClassName: 'text-[#6366F1] dark:text-[#818CF8]',
        verTodos: {
          etiqueta: 'Ver todos',
          onClick: () => {
            onCambiarVista('hoteles', `q=${encodeURIComponent(q)}`);
            completarNavegacion(q);
          },
        },
        items: itemsHoteles,
      });
    }

    if (resultadosRutasCult.length > 0 || resultadosHitosPatr.length > 0) {
      const itemsPatrimonio: OpcionBusqueda[] = [
        ...resultadosRutasCult.slice(0, 2).map((r) => ({
          id: `ruta-${r.id}`,
          titulo: r.nombre,
          subtitulo: `${r.municipio}, ${r.estado}`,
          icono: <Landmark className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#8B5CF6]/12 text-[#8B5CF6] dark:text-[#A78BFA]',
          accion: () => {
            onCambiarVista('patrimonio', `tab=rutas&q=${encodeURIComponent(r.nombre)}`);
            completarNavegacion(r.nombre);
          },
        })),
        ...resultadosHitosPatr.slice(0, 2).map((h) => ({
          id: `hito-${h.id}`,
          titulo: h.nombre,
          subtitulo: h.estado,
          icono: <Landmark className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#8B5CF6]/12 text-[#8B5CF6] dark:text-[#A78BFA]',
          accion: () => {
            onCambiarVista('patrimonio', `tab=hitos&q=${encodeURIComponent(h.nombre)}`);
            completarNavegacion(h.nombre);
          },
        })),
      ];

      secciones.push({
        id: 'sec-patrimonio',
        titulo: 'Patrimonio Cultural',
        tituloClassName: 'text-[#8B5CF6] dark:text-[#A78BFA]',
        items: itemsPatrimonio,
      });
    }

    if (resultadosPulso.length > 0) {
      secciones.push({
        id: 'sec-pulso',
        titulo: 'Pulso VE · Estado de Servicios',
        tituloClassName: 'text-[#06B6D4] dark:text-[#22D3EE]',
        items: resultadosPulso.map((svc) => ({
          id: `pulso-${svc.slug}`,
          titulo: svc.name,
          subtitulo: `${svc.statusLabel} · ${svc.reportsLast24h} reportes (24h)`,
          icono: <Radio className="w-4 h-4" />,
          iconBoxClassName: 'bg-[#06B6D4]/12 text-[#06B6D4] dark:text-[#22D3EE]',
          accion: () => {
            onCambiarVista('pulso', `servicio=${encodeURIComponent(svc.slug)}`);
            completarNavegacion(svc.name);
          },
        })),
      });
    }

    return secciones;
  }, [
    busqueda,
    deteccionEspecial,
    resultadosHerramientas,
    resultadosRecetas,
    resultadosTerritorio,
    resultadosDirectorio,
    totalDirectorioMatch,
    resultadosTransporte,
    totalTransporteMatch,
    resultadosHoteles,
    resultadosDestinosTur,
    resultadosParquesTur,
    resultadosRutasCult,
    resultadosHitosPatr,
    resultadosPulso,
    onCambiarVista,
    completarNavegacion,
  ]);

  const opcionesVisibles = useMemo<OpcionBusqueda[]>(
    () => seccionesResultados.flatMap((s) => s.items),
    [seccionesResultados]
  );

  const tieneResultados = opcionesVisibles.length > 0;

  // Reiniciar selección al cambiar texto o ajustar si la lista se acorta
  useEffect(() => {
    setIndiceActivo(-1);
  }, [busqueda]);

  useEffect(() => {
    setIndiceActivo((prev) => {
      if (opcionesVisibles.length === 0) return -1;
      return prev >= opcionesVisibles.length ? opcionesVisibles.length - 1 : prev;
    });
  }, [opcionesVisibles.length]);

  useEffect(() => {
    if (indiceActivo >= 0) {
      optionRefs.current[indiceActivo]?.scrollIntoView({ block: 'nearest' });
    }
  }, [indiceActivo]);

  const mostrarPanel =
    enfocado && (busqueda.trim().length > 0 || recientes.length > 0 || tamano === 'modal');

  const listboxId = inputId ? `${inputId}-listbox` : 'amano-search-listbox';
  const activeOptionId =
    indiceActivo >= 0 && opcionesVisibles[indiceActivo]
      ? `${listboxId}-opt-${indiceActivo}`
      : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (indiceActivo >= 0 && opcionesVisibles[indiceActivo]) {
      opcionesVisibles[indiceActivo].accion();
      return;
    }
    if (!busqueda.trim()) return;
    if (opcionesVisibles.length > 0) {
      opcionesVisibles[0].accion();
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setEnfocado(false);
      setIndiceActivo(-1);
      inputRef.current?.blur();
      return;
    }

    if (e.key === 'ArrowDown' && opcionesVisibles.length > 0) {
      e.preventDefault();
      setEnfocado(true);
      setIndiceActivo((prev) => (prev + 1) % opcionesVisibles.length);
      return;
    }

    if (e.key === 'ArrowUp' && opcionesVisibles.length > 0) {
      e.preventDefault();
      setEnfocado(true);
      setIndiceActivo((prev) => (prev <= 0 ? opcionesVisibles.length - 1 : prev - 1));
      return;
    }

    if (e.key === 'Enter' && mostrarPanel && indiceActivo >= 0 && opcionesVisibles[indiceActivo]) {
      e.preventDefault();
      opcionesVisibles[indiceActivo].accion();
    }
  };

  let indiceAcumulado = 0;

  return (
    <div ref={contenedorRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" aria-label="Buscador inteligente A MANO">
        <div className="relative flex items-center">
          <Search
            className={`absolute left-4 text-[#2563EB] dark:text-[#60A5FA] pointer-events-none ${
              tamano === 'hero' ? 'w-5 h-5' : 'w-4 h-4'
            }`}
          />
          <input
            id={inputId}
            ref={inputRef}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={mostrarPanel}
            aria-controls={mostrarPanel ? listboxId : undefined}
            aria-activedescendant={activeOptionId}
            value={busqueda}
            onFocus={() => setEnfocado(true)}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setEnfocado(true);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={
              esMovil
                ? 'Buscar herramienta, tasa BCV o lugar...'
                : 'Busca herramientas, recetas, tasa BCV, código postal o lugar...'
            }
            className={`w-full bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#334155] shadow-sm focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:ring-2 focus:ring-[#2563EB]/20 dark:focus:ring-[#3B82F6]/25 focus:outline-none transition-all duration-200 ${
              tamano === 'hero'
                ? 'min-h-[52px] pl-11 py-3 rounded-2xl text-base'
                : 'min-h-[48px] pl-11 py-2.5 rounded-2xl text-base sm:text-sm'
            } ${
              mostrarBotonEscaner
                ? busqueda
                  ? 'pr-24'
                  : 'pr-14'
                : 'pr-11'
            }`}
            autoComplete="off"
          />

          <div className="absolute right-1.5 flex items-center gap-1">
            {cargandoRemoto && (
              <Loader2 className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] animate-spin mr-1" />
            )}
            {busqueda && (
              <button
                type="button"
                onClick={() => {
                  setBusqueda('');
                  setIndiceActivo(-1);
                  inputRef.current?.focus();
                }}
                className="min-h-[40px] min-w-[40px] rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A] flex items-center justify-center transition"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            {mostrarBotonEscaner && (
              <button
                type="button"
                onClick={abrirEscaner}
                title="Escanear producto"
                aria-label="Escanear producto"
                className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl bg-[#F59E0B]/14 dark:bg-[#F59E0B]/18 text-[#D97706] dark:text-[#FBBF24] hover:bg-[#F59E0B]/22 dark:hover:bg-[#F59E0B]/28 border border-[#F59E0B]/25 hover:border-[#F59E0B]/50 active:scale-[0.96] flex items-center justify-center transition-all duration-150 shrink-0"
              >
                <Camera className="w-[18px] h-[18px]" />
              </button>
            )}
          </div>
        </div>
      </form>

      {mostrarPanel && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Resultados de búsqueda"
          className={`${
            tamano === 'modal'
              ? 'mt-3 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] max-h-[60vh]'
              : 'absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] shadow-xl z-50 max-h-[70vh]'
          } overflow-y-auto divide-y divide-[#F1F5F9] dark:divide-[#334155] vx-dropdown-enter`}
        >
          {/* Estado inicial sin texto */}
          {!busqueda.trim() && (
            <div className="p-4 space-y-4">
              {recientes.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Búsquedas recientes</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecientes([]);
                        try {
                          window.localStorage.removeItem(STORAGE_KEY_RECIENTES);
                        } catch {
                          // ignorar
                        }
                      }}
                      className="text-[#64748B] dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1 text-[11px] font-bold"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Borrar</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recientes.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setBusqueda(item);
                          inputRef.current?.focus();
                        }}
                        className="min-h-[36px] px-3 py-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#EFF6FF] dark:hover:bg-[#3B82F6]/16 hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold transition"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8] block">
                  Sugerencias rápidas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SUGERENCIAS_RAPIDAS.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => {
                        setBusqueda(sug);
                        inputRef.current?.focus();
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#EFF6FF] dark:hover:bg-[#3B82F6]/16 hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] text-[#475569] dark:text-[#CBD5E1] text-xs font-bold transition"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Secciones unificadas de resultados */}
          {seccionesResultados.map((seccion) => (
            <div key={seccion.id}>
              {seccion.titulo && (
                <div
                  className={`px-4 py-2 flex items-center justify-between text-[11px] font-black tracking-wide bg-[#F8FAFC] dark:bg-[#0F172A] ${
                    seccion.tituloClassName || 'text-[#2563EB] dark:text-[#60A5FA]'
                  }`}
                >
                  <span>{seccion.titulo}</span>
                  {seccion.verTodos && (
                    <button
                      type="button"
                      onClick={seccion.verTodos.onClick}
                      className="hover:underline"
                    >
                      {seccion.verTodos.etiqueta}
                    </button>
                  )}
                </div>
              )}
              {seccion.items.map((item) => {
                const indexActual = indiceAcumulado++;
                return (
                  <FilaResultadoBusqueda
                    key={item.id}
                    id={`${listboxId}-opt-${indexActual}`}
                    opcion={item}
                    activo={indiceActivo === indexActual}
                    onMouseEnter={() => setIndiceActivo(indexActual)}
                    buttonRef={(el) => {
                      optionRefs.current[indexActual] = el;
                    }}
                  />
                );
              })}
            </div>
          ))}

          {/* Ayuda con 1 carácter */}
          {busqueda.trim().length === 1 && !tieneResultados && (
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8]">
                Escribe al menos 2 letras para buscar herramientas, lugares o recetas.
              </p>
              <button
                type="button"
                onClick={abrirEscaner}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#F59E0B]/14 text-[#D97706] dark:text-[#FBBF24] hover:bg-[#F59E0B]/22 border border-[#F59E0B]/30 text-xs font-black inline-flex items-center gap-1.5 self-start sm:self-auto transition active:scale-95 shrink-0"
              >
                <ScanBarcode className="w-3.5 h-3.5" />
                <span>Escanear producto</span>
              </button>
            </div>
          )}

          {/* Estado vacío claro cuando no hay coincidencias */}
          {busqueda.trim().length >= 2 && !cargandoRemoto && !tieneResultados && (
            <div className="p-5 text-center space-y-3.5">
              <div className="mx-auto w-10 h-10 rounded-2xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-center">
                <SearchX className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  Sin coincidencias para «{busqueda.trim()}»
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Prueba con otra palabra clave, elige una sugerencia o escanea un producto.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={abrirEscaner}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F59E0B]/14 dark:bg-[#F59E0B]/18 text-[#B45309] dark:text-[#FBBF24] hover:bg-[#F59E0B]/22 border border-[#F59E0B]/35 text-xs font-black inline-flex items-center gap-1.5 transition active:scale-95"
                >
                  <ScanBarcode className="w-3.5 h-3.5" />
                  <span>Escanear producto</span>
                </button>
                {SUGERENCIAS_RAPIDAS.slice(0, 4).map((sug) => (
                  <button
                    key={`empty-${sug}`}
                    type="button"
                    onClick={() => {
                      setBusqueda(sug);
                      inputRef.current?.focus();
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#EFF6FF] dark:hover:bg-[#3B82F6]/16 hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] text-[#475569] dark:text-[#CBD5E1] text-xs font-bold transition"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
