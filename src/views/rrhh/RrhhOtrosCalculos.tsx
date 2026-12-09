/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sección 8 — Otros Cálculos Laborales de Venezuela.
 * Permite acceder a cálculos adicionales contemplados en la legislación venezolana:
 * - Seguridad Social y Parafiscales (IVSS, RPE, FAOV, INCES, Ley de Pensiones 9%)
 * - Indemnizaciones Especiales (Art. 92, Art. 83 Contrato Determinado, Art. 142.f < 3 meses)
 * - Permisos, Reposos, Maternidad y Paternidad (Arts. 335–339 LOTTT, Art. 9 LSS, LOPCYMAT)
 * - Cestaticket Socialista y prorrateo por inasistencias
 * - Verificador Independiente de Auditoría Legal (Doble Motor: Motor Principal vs Independiente)
 * - Marco Jurídico Venezolano vigente (LOTTT, LSS, FAOV, INCES, Pensiones)
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  EmpresaConfig,
  MotivoEgreso,
  ParametroLegalItem,
  Trabajador,
} from '../../rrhh/types';
import {
  calcularAntiguedad,
  calcularLiquidacion,
  calcularPrestacionesSociales,
  calcularSalarios,
  calcularSeguridadSocial,
  calcularUtilidades,
  calcularVacaciones,
  esFechaISOValida,
  ETIQUETA_MOTIVO_EGRESO,
} from '../../rrhh/calculationEngine';
import { ejecutarComparadorAuditoriaLegal } from '../../rrhh/independentAuditEngine';
import {
  calcularCestaticketSocialista,
  calcularIndemnizacionEspecial,
  calcularPermisoOReposo,
  TipoIndemnizacionEspecial,
  TipoPermisoCalculo,
} from '../../rrhh/extraCalculators';
import { MARCO_LEGAL_VENEZUELA } from '../../rrhh/legalFramework';
import {
  formatearNumeroVenezolano,
  parsearMontoVenezolano,
} from '../../rrhh/venezuelanNumberFormat';
import {
  ContextoTrabajadorCalculo,
  TipoCalculadoraId,
} from '../../services/rrhhSessionStore';
import {
  csvInformeComparadorLegal,
  formatMonto,
  pdfInformeComparadorLegal,
  VistaPreviaDocumento,
} from '../../services/rrhhDocumentsService';
import { MontoVenezolanoInput } from '../../components/ui/MontoVenezolanoInput';
import { RrhhResultadoView } from './RrhhResultadoView';

type SubCalculoExtra =
  | 'seguridad_social'
  | 'indemnizaciones'
  | 'permisos_reposos'
  | 'cestaticket'
  | 'auditoria_independiente'
  | 'marco_legal';

interface Props {
  contexto: ContextoTrabajadorCalculo;
  onActualizarContexto: (cambios: Partial<ContextoTrabajadorCalculo>) => void;
  trabajador: Trabajador;
  empresa: EmpresaConfig;
  parametros: ParametroLegalItem[];
  fechaCorteEfectiva: string;
  onAbrirVistaPrevia: (doc: VistaPreviaDocumento) => void;
  onGuardarCalculo: (resumen: {
    tipo_calculo: TipoCalculadoraId;
    etiqueta_calculo: string;
    total_referencial: number;
    resumen_corto: string;
  }) => void;
  onVolverCalculadores: () => void;
  onModificarDatos: () => void;
  onNuevoCalculo: () => void;
}

const SUBTABS: Array<{ id: SubCalculoExtra; label: string }> = [
  { id: 'seguridad_social', label: 'Seguridad social y retenciones' },
  { id: 'indemnizaciones', label: 'Indemnizaciones especiales' },
  { id: 'permisos_reposos', label: 'Permisos, reposos y maternidad' },
  { id: 'cestaticket', label: 'Cestaticket Socialista' },
  { id: 'auditoria_independiente', label: 'Verificador independiente' },
  { id: 'marco_legal', label: 'Marco jurídico' },
];

