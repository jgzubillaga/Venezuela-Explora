/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RRHH – Calculadora Laboral Venezuela (Venezuela Explora).
 *
 * Herramienta universal de cálculos laborales venezolanos sin administración empresarial,
 * sin nóminas corporativas, sin cuentas y sin inicio de sesión.
 *
 * Flujo:
 * 1) Identificar al trabajador (Cédula prioritaria integrada con Consultar Cédula + Nombre editable,
 *    fechas y salario en formato venezolano).
 * 2) Elegir qué cálculo realizar mediante 8 botones claros y visuales.
 * 3) Ver el resultado completo y extenso directamente en la PWA con fórmulas, explicaciones
 *    sencillas, fundamento legal, impresión, PDF, CSV/Excel y guardado opcional local.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Edit3,
  Gift,
  Grid,
  HandCoins,
  Info,
  Loader2,
  RotateCcw,
  Scale,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  borrarTodosCalculosGuardados,
  CalculoGuardadoLocal,
  cargarBorradorSesion,
  construirEntidadesCalculo,
  ContextoTrabajadorCalculo,
  crearContextoEjemplo,
  crearContextoVacio,
  eliminarCalculoGuardado,
  guardarBorradorSesion,
  guardarCalculoEnDispositivo,
  limpiarBorradorSesion,
  listarCalculosGuardados,
  TipoCalculadoraId,
} from '../../services/rrhhSessionStore';
import {
  consultarIdentidadPorCedula,
  EstadoConsultaCedula,
} from '../../services/cedulaLookupService';
import { parsearMontoVenezolano } from '../../rrhh/venezuelanNumberFormat';
import { formatMonto, VistaPreviaDocumento } from '../../services/rrhhDocumentsService';
import { MontoVenezolanoInput } from '../../components/ui/MontoVenezolanoInput';
import { RrhhCalculadoresPrincipales } from './RrhhCalculadoresPrincipales';
import { RrhhOtrosCalculos } from './RrhhOtrosCalculos';
import { RrhhPreviewModal } from './RrhhPreviewModal';

const CALCULADORES: Array<{
  id: TipoCalculadoraId;
  numero: string;
  titulo: string;
  descripcion: string;
  icono: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'liquidacion',
    numero: '01',
    titulo: 'Liquidación laboral',
    descripcion: 'Finiquito completo según ingreso, egreso, causa de terminación, indemnización Art. 92 y pagos previos.',
    icono: Scale,
  },
  {
    id: 'prestaciones',
    numero: '02',
    titulo: 'Prestaciones sociales',
    descripcion: 'Garantía trimestral Art. 142, días adicionales, retroactividad, comparación legal e intereses Art. 143.',
    icono: Wallet,
  },
  {
    id: 'vacaciones',
    numero: '03',
    titulo: 'Vacaciones',
    descripcion: 'Días adquiridos, vacaciones vencidas o pendientes, fracción proporcional y bono vacacional.',
    icono: CalendarDays,
  },
  {
    id: 'utilidades',
    numero: '04',
    titulo: 'Utilidades',
    descripcion: 'Utilidades o aguinaldos Arts. 131–140, proporcionalidad por meses, anticipos y retención INCES 0,5%.',
    icono: Gift,
  },
  {
    id: 'salario',
    numero: '05',
    titulo: 'Salario y conceptos laborales',
    descripcion: 'Salario diario, quincenal, por hora, salario normal, salario integral y promedios variables (3m y 6m).',
    icono: Calculator,
  },
  {
    id: 'horas_extras',
    numero: '06',
    titulo: 'Horas extras y jornada laboral',
    descripcion: 'Horas extras diurnas (+50%) y nocturnas, bono nocturno (+30%), feriados y descansos trabajados (+150%).',
    icono: Clock,
  },
  {
    id: 'anticipos',
    numero: '07',
    titulo: 'Anticipos y pagos laborales',
    descripcion: 'Límite legal del 75% (Art. 144) y registro de anticipos o pagos acreditables para descontar en el cálculo.',
    icono: HandCoins,
  },
  {
    id: 'otros',
    numero: '08',
    titulo: 'Otros cálculos laborales',
    descripcion: 'Seguridad social (IVSS/FAOV/INCES/9%), indemnizaciones especiales, maternidad/reposos, cestaticket y auditoría.',
    icono: Grid,
  },
];

