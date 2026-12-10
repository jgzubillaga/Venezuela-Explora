/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * P2P Decisor · Monitor USDT/VES, Mesa Cambiaria BCV, Remesas y Libro FIFO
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
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  FeedbackNotice,
  SegmentedTabs,
} from '../../components/ui/DesignSystem';
import {
  IconBanca,
  IconCalculadora,
  IconCargando,
  IconCheckCirculo,
  IconCopiar,
  IconDescargar,
  IconDivisas,
  IconEliminar,
  IconEscudo,
  IconGraficos,
  IconLibro,
  IconMas,
  IconMercados,
  IconReloj,
  IconWeb,
} from '../../components/brand/AManoIcons';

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

  const [montoArbitrajeUsdt, setMontoArbitrajeUsdt] = useState('500');
  const [feeMakerPct, setFeeMakerPct] = useState('0.20');
  const [friccionBancariaPct, setFriccionBancariaPct] = useState('0.15');

  const [bancoId, setBancoId] = useState('BDV');
  const [montoMesaUsd, setMontoMesaUsd] = useState('300');
  const [comisionBancoPct, setComisionBancoPct] = useState('0.50');
  const [rielSalidaId, setRielSalidaId] = useState<'INTL_DEBIT_CARD' | 'INTERNAL_USD_P2P' | 'CASH_WITHDRAWAL_OTC'>('INTL_DEBIT_CARD');
  const [aplicarIgtf, setAplicarIgtf] = useState(true);

  const [corredorId, setCorredorId] = useState(CORREDORES_REMESAS[0].id);
  const [montoEnvioOrigen, setMontoEnvioOrigen] = useState('200000');
  const [margenRemesaPct, setMargenRemesaPct] = useState('2.5');
  const [tasaOrigenCustom, setTasaOrigenCustom] = useState(String(CORREDORES_REMESAS[0].tasaOrigenPorUsdt));
  const [copiadoRemesa, setCopiadoRemesa] = useState(false);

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

  const calculoBreakEven = useMemo(() => {
    const monto = Math.max(0, Number(montoArbitrajeUsdt) || 0);
    const fee = Math.max(0, Number(feeMakerPct) || 0);
    const friccion = Math.max(0, Number(friccionBancariaPct) || 0);
    const tasaCompra = mercado?.mejorVentaUsdt || null;
    const tasaVenta = mercado?.mejorCompraUsdt || null;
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
      {/* Cabecera de métricas en vivo */}
      <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-black text-[#173F46] dark:text-[#B7C77A] flex items-center gap-1.5">
              <IconMercados className="w-4 h-4" />
              <span>P2P Decisor · Inteligencia Cambiaria y Arbitraje Venezuela</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#263B2B] dark:text-[#F5F1E5] mt-0.5">
              Monitor USDT/VES, Mesa Cambiaria BCV y Remesas
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#3E5343] dark:text-[#D7D2C2] inline-flex items-center gap-1.5 tabular-nums">
              <IconReloj className="w-3.5 h-3.5" />
              {ventanaVet.horaVet}
            </span>
            <button
              type="button"
              onClick={() => cargarMercado(metodoFiltro, true)}
              disabled={cargando}
              className={AMANO_BTN_SECONDARY}
            >
              <IconCargando className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        {/* 4 métricas reales */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-0.5`}>
            <div className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">BCV Oficial (USD)</div>
            <div className="text-lg font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
              Bs. {fmtBs(mercado?.bcvUsd)}
            </div>
            <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
              EUR: Bs. {fmtBs(mercado?.bcvEur)}
            </div>
          </div>

          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-0.5`}>
            <div className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">Binance P2P Medio (USDT)</div>
            <div className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
              Bs. {fmtBs(mercado?.precioMedioP2P)}
            </div>
            <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
              Ask {fmtBs(mercado?.mejorCompraUsdt)} · Bid {fmtBs(mercado?.mejorVentaUsdt)}
            </div>
          </div>

          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-0.5`}>
            <div className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">Brecha BCV vs P2P</div>
            <div
              className={`text-lg font-black tabular-nums ${
                (mercado?.brechaBcvP2pPct || 0) > 15
                  ? 'text-[#87551B] dark:text-[#E5B875]'
                  : 'text-[#556B3A] dark:text-[#B7C77A]'
              }`}
            >
              {mercado?.brechaBcvP2pPct !== null && mercado?.brechaBcvP2pPct !== undefined
                ? `${mercado.brechaBcvP2pPct >= 0 ? '+' : ''}${mercado.brechaBcvP2pPct.toFixed(2)}%`
                : '—'}
            </div>
            <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Diferencial sobre tasa oficial</div>
          </div>

          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-0.5`}>
            <div className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">Spread Libro P2P</div>
            <div className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
              {mercado?.spreadPct !== null && mercado?.spreadPct !== undefined
                ? `${mercado.spreadPct.toFixed(2)}%`
                : '—'}
            </div>
            <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
              {mercado?.spreadBs !== null && mercado?.spreadBs !== undefined
                ? `Bs. ${fmtBs(mercado.spreadBs)} por USDT`
                : 'Sin dato en vivo'}
            </div>
          </div>
        </div>

        <SegmentedTabs
          activeId={tab}
          onChange={setTab}
          ariaLabel="Herramientas de P2P Decisor"
          items={[
            { id: 'monitor', label: 'Monitor P2P y Spread', icono: IconDivisas },
            { id: 'mesa_bcv', label: 'Mesa Cambiaria BCV', icono: IconBanca },
            { id: 'remesas', label: 'Cotizador de Remesas', icono: IconWeb },
            { id: 'capital_fifo', label: 'Capital y Libro FIFO', icono: IconLibro },
          ]}
        />
      </section>

      {error && !mercado && <FeedbackNotice tipo="error" texto={error} />}

      {/* TAB 1: MONITOR P2P EN VIVO */}
      {tab === 'monitor' && (
        <div className="space-y-5">
          <div className={`${AMANO_CARD_CLASS} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {METODOS_PAGO_FILTRO.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetodoFiltro(m.id)}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-bold border transition whitespace-nowrap ${
                    metodoFiltro === m.id
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent'
                      : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653]'
                  }`}
                >
                  {m.etiqueta}
                </button>
              ))}
            </div>
            {cargando && <IconCargando className="w-4 h-4 animate-spin text-[#173F46] dark:text-[#B7C77A]" />}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* ASK */}
            <section className={`${AMANO_CARD_CLASS} overflow-hidden`}>
              <div className="px-4 py-3 border-b border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between">
                <h3 className="text-sm font-black text-[#556B3A] dark:text-[#B7C77A]">
                  Comprar USDT (Mejores ofertas Ask)
                </h3>
                <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Top 10 en vivo</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F1E5]/80 dark:bg-[#213326]/70 text-[#5C6E5F] dark:text-[#A3B09A] border-b border-[#E2DDD0] dark:border-[#2F4736]">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">Comerciante</th>
                      <th className="py-2.5 px-3 font-bold text-right">Precio (Bs)</th>
                      <th className="py-2.5 px-3 font-bold text-right">Límites (Bs)</th>
                      <th className="py-2.5 px-3 font-bold text-right">Disp.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DDD0]/60 dark:divide-[#2F4736] tabular-nums">
                    {(mercado?.ofertasCompra || []).map((o) => (
                      <tr key={o.id} className="hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/50">
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1">
                            <span className="truncate max-w-[130px]">{o.anunciante}</span>
                            {o.verificado && <IconEscudo className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A] truncate max-w-[160px]">
                            {o.tasaCompletacionPct}% · {o.metodosPago.join(', ')}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-[#556B3A] dark:text-[#B7C77A]">
                          {fmtBs(o.precio)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#3E5343] dark:text-[#D7D2C2] whitespace-nowrap">
                          {Math.round(o.minBs).toLocaleString('es-VE')}–{Math.round(o.maxBs).toLocaleString('es-VE')}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#263B2B] dark:text-[#F5F1E5]">
                          {o.disponibleUsdt.toFixed(0)}
                        </td>
                      </tr>
                    ))}
                    {!cargando && (mercado?.ofertasCompra?.length || 0) === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#5C6E5F] dark:text-[#A3B09A]">
                          Sin ofertas disponibles para este filtro en este momento.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* BID */}
            <section className={`${AMANO_CARD_CLASS} overflow-hidden`}>
              <div className="px-4 py-3 border-b border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between">
                <h3 className="text-sm font-black text-[#173F46] dark:text-[#9FD0D6]">
                  Vender USDT (Mejores ofertas Bid)
                </h3>
                <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Top 10 en vivo</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F1E5]/80 dark:bg-[#213326]/70 text-[#5C6E5F] dark:text-[#A3B09A] border-b border-[#E2DDD0] dark:border-[#2F4736]">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">Comerciante</th>
                      <th className="py-2.5 px-3 font-bold text-right">Precio (Bs)</th>
                      <th className="py-2.5 px-3 font-bold text-right">Límites (Bs)</th>
                      <th className="py-2.5 px-3 font-bold text-right">Disp.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DDD0]/60 dark:divide-[#2F4736] tabular-nums">
                    {(mercado?.ofertasVenta || []).map((o) => (
                      <tr key={o.id} className="hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/50">
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1">
                            <span className="truncate max-w-[130px]">{o.anunciante}</span>
                            {o.verificado && <IconEscudo className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A] truncate max-w-[160px]">
                            {o.tasaCompletacionPct}% · {o.metodosPago.join(', ')}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-[#173F46] dark:text-[#9FD0D6]">
                          {fmtBs(o.precio)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#3E5343] dark:text-[#D7D2C2] whitespace-nowrap">
                          {Math.round(o.minBs).toLocaleString('es-VE')}–{Math.round(o.maxBs).toLocaleString('es-VE')}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#263B2B] dark:text-[#F5F1E5]">
                          {o.disponibleUsdt.toFixed(0)}
                        </td>
                      </tr>
                    ))}
                    {!cargando && (mercado?.ofertasVenta?.length || 0) === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#5C6E5F] dark:text-[#A3B09A]">
                          Sin ofertas disponibles para este filtro en este momento.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Break-Even */}
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <IconCalculadora className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
              <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Calculadora de Break-Even y Arbitraje Maker (Ciclo Completo)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Capital por ciclo (USDT)</span>
                <input
                  type="number"
                  min="1"
                  value={montoArbitrajeUsdt}
                  onChange={(e) => setMontoArbitrajeUsdt(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Comisión Maker por lado (%)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={feeMakerPct}
                  onChange={(e) => setFeeMakerPct(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Fricción bancaria Pago Móvil (%)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={friccionBancariaPct}
                  onChange={(e) => setFriccionBancariaPct(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </label>
            </div>

            {calculoBreakEven ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 tabular-nums">
                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Precio equilibrio (Break-Even)</div>
                  <div className="text-base font-black text-[#173F46] dark:text-[#B7C77A]">
                    Bs. {fmtBs(calculoBreakEven.tasaEquilibrio)}
                  </div>
                </div>
                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Costo total operativo</div>
                  <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    {calculoBreakEven.costoTotalPct.toFixed(2)}%
                  </div>
                </div>
                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Margen neto estimado</div>
                  <div
                    className={`text-base font-black ${
                      calculoBreakEven.rendimientoNetoPct >= 0
                        ? 'text-[#556B3A] dark:text-[#B7C77A]'
                        : 'text-[#8A2F28] dark:text-[#EB8B83]'
                    }`}
                  >
                    {calculoBreakEven.rendimientoNetoPct >= 0 ? '+' : ''}
                    {calculoBreakEven.rendimientoNetoPct.toFixed(2)}%
                  </div>
                </div>
                <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Resultado neto por ciclo</div>
                  <div
                    className={`text-base font-black ${
                      calculoBreakEven.gananciaNetaUsdt >= 0
                        ? 'text-[#556B3A] dark:text-[#B7C77A]'
                        : 'text-[#8A2F28] dark:text-[#EB8B83]'
                    }`}
                  >
                    {calculoBreakEven.gananciaNetaUsdt >= 0 ? '+' : ''}$
                    {fmtUsd(calculoBreakEven.gananciaNetaUsdt)} USDT
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Esperando tasas en vivo de compra y venta para calcular el punto de equilibrio.
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: MESA CAMBIARIA BCV */}
      {tab === 'mesa_bcv' && (
        <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2DDD0] dark:border-[#2F4736]">
            <div>
              <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Simulador de Mesa Cambiaria Multibanco BCV e IGTF
              </h3>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Evalúa compra de divisas en 14 bancos venezolanos, IGTF (3%), comisiones y rendimiento frente al mercado P2P.
              </p>
            </div>
            <span
              className={`text-xs font-bold ${
                ventanaVet.abierta ? 'text-[#556B3A] dark:text-[#B7C77A]' : 'text-[#87551B] dark:text-[#E5B875]'
              }`}
            >
              {ventanaVet.etiqueta}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Banco venezolano</span>
              <select
                value={bancoId}
                onChange={(e) => setBancoId(e.target.value)}
                className={AMANO_INPUT_CLASS}
              >
                {BANCOS_MESA_BCV.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nombre} ({b.sector})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Monto a solicitar (USD)</span>
              <input
                type="number"
                min="1"
                value={montoMesaUsd}
                onChange={(e) => setMontoMesaUsd(e.target.value)}
                className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Comisión bancaria (%)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={comisionBancoPct}
                onChange={(e) => setComisionBancoPct(e.target.value)}
                className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Riel de liquidación</span>
              <select
                value={rielSalidaId}
                onChange={(e) => {
                  const id = e.target.value as 'INTL_DEBIT_CARD' | 'INTERNAL_USD_P2P' | 'CASH_WITHDRAWAL_OTC';
                  setRielSalidaId(id);
                  const r = RIELES_SALIDA_MESA.find((x) => x.id === id);
                  if (r) setAplicarIgtf(r.aplicaIgtfPorDefecto);
                }}
                className={AMANO_INPUT_CLASS}
              >
                {RIELES_SALIDA_MESA.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] cursor-pointer">
            <input
              type="checkbox"
              checked={aplicarIgtf}
              onChange={(e) => setAplicarIgtf(e.target.checked)}
              className="rounded border-[#E2DDD0] accent-[#173F46] dark:accent-[#B7C77A] w-4 h-4"
            />
            <span>Incluir IGTF del 3,00% sobre débitos en moneda extranjera</span>
          </label>

          {calculoMesaBcv ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 tabular-nums">
              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Bolívares totales requeridos</div>
                <div className="text-lg font-black text-[#173F46] dark:text-[#B7C77A]">
                  Bs. {fmtBs(calculoMesaBcv.totalBolivaresCompra)}
                </div>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                  Incluye Bs. {fmtBs(calculoMesaBcv.comisionBs)} comisión
                </div>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">USDT netos tras salida e IGTF</div>
                <div className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  ${fmtUsd(calculoMesaBcv.usdtNetosRecibidos)} USDT
                </div>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                  Fricción total: {calculoMesaBcv.friccionSalidaPct.toFixed(2)}%
                </div>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Tasa efectiva de adquisición</div>
                <div className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Bs. {fmtBs(calculoMesaBcv.tasaEfectivaAdquisicion)}
                </div>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                  vs BCV Bs. {fmtBs(calculoMesaBcv.tasaBcv)}
                </div>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Diferencial neto vs P2P</div>
                <div
                  className={`text-lg font-black ${
                    (calculoMesaBcv.roiNetoPct || 0) >= 0
                      ? 'text-[#556B3A] dark:text-[#B7C77A]'
                      : 'text-[#8A2F28] dark:text-[#EB8B83]'
                  }`}
                >
                  {calculoMesaBcv.roiNetoPct !== null
                    ? `${calculoMesaBcv.roiNetoPct >= 0 ? '+' : ''}${calculoMesaBcv.roiNetoPct.toFixed(2)}%`
                    : '—'}
                </div>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                  {calculoMesaBcv.gananciaNetaBs !== null
                    ? `Bs. ${fmtBs(calculoMesaBcv.gananciaNetaBs)}`
                    : 'Sin tasa P2P disponible'}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              No hay tasa oficial BCV disponible en este momento para ejecutar la simulación.
            </p>
          )}
        </section>
      )}

      {/* TAB 3: COTIZADOR DE REMESAS */}
      {tab === 'remesas' && (
        <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-5`}>
          <div>
            <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Cotizador de Corredores de Remesas hacia Venezuela
            </h3>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Calcula envíos desde Colombia, EE.UU., Europa, Chile, Brasil y Perú hacia Pago Móvil / Banco en Venezuela con tasa P2P en vivo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 block sm:col-span-2">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Corredor internacional</span>
              <select
                value={corredorId}
                onChange={(e) => handleCambiarCorredor(e.target.value)}
                className={AMANO_INPUT_CLASS}
              >
                {CORREDORES_REMESAS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Monto a enviar ({corredorActual.monedaOrigen})
              </span>
              <input
                type="number"
                min="1"
                value={montoEnvioOrigen}
                onChange={(e) => setMontoEnvioOrigen(e.target.value)}
                className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Tasa origen ({corredorActual.monedaOrigen}/USDT)
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={tasaOrigenCustom}
                onChange={(e) => setTasaOrigenCustom(e.target.value)}
                className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
              />
            </label>
          </div>

          <div className="max-w-xs">
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Margen / tarifa del operador (%)</span>
              <input
                type="number"
                step="0.25"
                min="0"
                max="20"
                value={margenRemesaPct}
                onChange={(e) => setMargenRemesaPct(e.target.value)}
                className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
              />
            </label>
          </div>

          {calculoRemesa ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                <div className="p-4 rounded-xl bg-[#263B2B] dark:bg-[#1A291E] border border-[#718653]/40 text-[#F5F1E5] space-y-1">
                  <div className="text-[11px] font-bold text-[#D7D2C2]">Monto que recibe en Venezuela</div>
                  <div className="text-2xl font-black text-[#B7C77A]">
                    Bs. {fmtBs(calculoRemesa.montoRecibeVes)}
                  </div>
                  <div className="text-[11px] text-[#D7D2C2]">{corredorActual.metodoDestino}</div>
                </div>

                <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Equivalente neto USDT</div>
                  <div className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    ${fmtUsd(calculoRemesa.usdtNetos)} USDT
                  </div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    Liquidado a Bs. {fmtBs(calculoRemesa.tasaP2pSalida)}
                  </div>
                </div>

                <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-1`}>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Tasa efectiva al beneficiario</div>
                  <div className="text-xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    {calculoRemesa.tasaEfectivaVesPorOrigen.toFixed(4)}
                  </div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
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
                className={AMANO_BTN_PRIMARY}
              >
                {copiadoRemesa ? (
                  <>
                    <IconCheckCirculo className="w-4 h-4" />
                    <span>Cotización copiada para WhatsApp</span>
                  </>
                ) : (
                  <>
                    <IconCopiar className="w-4 h-4" />
                    <span>Copiar cotización lista para WhatsApp</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Se requiere tasa P2P activa para calcular el monto exacto en bolívares.
            </p>
          )}
        </section>
      )}

      {/* TAB 4: CAPITAL OPERATIVO Y LIBRO FIFO */}
      {tab === 'capital_fifo' && (
        <div className="space-y-5">
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <IconGraficos className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
              <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Calculadora de Capital Operativo por Meta Diaria
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Meta de ingreso diario (USD)</span>
                <input
                  type="number"
                  min="1"
                  value={metaDiariaUsd}
                  onChange={(e) => setMetaDiariaUsd(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">Rendimiento anual esperado (APR %)</span>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={aprObjetivoPct}
                  onChange={(e) => setAprObjetivoPct(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums font-bold`}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
              <div className={`${AMANO_SUBCARD_CLASS} p-3.5`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Capital operativo requerido</div>
                <div className="text-lg font-black text-[#173F46] dark:text-[#B7C77A]">
                  ${fmtUsd(calculoCapital.capitalRequeridoUsd)} USD
                </div>
              </div>
              <div className={`${AMANO_SUBCARD_CLASS} p-3.5`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Meta mensual (30 días)</div>
                <div className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  ${fmtUsd(calculoCapital.ingresoMensualUsd)} USD
                </div>
              </div>
              <div className={`${AMANO_SUBCARD_CLASS} p-3.5`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Meta anual (365 días)</div>
                <div className="text-lg font-black text-[#556B3A] dark:text-[#B7C77A]">
                  ${fmtUsd(calculoCapital.ingresoAnualUsd)} USD
                </div>
              </div>
            </div>
          </section>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Registro de Operaciones P2P (Contabilidad FIFO)
                </h3>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Se almacena de forma privada en tu navegador para controlar inventario USDT, costo promedio y PnL realizado.
                </p>
              </div>
              {operaciones.length > 0 && (
                <button type="button" onClick={handleExportarCsvFifo} className={AMANO_BTN_SECONDARY}>
                  <IconDescargar className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
              <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Inventario restante</div>
                <div className="text-base font-black text-[#173F46] dark:text-[#B7C77A]">
                  {fmtUsd(resumenFifo.inventarioUsdt)} USDT
                </div>
              </div>
              <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Costo promedio FIFO</div>
                <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Bs. {fmtBs(resumenFifo.costoPromedioBs)}
                </div>
              </div>
              <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">PnL realizado (Bs)</div>
                <div
                  className={`text-base font-black ${
                    resumenFifo.pnlRealizadoBs >= 0
                      ? 'text-[#556B3A] dark:text-[#B7C77A]'
                      : 'text-[#8A2F28] dark:text-[#EB8B83]'
                  }`}
                >
                  {resumenFifo.pnlRealizadoBs >= 0 ? '+' : ''}Bs. {fmtBs(resumenFifo.pnlRealizadoBs)}
                </div>
              </div>
              <div className={`${AMANO_SUBCARD_CLASS} p-3`}>
                <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Volumen operado</div>
                <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  {fmtUsd(resumenFifo.volumenTotalUsdt)} USDT
                </div>
              </div>
            </div>

            <form onSubmit={handleAgregarOperacionFifo} className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-1">
              <select
                value={nuevaOpTipo}
                onChange={(e) => setNuevaOpTipo(e.target.value as 'COMPRA' | 'VENTA')}
                className={`${AMANO_INPUT_CLASS} font-bold`}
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
                className={`${AMANO_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={nuevaOpTasa}
                onChange={(e) => setNuevaOpTasa(e.target.value)}
                placeholder={mercado?.precioMedioP2P ? `Tasa (ej. ${mercado.precioMedioP2P})` : 'Tasa Bs'}
                className={`${AMANO_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="number"
                step="0.05"
                min="0"
                value={nuevaOpFee}
                onChange={(e) => setNuevaOpFee(e.target.value)}
                placeholder="Fee %"
                className={`${AMANO_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="text"
                value={nuevaOpNota}
                onChange={(e) => setNuevaOpNota(e.target.value)}
                placeholder="Nota / Banco"
                className={AMANO_INPUT_CLASS}
              />
              <button type="submit" className={AMANO_BTN_PRIMARY}>
                <IconMas className="w-4 h-4" />
                <span>Registrar</span>
              </button>
            </form>

            {operaciones.length > 0 && (
              <div className="overflow-x-auto border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F1E5]/80 dark:bg-[#213326]/70 text-[#5C6E5F] dark:text-[#A3B09A] border-b border-[#E2DDD0] dark:border-[#2F4736]">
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
                  <tbody className="divide-y divide-[#E2DDD0]/60 dark:divide-[#2F4736] tabular-nums">
                    {[...operaciones].reverse().map((op) => (
                      <tr key={op.id}>
                        <td className="py-2 px-3 text-[#5C6E5F] dark:text-[#A3B09A]">
                          {new Date(op.fechaIso).toLocaleDateString('es-VE')}
                        </td>
                        <td className="py-2 px-3 font-black">
                          <span
                            className={
                              op.tipo === 'COMPRA'
                                ? 'text-[#556B3A] dark:text-[#B7C77A]'
                                : 'text-[#173F46] dark:text-[#9FD0D6]'
                            }
                          >
                            {op.tipo}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-bold">{fmtUsd(op.montoUsdt)}</td>
                        <td className="py-2 px-3 text-right">{fmtBs(op.tasaBs)}</td>
                        <td className="py-2 px-3 text-right font-bold">Bs. {fmtBs(op.montoUsdt * op.tasaBs)}</td>
                        <td className="py-2 px-3 text-[#5C6E5F] dark:text-[#A3B09A] truncate max-w-[140px]">{op.nota || '—'}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setOperaciones(guardarOperacionesFifo(operaciones.filter((x) => x.id !== op.id)))
                            }
                            aria-label="Eliminar operación"
                            className="p-1 text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#9E3B33] dark:hover:text-[#EB8B83]"
                          >
                            <IconEliminar className="w-3.5 h-3.5" />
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
