import React, { useState, useMemo } from 'react';
import { ConsultaCedulaResultado, UsuarioActual } from '../types';
import { generarPdfCedula } from '../services/pdfService';
import { compartirContenido } from '../services/shareService';
import { vincularTerritorioCedula } from '../services/territorioMatcher';
import { VenezuelaMap } from '../components/VenezuelaMap';
import {
  IdCard,
  Search,
  MapPin,
  FileDown,
  Share2,
  AlertCircle,
  CheckCircle2,
  Shield,
  Loader2,
  Lock,
  Building2,
  Layers,
  Compass,
  Globe,
  BarChart3,
  Info,
  ArrowRight,
  X,
} from 'lucide-react';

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

  // Sincronizar si se transfiere un resultado desde la portada
  React.useEffect(() => {
    if (resultadoInicial) {
      setResultado(resultadoInicial);
      setNacionalidad(resultadoInicial.nacionalidad === 'E' ? 'E' : 'V');
      setCedulaNumero(resultadoInicial.cedula || '');
      setErrorValidacion(null);
    }
  }, [resultadoInicial]);

  // Vinculación territorial y censal cruzada oficial
  const fichaTerritorial = useMemo(
    () => (resultado ? vincularTerritorioCedula(resultado) : null),
    [resultado]
  );

  // Verificación de permisos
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
      text: `Documento: ${resultado.nacionalidad}-${resultado.cedula}\nTitular: ${resultado.nombre_completo || 'No especificado'}\nEntidad: ${resultado.estado || 'No especificada'}\nMunicipio: ${resultado.municipio || 'No especificado'}\nLocalidad: ${resultado.localidad || 'Referencial'}`,
    });
    if (res.compartido) {
      setCompartidoExito(true);
      setTimeout(() => setCompartidoExito(false), 2500);
    }
  };

  if (!tieneAcceso) {
    if (modo === 'portada') {
      return (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-marmelad text-base font-bold text-[#00277A]">Consultar cédula</h2>
            <p className="text-xs text-slate-600">
              Acceso restringido para el rol <strong>{usuario.rol.replace('_', ' ')}</strong>. Activa los permisos en Mi Cuenta.
            </p>
          </div>
        </section>
      );
    }
    return (
      <div className="max-w-md mx-auto my-12 p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-marmelad text-2xl font-bold text-[#00277A]">Acceso Restringido</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          El módulo de consulta de personas naturales contiene información sujeta a controles de acceso según la política de seguridad nacional.
        </p>
        <p className="text-[11px] text-slate-400">
          Rol actual: <strong>{usuario.rol}</strong>. Puedes activar el modo de pruebas en Configuración para explorar la interfaz.
        </p>
      </div>
    );
  }

  // Modo compacto integrado directamente en la portada principal (reutilizando 100% la lógica y servicio CedulaVE)
  if (modo === 'portada') {
    const nombreTitular =
      resultado?.nombre_completo ||
      `${resultado?.primer_nombre || ''} ${resultado?.primer_apellido || ''}`.trim() ||
      'No especificado';

    return (
      <section
        aria-labelledby="titulo-consultar-cedula"
        className="bg-white rounded-2xl border border-[#00277A]/20 shadow-sm overflow-hidden"
      >
        <div className="h-1 bg-gradient-to-r from-[#00277A] via-[#0050B8] to-[#F8D800]" aria-hidden="true" />
        <div className="p-3.5 sm:p-5 space-y-3">
          {/* Encabezado compacto con prioridad visual */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#00277A] text-[#F8D800] flex items-center justify-center shrink-0">
                <IdCard className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1
                  id="titulo-consultar-cedula"
                  className="font-marmelad text-lg sm:text-xl font-bold text-[#00277A] leading-tight"
                >
                  Consultar cédula
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-500 leading-snug">
                  Selecciona V o E e ingresa solo números (5 a 9 dígitos)
                </p>
              </div>
            </div>
          </div>

          {/* Formulario directo y funcional en 1 bloque compacto */}
          <form onSubmit={handleConsultar} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {/* Selector de nacionalidad (V / E) */}
                <div
                  className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 shrink-0"
                  role="group"
                  aria-label="Nacionalidad"
                >
                  <button
                    type="button"
                    onClick={() => setNacionalidad('V')}
                    aria-pressed={nacionalidad === 'V'}
                    className={`min-h-[44px] min-w-[44px] px-3 text-sm font-bold rounded-lg transition ${
                      nacionalidad === 'V'
                        ? 'bg-[#00277A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    V
                  </button>
                  <button
                    type="button"
                    onClick={() => setNacionalidad('E')}
                    aria-pressed={nacionalidad === 'E'}
                    className={`min-h-[44px] min-w-[44px] px-3 text-sm font-bold rounded-lg transition ${
                      nacionalidad === 'E'
                        ? 'bg-[#00277A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    E
                  </button>
                </div>

                {/* Campo numérico de cédula */}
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
                    className="w-full min-h-[46px] pl-3.5 pr-9 bg-slate-50/70 focus:bg-white rounded-xl border border-slate-300 text-sm sm:text-base font-mono font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#00277A] focus:ring-4 focus:ring-[#00277A]/10 transition"
                  />
                  {cedulaNumero && (
                    <button
                      type="button"
                      onClick={() => {
                        setCedulaNumero('');
                        setErrorValidacion(null);
                        setResultado(null);
                      }}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center"
                      aria-label="Limpiar número de cédula"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Botón principal */}
              <button
                type="submit"
                disabled={cargando}
                className="min-h-[46px] px-6 rounded-xl bg-[#00277A] hover:bg-[#0050B8] active:scale-[0.99] text-white text-sm font-semibold transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-55 shrink-0"
              >
                {cargando ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#F8D800]" />
                    <span>Consultando...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 text-[#F8D800]" />
                    <span>Consultar</span>
                  </>
                )}
              </button>
            </div>

            {errorValidacion && (
              <div
                role="alert"
                className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 px-3 py-2.5 rounded-xl border border-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorValidacion}</span>
              </div>
            )}
          </form>

          {/* Resultado inline tras consultar (nunca se muestran datos antes de la consulta) */}
          {resultado && (
            <div className="pt-3 border-t border-slate-100 space-y-3 vx-view-enter">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Registro identificado · {resultado.fuente}</span>
                  </p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                    {nombreTitular}
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    <strong className="font-mono text-[#00277A]">
                      {resultado.nacionalidad}-{resultado.cedula}
                    </strong>
                    {resultado.rif && resultado.rif.trim() !== '' && (
                      <>
                        <span className="mx-1.5 text-slate-300">·</span>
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
                  className="text-xs text-slate-500 hover:text-slate-800 font-medium px-2 py-1 rounded-lg hover:bg-slate-100 transition"
                >
                  Nueva consulta
                </button>
              </div>

              {fichaTerritorial && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-[#C80010] shrink-0" />
                    <span>
                      {[
                        fichaTerritorial.nombreEstadoRegistrado,
                        fichaTerritorial.nombreMunicipioRegistrado,
                        fichaTerritorial.parroquia ? `Pq. ${fichaTerritorial.nombreParroquiaRegistrado}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Centro electoral: <strong>{fichaTerritorial.centroVotacionOLocalidad}</strong> (no constituye dirección residencial privada).
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {onAbrirFichaCompleta && (
                  <button
                    type="button"
                    onClick={() => onAbrirFichaCompleta(resultado)}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#00277A] hover:bg-[#0050B8] text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
                  >
                    <span>Ver ficha territorial y mapa</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => generarPdfCedula(resultado)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition inline-flex items-center gap-1.5"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#00277A]" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleCompartir}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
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
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Encabezado */}
      <div className="pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#00277A] uppercase tracking-wider mb-1">
          <IdCard className="w-4 h-4 text-[#0050B8]" />
          <span>Servicio Documental · Integración CedulaVE</span>
        </div>
        <h1 className="font-marmelad text-3xl font-bold text-[#00277A]">
          Consulta de Cédulas de Identidad
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Consulta autorizada y segura con validación de datos y ubicación territorial referencial.
        </p>
      </div>

      {/* Formulario de Consulta */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <form onSubmit={handleConsultar} className="space-y-4">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Número de Identificación
          </label>

          <div className="flex flex-col sm:flex-row gap-2">
            {/* Selector de Nacionalidad */}
            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => setNacionalidad('V')}
                className={`min-h-[44px] px-4 py-2 text-xs font-bold rounded-lg transition ${
                  nacionalidad === 'V'
                    ? 'bg-[#00277A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                V (Venezolano)
              </button>
              <button
                type="button"
                onClick={() => setNacionalidad('E')}
                className={`min-h-[44px] px-4 py-2 text-xs font-bold rounded-lg transition ${
                  nacionalidad === 'E'
                    ? 'bg-[#00277A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                E (Extranjero)
              </button>
            </div>

            {/* Input Numérico con teclado táctil optimizado para móviles */}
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
                className="w-full min-h-[44px] px-4 bg-white rounded-xl border border-slate-200 text-sm font-medium focus:border-[#0050B8] focus:ring-1 focus:ring-[#0050B8] transition font-mono"
              />
            </div>

            {/* Botón de Envío con área táctil cómoda */}
            <button
              type="submit"
              disabled={cargando}
              className="min-h-[44px] px-6 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
            >
              {cargando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#F8D800]" />
                  <span>Consultando...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 text-[#F8D800]" />
                  <span>Consultar Cédula</span>
                </>
              )}
            </button>
          </div>

          {errorValidacion && (
            <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-100 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorValidacion}</span>
            </div>
          )}
        </form>
      </div>

      {/* Resultados de la Consulta */}
      {resultado && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-6 animate-in fade-in duration-300">
          {/* Cabecera del Resultado */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#00277A] text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Registro Identificado</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium border border-slate-200">
                  {resultado.fuente}
                </span>
              </div>
              <h2 className="font-marmelad text-2xl font-bold text-[#00277A] mt-1">
                {resultado.nacionalidad}-{resultado.cedula}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => generarPdfCedula(resultado)}
                className="min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition"
              >
                <FileDown className="w-4 h-4 text-[#F8D800]" />
                <span>Descargar PDF</span>
              </button>

              <button
                onClick={handleCompartir}
                className="min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition"
              >
                <Share2 className="w-4 h-4" />
                <span>{compartidoExito ? 'Compartido' : 'Compartir'}</span>
              </button>
            </div>
          </div>

          {/* Sección 1: Datos de Identidad Civil */}
          <div className="space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <IdCard className="w-4 h-4 text-[#00277A]" />
              <span>Identidad Civil y Documentación</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <p className="text-slate-500 font-medium">Nombre Completo</p>
                <p className="font-bold text-slate-900 text-sm">
                  {resultado.nombre_completo || `${resultado.primer_nombre || ''} ${resultado.primer_apellido || ''}`.trim() || 'No especificado'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <p className="text-slate-500 font-medium">RIF Asociado</p>
                <p className={`text-sm ${resultado.rif && resultado.rif.trim() !== '' ? 'font-bold text-slate-900 font-mono' : 'text-slate-500 italic'}`}>
                  {resultado.rif && resultado.rif.trim() !== '' ? resultado.rif : 'RIF no disponible en esta consulta'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <p className="text-slate-500 font-medium">Fecha de Nacimiento</p>
                <p className={`text-sm ${resultado.fecha_nacimiento && resultado.fecha_nacimiento.trim() !== '' ? 'font-bold text-slate-900 font-mono' : 'text-slate-500 italic'}`}>
                  {resultado.fecha_nacimiento && resultado.fecha_nacimiento.trim() !== '' ? resultado.fecha_nacimiento : 'No provista por el proveedor oficial'}
                </p>
              </div>
            </div>
          </div>

          {/* Sección 2: INFORMACIÓN TERRITORIAL Y CENSO OFICIAL */}
          {fichaTerritorial && (
            <div className="space-y-5 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-blue-50 text-[#00277A]">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
                      Información Territorial y Censo Oficial
                    </h3>
                    <p className="text-xs text-slate-500">
                      Correspondencia geográfica verificada con el Explorador Territorial y la base oficial INE Censo 2011.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Censo Oficial INE 2011
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-[#00277A] border border-blue-200">
                    IGVSB Cartografía
                  </span>
                </div>
              </div>

              {/* 2.1 LOCALIZACIÓN TERRITORIAL JERÁRQUICA */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#C80010]" />
                    <span>Localización Territorial</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Jerarquía Político-Territorial Oficial</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  {/* País */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider block">
                      País
                    </span>
                    <span className="font-bold text-slate-900 text-sm block">
                      {fichaTerritorial.pais}
                    </span>
                    <span className="text-[10px] text-slate-400 block">Soberanía Integral</span>
                  </div>

                  {/* Estado */}
                  <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-blue-900 text-[10px] font-semibold uppercase tracking-wider">
                        Estado / Entidad Federal
                      </span>
                      {fichaTerritorial.estado && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-blue-200 text-blue-900">
                          {fichaTerritorial.estado.codigo}
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-[#00277A] text-sm block">
                      {fichaTerritorial.nombreEstadoRegistrado}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {fichaTerritorial.estado ? `Capital: ${fichaTerritorial.estado.capital}` : 'Registro Electoral'}
                    </span>
                  </div>

                  {/* Municipio */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider">
                        Municipio Autónomo
                      </span>
                      {fichaTerritorial.municipio && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700">
                          {fichaTerritorial.municipio.parroquias.length} Pqs.
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-slate-900 text-sm block">
                      {fichaTerritorial.nombreMunicipioRegistrado}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {fichaTerritorial.municipio ? `Capital: ${fichaTerritorial.municipio.capital}` : 'Concordancia no unívoca'}
                    </span>
                  </div>

                  {/* Parroquia */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider block">
                      Parroquia
                    </span>
                    <span className={`text-sm block ${fichaTerritorial.parroquia ? 'font-bold text-slate-900' : 'italic text-slate-500'}`}>
                      {fichaTerritorial.nombreParroquiaRegistrado}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {fichaTerritorial.parroquia ? `Cabecera: ${fichaTerritorial.parroquia.capital || 'Localidad'}` : 'No provista en registro'}
                    </span>
                  </div>
                </div>

                {/* Centro Electoral o Localidad con advertencia legal */}
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 text-[11px] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-700" />
                      <span>Centro de Votación / Circunscripción Electoral Registrada:</span>
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                      Público Oficial
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 text-sm">
                    {fichaTerritorial.centroVotacionOLocalidad}
                  </p>
                  <p className="text-[11px] text-amber-800 leading-relaxed pt-0.5">
                    <strong>Importante:</strong> Esta información corresponde estrictamente al centro electoral asignado y <strong>no constituye ni debe interpretarse como dirección o residencia privada de la persona</strong>.
                  </p>
                </div>
              </div>

              {/* 2.2 DATOS DEL TERRITORIO Y CENSO OFICIAL */}
              {fichaTerritorial.indicadores.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-[#0050B8]" />
                      <span>Datos del Territorio e Indicadores Censales Oficiales</span>
                    </h4>
                    <span className="text-[11px] text-slate-500">INE · XIV Censo 2011</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {fichaTerritorial.indicadores.map((ind, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1 flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                            {ind.nombre}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${
                              ind.nivel === 'Parroquial'
                                ? 'bg-purple-100 text-purple-800'
                                : ind.nivel === 'Municipal'
                                ? 'bg-blue-100 text-[#00277A]'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {ind.nivel}
                          </span>
                        </div>

                        <div>
                          <div className="font-marmelad text-lg sm:text-xl font-bold text-[#00277A] tracking-tight leading-snug">
                            {ind.valor}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              {ind.unidad}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                            Año {ind.año} · {ind.fuente}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2.3 MAPA TERRITORIAL INTERACTIVO ADAPTABLE */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-[#00277A]" />
                      <span>Mapa Cartográfico del Territorio Vinculado</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Visualización cartográfica en el lienzo oficial. Estado delimitado en azul y punto referencial de la localidad.
                    </p>
                  </div>

                  {fichaTerritorial.coordenadasReferenciales && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-medium border border-slate-200 self-start sm:self-auto">
                      <Info className="w-3.5 h-3.5 text-[#0050B8]" />
                      <span>{fichaTerritorial.coordenadasReferenciales.etiqueta}</span>
                    </div>
                  )}
                </div>

                {/* Visor de Mapa Compacto con Controles */}
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                  <VenezuelaMap
                    estadoSeleccionadoId={fichaTerritorial.estado?.id || null}
                    mostrarPuntoInteres={fichaTerritorial.coordenadasReferenciales}
                    alturaCompacta={true}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 px-1">
                  <span>
                    ✓ Coordenadas aproximadas proyectadas sobre cartografía oficial IGVSB y Geoportal Provita.
                  </span>
                  <span>
                    Prohibida la geolocalización invasiva o privada.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Descargo contextual obligatorio sobre uso de datos y responsabilidad */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <Shield className="w-4 h-4 text-[#00277A] shrink-0" />
              <span>Aviso de Protección de Datos y Uso Responsable</span>
            </div>
            <p className="leading-relaxed">
              La consulta de datos tiene fines informativos y de orientación; no constituye certificación oficial ni sustituye los documentos emitidos por las autoridades competentes.
            </p>
            <p className="text-slate-500 leading-relaxed">
              Las ubicaciones corresponden a circunscripciones administrativas o electorales y <strong>nunca a una dirección residencial privada</strong>. Queda prohibida la divulgación no autorizada, comercialización o cualquier uso ilícito de datos personales.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
