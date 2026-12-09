import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Calendar,
  ArrowRightLeft,
  Download,
  AlertCircle,
  Clock,
  ShieldCheck,
  Search,
  ExternalLink,
  Info,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  Copy,
  Check,
} from 'lucide-react';
import { generarPdfReporteBcv, DatosReporteBcvPdf } from '../../services/pdfService';
import { ServicioPreparadoCard } from '../../components/ServicioPreparadoCard';
import { FEATURE_FLAGS } from '../../config/features';
import { mostrarToast } from '../../components/ui/ToastProvider';

interface TasaMoneda {
  codigo: 'USD' | 'EUR' | 'CNY' | 'TRY' | 'RUB';
  nombre: string;
  simbolo: string;
  tasa_bs: number;
  tasa_bs_str: string;
}

interface DatosBcvResponse {
  fuente: string;
  fuente_tipo: string;
  fuente_url: string;
  estado_proveedor: 'en_linea' | 'en_cache' | 'ultimo_conocido_degradado' | 'error_conexion';
  aviso_estado?: string;
  fecha_efectiva: string;
  fecha_actualizacion_fuente: string;
  fecha_consulta_servidor: string;
  moneda_base: string;
  tasas: Record<string, TasaMoneda>;
  monedas_disponibles: string[];
}

interface RegistroHistorico {
  fecha_efectiva: string;
  fecha_calendario: string;
  actualizado_el: string;
  tasas: {
    USD: number;
    EUR: number;
    CNY?: number;
    TRY?: number;
    RUB?: number;
  };
}

