/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Calculadora de ISLR Venezuela — Tarifa N° 1 (Personas Naturales Residentes)
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  type DeductionRegimeSelection,
  type HousingDeductionType,
  OFFICIAL_FISCAL_PARAMETERS,
  evaluateIslrSimulation,
} from '../../services/islr';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
} from '../../components/ui/DesignSystem';
import {
  IconAjustes,
  IconCheckCirculo,
  IconChevronAbajo,
  IconDocumentos,
  IconEliminar,
  IconFavoritos,
  IconGraficos,
  IconImpresora,
  IconInfo,
  IconIslr,
  IconMas,
  IconMenos,
  IconReiniciar,
} from '../../components/brand/AManoIcons';

type MonedaEntrada = 'USD' | 'Bs';
type FrecuenciaIngreso = 'mensual' | 'anual';

interface EscenarioGuardado {
  id: string;
  nombre: string;
  fecha: string;
  ingresoMonto: number;
  moneda: MonedaEntrada;
  frecuencia: FrecuenciaIngreso;
  cargas: number;
  tasaBcv: number;
  impuestoPagarBs: number;
  impuestoPagarUsd: number | null;
  regimenActivo: 'single' | 'itemized';
  tasaEfectiva: number;
}

const STORAGE_ESCENARIOS_KEY = 'vzla_explora_islr_escenarios_v1';

const STEP_LABELS: Record<string, { titulo: string; refLegal: string }> = {
  'annual-net-enrichment': { titulo: 'Enriquecimiento neto anual', refLegal: 'Art. 4 LISLR' },
  'applied-deduction': { titulo: 'Menos: Desgravamen aplicado', refLegal: 'Art. 59 / 60' },
  'taxable-enrichment': { titulo: 'Enriquecimiento neto gravable', refLegal: 'Base imponible' },
  'tax-per-tariff': { titulo: 'Impuesto según Tarifa N° 1', refLegal: 'Art. 50 LISLR' },
  'applied-rebates': { titulo: 'Menos: Rebajas personales y familiares', refLegal: 'Art. 61 LISLR' },
  'fiscal-year-tax': { titulo: 'Impuesto del ejercicio', refLegal: 'Impuesto determinado' },
  'tax-credits': { titulo: 'Menos: Retenciones AR-C, anticipos y créditos', refLegal: 'Compensación' },
  'final-balance': { titulo: 'Saldo definitivo a pagar / crédito fiscal', refLegal: 'Liquidación SENIAT' },
};

