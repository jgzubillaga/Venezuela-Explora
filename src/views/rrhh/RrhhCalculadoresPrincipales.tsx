/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Calculadores Principales (1 al 7) — Calculadora Laboral Venezuela.
 * Reutilizan automáticamente los datos del trabajador ingresados una sola vez,
 * utilizan formato numérico venezolano en todos los montos y presentan el
 * resultado completo directamente en la PWA sin ocultar detalles.
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  IconAlerta,
  IconCalculadora,
  IconEliminar,
  IconMas,
} from '../../components/brand/AManoIcons';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
} from '../../components/ui/DesignSystem';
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
  calcularUtilidades,
  calcularVacaciones,
  esFechaISOValida,
  ETIQUETA_MOTIVO_EGRESO,
} from '../../rrhh/calculationEngine';
import { calcularHorasExtrasYJornada } from '../../rrhh/extraCalculators';
import { parsearMontoVenezolano } from '../../rrhh/venezuelanNumberFormat';
import {
  ContextoTrabajadorCalculo,
  crearIdLocal,
  TipoCalculadoraId,
} from '../../services/rrhhSessionStore';
import {
  formatMonto,
  ResultadoCalculoUniversal,
  VistaPreviaDocumento,
} from '../../services/rrhhDocumentsService';
import { MontoVenezolanoInput } from '../../components/ui/MontoVenezolanoInput';
import { RrhhResultadoView } from './RrhhResultadoView';