export const BcvTasasView: React.FC = () => {
  const [cargando, setCargando] = useState<boolean>(true);
  const [datosBcv, setDatosBcv] = useState<DatosBcvResponse | null>(null);
  const [fechaConsulta, setFechaConsulta] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [resultadoFecha, setResultadoFecha] = useState<{
    encontrada: boolean;
    registro?: RegistroHistorico;
    mensaje?: string;
  } | null>(null);
  const [consultandoFecha, setConsultandoFecha] = useState<boolean>(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  // Conversor Monetario
  const [montoConversor, setMontoConversor] = useState<string>('100');
  const [monedaOrigen, setMonedaOrigen] = useState<string>('USD');
  const [monedaDestino, setMonedaDestino] = useState<string>('VES');
  const [resultadoConversion, setResultadoConversion] = useState<{
    montoOrigen: number;
    montoDestino: number;
    tasaAplicada: number;
    tasaStr: string;
    formula: string;
  } | null>(null);

  const [generandoPdf, setGenerandoPdf] = useState<boolean>(false);
  const [estadoCotizave, setEstadoCotizave] = useState<any>(null);
  const [copiadoKey, setCopiadoKey] = useState<string | null>(null);

  const copiarAlPortapapeles = async (clave: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoKey(clave);
      window.setTimeout(() => setCopiadoKey((prev) => (prev === clave ? null : prev)), 1800);
      mostrarToast('Copiado al portapapeles');
    } catch {
      mostrarToast({ mensaje: 'No se pudo copiar automáticamente', tipo: 'alerta' });
    }
  };

  // Cargar tasas oficiales vigentes
  const cargarTasas = async () => {
    setCargando(true);
    setMensajeError(null);
    try {
      const res = await fetch('/api/servicios/bcv');
      if (!res.ok) throw new Error('Respuesta fallida del servicio BCV');
      const data: DatosBcvResponse = await res.json();
      setDatosBcv(data);
    } catch (err: any) {
      setMensajeError('No fue posible conectar con el servicio de tasas del BCV en este momento.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarTasas();
    fetch('/api/servicios/cotizave/estado')
      .then((r) => r.json())
      .then((data) => setEstadoCotizave(data))
      .catch(() => {});
  }, []);

  // Lógica del Conversor en tiempo real
  useEffect(() => {
    if (!datosBcv || !datosBcv.tasas) return;
    const monto = parseFloat(montoConversor.replace(/,/g, '.'));
    if (isNaN(monto) || monto <= 0) {
      setResultadoConversion(null);
      return;
    }

    const tasas = datosBcv.tasas;

    if (monedaOrigen === monedaDestino) {
      setResultadoConversion({
        montoOrigen: monto,
        montoDestino: monto,
        tasaAplicada: 1,
        tasaStr: '1.0000',
        formula: `${monto} ${monedaOrigen} = ${monto} ${monedaDestino}`,
      });
      return;
    }

    if (monedaDestino === 'VES' && tasas[monedaOrigen]) {
      const tasa = tasas[monedaOrigen].tasa_bs;
      const destino = monto * tasa;
      setResultadoConversion({
        montoOrigen: monto,
        montoDestino: destino,
        tasaAplicada: tasa,
        tasaStr: tasas[monedaOrigen].tasa_bs_str,
        formula: `${monto} ${monedaOrigen} × ${tasas[monedaOrigen].tasa_bs_str} Bs. = ${destino.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs.`,
      });
      return;
    }

    if (monedaOrigen === 'VES' && tasas[monedaDestino]) {
      const tasa = tasas[monedaDestino].tasa_bs;
      const destino = monto / tasa;
      setResultadoConversion({
        montoOrigen: monto,
        montoDestino: destino,
        tasaAplicada: tasa,
        tasaStr: tasas[monedaDestino].tasa_bs_str,
        formula: `${monto} Bs. ÷ ${tasas[monedaDestino].tasa_bs_str} Bs. = ${destino.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${monedaDestino}`,
      });
      return;
    }

    // Cruzada Divisa -> Divisa
    if (tasas[monedaOrigen] && tasas[monedaDestino]) {
      const tasaDe = tasas[monedaOrigen].tasa_bs;
      const tasaA = tasas[monedaDestino].tasa_bs;
      const destino = (monto * tasaDe) / tasaA;
      const tasaCruzada = tasaDe / tasaA;
      setResultadoConversion({
        montoOrigen: monto,
        montoDestino: destino,
        tasaAplicada: tasaCruzada,
        tasaStr: tasaCruzada.toFixed(4),
        formula: `${monto} ${monedaOrigen} = ${destino.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${monedaDestino}`,
      });
    }
  }, [montoConversor, monedaOrigen, monedaDestino, datosBcv]);

  const handleInvertirMonedas = () => {
    const temp = monedaOrigen;
    setMonedaOrigen(monedaDestino);
    setMonedaDestino(temp);
  };

  // Consulta por fecha histórica
  const handleConsultarFecha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fechaConsulta) return;

    setConsultandoFecha(true);
    setResultadoFecha(null);
    try {
      const res = await fetch(`/api/servicios/bcv?fecha=${encodeURIComponent(fechaConsulta)}`);
      const data = await res.json();
      setResultadoFecha(data);
    } catch (err: any) {
      setResultadoFecha({
        encontrada: false,
        mensaje: 'Error de conexión al consultar el histórico de la fecha.',
      });
    } finally {
      setConsultandoFecha(false);
    }
  };

  // Exportar Boletín Oficial PDF
  const handleExportarPdf = () => {
    if (!datosBcv) return;
    setGenerandoPdf(true);
    try {
      const listaTasas = Object.values(datosBcv.tasas).map((t) => ({
        codigo: t.codigo,
        nombre: t.nombre,
        tasa_bs: t.tasa_bs_str,
      }));

      const datosPdf: DatosReporteBcvPdf = {
        fecha_consultada: new Date().toLocaleDateString('es-VE'),
        fecha_valor: datosBcv.fecha_efectiva,
        tasas: listaTasas,
        fuente_oficial: `${datosBcv.fuente} (${datosBcv.fuente_url})`,
        estado_servicio: datosBcv.estado_proveedor,
      };

      generarPdfReporteBcv(datosPdf);
    } catch (err) {
      console.error('Error al generar PDF de tasas BCV:', err);
    } finally {
      setTimeout(() => setGenerandoPdf(false), 600);
    }
  };

  const tasaUsd = datosBcv?.tasas?.USD;
  const tasaEur = datosBcv?.tasas?.EUR;

  return (
    <div className="space-y-6">
      {/* Cabecera del Módulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#00277A] uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-[#F8D800]"></span>
              <span>Banco Central de Venezuela (BCV)</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500 font-medium">Mesas de Cambio Oficiales</span>
            </div>
            <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A]">
              Tasas Oficiales y Cotización de Referencia
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Información cambiaria regulada por el Banco Central de Venezuela. Fuente verificable,
              gratuita y comunitaria basada en la publicación original de las mesas cambiarias.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={cargarTasas}
              disabled={cargando}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition disabled:opacity-50"
              title="Refrescar cotización"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>

            <button
              onClick={handleExportarPdf}
              disabled={generandoPdf || !datosBcv}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#00277A] text-white hover:bg-[#001D5C] transition shadow-xs disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#F8D800]" />
              <span>{generandoPdf ? 'Generando...' : 'Exportar Boletín PDF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Aviso de degradación si la fuente principal no respondió */}
      {datosBcv?.aviso_estado && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Aviso de Actualización Cambiaria</div>
            <p>{datosBcv.aviso_estado}</p>
          </div>
        </div>
      )}

      {/* Tarjetas Principales de Cotización: USD y EUR */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tarjeta Dólar Oficial */}
        <div className="bg-white rounded-2xl border-2 border-[#00277A]/15 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#F8D800]"></div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center font-bold text-amber-800 text-base font-mono">
                $
              </div>
              <div>
                <h3 className="font-bold text-base text-[#00277A]">Dólar Oficial (USD)</h3>
                <p className="text-[11px] text-slate-500">Banco Central de Venezuela</p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              Vigente
            </span>
          </div>

          <div className="py-4">
            <div className="text-[11px] font-medium text-slate-500 mb-1">
              Cotización Oficial Ponderada:
            </div>
            {tasaUsd ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#00277A] font-mono tracking-tight">
                    {tasaUsd.tasa_bs_str}
                  </span>
                  <span className="text-sm font-bold text-slate-600">Bs. / USD</span>
                </div>
                <button
                  type="button"
                  onClick={() => copiarAlPortapapeles('usd', `${tasaUsd.tasa_bs_str} Bs./USD`)}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#00277A] text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-[0.98]"
                >
                  {copiadoKey === 'usd' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiadoKey === 'usd' ? 'Copiado' : 'Copiar tasa'}</span>
                </button>
              </div>
            ) : (
              <div className="text-lg font-bold text-slate-400 font-mono">
                {cargando ? 'Cargando cotización...' : 'Cotización no disponible'}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Fecha Efectiva: <strong className="text-slate-800">{datosBcv?.fecha_efectiva || 'Cargando...'}</strong>
              </span>
            </div>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Oficial BCV
            </span>
          </div>
        </div>

        {/* Tarjeta Euro Oficial */}
        <div className="bg-white rounded-2xl border-2 border-[#00277A]/15 p-5 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#00277A]"></div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-blue-800 text-base font-mono">
                €
              </div>
              <div>
                <h3 className="font-bold text-base text-[#00277A]">Euro Oficial (EUR)</h3>
                <p className="text-[11px] text-slate-500">Banco Central de Venezuela</p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              Vigente
            </span>
          </div>

          <div className="py-4">
            <div className="text-[11px] font-medium text-slate-500 mb-1">
              Cotización Oficial Ponderada:
            </div>
            {tasaEur ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#00277A] font-mono tracking-tight">
                    {tasaEur.tasa_bs_str}
                  </span>
                  <span className="text-sm font-bold text-slate-600">Bs. / EUR</span>
                </div>
                <button
                  type="button"
                  onClick={() => copiarAlPortapapeles('eur', `${tasaEur.tasa_bs_str} Bs./EUR`)}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#00277A] text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-[0.98]"
                >
                  {copiadoKey === 'eur' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiadoKey === 'eur' ? 'Copiado' : 'Copiar tasa'}</span>
                </button>
              </div>
            ) : (
              <div className="text-lg font-bold text-slate-400 font-mono">
                {cargando ? 'Cargando cotización...' : 'Cotización no disponible'}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Actualización: <strong className="text-slate-800">{datosBcv ? new Date(datosBcv.fecha_actualizacion_fuente).toLocaleTimeString('es-VE') : '...'}</strong>
              </span>
            </div>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Oficial BCV
            </span>
          </div>
        </div>
      </div>

      {/* Otras Divisas Publicadas por el BCV */}
      {datosBcv && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#0050B8]" />
            <span>Otras Divisas Publicadas por el Banco Central de Venezuela</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {['CNY', 'TRY', 'RUB'].map((cod) => {
              const moneda = datosBcv.tasas[cod];
              if (!moneda) return null;
              return (
                <div key={cod} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#00277A]">{moneda.codigo}</span>
                    <span className="text-[10px] text-slate-500">{moneda.nombre}</span>
                  </div>
                  <div className="text-lg font-bold font-mono text-slate-900">
                    {moneda.tasa_bs_str} <span className="text-xs font-normal text-slate-500">Bs.</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Conversor de Divisas Oficial */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-[#00277A] flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-[#F8D800]" />
              <span>Conversor Oficial de Bolívares y Divisas</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cálculo inmediato según la cotización oficial del BCV vigente.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            Aritmética Exacta
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Monto a Convertir
            </label>
            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={montoConversor}
                onChange={(e) => setMontoConversor(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-[#00277A] bg-white pr-24"
              />
              <div className="absolute right-1 top-1 bottom-1">
                <select
                  value={monedaOrigen}
                  onChange={(e) => setMonedaOrigen(e.target.value)}
                  className="h-full min-h-[38px] px-2 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 border-0 cursor-pointer"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="CNY">CNY (¥)</option>
                  <option value="VES">VES (Bs.)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 flex justify-center pt-2 sm:pt-4">
            <button
              type="button"
              onClick={handleInvertirMonedas}
              className="min-h-[44px] min-w-[44px] p-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#00277A] transition flex items-center justify-center"
              title="Invertir monedas"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="sm:col-span-5">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Moneda de Destino
            </label>
            <div className="relative">
              <select
                value={monedaDestino}
                onChange={(e) => setMonedaDestino(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-[#00277A] bg-white"
              >
                <option value="VES">Bolívares (VES - Bs.)</option>
                <option value="USD">Dólar Estadounidense (USD - $)</option>
                <option value="EUR">Euro (EUR - €)</option>
                <option value="CNY">Yuan Chino (CNY - ¥)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Resultado del Conversor */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          {resultadoConversion ? (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Resultado de Conversión Oficial:
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#00277A] font-mono">
                  {resultadoConversion.montoDestino.toLocaleString('es-VE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4,
                  })}{' '}
                  <span className="text-sm font-bold text-slate-600">{monedaDestino}</span>
                </div>
                <div className="text-xs font-mono text-slate-600">
                  Tasa aplicada: <strong>{resultadoConversion.tasaStr} Bs.</strong>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                <span>{resultadoConversion.formula}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copiarAlPortapapeles('conv', resultadoConversion.formula)}
                    className="min-h-[34px] px-3 rounded-lg bg-[#00277A] hover:bg-[#001D5C] text-white text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-[0.98]"
                  >
                    {copiadoKey === 'conv' ? <Check className="w-3.5 h-3.5 text-[#F8D800]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiadoKey === 'conv' ? 'Copiado' : 'Copiar resultado'}</span>
                  </button>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Tasa Oficial BCV
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-2 text-xs text-slate-500">
              Ingrese un monto válido para calcular la conversión.
            </div>
          )}
        </div>
      </div>

      {/* Consulta de Tasa Histórica por Fecha */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-[#00277A] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0050B8]" />
              <span>Consultar Tasa Oficial para una Fecha Determinada</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Valida la cotización aplicable a facturas o transacciones conforme al Art. 25 de la Ley del IVA.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            Histórico Verificable
          </span>
        </div>

        <form onSubmit={handleConsultarFecha} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Fecha de la Operación
            </label>
            <input
              type="date"
              value={fechaConsulta}
              onChange={(e) => setFechaConsulta(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-[#00277A] bg-white"
            />
          </div>

          <div className="sm:self-end">
            <button
              type="submit"
              disabled={consultandoFecha}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#001D5C] transition flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
            >
              <Search className="w-3.5 h-3.5 text-[#F8D800]" />
              <span>{consultandoFecha ? 'Consultando...' : 'Consultar Fecha'}</span>
            </button>
          </div>
        </form>

        {resultadoFecha && (
          <div className={`p-4 rounded-xl border text-xs space-y-2 ${resultadoFecha.encontrada ? 'bg-blue-50 border-blue-200 text-blue-950' : 'bg-amber-50 border-amber-200 text-amber-950'}`}>
            <div className="font-bold flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#0050B8]" />
              <span>Resultado para la fecha: {fechaConsulta}</span>
            </div>
            {resultadoFecha.registro && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-2 bg-white rounded-lg border border-blue-200">
                  <div className="text-[10px] text-slate-500 font-bold">USD (Dólar)</div>
                  <div className="text-base font-extrabold font-mono text-[#00277A]">{resultadoFecha.registro.tasas.USD.toFixed(4)} Bs.</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-blue-200">
                  <div className="text-[10px] text-slate-500 font-bold">EUR (Euro)</div>
                  <div className="text-base font-extrabold font-mono text-[#00277A]">{resultadoFecha.registro.tasas.EUR.toFixed(4)} Bs.</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-blue-200">
                  <div className="text-[10px] text-slate-500 font-bold">Fecha Efectiva</div>
                  <div className="text-sm font-bold font-mono text-slate-800">{resultadoFecha.registro.fecha_efectiva}</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-blue-200">
                  <div className="text-[10px] text-slate-500 font-bold">Fecha Calendario</div>
                  <div className="text-sm font-bold font-mono text-slate-800">{resultadoFecha.registro.fecha_calendario}</div>
                </div>
              </div>
            )}
            {resultadoFecha.mensaje && (
              <p className="text-[11px] leading-relaxed pt-1 text-slate-700">{resultadoFecha.mensaje}</p>
            )}
          </div>
        )}
      </div>

      {/* Especificaciones de Fuentes y Rigor Metodológico */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2">
        <div className="font-bold text-[#00277A] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Transparencia de Fuentes y Rigor Metodológico</span>
          </div>
          <a
            href="https://bcv.today"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-[#0050B8] hover:underline flex items-center gap-1"
          >
            <span>Ver servicio comunitario BCV Today</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed">
          A mano obtiene las tasas a través de servicios comunitarios abiertos basados directamente en la publicación oficial del <strong>Banco Central de Venezuela (BCV)</strong>.
          La <strong>fecha efectiva</strong> representa el momento de exigibilidad legal de la cotización según la normativa bancaria venezolana. En caso de fallas temporales de conexión, la plataforma conserva y exhibe con total transparencia la última tasa verificada para garantizar continuidad operativa sin distorsiones.
        </p>
      </div>

      {/* Proveedor Cambiario Complementario: CotizaVE v2 (Oculto mientras se mantenga deshabilitado por directriz) */}
      {FEATURE_FLAGS.COTIZAVE && (
        <ServicioPreparadoCard
          nombreServicio="CotizaVE (Cotizaciones de Divisas y Criptoactivos v2)"
          descripcion="Servicio complementario opcional para la consulta de tasas y cotizaciones de divisas (USD, EUR) y criptomonedas en Venezuela. Cuenta con una cuota mensual gratuita de 1.500 consultas vía API REST y caché integrada de 1 hora en A mano."
          proveedorOficial="CotizaVE API v2 (api.cotizave.com)"
          variableRequerida="COTIZAVE_API_KEY"
          estado={estadoCotizave?.estado || 'CREDENCIAL PENDIENTE'}
          planesYPrecios={estadoCotizave?.planesYPrecios || 'Plan Gratuito: 1.500 peticiones / mes sin costo. Planes comerciales para mayor volumen.'}
          enlaceOficial="https://cotizave.com/"
          enlaceRegistro="https://cotizave.com/#precios"
          mensajeDetallado={estadoCotizave?.mensaje}
          especificaciones={[
            { etiqueta: 'URL Base Oficial', valor: 'https://api.cotizave.com/v2' },
            { etiqueta: 'Autenticación', valor: 'Header X-API-Key: {token}' },
            { etiqueta: 'Endpoint de tasas', valor: 'GET /v2/fx/VE/rates' },
            { etiqueta: 'Cuota gratuita', valor: '1.500 consultas / mes' },
            { etiqueta: 'Caché de servidor', valor: 'TTL: 1 hora en A mano' },
          ]}
        />
      )}

      {/* Descargo de Responsabilidad Contextual Obligatorio */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
        <div className="font-bold text-slate-800 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#00277A]" />
          <span>Aviso Importante y Descargo de Responsabilidad Financiera</span>
        </div>
        <p className="leading-relaxed">
          Las tasas y conversiones mostradas son de carácter referencial e informativo conforme a las publicaciones del Banco Central de Venezuela. No constituyen asesoría cambiaria, jurídica ni bancaria. Antes de realizar transacciones, balances contables o pagos oficiales, verifique las cotizaciones directamente en los boletines oficiales del BCV.
        </p>
      </div>
    </div>
  );
};
