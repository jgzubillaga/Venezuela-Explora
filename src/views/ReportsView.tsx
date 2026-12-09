import React, { useState } from 'react';
import { ESTADOS_VENEZUELA, TOTAL_NACIONAL_CENSO_2011 } from '../data/venezuelaData';
import { INDICADORES_NACIONALES } from '../data/indicadoresData';
import { generarPdfIndicadores, generarPdfEstado } from '../services/pdfService';
import { compartirContenido } from '../services/shareService';
import {
  FileText,
  FileDown,
  Share2,
  CheckCircle2,
  Compass,
  Users,
  BarChart3,
  Shield,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';

export const ReportsView: React.FC = () => {
  const [descargando, setDescargando] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const reportesDisponibles = [
    {
      id: 'rep-demografia',
      titulo: 'Compendio Demográfico Oficial · Censo INE 2011',
      descripcion: 'Informe consolidado de población por entidad federal, densidad territorial y validación matemática de las 25 entidades de Venezuela.',
      icono: Users,
      fuente: 'Instituto Nacional de Estadística (INE)',
      accion: () => {
        generarPdfIndicadores(INDICADORES_NACIONALES.filter((i) => i.categoria === 'Demografía'));
      },
      textoCompartir: `Compendio Demográfico de Venezuela Censo INE 2011: 27.227.930 habitantes en 25 entidades federales.`,
    },
    {
      id: 'rep-indicadores',
      titulo: 'Informe Completo de Indicadores Nacionales',
      descripcion: 'Compendio de variables demográficas, territoriales, hidrocarburos, educación y salud con respaldo institucional de INE, BCV y OPEP.',
      icono: BarChart3,
      fuente: 'INE / BCV / MPPE / OPEP',
      accion: () => {
        generarPdfIndicadores(INDICADORES_NACIONALES);
      },
      textoCompartir: `Informe de Indicadores Nacionales de Venezuela: Demografía, Economía, Territorio y Educación.`,
    },
    {
      id: 'rep-territorial-dc',
      titulo: 'Ficha Territorial: Distrito Capital y Caracas',
      descripcion: 'Detalle administrativo del Distrito Capital, parroquias de Libertador, población y capitalidad nacional.',
      icono: Compass,
      fuente: 'IGVSB / Alcaldía de Caracas',
      accion: () => {
        const dc = ESTADOS_VENEZUELA.find((e) => e.id === 'distrito-capital');
        if (dc) generarPdfEstado(dc);
      },
      textoCompartir: `Ficha Territorial del Distrito Capital (Caracas): 1.943.901 habitantes censados.`,
    },
    {
      id: 'rep-territorial-zulia',
      titulo: 'Ficha Territorial: Estado Zulia',
      descripcion: 'Ficha técnica de la entidad más poblada de Venezuela (3.704.404 habitantes), sus municipios principales y Cuenca del Lago de Maracaibo.',
      icono: Compass,
      fuente: 'INE / IGVSB',
      accion: () => {
        const zu = ESTADOS_VENEZUELA.find((e) => e.id === 'zulia');
        if (zu) generarPdfEstado(zu);
      },
      textoCompartir: `Ficha Territorial del Estado Zulia: 3.704.404 habitantes (Censo 2011).`,
    },
  ];

  const handleDescargar = async (rep: (typeof reportesDisponibles)[0]) => {
    setDescargando(rep.id);
    try {
      rep.accion();
    } finally {
      setTimeout(() => setDescargando(null), 1000);
    }
  };

  const handleCompartir = async (rep: (typeof reportesDisponibles)[0]) => {
    const res = await compartirContenido({
      title: `${rep.titulo} · A mano`,
      text: rep.textoCompartir,
    });
    if (res.compartido) {
      setCopiadoId(rep.id);
      setTimeout(() => setCopiadoId(null), 2500);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Encabezado */}
      <PageHeader
        titulo="Informes y Documentos Oficiales"
        descripcion="Generación instantánea de fichas técnicas en formato PDF con el membrete oficial y fuentes acreditadas de A mano."
      />

      {/* Tarjeta de Garantía de Formato */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-[#00277A] shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">Norma Gráfica Institucional</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Todos los informes incorporan el logotipo oficial, la barra tricolor, fecha en formato DD/MM/AAAA y fuentes oficiales acreditadas.
            </p>
          </div>
        </div>
      </div>

      {/* Lista de Informes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reportesDisponibles.map((rep) => {
          const Icon = rep.icono;
          const isDownloading = descargando === rep.id;
          const isCopied = copiadoId === rep.id;

          return (
            <div
              key={rep.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#0050B8] transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-slate-50 text-[#00277A] border border-slate-100">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">Formato Letter PDF</span>
                </div>

                <h3 className="font-bold text-base text-slate-900 leading-snug">
                  {rep.titulo}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {rep.descripcion}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 truncate max-w-[180px]">
                  {rep.fuente}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCompartir(rep)}
                    className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                    title="Compartir enlace o resumen"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDescargar(rep)}
                    disabled={isDownloading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition shadow-xs"
                  >
                    <FileDown className="w-4 h-4 text-[#F8D800]" />
                    <span>{isDownloading ? 'Generando...' : 'Descargar PDF'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
