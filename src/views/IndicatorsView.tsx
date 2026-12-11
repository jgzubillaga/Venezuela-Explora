import React, { useState, useMemo } from 'react';
import { INDICADORES_NACIONALES } from '../data/indicadoresData';
import { generarPdfIndicadores } from '../services/pdfService';
import {
  AMANO_BTN_PRIMARY,
  AMANO_CARD_CLASS,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconDescargar,
  IconDivisas,
  IconEmergencias,
  IconExplorar,
  IconGraficos,
  IconUbicacion,
  IconUniversidades,
  IconVehiculos,
} from '../components/brand/AManoIcons';

export const IndicatorsView: React.FC = () => {
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>('Todos');

  const categorias = [
    { id: 'Todos', label: 'Todos', icono: IconGraficos },
    { id: 'Demografía', label: 'Demografía', icono: IconExplorar },
    { id: 'Territorio', label: 'Territorio', icono: IconUbicacion },
    { id: 'Economía', label: 'Economía', icono: IconDivisas },
    { id: 'Educación', label: 'Educación', icono: IconUniversidades },
    { id: 'Social', label: 'Social', icono: IconEmergencias },
  ];

  const indicadoresFiltrados = useMemo(() => {
    if (categoriaSeleccionada === 'Todos') return INDICADORES_NACIONALES;
    return INDICADORES_NACIONALES.filter((i) => i.categoria === categoriaSeleccionada);
  }, [categoriaSeleccionada]);

  const getIconoCategoria = (cat: string) => {
    switch (cat) {
      case 'Demografía':
        return IconExplorar;
      case 'Territorio':
        return IconUbicacion;
      case 'Economía':
        return IconVehiculos;
      case 'Educación':
        return IconUniversidades;
      case 'Social':
      default:
        return IconEmergencias;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <PageHeader
        titulo="Indicadores Nacionales"
        descripcion="Compendio de datos demográficos, territoriales, económicos y sociales verificados por organismos oficiales."
        estadisticas={[
          { valor: indicadoresFiltrados.length, etiqueta: 'indicadores mostrados', acento: true },
          { valor: INDICADORES_NACIONALES.length, etiqueta: 'series verificadas' },
        ]}
        accion={
          <button
            type="button"
            onClick={() => generarPdfIndicadores(indicadoresFiltrados)}
            className={AMANO_BTN_PRIMARY}
          >
            <IconDescargar className="w-4 h-4 amano-icon-on-accent" />
            <span>Exportar informe PDF</span>
          </button>
        }
      />

      <SegmentedTabs
        ariaLabel="Filtrar indicadores por categoría"
        activeId={categoriaSeleccionada}
        onChange={setCategoriaSeleccionada}
        items={categorias}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {indicadoresFiltrados.map((ind) => {
          const Icon = getIconoCategoria(ind.categoria);
          const valorFormateado =
            typeof ind.valor === 'number' ? ind.valor.toLocaleString('es-VE') : ind.valor;

          return (
            <div
              key={ind.id}
              className={`${AMANO_CARD_CLASS} p-5 hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition flex flex-col justify-between`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                    {ind.categoria}
                  </span>
                  <div className="p-1.5 rounded-lg bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#63A4FF]">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="font-bold text-sm text-[#102A43] dark:text-[#F5F7FA] leading-snug">
                  {ind.nombre}
                </h3>

                <div className="space-y-0.5">
                  <p className="text-3xl font-black text-[#1456A0] dark:text-[#63A4FF] tracking-tight tabular-nums">
                    {valorFormateado}
                  </p>
                  <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] font-bold">
                    {ind.unidad}
                  </p>
                </div>

                {ind.descripcion && (
                  <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed pt-2 border-t border-[#E2E7EE] dark:border-[#233854]">
                    {ind.descripcion}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                <span className="truncate max-w-[200px]" title={ind.fuente}>
                  {ind.fuente}
                </span>
                <span className="font-mono tabular-nums">{ind.periodo}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
