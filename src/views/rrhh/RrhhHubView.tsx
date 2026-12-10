/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RRHH – Calculadora Laboral Venezuela (A MANO).
 *
 * Herramienta universal de cálculos laborales venezolanos sin administración empresarial,
 * sin nóminas corporativas, sin cuentas y sin inicio de sesión.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IconAlerta,
  IconBuscar,
  IconCalculadora,
  IconCalendarioOrg,
  IconCargando,
  IconCedula,
  IconCheckCirculo,
  IconChevronAbajo,
  IconDivisas,
  IconEditar,
  IconEliminar,
  IconExplorar,
  IconFavoritos,
  IconFinanzas,
  IconInfo,
  IconNomina,
  IconPrecioMargen,
  IconRecientes,
  IconReiniciar,
  IconVolver,
} from '../../components/brand/AManoIcons';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  PageHeader,
} from '../../components/ui/DesignSystem';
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
    descripcion:
      'Finiquito completo según ingreso, egreso, causa de terminación, indemnización Art. 92 y pagos previos.',
    icono: IconNomina,
  },
  {
    id: 'prestaciones',
    numero: '02',
    titulo: 'Prestaciones sociales',
    descripcion:
      'Garantía trimestral Art. 142, días adicionales, retroactividad, comparación legal e intereses Art. 143.',
    icono: IconFinanzas,
  },
  {
    id: 'vacaciones',
    numero: '03',
    titulo: 'Vacaciones',
    descripcion:
      'Días adquiridos, vacaciones vencidas o pendientes, fracción proporcional y bono vacacional.',
    icono: IconCalendarioOrg,
  },
  {
    id: 'utilidades',
    numero: '04',
    titulo: 'Utilidades',
    descripcion:
      'Utilidades o aguinaldos Arts. 131–140, proporcionalidad por meses, anticipos y retención INCES 0,5%.',
    icono: IconPrecioMargen,
  },
  {
    id: 'salario',
    numero: '05',
    titulo: 'Salario y conceptos laborales',
    descripcion:
      'Salario diario, quincenal, por hora, salario normal, salario integral y promedios variables (3m y 6m).',
    icono: IconCalculadora,
  },
  {
    id: 'horas_extras',
    numero: '06',
    titulo: 'Horas extras y jornada laboral',
    descripcion:
      'Horas extras diurnas (+50%) y nocturnas, bono nocturno (+30%), feriados y descansos trabajados (+150%).',
    icono: IconRecientes,
  },
  {
    id: 'anticipos',
    numero: '07',
    titulo: 'Anticipos y pagos laborales',
    descripcion:
      'Límite legal del 75% (Art. 144) y registro de anticipos o pagos acreditables para descontar en el cálculo.',
    icono: IconDivisas,
  },
  {
    id: 'otros',
    numero: '08',
    titulo: 'Otros cálculos laborales',
    descripcion:
      'Seguridad social (IVSS/FAOV/INCES/9%), indemnizaciones especiales, maternidad/reposos, cestaticket y auditoría.',
    icono: IconExplorar,
  },
];

