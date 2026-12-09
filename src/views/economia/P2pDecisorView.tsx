/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * P2P Decisor · Monitor USDT/VES, Mesa Cambiaria BCV, Remesas y Libro FIFO
 * Integración funcional del ecosistema hommel862-a11y/proyecto-p2p dentro de
 * Venezuela Explora (Módulo de Economía).
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BANCOS_MESA_BCV,
  CORREDORES_REMESAS,
  MercadoP2PRespuesta,
  OperacionFifo,
  RIELES_SALIDA_MESA,
  calcularCapitalPorMetaDiaria,
  calcularResumenFifo,
  evaluarVentanaHorariaVet,
  guardarOperacionesFifo,
  leerOperacionesFifo,
  obtenerMercadoP2P,
} from '../../services/p2pService';
import {
  ArrowLeftRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Globe,
  Landmark,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from 'lucide-react';

type TabP2P = 'monitor' | 'mesa_bcv' | 'remesas' | 'capital_fifo';

const METODOS_PAGO_FILTRO = [
  { id: 'todos', etiqueta: 'Todos los métodos' },
  { id: 'PagoMovil', etiqueta: 'Pago Móvil' },
  { id: 'Banesco', etiqueta: 'Banesco' },
  { id: 'Mercantil', etiqueta: 'Mercantil' },
  { id: 'BancoDeVenezuela', etiqueta: 'Banco de Venezuela' },
  { id: 'Provincial', etiqueta: 'BBVA Provincial' },
  { id: 'Bancamiga', etiqueta: 'Bancamiga' },
];

const fmtBs = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n)
    ? n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '—';

const fmtUsd = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n)
    ? n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '—';

