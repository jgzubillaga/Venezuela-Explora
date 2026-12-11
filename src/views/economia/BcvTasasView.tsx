import React, { useState, useEffect } from 'react';
import { generarPdfReporteBcv, DatosReporteBcvPdf } from '../../services/pdfService';
import { ServicioPreparadoCard } from '../../components/ServicioPreparadoCard';
import { FEATURE_FLAGS } from '../../config/features';
import { mostrarToast } from '../../components/ui/ToastProvider';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  FeedbackNotice,
} from '../../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCalendarioOrg,
  IconCargando,
  IconCheck,
  IconCheckCirculo,
  IconCopiar,
  IconDescargar,
  IconDivisas,
  IconEnlaceExterno,
  IconEscudo,
  IconGraficos,
  IconInfo,
  IconIntercambiar,
  IconReloj,
  IconTasasBcv,
} from '../../components/brand/AManoIcons';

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

  const cargarTasas = async () => {
    setCargando(true);
    setMensajeError(null);
    try {
      const res = await fetch('/api/servicios/bcv');
      if (!res.ok) throw new Error('Respuesta fallida del servicio BCV');
      const data: DatosBcvResponse = await res.json();
      setDatosBcv(data);
    } catch {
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

  const handleConsultarFecha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fechaConsulta) return;

    setConsultandoFecha(true);
    setResultadoFecha(null);
    try {
      const res = await fetch(`/api/servicios/bcv?fecha=${encodeURIComponent(fechaConsulta)}`);
      const data = await res.json();
      setResultadoFecha(data);
    } catch {
      setResultadoFecha({
        encontrada: false,
        mensaje: 'Error de conexión al consultar el histórico de la fecha.',
      });
    } finally {
      setConsultandoFecha(false);
    }
  };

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
      {/* Cabecera */}
      <div className={`${AMANO_CARD_CLASS} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black text-[#1456A0] dark:text-[#63A4FF] uppercase tracking-wider mb-1">
              <IconTasasBcv className="w-4 h-4" />
              <span>Banco Central de Venezuela (BCV)</span>
              <span className="opacity-40">·</span>
              <span className="text-[#627D98] dark:text-[#8EA4BE] font-medium">Mesas de Cambio Oficiales</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Tasas Oficiales y Cotización de Referencia
            </h2>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-1 max-w-2xl">
              Información cambiaria regulada por el Banco Central de Venezuela. Fuente verificable, gratuita y comunitaria basada en la publicación original de las mesas cambiarias.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={cargarTasas}
              disabled={cargando}
              className={AMANO_BTN_SECONDARY}
              title="Refrescar cotización"
            >
              <IconCargando className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              onClick={handleExportarPdf}
              disabled={generandoPdf || !datosBcv}
              className={AMANO_BTN_PRIMARY}
            >
              <IconDescargar className="w-3.5 h-3.5" />
              <span>{generandoPdf ? 'Generando...' : 'Exportar Boletín PDF'}</span>
            </button>
          </div>
        </div>
      </div>

      {mensajeError && <FeedbackNotice tipo="error" texto={mensajeError} />}
      {datosBcv?.aviso_estado && <FeedbackNotice tipo="alerta" texto={datosBcv.aviso_estado} />}

      {/* Tarjetas Principales de Cotización: USD y EUR */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tarjeta Dólar Oficial */}
        <div className={`${AMANO_CARD_CLASS} p-5 relative overflow-hidden`}>
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#1456A0] dark:bg-[#3979C9]" />
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#1456A0]/12 dark:bg-[#3979C9]/22 border border-[#1456A0]/25 flex items-center justify-center font-black text-[#1456A0] dark:text-[#63A4FF] text-base">
                $
              </div>
              <div>
                <h3 className="font-black text-base text-[#102A43] dark:text-[#F5F7FA]">Dólar Oficial (USD)</h3>
                <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Banco Central de Venezuela</p>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-[#1456A0]/12 dark:bg-[#3979C9]/22 text-[#1456A0] dark:text-[#63A4FF]">
              Vigente
            </span>
          </div>

          <div className="py-4">
            <div className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] mb-1">
              Cotización Oficial Ponderada:
            </div>
            {tasaUsd ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-3xl sm:text-4xl font-black text-[#102A43] dark:text-[#F5F7FA] tracking-tight">
                    {tasaUsd.tasa_bs_str}
                  </span>
                  <span className="text-sm font-bold text-[#334E68] dark:text-[#CBD5E1]">Bs. / USD</span>
                </div>
                <button
                  type="button"
                  onClick={() => copiarAlPortapapeles('usd', `${tasaUsd.tasa_bs_str} Bs./USD`)}
                  className="min-h-[38px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-[#1456A0] dark:text-[#63A4FF] text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  {copiadoKey === 'usd' ? <IconCheck className="w-3.5 h-3.5 amano-icon-mono text-[#1456A0] dark:text-[#63A4FF]" /> : <IconCopiar className="w-3.5 h-3.5" />}
                  <span>{copiadoKey === 'usd' ? 'Copiado' : 'Copiar tasa'}</span>
                </button>
              </div>
            ) : (
              <div className="text-lg font-bold text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                {cargando ? 'Cargando cotización...' : 'Cotización no disponible'}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
            <div className="flex items-center gap-1.5">
              <IconCalendarioOrg className="w-3.5 h-3.5" />
              <span>
                Fecha Efectiva: <strong className="text-[#102A43] dark:text-[#F5F7FA]">{datosBcv?.fecha_efectiva || 'Cargando...'}</strong>
              </span>
            </div>
            <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold flex items-center gap-1">
              <IconEscudo className="w-3.5 h-3.5" /> Oficial BCV
            </span>
          </div>
        </div>

        {/* Tarjeta Euro Oficial */}
        <div className={`${AMANO_CARD_CLASS} p-5 relative overflow-hidden`}>
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#F5C928]" />
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#F5C928]/22 dark:bg-[#F5C928]/16 border border-[#F5C928]/50 flex items-center justify-center font-black text-[#102A43] dark:text-[#F5C928] text-base">
                €
              </div>
              <div>
                <h3 className="font-black text-base text-[#102A43] dark:text-[#F5F7FA]">Euro Oficial (EUR)</h3>
                <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Banco Central de Venezuela</p>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-[#1456A0]/12 dark:bg-[#3979C9]/22 text-[#1456A0] dark:text-[#63A4FF]">
              Vigente
            </span>
          </div>

          <div className="py-4">
            <div className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] mb-1">
              Cotización Oficial Ponderada:
            </div>
            {tasaEur ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-3xl sm:text-4xl font-black text-[#1456A0] dark:text-[#63A4FF] tracking-tight">
                    {tasaEur.tasa_bs_str}
                  </span>
                  <span className="text-sm font-bold text-[#334E68] dark:text-[#CBD5E1]">Bs. / EUR</span>
                </div>
                <button
                  type="button"
                  onClick={() => copiarAlPortapapeles('eur', `${tasaEur.tasa_bs_str} Bs./EUR`)}
                  className="min-h-[38px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-[#1456A0] dark:text-[#63A4FF] text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  {copiadoKey === 'eur' ? <IconCheck className="w-3.5 h-3.5 amano-icon-mono text-[#1456A0] dark:text-[#63A4FF]" /> : <IconCopiar className="w-3.5 h-3.5" />}
                  <span>{copiadoKey === 'eur' ? 'Copiado' : 'Copiar tasa'}</span>
                </button>
              </div>
            ) : (
              <div className="text-lg font-bold text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                {cargando ? 'Cargando cotización...' : 'Cotización no disponible'}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
            <div className="flex items-center gap-1.5">
              <IconReloj className="w-3.5 h-3.5" />
              <span>
                Actualización:{' '}
                <strong className="text-[#102A43] dark:text-[#F5F7FA]">
                  {datosBcv ? new Date(datosBcv.fecha_actualizacion_fuente).toLocaleTimeString('es-VE') : '...'}
                </strong>
              </span>
            </div>
            <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold flex items-center gap-1">
              <IconEscudo className="w-3.5 h-3.5" /> Oficial BCV
            </span>
          </div>
        </div>
      </div>

      {/* Otras Divisas Publicadas por el BCV */}
      {datosBcv && (
        <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
          <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] uppercase tracking-wider flex items-center gap-2">
            <IconGraficos className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
            <span>Otras Divisas Publicadas por el Banco Central de Venezuela</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {['CNY', 'TRY', 'RUB'].map((cod) => {
              const moneda = datosBcv.tasas[cod];
              if (!moneda) return null;
              return (
                <div key={cod} className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1`}>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-xs text-[#1456A0] dark:text-[#63A4FF]">{moneda.codigo}</span>
                    <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">{moneda.nombre}</span>
                  </div>
                  <div className="text-lg font-black tabular-nums text-[#102A43] dark:text-[#F5F7FA]">
                    {moneda.tasa_bs_str} <span className="text-xs font-medium text-[#627D98] dark:text-[#8EA4BE]">Bs.</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Conversor de Divisas Oficial */}
      <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
        <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div>
            <h3 className="font-black text-sm text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
              <IconDivisas className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Conversor Oficial de Bolívares y Divisas</span>
            </h3>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
              Cálculo inmediato según la cotización oficial del BCV vigente.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#334E68] dark:text-[#CBD5E1]">
            Aritmética Exacta
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider mb-1">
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
                className={`${AMANO_INPUT_CLASS} font-black tabular-nums pr-24`}
              />
              <div className="absolute right-1 top-1 bottom-1">
                <select
                  value={monedaOrigen}
                  onChange={(e) => setMonedaOrigen(e.target.value)}
                  className="h-full min-h-[36px] px-2 rounded-lg bg-[#F1F3F6] dark:bg-[#1B2F4A] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] border-0 cursor-pointer"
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
              className="min-h-[44px] min-w-[44px] p-2.5 rounded-full border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-[#1456A0] dark:text-[#63A4FF] transition flex items-center justify-center"
              title="Invertir monedas"
              aria-label="Invertir monedas"
            >
              <IconIntercambiar className="w-4 h-4" />
            </button>
          </div>

          <div className="sm:col-span-5">
            <label className="block text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider mb-1">
              Moneda de Destino
            </label>
            <select
              value={monedaDestino}
              onChange={(e) => setMonedaDestino(e.target.value)}
              className={`${AMANO_INPUT_CLASS} font-bold`}
            >
              <option value="VES">Bolívares (VES - Bs.)</option>
              <option value="USD">Dólar Estadounidense (USD - $)</option>
              <option value="EUR">Euro (EUR - €)</option>
              <option value="CNY">Yuan Chino (CNY - ¥)</option>
            </select>
          </div>
        </div>

        {/* Resultado del Conversor */}
        <div className={`${AMANO_SUBCARD_CLASS} p-4`}>
          {resultadoConversion ? (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE]">
                Resultado de Conversión Oficial:
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 tabular-nums">
                <div className="text-2xl sm:text-3xl font-black text-[#1456A0] dark:text-[#63A4FF]">
                  {resultadoConversion.montoDestino.toLocaleString('es-VE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4,
                  })}{' '}
                  <span className="text-sm font-bold text-[#334E68] dark:text-[#CBD5E1]">{monedaDestino}</span>
                </div>
                <div className="text-xs text-[#334E68] dark:text-[#CBD5E1]">
                  Tasa aplicada: <strong>{resultadoConversion.tasaStr} Bs.</strong>
                </div>
              </div>
              <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] pt-2 border-t border-[#E2E7EE] dark:border-[#233854] flex flex-wrap items-center justify-between gap-2">
                <span className="tabular-nums">{resultadoConversion.formula}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copiarAlPortapapeles('conv', resultadoConversion.formula)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#1456A0] dark:bg-[#3979C9] hover:opacity-92 text-white amano-icon-on-accent text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    {copiadoKey === 'conv' ? <IconCheck className="w-3.5 h-3.5" /> : <IconCopiar className="w-3.5 h-3.5" />}
                    <span>{copiadoKey === 'conv' ? 'Copiado' : 'Copiar resultado'}</span>
                  </button>
                  <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold flex items-center gap-1">
                    <IconCheckCirculo className="w-3.5 h-3.5" /> Tasa Oficial BCV
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-2 text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Ingrese un monto válido para calcular la conversión.
            </div>
          )}
        </div>
      </div>

      {/* Consulta de Tasa Histórica por Fecha */}
      <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
        <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div>
            <h3 className="font-black text-sm text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
              <IconCalendarioOrg className="w-4 h-4" />
              <span>Consultar Tasa Oficial para una Fecha Determinada</span>
            </h3>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
              Valida la cotización aplicable a facturas o transacciones conforme al Art. 25 de la Ley del IVA.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#334E68] dark:text-[#CBD5E1]">
            Histórico Verificable
          </span>
        </div>

        <form onSubmit={handleConsultarFecha} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider mb-1">
              Fecha de la Operación
            </label>
            <input
              type="date"
              value={fechaConsulta}
              onChange={(e) => setFechaConsulta(e.target.value)}
              className={`${AMANO_INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="sm:self-end">
            <button
              type="submit"
              disabled={consultandoFecha}
              className={`w-full sm:w-auto ${AMANO_BTN_PRIMARY}`}
            >
              <IconBuscar className="w-3.5 h-3.5" />
              <span>{consultandoFecha ? 'Consultando...' : 'Consultar Fecha'}</span>
            </button>
          </div>
        </form>

        {resultadoFecha && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              resultadoFecha.encontrada
                ? 'bg-[#1456A0]/8 dark:bg-[#3979C9]/18 border-[#1456A0]/25 dark:border-[#3979C9]/40 text-[#102A43] dark:text-[#F5F7FA]'
                : 'bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border-[#F5C928]/55 dark:border-[#F5C928]/40 text-[#102A43] dark:text-[#F5F7FA]'
            }`}
          >
            <div className="font-black flex items-center gap-1.5">
              <IconInfo className="w-4 h-4" />
              <span>Resultado para la fecha: {fechaConsulta}</span>
            </div>
            {resultadoFecha.registro && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 tabular-nums">
                <div className="p-2.5 bg-white dark:bg-[#14243A] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                  <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] font-bold">USD (Dólar)</div>
                  <div className="text-base font-black text-[#1456A0] dark:text-[#63A4FF]">{resultadoFecha.registro.tasas.USD.toFixed(4)} Bs.</div>
                </div>
                <div className="p-2.5 bg-white dark:bg-[#14243A] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                  <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] font-bold">EUR (Euro)</div>
                  <div className="text-base font-black text-[#1456A0] dark:text-[#63A4FF]">{resultadoFecha.registro.tasas.EUR.toFixed(4)} Bs.</div>
                </div>
                <div className="p-2.5 bg-white dark:bg-[#14243A] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                  <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] font-bold">Fecha Efectiva</div>
                  <div className="text-sm font-bold text-[#102A43] dark:text-[#F5F7FA]">{resultadoFecha.registro.fecha_efectiva}</div>
                </div>
                <div className="p-2.5 bg-white dark:bg-[#14243A] rounded-lg border border-[#E2E7EE] dark:border-[#233854]">
                  <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] font-bold">Fecha Calendario</div>
                  <div className="text-sm font-bold text-[#102A43] dark:text-[#F5F7FA]">{resultadoFecha.registro.fecha_calendario}</div>
                </div>
              </div>
            )}
            {resultadoFecha.mensaje && (
              <p className="text-[11px] leading-relaxed pt-1">{resultadoFecha.mensaje}</p>
            )}
          </div>
        )}
      </div>

      {/* Transparencia de Fuentes */}
      <div className={`${AMANO_SUBCARD_CLASS} p-4 text-xs space-y-2`}>
        <div className="font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <IconEscudo className="w-4 h-4" />
            <span>Transparencia de Fuentes y Rigor Metodológico</span>
          </div>
          <a
            href="https://bcv.today"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-[#1456A0] dark:text-[#63A4FF] hover:underline flex items-center gap-1"
          >
            <span>Ver servicio comunitario BCV Today</span>
            <IconEnlaceExterno className="w-3 h-3" />
          </a>
        </div>
        <p className="text-[11px] text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
          A mano obtiene las tasas a través de servicios comunitarios abiertos basados directamente en la publicación oficial del <strong>Banco Central de Venezuela (BCV)</strong>. La <strong>fecha efectiva</strong> representa el momento de exigibilidad legal de la cotización según la normativa bancaria venezolana.
        </p>
      </div>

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

      <div className={`${AMANO_SUBCARD_CLASS} p-4 text-[11px] text-[#334E68] dark:text-[#CBD5E1] space-y-1`}>
        <div className="font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
          <IconEscudo className="w-4 h-4" />
          <span>Aviso Importante y Descargo de Responsabilidad Financiera</span>
        </div>
        <p className="leading-relaxed">
          Las tasas y conversiones mostradas son de carácter referencial e informativo conforme a las publicaciones del Banco Central de Venezuela. No constituyen asesoría cambiaria, jurídica ni bancaria.
        </p>
      </div>
    </div>
  );
};
