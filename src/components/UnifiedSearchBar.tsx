/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Buscador Inteligente Unificado de A MANO.
 * Busca en: Herramientas (7 módulos), Módulos y Acciones rápidas, Recetas,
 * Territorio, Códigos Postales, Cédula, Directorio, Transporte, Hoteles, Patrimonio y Pulso VE.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { RECETAS_AMANO } from '../data/recetasAmanoData';
import {
  MODULOS_AMANO,
  VistaActiva,
  buscarHerramientas,
  obtenerModuloMeta,
} from '../config/toolRegistry';
import {
  IconBuscar,
  IconCargando,
  IconCedula,
  IconCerrar,
  IconComidaEscaner,
  IconEliminar,
  IconEscaner,
  IconExplorar,
  IconFavoritos,
  IconFlechaDerecha,
  IconHoteles,
  IconMapa,
  IconPatrimonio,
  IconPostales,
  IconPulso,
  IconRecetas,
  IconRecientes,
  IconServicios,
  IconSinResultados,
  IconTransporte,
  IconUbicacion,
  MODULO_ESTILOS,
  ModuleRibbonIcon,
} from './brand/AManoIcons';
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
  'Tasas BCV',
  'Escanear producto',
  'Vuelto mixto',
  'Pago Móvil',
  'Recetas con pollo',
  'GPS coordenadas',
];