interface Props {
  tipo: Exclude<TipoCalculadoraId, 'otros'>;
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

const MOTIVOS_EGRESO: MotivoEgreso[] = [
  'renuncia_voluntaria',
  'despido_injustificado',
  'despido_justificado',
  'retiro_justificado',
  'mutuo_acuerdo',
  'fin_contrato_determinado',
  'fin_obra',
  'otra_causa_legal',
];

export const RrhhCalculadoresPrincipales: React.FC<Props> = ({
  tipo,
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

  const [motivoEgreso, setMotivoEgreso] = useState<MotivoEgreso>('renuncia_voluntaria');
  const [diasSalarioPendientes, setDiasSalarioPendientes] = useState<string>('0');
  const [otrosBeneficiosLiq, setOtrosBeneficiosLiq] = useState<string>('');
  const [deduccionesLiq, setDeduccionesLiq] = useState<string>('');

  const [anioFiscalUtil, setAnioFiscalUtil] = useState<number>(
    () => Number(fechaCorteEfectiva.slice(0, 4)) || new Date().getFullYear()
  );

  const [horasExtrasDiurnas, setHorasExtrasDiurnas] = useState<string>('0');
  const [horasExtrasNocturnas, setHorasExtrasNocturnas] = useState<string>('0');
  const [horasNocturnasOrd, setHorasNocturnasOrd] = useState<string>('0');
  const [diasFeriadosTrab, setDiasFeriadosTrab] = useState<string>('0');
  const [diasDescansoTrab, setDiasDescansoTrab] = useState<string>('0');
  const [diasInasistencia, setDiasInasistencia] = useState<string>('0');

  const [nuevoAnticipoFecha, setNuevoAnticipoFecha] = useState<string>(fechaCorteEfectiva);
  const [nuevoAnticipoMonto, setNuevoAnticipoMonto] = useState<string>('');
  const [nuevoAnticipoMotivo, setNuevoAnticipoMotivo] = useState<string>(
    'Anticipo de prestaciones (Art. 144 LOTTT)'
  );

  const [nuevoInteresFecha, setNuevoInteresFecha] = useState<string>(fechaCorteEfectiva);
  const [nuevoInteresMonto, setNuevoInteresMonto] = useState<string>('');

  const [nuevoAnticipoUtilMonto, setNuevoAnticipoUtilMonto] = useState<string>('');
  const [nuevoAnticipoUtilFecha, setNuevoAnticipoUtilFecha] = useState<string>(fechaCorteEfectiva);

  const [vacAnioDisfrute, setVacAnioDisfrute] = useState<string>('1');
  const [vacDiasDisfrute, setVacDiasDisfrute] = useState<string>('15');
  const [vacBonoPagado, setVacBonoPagado] = useState<boolean>(true);

  const [histFecha, setHistFecha] = useState<string>(fechaCorteEfectiva);
  const [histBasico, setHistBasico] = useState<string>('');
  const [histComisiones, setHistComisiones] = useState<string>('');

  const nombreCompleto = `${trabajador.nombres} ${trabajador.apellidos}`.trim();
  const cedulaFmt = trabajador.cedula
    ? `${trabajador.nacionalidad}-${trabajador.cedula}`
    : 'No indicada';
  const esEgreso = esFechaISOValida(contexto.fecha_egreso);
  const fechaEgresoReal = esEgreso ? contexto.fecha_egreso : null;
  const antiguedad = useMemo(
    () => calcularAntiguedad(trabajador.fecha_ingreso, fechaCorteEfectiva),
    [trabajador.fecha_ingreso, fechaCorteEfectiva]
  );
  const salarios = useMemo(
    () => calcularSalarios(trabajador, parametros, empresa, fechaCorteEfectiva),
    [trabajador, parametros, empresa, fechaCorteEfectiva]
  );

  // 1. LIQUIDACIÓN LABORAL
  const calcLiquidacion = useMemo(() => {
    if (tipo !== 'liquidacion') return null;
    return calcularLiquidacion(trabajador, parametros, empresa, {
      fecha_egreso: fechaCorteEfectiva,
      motivo_terminacion: motivoEgreso,
      dias_salarios_pendientes: Math.max(0, Number(diasSalarioPendientes) || 0),
      otros_beneficios_contractuales: Math.max(0, parsearMontoVenezolano(otrosBeneficiosLiq)),
      deducciones_autorizadas: Math.max(0, parsearMontoVenezolano(deduccionesLiq)),
    });
  }, [
    tipo,
    trabajador,
    parametros,
    empresa,
    fechaCorteEfectiva,
    motivoEgreso,
    diasSalarioPendientes,
    otrosBeneficiosLiq,
    deduccionesLiq,
  ]);

  // 2. PRESTACIONES SOCIALES
  const calcPrestaciones = useMemo(() => {
    if (tipo !== 'prestaciones' && tipo !== 'anticipos') return null;
    return calcularPrestacionesSociales(trabajador, parametros, empresa, fechaCorteEfectiva);
  }, [tipo, trabajador, parametros, empresa, fechaCorteEfectiva]);

  // 3. VACACIONES
  const calcVacaciones = useMemo(() => {
    if (tipo !== 'vacaciones') return null;
    return calcularVacaciones(trabajador, parametros, empresa, fechaCorteEfectiva);
  }, [tipo, trabajador, parametros, empresa, fechaCorteEfectiva]);

  // 4. UTILIDADES
  const calcUtilidades = useMemo(() => {
    if (tipo !== 'utilidades') return null;
    return calcularUtilidades(trabajador, parametros, empresa, fechaCorteEfectiva, anioFiscalUtil);
  }, [tipo, trabajador, parametros, empresa, fechaCorteEfectiva, anioFiscalUtil]);

  // 6. HORAS EXTRAS Y JORNADA LABORAL
  const calcHorasExtras = useMemo(() => {
    if (tipo !== 'horas_extras') return null;
    return calcularHorasExtrasYJornada(
      trabajador,
      parametros,
      empresa,
      {
        horas_extras_diurnas: Number(horasExtrasDiurnas) || 0,
        horas_extras_nocturnas: Number(horasExtrasNocturnas) || 0,
        horas_nocturnas_ordinarias: Number(horasNocturnasOrd) || 0,
        dias_feriados_trabajados: Number(diasFeriadosTrab) || 0,
        dias_descanso_trabajados: Number(diasDescansoTrab) || 0,
        dias_inasistencia_injustificada: Number(diasInasistencia) || 0,
      },
      fechaCorteEfectiva
    );
  }, [
    tipo,
    trabajador,
    parametros,
    empresa,
    horasExtrasDiurnas,
    horasExtrasNocturnas,
    horasNocturnasOrd,
    diasFeriadosTrab,
    diasDescansoTrab,
    diasInasistencia,
    fechaCorteEfectiva,
  ]);

  const agregarAnticipoPrestaciones = (e: React.FormEvent) => {
    e.preventDefault();
    const monto = parsearMontoVenezolano(nuevoAnticipoMonto);
    if (!Number.isFinite(monto) || monto <= 0) return;
    onActualizarContexto({
      anticipos_prestaciones: [
        ...contexto.anticipos_prestaciones,
        {
          id: crearIdLocal('ant'),
          fecha: esFechaISOValida(nuevoAnticipoFecha) ? nuevoAnticipoFecha : fechaCorteEfectiva,
          monto,
          motivo: nuevoAnticipoMotivo.trim() || 'Anticipo de prestaciones (Art. 144)',
          registrado_por: 'Operación actual',
        },
      ],
    });
    setNuevoAnticipoMonto('');
  };

  const agregarPagoInteres = (e: React.FormEvent) => {
    e.preventDefault();
    const monto = parsearMontoVenezolano(nuevoInteresMonto);
    if (!Number.isFinite(monto) || monto <= 0) return;
    onActualizarContexto({
      pagos_intereses: [
        ...contexto.pagos_intereses,
        {
          id: crearIdLocal('int'),
          fecha: esFechaISOValida(nuevoInteresFecha) ? nuevoInteresFecha : fechaCorteEfectiva,
          periodo: nuevoInteresFecha.slice(0, 4),
          monto,
          capitalizado: false,
        },
      ],
    });
    setNuevoInteresMonto('');
  };

  const agregarAnticipoUtilidades = (e: React.FormEvent) => {
    e.preventDefault();
    const monto = parsearMontoVenezolano(nuevoAnticipoUtilMonto);
    if (!Number.isFinite(monto) || monto <= 0) return;
    onActualizarContexto({
      utilidades_pagadas: [
        ...contexto.utilidades_pagadas,
        {
          id: crearIdLocal('util'),
          anio_fiscal: anioFiscalUtil,
          fecha_pago: esFechaISOValida(nuevoAnticipoUtilFecha)
            ? nuevoAnticipoUtilFecha
            : fechaCorteEfectiva,
          tipo: 'anticipo',
          dias_pagados: 0,
          monto_bruto: monto,
          retencion_inces: 0,
          monto_neto: monto,
        },
      ],
    });
    setNuevoAnticipoUtilMonto('');
  };

  const agregarVacacionDisfrutada = (e: React.FormEvent) => {
    e.preventDefault();
    const anio = Math.max(1, Math.floor(Number(vacAnioDisfrute) || 1));
    const dias = Math.max(1, Math.floor(Number(vacDiasDisfrute) || 15));
    const bonoEstimado = vacBonoPagado
      ? Number((dias * salarios.salario_base_vacaciones_diario).toFixed(2))
      : 0;
    onActualizarContexto({
      vacaciones_disfrutadas: [
        ...contexto.vacaciones_disfrutadas,
        {
          id: crearIdLocal('vac'),
          anio_servicio: anio,
          tipo: 'individual',
          fecha_inicio: fechaCorteEfectiva,
          fecha_fin: fechaCorteEfectiva,
          dias_habiles_disfrutados: dias,
          bono_vacacional_pagado: bonoEstimado,
          salario_vacaciones_pagado: Number(
            (dias * salarios.salario_base_vacaciones_diario).toFixed(2)
          ),
          observacion: vacBonoPagado
            ? 'Disfrute y bono vacacional pagados'
            : 'Solo días disfrutados (bono pendiente)',
        },
      ],
    });
  };

  const agregarTramoSalarial = (e: React.FormEvent) => {
    e.preventDefault();
    const bas = Math.max(0, parsearMontoVenezolano(histBasico));
    const com = Math.max(0, parsearMontoVenezolano(histComisiones));
    if (bas <= 0 && com <= 0) return;
    onActualizarContexto({
      historial_salarial: [
        ...contexto.historial_salarial,
        {
          id: crearIdLocal('hs'),
          fecha_vigencia: esFechaISOValida(histFecha) ? histFecha : fechaCorteEfectiva,
          salario_basico_mensual: bas,
          bonificaciones_salariales_mensuales: parsearMontoVenezolano(
            contexto.bonificaciones_salariales_mensuales
          ),
          comisiones_promedio_mensual: com,
          beneficios_no_salariales_mensuales: parsearMontoVenezolano(
            contexto.beneficios_no_salariales_mensuales
          ),
          cestaticket_mensual: parsearMontoVenezolano(contexto.cestaticket_mensual),
          moneda: contexto.moneda,
          motivo: 'Salario histórico ingresado para cálculo',
          registrado_por: 'Operación actual',
          registrado_en: new Date().toISOString(),
        },
      ],
    });
    setHistBasico('');
    setHistComisiones('');
  };

  const barraAccionCalcular = (etiqueta = 'Calcular y ver resultado completo') => (
    <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-wrap items-center justify-between gap-2">
      <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
        El resultado completo se actualiza en pantalla debajo de este panel.
      </span>
      <button type="button" onClick={irAResultado} className={AMANO_BTN_PRIMARY}>
        <IconCalculadora className="w-4 h-4" />
        <span>{etiqueta}</span>
      </button>
    </div>
  );

  if (tipo === 'liquidacion' && calcLiquidacion) {
    const resUniversal: ResultadoCalculoUniversal = {
      titulo: 'Liquidación Laboral (Finiquito)',
      subtitulo: `Causa de terminación: ${calcLiquidacion.etiqueta_motivo}`,
      nombre_archivo_base: 'Liquidacion_Laboral_LOTTT',
      moneda: calcLiquidacion.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaCorteEfectiva,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: true,
      antiguedad: calcLiquidacion.antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes (${trabajador.tipo_salario})`,
      base_salarial_utilizada: `Normal ${formatMonto(salarios.salario_normal_diario, salarios.moneda)}/día · Integral ${formatMonto(salarios.salario_base_prestaciones_diario, salarios.moneda)}/día`,
      periodo_calculado: `${trabajador.fecha_ingreso} al ${fechaCorteEfectiva}`,
      dias_considerados: `${calcLiquidacion.antiguedad.dias_totales} días totales`,
      total_etiqueta: 'Total neto a pagar por liquidación',
      total_general: calcLiquidacion.total_neto_a_pagar,
      subtotales: [
        {
          etiqueta: 'Total bruto',
          valor: formatMonto(calcLiquidacion.total_bruto, calcLiquidacion.moneda),
        },
        {
          etiqueta: 'Anticipos y deducciones',
          valor: formatMonto(calcLiquidacion.total_deducciones, calcLiquidacion.moneda),
        },
        {
          etiqueta: 'Indemnización Art. 92',
          valor: calcLiquidacion.procede_indemnizacion_art_92
            ? formatMonto(calcLiquidacion.rubros.indemnizaciones, calcLiquidacion.moneda)
            : 'No aplica',
        },
      ],
      desglose: calcLiquidacion.desglose,
      observaciones: [calcLiquidacion.razon_indemnizacion],
      advertencias: calcLiquidacion.advertencias,
    };

    return (
      <div className="space-y-5">
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Parámetros específicos de la liquidación
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Los datos de identidad, ingreso y salario se tomaron automáticamente. Complete solo los detalles del egreso.
              </p>
            </div>
            {!esEgreso && (
              <span className="text-xs font-bold text-[#87551B] dark:text-[#E5B875] flex items-center gap-1.5">
                <IconAlerta className="w-3.5 h-3.5 amano-icon-mono shrink-0" />
                <span>
                  Fecha de egreso no indicada: usando fecha de hoy ({fechaCorteEfectiva})
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Fecha de egreso *
              </span>
              <input
                type="date"
                value={contexto.fecha_egreso || fechaCorteEfectiva}
                onChange={(e) => onActualizarContexto({ fecha_egreso: e.target.value })}
                className={`${AMANO_INPUT_CLASS} tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs sm:col-span-2 lg:col-span-2">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Causa de terminación
              </span>
              <select
                value={motivoEgreso}
                onChange={(e) => setMotivoEgreso(e.target.value as MotivoEgreso)}
                className={AMANO_INPUT_CLASS}
              >
                {MOTIVOS_EGRESO.map((m) => (
                  <option key={m} value={m}>
                    {ETIQUETA_MOTIVO_EGRESO[m]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días de salario pendientes
              </span>
              <input
                type="number"
                min={0}
                max={60}
                value={diasSalarioPendientes}
                onChange={(e) => setDiasSalarioPendientes(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Deducciones autorizadas ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
              </span>
              <MontoVenezolanoInput
                value={deduccionesLiq}
                onChange={setDeduccionesLiq}
                placeholder="0,00"
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Otros beneficios contractuales pendientes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
              </span>
              <MontoVenezolanoInput
                value={otrosBeneficiosLiq}
                onChange={setOtrosBeneficiosLiq}
                placeholder="0,00"
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#3E5343] dark:text-[#D7D2C2] pt-5 min-h-[44px]">
              <input
                type="checkbox"
                checked={contexto.inamovilidad_especial}
                onChange={(e) => onActualizarContexto({ inamovilidad_especial: e.target.checked })}
                className="rounded border-[#C7BFA9] dark:border-[#2F4736] accent-[#173F46] dark:accent-[#B7C77A]"
              />
              <span>
                Trabajador amparado por inamovilidad o fuero laboral (maternidad, paternidad, sindical o decreto)
              </span>
            </label>
          </div>

          {barraAccionCalcular('Calcular liquidación')}
        </section>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'liquidacion',
              etiqueta_calculo: `Liquidación (${calcLiquidacion.etiqueta_motivo})`,
              total_referencial: calcLiquidacion.total_neto_a_pagar,
              resumen_corto: `${trabajador.fecha_ingreso} → ${fechaCorteEfectiva}`,
            })
          }
        />
      </div>
    );
  }

  if (tipo === 'prestaciones' && calcPrestaciones) {
    const regimenEtiqueta =
      calcPrestaciones.metodo_aplicable === 'retroactivo_art_142c'
        ? 'Retroactividad Art. 142 literal c (30 días/año)'
        : calcPrestaciones.metodo_aplicable === 'menos_de_tres_meses_art_142f'
        ? 'Relación menor a 3 meses Art. 142 literal f (5 días/mes o fracción)'
        : 'Garantía trimestral Art. 142 literales a y b';

    const resUniversal: ResultadoCalculoUniversal = {
      titulo: 'Prestaciones Sociales e Intereses (Arts. 141–144 LOTTT)',
      subtitulo: `Régimen más favorable aplicado: ${regimenEtiqueta}`,
      nombre_archivo_base: 'Prestaciones_Sociales_LOTTT',
      moneda: calcPrestaciones.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaEgresoReal,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: esEgreso,
      antiguedad: calcPrestaciones.antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes (${trabajador.tipo_salario})`,
      base_salarial_utilizada: `Salario integral ${formatMonto(calcPrestaciones.ultimo_salario_integral_diario, calcPrestaciones.moneda)}/día`,
      periodo_calculado: `${calcPrestaciones.trimestres.length} trimestre(s) evaluados`,
      dias_considerados: `Garantía: ${calcPrestaciones.total_dias_garantia} + ${calcPrestaciones.total_dias_adicionales} adic. · Retroactivo: ${calcPrestaciones.calculo_retroactivo_dias} días`,
      total_etiqueta: 'Saldo neto prestaciones + intereses pendientes',
      total_general: Number(
        (calcPrestaciones.saldo_neto_prestaciones + calcPrestaciones.intereses_pendientes).toFixed(
          2
        )
      ),
      subtotales: [
        {
          etiqueta: 'Garantía acumulada (Art. 142 a–b)',
          valor: formatMonto(calcPrestaciones.garantia_acumulada_total, calcPrestaciones.moneda),
        },
        {
          etiqueta: 'Retroactivo (Art. 142 c)',
          valor: formatMonto(calcPrestaciones.calculo_retroactivo_total, calcPrestaciones.moneda),
        },
        {
          etiqueta: 'Anticipos descontados',
          valor: formatMonto(calcPrestaciones.anticipos_total, calcPrestaciones.moneda),
        },
        {
          etiqueta: 'Intereses pendientes (Art. 143)',
          valor: formatMonto(calcPrestaciones.intereses_pendientes, calcPrestaciones.moneda),
        },
        {
          etiqueta: 'Límite máximo anticipo 75% (Art. 144)',
          valor: formatMonto(calcPrestaciones.limite_anticipo_75_pct, calcPrestaciones.moneda),
        },
      ],
      desglose: calcPrestaciones.desglose,
      observaciones: [
        `Se comparó automáticamente la Garantía Trimestral (${formatMonto(calcPrestaciones.garantia_acumulada_total, calcPrestaciones.moneda)}) contra el Cálculo Retroactivo (${formatMonto(calcPrestaciones.calculo_retroactivo_total, calcPrestaciones.moneda)}), prevaleciendo el monto mayor conforme al Art. 142 literal d) LOTTT.`,
      ],
      advertencias: calcPrestaciones.advertencias,
    };

    return (
      <div className="space-y-5">
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4 print:hidden`}>
          <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
            Opciones específicas de prestaciones sociales
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Tasa anual intereses BCV (% — opcional)
              </span>
              <input
                type="number"
                min={0}
                max={120}
                step="0.01"
                placeholder="Referencial BCV vigente"
                value={contexto.tasa_interes_prestaciones_pct}
                onChange={(e) =>
                  onActualizarContexto({ tasa_interes_prestaciones_pct: e.target.value })
                }
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días de utilidades para alícuota (30–120)
              </span>
              <input
                type="number"
                min={30}
                max={120}
                value={contexto.dias_utilidades_anuales}
                onChange={(e) => onActualizarContexto({ dias_utilidades_anuales: e.target.value })}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#3E5343] dark:text-[#D7D2C2] py-2 min-h-[44px]">
              <input
                type="checkbox"
                checked={contexto.capitalizar_intereses}
                onChange={(e) => onActualizarContexto({ capitalizar_intereses: e.target.checked })}
                className="rounded border-[#C7BFA9] dark:border-[#2F4736] accent-[#173F46] dark:accent-[#B7C77A]"
              />
              <span>Capitalizar intereses (Art. 143 LOTTT)</span>
            </label>
          </div>
          {barraAccionCalcular('Calcular prestaciones')}
        </section>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'prestaciones',
              etiqueta_calculo: 'Prestaciones Sociales (Art. 142–143)',
              total_referencial: resUniversal.total_general,
              resumen_corto: `${calcPrestaciones.trimestres.length} trimestres · ${regimenEtiqueta}`,
            })
          }
          contenidoAdicional={
            calcPrestaciones.trimestres.length > 0 ? (
              <div className="px-5 sm:px-7 py-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    Detalle trimestral de garantía e intereses ({calcPrestaciones.trimestres.length}{' '}
                    trimestres)
                  </h4>
                  <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                    Art. 142 literales a–b y Art. 143 LOTTT
                  </span>
                </div>

                <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border-t border-[#E2DDD0] dark:border-[#2F4736]">
                  {calcPrestaciones.trimestres.map((tr) => (
                    <div key={tr.indice_trimestre} className="py-3 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <strong className="text-[#263B2B] dark:text-[#F5F1E5] font-bold">
                            {tr.etiqueta}
                          </strong>
                          <span className="font-mono text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                            {tr.fecha_inicio} → {tr.fecha_fin}
                          </span>
                        </div>
                        <span className="font-mono font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                          Acumulado: {formatMonto(tr.acumulado_garantia, calcPrestaciones.moneda)}
                        </span>
                      </div>
                      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-1.5 text-[11px] font-mono tabular-nums">
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Días abonados
                          </dt>
                          <dd className="text-[#263B2B] dark:text-[#F5F1E5]">
                            {tr.dias_garantia}
                            {tr.dias_adicionales > 0 ? ` + ${tr.dias_adicionales} adic.` : ''} días
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Sal. integral/día
                          </dt>
                          <dd className="text-[#263B2B] dark:text-[#F5F1E5]">
                            {formatMonto(tr.salario_integral_diario, calcPrestaciones.moneda)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Abono del trimestre
                          </dt>
                          <dd className="text-[#263B2B] dark:text-[#F5F1E5] font-bold">
                            {formatMonto(tr.monto_total_trimestre, calcPrestaciones.moneda)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Capital base intereses
                          </dt>
                          <dd className="text-[#3E5343] dark:text-[#D7D2C2]">
                            {formatMonto(tr.capital_base_intereses, calcPrestaciones.moneda)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Interés Art. 143 ({tr.tasa_interes_anual_pct}%)
                          </dt>
                          <dd className="text-[#556B3A] dark:text-[#B7C77A] font-bold">
                            {formatMonto(tr.interes_generado, calcPrestaciones.moneda)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
              </div>
            ) : null
          }
        />
      </div>
    );
  }

  if (tipo === 'vacaciones' && calcVacaciones) {
    const resUniversal: ResultadoCalculoUniversal = {
      titulo: 'Vacaciones y Bono Vacacional (Arts. 190–203 LOTTT)',
      subtitulo: 'Días adquiridos, períodos pendientes, vacaciones fraccionadas y bono vacacional',
      nombre_archivo_base: 'Vacaciones_y_Bono_Vacacional_LOTTT',
      moneda: calcVacaciones.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaEgresoReal,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: esEgreso,
      antiguedad: calcVacaciones.antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes (${trabajador.tipo_salario})`,
      base_salarial_utilizada: `Base vacaciones ${formatMonto(calcVacaciones.salario_normal_diario, calcVacaciones.moneda)}/día (Art. 121 LOTTT)`,
      periodo_calculado: `${calcVacaciones.periodos.length} año(s) completos + fracción`,
      dias_considerados: `Causados: ${calcVacaciones.dias_causados_totales} · Disfrutados: ${calcVacaciones.dias_disfrutados_totales} · Pendientes: ${calcVacaciones.dias_disponibles_pendientes} · Fracc.: ${calcVacaciones.dias_vacaciones_fraccionadas}`,
      total_etiqueta: 'Total vacaciones pendientes, fraccionadas y bono vacacional',
      total_general: calcVacaciones.total_vacaciones_y_bono,
      subtotales: [
        {
          etiqueta: 'Vacaciones vencidas/pendientes',
          valor: formatMonto(
            calcVacaciones.monto_salario_vacaciones_pendientes,
            calcVacaciones.moneda
          ),
        },
        {
          etiqueta: 'Bono vacacional pendiente',
          valor: formatMonto(
            calcVacaciones.monto_bono_vacacional_pendiente,
            calcVacaciones.moneda
          ),
        },
        {
          etiqueta: 'Vacaciones fraccionadas (Art. 196)',
          valor: formatMonto(
            calcVacaciones.monto_vacaciones_fraccionadas,
            calcVacaciones.moneda
          ),
        },
        {
          etiqueta: 'Bono vacacional fraccionado',
          valor: formatMonto(
            calcVacaciones.monto_bono_vacacional_fraccionado,
            calcVacaciones.moneda
          ),
        },
      ],
      desglose: calcVacaciones.desglose,
      observaciones: [
        'Art. 190 LOTTT: 15 días hábiles remunerados al cumplir el 1er año, más 1 día adicional por cada año de servicio hasta un máximo de 15 días adicionales (30 días totales).',
        'Art. 192 LOTTT: bono vacacional mínimo de 15 días de salario normal más 1 día adicional por cada año de servicio hasta 30 días.',
      ],
      advertencias: calcVacaciones.advertencias,
    };

    return (
      <div className="space-y-5">
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4 print:hidden`}>
          <div>
            <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Períodos ya disfrutados (opcional)
            </h2>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Si el trabajador ya disfrutó y cobró años anteriores de vacaciones, regístrelos aquí para descontarlos automáticamente.
            </p>
          </div>

          <form
            onSubmit={agregarVacacionDisfrutada}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Año de servicio disfrutado
              </span>
              <input
                type="number"
                min={1}
                max={Math.max(1, calcVacaciones.periodos.length || 30)}
                value={vacAnioDisfrute}
                onChange={(e) => setVacAnioDisfrute(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días hábiles disfrutados
              </span>
              <input
                type="number"
                min={1}
                max={30}
                value={vacDiasDisfrute}
                onChange={(e) => setVacDiasDisfrute(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#3E5343] dark:text-[#D7D2C2] py-2 min-h-[44px]">
              <input
                type="checkbox"
                checked={vacBonoPagado}
                onChange={(e) => setVacBonoPagado(e.target.checked)}
                className="rounded border-[#C7BFA9] dark:border-[#2F4736] accent-[#173F46] dark:accent-[#B7C77A]"
              />
              <span>Bono vacacional también pagado</span>
            </label>

            <button type="submit" className={AMANO_BTN_SECONDARY}>
              <IconMas className="w-4 h-4" />
              <span>Descontar período</span>
            </button>
          </form>

          {contexto.vacaciones_disfrutadas.length > 0 && (
            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border-t border-[#E2DDD0] dark:border-[#2F4736] pt-2">
              {contexto.vacaciones_disfrutadas.map((v) => (
                <div key={v.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#3E5343] dark:text-[#D7D2C2]">
                    <strong className="text-[#263B2B] dark:text-[#F5F1E5]">
                      Año {v.anio_servicio}
                    </strong>{' '}
                    · {v.dias_habiles_disfrutados} días disfrutados · {v.observacion}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onActualizarContexto({
                        vacaciones_disfrutadas: contexto.vacaciones_disfrutadas.filter(
                          (x) => x.id !== v.id
                        ),
                      })
                    }
                    className="text-[#8A2F28] dark:text-[#EB8B83] p-1.5"
                    aria-label="Eliminar registro vacacional"
                  >
                    <IconEliminar className="w-4 h-4 amano-icon-mono" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {barraAccionCalcular('Calcular vacaciones')}
        </section>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'vacaciones',
              etiqueta_calculo: 'Vacaciones y Bono Vacacional',
              total_referencial: calcVacaciones.total_vacaciones_y_bono,
              resumen_corto: `${calcVacaciones.dias_disponibles_pendientes} días pend. + ${calcVacaciones.dias_vacaciones_fraccionadas} fracc.`,
            })
          }
          contenidoAdicional={
            calcVacaciones.periodos.length > 0 ? (
              <div className="px-5 sm:px-7 py-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    Detalle anual de vacaciones adquiridas ({calcVacaciones.periodos.length}{' '}
                    año(s))
                  </h4>
                  <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                    Arts. 190 y 192 LOTTT
                  </span>
                </div>
                <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border-t border-[#E2DDD0] dark:border-[#2F4736]">
                  {calcVacaciones.periodos.map((per) => (
                    <div key={per.anio_servicio} className="py-3 text-xs space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <strong className="text-[#263B2B] dark:text-[#F5F1E5]">
                          Año de servicio {per.anio_servicio} (causado el {per.fecha_causacion})
                        </strong>
                        <span className="text-[#3E5343] dark:text-[#D7D2C2] font-semibold">
                          Estado:{' '}
                          {per.dias_pendientes === 0
                            ? 'Disfrutado'
                            : per.vencida
                            ? 'Vencido / Pendiente'
                            : 'Pendiente'}
                        </span>
                      </div>
                      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums">
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Días legales
                          </dt>
                          <dd className="text-[#263B2B] dark:text-[#F5F1E5]">
                            {per.dias_vacaciones_legales} días
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Disfrutados
                          </dt>
                          <dd className="text-[#3E5343] dark:text-[#D7D2C2]">
                            {per.dias_disfrutados} días
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Pendientes
                          </dt>
                          <dd className="text-[#173F46] dark:text-[#B7C77A] font-bold">
                            {per.dias_pendientes} días
                          </dd>
                        </div>
                        <div>
                          <dt className="font-sans text-[#5C6E5F] dark:text-[#A3B09A]">
                            Bono vacacional
                          </dt>
                          <dd className="text-[#263B2B] dark:text-[#F5F1E5]">
                            {per.dias_bono_vacacional} días
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
              </div>
            ) : null
          }
        />
      </div>
    );
  }

  if (tipo === 'utilidades' && calcUtilidades) {
    const resUniversal: ResultadoCalculoUniversal = {
      titulo: `Utilidades / Aguinaldos — Ejercicio ${calcUtilidades.anio_fiscal} (Arts. 131–140 LOTTT)`,
      subtitulo: `Proporcionalidad sobre ${calcUtilidades.dias_anuales_configurados} días anuales y retención INCES 0,5%`,
      nombre_archivo_base: `Utilidades_${calcUtilidades.anio_fiscal}_LOTTT`,
      moneda: calcUtilidades.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaEgresoReal,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: esEgreso,
      antiguedad: antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes`,
      base_salarial_utilizada: `Salario base ${formatMonto(calcUtilidades.salario_base_diario, calcUtilidades.moneda)}/día`,
      periodo_calculado: `Año fiscal ${calcUtilidades.anio_fiscal} (${calcUtilidades.meses_trabajados_ejercicio} meses)`,
      dias_considerados: `${calcUtilidades.dias_proporcionales} días proporcionales (de ${calcUtilidades.dias_anuales_configurados} días/año)`,
      total_etiqueta: 'Saldo neto de utilidades a pagar',
      total_general: calcUtilidades.saldo_neto_a_pagar,
      subtotales: [
        {
          etiqueta: 'Monto bruto utilidades',
          valor: formatMonto(calcUtilidades.monto_bruto, calcUtilidades.moneda),
        },
        {
          etiqueta: 'Retención INCES trabajador (0,5%)',
          valor: formatMonto(
            calcUtilidades.retencion_inces_trabajador,
            calcUtilidades.moneda
          ),
        },
        {
          etiqueta: 'Anticipos previos descontados',
          valor: formatMonto(
            calcUtilidades.anticipos_y_pagos_previos,
            calcUtilidades.moneda
          ),
        },
      ],
      desglose: calcUtilidades.desglose,
      observaciones: [
        'Art. 131–132 LOTTT: límite mínimo legal de 30 días y máximo de 120 días de salario. Si el trabajador no laboró el año completo, las utilidades se calculan proporcionalmente a los meses completos trabajados.',
      ],
      advertencias: calcUtilidades.advertencias,
    };

    return (
      <div className="space-y-5">
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4 print:hidden`}>
          <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
            Parámetros específicos de utilidades
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Año fiscal a calcular
              </span>
              <input
                type="number"
                min={2012}
                max={2035}
                value={anioFiscalUtil}
                onChange={(e) =>
                  setAnioFiscalUtil(Number(e.target.value) || new Date().getFullYear())
                }
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días de utilidades pactados (mín. 30 · máx. 120)
              </span>
              <input
                type="number"
                min={30}
                max={120}
                value={contexto.dias_utilidades_anuales}
                onChange={(e) => onActualizarContexto({ dias_utilidades_anuales: e.target.value })}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <form onSubmit={agregarAnticipoUtilidades} className="flex items-end gap-2">
              <label className="block space-y-1 text-xs flex-1">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  Anticipo ya cobrado ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
                </span>
                <MontoVenezolanoInput
                  placeholder="Ej. 50.000"
                  value={nuevoAnticipoUtilMonto}
                  onChange={setNuevoAnticipoUtilMonto}
                  className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                />
              </label>
              <button type="submit" className={AMANO_BTN_SECONDARY}>
                + Descontar
              </button>
            </form>
          </div>
          {barraAccionCalcular('Calcular utilidades')}
        </section>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'utilidades',
              etiqueta_calculo: `Utilidades ${calcUtilidades.anio_fiscal}`,
              total_referencial: calcUtilidades.saldo_neto_a_pagar,
              resumen_corto: `${calcUtilidades.dias_proporcionales} días prop. · neto INCES 0,5%`,
            })
          }
        />
      </div>
    );
  }

  if (tipo === 'salario') {
    const resUniversal: ResultadoCalculoUniversal = {
      titulo: 'Salario Normal, Salario Integral y Bases de Cálculo (Art. 104 LOTTT)',
      subtitulo: `Tipo de salario: ${trabajador.tipo_salario} · Jornada ${trabajador.jornada} (${salarios.jornada_horas_diarias} h/día)`,
      nombre_archivo_base: 'Salario_y_Conceptos_Laborales_LOTTT',
      moneda: salarios.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaEgresoReal,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: esEgreso,
      antiguedad: antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_basico_mensual, salarios.moneda)} básico mensual`,
      base_salarial_utilizada: `Normal ${formatMonto(salarios.salario_normal_diario, salarios.moneda)}/día · Integral ${formatMonto(salarios.salario_integral_diario, salarios.moneda)}/día`,
      periodo_calculado: 'Base mensual (30 días)',
      dias_considerados: `30 días/mes · ${salarios.jornada_horas_diarias} h/día`,
      total_etiqueta: 'Salario integral mensual (con alícuotas Art. 104)',
      total_general: salarios.salario_integral_mensual,
      subtotales: [
        {
          etiqueta: 'Salario normal mensual',
          valor: formatMonto(salarios.salario_normal_mensual, salarios.moneda),
        },
        {
          etiqueta: 'Salario normal quincenal',
          valor: formatMonto(salarios.salario_normal_quincenal, salarios.moneda),
        },
        {
          etiqueta: 'Salario normal semanal',
          valor: formatMonto(salarios.salario_normal_semanal, salarios.moneda),
        },
        {
          etiqueta: 'Salario diario normal',
          valor: formatMonto(salarios.salario_normal_diario, salarios.moneda),
        },
        {
          etiqueta: 'Valor hora ordinaria',
          valor: formatMonto(salarios.salario_por_hora, salarios.moneda),
        },
        {
          etiqueta: 'Salario integral diario',
          valor: formatMonto(salarios.salario_integral_diario, salarios.moneda),
        },
      ],
      desglose: salarios.desglose,
      observaciones: [
        'Art. 104 LOTTT: el salario normal es la remuneración devengada de forma regular y permanente; el salario integral suma las alícuotas diarias de utilidades y bono vacacional y sirve de base para las prestaciones sociales.',
        trabajador.tipo_salario !== 'fijo'
          ? `Salario ${trabajador.tipo_salario}: para vacaciones aplica el promedio de los últimos 3 meses (Art. 121: ${formatMonto(salarios.salario_base_vacaciones_diario, salarios.moneda)}/día) y para prestaciones el de los últimos 6 meses (Art. 122: ${formatMonto(salarios.salario_base_prestaciones_diario, salarios.moneda)}/día).`
          : 'Al ser salario fijo, la base de vacaciones y utilidades es el salario normal diario y la de prestaciones es el salario integral diario.',
      ],
      advertencias: salarios.advertencias,
    };

    return (
      <div className="space-y-5">
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4 print:hidden`}>
          <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
            Componentes salariales adicionales (opcional)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Bonificaciones salariales/mes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
              </span>
              <MontoVenezolanoInput
                placeholder="0,00"
                value={contexto.bonificaciones_salariales_mensuales}
                onChange={(val) =>
                  onActualizarContexto({ bonificaciones_salariales_mensuales: val })
                }
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Comisiones promedio/mes ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
              </span>
              <MontoVenezolanoInput
                placeholder="0,00"
                value={contexto.comisiones_promedio_mensual}
                onChange={(val) => onActualizarContexto({ comisiones_promedio_mensual: val })}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Cestaticket mensual no salarial ({contexto.moneda === 'VES' ? 'Bs.' : 'US$'})
              </span>
              <MontoVenezolanoInput
                placeholder="0,00"
                value={contexto.cestaticket_mensual}
                onChange={(val) => onActualizarContexto({ cestaticket_mensual: val })}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días de utilidades para alícuota
              </span>
              <input
                type="number"
                min={30}
                max={120}
                value={contexto.dias_utilidades_anuales}
                onChange={(e) => onActualizarContexto({ dias_utilidades_anuales: e.target.value })}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
          </div>

          <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] space-y-3">
            <p className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
              Salarios de meses anteriores (opcional · para promedios Art. 121–122 o aumentos previos)
            </p>
            <form
              onSubmit={agregarTramoSalarial}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  Fecha de vigencia
                </span>
                <input
                  type="date"
                  value={histFecha}
                  onChange={(e) => setHistFecha(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  Salario básico mensual
                </span>
                <MontoVenezolanoInput
                  value={histBasico}
                  onChange={setHistBasico}
                  placeholder="Ej. 250.000"
                  className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  Comisiones / variable mes
                </span>
                <MontoVenezolanoInput
                  value={histComisiones}
                  onChange={setHistComisiones}
                  placeholder="0,00"
                  className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                />
              </label>
              <button type="submit" className={AMANO_BTN_SECONDARY}>
                + Agregar tramo
              </button>
            </form>
            {contexto.historial_salarial.length > 0 && (
              <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
                {contexto.historial_salarial.map((h) => (
                  <div key={h.id} className="py-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-[#3E5343] dark:text-[#D7D2C2]">
                      {h.fecha_vigencia} · Básico:{' '}
                      {formatMonto(h.salario_basico_mensual, h.moneda)} · Variable:{' '}
                      {formatMonto(h.comisiones_promedio_mensual, h.moneda)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onActualizarContexto({
                          historial_salarial: contexto.historial_salarial.filter(
                            (x) => x.id !== h.id
                          ),
                        })
                      }
                      className="text-[#8A2F28] dark:text-[#EB8B83] amano-icon-mono p-1.5"
                      aria-label="Eliminar tramo salarial"
                    >
                      <IconEliminar className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {barraAccionCalcular('Calcular salario y bases')}
        </section>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'salario',
              etiqueta_calculo: 'Salario Normal e Integral',
              total_referencial: salarios.salario_integral_mensual,
              resumen_corto: `Diario normal ${formatMonto(salarios.salario_normal_diario, salarios.moneda)} · Integral ${formatMonto(salarios.salario_integral_diario, salarios.moneda)}`,
            })
          }
        />
      </div>
    );
  }

  if (tipo === 'horas_extras' && calcHorasExtras) {
    const resUniversal: ResultadoCalculoUniversal = {
      titulo:
        'Horas Extras, Bono Nocturno, Feriados y Recargos de Jornada (Arts. 117–120 y 173 LOTTT)',
      subtitulo: `Jornada ${calcHorasExtras.jornada} (${calcHorasExtras.horas_diarias_jornada} h/día · tope ${calcHorasExtras.limite_semanal_horas} h/semana)`,
      nombre_archivo_base: 'Horas_Extras_y_Jornada_LOTTT',
      moneda: calcHorasExtras.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaEgresoReal,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: esEgreso,
      antiguedad: antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes`,
      base_salarial_utilizada: `Hora ordinaria ${formatMonto(calcHorasExtras.salario_por_hora, calcHorasExtras.moneda)}/h · Día ${formatMonto(calcHorasExtras.salario_normal_diario, calcHorasExtras.moneda)}`,
      periodo_calculado: 'Conceptos ingresados en el período',
      dias_considerados: `HE Diurnas: ${horasExtrasDiurnas}h · HE Noct.: ${horasExtrasNocturnas}h · Noct.: ${horasNocturnasOrd}h · Fer./Desc.: ${Number(diasFeriadosTrab) + Number(diasDescansoTrab)}d`,
      total_etiqueta: 'Total neto de recargos y conceptos de jornada',
      total_general: calcHorasExtras.total_neto_conceptos,
      subtotales: [
        {
          etiqueta: 'Hora ordinaria',
          valor: formatMonto(calcHorasExtras.salario_por_hora, calcHorasExtras.moneda),
        },
        {
          etiqueta: 'Valor hora extra diurna (+50%)',
          valor: formatMonto(calcHorasExtras.valor_hora_extra_diurna, calcHorasExtras.moneda),
        },
        {
          etiqueta: 'Valor hora extra nocturna (+30% +50%)',
          valor: formatMonto(calcHorasExtras.valor_hora_extra_nocturna, calcHorasExtras.moneda),
        },
        {
          etiqueta: 'Recargo bono nocturno/h (+30%)',
          valor: formatMonto(
            calcHorasExtras.valor_recargo_hora_nocturna,
            calcHorasExtras.moneda
          ),
        },
      ],
      desglose: calcHorasExtras.desglose,
      observaciones: [
        `Art. 173 LOTTT: la jornada ${calcHorasExtras.jornada} tiene un máximo legal de ${calcHorasExtras.horas_diarias_jornada} horas diarias y ${calcHorasExtras.limite_semanal_horas} horas semanales.`,
      ],
      advertencias: calcHorasExtras.advertencias,
    };

    return (
      <div className="space-y-5">
        <section className={`${AMANO_CARD_CLASS} p-5 space-y-4 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Cantidad de horas y días a calcular
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Introduzca únicamente los recargos que necesita calcular. La tarifa horaria se calcula según la jornada seleccionada.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
              <span>Jornada:</span>
              <select
                value={contexto.jornada}
                onChange={(e) =>
                  onActualizarContexto({
                    jornada: e.target.value as 'diurna' | 'mixta' | 'nocturna',
                  })
                }
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5]"
              >
                <option value="diurna">Diurna (8 h/día)</option>
                <option value="mixta">Mixta (7,5 h/día)</option>
                <option value="nocturna">Nocturna (7 h/día)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Horas extras diurnas
              </span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={horasExtrasDiurnas}
                onChange={(e) => setHorasExtrasDiurnas(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Horas extras nocturnas
              </span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={horasExtrasNocturnas}
                onChange={(e) => setHorasExtrasNocturnas(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Horas bono nocturno
              </span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={horasNocturnasOrd}
                onChange={(e) => setHorasNocturnasOrd(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días feriados trab.
              </span>
              <input
                type="number"
                min={0}
                step="1"
                value={diasFeriadosTrab}
                onChange={(e) => setDiasFeriadosTrab(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Días descanso trab.
              </span>
              <input
                type="number"
                min={0}
                step="1"
                value={diasDescansoTrab}
                onChange={(e) => setDiasDescansoTrab(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                Inasistencias injust.
              </span>
              <input
                type="number"
                min={0}
                step="1"
                value={diasInasistencia}
                onChange={(e) => setDiasInasistencia(e.target.value)}
                className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
          </div>

          {barraAccionCalcular('Calcular horas extras y jornada')}
        </section>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'horas_extras',
              etiqueta_calculo: 'Horas Extras y Jornada Laboral',
              total_referencial: calcHorasExtras.total_neto_conceptos,
              resumen_corto: `Jornada ${calcHorasExtras.jornada} · Hora ord. ${formatMonto(calcHorasExtras.salario_por_hora, calcHorasExtras.moneda)}`,
            })
          }
        />
      </div>
    );
  }

  // 7. ANTICIPOS Y PAGOS LABORALES ACREDITABLES
  if (tipo === 'anticipos' && calcPrestaciones) {
    const totalAnticiposPrest = contexto.anticipos_prestaciones.reduce((a, b) => a + b.monto, 0);
    const totalInteresesPagados = contexto.pagos_intereses.reduce((a, b) => a + b.monto, 0);
    const totalAnticiposUtil = contexto.utilidades_pagadas.reduce(
      (a, b) => a + b.monto_bruto,
      0
    );
    const totalAcreditable = Number(
      (totalAnticiposPrest + totalInteresesPagados + totalAnticiposUtil).toFixed(2)
    );
    const disponibleAnticipo75 = Math.max(
      0,
      Number((calcPrestaciones.limite_anticipo_75_pct - totalAnticiposPrest).toFixed(2))
    );

    const desgloseAnticipos = [
      ...contexto.anticipos_prestaciones.map((a) => ({
        concepto: `Anticipo de prestaciones (${a.fecha}) — ${a.motivo}`,
        cantidad: '1 anticipo',
        base_aplicada: `Tope legal 75%: ${formatMonto(calcPrestaciones.limite_anticipo_75_pct, calcPrestaciones.moneda)}`,
        formula:
          'Se descuenta del saldo de prestaciones y reduce el capital base de intereses desde su fecha',
        monto: a.monto,
        fundamento_legal:
          'Art. 144 LOTTT (anticipo hasta 75% para vivienda, educación o salud)',
        naturaleza: 'deduccion' as const,
      })),
      ...contexto.pagos_intereses.map((p) => ({
        concepto: `Pago previo de intereses sobre prestaciones (${p.fecha})`,
        cantidad: `Año ${p.periodo}`,
        base_aplicada: 'Intereses generados Art. 143',
        formula: 'Se acredita contra los intereses pendientes acumulados',
        monto: p.monto,
        fundamento_legal: 'Art. 143 LOTTT (pago anual de intereses sobre prestaciones)',
        naturaleza: 'deduccion' as const,
      })),
      ...contexto.utilidades_pagadas.map((u) => ({
        concepto: `Anticipo de utilidades (${u.fecha_pago})`,
        cantidad: `Año ${u.anio_fiscal}`,
        base_aplicada: 'Utilidades del ejercicio',
        formula: 'Se descuenta del total de utilidades a liquidar',
        monto: u.monto_bruto,
        fundamento_legal: 'Arts. 131–132 LOTTT',
        naturaleza: 'deduccion' as const,
      })),
    ];

    const resUniversal: ResultadoCalculoUniversal = {
      titulo: 'Anticipos y Pagos Laborales Acreditables (Art. 144 LOTTT)',
      subtitulo:
        'Todos los montos registrados aquí se descuentan automáticamente en Prestaciones, Utilidades y Liquidación',
      nombre_archivo_base: 'Anticipos_y_Pagos_Laborales',
      moneda: calcPrestaciones.moneda,
      trabajador_nombre: nombreCompleto,
      trabajador_cedula: cedulaFmt,
      fecha_ingreso: trabajador.fecha_ingreso,
      fecha_egreso: fechaEgresoReal,
      fecha_corte: fechaCorteEfectiva,
      fecha_corte_o_egreso: fechaCorteEfectiva,
      es_egreso: esEgreso,
      antiguedad: antiguedad.texto,
      salario_utilizado: `${formatMonto(salarios.salario_normal_mensual, salarios.moneda)}/mes`,
      base_salarial_utilizada: `Garantía acumulada: ${formatMonto(calcPrestaciones.garantia_acumulada_total, calcPrestaciones.moneda)}`,
      periodo_calculado: `${trabajador.fecha_ingreso} al ${fechaCorteEfectiva}`,
      dias_considerados: `${desgloseAnticipos.length} movimiento(s) registrados`,
      total_etiqueta: 'Total de anticipos y pagos acreditados',
      total_general: totalAcreditable,
      subtotales: [
        {
          etiqueta: 'Tope máximo anticipo 75% (Art. 144)',
          valor: formatMonto(calcPrestaciones.limite_anticipo_75_pct, calcPrestaciones.moneda),
        },
        {
          etiqueta: 'Cupo aún disponible para anticipo',
          valor: formatMonto(disponibleAnticipo75, calcPrestaciones.moneda),
        },
        {
          etiqueta: 'Saldo neto prestaciones tras anticipos',
          valor: formatMonto(calcPrestaciones.saldo_neto_prestaciones, calcPrestaciones.moneda),
        },
      ],
      desglose: desgloseAnticipos,
      observaciones: [
        'Los anticipos de prestaciones sociales solo proceden hasta el 75% de lo depositado o acreditado como garantía (Art. 144 LOTTT), para adquisición/mejora de vivienda, liberación de hipoteca, educación o gastos médicos.',
      ],
      advertencias:
        totalAnticiposPrest > calcPrestaciones.limite_anticipo_75_pct
          ? [
              `Alerta Art. 144 LOTTT: los anticipos registrados (${formatMonto(totalAnticiposPrest, calcPrestaciones.moneda)}) superan el límite legal del 75% de la garantía (${formatMonto(calcPrestaciones.limite_anticipo_75_pct, calcPrestaciones.moneda)}).`,
            ]
          : [],
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:hidden">
          <form
            onSubmit={agregarAnticipoPrestaciones}
            className={`${AMANO_CARD_CLASS} p-5 space-y-3`}
          >
            <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Registrar anticipo de prestaciones (Art. 144)
            </h2>
            <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
              Cupo disponible legal (75%):{' '}
              <strong className="font-mono text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                {formatMonto(disponibleAnticipo75, calcPrestaciones.moneda)}
              </strong>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  Fecha del anticipo
                </span>
                <input
                  type="date"
                  value={nuevoAnticipoFecha}
                  onChange={(e) => setNuevoAnticipoFecha(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  Monto ({calcPrestaciones.moneda === 'VES' ? 'Bs.' : 'US$'})
                </span>
                <MontoVenezolanoInput
                  required
                  placeholder="Ej. 100.000"
                  value={nuevoAnticipoMonto}
                  onChange={setNuevoAnticipoMonto}
                  className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Motivo</span>
              <input
                type="text"
                value={nuevoAnticipoMotivo}
                onChange={(e) => setNuevoAnticipoMotivo(e.target.value)}
                className={AMANO_INPUT_CLASS}
              />
            </label>
            <button type="submit" className={AMANO_BTN_PRIMARY}>
              <IconMas className="w-4 h-4 amano-icon-on-accent" />
              <span>Agregar anticipo</span>
            </button>

            {contexto.anticipos_prestaciones.length > 0 && (
              <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
                {contexto.anticipos_prestaciones.map((a) => (
                  <div key={a.id} className="py-1.5 flex items-center justify-between text-xs">
                    <span className="text-[#3E5343] dark:text-[#D7D2C2]">
                      <strong className="font-mono text-[#263B2B] dark:text-[#F5F1E5]">
                        {a.fecha}
                      </strong>{' '}
                      · {formatMonto(a.monto, calcPrestaciones.moneda)} · {a.motivo}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onActualizarContexto({
                          anticipos_prestaciones: contexto.anticipos_prestaciones.filter(
                            (x) => x.id !== a.id
                          ),
                        })
                      }
                      className="text-[#8A2F28] dark:text-[#EB8B83] p-1.5"
                      aria-label="Eliminar anticipo"
                    >
                      <IconEliminar className="w-4 h-4 amano-icon-mono" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <form onSubmit={agregarPagoInteres} className="space-y-3">
              <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Pagos previos de intereses (Art. 143)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Fecha</span>
                  <input
                    type="date"
                    value={nuevoInteresFecha}
                    onChange={(e) => setNuevoInteresFecha(e.target.value)}
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Monto pagado
                  </span>
                  <MontoVenezolanoInput
                    required
                    placeholder="Ej. 15.000"
                    value={nuevoInteresMonto}
                    onChange={setNuevoInteresMonto}
                    className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>
                <button type="submit" className={AMANO_BTN_SECONDARY}>
                  + Acreditar
                </button>
              </div>
            </form>

            {contexto.pagos_intereses.length > 0 && (
              <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border-t border-[#E2DDD0] dark:border-[#2F4736] pt-1">
                {contexto.pagos_intereses.map((p) => (
                  <div key={p.id} className="py-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#3E5343] dark:text-[#D7D2C2]">
                      {p.fecha} · {formatMonto(p.monto, calcPrestaciones.moneda)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onActualizarContexto({
                          pagos_intereses: contexto.pagos_intereses.filter(
                            (x) => x.id !== p.id
                          ),
                        })
                      }
                      className="text-[#8A2F28] dark:text-[#EB8B83] amano-icon-mono p-1.5"
                      aria-label="Eliminar pago de intereses"
                    >
                      <IconEliminar className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={agregarAnticipoUtilidades}
              className="space-y-3 pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736]"
            >
              <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                Anticipos previos de utilidades
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">Fecha</span>
                  <input
                    type="date"
                    value={nuevoAnticipoUtilFecha}
                    onChange={(e) => setNuevoAnticipoUtilFecha(e.target.value)}
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Monto anticipado
                  </span>
                  <MontoVenezolanoInput
                    required
                    placeholder="Ej. 25.000"
                    value={nuevoAnticipoUtilMonto}
                    onChange={setNuevoAnticipoUtilMonto}
                    className={`${AMANO_INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>
                <button type="submit" className={AMANO_BTN_SECONDARY}>
                  + Acreditar
                </button>
              </div>
            </form>

            {contexto.utilidades_pagadas.length > 0 && (
              <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] border-t border-[#E2DDD0] dark:border-[#2F4736] pt-1">
                {contexto.utilidades_pagadas.map((u) => (
                  <div key={u.id} className="py-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#3E5343] dark:text-[#D7D2C2]">
                      {u.fecha_pago} · {formatMonto(u.monto_bruto, calcPrestaciones.moneda)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onActualizarContexto({
                          utilidades_pagadas: contexto.utilidades_pagadas.filter(
                            (x) => x.id !== u.id
                          ),
                        })
                      }
                      className="text-[#8A2F28] dark:text-[#EB8B83] amano-icon-mono p-1.5"
                      aria-label="Eliminar anticipo de utilidades"
                    >
                      <IconEliminar className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <RrhhResultadoView
          resultadoRef={resultadoRef}
          resultado={resUniversal}
          empresaRef={empresa}
          onAbrirVistaPrevia={onAbrirVistaPrevia}
          onVolverCalculadores={onVolverCalculadores}
          onModificarDatos={onModificarDatos}
          onNuevoCalculo={onNuevoCalculo}
          onGuardarCalculo={() =>
            onGuardarCalculo({
              tipo_calculo: 'anticipos',
              etiqueta_calculo: 'Anticipos y Pagos Acreditables',
              total_referencial: totalAcreditable,
              resumen_corto: `${desgloseAnticipos.length} movimiento(s) descontados`,
            })
          }
        />
      </div>
    );
  }

  return null;
};
