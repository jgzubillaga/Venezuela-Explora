/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modal de Vista Previa en Vivo para documentos legales laborales antes de descargar PDF o Excel/CSV.
 */

import React from 'react';
import { Download, FileSpreadsheet, FileText, X } from 'lucide-react';
import type { VistaPreviaDocumento } from '../../services/rrhhDocumentsService';

interface Props {
  documento: VistaPreviaDocumento | null;
  onCerrar: () => void;
}

export const RrhhPreviewModal: React.FC<Props> = ({ documento, onCerrar }) => {
  if (!documento) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa: ${documento.titulo}`}
      onClick={onCerrar}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del visor */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00277A] text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">Vista previa del documento</h3>
              <p className="text-[11px] text-slate-500 truncate">{documento.titulo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition"
            aria-label="Cerrar vista previa"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hoja simulada */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden max-w-2xl mx-auto">
            {/* Banda tricolor discreta */}
            <div className="grid grid-cols-3 h-1">
              <div className="bg-[#F8D800]" />
              <div className="bg-[#00277A]" />
              <div className="bg-[#C80010]" />
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {/* Membrete */}
              <div className="border-b border-slate-200 pb-3">
                <p className="text-sm font-bold text-[#00277A]">{documento.empresa.razon_social}</p>
                <p className="text-[11px] text-slate-500">
                  RIF: {documento.empresa.rif} · {documento.empresa.direccion_fiscal}
                </p>
                <h4 className="text-base font-bold text-slate-900 uppercase tracking-tight mt-2.5">
                  {documento.titulo}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">{documento.subtitulo}</p>
              </div>

              {/* Bloque trabajador */}
              {documento.trabajador && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 text-xs grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div>
                    <span className="text-slate-500">Trabajador: </span>
                    <span className="font-semibold text-slate-900">{documento.trabajador.nombre}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Cédula: </span>
                    <span className="font-semibold text-slate-900">{documento.trabajador.cedula}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Cargo: </span>
                    <span className="font-medium text-slate-800">{documento.trabajador.cargo}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Dpto.: </span>
                    <span className="font-medium text-slate-800">{documento.trabajador.departamento}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Ingreso: </span>
                    <span className="font-medium text-slate-800">{documento.trabajador.fecha_ingreso}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Contrato: </span>
                    <span className="font-medium text-slate-800">{documento.trabajador.contrato}</span>
                  </div>
                </div>
              )}

              {/* Párrafos narrativos */}
              {documento.parrafos && documento.parrafos.length > 0 && (
                <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  {documento.parrafos.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              )}

              {/* Tabla de conceptos */}
              {documento.filas && documento.filas.length > 0 && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-[#00277A] text-white text-[11px] font-semibold px-3 py-2 flex items-center justify-between">
                    <span>CONCEPTO, FÓRMULA Y FUNDAMENTO LEGAL</span>
                    <span>MONTO</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {documento.filas.map((f, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900">{f.concepto}</p>
                          {f.detalle && <p className="text-[11px] text-slate-500 mt-0.5">{f.detalle}</p>}
                        </div>
                        <span
                          className={`text-xs font-bold tabular-nums shrink-0 ${
                            f.naturaleza === 'deduccion' ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {f.naturaleza === 'deduccion' ? '− ' : ''}
                          {f.monto}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Totales */}
              {documento.totales && documento.totales.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                  {documento.totales.map((tot, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between text-xs ${
                        tot.destacado ? 'pt-1.5 border-t border-slate-200 text-sm font-bold text-[#00277A]' : 'text-slate-700'
                      }`}
                    >
                      <span>{tot.etiqueta}</span>
                      <span className="tabular-nums font-bold">{tot.valor}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Advertencias */}
              {documento.advertencias && documento.advertencias.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
                  <p className="text-[11px] font-bold text-amber-900">Observaciones legales:</p>
                  {documento.advertencias.map((adv, idx) => (
                    <p key={idx} className="text-[11px] text-amber-800">
                      • {adv}
                    </p>
                  ))}
                </div>
              )}

              {/* Firmas */}
              <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[11px] text-slate-500">
                <div className="border-t border-slate-300 pt-1.5">Por la Entidad de Trabajo</div>
                <div className="border-t border-slate-300 pt-1.5">Firma y Huella del Trabajador</div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie de acciones */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCerrar}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Cerrar
          </button>
          {documento.onDescargarCsv && (
            <button
              type="button"
              onClick={documento.onDescargarCsv}
              className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Descargar Excel/CSV
            </button>
          )}
          <button
            type="button"
            onClick={documento.onDescargarPdf}
            className="px-4 py-2 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" /> Descargar PDF
          </button>
        </div>
      </div>
    </div>
  );
};