function normalizarTexto(txt: string): string {
  return txt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function extraerCedulaClara(q: string): { nac: 'V' | 'E'; num: string } | null {
  const clean = q.trim().toUpperCase();
  if (!clean) return null;

  const conPrefijo = clean.match(/^([VE])[-\s]?(\d{1,3}(?:\.\d{3}){1,2}|\d{5,9})$/);
  if (conPrefijo) {
    const numLimpio = conPrefijo[2].replace(/\./g, '');
    if (numLimpio.length >= 5 && numLimpio.length <= 9) {
      return { nac: conPrefijo[1] as 'V' | 'E', num: numLimpio };
    }
  }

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
          ? 'p-3.5 bg-[#F5F1E5] dark:bg-[#B7C77A]/20'
          : 'p-3.5 bg-[#F5F1E5]/70 dark:bg-[#B7C77A]/12 hover:bg-[#F5F1E5] dark:hover:bg-[#B7C77A]/20'
        : activo
        ? 'px-4 py-2.5 bg-[#F5F1E5] dark:bg-[#213326]'
        : 'px-4 py-2.5 hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/70'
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
        <div className="text-xs sm:text-sm font-bold text-[#263B2B] dark:text-[#F5F1E5] truncate">
          {opcion.titulo}
        </div>
        <div
          className={`text-xs truncate ${
            opcion.destacado
              ? 'text-[#3E5343] dark:text-[#D7D2C2]'
              : 'text-[#5C6E5F] dark:text-[#A3B09A]'
          }`}
        >
          {opcion.subtitulo}
        </div>
      </div>
    </div>
    <IconFlechaDerecha
      className={`w-4 h-4 shrink-0 transition-colors ${
        activo || opcion.destacado
          ? 'text-[#173F46] dark:text-[#B7C77A]'
          : 'text-[#8C9889] group-hover:text-[#173F46] dark:group-hover:text-[#B7C77A]'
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
    if (
      q.length < 3 ||
      /^\d+$/.test(q) ||
      Boolean(extraerCedulaClara(q)) ||
      /^[JGVECP]-?\d/i.test(q)
    ) {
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

  // Detección inmediata: Código Postal o Cédula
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
        icono: <IconPostales className="w-4 h-4" />,
        iconBoxClassName: 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent',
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
        icono: <IconCedula className="w-4 h-4" />,
        iconBoxClassName: 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent',
        destacado: true,
        accion: () => {
          onCambiarVista('personas', `tab=cedula&nac=${cedula.nac}&cedula=${cedula.num}`);
          completarNavegacion();
        },
      };
    }

    return null;
  }, [busqueda, onCambiarVista, completarNavegacion]);

  // Coincidencias locales: Módulos, Acciones rápidas, Herramientas, Recetas y Territorio
  const {
    resultadosModulosYAcciones,
    resultadosHerramientas,
    resultadosRecetas,
    resultadosTerritorio,
  } = useMemo(() => {
    const qNorm = normalizarTexto(busqueda);
    if (!qNorm || qNorm.length < 2) {
      return {
        resultadosModulosYAcciones: [],
        resultadosHerramientas: [],
        resultadosRecetas: [],
        resultadosTerritorio: [],
      };
    }

    const modulosYAcciones: OpcionBusqueda[] = [];

    for (const mod of MODULOS_AMANO) {
      const nombre = normalizarTexto(mod.nombre);
      const corto = normalizarTexto(mod.nombreCorto);
      const desc = normalizarTexto(mod.descripcion);
      if (nombre.includes(qNorm) || corto.includes(qNorm) || desc.includes(qNorm)) {
        const estilo = MODULO_ESTILOS[mod.id];
        modulosYAcciones.push({
          id: `mod-${mod.id}`,
          titulo: `Abrir módulo ${mod.nombreCorto}`,
          subtitulo: mod.descripcion,
          icono: <ModuleRibbonIcon moduloId={mod.id} className="w-4 h-4" />,
          iconBoxClassName: estilo.badgeClass,
          accion: () => {
            onCambiarVista(mod.vistaPrincipal, mod.queryPrincipal);
            completarNavegacion(mod.nombreCorto);
          },
        });
      }
    }

    if ('favoritos guardados offline estrella'.includes(qNorm) || qNorm.includes('favorit')) {
      modulosYAcciones.push({
        id: 'acc-favoritos',
        titulo: 'Ir a Favoritos y Sin Conexión',
        subtitulo: 'Herramientas fijadas, tasas guardadas y respaldo local',
        icono: <IconFavoritos className="w-4 h-4" filled />,
        iconBoxClassName: MODULO_ESTILOS.favoritos.badgeClass,
        accion: () => {
          onCambiarVista('favoritos');
          completarNavegacion('Favoritos');
        },
      });
    }

    const herr: OpcionBusqueda[] = buscarHerramientas(qNorm)
      .slice(0, 6)
      .map((h) => {
        const Icono = h.icono;
        const estilo = MODULO_ESTILOS[h.moduloId];
        return {
          id: `herr-${h.id}`,
          titulo: h.titulo,
          subtitulo: `${obtenerModuloMeta(h.moduloId).nombreCorto} · ${h.subtitulo}`,
          icono: <Icono className="w-4 h-4" />,
          iconBoxClassName: estilo.badgeClass,
          accion: () => {
            registrarUsoHerramientaPorId(h.id);
            onCambiarVista(h.vista, h.query);
            completarNavegacion(h.titulo);
          },
        };
      });

    const recs: OpcionBusqueda[] = RECETAS_AMANO.filter(
      (r) =>
        normalizarTexto(r.nombre).includes(qNorm) ||
        r.ingredientes.some((i) => normalizarTexto(i.nombre).includes(qNorm))
    )
      .slice(0, 3)
      .map((r) => ({
        id: `rec-${r.id}`,
        titulo: r.nombre,
        subtitulo: `${r.categoria} · ${r.tiempoMin} min`,
        icono: <IconRecetas className="w-4 h-4" />,
        iconBoxClassName: MODULO_ESTILOS.comida.badgeClass,
        accion: () => {
          registrarUsoHerramientaPorId('com-recetas');
          onCambiarVista('comida', 'tab=recetas');
          completarNavegacion(r.nombre);
        },
      }));

    const terr: OpcionBusqueda[] = [];

    ESTADOS_VENEZUELA.forEach((est) => {
      if (
        normalizarTexto(est.nombre).includes(qNorm) ||
        normalizarTexto(est.capital).includes(qNorm) ||
        est.codigo.toLowerCase() === qNorm
      ) {
        terr.push({
          id: `est-${est.id}`,
          titulo: est.nombre,
          subtitulo: `Estado · Capital: ${est.capital} · ${est.total_municipios} municipios`,
          icono: <IconMapa className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.ubicacion.badgeClass,
          accion: () => {
            onSeleccionarEstado(est.id);
            completarNavegacion(est.nombre);
          },
        });
      }

      est.municipios.forEach((mun) => {
        if (
          normalizarTexto(mun.nombre).includes(qNorm) ||
          normalizarTexto(mun.capital).includes(qNorm)
        ) {
          terr.push({
            id: `mun-${mun.id}`,
            titulo: `Municipio ${mun.nombre}`,
            subtitulo: `Municipio · ${est.nombre} · Capital: ${mun.capital}`,
            icono: <IconUbicacion className="w-4 h-4" />,
            iconBoxClassName: MODULO_ESTILOS.ubicacion.badgeClass,
            accion: () => {
              onSeleccionarEstado(est.id, mun.id);
              completarNavegacion(mun.nombre);
            },
          });
        }
        mun.parroquias.forEach((pq) => {
          if (normalizarTexto(pq.nombre).includes(qNorm)) {
            terr.push({
              id: `pq-${pq.id}`,
              titulo: `Parroquia ${pq.nombre}`,
              subtitulo: `Parroquia · Mnp. ${mun.nombre}, ${est.nombre}`,
              icono: <IconExplorar className="w-4 h-4" />,
              iconBoxClassName: MODULO_ESTILOS.ubicacion.badgeClass,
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
      resultadosModulosYAcciones: modulosYAcciones.slice(0, 3),
      resultadosHerramientas: herr,
      resultadosRecetas: recs,
      resultadosTerritorio: terr.slice(0, 4),
    };
  }, [busqueda, onCambiarVista, onSeleccionarEstado, completarNavegacion]);

  // Secciones unificadas en orden exacto de visualización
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
        tituloClassName: 'text-[#173F46] dark:text-[#B7C77A]',
        items: resultadosHerramientas,
      });
    }

    if (resultadosModulosYAcciones.length > 0) {
      secciones.push({
        id: 'sec-modulos-acciones',
        titulo: 'Módulos y acciones',
        tituloClassName: 'text-[#556B3A] dark:text-[#B7C77A]',
        items: resultadosModulosYAcciones,
      });
    }

    if (resultadosRecetas.length > 0) {
      secciones.push({
        id: 'sec-recetas',
        titulo: 'Comida A MANO · Recetas',
        tituloClassName: 'text-[#87551B] dark:text-[#E5B875]',
        items: resultadosRecetas,
      });
    }

    if (resultadosTerritorio.length > 0) {
      secciones.push({
        id: 'sec-territorio',
        titulo: 'Territorio',
        tituloClassName: 'text-[#8A2F28] dark:text-[#EB8B83]',
        items: resultadosTerritorio,
      });
    }

    if (resultadosDirectorio.length > 0) {
      secciones.push({
        id: 'sec-directorio',
        titulo: `Servicios (${totalDirectorioMatch.toLocaleString('es-VE')})`,
        tituloClassName: 'text-[#173F46] dark:text-[#9FD0D6]',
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
          icono: <IconServicios className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.ubicacion.badgeClass,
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
        tituloClassName: 'text-[#1C4257] dark:text-[#8DC0DE]',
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
          icono: <IconTransporte className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.viajes.badgeClass,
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
          icono: <IconHoteles className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.viajes.badgeClass,
          accion: () => {
            onCambiarVista('hoteles', `slug=${encodeURIComponent(h.slug)}`);
            completarNavegacion(h.nombre);
          },
        })),
        ...resultadosDestinosTur.slice(0, 2).map((d) => ({
          id: `dest-${d.id}`,
          titulo: `Destino: ${d.nombre}`,
          subtitulo: d.estado,
          icono: <IconUbicacion className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.calculadora.badgeClass,
          accion: () => {
            onCambiarVista('hoteles', 'tab=destinos');
            completarNavegacion(d.nombre);
          },
        })),
        ...resultadosParquesTur.slice(0, 2).map((p) => ({
          id: `pq-tur-${p.id}`,
          titulo: p.nombre,
          subtitulo: `Parque Nacional · ${p.ubicacion}`,
          icono: <IconMapa className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.finanzas.badgeClass,
          accion: () => {
            onCambiarVista('hoteles', 'tab=parques');
            completarNavegacion(p.nombre);
          },
        })),
      ];

      secciones.push({
        id: 'sec-hoteles',
        titulo: 'Hoteles y Destinos',
        tituloClassName: 'text-[#1C4257] dark:text-[#8DC0DE]',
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
          icono: <IconPatrimonio className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.organizacion.badgeClass,
          accion: () => {
            onCambiarVista('patrimonio', `tab=rutas&q=${encodeURIComponent(r.nombre)}`);
            completarNavegacion(r.nombre);
          },
        })),
        ...resultadosHitosPatr.slice(0, 2).map((h) => ({
          id: `hito-${h.id}`,
          titulo: h.nombre,
          subtitulo: h.estado,
          icono: <IconPatrimonio className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.organizacion.badgeClass,
          accion: () => {
            onCambiarVista('patrimonio', `tab=hitos&q=${encodeURIComponent(h.nombre)}`);
            completarNavegacion(h.nombre);
          },
        })),
      ];

      secciones.push({
        id: 'sec-patrimonio',
        titulo: 'Patrimonio Cultural',
        tituloClassName: 'text-[#263B2B] dark:text-[#C8D892]',
        items: itemsPatrimonio,
      });
    }

    if (resultadosPulso.length > 0) {
      secciones.push({
        id: 'sec-pulso',
        titulo: 'Pulso VE · Estado de Servicios',
        tituloClassName: 'text-[#19534D] dark:text-[#86D1C8]',
        items: resultadosPulso.map((svc) => ({
          id: `pulso-${svc.slug}`,
          titulo: svc.name,
          subtitulo: `${svc.statusLabel} · ${svc.reportsLast24h} reportes (24h)`,
          icono: <IconPulso className="w-4 h-4" />,
          iconBoxClassName: MODULO_ESTILOS.deportes.badgeClass,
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
    resultadosModulosYAcciones,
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
          <IconBuscar
            className={`absolute left-4 text-[#263B2B] dark:text-[#F5F1E5] pointer-events-none ${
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
                ? 'Buscar herramienta, módulo o tasa BCV...'
                : 'Busca herramientas, módulos, acciones, tasa BCV, recetas o lugares...'
            }
            className={`w-full bg-white dark:bg-[#1A291E] text-[#263B2B] dark:text-[#F5F1E5] placeholder:text-[#5C6E5F] dark:placeholder:text-[#A3B09A] border border-[#E2DDD0] dark:border-[#2F4736] shadow-xs focus:border-[#173F46] dark:focus:border-[#B7C77A] focus:ring-2 focus:ring-[#718653]/20 dark:focus:ring-[#B7C77A]/20 focus:outline-none transition-all duration-200 ${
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
              <IconCargando className="w-4 h-4 text-[#263B2B] dark:text-[#B7C77A] animate-spin mr-1" />
            )}
            {busqueda && (
              <button
                type="button"
                onClick={() => {
                  setBusqueda('');
                  setIndiceActivo(-1);
                  inputRef.current?.focus();
                }}
                className="min-h-[40px] min-w-[40px] rounded-xl text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#263B2B] dark:hover:text-[#F5F1E5] hover:bg-[#F5F1E5] dark:hover:bg-[#213326] flex items-center justify-center transition"
                aria-label="Limpiar búsqueda"
              >
                <IconCerrar className="w-4 h-4" />
              </button>
            )}
            {mostrarBotonEscaner && (
              <button
                type="button"
                onClick={abrirEscaner}
                title="Escanear producto"
                aria-label="Escanear producto"
                className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl bg-[#F5F1E5] dark:bg-[#B7C77A]/16 text-[#263B2B] dark:text-[#F5F1E5] hover:bg-[#173F46] hover:text-[#F5F1E5] hover:amano-icon-on-accent dark:hover:bg-[#B7C77A] dark:hover:text-[#111B14] border border-[#E2DDD0] dark:border-[#B7C77A]/30 active:scale-[0.96] flex items-center justify-center transition-all duration-150 shrink-0"
              >
                <IconEscaner className="w-[18px] h-[18px]" />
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
              ? 'mt-3 bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] max-h-[60vh]'
              : 'absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] shadow-xl z-50 max-h-[70vh]'
          } overflow-y-auto divide-y divide-[#E2DDD0] dark:divide-[#2F4736] vx-dropdown-enter`}
        >
          {/* Estado inicial sin texto */}
          {!busqueda.trim() && (
            <div className="p-4 space-y-4">
              {recientes.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#5C6E5F] dark:text-[#A3B09A] flex items-center gap-1.5">
                      <IconRecientes className="w-3.5 h-3.5" />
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
                      className="text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#9E3B33] dark:hover:text-[#EB8B83] inline-flex items-center gap-1 text-[11px] font-bold"
                    >
                      <IconEliminar className="w-3 h-3" />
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
                        className="min-h-[36px] px-3 py-1 rounded-xl bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A] border border-[#E2DDD0] dark:border-[#2F4736] text-xs font-bold transition"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A] block">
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
                      className="min-h-[36px] px-3 py-1 rounded-xl bg-[#F5F1E5] dark:bg-[#213326] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#3E5343] dark:text-[#D7D2C2] text-xs font-bold transition"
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
                  className={`px-4 py-2 flex items-center justify-between text-[11px] font-black tracking-wide bg-[#F5F1E5] dark:bg-[#111B14]/70 ${
                    seccion.tituloClassName || 'text-[#173F46] dark:text-[#B7C77A]'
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
              <p className="text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                Escribe al menos 2 letras para buscar herramientas, módulos o lugares.
              </p>
              <button
                type="button"
                onClick={abrirEscaner}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#F5F1E5] text-[#263B2B] dark:bg-[#213326] dark:text-[#F5F1E5] hover:border-[#718653] border border-[#E2DDD0] dark:border-[#2F4736] text-xs font-black inline-flex items-center gap-1.5 self-start sm:self-auto transition active:scale-95 shrink-0"
              >
                <IconComidaEscaner className="w-3.5 h-3.5" />
                <span>Escanear producto</span>
              </button>
            </div>
          )}

          {/* Estado vacío claro cuando no hay coincidencias */}
          {busqueda.trim().length >= 2 && !cargandoRemoto && !tieneResultados && (
            <div className="p-5 text-center space-y-3.5">
              <div className="mx-auto w-10 h-10 rounded-2xl bg-[#F5F1E5] dark:bg-[#213326] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] flex items-center justify-center">
                <IconSinResultados className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Sin coincidencias para «{busqueda.trim()}»
                </p>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Prueba con otra palabra clave, elige una sugerencia o escanea un producto.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={abrirEscaner}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent hover:opacity-90 text-xs font-black inline-flex items-center gap-1.5 transition active:scale-95"
                >
                  <IconComidaEscaner className="w-3.5 h-3.5" />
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
                    className="min-h-[36px] px-3 py-1 rounded-xl bg-[#F5F1E5] dark:bg-[#213326] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#3E5343] dark:text-[#D7D2C2] text-xs font-bold transition"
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
