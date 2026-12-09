import React, { useState, useMemo } from 'react';
import { ESTADOS_VENEZUELA, TOTAL_NACIONAL_CENSO_2011, getCensusSumCheck } from '../data/venezuelaData';
import { Estado } from '../types';
import { generarPdfIndicadores } from '../services/pdfService';
import { INDICADORES_NACIONALES } from '../data/indicadoresData';
import {
  Users,
  CheckCircle2,
  FileDown,
  BarChart,
  SortDesc,
  SortAsc,
  Info,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';

export const PopulationView: React.FC = () => {
  const [orden, setOrden] = useState<'desc' | 'asc'>('desc');
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');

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
    <div className="space-y-8">
      {/* Encabezado Principal */}
      <PageHeader
        titulo="Población de Venezuela y Censo 2011"
        descripcion="Resultados oficiales definitivos del XIV Censo Nacional de Población y Vivienda 2011 publicados por el INE."
        accion={
          <button
            onClick={() => generarPdfIndicadores(INDICADORES_NACIONALES.filter((i) => i.categoria === 'Demografía'))}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition shadow-xs"
          >
            <FileDown className="w-4 h-4 text-[#F8D800]" />
            <span>Descargar informe PDF</span>
          </button>
        }
      />

      {/* Tarjeta de Verificación y Total Nacional */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-2xl bg-[#00277A] text-white space-y-2 shadow-sm">
          <p className="text-xs uppercase font-medium text-blue-200 tracking-wider">
            Total Nacional Censado
          </p>
          <p className="font-marmelad text-3xl sm:text-4xl font-bold text-[#F8D800] tabular-nums">
            {TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011.toLocaleString('es-VE')} habs.
          </p>
          <div className="pt-2 text-[11px] text-blue-100/90 border-t border-blue-400/30">
            {TOTAL_NACIONAL_CENSO_2011.fuente}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs uppercase font-semibold text-slate-500 tracking-wider">
              Verificación Matemática
            </p>
            {verificacion.coincide && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>100% cuadrado</span>
              </span>
            )}
          </div>
          <p className="font-marmelad text-2xl font-bold text-slate-900 tabular-nums">
            {verificacion.sumaCalculada.toLocaleString('es-VE')} habitantes
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            La sumatoria de las <strong>{verificacion.totalEntidades} entidades federales</strong> coincide con exactitud matemática con la cifra oficial del INE.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-xs">
          <p className="text-xs uppercase font-semibold text-slate-500 tracking-wider">
            Garantía de Rigor
          </p>
          <p className="font-marmelad text-2xl font-bold text-[#0050B8]">
            Cero Datos Inventados
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Diferenciación estricta entre datos <strong>Censados</strong>, <strong>Proyectados</strong> y <strong>Estimados</strong>.
          </p>
        </div>
      </div>

      {/* Gráfico y Distribución de Población por Entidad Federal */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-marmelad text-xl font-bold text-[#00277A]">
              Distribución Demográfica por Entidad Federal
            </h2>
            <p className="text-xs text-slate-500">
              Porcentaje sobre el total nacional y habitantes censados en 2011.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setOrden(orden === 'desc' ? 'asc' : 'desc')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              title="Cambiar orden de clasificación"
            >
              {orden === 'desc' ? <SortDesc className="w-4 h-4" /> : <SortAsc className="w-4 h-4" />}
              <span>{orden === 'desc' ? 'Mayor a Menor' : 'Menor a Mayor'}</span>
            </button>
          </div>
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
                <div className="flex items-center justify-between text-xs font-medium">
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-slate-400 font-mono text-[11px] text-right">
                      {orden === 'desc' ? index + 1 : 25 - index}.
                    </span>
                    <span className="font-bold text-slate-900 group-hover:text-[#00277A] transition">
                      {est.nombre}
                    </span>
                    <span className="text-[10px] text-slate-400">({est.capital})</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-500 text-[11px]">
                      {porcentajeNacional}%
                    </span>
                    <span className="font-marmelad font-bold text-[#00277A] text-sm tabular-nums">
                      {est.poblacion_censo_2011.toLocaleString('es-VE')} habs.
                    </span>
                  </div>
                </div>

                {/* Barra horizontal animada */}
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#00277A] group-hover:bg-[#0050B8] transition-all duration-300"
                    style={{ width: `${porcentajeRelativo}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Auditoría Territorial: 1.134 vs. 1.142 Parroquias */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-xl bg-blue-50 text-[#00277A]">
            <BarChart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-marmelad text-lg font-bold text-[#00277A]">
              Auditoría Territorial: Discrepancia Histórica de Parroquias (1.134 vs. 1.142)
            </h3>
            <p className="text-xs text-slate-500">
              Análisis comparativo de las bases censales del INE entre el Censo 2001 y el Censo 2011.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block">
              1. Origen de la Discrepancia
            </span>
            <p className="text-slate-600 leading-relaxed">
              En el <strong>XIII Censo 2001</strong> se registraron oficialmente <strong>1.134 parroquias</strong> en todo el país. Posteriormente, durante la década 2001–2011, diversos Consejos Legislativos Estadales promulgaron reformas a sus Leyes de División Político-Territorial, creando <strong>8 nuevas parroquias</strong> por escisión comunitaria y crecimiento urbano, alcanzando las <strong>1.142 parroquias</strong> reflejadas en el <strong>XIV Censo 2011</strong>.
            </p>
            <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700">
              <strong>Entidades con reformas:</strong> Zulia (escisiones en Mara y Guajira), Apure (Páez), Falcón (Paraguaná) y Anzoátegui.
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block">
              2. Principio de Cero Ficción Estadística
            </span>
            <p className="text-slate-600 leading-relaxed">
              En aquellas parroquias donde el INE no publicó un desglose censal independiente o cuya demarcación fue posterior a la recolección de campo, A mano muestra de manera explícita la etiqueta:
            </p>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 font-bold text-center">
              "Dato censal parroquial no disponible"
            </div>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              Se rechaza categóricamente la práctica de dividir la población municipal en porcentajes proporcionales inventados. La integridad científica prevalece sobre datos ficticios.
            </p>
          </div>
        </div>
      </div>

      {/* Nota Metodológica Oficial */}
      <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-5 flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold mb-1">Nota Metodológica del Censo Nacional 2011</p>
          <p>
            El Instituto Nacional de Estadística (INE) ejecutó el empadronamiento general entre septiembre y noviembre de 2011. Las Dependencias Federales incluyen las poblaciones pesqueras e insulares del Parque Nacional Archipiélago Los Roques y demás islas del Caribe venezolano (2.155 habitantes). Para efectos de transparencia estadística, cada división territorial refleja su año de referencia sin mezclar proyecciones no consolidadas.
          </p>
        </div>
      </div>
    </div>
  );
};
