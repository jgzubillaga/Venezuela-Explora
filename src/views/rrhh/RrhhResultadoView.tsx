/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Presentación Completa y Vertical de Resultados en la PWA — Calculadora Laboral Venezuela.
 * Muestra los 17 elementos obligatorios del cálculo de forma extensa, directa y ordenada
 * con desplazamiento vertical natural, sin scroll horizontal en móvil y sin ocultar detalles.
 */

import React, { useMemo } from 'react';
import {
  IconAlerta,
  IconDescargar,
  IconEditar,
  IconFavoritos,
  IconHojaCalculo,
  IconImpresora,
  IconInfo,
  IconReiniciar,
  IconVolver,
} from '../../components/brand/AManoIcons';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
} from '../../components/ui/DesignSystem';
import {
  csvResultadoUniversal,
  formatMonto,
  generarExplicacionSencillaConcepto,
  pdfResultadoUniversal,
  ResultadoCalculoUniversal,
  VistaPreviaDocumento,
} from '../../services/rrhhDocumentsService';
import type { EmpresaConfig } from '../../rrhh/types';

interface Props {
  resultado: ResultadoCalculoUniversal;
  empresaRef: EmpresaConfig;
  onAbrirVistaPrevia?: (doc: VistaPreviaDocumento) => void;
  onGuardarCalculo: () => void;
  onVolverCalculadores?: () => void;
  onModificarDatos?: () => void;
  onNuevoCalculo?: () => void;
  contenidoAdicional?: React.ReactNode;
  resultadoRef?: React.RefObject<HTMLElement | null>;
}

