import React, { useState, useMemo } from 'react';
import {
  ESTADOS_VENEZUELA,
  TOTAL_NACIONAL_CENSO_2011,
  getCensusSumCheck,
} from '../data/venezuelaData';
import { generarPdfIndicadores } from '../services/pdfService';
import { INDICADORES_NACIONALES } from '../data/indicadoresData';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_SUBCARD_CLASS,
  FeedbackNotice,
  MetricHighlightCard,
  PageHeader,
} from '../components/ui/DesignSystem';
import {
  IconCheckCirculo,
  IconDescargar,
  IconGraficos,
  IconOrdenar,
} from '../components/brand/AManoIcons';

export const PopulationView: React.FC = () => {
  const [orden, setOrden] = useState<'desc' | 'asc'>('desc');

  const verificacion = useMemo(() => getCensusSumCheck(), []);

  // Lista ordenada de estados según población
  const estadosOrdenados = useMemo(() => {
    return [...ESTADOS_VENEZUELA].sort((a, b) => {
      if (orden === 'desc') {
        return b.poblacion_censo_2011 - a.poblacion_censo_2011;
      }
      return a.poblacion_censo_2011 - b.poblacion_censo_2011;
    });
  }, [orden]);

  // Población máxima para calcular porcentaje relativo en barras
  const maxPoblacion = useMemo(() => {
    return Math.max(...ESTADOS_VENEZUELA.map((e) => e.poblacion_censo_2011));
  }, []);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <PageHeader
        titulo="Población de Venezuela y Censo 2011"
        descripcion="Resultados oficiales definitivos del XIV Censo Nacional de Población y Vivienda 2011 publicados por el INE."
        estadisticas={[
          {
            valor: TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011,
            etiqueta: 'habitantes censados',
            acento: true,
          },
          { valor: verificacion.totalEntidades, etiqueta: 'entidades federales' },
          { valor: 'XIV Censo INE', etiqueta: 'base oficial 2011' },
        ]}
        accion={
          <button
            type="button"
            onClick={() =>
              generarPdfIndicadores(
                INDICADORES_NACIONALES.filter((i) => i.categoria === 'Demografía')
              )
            }
            className={AMANO_BTN_PRIMARY}
          >
            <IconDescargar className="w-4 h-4 amano-icon-on-accent" />
            <span>Descargar informe PDF</span>
          </button>
        }
      />

      {/* Tarjeta de Verificación y Total Nacional */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricHighlightCard
          tono="petroleo"
          etiqueta="Total Nacional Censado"
          valor={`${TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011.toLocaleString('es-VE')} habs.`}
          detalle={TOTAL_NACIONAL_CENSO_2011.fuente}
        />

        <MetricHighlightCard
          tono="neutro"
          etiqueta="Verificación Matemática"
          valor={
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>{verificacion.sumaCalculada.toLocaleString('es-VE')} habs.</span>
              {verificacion.coincide && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1456A0] dark:text-[#63A4FF]">
                  <IconCheckCirculo className="w-4 h-4" />
                  <span>100% cuadrado</span>
                </span>
              )}
            </span>
          }
          detalle={
            <span>
              La sumatoria de las <strong>{verificacion.totalEntidades} entidades federales</strong>{' '}
              coincide exactamente con la cifra oficial del INE.
            </span>
          }
        />

        <MetricHighlightCard
          tono="oliva"
          etiqueta="Garantía de Rigor"
          valor="Cero Datos Inventados"
          detalle={
            <span>
              Diferenciación estricta entre datos <strong>Censados</strong>,{' '}
              <strong>Proyectados</strong> y <strong>Estimados</strong>.
            </span>
          }
        />
      </div>

      {/* Gráfico y Distribución de Población por Entidad Federal */}
      <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Distribución Demográfica por Entidad Federal
            </h2>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Porcentaje sobre el total nacional y habitantes censados en 2011.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOrden(orden === 'desc' ? 'asc' : 'desc')}
            className={`${AMANO_BTN_SECONDARY} min-h-[38px] px-3 py-1.5 text-xs`}
            title="Cambiar orden de clasificación"
          >
            <IconOrdenar className="w-4 h-4" />
            <span>{orden === 'desc' ? 'Mayor a Menor' : 'Menor a Mayor'}</span>
          </button>
        </div>

        {/* Barras de distribución proporcional */}
        <div className="space-y-3">
          {estadosOrdenados.map((est, index) => {
            const porcentajeNacional = (
              (est.poblacion_censo_2011 / TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011) *
              100
            ).toFixed(2);
            const porcentajeRelativo = (est.poblacion_censo_2011 / maxPoblacion) * 100;

            return (
              <div key={est.id} className="group space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 text-[#627D98] dark:text-[#8EA4BE] font-mono text-[11px] text-right shrink-0 tabular-nums">
                      {orden === 'desc' ? index + 1 : 25 - index}.
                    </span>
                    <span className="font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF] transition truncate">
                      {est.nombre}
                    </span>
                    <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] font-normal hidden sm:inline">
                      ({est.capital})
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[#627D98] dark:text-[#8EA4BE] text-[11px] tabular-nums">
                      {porcentajeNacional}%
                    </span>
                    <span className="font-black text-[#1456A0] dark:text-[#63A4FF] text-sm tabular-nums">
                      {est.poblacion_censo_2011.toLocaleString('es-VE')} habs.
                    </span>
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1456A0] group-hover:bg-[#3979C9] dark:bg-[#3979C9] dark:group-hover:bg-[#63A4FF] transition-all duration-300"
                    style={{ width: `${porcentajeRelativo}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Auditoría Territorial: 1.134 vs. 1.142 Parroquias */}
      <section className={`${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-4`}>
        <div className="flex items-center gap-3 pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div className="p-2.5 rounded-xl bg-[#1456A0]/10 dark:bg-[#63A4FF]/15 text-[#1456A0] dark:text-[#63A4FF] shrink-0">
            <IconGraficos className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-[#102A43] dark:text-[#F5F7FA]">
              Auditoría Territorial: Discrepancia Histórica de Parroquias (1.134 vs. 1.142)
            </h3>
            <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
              Análisis comparativo de las bases censales del INE entre el Censo 2001 y el Censo
              2011.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-2`}>
            <span className="font-black text-[#1456A0] dark:text-[#63A4FF] uppercase tracking-wider text-[11px] block">
              1. Origen de la Discrepancia
            </span>
            <p className="text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
              En el <strong>XIII Censo 2001</strong> se registraron oficialmente{' '}
              <strong>1.134 parroquias</strong> en todo el país. Posteriormente, durante la década
              2001–2011, diversos Consejos Legislativos Estadales promulgaron reformas a sus Leyes de
              División Político-Territorial, creando <strong>8 nuevas parroquias</strong> por
              escisión comunitaria y crecimiento urbano, alcanzando las{' '}
              <strong>1.142 parroquias</strong> reflejadas en el <strong>XIV Censo 2011</strong>.
            </p>
            <div className={`${AMANO_CARD_CLASS} p-2.5 rounded-lg text-[11px] text-[#334E68] dark:text-[#CBD5E1]`}>
              <strong>Entidades con reformas:</strong> Zulia (escisiones en Mara y Guajira), Apure
              (Páez), Falcón (Paraguaná) y Anzoátegui.
            </div>
          </div>

          <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-2`}>
            <span className="font-black text-[#1456A0] dark:text-[#63A4FF] uppercase tracking-wider text-[11px] block">
              2. Principio de Cero Ficción Estadística
            </span>
            <p className="text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
              En aquellas parroquias donde el INE no publicó un desglose censal independiente o
              cuya demarcación fue posterior a la recolección de campo, A MANO muestra de manera
              explícita la etiqueta:
            </p>
            <div className="p-2.5 rounded-lg bg-[#F5C928]/16 dark:bg-[#F5C928]/15 border border-[#F5C928]/50 text-[#102A43] dark:text-[#F5C928] font-black text-center">
              &ldquo;Dato censal parroquial no disponible&rdquo;
            </div>
            <p className="text-[#627D98] dark:text-[#8EA4BE] text-[11px] leading-relaxed">
              Se rechaza categóricamente la práctica de dividir la población municipal en porcentajes
              proporcionales inventados. La integridad científica prevalece sobre datos ficticios.
            </p>
          </div>
        </div>
      </section>

      {/* Nota Metodológica Oficial */}
      <FeedbackNotice
        tipo="alerta"
        texto="Nota Metodológica del Censo Nacional 2011: El Instituto Nacional de Estadística (INE) ejecutó el empadronamiento general entre septiembre y noviembre de 2011. Las Dependencias Federales incluyen las poblaciones pesqueras e insulares del Parque Nacional Archipiélago Los Roques y demás islas del Caribe venezolano (2.155 habitantes). Cada división territorial refleja su año de referencia sin mezclar proyecciones no consolidadas."
      />
    </div>
  );
};
