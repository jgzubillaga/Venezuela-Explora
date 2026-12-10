import React, { useState, useEffect } from 'react';
import {
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
} from '../../components/ui/DesignSystem';
import {
  IconCheckCirculo,
  IconEscudo,
  IconFiltro,
  IconReloj,
  IconSinResultados,
} from '../../components/brand/AManoIcons';

interface ObligacionFiscal {
  id: string;
  tributo: string;
  nombreTributo: string;
  descripcion: string;
  tipoContribuyente: string[];
  terminalRifAplica: string;
  terminalesNumericos: number[];
  periodoImpositivo: string;
  fechaLimite: string;
  fechaLimiteFormateada: string;
  baseLegal: string;
  gacetaOProvidencia: string;
  frecuencia: string;
  estadoVerificacion: string;
  instruccionesPago?: string;
}

export const CalendarioTributarioView: React.FC = () => {
  const [tipoFiltro, setTipoFiltro] = useState<string>('todos');
  const [terminalFiltro, setTerminalFiltro] = useState<string>('todos');
  const [tributoFiltro, setTributoFiltro] = useState<string>('todos');
  const [obligaciones, setObligaciones] = useState<ObligacionFiscal[]>([]);
  const [cargando, setCargando] = useState(false);

  const consultarCalendario = async () => {
    setCargando(true);
    try {
      const params = new URLSearchParams();
      if (tipoFiltro !== 'todos') params.append('tipo', tipoFiltro);
      if (terminalFiltro !== 'todos') params.append('terminal', terminalFiltro);
      if (tributoFiltro !== 'todos') params.append('tributo', tributoFiltro);

      const res = await fetch(`/api/servicios/calendario?${params.toString()}`);
      const data = await res.json();
      setObligaciones(data.obligaciones || []);
    } catch (err) {
      console.error('Error al consultar calendario tributario:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    consultarCalendario();
  }, [tipoFiltro, terminalFiltro, tributoFiltro]);

  return (
    <div className="space-y-6">
      <div className={`${AMANO_CARD_CLASS} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black text-[#173F46] dark:text-[#B7C77A] uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-[#173F46] dark:bg-[#B7C77A]" />
              <span>SENIAT · Administración Tributaria Nacional</span>
              <span className="opacity-40">·</span>
              <span className="text-[#5C6E5F] dark:text-[#A3B09A] font-medium">Ejercicio Fiscal 2026</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Calendario y Obligaciones Tributarias 2026
            </h2>
            <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-1 max-w-2xl">
              Cronograma oficial de vencimientos para Sujetos Pasivos Especiales (SPE), Contribuyentes Ordinarios y Personas Naturales según el terminal de RIF.
            </p>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-[#173F46]/10 dark:bg-[#173F46]/35 border border-[#173F46]/25 text-xs font-black text-[#173F46] dark:text-[#9FD0D6] self-start sm:self-center">
            SNAT/2025/000109
          </span>
        </div>
      </div>

      <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
        <div className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-[#E2DDD0] dark:border-[#2F4736]">
          <IconFiltro className="w-4 h-4" />
          <span>Filtros de Segmentación Fiscal</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider mb-1">
              Tipo de Contribuyente
            </label>
            <select value={tipoFiltro} onChange={(e) => setTipoFiltro(e.target.value)} className={AMANO_INPUT_CLASS}>
              <option value="todos">Todos los Contribuyentes</option>
              <option value="especial">Sujetos Pasivos Especiales (SPE)</option>
              <option value="ordinario">Contribuyentes Ordinarios</option>
              <option value="persona_natural">Personas Naturales</option>
              <option value="persona_juridica">Personas Jurídicas</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider mb-1">
              Último Dígito del RIF (SPE)
            </label>
            <select value={terminalFiltro} onChange={(e) => setTerminalFiltro(e.target.value)} className={AMANO_INPUT_CLASS}>
              <option value="todos">Todos los Terminales</option>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                <option key={d} value={String(d)}>Terminal {d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider mb-1">
              Impuesto u Obligación
            </label>
            <select value={tributoFiltro} onChange={(e) => setTributoFiltro(e.target.value)} className={AMANO_INPUT_CLASS}>
              <option value="todos">Todos los Tributos</option>
              <option value="IVA">IVA (Quincenal / Mensual)</option>
              <option value="ISLR_DEFINITIVA">ISLR Declaración Anual 2026</option>
              <option value="IGTF">IGTF Grandes Transacciones</option>
              <option value="RETENCIONES_ISLR">Retenciones de ISLR</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#5C6E5F] dark:text-[#A3B09A] pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736]">
          <span>{cargando ? 'Filtrando...' : `${obligaciones.length} obligaciones tributarias programadas`}</span>
          <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold flex items-center gap-1">
            <IconCheckCirculo className="w-3.5 h-3.5" /> Motor Tributario Propio
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {obligaciones.map((ob) => (
          <div
            key={ob.id}
            className={`${AMANO_CARD_CLASS} p-5 hover:border-[#718653] dark:hover:border-[#B7C77A] transition space-y-3`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2DDD0] dark:border-[#2F4736]">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#173F46]/12 dark:bg-[#173F46]/35 border border-[#173F46]/25 text-[#173F46] dark:text-[#9FD0D6] font-black text-xs uppercase">
                  {ob.tributo.replace('_', ' ')}
                </span>
                <span className="text-xs text-[#3E5343] dark:text-[#D7D2C2] font-bold">
                  {ob.terminalRifAplica}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-black bg-[#9E3B33]/12 dark:bg-[#9E3B33]/25 text-[#8A2F28] dark:text-[#EB8B83] tabular-nums amano-icon-mono">
                  <IconReloj className="w-3.5 h-3.5" /> Vence: {ob.fechaLimiteFormateada}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5]">
                  {ob.frecuencia}
                </span>
              </div>
            </div>

            <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">{ob.nombreTributo}</div>
            <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">{ob.descripcion}</p>

            {ob.instruccionesPago && (
              <div className="p-3 bg-[#9A6324]/12 dark:bg-[#9A6324]/25 border border-[#9A6324]/30 rounded-xl text-xs text-[#7C4D16] dark:text-[#F5F1E5] leading-relaxed">
                <strong>Instrucciones y Fraccionamiento:</strong> {ob.instruccionesPago}
              </div>
            )}

            <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
              <div>
                Base legal: <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{ob.baseLegal}</strong> ({ob.gacetaOProvidencia})
              </div>
              <div>
                Período: <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">{ob.periodoImpositivo}</span>
              </div>
            </div>
          </div>
        ))}

        {obligaciones.length === 0 && !cargando && (
          <EmptyState
            titulo="No hay obligaciones para los filtros seleccionados"
            descripcion="Prueba seleccionando Todos los Contribuyentes o Todos los Terminales."
            icono={IconSinResultados}
            compacto
          />
        )}
      </div>

      <div className={`${AMANO_SUBCARD_CLASS} p-4 text-xs space-y-1.5 text-[#3E5343] dark:text-[#D7D2C2]`}>
        <div className="font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
          <IconEscudo className="w-4 h-4" />
          <span>Rigor Normativo y Seguridad Jurídica Tributaria</span>
        </div>
        <p className="leading-relaxed text-[11px]">
          Las fechas reflejadas corresponden al cronograma de cumplimiento de deberes formales dictado por el <strong>SENIAT</strong> para el año 2026.
        </p>
      </div>
    </div>
  );
};
