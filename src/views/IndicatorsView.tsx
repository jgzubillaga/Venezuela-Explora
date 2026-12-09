import React, { useState, useMemo } from 'react';
import { INDICADORES_NACIONALES } from '../data/indicadoresData';
import { IndicadorNacional } from '../types';
import { generarPdfIndicadores } from '../services/pdfService';
import {
  BarChart3,
  FileDown,
  Layers,
  Fuel,
  GraduationCap,
  Globe2,
  HeartPulse,
  Filter,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';

export const IndicatorsView: React.FC = () => {
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>('Todos');

  const categorias = ['Todos', 'Demografía', 'Territorio', 'Economía', 'Educación', 'Social'];

  const indicadoresFiltrados = useMemo(() => {
    if (categoriaSeleccionada === 'Todos') return INDICADORES_NACIONALES;
    return INDICADORES_NACIONALES.filter((i) => i.categoria === categoriaSeleccionada);
  }, [categoriaSeleccionada]);

  const getIconoCategoria = (cat: string) => {
    switch (cat) {
      case 'Demografía':
        return Layers;
      case 'Territorio':
        return Globe2;
      case 'Economía':
        return Fuel;
      case 'Educación':
        return GraduationCap;
      case 'Social':
      default:
        return HeartPulse;
    }
  };

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <PageHeader
        titulo="Indicadores Nacionales"
        descripcion="Compendio de datos demográficos, territoriales, económicos y sociales verificados por organismos oficiales."
        accion={
          <button
            onClick={() => generarPdfIndicadores(indicadoresFiltrados)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition shadow-xs"
          >
            <FileDown className="w-4 h-4 text-[#F8D800]" />
            <span>Exportar informe PDF</span>
          </button>
        }
      />

      {/* Filtros por Categoría */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        {categorias.map((cat) => {
          const isActive = categoriaSeleccionada === cat;
          return (
            <button
              key={cat}
              onClick={() => setCategoriaSeleccionada(cat)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isActive
                  ? 'bg-[#00277A] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grid de Indicadores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {indicadoresFiltrados.map((ind) => {
          const Icon = getIconoCategoria(ind.categoria);
          const valorFormateado =
            typeof ind.valor === 'number' ? ind.valor.toLocaleString('es-VE') : ind.valor;

          return (
            <div
              key={ind.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-[#0050B8] transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0050B8]">
                    {ind.categoria}
                  </span>
                  <div className="p-1.5 rounded-lg bg-slate-50 text-slate-500">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="font-semibold text-sm text-slate-900 leading-snug">
                  {ind.nombre}
                </h3>

                <div className="space-y-0.5">
                  <p className="font-marmelad text-3xl font-bold text-[#00277A] tracking-tight tabular-nums">
                    {valorFormateado}
                  </p>
                  <p className="text-xs text-slate-500 font-medium">{ind.unidad}</p>
                </div>

                {ind.descripcion && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                    {ind.descripcion}
                  </p>
                )}
              </div>

              {/* Pie de tarjeta con fuente oficial */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate max-w-[200px]" title={ind.fuente}>
                  {ind.fuente}
                </span>
                <span className="font-mono">{ind.periodo}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