export const P2pDecisorView: React.FC = () => {
  const [tab, setTab] = useState<TabP2P>('monitor');
  const [metodoFiltro, setMetodoFiltro] = useState('todos');
  const [mercado, setMercado] = useState<MercadoP2PRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Break-even / Arbitraje P2P
  const [montoArbitrajeUsdt, setMontoArbitrajeUsdt] = useState('500');
  const [feeMakerPct, setFeeMakerPct] = useState('0.20');
  const [friccionBancariaPct, setFriccionBancariaPct] = useState('0.15');

  // Mesa Cambiaria BCV
  const [bancoId, setBancoId] = useState('BDV');
  const [montoMesaUsd, setMontoMesaUsd] = useState('300');
  const [comisionBancoPct, setComisionBancoPct] = useState('0.50');
  const [rielSalidaId, setRielSalidaId] = useState<'INTL_DEBIT_CARD' | 'INTERNAL_USD_P2P' | 'CASH_WITHDRAWAL_OTC'>('INTL_DEBIT_CARD');
  const [aplicarIgtf, setAplicarIgtf] = useState(true);

  // Cotizador de Remesas
  const [corredorId, setCorredorId] = useState(CORREDORES_REMESAS[0].id);
  const [montoEnvioOrigen, setMontoEnvioOrigen] = useState('200000');
  const [margenRemesaPct, setMargenRemesaPct] = useState('2.5');
  const [tasaOrigenCustom, setTasaOrigenCustom] = useState(String(CORREDORES_REMESAS[0].tasaOrigenPorUsdt));
  const [copiadoRemesa, setCopiadoRemesa] = useState(false);

  // Capital y Registro FIFO
  const [metaDiariaUsd, setMetaDiariaUsd] = useState('50');
  const [aprObjetivoPct, setAprObjetivoPct] = useState('36');
  const [operaciones, setOperaciones] = useState<OperacionFifo[]>(() => leerOperacionesFifo());
  const [nuevaOpTipo, setNuevaOpTipo] = useState<'COMPRA' | 'VENTA'>('COMPRA');
  const [nuevaOpMonto, setNuevaOpMonto] = useState('');
  const [nuevaOpTasa, setNuevaOpTasa] = useState('');
  const [nuevaOpFee, setNuevaOpFee] = useState('0.20');
  const [nuevaOpNota, setNuevaOpNota] = useState('');

  const cargarMercado = async (metodo = metodoFiltro, forzar = false) => {
    setCargando(true);
    setError(null);
    try {
      const data = await obtenerMercadoP2P(metodo, forzar);
      setMercado(data);
    } catch (err: any) {
      setError(err?.message || 'No se pudo obtener el libro de órdenes P2P en vivo.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarMercado(metodoFiltro, false);
  }, [metodoFiltro]);

  // Sincronizar valores por defecto al cambiar corredor de remesas
  const corredorActual = useMemo(
    () => CORREDORES_REMESAS.find((c) => c.id === corredorId) || CORREDORES_REMESAS[0],
    [corredorId]
  );

  const handleCambiarCorredor = (nuevoId: string) => {
    setCorredorId(nuevoId);
    const cor = CORREDORES_REMESAS.find((c) => c.id === nuevoId);
    if (cor) {
      setMargenRemesaPct(String(cor.margenOperadorPct));
      setTasaOrigenCustom(String(cor.tasaOrigenPorUsdt));
      setMontoEnvioOrigen(cor.monedaOrigen === 'COP' ? '200000' : cor.monedaOrigen === 'CLP' ? '100000' : '100');
    }
  };

  const ventanaVet = useMemo(() => evaluarVentanaHorariaVet(), [mercado?.actualizadoEn]);

  // Cálculos Break-Even P2P
  const calculoBreakEven = useMemo(() => {
    const monto = Math.max(0, Number(montoArbitrajeUsdt) || 0);
    const fee = Math.max(0, Number(feeMakerPct) || 0);
    const friccion = Math.max(0, Number(friccionBancariaPct) || 0);
    const tasaCompra = mercado?.mejorVentaUsdt || null; // Maker compra al precio bid
    const tasaVenta = mercado?.mejorCompraUsdt || null; // Maker vende al precio ask
    if (!tasaCompra || !tasaVenta || monto <= 0) return null;

    const costoTotalPct = fee * 2 + friccion;
    const tasaEquilibrio = tasaCompra * (1 + costoTotalPct / 100);
    const spreadBrutoPct = ((tasaVenta - tasaCompra) / tasaCompra) * 100;
    const rendimientoNetoPct = spreadBrutoPct - costoTotalPct;
    const gananciaNetaUsdt = monto * (rendimientoNetoPct / 100);
    const gananciaNetaBs = gananciaNetaUsdt * tasaVenta;

    return {
      tasaCompra,
      tasaVenta,
      tasaEquilibrio,
      costoTotalPct,
      spreadBrutoPct,
      rendimientoNetoPct,
      gananciaNetaUsdt,
      gananciaNetaBs,
    };
  }, [mercado, montoArbitrajeUsdt, feeMakerPct, friccionBancariaPct]);

  // Cálculos Mesa Cambiaria BCV e IGTF
  const calculoMesaBcv = useMemo(() => {
    const usd = Math.max(0, Number(montoMesaUsd) || 0);
    const comisionBanco = Math.max(0, Number(comisionBancoPct) || 0);
    const riel = RIELES_SALIDA_MESA.find((r) => r.id === rielSalidaId) || RIELES_SALIDA_MESA[0];
    const tasaBcv = mercado?.bcvUsd || null;
    const tasaP2p = mercado?.mejorVentaUsdt || mercado?.precioMedioP2P || null;

    if (!tasaBcv || usd <= 0) return null;

    const bolivaresBase = usd * tasaBcv;
    const comisionBs = bolivaresBase * (comisionBanco / 100);
    const totalBolivaresCompra = bolivaresBase + comisionBs;
    const igtfPct = aplicarIgtf ? 3.0 : 0;
    const friccionSalidaPct = riel.friccionPct + igtfPct;
    const usdtNetosRecibidos = usd * (1 - friccionSalidaPct / 100);
    const tasaEfectivaAdquisicion = usdtNetosRecibidos > 0 ? totalBolivaresCompra / usdtNetosRecibidos : 0;

    const valorSalidaBs = tasaP2p ? usdtNetosRecibidos * tasaP2p : null;
    const gananciaNetaBs = valorSalidaBs !== null ? valorSalidaBs - totalBolivaresCompra : null;
    const roiNetoPct =
      gananciaNetaBs !== null && totalBolivaresCompra > 0
        ? (gananciaNetaBs / totalBolivaresCompra) * 100
        : null;

    return {
      tasaBcv,
      tasaP2p,
      bolivaresBase,
      comisionBs,
      totalBolivaresCompra,
      friccionSalidaPct,
      usdtNetosRecibidos,
      tasaEfectivaAdquisicion,
      valorSalidaBs,
      gananciaNetaBs,
      roiNetoPct,
    };
  }, [mercado, montoMesaUsd, comisionBancoPct, rielSalidaId, aplicarIgtf]);

  // Cálculos Cotizador de Remesas
  const calculoRemesa = useMemo(() => {
    const montoOrigen = Math.max(0, Number(montoEnvioOrigen) || 0);
    const tasaOrigen = Math.max(0.0001, Number(tasaOrigenCustom) || corredorActual.tasaOrigenPorUsdt);
    const margenPct = Math.max(0, Number(margenRemesaPct) || 0);
    const tasaP2pSalida = mercado?.mejorVentaUsdt || mercado?.precioMedioP2P || null;
    if (!tasaP2pSalida || montoOrigen <= 0) return null;

    const comisionBancoOrigen =
      montoOrigen * (corredorActual.comisionBancariaPct / 100) + corredorActual.comisionFijaOrigen;
    const netoOrigen = Math.max(0, montoOrigen - comisionBancoOrigen);
    const usdtBrutos = netoOrigen / tasaOrigen;
    const usdtNetos = usdtBrutos * (1 - margenPct / 100);
    const montoRecibeVes = usdtNetos * tasaP2pSalida;
    const tasaEfectivaVesPorOrigen = montoOrigen > 0 ? montoRecibeVes / montoOrigen : 0;

    const textoWhatsApp = [
      `*Cotización de Remesa · ${corredorActual.nombre}*`,
      `• Envías: ${montoOrigen.toLocaleString('es-VE')} ${corredorActual.monedaOrigen} (${corredorActual.metodoOrigen})`,
      `• Recibe en Venezuela: Bs. ${fmtBs(montoRecibeVes)} (${corredorActual.metodoDestino})`,
      `• Equivalente referencial: ${fmtUsd(usdtNetos)} USDT (tasa P2P Bs. ${fmtBs(tasaP2pSalida)})`,
      `• Tasa efectiva: ${tasaEfectivaVesPorOrigen.toFixed(4)} Bs/${corredorActual.monedaOrigen}`,
      `Cotización referencial generada desde A mano · P2P Decisor.`,
    ].join('\n');

    return {
      comisionBancoOrigen,
      usdtBrutos,
      usdtNetos,
      montoRecibeVes,
      tasaEfectivaVesPorOrigen,
      tasaP2pSalida,
      textoWhatsApp,
    };
  }, [mercado, corredorActual, montoEnvioOrigen, tasaOrigenCustom, margenRemesaPct]);

  // Cálculos Capital y FIFO
  const calculoCapital = useMemo(
    () => calcularCapitalPorMetaDiaria(Number(metaDiariaUsd) || 0, Number(aprObjetivoPct) || 1),
    [metaDiariaUsd, aprObjetivoPct]
  );

  const resumenFifo = useMemo(() => calcularResumenFifo(operaciones), [operaciones]);

  const handleAgregarOperacionFifo = (e: React.FormEvent) => {
    e.preventDefault();
    const monto = Number(nuevaOpMonto);
    const tasa = Number(nuevaOpTasa);
    if (!Number.isFinite(monto) || monto <= 0 || !Number.isFinite(tasa) || tasa <= 0) return;

    const nueva: OperacionFifo = {
      id: `op-${Date.now()}`,
      fechaIso: new Date().toISOString(),
      tipo: nuevaOpTipo,
      montoUsdt: monto,
      tasaBs: tasa,
      comisionPct: Math.max(0, Number(nuevaOpFee) || 0),
      nota: nuevaOpNota.trim() || undefined,
    };
    setOperaciones(guardarOperacionesFifo([...operaciones, nueva]));
    setNuevaOpMonto('');
    setNuevaOpNota('');
  };

  const handleExportarCsvFifo = () => {
    const header = 'Fecha,Tipo,Monto_USDT,Tasa_Bs,Comision_Pct,Nota\n';
    const rows = operaciones
      .map(
        (o) =>
          `"${o.fechaIso}","${o.tipo}",${o.montoUsdt},${o.tasaBs},${o.comisionPct},"${(o.nota || '').replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registro-p2p-fifo-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Cabecera de métricas en vivo sin clutter */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0050B8]">
              P2P Decisor · Inteligencia Cambiaria y Arbitraje Venezuela
            </div>
            <h2 className="font-marmelad text-xl sm:text-2xl font-bold text-[#00277A] mt-0.5">
              Monitor USDT/VES, Mesa Cambiaria BCV y Remesas
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-600 inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#0050B8]" />
              {ventanaVet.horaVet}
            </span>
            <button
              type="button"
              onClick={() => cargarMercado(metodoFiltro, true)}
              disabled={cargando}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#00277A] text-slate-700 hover:text-[#00277A] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        {/* 4 métricas reales en una fila limpia */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
            <div className="text-[11px] font-medium text-slate-500">BCV Oficial (USD)</div>
            <div className="text-lg font-bold text-[#00277A] tabular-nums">
              Bs. {fmtBs(mercado?.bcvUsd)}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              EUR: Bs. {fmtBs(mercado?.bcvEur)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
            <div className="text-[11px] font-medium text-slate-500">Binance P2P Medio (USDT)</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              Bs. {fmtBs(mercado?.precioMedioP2P)}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              Ask {fmtBs(mercado?.mejorCompraUsdt)} · Bid {fmtBs(mercado?.mejorVentaUsdt)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
            <div className="text-[11px] font-medium text-slate-500">Brecha BCV vs P2P</div>
            <div
              className={`text-lg font-bold tabular-nums ${
                (mercado?.brechaBcvP2pPct || 0) > 15
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {mercado?.brechaBcvP2pPct !== null && mercado?.brechaBcvP2pPct !== undefined
                ? `${mercado.brechaBcvP2pPct >= 0 ? '+' : ''}${mercado.brechaBcvP2pPct.toFixed(2)}%`
                : '—'}
            </div>
            <div className="text-[11px] text-slate-500">Diferencial sobre tasa oficial</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5">
            <div className="text-[11px] font-medium text-slate-500">Spread Libro P2P</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {mercado?.spreadPct !== null && mercado?.spreadPct !== undefined
                ? `${mercado.spreadPct.toFixed(2)}%`
                : '—'}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {mercado?.spreadBs !== null && mercado?.spreadBs !== undefined
                ? `Bs. ${fmtBs(mercado.spreadBs)} por USDT`
                : 'Sin dato en vivo'}
            </div>
          </div>
        </div>

        {/* Sub-navegación segmentada */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
          {(
            [
              { id: 'monitor', etiqueta: 'Monitor P2P y Spread', icono: ArrowLeftRight },
              { id: 'mesa_bcv', etiqueta: 'Mesa Cambiaria BCV', icono: Landmark },
              { id: 'remesas', etiqueta: 'Cotizador de Remesas', icono: Globe },
              { id: 'capital_fifo', etiqueta: 'Capital y Libro FIFO', icono: BookOpen },
            ] as Array<{ id: TabP2P; etiqueta: string; icono: React.ComponentType<{ className?: string }> }>
          ).map((item) => {
            const Icono = item.icono;
            const activo = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  activo
                    ? 'bg-[#00277A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-[#00277A]'
                }`}
              >
                <Icono className={`w-4 h-4 ${activo ? 'text-[#F8D800]' : 'text-slate-500'}`} />
                <span>{item.etiqueta}</span>
              </button>
            );
          })}
        </div>
      </section>

      {error && !mercado && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
          {error}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: MONITOR P2P EN VIVO (ORDER BOOK BID/ASK + BREAK-EVEN)         */}
      {/* ==================================================================== */}
      {tab === 'monitor' && (
        <div className="space-y-5">
          {/* Filtro de método de pago */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {METODOS_PAGO_FILTRO.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetodoFiltro(m.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition whitespace-nowrap ${
                    metodoFiltro === m.id
                      ? 'bg-[#00277A] text-white border-[#00277A]'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#00277A]'
                  }`}
                >
                  {m.etiqueta}
                </button>
              ))}
            </div>
            {cargando && <Loader2 className="w-4 h-4 animate-spin text-[#0050B8]" />}
          </div>

          {/* Order book lado a lado */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Lado COMPRA USDT (ASK) */}
            <section className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-emerald-800">
                  Comprar USDT (Mejores ofertas Ask)
                </h3>
                <span className="text-[11px] text-slate-500">Top 10 en vivo</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Comerciante</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Precio (Bs)</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Límites (Bs)</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Disp.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {(mercado?.ofertasCompra || []).map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900 flex items-center gap-1">
                            <span className="truncate max-w-[130px]">{o.anunciante}</span>
                            {o.verificado && <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                            {o.tasaCompletacionPct}% · {o.metodosPago.join(', ')}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                          {fmtBs(o.precio)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600 whitespace-nowrap">
                          {Math.round(o.minBs).toLocaleString('es-VE')}–{Math.round(o.maxBs).toLocaleString('es-VE')}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-700">
                          {o.disponibleUsdt.toFixed(0)}
                        </td>
                      </tr>
                    ))}
                    {!cargando && (mercado?.ofertasCompra?.length || 0) === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-500">
                          Sin ofertas disponibles para este filtro en este momento.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Lado VENTA USDT (BID) */}
            <section className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#00277A]">
                  Vender USDT (Mejores ofertas Bid)
                </h3>
                <span className="text-[11px] text-slate-500">Top 10 en vivo</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Comerciante</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Precio (Bs)</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Límites (Bs)</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Disp.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {(mercado?.ofertasVenta || []).map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900 flex items-center gap-1">
                            <span className="truncate max-w-[130px]">{o.anunciante}</span>
                            {o.verificado && <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                            {o.tasaCompletacionPct}% · {o.metodosPago.join(', ')}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#00277A]">
                          {fmtBs(o.precio)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600 whitespace-nowrap">
                          {Math.round(o.minBs).toLocaleString('es-VE')}–{Math.round(o.maxBs).toLocaleString('es-VE')}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-700">
                          {o.disponibleUsdt.toFixed(0)}
                        </td>
                      </tr>
                    ))}
                    {!cargando && (mercado?.ofertasVenta?.length || 0) === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-500">
                          Sin ofertas disponibles para este filtro en este momento.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Calculadora de Punto de Equilibrio (Break-Even P2P) */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#0050B8]" />
              <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
                Calculadora de Break-Even y Arbitraje Maker (Ciclo Completo)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-600">Capital por ciclo (USDT)</span>
                <input
                  type="number"
                  min="1"
                  value={montoArbitrajeUsdt}
                  onChange={(e) => setMontoArbitrajeUsdt(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-600">Comisión Maker por lado (%)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={feeMakerPct}
                  onChange={(e) => setFeeMakerPct(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-600">Fricción bancaria Pago Móvil (%)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={friccionBancariaPct}
                  onChange={(e) => setFriccionBancariaPct(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
            </div>

            {calculoBreakEven ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-500">Precio equilibrio (Break-Even)</div>
                  <div className="text-base font-bold text-[#00277A]">
                    Bs. {fmtBs(calculoBreakEven.tasaEquilibrio)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-500">Costo total operativo</div>
                  <div className="text-base font-bold text-slate-900">
                    {calculoBreakEven.costoTotalPct.toFixed(2)}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-500">Margen neto estimado</div>
                  <div
                    className={`text-base font-bold ${
                      calculoBreakEven.rendimientoNetoPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {calculoBreakEven.rendimientoNetoPct >= 0 ? '+' : ''}
                    {calculoBreakEven.rendimientoNetoPct.toFixed(2)}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-500">Resultado neto por ciclo</div>
                  <div
                    className={`text-base font-bold ${
                      calculoBreakEven.gananciaNetaUsdt >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {calculoBreakEven.gananciaNetaUsdt >= 0 ? '+' : ''}$
                    {fmtUsd(calculoBreakEven.gananciaNetaUsdt)} USDT
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Esperando tasas en vivo de compra y venta para calcular el punto de equilibrio.
              </p>
            )}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: MESA CAMBIARIA BCV, 14 BANCOS E IGTF (3%)                     */}
      {/* ==================================================================== */}
      {tab === 'mesa_bcv' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
                Simulador de Mesa Cambiaria Multibanco BCV e IGTF
              </h3>
              <p className="text-xs text-slate-500">
                Evalúa compra de divisas en 14 bancos venezolanos, IGTF (3%), comisiones y rendimiento frente al mercado P2P.
              </p>
            </div>
            <span
              className={`text-xs font-semibold ${
                ventanaVet.abierta ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {ventanaVet.etiqueta}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">Banco venezolano</span>
              <select
                value={bancoId}
                onChange={(e) => setBancoId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
              >
                {BANCOS_MESA_BCV.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nombre} ({b.sector})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">Monto a solicitar (USD)</span>
              <input
                type="number"
                min="1"
                value={montoMesaUsd}
                onChange={(e) => setMontoMesaUsd(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">Comisión bancaria (%)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={comisionBancoPct}
                onChange={(e) => setComisionBancoPct(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">Riel de liquidación</span>
              <select
                value={rielSalidaId}
                onChange={(e) => {
                  const id = e.target.value as 'INTL_DEBIT_CARD' | 'INTERNAL_USD_P2P' | 'CASH_WITHDRAWAL_OTC';
                  setRielSalidaId(id);
                  const r = RIELES_SALIDA_MESA.find((x) => x.id === id);
                  if (r) setAplicarIgtf(r.aplicaIgtfPorDefecto);
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                {RIELES_SALIDA_MESA.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={aplicarIgtf}
              onChange={(e) => setAplicarIgtf(e.target.checked)}
              className="rounded border-slate-300 text-[#00277A] w-4 h-4"
            />
            <span>Incluir IGTF del 3,00% sobre débitos en moneda extranjera</span>
          </label>

          {calculoMesaBcv ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 tabular-nums">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-[11px] text-slate-500">Bolívares totales requeridos</div>
                <div className="text-lg font-bold text-[#00277A]">
                  Bs. {fmtBs(calculoMesaBcv.totalBolivaresCompra)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Incluye Bs. {fmtBs(calculoMesaBcv.comisionBs)} comisión
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-[11px] text-slate-500">USDT netos tras salida e IGTF</div>
                <div className="text-lg font-bold text-slate-900">
                  ${fmtUsd(calculoMesaBcv.usdtNetosRecibidos)} USDT
                </div>
                <div className="text-[11px] text-slate-500">
                  Fricción total: {calculoMesaBcv.friccionSalidaPct.toFixed(2)}%
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-[11px] text-slate-500">Tasa efectiva de adquisición</div>
                <div className="text-lg font-bold text-slate-900">
                  Bs. {fmtBs(calculoMesaBcv.tasaEfectivaAdquisicion)}
                </div>
                <div className="text-[11px] text-slate-500">
                  vs BCV Bs. {fmtBs(calculoMesaBcv.tasaBcv)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-[11px] text-slate-500">Diferencial neto vs P2P</div>
                <div
                  className={`text-lg font-bold ${
                    (calculoMesaBcv.roiNetoPct || 0) >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {calculoMesaBcv.roiNetoPct !== null
                    ? `${calculoMesaBcv.roiNetoPct >= 0 ? '+' : ''}${calculoMesaBcv.roiNetoPct.toFixed(2)}%`
                    : '—'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {calculoMesaBcv.gananciaNetaBs !== null
                    ? `Bs. ${fmtBs(calculoMesaBcv.gananciaNetaBs)}`
                    : 'Sin tasa P2P disponible'}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              No hay tasa oficial BCV disponible en este momento para ejecutar la simulación.
            </p>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: COTIZADOR DE REMESAS Y TRIANGULACIÓN MULTIDIVISA              */}
      {/* ==================================================================== */}
      {tab === 'remesas' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
          <div>
            <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
              Cotizador de Corredores de Remesas hacia Venezuela
            </h3>
            <p className="text-xs text-slate-500">
              Calcula envíos desde Colombia, EE.UU., Europa, Chile, Brasil y Perú hacia Pago Móvil / Banco en Venezuela con tasa P2P en vivo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 block sm:col-span-2">
              <span className="text-xs font-semibold text-slate-600">Corredor internacional</span>
              <select
                value={corredorId}
                onChange={(e) => handleCambiarCorredor(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {CORREDORES_REMESAS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">
                Monto a enviar ({corredorActual.monedaOrigen})
              </span>
              <input
                type="number"
                min="1"
                value={montoEnvioOrigen}
                onChange={(e) => setMontoEnvioOrigen(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">
                Tasa origen ({corredorActual.monedaOrigen}/USDT)
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={tasaOrigenCustom}
                onChange={(e) => setTasaOrigenCustom(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="max-w-xs">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-600">Margen / tarifa del operador (%)</span>
              <input
                type="number"
                step="0.25"
                min="0"
                max="20"
                value={margenRemesaPct}
                onChange={(e) => setMargenRemesaPct(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </label>
          </div>

          {calculoRemesa ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-1">
                  <div className="text-[11px] font-semibold text-[#0050B8]">Monto que recibe en Venezuela</div>
                  <div className="text-2xl font-bold text-[#00277A]">
                    Bs. {fmtBs(calculoRemesa.montoRecibeVes)}
                  </div>
                  <div className="text-[11px] text-slate-600">{corredorActual.metodoDestino}</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] text-slate-500">Equivalente neto USDT</div>
                  <div className="text-xl font-bold text-slate-900">
                    ${fmtUsd(calculoRemesa.usdtNetos)} USDT
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Liquidado a Bs. {fmtBs(calculoRemesa.tasaP2pSalida)}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] text-slate-500">Tasa efectiva al beneficiario</div>
                  <div className="text-xl font-bold text-slate-900">
                    {calculoRemesa.tasaEfectivaVesPorOrigen.toFixed(4)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Bs por 1 {corredorActual.monedaOrigen}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(calculoRemesa.textoWhatsApp);
                    setCopiadoRemesa(true);
                    setTimeout(() => setCopiadoRemesa(false), 2400);
                  } catch {}
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold inline-flex items-center gap-2 transition"
              >
                {copiadoRemesa ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#F8D800]" />
                    <span>Cotización copiada para WhatsApp</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar cotización lista para WhatsApp</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Se requiere tasa P2P activa para calcular el monto exacto en bolívares.
            </p>
          )}
        </section>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: CAPITAL OPERATIVO Y REGISTRO CONTABLE FIFO (LOCAL PWA)        */}
      {/* ==================================================================== */}
      {tab === 'capital_fifo' && (
        <div className="space-y-5">
          {/* Calculadora de meta diaria -> capital */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#0050B8]" />
              <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
                Calculadora de Capital Operativo por Meta Diaria
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-600">Meta de ingreso diario (USD)</span>
                <input
                  type="number"
                  min="1"
                  value={metaDiariaUsd}
                  onChange={(e) => setMetaDiariaUsd(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-600">Rendimiento anual esperado (APR %)</span>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={aprObjetivoPct}
                  onChange={(e) => setAprObjetivoPct(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">Capital operativo requerido</div>
                <div className="text-lg font-bold text-[#00277A]">
                  ${fmtUsd(calculoCapital.capitalRequeridoUsd)} USD
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">Meta mensual (30 días)</div>
                <div className="text-lg font-bold text-slate-900">
                  ${fmtUsd(calculoCapital.ingresoMensualUsd)} USD
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">Meta anual (365 días)</div>
                <div className="text-lg font-bold text-emerald-700">
                  ${fmtUsd(calculoCapital.ingresoAnualUsd)} USD
                </div>
              </div>
            </div>
          </section>

          {/* Libro Contable FIFO local */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
                  Registro de Operaciones P2P (Contabilidad FIFO)
                </h3>
                <p className="text-xs text-slate-500">
                  Se almacena de forma privada en tu navegador para controlar inventario USDT, costo promedio y PnL realizado.
                </p>
              </div>
              {operaciones.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportarCsvFifo}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#00277A] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
              )}
            </div>

            {/* KPIs FIFO */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">Inventario restante</div>
                <div className="text-base font-bold text-[#00277A]">
                  {fmtUsd(resumenFifo.inventarioUsdt)} USDT
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">Costo promedio FIFO</div>
                <div className="text-base font-bold text-slate-900">
                  Bs. {fmtBs(resumenFifo.costoPromedioBs)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">PnL realizado (Bs)</div>
                <div
                  className={`text-base font-bold ${
                    resumenFifo.pnlRealizadoBs >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {resumenFifo.pnlRealizadoBs >= 0 ? '+' : ''}Bs. {fmtBs(resumenFifo.pnlRealizadoBs)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="text-[11px] text-slate-500">Volumen operado</div>
                <div className="text-base font-bold text-slate-900">
                  {fmtUsd(resumenFifo.volumenTotalUsdt)} USDT
                </div>
              </div>
            </div>

            {/* Formulario de nueva operación */}
            <form onSubmit={handleAgregarOperacionFifo} className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-1">
              <select
                value={nuevaOpTipo}
                onChange={(e) => setNuevaOpTipo(e.target.value as 'COMPRA' | 'VENTA')}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              >
                <option value="COMPRA">Compra USDT</option>
                <option value="VENTA">Venta USDT</option>
              </select>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={nuevaOpMonto}
                onChange={(e) => setNuevaOpMonto(e.target.value)}
                placeholder="Monto USDT"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={nuevaOpTasa}
                onChange={(e) => setNuevaOpTasa(e.target.value)}
                placeholder={mercado?.precioMedioP2P ? `Tasa (ej. ${mercado.precioMedioP2P})` : 'Tasa Bs'}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.05"
                min="0"
                value={nuevaOpFee}
                onChange={(e) => setNuevaOpFee(e.target.value)}
                placeholder="Fee %"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
              />
              <input
                type="text"
                value={nuevaOpNota}
                onChange={(e) => setNuevaOpNota(e.target.value)}
                placeholder="Nota / Banco"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="min-h-[42px] px-3 py-2 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar</span>
              </button>
            </form>

            {operaciones.length > 0 && (
              <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-2 px-3">Fecha</th>
                      <th className="py-2 px-3">Tipo</th>
                      <th className="py-2 px-3 text-right">USDT</th>
                      <th className="py-2 px-3 text-right">Tasa (Bs)</th>
                      <th className="py-2 px-3 text-right">Total (Bs)</th>
                      <th className="py-2 px-3">Nota</th>
                      <th className="py-2 px-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {[...operaciones].reverse().map((op) => (
                      <tr key={op.id}>
                        <td className="py-2 px-3 text-slate-500">
                          {new Date(op.fechaIso).toLocaleDateString('es-VE')}
                        </td>
                        <td className="py-2 px-3 font-bold">
                          <span className={op.tipo === 'COMPRA' ? 'text-emerald-700' : 'text-[#00277A]'}>
                            {op.tipo}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-semibold">{fmtUsd(op.montoUsdt)}</td>
                        <td className="py-2 px-3 text-right">{fmtBs(op.tasaBs)}</td>
                        <td className="py-2 px-3 text-right font-semibold">
                          Bs. {fmtBs(op.montoUsdt * op.tasaBs)}
                        </td>
                        <td className="py-2 px-3 text-slate-500 truncate max-w-[140px]">{op.nota || '—'}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setOperaciones(guardarOperacionesFifo(operaciones.filter((x) => x.id !== op.id)))
                            }
                            aria-label="Eliminar operación"
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