export const RrhhHubView: React.FC = () => {
  const [contexto, setContexto] = useState<ContextoTrabajadorCalculo>(() => cargarBorradorSesion());
  const [calculoActivo, setCalculoActivo] = useState<TipoCalculadoraId | null>(null);
  const [editandoDatos, setEditandoDatos] = useState<boolean>(true);
  const [mostrarAdicionales, setMostrarAdicionales] = useState<boolean>(false);
  const [mostrarGuardados, setMostrarGuardados] = useState<boolean>(false);
  const [guardados, setGuardados] = useState<CalculoGuardadoLocal[]>(() =>
    listarCalculosGuardados()
  );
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
        setMensajeCedula(
          'Introduzca entre 5 y 9 dígitos para consultar la cédula, o ingrese el nombre manualmente.'
        );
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
      trabajador_cedula: contexto.cedula
        ? `${contexto.nacionalidad}-${contexto.cedula}`
        : 'Sin cédula',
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
    !contexto.nombre &&
    !contexto.cedula &&
    !contexto.fecha_ingreso &&
    !contexto.salario_mensual;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Notificación breve de acciones */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 z-40 max-w-md bg-[#263B2B] dark:bg-[#1A291E] text-[#F5F1E5] border border-[#718653]/45 px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold print:hidden amano-toast-enter"
        >
          <IconCheckCirculo className="w-4 h-4 text-[#B7C77A] amano-icon-mono shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Encabezado */}
      <div className="print:hidden">
        <PageHeader
          titulo="RRHH – Calculadora Laboral Venezuela"
          descripcion="Calcula prestaciones, vacaciones, liquidaciones y demás derechos laborales conforme a la legislación venezolana vigente (LOTTT)."
          herramientaId="calc-rrhh"
          accion={
            <div className="flex flex-wrap items-center gap-2">
              {formularioVacio && (
                <button type="button" onClick={cargarEjemploRapido} className={AMANO_BTN_SECONDARY}>
                  Probar con ejemplo
                </button>
              )}

              <button
                type="button"
                onClick={() => setMostrarGuardados((v) => !v)}
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
                  mostrarGuardados
                    ? 'border-[#173F46] dark:border-[#B7C77A] bg-[#718653]/16 dark:bg-[#B7C77A]/18 text-[#173F46] dark:text-[#B7C77A]'
                    : 'border-[#E2DDD0] dark:border-[#2F4736] bg-white dark:bg-[#1A291E] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                }`}
              >
                <IconFavoritos filled={mostrarGuardados} className="w-4 h-4" />
                <span>Guardados ({guardados.length})</span>
              </button>

              <button
                type="button"
                onClick={iniciarNuevoCalculo}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-white dark:bg-[#1A291E] hover:border-[#9E3B33] text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#8A2F28] dark:hover:text-[#EB8B83] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <IconReiniciar className="w-4 h-4" />
                <span>Nuevo cálculo</span>
              </button>
            </div>
          }
        />
      </div>

      {/* PANEL OPCIONAL DE CÁLCULOS GUARDADOS EN EL DISPOSITIVO */}
      {mostrarGuardados && (
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-3 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Cálculos guardados en este dispositivo
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Almacenamiento privado y opcional en tu navegador. Ningún dato se sube a servidores externos.
              </p>
            </div>
            {guardados.length > 0 && (
              <button
                type="button"
                onClick={handleBorrarTodosGuardados}
                className="min-h-[36px] px-3 rounded-lg text-xs font-bold text-[#8A2F28] dark:text-[#EB8B83] hover:bg-[#9E3B33]/10 flex items-center gap-1 transition"
              >
                <IconEliminar className="w-3.5 h-3.5 amano-icon-mono" />
                <span>Borrar todo</span>
              </button>
            )}
          </div>

          {guardados.length === 0 ? (
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] py-3">
              Aún no has guardado ningún cálculo. Al obtener un resultado podrás guardarlo opcionalmente para reutilizarlo después.
            </p>
          ) : (
            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border-t border-[#E2DDD0] dark:border-[#2F4736]">
              {guardados.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#263B2B] dark:text-[#F5F1E5] truncate">
                      {item.trabajador_nombre} · {item.etiqueta_calculo}
                    </p>
                    <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                      {item.trabajador_cedula} · {item.resumen_corto} · Guardado{' '}
                      {new Date(item.guardado_en).toLocaleDateString('es-VE')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <strong className="font-mono text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                      {formatMonto(item.total_referencial, item.moneda)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => reutilizarGuardado(item)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] font-bold hover:opacity-92 transition whitespace-nowrap"
                    >
                      Reutilizar datos
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEliminarGuardado(item.id)}
                      className="min-h-[38px] min-w-[38px] rounded-xl text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#8A2F28] dark:hover:text-[#EB8B83] flex items-center justify-center transition"
                      aria-label="Eliminar cálculo guardado"
                    >
                      <IconEliminar className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PASO 1: DATOS DEL TRABAJADOR */}
      {editandoDatos || !calculoActivo ? (
        <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-5 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                1. Datos del trabajador
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
                Introdúcelos una sola vez. Todos los calculadores reutilizarán estos datos automáticamente.
              </p>
            </div>
            {!formularioVacio && (
              <button
                type="button"
                onClick={iniciarNuevoCalculo}
                className="text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#8A2F28] dark:hover:text-[#EB8B83] transition"
              >
                Limpiar formulario
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* CAMPO 1: CÉDULA DE IDENTIDAD */}
            <div className="space-y-1.5 text-xs sm:col-span-2 lg:col-span-2">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2] flex items-center gap-1.5">
                <IconCedula className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
                <span>
                  Cédula de identidad{' '}
                  <span className="font-normal text-[#5C6E5F] dark:text-[#A3B09A]">
                    (consulta automática de titular vía Consultar Cédula)
                  </span>
                </span>
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex gap-2 flex-1">
                  <select
                    aria-label="Nacionalidad"
                    value={contexto.nacionalidad}
                    onChange={(e) => handleNacionalidadChange(e.target.value as 'V' | 'E')}
                    className="min-h-[44px] px-3 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-sm font-bold text-[#263B2B] dark:text-[#F5F1E5] focus:outline-none focus:border-[#173F46] dark:focus:border-[#B7C77A]"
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
                    className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void ejecutarConsultaCedula(true)}
                  disabled={estadoCedula === 'consultando'}
                  className={AMANO_BTN_PRIMARY}
                >
                  {estadoCedula === 'consultando' ? (
                    <>
                      <IconCargando className="w-4 h-4 animate-spin" />
                      <span>Consultando...</span>
                    </>
                  ) : (
                    <>
                      <IconBuscar className="w-4 h-4" />
                      <span>Consultar cédula</span>
                    </>
                  )}
                </button>
              </div>

              {estadoCedula !== 'inactivo' && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-start gap-1.5 text-[11px] leading-snug pt-0.5 font-semibold ${
                    estadoCedula === 'encontrado'
                      ? 'text-[#556B3A] dark:text-[#B7C77A]'
                      : estadoCedula === 'error'
                      ? 'text-[#87551B] dark:text-[#E5B875]'
                      : estadoCedula === 'consultando'
                      ? 'text-[#173F46] dark:text-[#9FD0D6]'
                      : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                  }`}
                >
                  {estadoCedula === 'consultando' && (
                    <IconCargando className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {estadoCedula === 'encontrado' && (
                    <IconCheckCirculo className="w-3.5 h-3.5 amano-icon-mono shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {estadoCedula === 'no_encontrado' && (
                    <IconInfo className="w-3.5 h-3.5 amano-icon-mono shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {estadoCedula === 'error' && (
                    <IconAlerta className="w-3.5 h-3.5 amano-icon-mono shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{mensajeCedula}</span>
                </div>
              )}
            </div>

            {/* CAMPO 2: NOMBRE Y APELLIDO */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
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
                className={AMANO_INPUT_CLASS}
              />
            </label>

            {/* CAMPO 3: FECHA DE INGRESO */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Fecha de ingreso *
              </span>
              <input
                type="date"
                value={contexto.fecha_ingreso}
                onChange={(e) => actualizarContexto({ fecha_ingreso: e.target.value })}
                className={`${AMANO_INPUT_CLASS} tabular-nums`}
              />
            </label>

            {/* CAMPO 4: FECHA DE EGRESO O CORTE */}
            <label className="block space-y-1.5 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Fecha de egreso o corte{' '}
                <span className="font-normal text-[#5C6E5F] dark:text-[#A3B09A]">(opcional)</span>
              </span>
              <input
                type="date"
                value={contexto.fecha_egreso}
                onChange={(e) => actualizarContexto({ fecha_egreso: e.target.value })}
                className={`${AMANO_INPUT_CLASS} tabular-nums`}
              />
            </label>

            {/* CAMPO 5: SALARIO MENSUAL */}
            <div className="space-y-1.5 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2] block">
                Salario mensual actual *
              </span>
              <div className="flex gap-2">
                <select
                  aria-label="Moneda del salario"
                  value={contexto.moneda}
                  onChange={(e) => actualizarContexto({ moneda: e.target.value as 'VES' | 'USD' })}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-sm font-bold text-[#263B2B] dark:text-[#F5F1E5] focus:outline-none focus:border-[#173F46] dark:focus:border-[#B7C77A]"
                >
                  <option value="VES">Bs.</option>
                  <option value="USD">US$</option>
                </select>
                <MontoVenezolanoInput
                  aria-label="Salario mensual actual"
                  placeholder={contexto.moneda === 'VES' ? 'Ej. 325.000' : 'Ej. 1.250,50'}
                  value={contexto.salario_mensual}
                  onChange={(val) => actualizarContexto({ salario_mensual: val })}
                  className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] block">
                Formato venezolano: punto (.) miles, coma (,) decimales. Sin conversión automática entre Bs. y US$.
              </span>
            </div>

            {/* CAMPO 6: TIPO DE SALARIO */}
            <label className="block space-y-1.5 text-xs sm:col-span-2 lg:col-span-3">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Tipo de salario</span>
              <select
                value={contexto.tipo_salario}
                onChange={(e) =>
                  actualizarContexto({
                    tipo_salario: e.target.value as 'fijo' | 'variable' | 'mixto',
                  })
                }
                className={`${AMANO_INPUT_CLASS} sm:max-w-sm`}
              >
                <option value="fijo">Fijo</option>
                <option value="variable">Variable (comisiones / destajo)</option>
                <option value="mixto">Mixto (base fijo + variable)</option>
              </select>
            </label>
          </div>

          {/* Sección plegable */}
          <div className="border-t border-[#E2DDD0] dark:border-[#2F4736] pt-3">
            <button
              type="button"
              onClick={() => setMostrarAdicionales((v) => !v)}
              className="text-xs font-bold text-[#173F46] dark:text-[#B7C77A] flex items-center gap-1.5 hover:underline"
            >
              <IconChevronAbajo
                className={`w-4 h-4 transition-transform ${mostrarAdicionales ? 'rotate-180' : ''}`}
              />
              <span>Jornada laboral e información salarial adicional (solo si corresponde)</span>
            </button>

            {mostrarAdicionales && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 pt-1">
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Jornada laboral
                  </span>
                  <select
                    value={contexto.jornada}
                    onChange={(e) =>
                      actualizarContexto({
                        jornada: e.target.value as 'diurna' | 'mixta' | 'nocturna',
                      })
                    }
                    className={AMANO_INPUT_CLASS}
                  >
                    <option value="diurna">Diurna (8 h/día · 40 h/sem)</option>
                    <option value="mixta">Mixta (7,5 h/día · 37,5 h/sem)</option>
                    <option value="nocturna">Nocturna (7 h/día · 35 h/sem)</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Bonificaciones salariales/mes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
                  </span>
                  <MontoVenezolanoInput
                    placeholder="Opcional"
                    value={contexto.bonificaciones_salariales_mensuales}
                    onChange={(val) =>
                      actualizarContexto({ bonificaciones_salariales_mensuales: val })
                    }
                    className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Comisiones promedio/mes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
                  </span>
                  <MontoVenezolanoInput
                    placeholder="Opcional"
                    value={contexto.comisiones_promedio_mensual}
                    onChange={(val) => actualizarContexto({ comisiones_promedio_mensual: val })}
                    className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Días de utilidades/año (30–120)
                  </span>
                  <input
                    type="number"
                    min={30}
                    max={120}
                    value={contexto.dias_utilidades_anuales}
                    onChange={(e) => actualizarContexto({ dias_utilidades_anuales: e.target.value })}
                    className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>
              </div>
            )}
          </div>

          {mensajeErrorSeleccion && (
            <div className="p-3.5 rounded-xl bg-[#9A6324]/12 dark:bg-[#9A6324]/25 border border-[#9A6324]/30 text-[#7C4D16] dark:text-[#F5F1E5] text-xs flex items-center gap-2">
              <IconAlerta className="w-4 h-4 text-[#87551B] dark:text-[#E5B875] amano-icon-mono shrink-0" />
              <span>{mensajeErrorSeleccion}</span>
            </div>
          )}

          {calculoActivo && entidades.tieneDatosMinimos && (
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setEditandoDatos(false)}
                className={AMANO_BTN_PRIMARY}
              >
                Aplicar datos y ver cálculo
              </button>
            </div>
          )}
        </section>
      ) : (
        /* Barra compacta con los datos cargados */
        <section
          className={`${AMANO_CARD_CLASS} px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden`}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#3E5343] dark:text-[#D7D2C2]">
            <strong className="text-sm text-[#263B2B] dark:text-[#F5F1E5] font-black">
              {contexto.nombre.trim() || 'Trabajador'}
            </strong>
            <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#2F4736]">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {contexto.cedula ? `${contexto.nacionalidad}-${contexto.cedula}` : 'Sin cédula'}
            </span>
            <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#2F4736]">
              ·
            </span>
            <span className="tabular-nums">
              Ingreso {contexto.fecha_ingreso} →{' '}
              {contexto.fecha_egreso
                ? `Egreso ${contexto.fecha_egreso}`
                : `Corte ${entidades.fechaCorteEfectiva}`}
            </span>
            <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#2F4736]">
              ·
            </span>
            <strong className="font-mono text-[#173F46] dark:text-[#B7C77A] tabular-nums">
              {formatMonto(parsearMontoVenezolano(contexto.salario_mensual), contexto.moneda)}/mes
            </strong>
            <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#2F4736]">
              ·
            </span>
            <span className="capitalize">Salario {contexto.tipo_salario}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={abrirEdicionDatos} className={AMANO_BTN_SECONDARY}>
              <IconEditar className="w-4 h-4" />
              <span>Modificar datos</span>
            </button>
            <button type="button" onClick={volverACalculadores} className={AMANO_BTN_SECONDARY}>
              <IconVolver className="w-4 h-4" />
              <span>Todos los cálculos</span>
            </button>
          </div>
        </section>
      )}

      {/* PASO 2: BOTONES DE SELECCIÓN DE CÁLCULOS */}
      {!calculoActivo ? (
        <section className="space-y-3 print:hidden" aria-labelledby="seleccion-calculo-titulo">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
            <h2
              id="seleccion-calculo-titulo"
              className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]"
            >
              2. ¿Qué deseas calcular?
            </h2>
            <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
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
                  className={`${AMANO_CARD_CLASS} p-5 hover:border-[#718653] dark:hover:border-[#B7C77A] text-left transition-all duration-150 active:scale-[0.99] flex flex-col justify-between gap-3 group min-h-[150px]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-[#718653]/14 dark:bg-[#B7C77A]/15 text-[#173F46] dark:text-[#B7C77A] group-hover:bg-[#173F46] dark:group-hover:bg-[#B7C77A] group-hover:text-[#F5F1E5] dark:group-hover:text-[#111B14] flex items-center justify-center transition-colors">
                      <Icono className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                      {item.numero}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-black text-[#263B2B] dark:text-[#F5F1E5] group-hover:text-[#173F46] dark:group-hover:text-[#B7C77A] leading-snug">
                      {item.titulo}
                    </h3>
                    <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] leading-relaxed mt-1">
                      {item.descripcion}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* Navegación rápida entre los 8 calculadores */
        <div className="space-y-5">
          <nav
            aria-label="Cambiar de calculador laboral"
            className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1 print:hidden"
          >
            {CALCULADORES.map((item) => {
              const Icono = item.icono;
              const activo = calculoActivo === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => seleccionarCalculo(item.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition whitespace-nowrap shrink-0 ${
                    activo
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent shadow-xs amano-icon-on-accent'
                      : 'bg-white dark:bg-[#1A291E] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                  }`}
                >
                  <Icono className="w-4 h-4 shrink-0" />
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
            <div className="bg-white dark:bg-[#1A291E] rounded-2xl border border-[#9A6324]/35 p-5 text-xs text-[#7C4D16] dark:text-[#F5F1E5] flex items-center gap-2">
              <IconAlerta className="w-4 h-4 text-[#87551B] dark:text-[#E5B875] amano-icon-mono shrink-0" />
              <span>{entidades.erroresBasicos.join(' ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Modal de vista previa */}
      <RrhhPreviewModal documento={vistaPrevia} onCerrar={() => setVistaPrevia(null)} />
    </div>
  );
};