export const RrhhHubView: React.FC = () => {
  const [contexto, setContexto] = useState<ContextoTrabajadorCalculo>(() => cargarBorradorSesion());
  const [calculoActivo, setCalculoActivo] = useState<TipoCalculadoraId | null>(null);
  const [editandoDatos, setEditandoDatos] = useState<boolean>(true);
  const [mostrarAdicionales, setMostrarAdicionales] = useState<boolean>(false);
  const [mostrarGuardados, setMostrarGuardados] = useState<boolean>(false);
  const [guardados, setGuardados] = useState<CalculoGuardadoLocal[]>(() => listarCalculosGuardados());
  const [vistaPrevia, setVistaPrevia] = useState<VistaPreviaDocumento | null>(null);
  const [mensajeErrorSeleccion, setMensajeErrorSeleccion] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Estado de integración con Consultar Cédula
  const [estadoCedula, setEstadoCedula] = useState<EstadoConsultaCedula>('inactivo');
  const [mensajeCedula, setMensajeCedula] = useState<string>('');
  const [nombreAutocompletado, setNombreAutocompletado] = useState<boolean>(false);
  const ultimaCedulaConsultadaRef = useRef<string>('');
  const abortCedulaRef = useRef<AbortController | null>(null);
  const nombreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    guardarBorradorSesion(contexto);
  }, [contexto]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    return () => {
      abortCedulaRef.current?.abort();
    };
  }, []);

  const entidades = useMemo(() => construirEntidadesCalculo(contexto), [contexto]);

  const actualizarContexto = (cambios: Partial<ContextoTrabajadorCalculo>) => {
    setContexto((prev) => ({ ...prev, ...cambios }));
    setMensajeErrorSeleccion(null);
  };

  const resetEstadoCedula = () => {
    abortCedulaRef.current?.abort();
    setEstadoCedula('inactivo');
    setMensajeCedula('');
    setNombreAutocompletado(false);
    ultimaCedulaConsultadaRef.current = '';
  };

  const ejecutarConsultaCedula = async (esAccionManual: boolean) => {
    const cedulaLimpia = (contexto.cedula || '').replace(/\D/g, '');
    const clave = `${contexto.nacionalidad}-${cedulaLimpia}`;

    if (cedulaLimpia.length < 5 || cedulaLimpia.length > 9) {
      if (esAccionManual) {
        setEstadoCedula('no_encontrado');
        setMensajeCedula('Introduzca entre 5 y 9 dígitos para consultar la cédula, o ingrese el nombre manualmente.');
      }
      return;
    }

    if (!esAccionManual && ultimaCedulaConsultadaRef.current === clave) {
      return;
    }

    abortCedulaRef.current?.abort();
    const controller = new AbortController();
    abortCedulaRef.current = controller;
    ultimaCedulaConsultadaRef.current = clave;

    setEstadoCedula('consultando');
    setMensajeCedula(`Consultando cédula ${clave}...`);

    const resultado = await consultarIdentidadPorCedula(
      contexto.nacionalidad,
      cedulaLimpia,
      controller.signal
    );

    if (controller.signal.aborted) return;

    setEstadoCedula(resultado.estado);
    setMensajeCedula(resultado.mensaje);

    if (resultado.estado === 'encontrado' && resultado.nombre_completo) {
      actualizarContexto({ nombre: resultado.nombre_completo });
      setNombreAutocompletado(true);
    } else {
      setNombreAutocompletado(false);
      // Nunca inventar nombres ni bloquear: si el usuario hizo clic explícito, facilitar la escritura manual
      if (esAccionManual && !contexto.nombre.trim()) {
        window.setTimeout(() => nombreInputRef.current?.focus(), 60);
      }
    }
  };

  const handleCedulaChange = (valor: string) => {
    const soloDigitos = valor.replace(/\D/g, '').slice(0, 9);
    actualizarContexto({ cedula: soloDigitos });
    if (estadoCedula !== 'inactivo') {
      setEstadoCedula('inactivo');
      setMensajeCedula('');
      ultimaCedulaConsultadaRef.current = '';
    }
  };

  const handleNacionalidadChange = (nac: 'V' | 'E') => {
    actualizarContexto({ nacionalidad: nac });
    if (estadoCedula !== 'inactivo') {
      setEstadoCedula('inactivo');
      setMensajeCedula('');
      ultimaCedulaConsultadaRef.current = '';
    }
  };

  const handleCedulaBlur = () => {
    const cedulaLimpia = (contexto.cedula || '').replace(/\D/g, '');
    if (cedulaLimpia.length >= 5 && cedulaLimpia.length <= 9) {
      // Auto-consultar solo si no hay un nombre ya escrito manualmente por el usuario
      if (!contexto.nombre.trim() || nombreAutocompletado) {
        void ejecutarConsultaCedula(false);
      }
    }
  };

  const seleccionarCalculo = (id: TipoCalculadoraId) => {
    if (!entidades.tieneDatosMinimos) {
      setMensajeErrorSeleccion(entidades.erroresBasicos.join(' '));
      setEditandoDatos(true);
      return;
    }
    setMensajeErrorSeleccion(null);
    setCalculoActivo(id);
    setEditandoDatos(false);
  };

  const iniciarNuevoCalculo = () => {
    limpiarBorradorSesion();
    resetEstadoCedula();
    setContexto(crearContextoVacio());
    setCalculoActivo(null);
    setEditandoDatos(true);
    setMostrarAdicionales(false);
    setMensajeErrorSeleccion(null);
    setToast('Formulario reiniciado para un nuevo cálculo limpio.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cargarEjemploRapido = () => {
    resetEstadoCedula();
    setContexto(crearContextoEjemplo());
    setMensajeErrorSeleccion(null);
    setToast('Datos de ejemplo cargados. Selecciona cualquier cálculo para probar.');
  };

  const handleGuardarCalculo = (resumen: {
    tipo_calculo: TipoCalculadoraId;
    etiqueta_calculo: string;
    total_referencial: number;
    resumen_corto: string;
  }) => {
    const lista = guardarCalculoEnDispositivo({
      ...resumen,
      trabajador_nombre: contexto.nombre.trim() || 'Trabajador',
      trabajador_cedula: contexto.cedula ? `${contexto.nacionalidad}-${contexto.cedula}` : 'Sin cédula',
      moneda: contexto.moneda,
      contexto,
    });
    setGuardados(lista);
    setToast('Cálculo guardado localmente en este dispositivo.');
  };

  const reutilizarGuardado = (item: CalculoGuardadoLocal) => {
    resetEstadoCedula();
    setContexto(item.contexto);
    setCalculoActivo(item.tipo_calculo);
    setEditandoDatos(false);
    setMostrarGuardados(false);
    setMensajeErrorSeleccion(null);
    setToast(`Datos de ${item.trabajador_nombre} cargados para reutilizar.`);
  };

  const handleEliminarGuardado = (id: string) => {
    setGuardados(eliminarCalculoGuardado(id));
  };

  const handleBorrarTodosGuardados = () => {
    borrarTodosCalculosGuardados();
    setGuardados([]);
    setMostrarGuardados(false);
    setToast('Todos los cálculos guardados fueron eliminados de este dispositivo.');
  };

  const volverACalculadores = () => {
    setCalculoActivo(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const abrirEdicionDatos = () => {
    setEditandoDatos(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formularioVacio =
    !contexto.nombre && !contexto.cedula && !contexto.fecha_ingreso && !contexto.salario_mensual;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Notificación breve de acciones */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 max-w-md bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-medium print:hidden"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* ENCABEZADO LIMPIO                                                 */}
      {/* ================================================================= */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5 print:hidden">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A] tracking-tight text-balance">
            RRHH – Calculadora Laboral Venezuela
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Calcula prestaciones, vacaciones, liquidaciones y demás derechos laborales conforme a la legislación venezolana.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {formularioVacio && (
            <button
              type="button"
              onClick={cargarEjemploRapido}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-700 hover:text-[#00277A] text-xs font-semibold transition whitespace-nowrap"
            >
              Probar con ejemplo
            </button>
          )}

          <button
            type="button"
            onClick={() => setMostrarGuardados((v) => !v)}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${
              mostrarGuardados
                ? 'border-[#00277A] bg-blue-50 text-[#00277A]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-[#00277A]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Guardados ({guardados.length})
          </button>

          <button
            type="button"
            onClick={iniciarNuevoCalculo}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-red-500 text-slate-700 hover:text-red-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Nuevo cálculo
          </button>
        </div>
      </header>

      {/* ================================================================= */}
      {/* PANEL OPCIONAL DE CÁLCULOS GUARDADOS EN EL DISPOSITIVO            */}
      {/* ================================================================= */}
      {mostrarGuardados && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Cálculos guardados en este dispositivo</h2>
              <p className="text-xs text-slate-500">
                Almacenamiento privado y opcional en tu navegador. Ningún dato se sube a servidores externos.
              </p>
            </div>
            {guardados.length > 0 && (
              <button
                type="button"
                onClick={handleBorrarTodosGuardados}
                className="text-xs font-semibold text-red-600 hover:text-red-800 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Borrar todo
              </button>
            )}
          </div>

          {guardados.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              Aún no has guardado ningún cálculo. Al obtener un resultado podrás guardarlo opcionalmente para reutilizarlo después.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {guardados.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {item.trabajador_nombre} · {item.etiqueta_calculo}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {item.trabajador_cedula} · {item.resumen_corto} · Guardado{' '}
                      {new Date(item.guardado_en).toLocaleDateString('es-VE')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <strong className="font-mono text-[#00277A] tabular-nums">
                      {formatMonto(item.total_referencial, item.moneda)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => reutilizarGuardado(item)}
                      className="px-3 py-1.5 rounded-lg bg-[#00277A] text-white font-semibold hover:bg-[#001D5E] transition whitespace-nowrap"
                    >
                      Reutilizar datos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEliminarGuardado(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition"
                      aria-label="Eliminar cálculo guardado"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* PASO 1: DATOS DEL TRABAJADOR (CÉDULA PRIORITARIA + MONTO VE)      */}
      {/* ================================================================= */}
      {editandoDatos || !calculoActivo ? (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">1. Datos del trabajador</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Introdúcelos una sola vez. Todos los calculadores reutilizarán estos datos automáticamente.
              </p>
            </div>
            {!formularioVacio && (
              <button
                type="button"
                onClick={iniciarNuevoCalculo}
                className="text-xs font-semibold text-slate-500 hover:text-red-600 transition"
              >
                Limpiar formulario
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* CAMPO 1 (PRIORITARIO): CÉDULA DE IDENTIDAD INTEGRADA CON CONSULTAR CÉDULA */}
            <div className="space-y-1.5 text-xs sm:col-span-2 lg:col-span-2">
              <span className="font-semibold text-slate-700 block">
                Cédula de identidad{' '}
                <span className="font-normal text-slate-500">
                  (consulta automática de titular vía Consultar Cédula)
                </span>
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex gap-2 flex-1">
                  <select
                    aria-label="Nacionalidad"
                    value={contexto.nacionalidad}
                    onChange={(e) => handleNacionalidadChange(e.target.value as 'V' | 'E')}
                    className="min-h-[42px] px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#00277A]"
                  >
                    <option value="V">V</option>
                    <option value="E">E</option>
                  </select>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ej. 12345678"
                    value={contexto.cedula}
                    onChange={(e) => handleCedulaChange(e.target.value)}
                    onBlur={handleCedulaBlur}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void ejecutarConsultaCedula(true);
                      }
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#00277A]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void ejecutarConsultaCedula(true)}
                  disabled={estadoCedula === 'consultando'}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                >
                  {estadoCedula === 'consultando' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Consultando...
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5 text-[#F8D800]" />
                      Consultar cédula
                    </>
                  )}
                </button>
              </div>

              {/* Estado accesible de consulta (icono + texto explícito, sin bloquear nunca) */}
              {estadoCedula !== 'inactivo' && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-start gap-1.5 text-[11px] leading-snug pt-0.5 ${
                    estadoCedula === 'encontrado'
                      ? 'text-emerald-800'
                      : estadoCedula === 'error'
                      ? 'text-amber-900'
                      : estadoCedula === 'consultando'
                      ? 'text-[#0050B8]'
                      : 'text-slate-600'
                  }`}
                >
                  {estadoCedula === 'consultando' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {estadoCedula === 'encontrado' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {estadoCedula === 'no_encontrado' && (
                    <Info className="w-3.5 h-3.5 text-[#0050B8] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {estadoCedula === 'error' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{mensajeCedula}</span>
                </div>
              )}
            </div>

            {/* CAMPO 2: NOMBRE Y APELLIDO (AUTOCOMPLETADO SI EXISTE REGISTRO, SIEMPRE EDITABLE) */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-700">
                Nombre y apellido del trabajador
              </span>
              <input
                ref={nombreInputRef}
                type="text"
                placeholder="Ej. Juan Pérez"
                value={contexto.nombre}
                onChange={(e) => {
                  setNombreAutocompletado(false);
                  actualizarContexto({ nombre: e.target.value });
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#00277A]"
              />
            </label>

            {/* CAMPO 3: FECHA DE INGRESO */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-700">Fecha de ingreso *</span>
              <input
                type="date"
                value={contexto.fecha_ingreso}
                onChange={(e) => actualizarContexto({ fecha_ingreso: e.target.value })}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#00277A]"
              />
            </label>

            {/* CAMPO 4: FECHA DE EGRESO O CORTE */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-700">
                Fecha de egreso o corte <span className="font-normal text-slate-400">(opcional)</span>
              </span>
              <input
                type="date"
                value={contexto.fecha_egreso}
                onChange={(e) => actualizarContexto({ fecha_egreso: e.target.value })}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#00277A]"
              />
            </label>

            {/* CAMPO 5: SALARIO MENSUAL EN FORMATO VENEZOLANO */}
            <div className="space-y-1.5 text-xs">
              <span className="font-semibold text-slate-700 block">Salario mensual actual *</span>
              <div className="flex gap-2">
                <select
                  aria-label="Moneda del salario"
                  value={contexto.moneda}
                  onChange={(e) => actualizarContexto({ moneda: e.target.value as 'VES' | 'USD' })}
                  className="min-h-[42px] px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#00277A]"
                >
                  <option value="VES">Bs.</option>
                  <option value="USD">US$</option>
                </select>
                <MontoVenezolanoInput
                  aria-label="Salario mensual actual"
                  placeholder={contexto.moneda === 'VES' ? 'Ej. 325.000' : 'Ej. 1.250,50'}
                  value={contexto.salario_mensual}
                  onChange={(val) => actualizarContexto({ salario_mensual: val })}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#00277A]"
                />
              </div>
              <span className="text-[11px] text-slate-500 block">
                Formato venezolano: punto (.) miles, coma (,) decimales. Sin conversión automática entre Bs. y US$.
              </span>
            </div>

            {/* CAMPO 6: TIPO DE SALARIO */}
            <label className="block space-y-1.5 text-xs sm:col-span-2 lg:col-span-3">
              <span className="font-semibold text-slate-700">Tipo de salario</span>
              <select
                value={contexto.tipo_salario}
                onChange={(e) =>
                  actualizarContexto({ tipo_salario: e.target.value as 'fijo' | 'variable' | 'mixto' })
                }
                className="w-full sm:max-w-sm min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#00277A]"
              >
                <option value="fijo">Fijo</option>
                <option value="variable">Variable (comisiones / destajo)</option>
                <option value="mixto">Mixto (base fijo + variable)</option>
              </select>
            </label>
          </div>

          {/* Sección plegable: información adicional solo cuando corresponda */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setMostrarAdicionales((v) => !v)}
              className="text-xs font-semibold text-[#00277A] flex items-center gap-1.5 hover:underline"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${mostrarAdicionales ? 'rotate-180' : ''}`} />
              Jornada laboral e información salarial adicional (solo si corresponde)
            </button>

            {mostrarAdicionales && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 pt-1">
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Jornada laboral</span>
                  <select
                    value={contexto.jornada}
                    onChange={(e) =>
                      actualizarContexto({ jornada: e.target.value as 'diurna' | 'mixta' | 'nocturna' })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  >
                    <option value="diurna">Diurna (8 h/día · 40 h/sem)</option>
                    <option value="mixta">Mixta (7,5 h/día · 37,5 h/sem)</option>
                    <option value="nocturna">Nocturna (7 h/día · 35 h/sem)</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">
                    Bonificaciones salariales/mes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
                  </span>
                  <MontoVenezolanoInput
                    placeholder="Opcional"
                    value={contexto.bonificaciones_salariales_mensuales}
                    onChange={(val) => actualizarContexto({ bonificaciones_salariales_mensuales: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">
                    Comisiones promedio/mes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
                  </span>
                  <MontoVenezolanoInput
                    placeholder="Opcional"
                    value={contexto.comisiones_promedio_mensual}
                    onChange={(val) => actualizarContexto({ comisiones_promedio_mensual: val })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Días de utilidades/año (30–120)</span>
                  <input
                    type="number"
                    min={30}
                    max={120}
                    value={contexto.dias_utilidades_anuales}
                    onChange={(e) => actualizarContexto({ dias_utilidades_anuales: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </label>
              </div>
            )}
          </div>

          {mensajeErrorSeleccion && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{mensajeErrorSeleccion}</span>
            </div>
          )}

          {calculoActivo && entidades.tieneDatosMinimos && (
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setEditandoDatos(false)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold transition"
              >
                Aplicar datos y ver cálculo
              </button>
            </div>
          )}
        </section>
      ) : (
        /* Barra compacta con los datos cargados (cuando hay un cálculo abierto) */
        <section className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <strong className="text-sm text-slate-900 font-bold">
              {contexto.nombre.trim() || 'Trabajador'}
            </strong>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {contexto.cedula ? `${contexto.nacionalidad}-${contexto.cedula}` : 'Sin cédula'}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="tabular-nums">
              Ingreso {contexto.fecha_ingreso} → {contexto.fecha_egreso ? `Egreso ${contexto.fecha_egreso}` : `Corte ${entidades.fechaCorteEfectiva}`}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <strong className="font-mono text-[#00277A] tabular-nums">
              {formatMonto(parsearMontoVenezolano(contexto.salario_mensual), contexto.moneda)}/mes
            </strong>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="capitalize">Salario {contexto.tipo_salario}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={abrirEdicionDatos}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 hover:border-[#00277A] text-slate-700 hover:text-[#00277A] text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Modificar datos
            </button>
            <button
              type="button"
              onClick={volverACalculadores}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Todos los cálculos
            </button>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* PASO 2: BOTONES GRANDES DE SELECCIÓN DE CÁLCULOS                  */}
      {/* ================================================================= */}
      {!calculoActivo ? (
        <section className="space-y-3 print:hidden" aria-labelledby="seleccion-calculo-titulo">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
            <h2 id="seleccion-calculo-titulo" className="text-base font-bold text-slate-900">
              2. ¿Qué deseas calcular?
            </h2>
            <span className="text-xs text-slate-500">
              Selecciona una operación para calcular al instante con los datos ingresados
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CALCULADORES.map((item) => {
              const Icono = item.icono;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => seleccionarCalculo(item.id)}
                  className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#00277A] hover:shadow-sm text-left transition-all duration-150 active:scale-[0.99] flex flex-col justify-between gap-3 group min-h-[146px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#00277A] group-hover:bg-[#00277A] group-hover:text-[#F8D800] flex items-center justify-center transition-colors">
                      <Icono className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">{item.numero}</span>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-[#00277A] leading-snug">
                      {item.titulo}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mt-1">{item.descripcion}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* Navegación rápida entre los 8 calculadores sin perder los datos del trabajador */
        <div className="space-y-5">
          <nav
            aria-label="Cambiar de calculador laboral"
            className="bg-slate-100 p-1 rounded-xl flex flex-wrap gap-1 print:hidden"
          >
            {CALCULADORES.map((item) => {
              const Icono = item.icono;
              const activo = calculoActivo === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => seleccionarCalculo(item.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${
                    activo
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#00277A] hover:bg-white/70'
                  }`}
                >
                  <Icono className={`w-3.5 h-3.5 ${activo ? 'text-[#F8D800]' : 'text-slate-400'}`} />
                  <span>{item.titulo}</span>
                </button>
              );
            })}
          </nav>

          {/* Calculador activo */}
          {entidades.tieneDatosMinimos ? (
            calculoActivo === 'otros' ? (
              <RrhhOtrosCalculos
                contexto={contexto}
                onActualizarContexto={actualizarContexto}
                trabajador={entidades.trabajador}
                empresa={entidades.empresa}
                parametros={entidades.parametros}
                fechaCorteEfectiva={entidades.fechaCorteEfectiva}
                onAbrirVistaPrevia={setVistaPrevia}
                onGuardarCalculo={handleGuardarCalculo}
                onVolverCalculadores={volverACalculadores}
                onModificarDatos={abrirEdicionDatos}
                onNuevoCalculo={iniciarNuevoCalculo}
              />
            ) : (
              <RrhhCalculadoresPrincipales
                tipo={calculoActivo}
                contexto={contexto}
                onActualizarContexto={actualizarContexto}
                trabajador={entidades.trabajador}
                empresa={entidades.empresa}
                parametros={entidades.parametros}
                fechaCorteEfectiva={entidades.fechaCorteEfectiva}
                onAbrirVistaPrevia={setVistaPrevia}
                onGuardarCalculo={handleGuardarCalculo}
                onVolverCalculadores={volverACalculadores}
                onModificarDatos={abrirEdicionDatos}
                onNuevoCalculo={iniciarNuevoCalculo}
              />
            )
          ) : (
            <div className="bg-white rounded-2xl border border-amber-200 p-5 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{entidades.erroresBasicos.join(' ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Modal de vista previa opcional */}
      <RrhhPreviewModal documento={vistaPrevia} onCerrar={() => setVistaPrevia(null)} />
    </div>
  );
};
