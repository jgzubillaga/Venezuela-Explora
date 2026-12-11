import React, { useState, useMemo } from 'react';
import { ConsultaCedulaResultado, UsuarioActual } from '../types';
import { generarPdfCedula } from '../services/pdfService';
import { compartirContenido } from '../services/shareService';
import { vincularTerritorioCedula } from '../services/territorioMatcher';
import { VenezuelaMap } from '../components/VenezuelaMap';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  FeedbackNotice,
} from '../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCandado,
  IconCargando,
  IconCedula,
  IconCerrar,
  IconCheckCirculo,
  IconCompartir,
  IconDocumentos,
  IconEscudo,
  IconFlechaDerecha,
  IconGraficos,
  IconInfo,
  IconMapa,
  IconUbicacion,
  IconWeb,
} from '../components/brand/AManoIcons';

interface CedulaViewProps {
  usuario: UsuarioActual;
  modoPruebas: boolean;
  modo?: 'completo' | 'portada';
  resultadoInicial?: ConsultaCedulaResultado | null;
  onAbrirFichaCompleta?: (resultado: ConsultaCedulaResultado) => void;
}

export const CedulaView: React.FC<CedulaViewProps> = ({
  usuario,
  modoPruebas,
  modo = 'completo',
  resultadoInicial = null,
  onAbrirFichaCompleta,
}) => {
  const [nacionalidad, setNacionalidad] = useState<'V' | 'E'>(
    resultadoInicial?.nacionalidad === 'E' ? 'E' : 'V'
  );
  const [cedulaNumero, setCedulaNumero] = useState(resultadoInicial?.cedula || '');
  const [cargando, setCargando] = useState(false);
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ConsultaCedulaResultado | null>(resultadoInicial);
  const [compartidoExito, setCompartidoExito] = useState(false);

  React.useEffect(() => {
    if (resultadoInicial) {
      setResultado(resultadoInicial);
      setNacionalidad(resultadoInicial.nacionalidad === 'E' ? 'E' : 'V');
      setCedulaNumero(resultadoInicial.cedula || '');
      setErrorValidacion(null);
    }
  }, [resultadoInicial]);

  const fichaTerritorial = useMemo(
    () => (resultado ? vincularTerritorioCedula(resultado) : null),
    [resultado]
  );

  const tieneAcceso = modoPruebas || usuario.permisos.consultar_cedulas;

  const handleConsultar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorValidacion(null);
    setResultado(null);

    const cleanNumero = cedulaNumero.trim().replace(/\D/g, '');

    if (!cleanNumero) {
      setErrorValidacion('Por favor ingrese el número de cédula.');
      return;
    }

    if (cleanNumero.length < 5 || cleanNumero.length > 9) {
      setErrorValidacion('El número de cédula debe contener entre 5 y 9 dígitos.');
      return;
    }

    setCargando(true);

    try {
      const response = await fetch('/api/cedula/consultar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nacionalidad,
          cedula: cleanNumero,
          usuario_id: usuario.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.mensaje || 'Error al procesar la consulta en el servidor.');
      }

      setResultado(data);
    } catch (err: any) {
      setErrorValidacion(err.message || 'Error de conexión con el servicio.');
    } finally {
      setCargando(false);
    }
  };

  const handleCompartir = async () => {
    if (!resultado) return;
    const res = await compartirContenido({
      title: `Consulta de Cédula ${resultado.nacionalidad}-${resultado.cedula} · A mano`,
      text: `Documento: ${resultado.nacionalidad}-${resultado.cedula}\nTitular: ${
        resultado.nombre_completo || 'No especificado'
      }\nEntidad: ${resultado.estado || 'No especificada'}\nMunicipio: ${
        resultado.municipio || 'No especificado'
      }\nLocalidad: ${resultado.localidad || 'Referencial'}`,
    });
    if (res.compartido) {
      setCompartidoExito(true);
      setTimeout(() => setCompartidoExito(false), 2500);
    }
  };

  if (!tieneAcceso) {
    if (modo === 'portada') {
      return (
        <section className={`${AMANO_CARD_CLASS} p-4 flex items-center gap-3`}>
          <div className="w-10 h-10 rounded-xl bg-[#D7263D]/12 dark:bg-[#E34A59]/22 text-[#B91C2E] dark:text-[#E34A59] flex items-center justify-center shrink-0">
            <IconCandado className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
              Consultar cédula
            </h2>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1]">
              Acceso restringido para el rol <strong>{usuario.rol.replace('_', ' ')}</strong>. Activa los permisos en Ajustes.
            </p>
          </div>
        </section>
      );
    }
    return (
      <div className={`max-w-md mx-auto my-12 p-8 ${AMANO_CARD_CLASS} text-center space-y-4`}>
        <div className="w-12 h-12 rounded-2xl bg-[#D7263D]/12 dark:bg-[#E34A59]/22 text-[#B91C2E] dark:text-[#E34A59] flex items-center justify-center mx-auto">
          <IconCandado className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-black text-[#102A43] dark:text-[#F5F7FA]">
          Acceso Restringido
        </h2>
        <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
          El módulo de consulta de personas naturales contiene información sujeta a controles de acceso según la política de seguridad nacional.
        </p>
        <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
          Rol actual: <strong>{usuario.rol}</strong>. Puedes activar el modo de pruebas en Ajustes para explorar la interfaz.
        </p>
      </div>
    );
  }

  // Modo compacto integrado en portada
  if (modo === 'portada') {
    const nombreTitular =
      resultado?.nombre_completo ||
      `${resultado?.primer_nombre || ''} ${resultado?.primer_apellido || ''}`.trim() ||
      'No especificado';

    return (
      <section aria-labelledby="titulo-consultar-cedula" className={`${AMANO_CARD_CLASS} overflow-hidden`}>
        <div className="h-1 bg-gradient-to-r from-[#F5C928] via-[#1456A0] to-[#D7263D]" aria-hidden="true" />
        <div className="p-3.5 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white flex items-center justify-center shrink-0">
                <IconCedula className="w-5 h-5 amano-icon-on-accent" />
              </div>
              <div className="min-w-0">
                <h1
                  id="titulo-consultar-cedula"
                  className="text-lg sm:text-xl font-black text-[#102A43] dark:text-[#F5F7FA] leading-tight"
                >
                  Consultar cédula
                </h1>
                <p className="text-[11px] sm:text-xs text-[#627D98] dark:text-[#8EA4BE] leading-snug">
                  Selecciona V o E e ingresa solo números (5 a 9 dígitos)
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleConsultar} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div
                  className="flex rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] p-1 border border-[#E2E7EE] dark:border-[#233854] shrink-0"
                  role="group"
                  aria-label="Nacionalidad"
                >
                  <button
                    type="button"
                    onClick={() => setNacionalidad('V')}
                    aria-pressed={nacionalidad === 'V'}
                    className={`min-h-[44px] min-w-[44px] px-3 text-sm font-black rounded-lg transition ${
                      nacionalidad === 'V'
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                        : 'text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA]'
                    }`}
                  >
                    V
                  </button>
                  <button
                    type="button"
                    onClick={() => setNacionalidad('E')}
                    aria-pressed={nacionalidad === 'E'}
                    className={`min-h-[44px] min-w-[44px] px-3 text-sm font-black rounded-lg transition ${
                      nacionalidad === 'E'
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                        : 'text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA]'
                    }`}
                  >
                    E
                  </button>
                </div>

                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={9}
                    autoComplete="off"
                    value={cedulaNumero}
                    onChange={(e) => {
                      setErrorValidacion(null);
                      setCedulaNumero(e.target.value.replace(/\D/g, ''));
                    }}
                    placeholder="Ej: 12345678"
                    aria-label="Número de cédula"
                    className={`${AMANO_INPUT_CLASS} pr-9 font-mono font-bold`}
                  />
                  {cedulaNumero && (
                    <button
                      type="button"
                      onClick={() => {
                        setCedulaNumero('');
                        setErrorValidacion(null);
                        setResultado(null);
                      }}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg text-[#627D98] hover:text-[#102A43] dark:text-[#8EA4BE] dark:hover:text-[#F5F7FA] flex items-center justify-center"
                      aria-label="Limpiar número de cédula"
                    >
                      <IconCerrar className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={cargando}
                className={`${AMANO_BTN_PRIMARY} min-h-[46px] px-6 shrink-0`}
              >
                {cargando ? (
                  <>
                    <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                    <span>Consultando...</span>
                  </>
                ) : (
                  <>
                    <IconBuscar className="w-4 h-4 amano-icon-on-accent" />
                    <span>Consultar</span>
                  </>
                )}
              </button>
            </div>

            {errorValidacion && <FeedbackNotice tipo="error" texto={errorValidacion} />}
          </form>

          {resultado && (
            <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] space-y-3 vx-view-enter">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center gap-1">
                    <IconCheckCirculo className="w-3.5 h-3.5" />
                    <span>Registro identificado · {resultado.fuente}</span>
                  </p>
                  <p className="text-sm sm:text-base font-black text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                    {nombreTitular}
                  </p>
                  <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] tabular-nums">
                    <strong className="font-mono text-[#1456A0] dark:text-[#63A4FF]">
                      {resultado.nacionalidad}-{resultado.cedula}
                    </strong>
                    {resultado.rif && resultado.rif.trim() !== '' && (
                      <>
                        <span className="mx-1.5 text-[#CBD5E1] dark:text-[#233854]">·</span>
                        <span className="font-mono">RIF: {resultado.rif}</span>
                      </>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setResultado(null);
                    setCedulaNumero('');
                  }}
                  className="text-xs text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] font-bold px-2 py-1 rounded-lg hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] transition"
                >
                  Nueva consulta
                </button>
              </div>

              {fichaTerritorial && (
                <div className={`${AMANO_SUBCARD_CLASS} p-3 text-xs space-y-1`}>
                  <div className="flex items-center gap-1.5 text-[#102A43] dark:text-[#F5F7FA] font-bold">
                    <IconUbicacion className="w-3.5 h-3.5 text-[#D7263D] dark:text-[#E34A59] shrink-0" />
                    <span>
                      {[
                        fichaTerritorial.nombreEstadoRegistrado,
                        fichaTerritorial.nombreMunicipioRegistrado,
                        fichaTerritorial.parroquia
                          ? `Pq. ${fichaTerritorial.nombreParroquiaRegistrado}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#334E68] dark:text-[#CBD5E1]">
                    Centro electoral: <strong>{fichaTerritorial.centroVotacionOLocalidad}</strong> (no constituye dirección residencial privada).
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {onAbrirFichaCompleta && (
                  <button
                    type="button"
                    onClick={() => onAbrirFichaCompleta(resultado)}
                    className={AMANO_BTN_PRIMARY}
                  >
                    <span>Ver ficha territorial y mapa</span>
                    <IconFlechaDerecha className="w-3.5 h-3.5 amano-icon-on-accent" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => generarPdfCedula(resultado)}
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconDocumentos className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleCompartir}
                  className={AMANO_BTN_SECONDARY}
                >
                  <IconCompartir className="w-3.5 h-3.5" />
                  <span>{compartidoExito ? 'Compartido' : 'Compartir'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Formulario de Consulta */}
      <div className={`${AMANO_CARD_CLASS} p-5 sm:p-6`}>
        <form onSubmit={handleConsultar} className="space-y-4">
          <label className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider">
            Número de Identificación (CedulaVE)
          </label>

          <div className="flex flex-col sm:flex-row gap-2">
            {/* Selector de Nacionalidad */}
            <div className="flex rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] p-1 border border-[#E2E7EE] dark:border-[#233854] shrink-0">
              <button
                type="button"
                onClick={() => setNacionalidad('V')}
                className={`min-h-[44px] px-4 py-2 text-xs font-black rounded-lg transition ${
                  nacionalidad === 'V'
                    ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                    : 'text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA]'
                }`}
              >
                V (Venezolano)
              </button>
              <button
                type="button"
                onClick={() => setNacionalidad('E')}
                className={`min-h-[44px] px-4 py-2 text-xs font-black rounded-lg transition ${
                  nacionalidad === 'E'
                    ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs'
                    : 'text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA]'
                }`}
              >
                E (Extranjero)
              </button>
            </div>

            <div className="relative flex-1">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={9}
                value={cedulaNumero}
                onChange={(e) => {
                  setErrorValidacion(null);
                  setCedulaNumero(e.target.value.replace(/\D/g, ''));
                }}
                placeholder="Ejemplo: 12345678"
                className={`${AMANO_INPUT_CLASS} font-mono font-bold`}
              />
            </div>

            <button
              type="submit"
              disabled={cargando}
              className={`${AMANO_BTN_PRIMARY} px-6 shrink-0`}
            >
              {cargando ? (
                <>
                  <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                  <span>Consultando...</span>
                </>
              ) : (
                <>
                  <IconBuscar className="w-4 h-4 amano-icon-on-accent" />
                  <span>Consultar Cédula</span>
                </>
              )}
            </button>
          </div>

          {errorValidacion && <FeedbackNotice tipo="error" texto={errorValidacion} />}
        </form>
      </div>

      {/* Resultados de la Consulta */}
      {resultado && (
        <div className={`${AMANO_CARD_CLASS} p-4 sm:p-6 space-y-6 vx-view-enter`}>
          {/* Cabecera del Resultado */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E7EE] dark:border-[#233854]">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1456A0] dark:text-[#63A4FF]">
                  <IconCheckCirculo className="w-4 h-4" />
                  Registro identificado
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#233854]">
                  ·
                </span>
                <span className="text-[#627D98] dark:text-[#8EA4BE] font-medium">
                  {resultado.fuente}
                </span>
              </div>
              <h2 className="text-2xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-1 tabular-nums">
                {resultado.nacionalidad}-{resultado.cedula}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => generarPdfCedula(resultado)}
                className={`${AMANO_BTN_PRIMARY} flex-1 sm:flex-none`}
              >
                <IconDocumentos className="w-4 h-4 amano-icon-on-accent" />
                <span>Descargar PDF</span>
              </button>

              <button
                type="button"
                onClick={handleCompartir}
                className={`${AMANO_BTN_SECONDARY} flex-1 sm:flex-none`}
              >
                <IconCompartir className="w-4 h-4" />
                <span>{compartidoExito ? 'Compartido' : 'Compartir'}</span>
              </button>
            </div>
          </div>

          {/* Sección 1: Datos de Identidad Civil */}
          <div className="space-y-3">
            <h3 className="font-black text-xs uppercase tracking-wider text-[#334E68] dark:text-[#CBD5E1] flex items-center gap-1.5">
              <IconCedula className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Identidad Civil y Documentación</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <p className="text-[#627D98] dark:text-[#8EA4BE] font-bold">Nombre Completo</p>
                <p className="font-black text-[#102A43] dark:text-[#F5F7FA] text-sm">
                  {resultado.nombre_completo ||
                    `${resultado.primer_nombre || ''} ${resultado.primer_apellido || ''}`.trim() ||
                    'No especificado'}
                </p>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <p className="text-[#627D98] dark:text-[#8EA4BE] font-bold">RIF Asociado</p>
                <p
                  className={`text-sm ${
                    resultado.rif && resultado.rif.trim() !== ''
                      ? 'font-black text-[#102A43] dark:text-[#F5F7FA] font-mono'
                      : 'text-[#627D98] dark:text-[#8EA4BE] italic'
                  }`}
                >
                  {resultado.rif && resultado.rif.trim() !== ''
                    ? resultado.rif
                    : 'RIF no disponible en esta consulta'}
                </p>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <p className="text-[#627D98] dark:text-[#8EA4BE] font-bold">Fecha de Nacimiento</p>
                <p
                  className={`text-sm ${
                    resultado.fecha_nacimiento && resultado.fecha_nacimiento.trim() !== ''
                      ? 'font-black text-[#102A43] dark:text-[#F5F7FA] font-mono'
                      : 'text-[#627D98] dark:text-[#8EA4BE] italic'
                  }`}
                >
                  {resultado.fecha_nacimiento && resultado.fecha_nacimiento.trim() !== ''
                    ? resultado.fecha_nacimiento
                    : 'No provista por el proveedor oficial'}
                </p>
              </div>
            </div>
          </div>

          {/* Sección 2: Información Territorial y Censo Oficial */}
          {fichaTerritorial && (
            <div className="space-y-5 pt-4 border-t border-[#E2E7EE] dark:border-[#233854]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2E7EE] dark:border-[#233854]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#1456A0]/10 dark:bg-[#63A4FF]/15 text-[#1456A0] dark:text-[#63A4FF]">
                    <IconMapa className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA]">
                      Información Territorial y Censo Oficial
                    </h3>
                    <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                      Correspondencia geográfica verificada con el Explorador Territorial y la base oficial INE Censo 2011.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] self-start sm:self-auto">
                  <span className="text-[#1456A0] dark:text-[#63A4FF]">Censo INE 2011</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#102A43] dark:text-[#CBD5E1]">IGVSB Cartografía</span>
                </div>
              </div>

              {/* 2.1 Localización Territorial Jerárquica */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-xs uppercase tracking-wider text-[#334E68] dark:text-[#CBD5E1] flex items-center gap-1.5">
                    <IconUbicacion className="w-4 h-4 text-[#D7263D] dark:text-[#E34A59]" />
                    <span>Localización Territorial</span>
                  </h4>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                    Jerarquía Político-Territorial Oficial
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1`}>
                    <span className="text-[#627D98] dark:text-[#8EA4BE] text-[10px] font-bold uppercase tracking-wider block">
                      País
                    </span>
                    <span className="font-black text-[#102A43] dark:text-[#F5F7FA] text-sm block">
                      {fichaTerritorial.pais}
                    </span>
                    <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block">
                      Soberanía Integral
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#1456A0]/8 dark:bg-[#1456A0]/25 border border-[#1456A0]/25 dark:border-[#63A4FF]/25 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#1456A0] dark:text-[#63A4FF] text-[10px] font-bold uppercase tracking-wider">
                        Estado / Entidad Federal
                      </span>
                      {fichaTerritorial.estado && (
                        <span className="text-[10px] font-black text-[#1456A0] dark:text-[#63A4FF] font-mono">
                          {fichaTerritorial.estado.codigo}
                        </span>
                      )}
                    </div>
                    <span className="font-black text-[#102A43] dark:text-[#F5F7FA] text-sm block">
                      {fichaTerritorial.nombreEstadoRegistrado}
                    </span>
                    <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block">
                      {fichaTerritorial.estado
                        ? `Capital: ${fichaTerritorial.estado.capital}`
                        : 'Registro Electoral'}
                    </span>
                  </div>

                  <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[#627D98] dark:text-[#8EA4BE] text-[10px] font-bold uppercase tracking-wider">
                        Municipio Autónomo
                      </span>
                      {fichaTerritorial.municipio && (
                        <span className="text-[10px] font-bold text-[#334E68] dark:text-[#CBD5E1] tabular-nums">
                          {fichaTerritorial.municipio.parroquias.length} Pqs.
                        </span>
                      )}
                    </div>
                    <span className="font-black text-[#102A43] dark:text-[#F5F7FA] text-sm block">
                      {fichaTerritorial.nombreMunicipioRegistrado}
                    </span>
                    <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block">
                      {fichaTerritorial.municipio
                        ? `Capital: ${fichaTerritorial.municipio.capital}`
                        : 'Concordancia no unívoca'}
                    </span>
                  </div>

                  <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1`}>
                    <span className="text-[#627D98] dark:text-[#8EA4BE] text-[10px] font-bold uppercase tracking-wider block">
                      Parroquia
                    </span>
                    <span
                      className={`text-sm block ${
                        fichaTerritorial.parroquia
                          ? 'font-black text-[#102A43] dark:text-[#F5F7FA]'
                          : 'italic text-[#627D98] dark:text-[#8EA4BE]'
                      }`}
                    >
                      {fichaTerritorial.nombreParroquiaRegistrado}
                    </span>
                    <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] block">
                      {fichaTerritorial.parroquia
                        ? `Cabecera: ${fichaTerritorial.parroquia.capital || 'Localidad'}`
                        : 'No provista en registro'}
                    </span>
                  </div>
                </div>

                {/* Centro Electoral con advertencia legal */}
                <div className="p-3.5 rounded-xl bg-[#F5C928]/14 dark:bg-[#F5C928]/12 border border-[#F5C928]/45 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#102A43] dark:text-[#F5C928] text-[11px] flex items-center gap-1.5">
                      <IconUbicacion className="w-3.5 h-3.5" />
                      <span>Centro de Votación / Circunscripción Electoral Registrada</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#102A43] dark:text-[#F5C928]">
                      Público Oficial
                    </span>
                  </div>
                  <p className="font-black text-[#102A43] dark:text-[#F5F7FA] text-sm">
                    {fichaTerritorial.centroVotacionOLocalidad}
                  </p>
                  <p className="text-[11px] text-[#334E68] dark:text-[#CBD5E1] leading-relaxed pt-0.5">
                    <strong>Importante:</strong> Esta información corresponde estrictamente al centro electoral asignado y <strong>no constituye ni debe interpretarse como dirección o residencia privada de la persona</strong>.
                  </p>
                </div>
              </div>

              {/* 2.2 Datos del Territorio e Indicadores Censales */}
              {fichaTerritorial.indicadores.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-xs uppercase tracking-wider text-[#334E68] dark:text-[#CBD5E1] flex items-center gap-1.5">
                      <IconGraficos className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                      <span>Datos del Territorio e Indicadores Censales Oficiales</span>
                    </h4>
                    <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                      INE · XIV Censo 2011
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {fichaTerritorial.indicadores.map((ind, idx) => (
                      <div
                        key={idx}
                        className={`${AMANO_CARD_CLASS} p-3 space-y-1 flex flex-col justify-between`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE] truncate">
                            {ind.nombre}
                          </span>
                          <span
                            className={`text-[10px] font-bold shrink-0 ${
                              ind.nivel === 'Parroquial'
                                ? 'text-[#B45309] dark:text-[#F5C928]'
                                : ind.nivel === 'Municipal'
                                ? 'text-[#1456A0] dark:text-[#63A4FF]'
                                : 'text-[#102A43] dark:text-[#CBD5E1]'
                            }`}
                          >
                            {ind.nivel}
                          </span>
                        </div>

                        <div>
                          <div className="text-lg sm:text-xl font-black text-[#102A43] dark:text-[#F5F7FA] tracking-tight leading-snug tabular-nums">
                            {ind.valor}{' '}
                            <span className="text-xs font-normal text-[#627D98] dark:text-[#8EA4BE]">
                              {ind.unidad}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] mt-0.5 truncate">
                            Año {ind.año} · {ind.fuente}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2.3 Mapa Cartográfico */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-xs uppercase tracking-wider text-[#334E68] dark:text-[#CBD5E1] flex items-center gap-1.5">
                      <IconWeb className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                      <span>Mapa Cartográfico del Territorio Vinculado</span>
                    </h4>
                    <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                      Visualización cartográfica en el lienzo oficial. Estado delimitado y punto referencial de la localidad.
                    </p>
                  </div>

                  {fichaTerritorial.coordenadasReferenciales && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1456A0] dark:text-[#63A4FF] self-start sm:self-auto">
                      <IconInfo className="w-3.5 h-3.5" />
                      <span>{fichaTerritorial.coordenadasReferenciales.etiqueta}</span>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl overflow-hidden border border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A]">
                  <VenezuelaMap
                    estadoSeleccionadoId={fichaTerritorial.estado?.id || null}
                    mostrarPuntoInteres={fichaTerritorial.coordenadasReferenciales}
                    alturaCompacta={true}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#627D98] dark:text-[#8EA4BE] px-1">
                  <span>
                    ✓ Coordenadas aproximadas proyectadas sobre cartografía oficial IGVSB y Geoportal Provita.
                  </span>
                  <span>Prohibida la geolocalización invasiva o privada.</span>
                </div>
              </div>
            </div>
          )}

          {/* Descargo contextual obligatorio */}
          <div className={`${AMANO_SUBCARD_CLASS} p-4 text-[11px] text-[#334E68] dark:text-[#CBD5E1] space-y-1.5`}>
            <div className="flex items-center gap-2 font-black text-[#102A43] dark:text-[#F5F7FA]">
              <IconEscudo className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] shrink-0" />
              <span>Aviso de Protección de Datos y Uso Responsable</span>
            </div>
            <p className="leading-relaxed">
              La consulta de datos tiene fines informativos y de orientación; no constituye certificación oficial ni sustituye los documentos emitidos por las autoridades competentes.
            </p>
            <p className="text-[#627D98] dark:text-[#8EA4BE] leading-relaxed">
              Las ubicaciones corresponden a circunscripciones administrativas o electorales y <strong>nunca a una dirección residencial privada</strong>. Queda prohibida la divulgación no autorizada, comercialización o cualquier uso ilícito de datos personales.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
