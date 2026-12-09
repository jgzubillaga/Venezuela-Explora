import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Building,
  User,
  Info,
  Download,
} from 'lucide-react';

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
      {/* Cabecera del Módulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#00277A] uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              <span>SENIAT · Administración Tributaria Nacional</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500 font-medium">Ejercicio Fiscal 2026</span>
            </div>
            <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A]">
              Calendario y Obligaciones Tributarias 2026
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Cronograma oficial de vencimientos para Sujetos Pasivos Especiales (SPE), Contribuyentes Ordinarios y Personas Naturales según el terminal de RIF.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#00277A]">
              SNAT/2025/000109
            </span>
          </div>
        </div>
      </div>

      {/* Filtros Interactivos */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
          <Filter className="w-4 h-4 text-[#0050B8]" />
          <span>Filtros de Segmentación Fiscal</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Tipo de Contribuyente */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Tipo de Contribuyente
            </label>
            <select
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
            >
              <option value="todos">Todos los Contribuyentes</option>
              <option value="especial">Sujetos Pasivos Especiales (SPE)</option>
              <option value="ordinario">Contribuyentes Ordinarios</option>
              <option value="persona_natural">Personas Naturales</option>
              <option value="persona_juridica">Personas Jurídicas</option>
            </select>
          </div>

          {/* Último Dígito del RIF */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Último Dígito del RIF (SPE)
            </label>
            <select
              value={terminalFiltro}
              onChange={(e) => setTerminalFiltro(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
            >
              <option value="todos">Todos los Terminales</option>
              <option value="0">Terminal 0</option>
              <option value="1">Terminal 1</option>
              <option value="2">Terminal 2</option>
              <option value="3">Terminal 3</option>
              <option value="4">Terminal 4</option>
              <option value="5">Terminal 5</option>
              <option value="6">Terminal 6</option>
              <option value="7">Terminal 7</option>
              <option value="8">Terminal 8</option>
              <option value="9">Terminal 9</option>
            </select>
          </div>

          {/* Tributo */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Impuesto u Obligación
            </label>
            <select
              value={tributoFiltro}
              onChange={(e) => setTributoFiltro(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
            >
              <option value="todos">Todos los Tributos</option>
              <option value="IVA">IVA (Quincenal / Mensual)</option>
              <option value="ISLR_DEFINITIVA">ISLR Declaración Anual 2026</option>
              <option value="IGTF">IGTF Grandes Transacciones</option>
              <option value="RETENCIONES_ISLR">Retenciones de ISLR</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>{cargando ? 'Filtrando...' : `${obligaciones.length} obligaciones tributarias programadas`}</span>
          <span className="text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Motor Tributario Propio
          </span>
        </div>
      </div>

      {/* Listado de Obligaciones Fiscales */}
      <div className="space-y-4">
        {obligaciones.map((ob) => (
          <div
            key={ob.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#00277A] transition space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[#00277A] font-bold text-xs uppercase">
                  {ob.tributo.replace('_', ' ')}
                </span>
                <span className="text-xs text-slate-600 font-semibold">
                  {ob.terminalRifAplica}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-rose-50 text-rose-800 border border-rose-200 font-mono">
                  <Clock className="w-3.5 h-3.5 text-rose-600" /> Vence: {ob.fechaLimiteFormateada}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  {ob.frecuencia}
                </span>
              </div>
            </div>

            <div className="text-base font-bold text-[#00277A]">
              {ob.nombreTributo}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {ob.descripcion}
            </p>

            {ob.instruccionesPago && (
              <div className="p-3 bg-amber-50/70 border border-amber-200/90 rounded-xl text-xs text-amber-900 leading-relaxed">
                <strong>Instrucciones y Fraccionamiento:</strong> {ob.instruccionesPago}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-500">
              <div>
                Base legal: <strong className="text-slate-700">{ob.baseLegal}</strong> ({ob.gacetaOProvidencia})
              </div>
              <div>
                Período: <span className="font-semibold text-slate-700">{ob.periodoImpositivo}</span>
              </div>
            </div>
          </div>
        ))}

        {obligaciones.length === 0 && !cargando && (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No hay obligaciones para los filtros seleccionados</div>
            <p className="text-xs">Pruebe seleccionando 'Todos los Contribuyentes' o 'Todos los Terminales'.</p>
          </div>
        )}
      </div>

      {/* Nota Metodológica */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-1.5 text-slate-700">
        <div className="font-bold text-[#00277A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Rigor Normativo y Seguridad Jurídica Tributaria</span>
        </div>
        <p className="leading-relaxed text-[11px]">
          Las fechas reflejadas corresponden al cronograma de cumplimiento de deberes formales dictado por el <strong>SENIAT</strong> mediante Providencia Administrativa para el año 2026. Cuando la fecha límite coincida con un día feriado o inhábil bancario, el vencimiento se prorroga al primer día hábil siguiente conforme al Artículo 10 del Código Orgánico Tributario (COT).
        </p>
      </div>
    </div>
  );
};
