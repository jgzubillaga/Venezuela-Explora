/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modal de Vista Previa en Vivo para documentos legales laborales antes de descargar PDF o Excel/CSV.
 */

import React, { useEffect } from 'react';
import {
  IconCerrar,
  IconDescargar,
  IconDocumentos,
  IconHojaCalculo,
} from '../../components/brand/AManoIcons';
import { AMANO_BTN_PRIMARY, AMANO_BTN_SECONDARY } from '../../components/ui/DesignSystem';
import type { VistaPreviaDocumento } from '../../services/rrhhDocumentsService';

interface Props {
  documento: VistaPreviaDocumento | null;
  onCerrar: () => void;
}

export const RrhhPreviewModal: React.FC<Props> = ({ documento, onCerrar }) => {
  useEffect(() => {
    if (!documento) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [documento, onCerrar]);

  if (!documento) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111B14]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-5 amano-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa: ${documento.titulo}`}
      onClick={onCerrar}
    >
      <div
        className="bg-white dark:bg-[#1A291E] rounded-t-3xl sm:rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden vx-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del visor */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent flex items-center justify-center shrink-0">
              <IconDocumentos className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] truncate">
                Vista previa del documento
              </h3>
              <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] truncate">
                {documento.titulo}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[40px] min-w-[40px] rounded-xl text-[#5C6E5F] dark:text-[#A3B09A] hover:bg-white dark:hover:bg-[#213326] hover:text-[#263B2B] dark:hover:text-[#F5F1E5] flex items-center justify-center transition"
            aria-label="Cerrar vista previa"
          >
            <IconCerrar className="w-4 h-4" />
          </button>
        </div>

        {/* Hoja simulada */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#F5F1E5]/75 dark:bg-[#111B14]/85">
          <div className="bg-white dark:bg-[#1A291E] border border-[#E2DDD0] dark:border-[#2F4736] rounded-2xl shadow-xs overflow-hidden max-w-2xl mx-auto">
            {/* Banda de identidad A MANO */}
            <div className="grid grid-cols-3 h-1">
              <div className="bg-[#718653]" />
              <div className="bg-[#173F46]" />
              <div className="bg-[#B7C77A]" />
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {/* Membrete */}
              <div className="border-b border-[#E2DDD0] dark:border-[#2F4736] pb-3">
                <p className="text-sm font-black text-[#173F46] dark:text-[#B7C77A]">
                  {documento.empresa.razon_social}
                </p>
                <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                  RIF: {documento.empresa.rif} · {documento.empresa.direccion_fiscal}
                </p>
                <h4 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5] tracking-tight mt-2.5">
                  {documento.titulo}
                </h4>
                <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-0.5">
                  {documento.subtitulo}
                </p>
              </div>

              {/* Bloque trabajador */}
              {documento.trabajador && (
                <div className="bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl p-3 text-xs grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <div>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Trabajador: </span>
                    <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                      {documento.trabajador.nombre}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Cédula: </span>
                    <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                      {documento.trabajador.cedula}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Cargo: </span>
                    <span className="font-semibold text-[#3E5343] dark:text-[#D7D2C2]">
                      {documento.trabajador.cargo}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Dpto.: </span>
                    <span className="font-semibold text-[#3E5343] dark:text-[#D7D2C2]">
                      {documento.trabajador.departamento}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Ingreso: </span>
                    <span className="font-semibold text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
                      {documento.trabajador.fecha_ingreso}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A]">Contrato: </span>
                    <span className="font-semibold text-[#3E5343] dark:text-[#D7D2C2]">
                      {documento.trabajador.contrato}
                    </span>
                  </div>
                </div>
              )}

              {/* Párrafos narrativos */}
              {documento.parrafos && documento.parrafos.length > 0 && (
                <div className="space-y-2.5 text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
                  {documento.parrafos.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              )}

              {/* Tabla de conceptos */}
              {documento.filas && documento.filas.length > 0 && (
                <div className="border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl overflow-hidden">
                  <div className="bg-[#173F46] dark:bg-[#213326] text-[#F5F1E5] text-[11px] font-bold px-3 py-2 flex items-center justify-between">
                    <span>Concepto, fórmula y fundamento legal</span>
                    <span>Monto</span>
                  </div>
                  <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
                    {documento.filas.map((f, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                            {f.concepto}
                          </p>
                          {f.detalle && (
                            <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
                              {f.detalle}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-xs font-black tabular-nums shrink-0 ${
                            f.naturaleza === 'deduccion'
                              ? 'text-[#8A2F28] dark:text-[#EB8B83]'
                              : 'text-[#263B2B] dark:text-[#F5F1E5]'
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
                <div className="bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] rounded-xl p-3 space-y-1.5">
                  {documento.totales.map((tot, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between text-xs ${
                        tot.destacado
                          ? 'pt-1.5 border-t border-[#E2DDD0] dark:border-[#2F4736] text-sm font-black text-[#173F46] dark:text-[#B7C77A]'
                          : 'text-[#3E5343] dark:text-[#D7D2C2]'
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
                <div className="bg-[#9A6324]/10 dark:bg-[#9A6324]/20 border border-[#9A6324]/30 rounded-xl p-3 space-y-1">
                  <p className="text-[11px] font-bold text-[#87551B] dark:text-[#E5B875]">
                    Observaciones legales:
                  </p>
                  {documento.advertencias.map((adv, idx) => (
                    <p key={idx} className="text-[11px] text-[#7C4D16] dark:text-[#F5F1E5]">
                      • {adv}
                    </p>
                  ))}
                </div>
              )}

              {/* Firmas */}
              <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                <div className="border-t border-[#C7BFA9] dark:border-[#2F4736] pt-1.5">
                  Por la Entidad de Trabajo
                </div>
                <div className="border-t border-[#C7BFA9] dark:border-[#2F4736] pt-1.5">
                  Firma y Huella del Trabajador
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie de acciones */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#E2DDD0] dark:border-[#2F4736] bg-white dark:bg-[#1A291E] flex flex-wrap items-center justify-end gap-2 pb-safe">
          <button type="button" onClick={onCerrar} className={AMANO_BTN_SECONDARY}>
            Cerrar
          </button>
          {documento.onDescargarCsv && (
            <button
              type="button"
              onClick={documento.onDescargarCsv}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#718653]/40 bg-[#718653]/14 dark:bg-[#718653]/25 text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
            >
              <IconHojaCalculo className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A]" />
              <span>Descargar Excel/CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={documento.onDescargarPdf}
            className={AMANO_BTN_PRIMARY}
          >
            <IconDescargar className="w-4 h-4 amano-icon-on-accent" />
            <span>Descargar PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