export const RrhhOtrosCalculos: React.FC<Props> = ({
  contexto,
  onActualizarContexto,
  trabajador,
  empresa,
  parametros,
  fechaCorteEfectiva,
  onAbrirVistaPrevia,
  onGuardarCalculo,
  onVolverCalculadores,
  onModificarDatos,
  onNuevoCalculo,
}) => {
  const resultadoRef = useRef<HTMLElement | null>(null);
  const irAResultado = () => {
    resultadoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const [subtab, setSubtab] = useState<SubCalculoExtra>('seguridad_social');
  const [lunesMes, setLunesMes] = useState<number>(4);
  const [tipoIndem, setTipoIndem] = useState<TipoIndemnizacionEspecial>('contrato_tiempo_determinado_art_83');
  const [fechaVencContrato, setFechaVencContrato] = useState<string>('2027-06-30');
  const [tipoPermiso, setTipoPermiso] = useState<TipoPermisoCalculo>('maternidad');
  const [fechaInicioPermiso, setFechaInicioPermiso] = useState<string>(fechaCorteEfectiva);
  const [diasReposo, setDiasReposo] = useState<string>('15');
  const [diasInasCesta, setDiasInasCesta] = useState<string>('0');
  const [motivoAuditoria, setMotivoAuditoria] = useState<MotivoEgreso>('renuncia_voluntaria');

  const nombreCompleto = `${trabajador.nombres} ${trabajador.apellidos}`.trim();
  const cedulaFmt = trabajador.cedula ? `${trabajador.nacionalidad}-${trabajador.cedula}` : 'No indicada';
  const fechaEgresoReal = esFechaISOValida(contexto.fecha_egreso) ? contexto.fecha_egreso : null;
  const tasaBcvNumerica = parsearMontoVenezolano(contexto.tasa_cambio_bcv) || 45;

  const antiguedad = useMemo(
    () => calcularAntiguedad(trabajador.fecha_ingreso, fechaCorteEfectiva),
    [trabajador.fecha_ingreso, fechaCorteEfectiva]
  );
  const salarios = useMemo(
    () => calcularSalarios(trabajador, parametros, empresa, fechaCorteEfectiva),
    [trabajador, parametros, empresa, fechaCorteEfectiva]
  );

  // 1. Seguridad Social
  const calcSS = useMemo(() => {
    if (subtab !== 'seguridad_social') return null;
    return calcularSeguridadSocial(trabajador, parametros, empresa, 5, fechaCorteEfectiva, lunesMes);
  }, [subtab, trabajador, parametros, empresa, fechaCorteEfectiva, lunesMes]);

  // 2. Indemnizaciones especiales
  const calcIndem = useMemo(() => {
    if (subtab !== 'indemnizaciones') return null;
    return calcularIndemnizacionEspecial(
      trabajador,
      parametros,
      empresa,
      tipoIndem,
      fechaCorteEfectiva,
      fechaVencContrato
    );
  }, [subtab, trabajador, parametros, empresa, tipoIndem, fechaCorteEfectiva, fechaVencContrato]);

  // 3. Permisos, reposos, maternidad y paternidad
  const calcPermiso = useMemo(() => {
    if (subtab !== 'permisos_reposos') return null;
    return calcularPermisoOReposo(
      trabajador,
      parametros,
      empresa,
      tipoPermiso,
      fechaInicioPermiso,
      Number(diasReposo) || 1
    );
  }, [subtab, trabajador, parametros, empresa, tipoPermiso, fechaInicioPermiso, diasReposo]);

  // 4. Cestaticket
  const calcCesta = useMemo(() => {
    if (subtab !== 'cestaticket') return null;
    const montoCesta =
      parsearMontoVenezolano(contexto.cestaticket_mensual) ||
      (contexto.moneda === 'USD' ? 40 : 40 * tasaBcvNumerica);
    return calcularCestaticketSocialista(
      montoCesta,
      contexto.moneda,
      tasaBcvNumerica,
      Number(diasInasCesta) || 0,
      2
    );
  }, [subtab, contexto.cestaticket_mensual, contexto.moneda, tasaBcvNumerica, diasInasCesta]);

  // 5. Verificador Independiente de Auditoría Legal
  const informeComparador = useMemo(() => {
    if (subtab !== 'auditoria_independiente') return null;
    const anio = Number(fechaCorteEfectiva.slice(0, 4)) || new Date().getFullYear();
    const inputLiq = { fecha_egreso: fechaCorteEfectiva, motivo_terminacion: motivoAuditoria };
    const prestaciones = calcularPrestacionesSociales(trabajador, parametros, empresa, fechaCorteEfectiva);
    const vacaciones = calcularVacaciones(trabajador, parametros, empresa, fechaCorteEfectiva);
    const utilidades = calcularUtilidades(trabajador, parametros, empresa, fechaCorteEfectiva, anio);
    const liquidacion = calcularLiquidacion(trabajador, parametros, empresa, inputLiq);
    return ejecutarComparadorAuditoriaLegal({
      trabajador,
      parametros,
      empresa,
      fechaCorteISO: fechaCorteEfectiva,
      motivoEgreso: motivoAuditoria,
      inputLiquidacion: inputLiq,
      motorPrincipal: { prestaciones, vacaciones, utilidades, liquidacion },
    });
  }, [subtab, trabajador, parametros, empresa, fechaCorteEfectiva, motivoAuditoria]);

  return (
    <div className="space-y-5">
      {/* Selector segmentado de otros cálculos laborales */}
      <div className="bg-slate-100 p-1 rounded-xl flex flex-wrap gap-1 print:hidden">
        {SUBTABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubtab(t.id)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              subtab === t.id
                ? 'bg-white text-[#00277A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. SEGURIDAD SOCIAL Y RETENCIONES */}
      {subtab === 'seguridad_social' && calcSS && (
        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Lunes del mes (IVSS/RPE)</span>
                <select
                  value={lunesMes}
                  onChange={(e) => setLunesMes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value={4}>4 lunes</option>
                  <option value={5}>5 lunes</option>
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Nivel de riesgo IVSS</span>
                <select
                  value={contexto.nivel_riesgo_ivss}
                  onChange={(e) =>
                    onActualizarContexto({ nivel_riesgo_ivss: e.target.value as 'minimo' | 'medio' | 'maximo' })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value="minimo">Riesgo mínimo (9% patrono)</option>
                  <option value="medio">Riesgo medio (10% patrono)</option>
                  <option value="maximo">Riesgo máximo (11% patrono)</option>
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Tasa de cambio BCV referencial (Bs./US$)</span>
                <MontoVenezolanoInput
                  value={contexto.tasa_cambio_bcv}
                  onChange={(val) => onActualizarContexto({ tasa_cambio_bcv: val })}
                  placeholder="Ej. 45,00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 py-2">
                <input
                  type="checkbox"
                  checked={contexto.es_emprendimiento_rne}
                  onChange={(e) => onActualizarContexto({ es_emprendimiento_rne: e.target.checked })}
                  className="rounded border-slate-300 text-[#00277A]"
                />
                Exonerado Ley Pensiones (RNE)
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={irAResultado}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Calculator className="w-3.5 h-3.5 text-[#F8D800]" />
                Calcular seguridad social
              </button>
            </div>
          </section>

          <RrhhResultadoView
            resultadoRef={resultadoRef}
            resultado={{
              titulo: 'Seguridad Social, Retenciones del Trabajador y Aportes Patronales',
              subtitulo: `IVSS (riesgo ${calcSS.nivel_riesgo_ivss}) · RPE · FAOV · INCES · Ley de Pensiones (9%)`,
              nombre_archivo_base: 'Seguridad_Social_y_Retenciones_VE',
              moneda: calcSS.moneda,
              trabajador_nombre: nombreCompleto,
              trabajador_cedula: cedulaFmt,
              fecha_ingreso: trabajador.fecha_ingreso,
              fecha_egreso: fechaEgresoReal,
              fecha_corte: fechaCorteEfectiva,
              fecha_corte_o_egreso: fechaCorteEfectiva,
              es_egreso: Boolean(fechaEgresoReal),
              antiguedad: antiguedad.texto,
              salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes`,
              base_salarial_utilizada: `Integral FAOV: ${formatMonto(salarios.salario_integral_mensual, salarios.moneda)}/mes`,
              periodo_calculado: `Mensual (${calcSS.lunes_mes} lunes)`,
              dias_considerados: '30 días / mes',
              total_etiqueta: 'Total retenciones mensuales del trabajador',
              total_general: calcSS.total_retencion_trabajador,
              subtotales: [
                {
                  etiqueta: 'Retenciones del trabajador',
                  valor: formatMonto(calcSS.total_retencion_trabajador, calcSS.moneda),
                },
                {
                  etiqueta: 'Aportes patronales estimados',
                  valor: formatMonto(calcSS.total_aporte_patronal, calcSS.moneda),
                },
                {
                  etiqueta: 'Carga parafiscal total',
                  valor: formatMonto(calcSS.carga_parafiscal_total, calcSS.moneda),
                },
              ],
              desglose: calcSS.obligaciones.flatMap((o) => [
                {
                  concepto: `${o.organismo} — Retención trabajador (${o.alicuota_trabajador_pct}%)`,
                  cantidad: o.tope_aplicado,
                  base_aplicada: formatMonto(o.base_monto, calcSS.moneda),
                  formula: o.formula,
                  monto: o.retencion_trabajador,
                  fundamento_legal: o.fundamento_legal,
                  naturaleza: 'deduccion' as const,
                },
                {
                  concepto: `${o.organismo} — Aporte patronal (${o.alicuota_patrono_pct}%${o.exonerado ? ' · Exonerado' : ''})`,
                  cantidad: o.periodicidad,
                  base_aplicada: formatMonto(o.base_monto, calcSS.moneda),
                  formula: o.formula,
                  monto: o.aporte_patrono,
                  fundamento_legal: o.fundamento_legal,
                  naturaleza: 'informativo' as const,
                },
              ]),
              advertencias: calcSS.advertencias,
            }}
            empresaRef={empresa}
            onAbrirVistaPrevia={onAbrirVistaPrevia}
            onVolverCalculadores={onVolverCalculadores}
            onModificarDatos={onModificarDatos}
            onNuevoCalculo={onNuevoCalculo}
            onGuardarCalculo={() =>
              onGuardarCalculo({
                tipo_calculo: 'otros',
                etiqueta_calculo: 'Seguridad Social y Parafiscales',
                total_referencial: calcSS.total_retencion_trabajador,
                resumen_corto: `Ret. trab. ${formatMonto(calcSS.total_retencion_trabajador, calcSS.moneda)} · Patrono ${formatMonto(calcSS.total_aporte_patronal, calcSS.moneda)}`,
              })
            }
          />
        </div>
      )}

      {/* 2. INDEMNIZACIONES ESPECIALES */}
      {subtab === 'indemnizaciones' && calcIndem && (
        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Supuesto legal de indemnización</span>
                <select
                  value={tipoIndem}
                  onChange={(e) => setTipoIndem(e.target.value as TipoIndemnizacionEspecial)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value="contrato_tiempo_determinado_art_83">
                    Ruptura anticipada contrato a tiempo determinado (Art. 83 LOTTT)
                  </option>
                  <option value="despido_injustificado_art_92">
                    Indemnización despido injustificado / retiro justificado (Art. 92 LOTTT)
                  </option>
                  <option value="relacion_menor_tres_meses_art_142f">
                    Relación laboral menor a 3 meses (Art. 142 literal f LOTTT)
                  </option>
                </select>
              </label>

              {tipoIndem === 'contrato_tiempo_determinado_art_83' && (
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Fecha de vencimiento pactada del contrato</span>
                  <input
                    type="date"
                    value={fechaVencContrato}
                    onChange={(e) => setFechaVencContrato(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs tabular-nums"
                  />
                </label>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={irAResultado}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Calculator className="w-3.5 h-3.5 text-[#F8D800]" />
                Calcular indemnización
              </button>
            </div>
          </section>

          <RrhhResultadoView
            resultadoRef={resultadoRef}
            resultado={{
              titulo: calcIndem.titulo,
              subtitulo: 'Cálculo legal de indemnización especial conforme a la LOTTT',
              nombre_archivo_base: 'Indemnizacion_Especial_LOTTT',
              moneda: calcIndem.moneda,
              trabajador_nombre: nombreCompleto,
              trabajador_cedula: cedulaFmt,
              fecha_ingreso: trabajador.fecha_ingreso,
              fecha_egreso: fechaCorteEfectiva,
              fecha_corte: fechaCorteEfectiva,
              fecha_corte_o_egreso: fechaCorteEfectiva,
              es_egreso: true,
              antiguedad: antiguedad.texto,
              salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes`,
              base_salarial_utilizada: calcIndem.base_calculo,
              periodo_calculado: `${trabajador.fecha_ingreso} → ${fechaCorteEfectiva}`,
              dias_considerados: calcIndem.dias_o_meses_considerados,
              total_etiqueta: 'Total indemnización calculada',
              total_general: calcIndem.monto_total,
              desglose: calcIndem.desglose,
              advertencias: calcIndem.advertencias,
            }}
            empresaRef={empresa}
            onAbrirVistaPrevia={onAbrirVistaPrevia}
            onVolverCalculadores={onVolverCalculadores}
            onModificarDatos={onModificarDatos}
            onNuevoCalculo={onNuevoCalculo}
            onGuardarCalculo={() =>
              onGuardarCalculo({
                tipo_calculo: 'otros',
                etiqueta_calculo: calcIndem.titulo,
                total_referencial: calcIndem.monto_total,
                resumen_corto: calcIndem.dias_o_meses_considerados,
              })
            }
          />
        </div>
      )}

      {/* 3. PERMISOS, REPOSOS, MATERNIDAD Y PATERNIDAD */}
      {subtab === 'permisos_reposos' && calcPermiso && (
        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Tipo de permiso o reposo</span>
                <select
                  value={tipoPermiso}
                  onChange={(e) => setTipoPermiso(e.target.value as TipoPermisoCalculo)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value="maternidad">Maternidad (6 + 20 semanas · Art. 336 LOTTT)</option>
                  <option value="paternidad">Paternidad (14 días continuos · Art. 339 LOTTT)</option>
                  <option value="reposo_enfermedad_comun">Reposo médico común (Art. 9 LSS · 3d + 66,67% IVSS)</option>
                  <option value="accidente_enfermedad_ocupacional">
                    Accidente laboral / enfermedad ocupacional (Art. 79 LOPCYMAT)
                  </option>
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Fecha de inicio</span>
                <input
                  type="date"
                  value={fechaInicioPermiso}
                  onChange={(e) => setFechaInicioPermiso(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs tabular-nums"
                />
              </label>

              {(tipoPermiso === 'reposo_enfermedad_comun' || tipoPermiso === 'accidente_enfermedad_ocupacional') && (
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Días continuos de reposo</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={diasReposo}
                    onChange={(e) => setDiasReposo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </label>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={irAResultado}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Calculator className="w-3.5 h-3.5 text-[#F8D800]" />
                Calcular permiso o reposo
              </button>
            </div>
          </section>

          <RrhhResultadoView
            resultadoRef={resultadoRef}
            resultado={{
              titulo: calcPermiso.titulo,
              subtitulo: `Vigencia estimada: ${fechaInicioPermiso} al ${calcPermiso.fecha_fin_estimada}`,
              nombre_archivo_base: 'Permiso_o_Reposo_Laboral',
              moneda: calcPermiso.moneda,
              trabajador_nombre: nombreCompleto,
              trabajador_cedula: cedulaFmt,
              fecha_ingreso: trabajador.fecha_ingreso,
              fecha_egreso: fechaEgresoReal,
              fecha_corte: fechaInicioPermiso,
              fecha_corte_o_egreso: fechaInicioPermiso,
              es_egreso: Boolean(fechaEgresoReal),
              antiguedad: antiguedad.texto,
              salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes`,
              base_salarial_utilizada: `${formatMonto(salarios.salario_normal_diario, salarios.moneda)}/día normal`,
              periodo_calculado: `${fechaInicioPermiso} → ${calcPermiso.fecha_fin_estimada}`,
              dias_considerados: `${calcPermiso.dias_totales} días (${calcPermiso.dias_cargo_patrono} patrono · ${calcPermiso.dias_cargo_ivss} IVSS)`,
              total_etiqueta: 'Monto referencial total del período',
              total_general: calcPermiso.monto_total_referencial,
              subtotales: [
                {
                  etiqueta: 'A cargo del patrono',
                  valor: formatMonto(calcPermiso.monto_estimado_patrono, calcPermiso.moneda),
                },
                {
                  etiqueta: 'Prestación estimada IVSS',
                  valor: formatMonto(calcPermiso.monto_estimado_ivss, calcPermiso.moneda),
                },
                ...(calcPermiso.fecha_fin_inamovilidad
                  ? [{ etiqueta: 'Fuero / inamovilidad hasta', valor: calcPermiso.fecha_fin_inamovilidad }]
                  : []),
              ],
              desglose: calcPermiso.desglose,
              advertencias: calcPermiso.advertencias,
            }}
            empresaRef={empresa}
            onAbrirVistaPrevia={onAbrirVistaPrevia}
            onVolverCalculadores={onVolverCalculadores}
            onModificarDatos={onModificarDatos}
            onNuevoCalculo={onNuevoCalculo}
            onGuardarCalculo={() =>
              onGuardarCalculo({
                tipo_calculo: 'otros',
                etiqueta_calculo: calcPermiso.titulo,
                total_referencial: calcPermiso.monto_total_referencial,
                resumen_corto: `${calcPermiso.dias_totales} días (${fechaInicioPermiso} → ${calcPermiso.fecha_fin_estimada})`,
              })
            }
          />
        </div>
      )}

      {/* 4. CESTATICKET SOCIALISTA */}
      {subtab === 'cestaticket' && calcCesta && (
        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">
                  Monto mensual Cestaticket ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
                </span>
                <MontoVenezolanoInput
                  placeholder={
                    contexto.moneda === 'USD'
                      ? '40,00'
                      : formatearNumeroVenezolano(40 * tasaBcvNumerica, 2, false)
                  }
                  value={contexto.cestaticket_mensual}
                  onChange={(val) => onActualizarContexto({ cestaticket_mensual: val })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Días de inasistencia injustificada</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={diasInasCesta}
                  onChange={(e) => setDiasInasCesta(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Tasa BCV referencial (Bs./US$)</span>
                <MontoVenezolanoInput
                  value={contexto.tasa_cambio_bcv}
                  onChange={(val) => onActualizarContexto({ tasa_cambio_bcv: val })}
                  placeholder="Ej. 45,00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={irAResultado}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Calculator className="w-3.5 h-3.5 text-[#F8D800]" />
                Calcular Cestaticket
              </button>
            </div>
          </section>

          <RrhhResultadoView
            resultadoRef={resultadoRef}
            resultado={{
              titulo: 'Cestaticket Socialista — Beneficio de Alimentación',
              subtitulo: 'Cálculo mensual y prorrateo por inasistencia injustificada (sin incidencia salarial)',
              nombre_archivo_base: 'Cestaticket_Socialista',
              moneda: calcCesta.moneda,
              trabajador_nombre: nombreCompleto,
              trabajador_cedula: cedulaFmt,
              fecha_ingreso: trabajador.fecha_ingreso,
              fecha_egreso: fechaEgresoReal,
              fecha_corte: fechaCorteEfectiva,
              fecha_corte_o_egreso: fechaCorteEfectiva,
              es_egreso: Boolean(fechaEgresoReal),
              antiguedad: antiguedad.texto,
              salario_utilizado: `Cestaticket mensual: ${formatMonto(calcCesta.monto_mensual_completo, calcCesta.moneda)}`,
              base_salarial_utilizada: `Valor diario: ${formatMonto(calcCesta.valor_diario, calcCesta.moneda)}/día`,
              periodo_calculado: 'Mensual (30 días)',
              dias_considerados: `${30 - calcCesta.dias_inasistencia_injustificada} días efectivos`,
              total_etiqueta: 'Total neto Cestaticket a pagar',
              total_general: calcCesta.monto_neto_a_pagar,
              subtotales: [
                {
                  etiqueta: `Equivalente referencial (${calcCesta.otra_moneda === 'VES' ? 'Bs.' : 'US$'} a tasa ${formatearNumeroVenezolano(calcCesta.tasa_bcv_usada, 2, false)})`,
                  valor: formatMonto(calcCesta.equivalente_referencial_otra_moneda, calcCesta.otra_moneda),
                },
              ],
              desglose: calcCesta.desglose,
              advertencias: calcCesta.advertencias,
            }}
            empresaRef={empresa}
            onAbrirVistaPrevia={onAbrirVistaPrevia}
            onVolverCalculadores={onVolverCalculadores}
            onModificarDatos={onModificarDatos}
            onNuevoCalculo={onNuevoCalculo}
            onGuardarCalculo={() =>
              onGuardarCalculo({
                tipo_calculo: 'otros',
                etiqueta_calculo: 'Cestaticket Socialista',
                total_referencial: calcCesta.monto_neto_a_pagar,
                resumen_corto: `${30 - calcCesta.dias_inasistencia_injustificada} días efectivos`,
              })
            }
          />
        </div>
      )}

      {/* 5. VERIFICADOR INDEPENDIENTE DE AUDITORÍA LEGAL */}
      {subtab === 'auditoria_independiente' && informeComparador && (
        <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden print:border-0">
          <header className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Verificador Independiente de Cálculos Laborales (Doble Motor)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Contrasta en vivo el Motor Principal contra un segundo motor independiente sin funciones compartidas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <select
                value={motivoAuditoria}
                onChange={(e) => setMotivoAuditoria(e.target.value as MotivoEgreso)}
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              >
                {(Object.keys(ETIQUETA_MOTIVO_EGRESO) as MotivoEgreso[]).map((m) => (
                  <option key={m} value={m}>
                    {ETIQUETA_MOTIVO_EGRESO[m]}
                  </option>
                ))}
              </select>
            </div>
          </header>

          <div className="px-5 sm:px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              {informeComparador.total_diferencias === 0 ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-emerald-800">
                    Verificación conforme: {informeComparador.total_coincidencias}/{informeComparador.total_conceptos}{' '}
                    conceptos con diferencia 0,00
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="text-red-700">
                    {informeComparador.total_diferencias} discrepancia(s) detectadas
                  </span>
                </>
              )}
            </div>
            <div className="text-slate-600 font-mono tabular-nums">
              Trabajador: {nombreCompleto} ({cedulaFmt}) · Corte: {informeComparador.fecha_corte}
            </div>
          </div>

          {/* Lista vertical 100% legible sin scroll horizontal */}
          <ol className="divide-y divide-slate-200 px-5 sm:px-6">
            {informeComparador.items.map((i, idx) => (
              <li key={i.id} className="py-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-sm text-slate-900 font-bold">
                    {String(idx + 1).padStart(2, '0')}. {i.concepto}
                  </strong>
                  <span
                    className={`font-semibold ${
                      i.coincide ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {i.coincide ? 'Coincide (0,00)' : 'Diferencia detectada'}
                  </span>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono tabular-nums">
                  <div>
                    <dt className="font-sans text-[11px] text-slate-500">Motor principal</dt>
                    <dd className="text-slate-900 font-semibold">{formatMonto(i.resultado_principal, i.moneda)}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-[11px] text-slate-500">Motor independiente</dt>
                    <dd className="text-slate-900 font-semibold">{formatMonto(i.resultado_independiente, i.moneda)}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-[11px] text-slate-500">Diferencia</dt>
                    <dd className={`font-bold ${i.coincide ? 'text-emerald-700' : 'text-red-700'}`}>
                      {formatMonto(i.diferencia, i.moneda)}
                    </dd>
                  </div>
                </dl>

                <p className="text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-700">Fórmula: </span>
                  <span className="font-mono text-[11px]">{i.formula_aplicada}</span>
                  {' · '}
                  <span className="font-semibold text-slate-700">Fundamento: </span>
                  {i.articulo_legal}
                </p>
              </li>
            ))}
          </ol>

          <footer className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onVolverCalculadores}
                className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver a los calculadores
              </button>
              <button
                type="button"
                onClick={onModificarDatos}
                className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Modificar datos
              </button>
              <button
                type="button"
                onClick={onNuevoCalculo}
                className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-red-600 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Realizar otro cálculo
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir
              </button>
              <button
                type="button"
                onClick={() => pdfInformeComparadorLegal(empresa, informeComparador)}
                className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar PDF
              </button>
              <button
                type="button"
                onClick={() => csvInformeComparadorLegal(informeComparador)}
                className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Exportar CSV/Excel
              </button>
            </div>
          </footer>
        </article>
      )}

      {/* 6. MARCO JURÍDICO VENEZOLANO */}
      {subtab === 'marco_legal' && (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Marco Jurídico Laboral Venezolano Aplicado
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Normas oficiales que fundamentan las fórmulas y parámetros de esta calculadora.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {MARCO_LEGAL_VENEZUELA.map((norma) => (
              <div key={norma.id} className="p-4 sm:px-5 space-y-1 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-slate-900 font-semibold">
                    {norma.nombre_norma} · {norma.articulo}
                  </strong>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {norma.fuente_oficial} · Vigente desde {norma.fecha_vigencia}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">{norma.resumen_regla}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
