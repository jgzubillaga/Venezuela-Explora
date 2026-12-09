/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Presentación Completa y Vertical de Resultados en la PWA — Calculadora Laboral Venezuela.
 * Muestra los 17 elementos obligatorios del cálculo de forma extensa, directa y ordenada
 * con desplazamiento vertical natural, sin scroll horizontal en móvil y sin ocultar detalles
 * detrás de pestañas, modales o acordeones cerrados.
 */

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Download,
  Edit3,
  FileSpreadsheet,
  Info,
  Printer,
  RotateCcw,
} from 'lucide-react';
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
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden print:border-0 print:rounded-none"
    >
      {/* 1. TÍTULO DEL CÁLCULO */}
      <header className="p-5 sm:p-7 border-b border-slate-200 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0050B8]">
          Resultado completo del cálculo laboral · A mano
        </p>
        <h3 className="text-lg sm:text-2xl font-bold text-slate-900 leading-snug text-balance">
          {resultado.titulo}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{resultado.subtitulo}</p>
      </header>

      {/* 2 al 9. FICHA COMPLETA DE DATOS Y PARÁMETROS DEL CÁLCULO */}
      <section
        aria-label="Datos del trabajador y parámetros utilizados"
        className="px-5 sm:px-7 py-5 bg-slate-50/70 border-b border-slate-200"
      >
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3.5">
          Identificación, fechas y bases salariales aplicadas
        </h4>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-xs">
          {/* 2. Datos de identificación del trabajador */}
          <div>
            <dt className="text-slate-500 font-medium">Trabajador</dt>
            <dd className="text-slate-900 font-semibold text-sm mt-0.5 break-words">
              {resultado.trabajador_nombre}
            </dd>
            <dd className="text-slate-600 font-mono tabular-nums mt-0.5">
              C.I.: {resultado.trabajador_cedula || 'No indicada'}
            </dd>
          </div>

          {/* 3. Fecha de ingreso */}
          <div>
            <dt className="text-slate-500 font-medium">Fecha de ingreso</dt>
            <dd className="text-slate-900 font-semibold font-mono tabular-nums text-sm mt-0.5">
              {resultado.fecha_ingreso}
            </dd>
          </div>

          {/* 4. Fecha de egreso (si corresponde) */}
          <div>
            <dt className="text-slate-500 font-medium">Fecha de egreso</dt>
            <dd className="text-slate-900 font-semibold font-mono tabular-nums text-sm mt-0.5">
              {fechaEgresoMostrada}
            </dd>
          </div>

          {/* 5. Fecha de corte */}
          <div>
            <dt className="text-slate-500 font-medium">Fecha de corte del cálculo</dt>
            <dd className="text-slate-900 font-semibold font-mono tabular-nums text-sm mt-0.5">
              {fechaCorte}
            </dd>
          </div>

          {/* 6. Salario informado */}
          <div>
            <dt className="text-slate-500 font-medium">Salario informado</dt>
            <dd className="text-slate-900 font-semibold tabular-nums mt-0.5 break-words">
              {resultado.salario_utilizado}
            </dd>
          </div>

          {/* 7. Base salarial utilizada */}
          <div>
            <dt className="text-slate-500 font-medium">Base salarial utilizada</dt>
            <dd className="text-slate-900 font-semibold tabular-nums mt-0.5 break-words">
              {resultado.base_salarial_utilizada}
            </dd>
          </div>

          {/* 8. Período computado */}
          <div>
            <dt className="text-slate-500 font-medium">Período computado</dt>
            <dd className="text-slate-900 font-semibold mt-0.5 break-words">
              {resultado.periodo_calculado}
            </dd>
          </div>

          {/* 9. Días y años considerados */}
          <div>
            <dt className="text-slate-500 font-medium">Días y años considerados</dt>
            <dd className="text-slate-900 font-semibold mt-0.5 break-words">{resultado.antiguedad}</dd>
            <dd className="text-slate-600 tabular-nums mt-0.5 break-words">
              {resultado.dias_considerados}
            </dd>
          </div>
        </dl>
      </section>

      {/* 10, 11, 12, 13. DESGLOSE DETALLADO DE CONCEPTOS (100% VERTICAL, CERO SCROLL HORIZONTAL) */}
      <section aria-label="Desglose detallado de conceptos" className="px-5 sm:px-7 py-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
          <h4 className="text-sm font-bold text-slate-900">
            Desglose detallado de conceptos ({resultado.desglose.length})
          </h4>
          <span className="text-xs text-slate-500">
            Cada concepto muestra monto, fórmula aplicada, explicación sencilla y fundamento legal.
          </span>
        </div>

        {resultado.desglose.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No se generaron conceptos monetarios con los parámetros ingresados.
          </div>
        ) : (
          <ol className="divide-y divide-slate-200">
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
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <h5 className="text-sm sm:text-[15px] font-bold text-slate-900 break-words">
                          {item.concepto}
                        </h5>
                      </div>
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`font-semibold ${
                            esDeduccion
                              ? 'text-red-700'
                              : esInformativo
                              ? 'text-slate-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {etiquetaTipo}
                        </span>
                        {item.cantidad && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="tabular-nums text-slate-700">
                              Cantidad / Días: {item.cantidad}
                            </span>
                          </>
                        )}
                        {item.base_aplicada && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="tabular-nums text-slate-700">
                              Base: {item.base_aplicada}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div
                      className={`text-base sm:text-lg font-bold font-mono tabular-nums shrink-0 ${
                        esDeduccion
                          ? 'text-red-700'
                          : esInformativo
                          ? 'text-slate-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {esDeduccion ? '− ' : ''}
                      {formatMonto(item.monto, resultado.moneda)}
                    </div>
                  </div>

                  {/* 11. Fórmula aplicada · 12. Explicación sencilla · 13. Fundamento legal */}
                  <dl className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Fórmula aplicada
                      </dt>
                      <dd className="font-mono text-[11px] sm:text-xs text-slate-800 leading-relaxed break-words">
                        {item.formula}
                      </dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Explicación sencilla
                      </dt>
                      <dd className="text-slate-700 leading-relaxed break-words">{explicacion}</dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Fundamento legal
                      </dt>
                      <dd className="text-slate-800 font-medium leading-relaxed break-words">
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

      {/* Detalle técnico adicional completamente desplegado (ej. trimestres de prestaciones o períodos vacacionales) */}
      {contenidoAdicional && (
        <section className="border-t border-slate-200">{contenidoAdicional}</section>
      )}

      {/* 14. SUBTOTALES */}
      {resultado.subtotales && resultado.subtotales.length > 0 && (
        <section
          aria-label="Subtotales del cálculo"
          className="px-5 sm:px-7 py-4 border-t border-slate-200 bg-slate-50/70 space-y-2.5"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Subtotales</h4>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 text-xs">
            {resultado.subtotales.map((sub) => (
              <div
                key={sub.etiqueta}
                className="flex items-baseline justify-between gap-3 border-b border-slate-200/70 pb-1.5"
              >
                <dt className="text-slate-600">{sub.etiqueta}</dt>
                <dd className="text-slate-900 font-semibold font-mono tabular-nums text-right shrink-0">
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
        className="px-5 sm:px-7 py-5 sm:py-6 border-t-2 border-[#00277A] bg-[#00277A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:bg-slate-100 print:text-slate-900 print:border-slate-900"
      >
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200 print:text-slate-600">
            Total final del cálculo
          </p>
          <p className="text-sm sm:text-base font-bold text-white print:text-slate-900">
            {resultado.total_etiqueta}
          </p>
        </div>
        <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#F8D800] print:text-slate-900 tracking-tight">
          {formatMonto(resultado.total_general, resultado.moneda)}
        </p>
      </section>

      {/* 16. OBSERVACIONES, ALERTAS Y CONDICIONES LEGALES */}
      {((resultado.observaciones && resultado.observaciones.length > 0) ||
        (resultado.advertencias && resultado.advertencias.length > 0)) && (
        <section
          aria-label="Observaciones, alertas y condiciones legales"
          className="px-5 sm:px-7 py-5 border-t border-slate-200 bg-slate-50/50 space-y-3 text-xs"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Observaciones, alertas y condiciones legales
          </h4>
          <ul className="space-y-2.5">
            {resultado.observaciones?.map((obs, idx) => (
              <li key={`obs-${idx}`} className="flex items-start gap-2.5 text-slate-700">
                <Info className="w-4 h-4 text-[#0050B8] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="text-slate-900">Nota legal: </strong>
                  {obs}
                </p>
              </li>
            ))}
            {resultado.advertencias?.map((adv, idx) => (
              <li key={`adv-${idx}`} className="flex items-start gap-2.5 text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="text-amber-900">Alerta legal: </strong>
                  {adv}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 17. FECHA DE ELABORACIÓN */}
      <div className="px-5 sm:px-7 py-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-slate-600">
        <span>
          <strong className="text-slate-800">Fecha de elaboración del cálculo:</strong>{' '}
          <span className="font-mono tabular-nums">{fechaElaboracion}</span>
        </span>
        <span className="text-[11px] text-slate-500">
          Cálculo referencial conforme a la legislación laboral venezolana vigente (LOTTT).
        </span>
      </div>

      {/* ACCIONES AL FINAL DEL RESULTADO (OCULTAS AL IMPRIMIR) */}
      <footer className="px-5 sm:px-7 py-4 border-t border-slate-200 bg-slate-50/70 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Acciones de navegación y flujo */}
          <div className="flex flex-wrap items-center gap-2">
            {onVolverCalculadores && (
              <button
                type="button"
                onClick={onVolverCalculadores}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver a los calculadores
              </button>
            )}

            {onModificarDatos && (
              <button
                type="button"
                onClick={onModificarDatos}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Modificar datos
              </button>
            )}

            {onNuevoCalculo && (
              <button
                type="button"
                onClick={onNuevoCalculo}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-red-600 text-slate-700 hover:text-red-700 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Realizar otro cálculo
              </button>
            )}
          </div>

          {/* Acciones de impresión, exportación y guardado */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleImprimir}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>

            <button
              type="button"
              onClick={() => pdfResultadoUniversal(resultadoConFecha)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#00277A] hover:bg-[#001D5E] text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar PDF
            </button>

            <button
              type="button"
              onClick={() => csvResultadoUniversal(resultadoConFecha)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Exportar CSV/Excel
            </button>

            <button
              type="button"
              onClick={onGuardarCalculo}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Guardar cálculo
            </button>
          </div>
        </div>
      </footer>
    </article>
  );
};