export const RrhhResultadoView: React.FC<Props> = ({
  resultado,
  onGuardarCalculo,
  onVolverCalculadores,
  onModificarDatos,
  onNuevoCalculo,
  contenidoAdicional,
  resultadoRef,
}) => {
  const fechaElaboracion = useMemo(() => {
    if (resultado.fecha_elaboracion) return resultado.fecha_elaboracion;
    return new Date().toLocaleString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [resultado.fecha_elaboracion, resultado.total_general, resultado.fecha_corte_o_egreso]);

  const fechaCorte = resultado.fecha_corte || resultado.fecha_corte_o_egreso;
  const fechaEgresoMostrada =
    resultado.fecha_egreso ||
    (resultado.es_egreso ? resultado.fecha_corte_o_egreso : 'No aplica (relación vigente)');

  const resultadoConFecha: ResultadoCalculoUniversal = {
    ...resultado,
    fecha_corte: fechaCorte,
    fecha_elaboracion: fechaElaboracion,
  };

  const handleImprimir = () => {
    window.print();
  };

  return (
    <article
      ref={resultadoRef}
      aria-label={`Resultado de ${resultado.titulo}`}
      className={`${AMANO_CARD_CLASS} overflow-hidden print:border-0 print:rounded-none print:bg-white`}
    >
      {/* 1. TÍTULO DEL CÁLCULO */}
      <header className="p-5 sm:p-7 border-b border-[#E2E7EE] dark:border-[#233854] space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
          Resultado completo del cálculo laboral · A MANO
        </p>
        <h3 className="text-lg sm:text-2xl font-black text-[#102A43] dark:text-[#F5F7FA] leading-snug text-balance">
          {resultado.titulo}
        </h3>
        <p className="text-xs sm:text-sm text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
          {resultado.subtitulo}
        </p>
      </header>

      {/* 2 al 9. FICHA COMPLETA DE DATOS Y PARÁMETROS DEL CÁLCULO */}
      <section
        aria-label="Datos del trabajador y parámetros utilizados"
        className="px-5 sm:px-7 py-5 bg-[#F1F3F6]/75 dark:bg-[#0D1726]/70 border-b border-[#E2E7EE] dark:border-[#233854]"
      >
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE] mb-3.5">
          Identificación, fechas y bases salariales aplicadas
        </h4>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-xs">
          {/* 2. Datos de identificación del trabajador */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">Trabajador</dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold text-sm mt-0.5 break-words">
              {resultado.trabajador_nombre}
            </dd>
            <dd className="text-[#334E68] dark:text-[#CBD5E1] font-mono tabular-nums mt-0.5">
              C.I.: {resultado.trabajador_cedula || 'No indicada'}
            </dd>
          </div>

          {/* 3. Fecha de ingreso */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">Fecha de ingreso</dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold font-mono tabular-nums text-sm mt-0.5">
              {resultado.fecha_ingreso}
            </dd>
          </div>

          {/* 4. Fecha de egreso (si corresponde) */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">Fecha de egreso</dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold font-mono tabular-nums text-sm mt-0.5">
              {fechaEgresoMostrada}
            </dd>
          </div>

          {/* 5. Fecha de corte */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">
              Fecha de corte del cálculo
            </dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold font-mono tabular-nums text-sm mt-0.5">
              {fechaCorte}
            </dd>
          </div>

          {/* 6. Salario informado */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">Salario informado</dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold tabular-nums mt-0.5 break-words">
              {resultado.salario_utilizado}
            </dd>
          </div>

          {/* 7. Base salarial utilizada */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">
              Base salarial utilizada
            </dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold tabular-nums mt-0.5 break-words">
              {resultado.base_salarial_utilizada}
            </dd>
          </div>

          {/* 8. Período computado */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">Período computado</dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold mt-0.5 break-words">
              {resultado.periodo_calculado}
            </dd>
          </div>

          {/* 9. Días y años considerados */}
          <div>
            <dt className="text-[#627D98] dark:text-[#8EA4BE] font-semibold">
              Días y años considerados
            </dt>
            <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold mt-0.5 break-words">
              {resultado.antiguedad}
            </dd>
            <dd className="text-[#334E68] dark:text-[#CBD5E1] tabular-nums mt-0.5 break-words">
              {resultado.dias_considerados}
            </dd>
          </div>
        </dl>
      </section>

      {/* 10, 11, 12, 13. DESGLOSE DETALLADO DE CONCEPTOS */}
      <section aria-label="Desglose detallado de conceptos" className="px-5 sm:px-7 py-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <h4 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
            Desglose detallado de conceptos ({resultado.desglose.length})
          </h4>
          <span className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
            Cada concepto muestra monto, fórmula aplicada, explicación sencilla y fundamento legal.
          </span>
        </div>

        {resultado.desglose.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#627D98] dark:text-[#8EA4BE]">
            No se generaron conceptos monetarios con los parámetros ingresados.
          </div>
        ) : (
          <ol className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
            {resultado.desglose.map((item, idx) => {
              const esDeduccion = item.naturaleza === 'deduccion';
              const esInformativo = item.naturaleza === 'informativo';
              const etiquetaTipo = esDeduccion
                ? 'Deducción / Descuento'
                : esInformativo
                ? 'Referencia informativa'
                : 'Asignación / Derecho';
              const explicacion = generarExplicacionSencillaConcepto(item, resultado.moneda);

              return (
                <li key={`${item.concepto}-${idx}`} className="py-4 sm:py-5 space-y-2.5">
                  {/* Cabecera del concepto y monto */}
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-xs font-mono text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <h5 className="text-sm sm:text-[15px] font-black text-[#102A43] dark:text-[#F5F7FA] break-words">
                          {item.concepto}
                        </h5>
                      </div>
                      <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`font-bold ${
                            esDeduccion
                              ? 'text-[#B91C2E] dark:text-[#E34A59]'
                              : esInformativo
                              ? 'text-[#334E68] dark:text-[#CBD5E1]'
                              : 'text-[#1456A0] dark:text-[#63A4FF]'
                          }`}
                        >
                          {etiquetaTipo}
                        </span>
                        {item.cantidad && (
                          <>
                            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#233854]">
                              ·
                            </span>
                            <span className="tabular-nums text-[#334E68] dark:text-[#CBD5E1]">
                              Cantidad / Días: {item.cantidad}
                            </span>
                          </>
                        )}
                        {item.base_aplicada && (
                          <>
                            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#233854]">
                              ·
                            </span>
                            <span className="tabular-nums text-[#334E68] dark:text-[#CBD5E1]">
                              Base: {item.base_aplicada}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div
                      className={`text-base sm:text-lg font-black font-mono tabular-nums shrink-0 ${
                        esDeduccion
                          ? 'text-[#B91C2E] dark:text-[#E34A59]'
                          : esInformativo
                          ? 'text-[#334E68] dark:text-[#CBD5E1]'
                          : 'text-[#102A43] dark:text-[#F5F7FA]'
                      }`}
                    >
                      {esDeduccion ? '− ' : ''}
                      {formatMonto(item.monto, resultado.moneda)}
                    </div>
                  </div>

                  {/* 11. Fórmula aplicada · 12. Explicación sencilla · 13. Fundamento legal */}
                  <dl className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-[#627D98] dark:text-[#8EA4BE]">
                        Fórmula aplicada
                      </dt>
                      <dd className="font-mono text-[11px] sm:text-xs text-[#102A43] dark:text-[#F5F7FA] leading-relaxed break-words">
                        {item.formula}
                      </dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-[#627D98] dark:text-[#8EA4BE]">
                        Explicación sencilla
                      </dt>
                      <dd className="text-[#334E68] dark:text-[#CBD5E1] leading-relaxed break-words">
                        {explicacion}
                      </dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-[#627D98] dark:text-[#8EA4BE]">
                        Fundamento legal
                      </dt>
                      <dd className="text-[#102A43] dark:text-[#F5F7FA] font-semibold leading-relaxed break-words">
                        {item.fundamento_legal}
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Detalle técnico adicional completamente desplegado */}
      {contenidoAdicional && (
        <section className="border-t border-[#E2E7EE] dark:border-[#233854]">
          {contenidoAdicional}
        </section>
      )}

      {/* 14. SUBTOTALES */}
      {resultado.subtotales && resultado.subtotales.length > 0 && (
        <section
          aria-label="Subtotales del cálculo"
          className="px-5 sm:px-7 py-4 border-t border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6]/75 dark:bg-[#0D1726]/70 space-y-2.5"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE]">
            Subtotales
          </h4>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 text-xs">
            {resultado.subtotales.map((sub) => (
              <div
                key={sub.etiqueta}
                className="flex items-baseline justify-between gap-3 border-b border-[#E2E7EE]/80 dark:border-[#233854] pb-1.5"
              >
                <dt className="text-[#334E68] dark:text-[#CBD5E1]">{sub.etiqueta}</dt>
                <dd className="text-[#102A43] dark:text-[#F5F7FA] font-bold font-mono tabular-nums text-right shrink-0">
                  {sub.valor}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* 15. TOTAL FINAL DESTACADO */}
      <section
        aria-label="Total final del cálculo"
        className="px-5 sm:px-7 py-5 sm:py-6 border-t border-[#1456A0]/30 dark:border-[#233854] bg-[#102A43] dark:bg-[#0D1726] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:bg-slate-100 print:text-slate-900 print:border-slate-900"
      >
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5C928] print:text-slate-600">
            Total final del cálculo
          </p>
          <p className="text-sm sm:text-base font-black text-white print:text-slate-900">
            {resultado.total_etiqueta}
          </p>
        </div>
        <p className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#F5C928] print:text-slate-900 tracking-tight">
          {formatMonto(resultado.total_general, resultado.moneda)}
        </p>
      </section>

      {/* 16. OBSERVACIONES, ALERTAS Y CONDICIONES LEGALES */}
      {((resultado.observaciones && resultado.observaciones.length > 0) ||
        (resultado.advertencias && resultado.advertencias.length > 0)) && (
        <section
          aria-label="Observaciones, alertas y condiciones legales"
          className="px-5 sm:px-7 py-5 border-t border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6]/55 dark:bg-[#0D1726]/50 space-y-3 text-xs"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE]">
            Observaciones, alertas y condiciones legales
          </h4>
          <ul className="space-y-2.5">
            {resultado.observaciones?.map((obs, idx) => (
              <li
                key={`obs-${idx}`}
                className="flex items-start gap-2.5 text-[#334E68] dark:text-[#CBD5E1]"
              >
                <IconInfo
                  className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] amano-icon-mono shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  <strong className="text-[#102A43] dark:text-[#F5F7FA]">Nota legal: </strong>
                  {obs}
                </p>
              </li>
            ))}
            {resultado.advertencias?.map((adv, idx) => (
              <li
                key={`adv-${idx}`}
                className="flex items-start gap-2.5 text-[#102A43] dark:text-[#F5F7FA]"
              >
                <IconAlerta
                  className="w-4 h-4 text-[#B91C2E] dark:text-[#F5C928] amano-icon-mono shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  <strong className="text-[#B91C2E] dark:text-[#F5C928]">Alerta legal: </strong>
                  {adv}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 17. FECHA DE ELABORACIÓN */}
      <div className="px-5 sm:px-7 py-3.5 border-t border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-[#334E68] dark:text-[#CBD5E1]">
        <span>
          <strong className="text-[#102A43] dark:text-[#F5F7FA]">
            Fecha de elaboración del cálculo:
          </strong>{' '}
          <span className="font-mono tabular-nums">{fechaElaboracion}</span>
        </span>
        <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
          Cálculo referencial conforme a la legislación laboral venezolana vigente (LOTTT).
        </span>
      </div>

      {/* ACCIONES AL FINAL DEL RESULTADO */}
      <footer className="px-5 sm:px-7 py-4 border-t border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6]/75 dark:bg-[#0D1726]/70 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Acciones de navegación y flujo */}
          <div className="flex flex-wrap items-center gap-2">
            {onVolverCalculadores && (
              <button type="button" onClick={onVolverCalculadores} className={AMANO_BTN_SECONDARY}>
                <IconVolver className="w-4 h-4" />
                <span>Volver a los calculadores</span>
              </button>
            )}

            {onModificarDatos && (
              <button type="button" onClick={onModificarDatos} className={AMANO_BTN_SECONDARY}>
                <IconEditar className="w-4 h-4" />
                <span>Modificar datos</span>
              </button>
            )}

            {onNuevoCalculo && (
              <button
                type="button"
                onClick={onNuevoCalculo}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#D7263D] dark:hover:border-[#E34A59] text-[#334E68] dark:text-[#CBD5E1] hover:text-[#B91C2E] dark:hover:text-[#E34A59] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
              >
                <IconReiniciar className="w-4 h-4" />
                <span>Realizar otro cálculo</span>
              </button>
            )}
          </div>

          {/* Acciones de impresión, exportación y guardado */}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleImprimir} className={AMANO_BTN_SECONDARY}>
              <IconImpresora className="w-4 h-4" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={() => pdfResultadoUniversal(resultadoConFecha)}
              className={AMANO_BTN_PRIMARY}
            >
              <IconDescargar className="w-4 h-4 amano-icon-on-accent" />
              <span>Descargar PDF</span>
            </button>

            <button
              type="button"
              onClick={() => csvResultadoUniversal(resultadoConFecha)}
              className={AMANO_BTN_SECONDARY}
            >
              <IconHojaCalculo className="w-4 h-4" />
              <span>Exportar CSV/Excel</span>
            </button>

            <button
              type="button"
              onClick={onGuardarCalculo}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1456A0]/35 dark:border-[#63A4FF]/35 bg-[#1456A0]/8 dark:bg-[#3979C9]/18 hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-[#102A43] dark:text-[#F5F7FA] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
            >
              <IconFavoritos className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Guardar cálculo</span>
            </button>
          </div>
        </div>
      </footer>
    </article>
  );
};
