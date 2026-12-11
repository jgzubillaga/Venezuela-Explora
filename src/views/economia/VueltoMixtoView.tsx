import React, { useEffect, useMemo, useState } from 'react';
import {
  obtenerTasasOffline,
  guardarTasasOffline,
  obtenerHistorialVuelto,
  agregarHistorialVuelto,
  limpiarHistorialVuelto,
  RegistroVueltoReciente,
} from '../../services/favoritosService';
import { useFavoritos } from '../../hooks/useFavoritos';
import { mostrarToast } from '../../components/ui/ToastProvider';
import {
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  FeedbackNotice,
} from '../../components/ui/DesignSystem';
import {
  IconCargando,
  IconCheck,
  IconCopiar,
  IconDescargar,
  IconEliminar,
  IconFavoritos,
  IconReiniciar,
  IconVuelto,
} from '../../components/brand/AManoIcons';

type MonedaBase = 'USD' | 'EUR' | 'VES';
type ModoTasa = 'bcv' | 'p2p' | 'manual';

function fmt(n: number): string {
  return n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const VueltoMixtoView: React.FC = () => {
  const cachedTasas = useMemo(() => obtenerTasasOffline(), []);

  const [tasaUsdBcv, setTasaUsdBcv] = useState<number>(cachedTasas?.usdBcv || 0);
  const [tasaEurBcv, setTasaEurBcv] = useState<number>(cachedTasas?.eurBcv || 0);
  const [tasaUsdtP2p, setTasaUsdtP2p] = useState<number>(cachedTasas?.usdtP2p || 0);
  const [tasaManual, setTasaManual] = useState<string>(
    cachedTasas?.usdBcv ? String(cachedTasas.usdBcv) : ''
  );
  const [modoTasa, setModoTasa] = useState<ModoTasa>('bcv');
  const [fechaTasa, setFechaTasa] = useState<string>(cachedTasas?.fechaActualizacion || '');
  const [cargandoTasas, setCargandoTasas] = useState(false);
  const [avisoTasa, setAvisoTasa] = useState<string | null>(null);

  const [montoCuenta, setMontoCuenta] = useState<string>('25');
  const [monedaCuenta, setMonedaCuenta] = useState<MonedaBase>('USD');
  const [agregarIva, setAgregarIva] = useState<boolean>(false);
  const [aplicarIgtf, setAplicarIgtf] = useState<boolean>(false);

  const [pagoUsdEfectivo, setPagoUsdEfectivo] = useState<string>('20');
  const [pagoEurEfectivo, setPagoEurEfectivo] = useState<string>('');
  const [pagoVes, setPagoVes] = useState<string>('');
  const [pagoDigitalUsd, setPagoDigitalUsd] = useState<string>('');

  const [vueltoEfectivoUsd, setVueltoEfectivoUsd] = useState<string>('0');

  const [copiado, setCopiado] = useState(false);
  const [historial, setHistorial] = useState<RegistroVueltoReciente[]>(() =>
    obtenerHistorialVuelto()
  );

  const { estaGuardado, toggle } = useFavoritos();
  const favId = 'tool-calc-vuelto';
  const guardado = estaGuardado(favId);

  const cargarTasasEnVivo = async () => {
    setCargandoTasas(true);
    setAvisoTasa(null);
    try {
      const [p2pResp, bcvResp] = await Promise.all([
        fetch('/api/p2p/mercado').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/servicios/bcv').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);

      const usd =
        Number(bcvResp?.tasas?.USD?.tasa_bs ?? bcvResp?.tasas?.USD) ||
        Number(p2pResp?.bcvUsd) ||
        cachedTasas?.usdBcv ||
        0;
      const eur =
        Number(bcvResp?.tasas?.EUR?.tasa_bs ?? bcvResp?.tasas?.EUR) ||
        Number(p2pResp?.bcvEur) ||
        cachedTasas?.eurBcv ||
        0;
      const p2p = Number(p2pResp?.precioMedioP2P) || cachedTasas?.usdtP2p || 0;
      const fecha =
        bcvResp?.fecha_efectiva ||
        p2pResp?.fechaBcv ||
        new Date().toLocaleDateString('es-VE');

      if (usd > 0) {
        setTasaUsdBcv(usd);
        setTasaEurBcv(eur > 0 ? eur : Number((usd * 1.08).toFixed(2)));
        setTasaUsdtP2p(p2p > 0 ? p2p : usd);
        if (!tasaManual) setTasaManual(String(usd));
        setFechaTasa(fecha);
        guardarTasasOffline({
          usdBcv: usd,
          eurBcv: eur > 0 ? eur : Number((usd * 1.08).toFixed(2)),
          usdtP2p: p2p > 0 ? p2p : usd,
          fechaActualizacion: fecha,
          fuenteBcv: bcvResp?.fuente || 'BCV Oficial / Binance P2P',
        });
      } else {
        setAvisoTasa('No se pudieron obtener tasas en vivo. Ingresa una tasa manual para calcular.');
        setModoTasa('manual');
      }
    } catch {
      setAvisoTasa('Sin conexión: usando última tasa guardada o tasa manual.');
    } finally {
      setCargandoTasas(false);
    }
  };

  useEffect(() => {
    cargarTasasEnVivo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tasaActivaUsdVes = useMemo(() => {
    if (modoTasa === 'bcv') return tasaUsdBcv > 0 ? tasaUsdBcv : parseFloat(tasaManual) || 0;
    if (modoTasa === 'p2p') return tasaUsdtP2p > 0 ? tasaUsdtP2p : tasaUsdBcv || 0;
    return parseFloat(tasaManual) || 0;
  }, [modoTasa, tasaUsdBcv, tasaUsdtP2p, tasaManual]);

  const factorEurEnUsd = useMemo(() => {
    if (tasaUsdBcv > 0 && tasaEurBcv > 0) return tasaEurBcv / tasaUsdBcv;
    return 1.08;
  }, [tasaUsdBcv, tasaEurBcv]);

  const brechaPct = useMemo(() => {
    if (tasaUsdBcv > 0 && tasaUsdtP2p > 0) {
      return ((tasaUsdtP2p - tasaUsdBcv) / tasaUsdBcv) * 100;
    }
    return null;
  }, [tasaUsdBcv, tasaUsdtP2p]);

  const calculo = useMemo(() => {
    const base = Math.max(0, parseFloat(montoCuenta) || 0);
    const tasa = tasaActivaUsdVes;

    let subtotalUsd = 0;
    if (monedaCuenta === 'USD') subtotalUsd = base;
    else if (monedaCuenta === 'EUR') subtotalUsd = base * factorEurEnUsd;
    else subtotalUsd = tasa > 0 ? base / tasa : 0;

    const ivaUsd = agregarIva ? subtotalUsd * 0.16 : 0;
    const totalSinIgtfUsd = subtotalUsd + ivaUsd;

    const usdEf = Math.max(0, parseFloat(pagoUsdEfectivo) || 0);
    const eurEf = Math.max(0, parseFloat(pagoEurEfectivo) || 0);
    const vesPagado = Math.max(0, parseFloat(pagoVes) || 0);
    const digUsd = Math.max(0, parseFloat(pagoDigitalUsd) || 0);

    const pagadoDivisaEfectivoUsd = usdEf + eurEf * factorEurEnUsd;
    const baseImponibleIgtfUsd = aplicarIgtf
      ? Math.min(totalSinIgtfUsd, pagadoDivisaEfectivoUsd + digUsd)
      : 0;
    const igtfUsd = baseImponibleIgtfUsd * 0.03;

    const totalFinalUsd = totalSinIgtfUsd + igtfUsd;
    const totalFinalVes = totalFinalUsd * tasa;

    const pagadoVesEnUsd = tasa > 0 ? vesPagado / tasa : 0;
    const totalPagadoUsd = pagadoDivisaEfectivoUsd + digUsd + pagadoVesEnUsd;
    const diferenciaUsd = totalPagadoUsd - totalFinalUsd;
    const diferenciaVes = diferenciaUsd * tasa;
    const diferenciaEur = factorEurEnUsd > 0 ? diferenciaUsd / factorEurEnUsd : 0;

    const vueltoUsdTotal = Math.max(0, diferenciaUsd);
    const entregarEfUsd = Math.min(
      vueltoUsdTotal,
      Math.max(0, parseFloat(vueltoEfectivoUsd) || 0)
    );
    const vueltoRestanteUsd = Math.max(0, vueltoUsdTotal - entregarEfUsd);
    const vueltoRestanteVes = vueltoRestanteUsd * tasa;

    return {
      subtotalUsd,
      ivaUsd,
      igtfUsd,
      totalFinalUsd,
      totalFinalVes,
      totalPagadoUsd,
      vesPagado,
      diferenciaUsd,
      diferenciaVes,
      diferenciaEur,
      vueltoUsdTotal,
      entregarEfUsd,
      vueltoRestanteVes,
      tasa,
    };
  }, [
    montoCuenta,
    monedaCuenta,
    agregarIva,
    aplicarIgtf,
    pagoUsdEfectivo,
    pagoEurEfectivo,
    pagoVes,
    pagoDigitalUsd,
    vueltoEfectivoUsd,
    tasaActivaUsdVes,
    factorEurEnUsd,
  ]);

  const handleLimpiar = () => {
    setMontoCuenta('');
    setPagoUsdEfectivo('');
    setPagoEurEfectivo('');
    setPagoVes('');
    setPagoDigitalUsd('');
    setVueltoEfectivoUsd('0');
  };

  const handleCopiarResumen = async () => {
    const estado =
      calculo.diferenciaUsd >= -0.005
        ? `Vuelto: $${fmt(calculo.vueltoUsdTotal)} (Bs. ${fmt(calculo.vueltoUsdTotal * calculo.tasa)})`
        : `Faltante: $${fmt(Math.abs(calculo.diferenciaUsd))} (Bs. ${fmt(Math.abs(calculo.diferenciaVes))})`;

    const lineaMixto =
      calculo.vueltoUsdTotal > 0 && calculo.entregarEfUsd > 0
        ? `\nVuelto mixto: $${fmt(calculo.entregarEfUsd)} efectivo + Bs. ${fmt(calculo.vueltoRestanteVes)} Pago Móvil`
        : '';

    const texto = `Resumen de Cobro · A mano\nTotal: $${fmt(calculo.totalFinalUsd)} / Bs. ${fmt(calculo.totalFinalVes)} (Tasa: Bs. ${fmt(calculo.tasa)})\nPagado: $${fmt(calculo.totalPagadoUsd)}\n${estado}${lineaMixto}`;

    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
      mostrarToast('Copiado al portapapeles');
    } catch {
      // ignorar
    }
  };

  const handleGuardarEnHistorial = () => {
    if (calculo.totalFinalUsd <= 0 || calculo.tasa <= 0) return;
    const nuevo: RegistroVueltoReciente = {
      id: `vuelto-${Date.now()}`,
      fecha: new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }),
      totalUsd: Number(calculo.totalFinalUsd.toFixed(2)),
      tasaUsada: Number(calculo.tasa.toFixed(2)),
      pagadoUsd: Number(calculo.totalPagadoUsd.toFixed(2)),
      pagadoVes: Number(calculo.vesPagado.toFixed(2)),
      igtfUsd: Number(calculo.igtfUsd.toFixed(2)),
      vueltoUsd: Number(calculo.vueltoUsdTotal.toFixed(2)),
      vueltoVes: Number(calculo.vueltoRestanteVes.toFixed(2)),
    };
    setHistorial(agregarHistorialVuelto(nuevo));
  };

  const esVuelto = calculo.diferenciaUsd >= -0.005;

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Calculadora de Vuelto Mixto y Cobros
            </h2>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
              Combina pagos en bolívares, dólares, euros y USDT, calcula IGTF 3% y reparte el vuelto exacto en efectivo + Pago Móvil.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cargarTasasEnVivo}
              disabled={cargandoTasas}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-xs font-bold flex items-center gap-1.5 transition"
            >
              <IconCargando className={`w-3.5 h-3.5 ${cargandoTasas ? 'animate-spin' : ''}`} />
              <span>Actualizar tasas</span>
            </button>
            <button
              type="button"
              onClick={() =>
                toggle({
                  id: favId,
                  tipo: 'herramienta',
                  titulo: 'Calculadora de Vuelto Mixto',
                  subtitulo: 'Cobros VES/USD/EUR/USDT e IGTF 3%',
                  rutaHash: '#economia?tab=vuelto',
                })
              }
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                guardado
                  ? 'bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border-[#F5C928]/60 dark:border-[#F5C928]/45 text-[#102A43] dark:text-[#F5C928]'
                  : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
              }`}
            >
              <IconFavoritos className="w-3.5 h-3.5" filled={guardado} />
              <span className="hidden sm:inline">{guardado ? 'Guardada' : 'Favorito'}</span>
            </button>
          </div>
        </div>

        {avisoTasa && <FeedbackNotice tipo="alerta" texto={avisoTasa} />}

        {/* Selector de tasa */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setModoTasa('bcv')}
            className={`min-h-[56px] p-3 rounded-xl border text-left transition ${
              modoTasa === 'bcv'
                ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <div className={`text-[11px] font-bold ${modoTasa === 'bcv' ? 'opacity-85' : 'text-[#627D98] dark:text-[#8EA4BE]'}`}>
              Tasa Oficial BCV {fechaTasa ? `· ${fechaTasa}` : ''}
            </div>
            <div className="tabular-nums text-sm sm:text-base font-black mt-0.5">
              {tasaUsdBcv > 0 ? `Bs. ${fmt(tasaUsdBcv)} / USD` : 'Cargando...'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setModoTasa('p2p')}
            className={`min-h-[56px] p-3 rounded-xl border text-left transition ${
              modoTasa === 'p2p'
                ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <div className={`text-[11px] font-bold ${modoTasa === 'p2p' ? 'opacity-85' : 'text-[#627D98] dark:text-[#8EA4BE]'}`}>
              Promedio Binance P2P {brechaPct !== null ? `· Brecha ${brechaPct >= 0 ? '+' : ''}${brechaPct.toFixed(1)}%` : ''}
            </div>
            <div className="tabular-nums text-sm sm:text-base font-black mt-0.5">
              {tasaUsdtP2p > 0 ? `Bs. ${fmt(tasaUsdtP2p)} / USDT` : 'No disponible'}
            </div>
          </button>

          <div
            onClick={() => setModoTasa('manual')}
            className={`min-h-[56px] p-3 rounded-xl border text-left transition cursor-pointer ${
              modoTasa === 'manual'
                ? 'bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border-[#F5C928] dark:border-[#F5C928]/70'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <label htmlFor="tasa-manual-vuelto" className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] block">
              Tasa personalizada (Bs./USD)
            </label>
            <input
              id="tasa-manual-vuelto"
              type="number"
              step="0.01"
              min="0"
              value={tasaManual}
              onFocus={() => setModoTasa('manual')}
              onChange={(e) => {
                setModoTasa('manual');
                setTasaManual(e.target.value);
              }}
              placeholder="Ej. 65.50"
              className="w-full mt-0.5 bg-transparent tabular-nums text-sm sm:text-base font-black text-[#1456A0] dark:text-[#63A4FF] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Cuerpo principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className={`lg:col-span-7 ${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-5`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">1. Monto de la compra o factura</h3>
              <button
                type="button"
                onClick={handleLimpiar}
                className="text-xs text-[#627D98] dark:text-[#8EA4BE] hover:text-[#1456A0] dark:hover:text-[#63A4FF] inline-flex items-center gap-1 font-bold"
              >
                <IconReiniciar className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={montoCuenta}
                onChange={(e) => setMontoCuenta(e.target.value)}
                placeholder="0.00"
                className={`${AMANO_INPUT_CLASS} flex-1 min-h-[48px] text-lg font-black tabular-nums text-[#1456A0] dark:text-[#63A4FF]`}
              />
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1F3F6] dark:bg-[#1B2F4A] rounded-xl shrink-0">
                {(['USD', 'EUR', 'VES'] as MonedaBase[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonedaCuenta(m)}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-black transition ${
                      monedaCuenta === m
                        ? 'bg-white dark:bg-[#14243A] text-[#1456A0] dark:text-[#63A4FF] shadow-2xs'
                        : 'text-[#334E68] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[38px]">
                <input
                  type="checkbox"
                  checked={agregarIva}
                  onChange={(e) => setAgregarIva(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#1456A0] dark:accent-[#3979C9]"
                />
                <span className="text-[#102A43] dark:text-[#F5F7FA] font-bold">Sumar IVA (16%)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[38px]">
                <input
                  type="checkbox"
                  checked={aplicarIgtf}
                  onChange={(e) => setAplicarIgtf(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#1456A0] dark:accent-[#3979C9]"
                />
                <span className="text-[#102A43] dark:text-[#F5F7FA] font-bold">Aplicar IGTF (3% sobre divisas)</span>
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E2E7EE] dark:border-[#233854]">
            <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
              2. Cómo paga el cliente (puedes combinar varios)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pago-usd" className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">
                  Efectivo USD ($)
                </label>
                <input
                  id="pago-usd"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={pagoUsdEfectivo}
                  onChange={(e) => setPagoUsdEfectivo(e.target.value)}
                  placeholder="0.00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </div>

              <div>
                <label htmlFor="pago-ves" className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">
                  Pago Móvil / Punto / Efectivo (Bs.)
                </label>
                <input
                  id="pago-ves"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={pagoVes}
                  onChange={(e) => setPagoVes(e.target.value)}
                  placeholder="0.00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </div>

              <div>
                <label htmlFor="pago-eur" className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">
                  Efectivo Euros (€)
                </label>
                <input
                  id="pago-eur"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={pagoEurEfectivo}
                  onChange={(e) => setPagoEurEfectivo(e.target.value)}
                  placeholder="0.00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </div>

              <div>
                <label htmlFor="pago-dig" className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">
                  Zelle / Binance USDT ($)
                </label>
                <input
                  id="pago-dig"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={pagoDigitalUsd}
                  onChange={(e) => setPagoDigitalUsd(e.target.value)}
                  placeholder="0.00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </div>
            </div>
          </div>

          {esVuelto && calculo.vueltoUsdTotal > 0.005 && (
            <div className="space-y-3 pt-4 border-t border-[#E2E7EE] dark:border-[#233854]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                  3. Repartir vuelto en efectivo USD + Pago Móvil Bs.
                </h3>
                <span className="text-xs font-bold tabular-nums text-[#627D98] dark:text-[#8EA4BE]">
                  Máx. ${fmt(calculo.vueltoUsdTotal)}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[0, 1, 5, 10, 20].map((billete) => (
                  <button
                    key={billete}
                    type="button"
                    disabled={billete > calculo.vueltoUsdTotal + 0.001}
                    onClick={() => setVueltoEfectivoUsd(String(billete))}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs tabular-nums font-bold transition disabled:opacity-35 ${
                      Number(vueltoEfectivoUsd) === billete
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                    }`}
                  >
                    ${billete} ef.
                  </button>
                ))}
                <input
                  type="number"
                  step="1"
                  min="0"
                  max={Math.floor(calculo.vueltoUsdTotal * 100) / 100}
                  value={vueltoEfectivoUsd}
                  onChange={(e) => setVueltoEfectivoUsd(e.target.value)}
                  className="w-24 min-h-[38px] px-2.5 rounded-xl border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] tabular-nums text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]"
                  aria-label="Monto personalizado de vuelto en dólares efectivo"
                />
              </div>
            </div>
          )}
        </section>

        {/* Resultado en vivo */}
        <aside className="lg:col-span-5 space-y-4">
          <div
            className={`rounded-2xl border p-5 space-y-4 shadow-xs ${
              esVuelto
                ? 'bg-[#102A43] dark:bg-[#14243A] text-white border-[#102A43] dark:border-[#3979C9]/45'
                : 'bg-[#D7263D]/10 dark:bg-[#E34A59]/20 text-[#102A43] dark:text-[#F5F7FA] border-[#D7263D]/35 dark:border-[#E34A59]/45'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className={esVuelto ? 'text-[#CBD5E1] font-bold' : 'text-[#B91C2E] dark:text-[#E34A59] font-black'}>
                {esVuelto
                  ? calculo.vueltoUsdTotal < 0.005
                    ? 'Cuenta cuadrada exacta'
                    : 'Vuelto a entregar al cliente'
                  : 'Saldo faltante por cobrar'}
              </span>
              <span className={`tabular-nums font-bold ${esVuelto ? 'text-[#F5C928]' : 'text-[#627D98] dark:text-[#8EA4BE]'}`}>
                Tasa Bs. {fmt(calculo.tasa)}
              </span>
            </div>

            <div className="space-y-1 tabular-nums">
              <div
                className={`text-3xl font-black tracking-tight ${
                  esVuelto ? 'text-[#F5C928]' : 'text-[#D7263D] dark:text-[#E34A59]'
                }`}
              >
                Bs. {fmt(Math.abs(calculo.diferenciaVes))}
              </div>
              <div
                className={`text-sm font-bold ${
                  esVuelto ? 'text-white' : 'text-[#334E68] dark:text-[#CBD5E1]'
                }`}
              >
                USD {fmt(Math.abs(calculo.diferenciaUsd))} · EUR {fmt(Math.abs(calculo.diferenciaEur))}
              </div>
            </div>

            {esVuelto && calculo.vueltoUsdTotal > 0.005 && (
              <div className="p-3 rounded-xl bg-white/10 text-xs space-y-1">
                <div className="text-[#CBD5E1] font-bold">Entrega mixta sugerida</div>
                <div className="font-black text-white tabular-nums">
                  ${fmt(calculo.entregarEfUsd)} efectivo + Bs. {fmt(calculo.vueltoRestanteVes)} Pago Móvil
                </div>
              </div>
            )}

            <div
              className={`pt-3 border-t text-xs space-y-1.5 ${
                esVuelto ? 'border-white/15 text-[#CBD5E1]' : 'border-[#D7263D]/25 text-[#334E68] dark:text-[#CBD5E1]'
              }`}
            >
              <div className="flex justify-between">
                <span>Total factura {agregarIva ? '(con IVA 16%)' : ''}</span>
                <span className="tabular-nums font-bold">
                  ${fmt(calculo.subtotalUsd + calculo.ivaUsd)}
                </span>
              </div>
              {calculo.igtfUsd > 0 && (
                <div className="flex justify-between">
                  <span>IGTF (3% divisas)</span>
                  <span className="tabular-nums font-bold">+${fmt(calculo.igtfUsd)}</span>
                </div>
              )}
              <div className="flex justify-between font-black">
                <span>Total a pagar</span>
                <span className="tabular-nums">
                  ${fmt(calculo.totalFinalUsd)} · Bs. {fmt(calculo.totalFinalVes)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total recibido</span>
                <span className="tabular-nums font-bold">${fmt(calculo.totalPagadoUsd)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopiarResumen}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                  esVuelto
                    ? 'bg-[#F5C928] text-[#102A43] hover:opacity-92 amano-icon-mono'
                    : 'bg-[#1456A0] dark:bg-[#3979C9] text-white hover:opacity-92 amano-icon-on-accent'
                }`}
              >
                {copiado ? <IconCheck className="w-3.5 h-3.5" /> : <IconCopiar className="w-3.5 h-3.5" />}
                <span>{copiado ? 'Copiado' : 'Copiar resultado'}</span>
              </button>
              <button
                type="button"
                onClick={handleGuardarEnHistorial}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  esVuelto
                    ? 'bg-white/15 text-white hover:bg-white/25 amano-icon-on-accent'
                    : 'bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA]'
                }`}
              >
                <IconDescargar className="w-3.5 h-3.5" />
                <span>Guardar cobro</span>
              </button>
            </div>
          </div>

          {historial.length > 0 && (
            <div className={`${AMANO_CARD_CLASS} p-4 space-y-2.5`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
                  <IconVuelto className="w-4 h-4" />
                  <span>Cobros recientes guardados ({historial.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    limpiarHistorialVuelto();
                    setHistorial([]);
                  }}
                  className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] inline-flex items-center gap-1"
                >
                  <IconEliminar className="w-3 h-3" />
                  <span>Borrar</span>
                </button>
              </div>
              <div className="divide-y divide-[#E2E7EE]/60 dark:divide-[#233854] max-h-48 overflow-y-auto">
                {historial.map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between text-xs gap-2">
                    <div>
                      <div className="tabular-nums font-bold text-[#102A43] dark:text-[#F5F7FA]">
                        Total ${fmt(h.totalUsd)} · Tasa {fmt(h.tasaUsada)}
                      </div>
                      <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                        {h.fecha} · Pagado ${fmt(h.pagadoUsd)}
                      </div>
                    </div>
                    <div className="text-right tabular-nums text-[#1456A0] dark:text-[#63A4FF] font-black">
                      Vuelto ${fmt(h.vueltoUsd)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
