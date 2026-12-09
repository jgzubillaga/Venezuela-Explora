import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Star,
  AlertCircle,
} from 'lucide-react';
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

  // Inputs de la cuenta
  const [montoCuenta, setMontoCuenta] = useState<string>('25');
  const [monedaCuenta, setMonedaCuenta] = useState<MonedaBase>('USD');
  const [agregarIva, setAgregarIva] = useState<boolean>(false);
  const [aplicarIgtf, setAplicarIgtf] = useState<boolean>(false);

  // Pagos combinados recibidos del cliente
  const [pagoUsdEfectivo, setPagoUsdEfectivo] = useState<string>('20');
  const [pagoEurEfectivo, setPagoEurEfectivo] = useState<string>('');
  const [pagoVes, setPagoVes] = useState<string>('');
  const [pagoDigitalUsd, setPagoDigitalUsd] = useState<string>('');

  // Cuánto del vuelto se entrega en efectivo USD (el resto sale exacto por Pago Móvil en Bs.)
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

  // Tasa USD/VES activa según el modo elegido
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

  // Cálculos principales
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
    // IGTF 3% recae sobre la porción efectivamente pagada en divisas (hasta el total de la factura)
    const baseImponibleIgtfUsd = aplicarIgtf
      ? Math.min(totalSinIgtfUsd, pagadoDivisaEfectivoUsd + digUsd)
      : 0;
    const igtfUsd = baseImponibleIgtfUsd * 0.03;

    const totalFinalUsd = totalSinIgtfUsd + igtfUsd;
    const totalFinalVes = totalFinalUsd * tasa;

    const pagadoVesEnUsd = tasa > 0 ? vesPagado / tasa : 0;
    const totalPagadoUsd = pagadoDivisaEfectivoUsd + digUsd + pagadoVesEnUsd;
    const diferenciaUsd = totalPagadoUsd - totalFinalUsd; // >0 = vuelto, <0 = faltante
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
      {/* Cabecera de herramienta y barra de tasas */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
              Calculadora de Vuelto Mixto y Cobros
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Combina pagos en bolívares, dólares, euros y USDT, calcula IGTF 3% y reparte el vuelto exacto en efectivo + Pago Móvil.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cargarTasasEnVivo}
              disabled={cargandoTasas}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:border-[#00277A] hover:text-[#00277A] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cargandoTasas ? 'animate-spin' : ''}`} />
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
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                guardado
                  ? 'bg-[#00277A] text-white border-[#00277A]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#00277A]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${guardado ? 'fill-[#F8D800] text-[#F8D800]' : ''}`} />
              <span className="hidden sm:inline">{guardado ? 'Guardada' : 'Favorito'}</span>
            </button>
          </div>
        </div>

        {avisoTasa && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{avisoTasa}</span>
          </div>
        )}

        {/* Selector de tasa de referencia */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setModoTasa('bcv')}
            className={`min-h-[56px] p-3 rounded-xl border text-left transition ${
              modoTasa === 'bcv'
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#00277A]'
            }`}
          >
            <div className={`text-[11px] font-medium ${modoTasa === 'bcv' ? 'text-white/80' : 'text-slate-500'}`}>
              Tasa Oficial BCV {fechaTasa ? `· ${fechaTasa}` : ''}
            </div>
            <div className="font-mono tabular-nums text-sm sm:text-base font-bold mt-0.5">
              {tasaUsdBcv > 0 ? `Bs. ${fmt(tasaUsdBcv)} / USD` : 'Cargando...'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setModoTasa('p2p')}
            className={`min-h-[56px] p-3 rounded-xl border text-left transition ${
              modoTasa === 'p2p'
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#00277A]'
            }`}
          >
            <div className={`text-[11px] font-medium ${modoTasa === 'p2p' ? 'text-white/80' : 'text-slate-500'}`}>
              Promedio Binance P2P {brechaPct !== null ? `· Brecha ${brechaPct >= 0 ? '+' : ''}${brechaPct.toFixed(1)}%` : ''}
            </div>
            <div className="font-mono tabular-nums text-sm sm:text-base font-bold mt-0.5">
              {tasaUsdtP2p > 0 ? `Bs. ${fmt(tasaUsdtP2p)} / USDT` : 'No disponible'}
            </div>
          </button>

          <div
            onClick={() => setModoTasa('manual')}
            className={`min-h-[56px] p-3 rounded-xl border text-left transition cursor-pointer ${
              modoTasa === 'manual'
                ? 'bg-blue-50/70 border-[#00277A]'
                : 'bg-slate-50 border-slate-200 hover:border-[#00277A]'
            }`}
          >
            <label htmlFor="tasa-manual-vuelto" className="text-[11px] font-medium text-slate-600 block">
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
              className="w-full mt-0.5 bg-transparent font-mono tabular-nums text-sm sm:text-base font-bold text-[#00277A] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Cuerpo principal: entradas izquierda + resultado en vivo derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Entradas */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-5">
          {/* 1. Total a cobrar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">1. Monto de la compra o factura</h3>
              <button
                type="button"
                onClick={handleLimpiar}
                className="text-xs text-slate-500 hover:text-[#00277A] inline-flex items-center gap-1 font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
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
                className="flex-1 min-h-[48px] px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono tabular-nums text-lg font-bold text-[#00277A] focus:border-[#00277A] focus:ring-2 focus:ring-[#00277A]/15"
              />
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
                {(['USD', 'EUR', 'VES'] as MonedaBase[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonedaCuenta(m)}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition ${
                      monedaCuenta === m
                        ? 'bg-white text-[#00277A] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[38px]">
                <input
                  type="checkbox"
                  checked={agregarIva}
                  onChange={(e) => setAgregarIva(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#00277A]"
                />
                <span className="text-slate-700 font-medium">Sumar IVA (16%)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[38px]">
                <input
                  type="checkbox"
                  checked={aplicarIgtf}
                  onChange={(e) => setAplicarIgtf(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#00277A]"
                />
                <span className="text-slate-700 font-medium">Aplicar IGTF (3% sobre divisas)</span>
              </label>
            </div>
          </div>

          {/* 2. Pagos combinados del cliente */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              2. Cómo paga el cliente (puedes combinar varios)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pago-usd" className="block text-xs font-semibold text-slate-700 mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:border-[#00277A]"
                />
              </div>

              <div>
                <label htmlFor="pago-ves" className="block text-xs font-semibold text-slate-700 mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:border-[#00277A]"
                />
              </div>

              <div>
                <label htmlFor="pago-eur" className="block text-xs font-semibold text-slate-700 mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:border-[#00277A]"
                />
              </div>

              <div>
                <label htmlFor="pago-dig" className="block text-xs font-semibold text-slate-700 mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:border-[#00277A]"
                />
              </div>
            </div>
          </div>

          {/* 3. Reparto de vuelto mixto (solo cuando hay vuelto) */}
          {esVuelto && calculo.vueltoUsdTotal > 0.005 && (
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  3. Repartir vuelto en efectivo USD + Pago Móvil Bs.
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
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
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-mono font-semibold transition disabled:opacity-35 ${
                      Number(vueltoEfectivoUsd) === billete
                        ? 'bg-[#00277A] text-white border-[#00277A]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#00277A]'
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
                  className="w-24 min-h-[38px] px-2.5 rounded-lg border border-slate-200 font-mono tabular-nums text-xs font-semibold text-slate-900"
                  aria-label="Monto personalizado de vuelto en dólares efectivo"
                />
              </div>
            </div>
          )}
        </section>

        {/* Resultado en vivo */}
        <aside className="lg:col-span-5 space-y-4">
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              esVuelto
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-white text-slate-900 border-red-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className={esVuelto ? 'text-white/80 font-medium' : 'text-red-700 font-semibold'}>
                {esVuelto
                  ? calculo.vueltoUsdTotal < 0.005
                    ? 'Cuenta cuadrada exacta'
                    : 'Vuelto a entregar al cliente'
                  : 'Saldo faltante por cobrar'}
              </span>
              <span className={`font-mono tabular-nums ${esVuelto ? 'text-[#F8D800]' : 'text-slate-500'}`}>
                Tasa Bs. {fmt(calculo.tasa)}
              </span>
            </div>

            <div className="space-y-1">
              <div
                className={`font-mono tabular-nums text-3xl font-bold tracking-tight ${
                  esVuelto ? 'text-[#F8D800]' : 'text-[#C80010]'
                }`}
              >
                Bs. {fmt(Math.abs(calculo.diferenciaVes))}
              </div>
              <div
                className={`font-mono tabular-nums text-sm font-semibold ${
                  esVuelto ? 'text-white/90' : 'text-slate-700'
                }`}
              >
                USD {fmt(Math.abs(calculo.diferenciaUsd))} · EUR {fmt(Math.abs(calculo.diferenciaEur))}
              </div>
            </div>

            {esVuelto && calculo.vueltoUsdTotal > 0.005 && (
              <div className="p-3 rounded-xl bg-white/10 text-xs space-y-1">
                <div className="text-white/80 font-medium">Entrega mixta sugerida</div>
                <div className="font-semibold text-white font-mono tabular-nums">
                  ${fmt(calculo.entregarEfUsd)} efectivo + Bs. {fmt(calculo.vueltoRestanteVes)} Pago Móvil
                </div>
              </div>
            )}

            <div
              className={`pt-3 border-t text-xs space-y-1.5 ${
                esVuelto ? 'border-white/15 text-white/85' : 'border-slate-100 text-slate-600'
              }`}
            >
              <div className="flex justify-between">
                <span>Total factura {agregarIva ? '(con IVA 16%)' : ''}</span>
                <span className="font-mono tabular-nums font-semibold">
                  ${fmt(calculo.subtotalUsd + calculo.ivaUsd)}
                </span>
              </div>
              {calculo.igtfUsd > 0 && (
                <div className="flex justify-between">
                  <span>IGTF (3% divisas)</span>
                  <span className="font-mono tabular-nums font-semibold">
                    +${fmt(calculo.igtfUsd)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold">
                <span>Total a pagar</span>
                <span className="font-mono tabular-nums">
                  ${fmt(calculo.totalFinalUsd)} · Bs. {fmt(calculo.totalFinalVes)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total recibido</span>
                <span className="font-mono tabular-nums font-semibold">
                  ${fmt(calculo.totalPagadoUsd)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopiarResumen}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                  esVuelto
                    ? 'bg-white text-[#00277A] hover:bg-slate-100'
                    : 'bg-[#00277A] text-white hover:bg-[#001D5C]'
                }`}
              >
                {copiado ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiado ? 'Copiado' : 'Copiar resultado'}</span>
              </button>
              <button
                type="button"
                onClick={handleGuardarEnHistorial}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                  esVuelto
                    ? 'bg-white/15 text-white hover:bg-white/25'
                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar cobro</span>
              </button>
            </div>
          </div>

          {/* Historial rápido local */}
          {historial.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#00277A]" />
                  <span>Cobros recientes guardados ({historial.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    limpiarHistorialVuelto();
                    setHistorial([]);
                  }}
                  className="text-[11px] text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Borrar</span>
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {historial.map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between text-xs gap-2">
                    <div>
                      <div className="font-mono tabular-nums font-semibold text-slate-900">
                        Total ${fmt(h.totalUsd)} · Tasa {fmt(h.tasaUsada)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {h.fecha} · Pagado ${fmt(h.pagadoUsd)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-[#00277A] font-bold">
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
