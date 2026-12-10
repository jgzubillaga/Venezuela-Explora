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
            <h2 className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Calculadora de Vuelto Mixto y Cobros
            </h2>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
              Combina pagos en bolívares, dólares, euros y USDT, calcula IGTF 3% y reparte el vuelto exacto en efectivo + Pago Móvil.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cargarTasasEnVivo}
              disabled={cargandoTasas}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] text-xs font-bold flex items-center gap-1.5 transition"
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
                  ? 'bg-[#B5821C]/15 border-[#B5821C]/40 text-[#8B600D] dark:text-[#E8C568]'
                  : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653]'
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
                ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent'
                : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653]'
            }`}
          >
            <div className={`text-[11px] font-bold ${modoTasa === 'bcv' ? 'opacity-80' : 'text-[#5C6E5F] dark:text-[#A3B09A]'}`}>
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
                ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent'
                : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653]'
            }`}
          >
            <div className={`text-[11px] font-bold ${modoTasa === 'p2p' ? 'opacity-80' : 'text-[#5C6E5F] dark:text-[#A3B09A]'}`}>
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
                ? 'bg-[#718653]/18 dark:bg-[#718653]/25 border-[#718653] dark:border-[#B7C77A]'
                : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653]'
            }`}
          >
            <label htmlFor="tasa-manual-vuelto" className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A] block">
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
              className="w-full mt-0.5 bg-transparent tabular-nums text-sm sm:text-base font-black text-[#173F46] dark:text-[#B7C77A] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Cuerpo principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className={`lg:col-span-7 ${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-5`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">1. Monto de la compra o factura</h3>
              <button
                type="button"
                onClick={handleLimpiar}
                className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#173F46] dark:hover:text-[#B7C77A] inline-flex items-center gap-1 font-bold"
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
                className={`${AMANO_INPUT_CLASS} flex-1 min-h-[48px] text-lg font-black tabular-nums text-[#173F46] dark:text-[#B7C77A]`}
              />
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F5F1E5] dark:bg-[#213326] rounded-xl shrink-0">
                {(['USD', 'EUR', 'VES'] as MonedaBase[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonedaCuenta(m)}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-black transition ${
                      monedaCuenta === m
                        ? 'bg-white dark:bg-[#1A291E] text-[#173F46] dark:text-[#B7C77A] shadow-2xs'
                        : 'text-[#3E5343] dark:text-[#D7D2C2]'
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
                  className="w-4 h-4 rounded accent-[#173F46] dark:accent-[#B7C77A]"
                />
                <span className="text-[#263B2B] dark:text-[#F5F1E5] font-bold">Sumar IVA (16%)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[38px]">
                <input
                  type="checkbox"
                  checked={aplicarIgtf}
                  onChange={(e) => setAplicarIgtf(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#173F46] dark:accent-[#B7C77A]"
                />
                <span className="text-[#263B2B] dark:text-[#F5F1E5] font-bold">Aplicar IGTF (3% sobre divisas)</span>
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E2DDD0] dark:border-[#2F4736]">
            <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
              2. Cómo paga el cliente (puedes combinar varios)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pago-usd" className="block text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] mb-1">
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
                <label htmlFor="pago-ves" className="block text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] mb-1">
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
                <label htmlFor="pago-eur" className="block text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] mb-1">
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
                <label htmlFor="pago-dig" className="block text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] mb-1">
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
            <div className="space-y-3 pt-4 border-t border-[#E2DDD0] dark:border-[#2F4736]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  3. Repartir vuelto en efectivo USD + Pago Móvil Bs.
                </h3>
                <span className="text-xs font-bold tabular-nums text-[#5C6E5F] dark:text-[#A3B09A]">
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
                        ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent'
                        : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653]'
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
                  className="w-24 min-h-[38px] px-2.5 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] tabular-nums text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5]"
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
                ? 'bg-[#263B2B] dark:bg-[#1A291E] text-[#F5F1E5] border-[#263B2B] dark:border-[#718653]/40'
                : 'bg-[#9E3B33]/12 dark:bg-[#9E3B33]/25 text-[#263B2B] dark:text-[#F5F1E5] border-[#9E3B33]/35'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className={esVuelto ? 'text-[#D7D2C2] font-bold' : 'text-[#8A2F28] dark:text-[#EB8B83] font-black'}>
                {esVuelto
                  ? calculo.vueltoUsdTotal < 0.005
                    ? 'Cuenta cuadrada exacta'
                    : 'Vuelto a entregar al cliente'
                  : 'Saldo faltante por cobrar'}
              </span>
              <span className={`tabular-nums font-bold ${esVuelto ? 'text-[#B7C77A]' : 'text-[#5C6E5F] dark:text-[#A3B09A]'}`}>
                Tasa Bs. {fmt(calculo.tasa)}
              </span>
            </div>

            <div className="space-y-1 tabular-nums">
              <div
                className={`text-3xl font-black tracking-tight ${
                  esVuelto ? 'text-[#B7C77A]' : 'text-[#8A2F28] dark:text-[#EB8B83]'
                }`}
              >
                Bs. {fmt(Math.abs(calculo.diferenciaVes))}
              </div>
              <div
                className={`text-sm font-bold ${
                  esVuelto ? 'text-[#F5F1E5]' : 'text-[#3E5343] dark:text-[#D7D2C2]'
                }`}
              >
                USD {fmt(Math.abs(calculo.diferenciaUsd))} · EUR {fmt(Math.abs(calculo.diferenciaEur))}
              </div>
            </div>

            {esVuelto && calculo.vueltoUsdTotal > 0.005 && (
              <div className="p-3 rounded-xl bg-white/10 text-xs space-y-1">
                <div className="text-[#D7D2C2] font-bold">Entrega mixta sugerida</div>
                <div className="font-black text-[#F5F1E5] tabular-nums">
                  ${fmt(calculo.entregarEfUsd)} efectivo + Bs. {fmt(calculo.vueltoRestanteVes)} Pago Móvil
                </div>
              </div>
            )}

            <div
              className={`pt-3 border-t text-xs space-y-1.5 ${
                esVuelto ? 'border-white/15 text-[#D7D2C2]' : 'border-[#9E3B33]/25 text-[#3E5343] dark:text-[#D7D2C2]'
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
                    ? 'bg-[#B7C77A] text-[#111B14] hover:opacity-92 amano-icon-mono'
                    : 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] hover:opacity-92 amano-icon-on-accent'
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
                    ? 'bg-white/15 text-[#F5F1E5] hover:bg-white/25 amano-icon-on-accent'
                    : 'bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5]'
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
                <h3 className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
                  <IconVuelto className="w-4 h-4" />
                  <span>Cobros recientes guardados ({historial.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    limpiarHistorialVuelto();
                    setHistorial([]);
                  }}
                  className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#9E3B33] dark:hover:text-[#EB8B83] inline-flex items-center gap-1"
                >
                  <IconEliminar className="w-3 h-3" />
                  <span>Borrar</span>
                </button>
              </div>
              <div className="divide-y divide-[#E2DDD0]/60 dark:divide-[#2F4736] max-h-48 overflow-y-auto">
                {historial.map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between text-xs gap-2">
                    <div>
                      <div className="tabular-nums font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                        Total ${fmt(h.totalUsd)} · Tasa {fmt(h.tasaUsada)}
                      </div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                        {h.fecha} · Pagado ${fmt(h.pagadoUsd)}
                      </div>
                    </div>
                    <div className="text-right tabular-nums text-[#173F46] dark:text-[#B7C77A] font-black">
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