function fmtBs(val: number): string {
  return `Bs. ${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtUsd(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return `US$ ${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtUt(val: number): string {
  return `${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} UT`;
}

function parseInputNum(raw: string): number {
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function leerEscenarios(): EscenarioGuardado[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_ESCENARIOS_KEY);
    return raw ? (JSON.parse(raw) as EscenarioGuardado[]) : [];
  } catch {
    return [];
  }
}

export const IslrCalculadoraView: React.FC = () => {
  const [frecuencia, setFrecuencia] = useState<FrecuenciaIngreso>('mensual');
  const [monedaIngreso, setMonedaIngreso] = useState<MonedaEntrada>('USD');
  const [montoIngresoStr, setMontoIngresoStr] = useState<string>('800');
  const [tasaBcvStr, setTasaBcvStr] = useState<string>('372.45');
  const [tasaBcvFuente, setTasaBcvFuente] = useState<string>('Referencia inicial');

  const [regimen, setRegimen] = useState<DeductionRegimeSelection>('auto');
  const [monedaDed, setMonedaDed] = useState<MonedaEntrada>('USD');
  const [educacionStr, setEducacionStr] = useState<string>('');
  const [hcmStr, setHcmStr] = useState<string>('');
  const [medicosStr, setMedicosStr] = useState<string>('');
  const [viviendaTipo, setViviendaTipo] = useState<HousingDeductionType>('none');
  const [viviendaStr, setViviendaStr] = useState<string>('');

  const [cargasFamiliares, setCargasFamiliares] = useState<number>(0);
  const [monedaCred, setMonedaCred] = useState<MonedaEntrada>('Bs');
  const [retencionesStr, setRetencionesStr] = useState<string>('');
  const [anticiposStr, setAnticiposStr] = useState<string>('');
  const [creditosPreviosStr, setCreditosPreviosStr] = useState<string>('');

  const [utPersonalizadaStr, setUtPersonalizadaStr] = useState<string>(
    String(OFFICIAL_FISCAL_PARAMETERS.utValueBs)
  );
  const [mostrarParams, setMostrarParams] = useState<boolean>(false);
  const [mostrarTarifa, setMostrarTarifa] = useState<boolean>(true);

  const [escenarios, setEscenarios] = useState<EscenarioGuardado[]>(() => leerEscenarios());
  const [nombreEscenario, setNombreEscenario] = useState<string>('');

  useEffect(() => {
    let cancelado = false;
    fetch('/api/servicios/bcv', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelado || !data) return;
        const usd =
          Number(data?.tasas?.USD?.tasa_bs) ||
          Number(data?.tasas?.USD?.valor) ||
          Number(data?.usd) ||
          Number(data?.rates?.USD) ||
          null;
        if (usd && Number.isFinite(usd) && usd > 0) {
          setTasaBcvStr(usd.toFixed(4));
          setTasaBcvFuente('Tasa oficial BCV en vivo');
        }
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, []);

  const tasaBcv = Math.max(0.01, parseInputNum(tasaBcvStr) || 372.45);
  const utValueBs = Math.max(0.01, parseInputNum(utPersonalizadaStr) || OFFICIAL_FISCAL_PARAMETERS.utValueBs);
  const hoyIso = new Date().toISOString().slice(0, 10);

  const ingresoBase = parseInputNum(montoIngresoStr);
  const ingresoAnual = frecuencia === 'mensual' ? ingresoBase * 12 : ingresoBase;

  const simulacion = useMemo(() => {
    const viviendaMonto = parseInputNum(viviendaStr);
    const housing =
      viviendaTipo === 'none'
        ? ({ type: 'none' } as const)
        : ({
            type: viviendaTipo,
            amount: viviendaMonto,
            currency: monedaDed,
            date: hoyIso,
            manualRateBs: monedaDed === 'USD' ? tasaBcv : undefined,
          } as const);

    return evaluateIslrSimulation({
      fiscalParameters: {
        ...OFFICIAL_FISCAL_PARAMETERS,
        utValueBs,
      },
      globalReferenceRateBs: tasaBcv,
      bcvRates: [{ date: hoyIso, rateBs: tasaBcv }],
      income: {
        amount: ingresoAnual,
        currency: monedaIngreso,
        date: hoyIso,
        manualRateBs: monedaIngreso === 'USD' ? tasaBcv : undefined,
      },
      dependentCount: cargasFamiliares,
      deductions: {
        regimeSelection: regimen,
        education: {
          amount: parseInputNum(educacionStr),
          currency: monedaDed,
          date: hoyIso,
          manualRateBs: monedaDed === 'USD' ? tasaBcv : undefined,
        },
        hcmInsurance: {
          amount: parseInputNum(hcmStr),
          currency: monedaDed,
          date: hoyIso,
          manualRateBs: monedaDed === 'USD' ? tasaBcv : undefined,
        },
        medicalServices: {
          amount: parseInputNum(medicosStr),
          currency: monedaDed,
          date: hoyIso,
          manualRateBs: monedaDed === 'USD' ? tasaBcv : undefined,
        },
        housing,
      },
      credits: {
        withholdings: {
          amount: parseInputNum(retencionesStr),
          currency: monedaCred,
          manualRateBs: monedaCred === 'USD' ? tasaBcv : undefined,
        },
        advances: {
          amount: parseInputNum(anticiposStr),
          currency: monedaCred,
          manualRateBs: monedaCred === 'USD' ? tasaBcv : undefined,
        },
        priorCredits: {
          amount: parseInputNum(creditosPreviosStr),
          currency: monedaCred,
          manualRateBs: monedaCred === 'USD' ? tasaBcv : undefined,
        },
      },
    });
  }, [
    utValueBs,
    tasaBcv,
    hoyIso,
    ingresoAnual,
    monedaIngreso,
    cargasFamiliares,
    regimen,
    monedaDed,
    educacionStr,
    hcmStr,
    medicosStr,
    viviendaTipo,
    viviendaStr,
    monedaCred,
    retencionesStr,
    anticiposStr,
    creditosPreviosStr,
  ]);

  const { result, breakdown, comparison } = simulacion;

  const guardarEscenario = () => {
    const label =
      nombreEscenario.trim() ||
      `${frecuencia === 'mensual' ? 'Mensual' : 'Anual'} ${monedaIngreso} ${ingresoBase.toLocaleString('es-VE')}`;
    const nuevo: EscenarioGuardado = {
      id: `islr-${Date.now()}`,
      nombre: label,
      fecha: new Date().toLocaleDateString('es-VE'),
      ingresoMonto: ingresoBase,
      moneda: monedaIngreso,
      frecuencia,
      cargas: cargasFamiliares,
      tasaBcv,
      impuestoPagarBs: result.taxPayableBs,
      impuestoPagarUsd: result.taxPayableUsd,
      regimenActivo: result.deductionRegime,
      tasaEfectiva: result.effectiveRatePercent,
    };
    const lista = [nuevo, ...escenarios].slice(0, 8);
    setEscenarios(lista);
    setNombreEscenario('');
    try {
      window.localStorage.setItem(STORAGE_ESCENARIOS_KEY, JSON.stringify(lista));
    } catch {}
  };

  const eliminarEscenario = (id: string) => {
    const lista = escenarios.filter((e) => e.id !== id);
    setEscenarios(lista);
    try {
      window.localStorage.setItem(STORAGE_ESCENARIOS_KEY, JSON.stringify(lista));
    } catch {}
  };

  const restaurarOficiales = () => {
    setUtPersonalizadaStr(String(OFFICIAL_FISCAL_PARAMETERS.utValueBs));
  };

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-black text-[#1456A0] dark:text-[#63A4FF]">
              <IconIslr className="w-4 h-4" />
              <span>ISLR Venezuela · Tarifa N° 1 (Personas Naturales Residentes)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Simulador de Declaración Definitiva de ISLR
            </h2>
            <p className="text-xs sm:text-sm text-[#334E68] dark:text-[#CBD5E1] max-w-3xl">
              Calcula tu enriquecimiento gravable, compara automáticamente el Desgravamen Único (774 UT) frente al Detallado (Art. 59), aplica rebajas familiares (Art. 61) y verifica la obligatoriedad de declarar (Art. 77).
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className={`${AMANO_BTN_SECONDARY} shrink-0 print:hidden`}
          >
            <IconImpresora className="w-4 h-4" />
            <span>Imprimir / PDF</span>
          </button>
        </div>

        <div className="pt-2.5 border-t border-[#E2E7EE] dark:border-[#233854] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
          <span>
            <strong className="text-[#102A43] dark:text-[#F5F7FA]">Unidad Tributaria:</strong> {fmtBs(utValueBs)} ({OFFICIAL_FISCAL_PARAMETERS.utReference.gazetteReference})
          </span>
          <span>
            <strong className="text-[#102A43] dark:text-[#F5F7FA]">Tasa BCV usada:</strong> Bs.{' '}
            {tasaBcv.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}/USD ({tasaBcvFuente})
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA IZQUIERDA */}
        <div className="lg:col-span-5 space-y-4">
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3.5`}>
            <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
              1. Ingresos y Tipo de Cambio BCV
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex rounded-xl border border-[#E2E7EE] dark:border-[#233854] p-0.5 bg-[#F1F3F6] dark:bg-[#0D1726]">
                {(['mensual', 'anual'] as const).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrecuencia(freq)}
                    className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition capitalize ${
                      frecuencia === freq
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white'
                        : 'text-[#334E68] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {freq === 'mensual' ? 'Mensual ×12' : 'Anual total'}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl border border-[#E2E7EE] dark:border-[#233854] p-0.5 bg-[#F1F3F6] dark:bg-[#0D1726]">
                {(['USD', 'Bs'] as const).map((mon) => (
                  <button
                    key={mon}
                    type="button"
                    onClick={() => setMonedaIngreso(mon)}
                    className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition ${
                      monedaIngreso === mon
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white'
                        : 'text-[#334E68] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {mon === 'USD' ? 'US$ (BCV)' : 'Bolívares (Bs.)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">
                  Ingreso {frecuencia === 'mensual' ? 'mensual promedio' : 'anual neto'} ({monedaIngreso})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={montoIngresoStr}
                  onChange={(e) => setMontoIngresoStr(e.target.value)}
                  placeholder="0,00"
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">Tasa BCV (Bs./USD)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={tasaBcvStr}
                  onChange={(e) => {
                    setTasaBcvStr(e.target.value);
                    setTasaBcvFuente('Manual');
                  }}
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
              </label>
            </div>

            <div className={`${AMANO_SUBCARD_CLASS} p-3 text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums`}>
              <span className="text-[#627D98] dark:text-[#8EA4BE]">Enriquecimiento neto anual estimado:</span>
              <span className="font-black text-[#1456A0] dark:text-[#63A4FF]">
                {fmtBs(result.annualNetEnrichmentBs)} ({fmtUt(result.annualNetEnrichmentUt)})
              </span>
            </div>
          </section>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3.5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                2. Desgravámenes (Art. 59 y 60)
              </h3>
              <select
                aria-label="Moneda de gastos deducibles"
                value={monedaDed}
                onChange={(e) => setMonedaDed(e.target.value as MonedaEntrada)}
                className="min-h-[34px] px-2.5 rounded-lg border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]"
              >
                <option value="USD">En USD</option>
                <option value="Bs">En Bs.</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E2E7EE] dark:border-[#233854] p-0.5 bg-[#F1F3F6] dark:bg-[#0D1726]">
              {(
                [
                  { id: 'auto', label: 'Automático' },
                  { id: 'single', label: 'Único (774 UT)' },
                  { id: 'itemized', label: 'Detallado' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRegimen(opt.id)}
                  className={`min-h-[38px] px-2 rounded-lg text-[11px] sm:text-xs font-bold transition ${
                    regimen === opt.id
                      ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white'
                      : 'text-[#334E68] dark:text-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {regimen !== 'single' && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">Educación (sin tope)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={educacionStr}
                      onChange={(e) => setEducacionStr(e.target.value)}
                      placeholder="0,00"
                      className={`${AMANO_INPUT_CLASS} tabular-nums`}
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">Primas seguro HCM</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={hcmStr}
                      onChange={(e) => setHcmStr(e.target.value)}
                      placeholder="0,00"
                      className={`${AMANO_INPUT_CLASS} tabular-nums`}
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">
                    Servicios médicos, odontológicos y hospitalización
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={medicosStr}
                    onChange={(e) => setMedicosStr(e.target.value)}
                    placeholder="0,00"
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">Vivienda principal</span>
                    <select
                      value={viviendaTipo}
                      onChange={(e) => setViviendaTipo(e.target.value as HousingDeductionType)}
                      className={AMANO_INPUT_CLASS}
                    >
                      <option value="none">Sin gasto de vivienda</option>
                      <option value="rent">Alquiler (tope 800 UT)</option>
                      <option value="mortgage-interest">Intereses hipotecarios (tope 1.000 UT)</option>
                    </select>
                  </label>

                  {viviendaTipo !== 'none' && (
                    <label className="block space-y-1 text-xs">
                      <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">Monto anual vivienda ({monedaDed})</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={viviendaStr}
                        onChange={(e) => setViviendaStr(e.target.value)}
                        placeholder="0,00"
                        className={`${AMANO_INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#1456A0]/8 dark:bg-[#3979C9]/18 border border-[#1456A0]/25 text-xs space-y-1 tabular-nums">
              <div className="flex items-center justify-between gap-2 font-black text-[#1456A0] dark:text-[#F5F7FA]">
                <span className="inline-flex items-center gap-1.5">
                  <IconDocumentos className="w-3.5 h-3.5" />
                  Régimen aplicado: {result.deductionRegime === 'single' ? 'Desgravamen Único' : 'Desgravamen Detallado'}
                </span>
                <span>{fmtUt(result.appliedDeductionUt)}</span>
              </div>
              <div className="text-[11px] text-[#334E68] dark:text-[#CBD5E1]">
                Único: {fmtBs(comparison.singleResult.appliedDeductionBs)} vs. Detallado:{' '}
                {fmtBs(comparison.itemizedResult.appliedDeductionBs)}
                {comparison.savingsBs > 0 && (
                  <strong className="text-[#1456A0] dark:text-[#63A4FF]">
                    {' '}
                    · Ahorras {fmtBs(comparison.savingsBs)} con el régimen óptimo.
                  </strong>
                )}
              </div>
            </div>
          </section>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3.5`}>
            <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
              3. Cargas Familiares y Retenciones (AR-C)
            </h3>

            <div className={`${AMANO_SUBCARD_CLASS} flex items-center justify-between gap-3 p-3`}>
              <div>
                <div className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]">Cargas familiares (Art. 61)</div>
                <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                  10 UT por titular + 10 UT por cónyuge, ascendientes o descendientes
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar carga familiar"
                  onClick={() => setCargasFamiliares((c) => Math.max(0, c - 1))}
                  className="w-9 h-9 rounded-lg border border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A] hover:border-[#1456A0] flex items-center justify-center"
                >
                  <IconMenos className="w-4 h-4" />
                </button>
                <span className="w-7 text-center font-black text-sm tabular-nums text-[#1456A0] dark:text-[#63A4FF]">
                  {cargasFamiliares}
                </span>
                <button
                  type="button"
                  aria-label="Sumar carga familiar"
                  onClick={() => setCargasFamiliares((c) => Math.min(50, c + 1))}
                  className="w-9 h-9 rounded-lg border border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A] hover:border-[#1456A0] flex items-center justify-center"
                >
                  <IconMas className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-bold text-[#334E68] dark:text-[#CBD5E1]">Retenciones y créditos</span>
              <select
                aria-label="Moneda de créditos y retenciones"
                value={monedaCred}
                onChange={(e) => setMonedaCred(e.target.value as MonedaEntrada)}
                className="min-h-[34px] px-2.5 rounded-lg border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]"
              >
                <option value="Bs">En Bs.</option>
                <option value="USD">En USD</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#627D98] dark:text-[#8EA4BE]">Retenciones AR-C</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={retencionesStr}
                  onChange={(e) => setRetencionesStr(e.target.value)}
                  placeholder="0,00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#627D98] dark:text-[#8EA4BE]">Anticipos pagados</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={anticiposStr}
                  onChange={(e) => setAnticiposStr(e.target.value)}
                  placeholder="0,00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#627D98] dark:text-[#8EA4BE]">Créditos previos</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={creditosPreviosStr}
                  onChange={(e) => setCreditosPreviosStr(e.target.value)}
                  placeholder="0,00"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
            </div>
          </section>

          <section className={`${AMANO_CARD_CLASS} overflow-hidden print:hidden`}>
            <button
              type="button"
              onClick={() => setMostrarParams((v) => !v)}
              className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-2 hover:bg-[#F1F3F6]/60 dark:hover:bg-[#1B2F4A]/50 transition"
            >
              <span className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] inline-flex items-center gap-2">
                <IconAjustes className="w-4 h-4" />
                <span>Ajustar Unidad Tributaria (UT oficial: Bs. {OFFICIAL_FISCAL_PARAMETERS.utValueBs})</span>
              </span>
              <IconChevronAbajo className={`w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] transition-transform ${mostrarParams ? 'rotate-180' : ''}`} />
            </button>
            {mostrarParams && (
              <div className="px-5 pb-4 pt-2 border-t border-[#E2E7EE] dark:border-[#233854] flex items-end gap-2.5">
                <label className="flex-1 space-y-1 text-xs">
                  <span className="font-bold text-[#334E68] dark:text-[#CBD5E1]">Valor de la Unidad Tributaria (Bs.)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={utPersonalizadaStr}
                    onChange={(e) => setUtPersonalizadaStr(e.target.value)}
                    className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                  />
                </label>
                <button type="button" onClick={restaurarOficiales} className={AMANO_BTN_SECONDARY}>
                  <IconReiniciar className="w-3.5 h-3.5" />
                  <span>Oficial</span>
                </button>
              </div>
            )}
          </section>
        </div>

        {/* COLUMNA DERECHA */}
        <div className="lg:col-span-7 space-y-4">
          <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                result.filingObligation.isMandatory
                  ? 'bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border-[#F5C928]/45 text-[#102A43] dark:text-[#F5F7FA]'
                  : 'bg-[#1456A0]/8 dark:bg-[#3979C9]/18 border-[#1456A0]/25 dark:border-[#63A4FF]/30 text-[#102A43] dark:text-[#F5F7FA]'
              }`}
            >
              {result.filingObligation.isMandatory ? (
                <IconInfo className="w-4 h-4 amano-icon-mono text-[#1456A0] dark:text-[#F5C928] shrink-0 mt-0.5" />
              ) : (
                <IconCheckCirculo className="w-4 h-4 shrink-0 mt-0.5 text-[#1456A0] dark:text-[#63A4FF]" />
              )}
              <div className="tabular-nums">
                <strong className="block">
                  {result.filingObligation.isMandatory
                    ? 'Obligado a presentar declaración definitiva de ISLR (Art. 77 LISLR)'
                    : 'Por debajo del umbral obligatorio de declaración (Art. 77 LISLR)'}
                </strong>
                <span className="opacity-90">
                  Enriquecimiento neto: {fmtUt(result.annualNetEnrichmentUt)} (umbral legal: 1.000,00 UT o 1.500,00 UT de ingresos brutos).
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 tabular-nums">
              <div className="sm:col-span-2 space-y-1">
                <div className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
                  {result.outcome === 'tax-payable'
                    ? 'Impuesto definitivo estimado a pagar'
                    : result.outcome === 'tax-credit'
                    ? 'Crédito fiscal a favor del contribuyente'
                    : 'Saldo definitivo estimado'}
                </div>
                <div
                  className={`text-3xl sm:text-4xl font-black tracking-tight ${
                    result.outcome === 'tax-payable'
                      ? 'text-[#1456A0] dark:text-[#63A4FF]'
                      : result.outcome === 'tax-credit'
                      ? 'text-[#1456A0] dark:text-[#F5C928]'
                      : 'text-[#102A43] dark:text-[#F5F7FA]'
                  }`}
                >
                  {result.outcome === 'tax-credit'
                    ? fmtBs(result.taxCreditBs)
                    : fmtBs(result.taxPayableBs)}
                </div>
                <div className="text-xs text-[#334E68] dark:text-[#CBD5E1] flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Ref. BCV:{' '}
                    <strong className="text-[#102A43] dark:text-[#F5F7FA]">
                      {result.outcome === 'tax-credit'
                        ? fmtUsd(result.taxCreditUsd)
                        : fmtUsd(result.taxPayableUsd)}
                    </strong>
                  </span>
                  <span>
                    En UT:{' '}
                    <strong className="text-[#102A43] dark:text-[#F5F7FA]">
                      {result.outcome === 'tax-credit'
                        ? fmtUt(result.taxCreditUt)
                        : fmtUt(result.taxPayableUt)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1.5 text-xs`}>
                <div className="flex items-center justify-between">
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">Tasa efectiva</span>
                  <strong className="text-[#1456A0] dark:text-[#63A4FF]">{result.effectiveRatePercent.toFixed(2)}%</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">Tasa marginal</span>
                  <strong className="text-[#102A43] dark:text-[#F5F7FA]">{result.marginalRatePercent.toFixed(0)}%</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#627D98] dark:text-[#8EA4BE]">Tramo Tarifa N° 1</span>
                  <strong className="text-[#102A43] dark:text-[#F5F7FA]">
                    {result.matchedBracket ? `Tramo ${result.matchedBracket.id}` : 'Exento'}
                  </strong>
                </div>
              </div>
            </div>

            {breakdown.rates.nextBracketMargin && (
              <div className="text-xs text-[#334E68] dark:text-[#CBD5E1] flex items-center gap-1.5 pt-1 tabular-nums">
                <IconGraficos className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF] shrink-0" />
                <span>
                  Margen hasta el tramo {breakdown.rates.nextBracketMargin.nextBracketId} ({breakdown.rates.nextBracketMargin.nextBracketRatePercent}%):{' '}
                  <strong>{fmtUt(breakdown.rates.nextBracketMargin.remainingUt)}</strong> (
                  {fmtBs(breakdown.rates.nextBracketMargin.remainingBs)}).
                </span>
              </div>
            )}
          </section>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
            <div className="flex items-center gap-2">
              <IconDocumentos className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              <h3 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA]">
                Liquidación Paso a Paso (8 Pasos SENIAT)
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#E2E7EE] dark:border-[#233854] text-[11px] text-[#627D98] dark:text-[#8EA4BE] uppercase">
                  <tr>
                    <th className="py-2 pr-2 font-bold">Concepto</th>
                    <th className="py-2 px-2 font-bold text-right">UT</th>
                    <th className="py-2 px-2 font-bold text-right">Bolívares (Bs.)</th>
                    <th className="py-2 pl-2 font-bold text-right">USD Ref.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EE]/70 dark:divide-[#233854] tabular-nums">
                  {breakdown.steps.map((step) => {
                    const meta = STEP_LABELS[step.id] || { titulo: step.id, refLegal: '' };
                    const esFinal = step.stepNumber === 8;
                    return (
                      <tr
                        key={step.id}
                        className={
                          esFinal
                            ? 'bg-[#1456A0]/10 dark:bg-[#3979C9]/20 font-black text-[#102A43] dark:text-[#F5F7FA]'
                            : 'hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A]/50'
                        }
                      >
                        <td className="py-2.5 pr-2">
                          <div className={esFinal ? 'font-black text-[#1456A0] dark:text-[#63A4FF]' : 'font-bold text-[#102A43] dark:text-[#F5F7FA]'}>
                            {step.stepNumber}. {meta.titulo}
                          </div>
                          <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] font-normal">{meta.refLegal}</div>
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          {step.isSubtraction ? '− ' : ''}
                          {step.amountUt.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          {step.isSubtraction ? '− ' : ''}
                          {fmtBs(step.amountBs)}
                        </td>
                        <td className="py-2.5 pl-2 text-right whitespace-nowrap text-[#334E68] dark:text-[#CBD5E1]">
                          {fmtUsd(step.amountUsd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`${AMANO_CARD_CLASS} overflow-hidden`}>
            <button
              type="button"
              onClick={() => setMostrarTarifa((v) => !v)}
              className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-2 hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A]/50 transition"
            >
              <span className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                Tabla Progresiva — Tarifa N° 1 (Art. 50 LISLR)
              </span>
              <IconChevronAbajo className={`w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] transition-transform ${mostrarTarifa ? 'rotate-180' : ''}`} />
            </button>
            {mostrarTarifa && (
              <div className="px-5 pb-4 overflow-x-auto border-t border-[#E2E7EE] dark:border-[#233854]">
                <table className="w-full text-xs text-left mt-2">
                  <thead className="border-b border-[#E2E7EE] dark:border-[#233854] text-[11px] text-[#627D98] dark:text-[#8EA4BE] uppercase">
                    <tr>
                      <th className="py-2 pr-2 font-bold">Tramo</th>
                      <th className="py-2 px-2 font-bold">Rango en UT</th>
                      <th className="py-2 px-2 font-bold text-right">Alícuota</th>
                      <th className="py-2 pl-2 font-bold text-right">Sustraendo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E7EE]/70 dark:divide-[#233854] tabular-nums">
                    {breakdown.brackets.map((b) => (
                      <tr
                        key={b.id}
                        className={
                          b.isActive
                            ? 'bg-[#1456A0]/12 dark:bg-[#3979C9]/22 font-black text-[#1456A0] dark:text-[#63A4FF]'
                            : 'text-[#334E68] dark:text-[#CBD5E1]'
                        }
                      >
                        <td className="py-2 pr-2">
                          Tramo {b.id}
                          {b.isActive && <span className="ml-1.5 text-[10px]">(Activo)</span>}
                        </td>
                        <td className="py-2 px-2">
                          {b.upperBoundUt !== null
                            ? `${b.lowerBoundUt.toLocaleString('es-VE')} a ${b.upperBoundUt.toLocaleString('es-VE')} UT`
                            : `Más de ${b.lowerBoundUt.toLocaleString('es-VE')} UT`}
                        </td>
                        <td className="py-2 px-2 text-right">{b.ratePercent}%</td>
                        <td className="py-2 pl-2 text-right">{b.subtrahendUt.toLocaleString('es-VE')} UT</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3 print:hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                Escenarios Guardados en tu Dispositivo
              </h3>
              <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">100% local · Sin envío de datos fiscales</span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={nombreEscenario}
                onChange={(e) => setNombreEscenario(e.target.value)}
                placeholder="Nombre del escenario (ej. Freelance 2026 con HCM)"
                className={AMANO_INPUT_CLASS}
              />
              <button type="button" onClick={guardarEscenario} className={`${AMANO_BTN_PRIMARY} shrink-0`}>
                <IconFavoritos className="w-4 h-4" />
                <span>Guardar</span>
              </button>
            </div>

            {escenarios.length > 0 && (
              <div className="divide-y divide-[#E2E7EE]/70 dark:divide-[#233854] text-xs tabular-nums">
                {escenarios.map((esc) => (
                  <div key={esc.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[#102A43] dark:text-[#F5F7FA] truncate">{esc.nombre}</div>
                      <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                        {esc.fecha} · {esc.regimenActivo === 'single' ? 'Único' : 'Detallado'} · Tasa ef.{' '}
                        {esc.tasaEfectiva.toFixed(2)}%
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-black text-[#1456A0] dark:text-[#63A4FF]">{fmtBs(esc.impuestoPagarBs)}</div>
                        <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">{fmtUsd(esc.impuestoPagarUsd)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => eliminarEscenario(esc.id)}
                        aria-label={`Eliminar ${esc.nombre}`}
                        className="p-1.5 rounded-lg text-[#627D98] dark:text-[#8EA4BE] hover:text-[#B91C2E] dark:hover:text-[#E34A59]"
                      >
                        <IconEliminar className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] px-1 leading-relaxed">
            Simulador informativo de ISLR Venezuela (Tarifa N° 1, Decreto con Rango, Valor y Fuerza de Ley de ISLR G.O. Ext. N° 6.210). No sustituye la declaración oficial en el portal del SENIAT. Motor basado en <code>@carlosreyesdev/islr-engine</code> (MIT).
          </p>
        </div>
      </div>
    </div>
  );
};
